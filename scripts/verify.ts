// Re-runs every tested command in src/data/features.ts against fixtures/.
// "yes"/"partial" must exit 0 and match `expect`; "no" must fail, or match `expect`.
// Usage: npm run verify [-- duckdb polars]
import { spawn } from 'node:child_process';
import { cp, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { allFeatures } from '../src/data/features.ts';
import { cliById, type CliId } from '../src/data/clis.ts';

const only = process.argv.slice(2);
const fixtures = new URL('../fixtures', import.meta.url).pathname;
const env = { ...process.env, DUCKDB_AGENT_MODE: '0', NO_COLOR: '1' };

const sh = (cmd: string, cwd: string) => new Promise<{ code: number; out: string }>((done) => {
  // pipefail, so a failing CLI is not hidden behind `| head`.
  const p = spawn('bash', ['-c', `set -o pipefail; ${cmd}`], { cwd, env, stdio: ['ignore', 'pipe', 'pipe'], timeout: 50_000 });
  let out = '';
  p.stdout.on('data', (d) => (out += d));
  p.stderr.on('data', (d) => (out += d));
  p.on('close', (code) => done({ code: code ?? 124, out }));
});

// Iceberg metadata holds absolute paths, so the table is made in place instead of kept in fixtures/.
// It has two snapshots: four rows, then three after a delete.
async function makeWarehouse(dir: string) {
  const made = await sh(`iceblood --folder warehouse "CREATE TABLE orders AS SELECT * FROM 'sales.csv'; DELETE FROM orders WHERE id = 1"`, dir);
  const first = await sh(`iceblood --folder warehouse "SELECT snapshot_id FROM iceberg_snapshots('orders') WHERE sequence_number = 1" 2>/dev/null`, dir);
  const id = first.out.match(/^\d+$/m)?.[0];
  if (made.code !== 0 || !id) throw new Error(`could not create the Iceberg table:\n${made.out}${first.out}`);
  return id;
}

const ids = (Object.keys(cliById) as CliId[]).filter((id) => cliById[id].checkedBy === 'run' && (!only.length || only.includes(id)));
const available = new Set<CliId>();
for (const id of ids) {
  const { code } = await sh(`command -v ${cliById[id].command}`, '/');
  if (code === 0) available.add(id);
  else console.log(`skip  ${cliById[id].command} is not on PATH`);
}

const jobs = allFeatures.flatMap((f) => ids.filter((id) => available.has(id)).flatMap((id) => {
  const c = f.cells[id];
  const cmd = c && !c.docs && (c.s === 'no' ? c.probe : c.cmd);
  return cmd ? [{ f, id, c, cmd }] : [];
}));

const canIceberg = (await sh('command -v iceblood', '/')).code === 0;
const needsWarehouse = (cmd: string) => cmd.includes('warehouse/orders') || cmd.includes('--folder warehouse');
let failed = 0;
let skipped = 0;
const queue = [...jobs];
await Promise.all(Array.from({ length: 6 }, async () => {
  for (let job = queue.shift(); job; job = queue.shift()) {
    const { f, id, c } = job;
    let { cmd } = job;
    if (needsWarehouse(cmd) && !canIceberg) {
      skipped++;
      console.log(`skip  ${id} / ${f.id} needs iceblood to create its Iceberg table`);
      continue;
    }
    const dir = await mkdtemp(join(tmpdir(), 'cli-bench-'));
    await cp(fixtures, dir, { recursive: true });
    if (needsWarehouse(cmd)) cmd = cmd.replace('SNAPSHOT_ID', await makeWarehouse(dir));
    const { code, out } = await sh(cmd, dir);
    await rm(dir, { recursive: true });
    const matches = !c.expect || new RegExp(c.expect, 'm').test(out);
    const ok = c.s === 'no' ? (c.expect ? matches : code !== 0) : code === 0 && matches;
    if (!ok) {
      failed++;
      console.log(`FAIL  ${id} / ${f.id} (claimed ${c.s}, exit ${code})\n      ${cmd}\n${out.slice(0, 500).replace(/^/gm, '      ')}`);
    }
  }
}));
console.log(`${jobs.length - failed - skipped} of ${jobs.length} checks passed${skipped ? `, ${skipped} skipped` : ''}`);
process.exit(failed ? 1 : 0);
