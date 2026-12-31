export type CliId = 'duckdb' | 'polars' | 'datafusion' | 'iceblood' | 'vortex' | 'flowctl' | 'motherduck';
export type Kind = 'Query engine' | 'File format tool' | 'Platform CLI';

export interface Cli {
  id: CliId;
  name: string;
  command: string;
  /** Version the claims were checked against. "docs" means read from documentation, never run. */
  version: string;
  checkedBy: 'run' | 'docs';
  kind: Kind;
  industry: 'Data';
  hue: string;
  blurb: string;
  goodFor: string;
  watchOut: string;
  /** What counts as part of the tool, when that needs saying. */
  basis?: string;
  install: { label: string; cmd: string }[];
  docs: string;
}

export const checkedOn = '2026-12-31';

export const clis: Cli[] = [
  {
    id: 'duckdb', name: 'DuckDB', command: 'duckdb', version: '2.0.1', checkedBy: 'run',
    kind: 'Query engine', industry: 'Data', hue: '#e0b400',
    blurb: 'An in-process analytical database with a full SQL shell. Reads files in place, or stores tables in a single database file.',
    goodFor: 'Exploring files by hand, and jobs that need to touch many formats and databases.',
    watchOut: 'When an AI agent runs it, output switches to an agent format by default. Pass -no-agent or an output flag such as -json for stable scripts.',
    basis: 'DuckDB is judged out of the box: what is built in, plus the core extensions its own team publishes. Community extensions do not count towards a checkmark. Where we know of one that fills a gap, it is shown with the feature.',
    install: [{ label: 'Homebrew', cmd: 'brew install duckdb' }],
    docs: 'https://duckdb.org/docs/current/clients/cli/overview',
  },
  {
    id: 'polars', name: 'Polars', command: 'polars', version: '0.10.0', checkedBy: 'run',
    kind: 'Query engine', industry: 'Data', hue: '#2f7de1',
    blurb: 'Runs SQL on the Polars engine. A one-shot command with no interactive shell.',
    goodFor: 'Scripts and pipes, including writing Parquet or Arrow straight to standard output.',
    watchOut: 'Its own help says the command is unstable: options and output can change in any release. The default output is a 10-row preview.',
    install: [],
    docs: 'https://docs.pola.rs/',
  },
  {
    id: 'datafusion', name: 'DataFusion', command: 'datafusion-cli', version: '56.0.0', checkedBy: 'run',
    kind: 'Query engine', industry: 'Data', hue: '#e4572e',
    blurb: 'The SQL shell for Apache DataFusion, the query engine other systems are built on.',
    goodFor: 'Testing DataFusion behaviour, reading detailed query metrics, and running with hard memory and disk limits.',
    watchOut: 'JSON files, compressed options and partitions usually need a CREATE EXTERNAL TABLE first.',
    install: [
      { label: 'Homebrew', cmd: 'brew install datafusion' },
      { label: 'Cargo', cmd: 'cargo install datafusion-cli' },
    ],
    docs: 'https://datafusion.apache.org/user-guide/cli/index.html',
  },
  {
    id: 'iceblood', name: 'Iceblood', command: 'iceblood', version: '0.4.2', checkedBy: 'run',
    kind: 'Query engine', industry: 'Data', hue: '#9b1c2e',
    blurb: 'A SQL engine for Apache Iceberg tables that also reads Parquet, CSV and JSON files. Its SQL follows DuckDB closely.',
    goodFor: 'Creating, changing and querying Iceberg tables, with or without a catalog. The same binary can run as a server or an MCP server.',
    watchOut: 'Its docs call it early-stage and say to test it on data you can afford to lose. In 0.4.2, a CSV from a web server that compresses its responses comes back empty with no error.',
    install: [
      { label: 'Homebrew', cmd: 'brew install nicosuave/tap/iceblood' },
      { label: 'uv, without installing', cmd: 'uvx iceblood' },
    ],
    docs: 'https://iceblood.org/docs/',
  },
  {
    id: 'vortex', name: 'Vortex', command: 'vx', version: '0.99.0', checkedBy: 'run',
    kind: 'File format tool', industry: 'Data', hue: '#7a4fd0',
    blurb: 'Converts, inspects and queries files in the Vortex columnar format.',
    goodFor: 'Turning Parquet into Vortex and seeing exactly how each column was encoded.',
    watchOut: 'Works on one Vortex file at a time. Queries run on DataFusion and always print JSON.',
    install: [
      { label: 'uv, without installing', cmd: 'uvx --from vortex-data vx --help' },
      { label: 'Cargo', cmd: 'cargo install vortex-tui --locked' },
    ],
    docs: 'https://docs.vortex.dev/getting-started/query',
  },
  {
    id: 'motherduck', name: 'MotherDuck', command: 'motherduck', version: 'docs', checkedBy: 'docs',
    kind: 'Platform CLI', industry: 'Data', hue: '#0e9f8e',
    blurb: 'Runs SQL in MotherDuck, and manages hosted React apps (Dives) and Python pipelines (Flights).',
    goodFor: 'Scripting a MotherDuck account, and deploying apps and pipelines from local files.',
    watchOut: 'Needs an account. For a shell over local files, MotherDuck points you to the DuckDB CLI.',
    install: [{ label: 'Installer', cmd: 'curl -s https://install.motherduck.com | SKIP_DUCKDB_CLI=1 sh' }],
    docs: 'https://motherduck.com/docs/sql-reference/motherduck-cli/',
  },
  {
    id: 'flowctl', name: 'Estuary', command: 'flowctl', version: 'docs', checkedBy: 'docs',
    kind: 'Platform CLI', industry: 'Data', hue: '#c23b7a',
    blurb: 'Develops, tests and publishes Estuary data flows: captures, derivations and materializations.',
    goodFor: 'Keeping streaming pipelines in version control and publishing them from CI.',
    watchOut: 'Not a query tool. Previews run connectors locally, so they need Docker or Podman, and they make live changes to the endpoints they connect to.',
    install: [{ label: 'Homebrew', cmd: 'brew tap estuary/flowctl && brew install flowctl' }],
    docs: 'https://docs.estuary.dev/concepts/flowctl',
  },
];

export const cliById = Object.fromEntries(clis.map((c) => [c.id, c])) as Record<CliId, Cli>;
export const defaultClis: CliId[] = ['duckdb', 'polars', 'datafusion'];

export const pairs: [Cli, Cli][] = clis.flatMap((a, i) => clis.slice(i + 1).map((b) => [a, b] as [Cli, Cli]));
