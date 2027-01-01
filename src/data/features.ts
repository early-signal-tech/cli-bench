import type { CliId } from './clis.ts';

export type Status = 'yes' | 'partial' | 'no' | 'unknown';

export interface Cell {
  s: Status;
  /** Complete shell command, run from fixtures/ by `npm run verify`. */
  cmd?: string;
  note?: string;
  /** Regex the command's output must match. */
  expect?: string;
  /** For "no": a command that should fail, or whose output should match `expect`. */
  probe?: string;
  /** A third-party add-on that fills the gap. Shown beside a "no"; not run by `npm run verify`. */
  community?: { cmd: string; note: string };
  /** Read from documentation or --help; not executed. */
  docs?: true;
}

export interface Feature {
  id: string;
  title: string;
  tech: string[];
  cells: Partial<Record<CliId, Cell>>;
}

export interface UseCase {
  id: string;
  title: string;
  features: Feature[];
}

const yes = (cmd: string, note?: string, expect?: string): Cell => ({ s: 'yes', cmd, note, expect });
const part = (cmd: string, note: string, expect?: string): Cell => ({ s: 'partial', cmd, note, expect });
const no = (note?: string, probe?: string, expect?: string): Cell => ({ s: 'no', note, probe, expect, ...(probe ? {} : { docs: true as const }) });
const doc = (cmd?: string, note?: string): Cell => ({ s: 'yes', cmd, note, docs: true });
const docPart = (cmd: string | undefined, note: string): Cell => ({ s: 'partial', cmd, note, docs: true });

const duck = (sql: string, note?: string, expect?: string) => yes(`duckdb -c "${sql}"`, note, expect);
const pl = (sql: string, note?: string, expect?: string) => yes(`polars -c "${sql}"`, note, expect);
const df = (sql: string, note?: string, expect?: string) => yes(`datafusion-cli -c "${sql}"`, note, expect);
const vx = (sql: string, note?: string, expect?: string) => yes(`vx query --sql "${sql}" sales.vortex`, note, expect);
const ice = (sql: string, note?: string, expect?: string) => yes(`iceblood "${sql}"`, note, expect);
const md = (sql: string, note?: string) => doc(`motherduck query "${sql}"`, note);

const noFlow = no('Not a query tool.');
const vxOnly = no('Reads Vortex files only.');
const mdLocal = no('Runs in the cloud. MotherDuck points you to the DuckDB CLI for local files.');

export const useCases: UseCase[] = [
  {
    id: 'read', title: 'Read local files',
    features: [
      { id: 'csv', title: 'Query a CSV file', tech: ['CSV', 'SQL'], cells: {
        iceblood: ice(`SELECT * FROM 'sales.csv'`),
        duckdb: duck(`SELECT * FROM 'sales.csv'`), polars: pl(`SELECT * FROM 'sales.csv'`), datafusion: df(`SELECT * FROM 'sales.csv'`),
        vortex: vxOnly, motherduck: mdLocal, flowctl: noFlow } },
      { id: 'csv-options', title: 'Set CSV options', tech: ['CSV', 'SQL'], cells: {
        iceblood: ice(`SELECT * FROM read_csv('sales.csv', delim = ',', header = true)`),
        duckdb: duck(`SELECT * FROM read_csv('sales.csv', delim = ',', header = true)`),
        polars: pl(`SELECT * FROM read_csv('sales.csv', separator => ',')`, 'A misspelled option gives an error that lists the valid ones.'),
        datafusion: df(`CREATE EXTERNAL TABLE sales STORED AS CSV LOCATION 'sales.csv' OPTIONS ('format.delimiter' ',', 'format.has_header' 'true'); SELECT * FROM sales`, 'Options go on an external table.'),
        vortex: vxOnly, motherduck: mdLocal, flowctl: noFlow } },
      { id: 'gzip-csv', title: 'Query a gzipped CSV', tech: ['CSV', 'SQL'], cells: {
        iceblood: ice(`SELECT count(*) FROM 'sales.csv.gz'`, undefined, '^4$'),
        duckdb: duck(`SELECT count(*) FROM 'sales.csv.gz'`), 
        polars: pl(`SELECT count(*) FROM read_csv('sales.csv.gz')`, 'Naming the file directly fails; use read_csv.'),
        datafusion: df(`SELECT count(*) FROM 'sales.csv.gz'`),
        vortex: vxOnly, motherduck: mdLocal, flowctl: noFlow } },
      { id: 'parquet', title: 'Query a Parquet file', tech: ['Parquet', 'SQL'], cells: {
        iceblood: ice(`SELECT * FROM 'sales.parquet'`),
        duckdb: duck(`SELECT * FROM 'sales.parquet'`), polars: pl(`SELECT * FROM 'sales.parquet'`), datafusion: df(`SELECT * FROM 'sales.parquet'`),
        vortex: no('Convert the file to Vortex first.', `vx query --sql "SELECT * FROM data" sales.parquet`), motherduck: mdLocal, flowctl: noFlow } },
      { id: 'glob', title: 'Query many files at once', tech: ['Parquet', 'SQL'], cells: {
        iceblood: ice(`SELECT count(*) FROM 'parts/*.parquet'`, undefined, '^8$'),
        duckdb: duck(`SELECT count(*) FROM 'parts/*.parquet'`, undefined, '8'), polars: pl(`SELECT count(*) FROM 'parts/*.parquet'`, undefined, '8'), datafusion: df(`SELECT count(*) FROM 'parts/*.parquet'`, undefined, '8'),
        vortex: no('Takes one file per command.'), motherduck: mdLocal, flowctl: noFlow } },
      { id: 'hive', title: 'Read partitioned folders', tech: ['Parquet', 'SQL'], cells: {
        iceblood: ice(`SELECT count(*) FROM 'by_region/*/*.parquet' WHERE region = 'west'`, 'The folder name becomes a column.', '^2$'),
        duckdb: duck(`SELECT count(*) FROM 'by_region/*/*.parquet' WHERE region = 'west'`, 'The folder name becomes a column.', '2'),
        polars: pl(`SELECT count(*) FROM 'by_region/*/*.parquet' WHERE region = 'west'`, 'The folder name becomes a column.', '2'),
        datafusion: df(`CREATE EXTERNAL TABLE sales STORED AS PARQUET PARTITIONED BY (region) LOCATION 'by_region/'; SELECT count(*) FROM sales WHERE region = 'west'`, 'Declare the partition column on an external table.', '2'),
        vortex: vxOnly, motherduck: mdLocal, flowctl: noFlow } },
      { id: 'ndjson', title: 'Query newline-delimited JSON', tech: ['JSON', 'SQL'], cells: {
        iceblood: ice(`SELECT * FROM 'events.ndjson'`),
        duckdb: duck(`SELECT * FROM 'events.ndjson'`), polars: pl(`SELECT * FROM 'events.ndjson'`),
        datafusion: df(`CREATE EXTERNAL TABLE events STORED AS JSON LOCATION 'events.ndjson'; SELECT * FROM events`, 'Needs an external table for the .ndjson extension.'),
        vortex: vxOnly, motherduck: mdLocal, flowctl: noFlow } },
      { id: 'json-array', title: 'Query a JSON array file', tech: ['JSON', 'SQL'], cells: {
        iceblood: ice(`SELECT * FROM 'users.json'`, undefined, 'Lin'),
        duckdb: duck(`SELECT * FROM 'users.json'`, undefined, 'Lin'),
        polars: no('read_json expects an object, not an array. Convert to newline-delimited JSON first.', `polars -c "SELECT * FROM read_json('users.json')"`),
        datafusion: df(`CREATE EXTERNAL TABLE users STORED AS JSON LOCATION 'users.json' OPTIONS ('format.newline_delimited' 'false'); SELECT * FROM users`, undefined, 'Lin'),
        vortex: vxOnly, motherduck: mdLocal, flowctl: noFlow } },
      { id: 'arrow', title: 'Query an Arrow IPC file', tech: ['Arrow', 'SQL'], cells: {
        iceblood: no(undefined, `iceblood "SELECT * FROM 'sales.arrow'"`),
        duckdb: { ...no('Not out of the box.', `duckdb -c "SELECT * FROM 'sales.arrow'"`), community: {
          cmd: `duckdb -c "INSTALL nanoarrow FROM community; LOAD nanoarrow; SELECT * FROM 'sales.arrow'"`,
          note: 'Read files written by DataFusion and PyArrow when we tried it. It failed on one written by Polars, which stores text as string views.' } },
        polars: pl(`SELECT * FROM 'sales.arrow'`), datafusion: df(`SELECT * FROM 'sales.arrow'`),
        vortex: vxOnly, motherduck: mdLocal, flowctl: noFlow } },
      { id: 'vortex-read', title: 'Query a Vortex file', tech: ['Vortex', 'SQL'], cells: {
        iceblood: no(undefined, `iceblood "SELECT * FROM 'sales.vortex'"`),
        duckdb: duck(`INSTALL vortex; LOAD vortex; SELECT * FROM 'sales.vortex'`, 'Uses the vortex extension.', 'west'),
        polars: no(undefined, `polars -c "SELECT * FROM 'sales.vortex'"`), datafusion: no(undefined, `datafusion-cli -c "SELECT * FROM 'sales.vortex'"`),
        vortex: vx('SELECT * FROM data', 'The file is always a table called data.', 'west'), motherduck: mdLocal, flowctl: noFlow } },
      { id: 'excel', title: 'Query an Excel file', tech: ['Excel', 'SQL'], cells: {
        iceblood: ice(`SELECT * FROM 'sales.xlsx'`, 'New in 0.5.0.', 'west'),
        duckdb: duck(`INSTALL excel; LOAD excel; SELECT * FROM 'sales.xlsx'`, 'Uses the excel extension.', 'west'),
        polars: no(undefined, `polars -c "SELECT * FROM 'sales.xlsx'"`), datafusion: no(undefined, `datafusion-cli -c "SELECT * FROM 'sales.xlsx'"`),
        vortex: vxOnly, motherduck: mdLocal, flowctl: noFlow } },
    ],
  },
  {
    id: 'remote', title: 'Query remote data',
    features: [
      { id: 'https', title: 'Query a file over HTTPS', tech: ['HTTP', 'CSV', 'SQL'], cells: {
        iceblood: { s: 'partial', cmd: `iceblood "SELECT count(*) FROM 'https://example.com/sales.csv'"`, note: 'Tested on 0.5.0: works on a plain server. When the server compresses its response, as GitHub does, a CSV comes back empty with no error.', docs: true },
        duckdb: duck(`SELECT count(*) FROM 'https://raw.githubusercontent.com/mwaskom/seaborn-data/master/tips.csv'`, undefined, '244'),
        polars: pl(`SELECT count(*) FROM 'https://raw.githubusercontent.com/mwaskom/seaborn-data/master/tips.csv'`, undefined, '244'),
        datafusion: df(`SELECT count(*) FROM 'https://raw.githubusercontent.com/mwaskom/seaborn-data/master/tips.csv'`, undefined, '244'),
        vortex: { s: 'unknown' }, motherduck: { s: 'unknown' }, flowctl: noFlow } },
      { id: 's3-public', title: 'Query a public S3 file', tech: ['S3', 'Parquet', 'SQL'], cells: {
        iceblood: ice(`SELECT count(*) FROM 's3://ookla-open-data/parquet/performance/type=fixed/year=2020/quarter=1/2020-01-01_performance_fixed_tiles.parquet'`, 'Works with no credentials set.', '4466078'),
        duckdb: duck(`SELECT count(*) FROM 's3://ookla-open-data/parquet/performance/type=fixed/year=2020/quarter=1/2020-01-01_performance_fixed_tiles.parquet'`, 'Works with no credentials set.', '4466078'),
        polars: yes(`AWS_REGION=us-west-2 AWS_SKIP_SIGNATURE=true polars -c "SELECT count(*) FROM 's3://ookla-open-data/parquet/performance/type=fixed/year=2020/quarter=1/2020-01-01_performance_fixed_tiles.parquet'"`, 'Without AWS_SKIP_SIGNATURE it looks for credentials and fails.', '4466078'),
        datafusion: df(`CREATE EXTERNAL TABLE tiles STORED AS PARQUET LOCATION 's3://ookla-open-data/parquet/performance/type=fixed/year=2020/quarter=1/2020-01-01_performance_fixed_tiles.parquet' OPTIONS ('aws.region' 'us-west-2', 'aws.skip_signature' 'true'); SELECT count(*) FROM tiles`, undefined, '4466078'),
        vortex: { s: 'unknown' }, motherduck: { s: 'unknown' }, flowctl: noFlow } },
      { id: 'iceberg', title: 'Query an Iceberg table', tech: ['Iceberg', 'SQL'], cells: {
        iceblood: yes(`iceblood --folder warehouse "SELECT count(*) FROM orders"`, 'Its main job. --folder reads tables without a catalog; REST catalogs are attached once in ~/.iceblood/init.sql.', '^3$'),
        duckdb: duck(`INSTALL iceberg; LOAD iceberg; SELECT count(*) FROM iceberg_scan('warehouse/orders')`, 'Uses the iceberg extension. Tables in a catalog are reached with ATTACH.', '3'),
        polars: no('The error points you to scan_iceberg in Python Polars.', `polars -c "SELECT * FROM read_iceberg('x')"`, undefined),
        datafusion: no(undefined, `datafusion-cli -c "CREATE EXTERNAL TABLE t STORED AS ICEBERG LOCATION 'x'"`),
        vortex: vxOnly, motherduck: { s: 'unknown' }, flowctl: noFlow } },
      { id: 'delta', title: 'Query a Delta Lake table', tech: ['Delta Lake', 'SQL'], cells: {
        iceblood: no(undefined, `iceblood "SELECT * FROM delta_scan('x')"`),
        duckdb: doc(`duckdb -c "INSTALL delta; LOAD delta; SELECT * FROM delta_scan('path/to/table')"`, 'The extension was loaded, but not run against a real table.'),
        polars: no('The error points you to scan_delta in Python Polars.', `polars -c "SELECT * FROM read_delta('x')"`),
        datafusion: no(undefined, `datafusion-cli -c "CREATE EXTERNAL TABLE t STORED AS DELTATABLE LOCATION 'x'"`),
        vortex: vxOnly, motherduck: { s: 'unknown' }, flowctl: noFlow } },
      { id: 'postgres', title: 'Query a Postgres database', tech: ['Postgres', 'SQL'], cells: {
        iceblood: no(undefined, `iceblood "ATTACH 'dbname=shop' AS pg (TYPE postgres)"`),
        duckdb: doc(`duckdb -c "ATTACH 'dbname=shop host=localhost' AS pg (TYPE postgres); SELECT * FROM pg.public.orders"`, 'The extension was loaded, but not run against a live database.'),
        polars: no(undefined, `polars -c "ATTACH 'dbname=shop' AS pg (TYPE postgres)"`), datafusion: no(undefined, `datafusion-cli -c "ATTACH 'dbname=shop' AS pg (TYPE postgres)"`),
        vortex: vxOnly, motherduck: { s: 'unknown' }, flowctl: no('Estuary moves Postgres data with captures; flowctl does not query it.') } },
    ],
  },
  {
    id: 'inspect', title: 'Inspect data and queries',
    features: [
      { id: 'describe', title: 'Show columns and types', tech: ['SQL'], cells: {
        iceblood: ice(`DESCRIBE 'sales.csv'`),
        duckdb: duck(`DESCRIBE 'sales.csv'`), polars: pl(`DESCRIBE 'sales.csv'`), datafusion: df(`DESCRIBE 'sales.csv'`),
        vortex: vx('DESCRIBE data'), motherduck: md('DESCRIBE sample_data.nyc.taxi'), flowctl: noFlow } },
      { id: 'summarize', title: 'Profile every column', tech: ['SQL'], cells: {
        iceblood: ice(`SUMMARIZE 'sales.csv'`, 'Same columns as DuckDB.', 'null_percentage'),
        duckdb: duck(`SUMMARIZE 'sales.csv'`, 'Min, max, distinct count, average, quartiles and null percentage.', 'null_percentage'),
        polars: no('Write the aggregates yourself.', `polars -c "SUMMARIZE 'sales.csv'"`), datafusion: no('Write the aggregates yourself.', `datafusion-cli -c "SUMMARIZE 'sales.csv'"`),
        vortex: no(undefined, `vx query --sql "SUMMARIZE data" sales.vortex`), motherduck: md('SUMMARIZE sample_data.nyc.taxi'), flowctl: noFlow } },
      { id: 'file-metadata', title: 'Read file-level metadata', tech: ['Parquet', 'Vortex'], cells: {
        iceblood: ice(`SELECT row_group_id, path_in_schema, compression FROM parquet_metadata('sales.parquet')`, 'Parquet row groups.', 'SNAPPY'),
        duckdb: duck(`SELECT row_group_id, path_in_schema, compression FROM parquet_metadata('sales.parquet')`, 'Parquet row groups.', 'SNAPPY'),
        polars: no(undefined, `polars -c "SELECT * FROM parquet_metadata('sales.parquet')"`),
        datafusion: df(`SELECT row_group_id, path_in_schema, compression FROM parquet_metadata('sales.parquet')`, 'Parquet row groups.', 'SNAPPY'),
        vortex: yes('vx inspect --json sales.vortex', 'Vortex footer and segments.', 'VTXF'), motherduck: mdLocal, flowctl: noFlow } },
      { id: 'encodings', title: 'See how each column is encoded', tech: ['Parquet', 'Vortex'], cells: {
        iceblood: ice(`SELECT path_in_schema, encodings FROM parquet_metadata('sales.parquet')`, undefined, 'PLAIN'),
        duckdb: duck(`SELECT path_in_schema, encodings FROM parquet_metadata('sales.parquet')`),
        polars: no(undefined, `polars -c "SELECT * FROM parquet_metadata('sales.parquet')"`),
        datafusion: df(`SELECT path_in_schema, encodings FROM parquet_metadata('sales.parquet')`),
        vortex: yes('vx tree array sales.vortex', 'Prints the full nested encoding tree with sizes.', 'nbytes'), motherduck: mdLocal, flowctl: noFlow } },
      { id: 'explain', title: 'Show a query plan', tech: ['SQL'], cells: {
        iceblood: ice(`EXPLAIN SELECT region FROM 'sales.parquet' WHERE amount > 8`),
        duckdb: duck(`EXPLAIN SELECT region FROM 'sales.parquet' WHERE amount > 8`), polars: pl(`EXPLAIN SELECT region FROM 'sales.parquet' WHERE amount > 8`),
        datafusion: df(`EXPLAIN SELECT region FROM 'sales.parquet' WHERE amount > 8`), vortex: vx('EXPLAIN SELECT region FROM data WHERE amount > 8'),
        motherduck: md('EXPLAIN SELECT count(*) FROM sample_data.nyc.taxi'), flowctl: noFlow } },
      { id: 'analyze', title: 'Measure a query as it runs', tech: ['SQL'], cells: {
        iceblood: ice(`EXPLAIN ANALYZE SELECT region FROM 'sales.parquet'`, 'Expected and actual rows, time and memory for each step.', 'elapsed'),
        duckdb: duck(`EXPLAIN ANALYZE SELECT region FROM 'sales.parquet'`, 'Timing and rows per operator.', 'Total Time'),
        polars: no('EXPLAIN ANALYZE is accepted, but prints the plan without timings.', `polars -c "EXPLAIN ANALYZE SELECT region FROM 'sales.parquet'"`, 'ESTIMATED ROWS'),
        datafusion: df(`EXPLAIN ANALYZE SELECT region FROM 'sales.parquet'`, 'The most detailed metrics of the three engines, down to pruned row groups.', 'elapsed_compute'),
        vortex: vx('EXPLAIN ANALYZE SELECT region FROM data', undefined, 'metrics'), motherduck: md('EXPLAIN ANALYZE SELECT count(*) FROM sample_data.nyc.taxi'), flowctl: noFlow } },
    ],
  },
  {
    id: 'transform', title: 'Transform with SQL',
    features: [
      { id: 'group-by-all', title: 'GROUP BY ALL', tech: ['SQL'], cells: {
        iceblood: ice(`SELECT region, count(*) FROM 'sales.csv' GROUP BY ALL`),
        duckdb: duck(`SELECT region, count(*) FROM 'sales.csv' GROUP BY ALL`), polars: pl(`SELECT region, count(*) FROM 'sales.csv' GROUP BY ALL`), datafusion: df(`SELECT region, count(*) FROM 'sales.csv' GROUP BY ALL`),
        vortex: vx('SELECT region, count(*) FROM data GROUP BY ALL'), motherduck: md('SELECT vendor_id, count(*) FROM trips GROUP BY ALL'), flowctl: noFlow } },
      { id: 'exclude', title: 'Select all columns except some', tech: ['SQL'], cells: {
        iceblood: ice(`SELECT * EXCLUDE (sold_on) FROM 'sales.csv'`),
        duckdb: duck(`SELECT * EXCLUDE (sold_on) FROM 'sales.csv'`), polars: pl(`SELECT * EXCLUDE (sold_on) FROM 'sales.csv'`), datafusion: df(`SELECT * EXCLUDE (sold_on) FROM 'sales.csv'`),
        vortex: vx('SELECT * EXCLUDE (sold_on) FROM data'), motherduck: md('SELECT * EXCLUDE (vendor_id) FROM trips'), flowctl: noFlow } },
      { id: 'qualify', title: 'Keep the first row per group', tech: ['SQL'], cells: {
        iceblood: ice(`SELECT * FROM 'sales.csv' QUALIFY row_number() OVER (PARTITION BY region ORDER BY id) = 1`),
        duckdb: duck(`SELECT * FROM 'sales.csv' QUALIFY row_number() OVER (PARTITION BY region ORDER BY id) = 1`),
        polars: pl(`SELECT * FROM 'sales.csv' QUALIFY row_number() OVER (PARTITION BY region ORDER BY id) = 1`),
        datafusion: df(`SELECT * FROM 'sales.csv' QUALIFY row_number() OVER (PARTITION BY region ORDER BY id) = 1`),
        vortex: vx('SELECT * FROM data QUALIFY row_number() OVER (PARTITION BY region ORDER BY id) = 1'),
        motherduck: md('SELECT * FROM trips QUALIFY row_number() OVER (PARTITION BY vendor_id ORDER BY pickup_at) = 1'), flowctl: noFlow } },
      { id: 'nested', title: 'Read a nested field', tech: ['JSON', 'SQL'], cells: {
        iceblood: ice(`SELECT geo.country FROM 'events.ndjson'`, undefined, 'DE'),
        duckdb: duck(`SELECT geo.country FROM 'events.ndjson'`, undefined, 'DE'), polars: pl(`SELECT geo.country FROM 'events.ndjson'`, undefined, 'DE'),
        datafusion: df(`CREATE EXTERNAL TABLE events STORED AS JSON LOCATION 'events.ndjson'; SELECT geo['country'] FROM events`, undefined, 'DE'),
        vortex: { s: 'unknown' }, motherduck: md('SELECT geo.country FROM events'), flowctl: noFlow } },
      { id: 'unnest', title: 'Turn a list into rows', tech: ['JSON', 'SQL'], cells: {
        iceblood: ice(`SELECT id, unnest(tags) AS tag FROM 'events.ndjson'`),
        duckdb: duck(`SELECT id, unnest(tags) AS tag FROM 'events.ndjson'`), polars: pl(`SELECT id, unnest(tags) AS tag FROM 'events.ndjson'`),
        datafusion: df(`CREATE EXTERNAL TABLE events STORED AS JSON LOCATION 'events.ndjson'; SELECT id, unnest(tags) AS tag FROM events`),
        vortex: { s: 'unknown' }, motherduck: md('SELECT id, unnest(tags) AS tag FROM events'), flowctl: noFlow } },
      { id: 'asof', title: 'Join on the nearest earlier time', tech: ['SQL'], cells: {
        iceblood: ice(`SELECT s.id, q.price FROM 'sales.csv' s ASOF JOIN 'quotes.csv' q ON s.sold_on >= q.quoted_on`, 'Condition goes in ON.', '11'),
        duckdb: duck(`SELECT s.id, q.price FROM 'sales.csv' s ASOF JOIN 'quotes.csv' q ON s.sold_on >= q.quoted_on`, 'Condition goes in ON.', '11'),
        polars: pl(`SELECT s.id, q.price FROM 'sales.csv' s ASOF JOIN 'quotes.csv' q MATCH_CONDITION (s.sold_on >= q.quoted_on)`, 'Condition goes in MATCH_CONDITION.', '11'),
        datafusion: df(`SELECT s.id, q.price FROM 'sales.csv' s ASOF JOIN 'quotes.csv' q MATCH_CONDITION (s.sold_on >= q.quoted_on)`, 'Condition goes in MATCH_CONDITION.', '11'),
        vortex: no('Only one file can be queried at a time.'), motherduck: md('SELECT s.id, q.price FROM sales s ASOF JOIN quotes q ON s.sold_on >= q.quoted_on'), flowctl: noFlow } },
      { id: 'pivot', title: 'Pivot rows into columns', tech: ['SQL'], cells: {
        iceblood: ice(`PIVOT 'sales.csv' ON region USING sum(amount) GROUP BY sold_on`, 'Finds the column values for you.'),
        duckdb: duck(`PIVOT 'sales.csv' ON region USING sum(amount) GROUP BY sold_on`, 'Finds the column values for you.'),
        polars: { s: 'partial', cmd: `polars -c "SELECT * FROM 'sales.csv' PIVOT (sum(amount) FOR region IN ('west', 'east'))"`, note: 'You must list every column value.' },
        datafusion: no('Parses, then reports it is not implemented. Use CASE expressions.', `datafusion-cli -c "SELECT * FROM 'sales.csv' PIVOT (sum(amount) FOR region IN ('west', 'east'))"`),
        vortex: no(undefined, `vx query --sql "SELECT * FROM data PIVOT (sum(amount) FOR region IN ('west', 'east'))" sales.vortex`), motherduck: md('PIVOT sales ON region USING sum(amount)'), flowctl: noFlow } },
      { id: 'sample', title: 'Take a random sample', tech: ['SQL'], cells: {
        iceblood: ice(`SELECT * FROM 'sales.csv' USING SAMPLE 2 ROWS`),
        duckdb: duck(`SELECT * FROM 'sales.csv' USING SAMPLE 2 ROWS`),
        polars: no('Reports that SAMPLE is not supported.', `polars -c "SELECT * FROM 'sales.csv' TABLESAMPLE (50 PERCENT)"`),
        datafusion: no('TABLESAMPLE is accepted but ignored: you get every row back, with no warning.', `datafusion-cli --format csv -q -c "SELECT count(*) FROM 'sales.csv' TABLESAMPLE (0 PERCENT)"`, '^4$'),
        vortex: no('TABLESAMPLE is accepted but ignored: you get every row back, with no warning.', `vx query --sql "SELECT count(*) AS c FROM data TABLESAMPLE (0 PERCENT)" sales.vortex`, '"c": 4'),
        motherduck: md('SELECT * FROM sample_data.nyc.taxi USING SAMPLE 100 ROWS'), flowctl: noFlow } },
      { id: 'macro', title: 'Define your own SQL function', tech: ['SQL'], cells: {
        iceblood: ice(`CREATE MACRO with_tax(x) AS x * 1.2; SELECT with_tax(10)`, undefined, '12'),
        duckdb: duck(`CREATE MACRO with_tax(x) AS x * 1.2; SELECT with_tax(10)`),
        polars: no(undefined, `polars -c "CREATE FUNCTION f(a INT) RETURNS INT RETURN a + 1"`), datafusion: no('Needs a function factory, which the CLI does not configure.', `datafusion-cli -c "CREATE FUNCTION f(INT) RETURNS INT RETURN 1"`),
        vortex: no(undefined, `vx query --sql "CREATE FUNCTION f(INT) RETURNS INT RETURN 1" sales.vortex`), motherduck: md('CREATE MACRO with_tax(x) AS x * 1.2'), flowctl: noFlow } },
    ],
  },
  {
    id: 'write', title: 'Convert and write files',
    features: [
      { id: 'to-parquet', title: 'Convert CSV to Parquet', tech: ['CSV', 'Parquet'], cells: {
        iceblood: ice(`COPY (SELECT * FROM 'sales.csv') TO 'out.parquet'`),
        duckdb: duck(`COPY (SELECT * FROM 'sales.csv') TO 'out.parquet'`), polars: pl(`COPY (SELECT * FROM 'sales.csv') TO 'out.parquet'`), datafusion: df(`COPY (SELECT * FROM 'sales.csv') TO 'out.parquet'`),
        vortex: vxOnly, motherduck: mdLocal, flowctl: noFlow } },
      { id: 'to-csv', title: 'Write results to CSV', tech: ['CSV'], cells: {
        iceblood: ice(`COPY (SELECT * FROM 'sales.parquet') TO 'out.csv'`),
        duckdb: duck(`COPY (SELECT * FROM 'sales.parquet') TO 'out.csv'`), polars: pl(`COPY (SELECT * FROM 'sales.parquet') TO 'out.csv'`), datafusion: df(`COPY (SELECT * FROM 'sales.parquet') TO 'out.csv'`),
        vortex: vx(`COPY (SELECT * FROM data) TO 'out.csv'`), motherduck: doc(`motherduck query "SELECT * FROM sample_data.nyc.taxi LIMIT 100" -o csv > out.csv`, 'Redirect the output.'), flowctl: noFlow } },
      { id: 'to-vortex', title: 'Convert Parquet to Vortex', tech: ['Parquet', 'Vortex'], cells: {
        iceblood: no(undefined, `iceblood "COPY (SELECT * FROM 'sales.parquet') TO 'out.vortex' (FORMAT vortex)"`),
        duckdb: duck(`INSTALL vortex; LOAD vortex; COPY (SELECT * FROM 'sales.parquet') TO 'out.vortex' (FORMAT vortex)`, 'Uses the vortex extension.'),
        polars: no(undefined, `polars -c "COPY (SELECT * FROM 'sales.parquet') TO 'out.vortex'"`), datafusion: no(undefined, `datafusion-cli -c "COPY (SELECT * FROM 'sales.parquet') TO 'out.vortex' STORED AS VORTEX"`),
        vortex: yes('vx convert sales.parquet --strategy compact', 'Writes sales.vortex next to the source.'), motherduck: mdLocal, flowctl: noFlow } },
      { id: 'to-arrow', title: 'Write an Arrow IPC file', tech: ['Arrow'], cells: {
        iceblood: no(undefined, `iceblood "COPY (SELECT * FROM 'sales.csv') TO 'out.arrow' (FORMAT arrow)"`),
        duckdb: { ...no('Not out of the box.', `duckdb -c "COPY (SELECT 1 AS a) TO 'out.arrow' (FORMAT arrow)"`), community: {
          cmd: `duckdb -c "INSTALL nanoarrow FROM community; LOAD nanoarrow; COPY (SELECT * FROM 'sales.csv') TO 'out.arrow' (FORMAT arrow)"`,
          note: 'Polars could read the file it wrote.' } },
        polars: pl(`COPY (SELECT * FROM 'sales.csv') TO 'out.arrow'`), datafusion: df(`COPY (SELECT * FROM 'sales.csv') TO 'out.arrow' STORED AS ARROW`),
        vortex: { s: 'unknown' }, motherduck: mdLocal, flowctl: noFlow } },
      { id: 'partitioned', title: 'Write one folder per value', tech: ['Parquet'], cells: {
        iceblood: ice(`COPY (SELECT * FROM 'sales.csv') TO 'out_dir' (FORMAT parquet, PARTITION_BY (region))`),
        duckdb: duck(`COPY (SELECT * FROM 'sales.csv') TO 'out_dir' (FORMAT parquet, PARTITION_BY (region))`),
        polars: no('COPY takes only FORMAT, HEADER, DELIMITER, QUOTE and NULL.', `polars -c "COPY (SELECT * FROM 'sales.csv') TO 'out_dir' (FORMAT parquet, PARTITION_BY (region))"`),
        datafusion: df(`COPY (SELECT * FROM 'sales.csv') TO 'out_dir/' STORED AS PARQUET PARTITIONED BY (region)`),
        vortex: { s: 'unknown' }, motherduck: mdLocal, flowctl: noFlow } },
      { id: 'compression', title: 'Choose Parquet compression', tech: ['Parquet'], cells: {
        iceblood: ice(`COPY (SELECT * FROM 'sales.csv') TO 'out.parquet' (COMPRESSION zstd)`),
        duckdb: duck(`COPY (SELECT * FROM 'sales.csv') TO 'out.parquet' (COMPRESSION zstd)`),
        polars: no('COPY has no compression option.', `polars -c "COPY (SELECT * FROM 'sales.csv') TO 'out.parquet' (COMPRESSION zstd)"`),
        datafusion: df(`COPY (SELECT * FROM 'sales.csv') TO 'out.parquet' OPTIONS (compression 'zstd(3)')`),
        vortex: vxOnly, motherduck: mdLocal, flowctl: noFlow } },
    ],
  },
  {
    id: 'iceberg-tables', title: 'Manage Iceberg tables',
    features: [
      { id: 'iceberg-create', title: 'Create an Iceberg table', tech: ['Iceberg', 'SQL'], cells: {
        duckdb: docPart(`duckdb -c "ATTACH 'warehouse' AS lake (TYPE iceberg, ENDPOINT 'https://catalog.example.com'); CREATE TABLE lake.shop.sales AS SELECT * FROM 'sales.csv'"`, 'Needs an Iceberg REST catalog.'),
        polars: no(undefined, `polars -c "COPY (SELECT * FROM 'sales.csv') TO 'lake' (FORMAT iceberg)"`), datafusion: no(undefined, `datafusion-cli -c "COPY (SELECT * FROM 'sales.csv') TO 'lake' STORED AS ICEBERG"`),
        iceblood: yes(`iceblood --folder lake "CREATE TABLE sales AS SELECT * FROM 'sales.csv'; SELECT count(*) FROM sales"`, 'Works in a plain folder or bucket, with no catalog.', '^4$'),
        vortex: vxOnly, motherduck: { s: 'unknown' }, flowctl: { s: 'unknown' } } },
      { id: 'iceberg-update', title: 'Change rows in an Iceberg table', tech: ['Iceberg', 'SQL'], cells: {
        duckdb: docPart(`duckdb -c "ATTACH 'warehouse' AS lake (TYPE iceberg, ENDPOINT 'https://catalog.example.com'); UPDATE lake.shop.orders SET amount = 0 WHERE id = 3"`, 'Needs an Iceberg REST catalog.'),
        polars: no('It cannot open Iceberg tables.', `polars -c "SELECT * FROM read_iceberg('warehouse/orders')"`), datafusion: no('It cannot open Iceberg tables.', `datafusion-cli -c "CREATE EXTERNAL TABLE t STORED AS ICEBERG LOCATION 'warehouse/orders'"`),
        iceblood: yes(`iceblood --folder warehouse "UPDATE orders SET amount = 0 WHERE id = 3; SELECT amount FROM orders WHERE id = 3"`, 'DELETE and MERGE are documented too.', '^0.0$'),
        vortex: vxOnly, motherduck: { s: 'unknown' }, flowctl: noFlow } },
      { id: 'iceberg-time-travel', title: 'Read an earlier version of a table', tech: ['Iceberg', 'SQL'], cells: {
        duckdb: duck(`INSTALL iceberg; LOAD iceberg; SELECT count(*) FROM iceberg_scan('warehouse/orders', snapshot_from_id = SNAPSHOT_ID)`, 'Replace SNAPSHOT_ID. iceberg_snapshots lists them.', '4'),
        polars: no('It cannot open Iceberg tables.', `polars -c "SELECT * FROM read_iceberg('warehouse/orders')"`), datafusion: no('It cannot open Iceberg tables.', `datafusion-cli -c "CREATE EXTERNAL TABLE t STORED AS ICEBERG LOCATION 'warehouse/orders'"`),
        iceblood: yes(`iceblood --folder warehouse "SELECT count(*) FROM orders VERSION AS OF SNAPSHOT_ID"`, 'Replace SNAPSHOT_ID. iceberg_snapshots lists them. TIMESTAMP AS OF works too.', '^4$'),
        vortex: vxOnly, motherduck: { s: 'unknown' }, flowctl: noFlow } },
    ],
  },
  {
    id: 'script', title: 'Use in scripts',
    features: [
      { id: 'one-shot', title: 'Run one query and exit', tech: ['SQL'], cells: {
        iceblood: ice('SELECT 42'),
        duckdb: duck('SELECT 42'), polars: pl('SELECT 42'), datafusion: df('SELECT 42'), vortex: vx('SELECT 42'), motherduck: md('SELECT 42'), flowctl: noFlow } },
      { id: 'sql-file', title: 'Run a SQL file', tech: ['SQL'], cells: {
        iceblood: yes('iceblood --file report.sql', undefined, '42'),
        duckdb: yes('duckdb -f report.sql', undefined, '42'), polars: yes('polars -f report.sql', undefined, '42'), datafusion: yes('datafusion-cli -f report.sql', undefined, '42'),
        vortex: no('SQL is passed with --sql only.'), motherduck: doc('motherduck query --file report.sql'), flowctl: noFlow } },
      { id: 'sql-stdin', title: 'Pipe SQL in', tech: ['SQL', 'Pipes'], cells: {
        iceblood: yes('cat report.sql | iceblood', undefined, '42'),
        duckdb: yes('cat report.sql | duckdb', undefined, '42'), polars: yes('cat report.sql | polars', undefined, '42'), datafusion: yes('cat report.sql | datafusion-cli -q', undefined, '42'),
        vortex: no('SQL is passed with --sql only.'), motherduck: { s: 'unknown' }, flowctl: noFlow } },
      { id: 'data-stdin', title: 'Pipe data in', tech: ['CSV', 'Pipes'], cells: {
        iceblood: no('Reading /dev/stdin fails on macOS.', `cat sales.csv | iceblood "SELECT count(*) FROM read_csv('/dev/stdin')"`),
        duckdb: yes(`cat sales.csv | duckdb -c "SELECT count(*) FROM read_csv('/dev/stdin')"`, undefined, '4'),
        polars: no('Reading /dev/stdin fails on macOS.', `cat sales.csv | polars -c "SELECT count(*) FROM read_csv('/dev/stdin')"`),
        datafusion: yes(`cat sales.csv | datafusion-cli -c "CREATE EXTERNAL TABLE sales STORED AS CSV LOCATION '/dev/stdin' OPTIONS ('format.has_header' 'true'); SELECT count(*) FROM sales"`, undefined, '4'),
        vortex: no('Takes a file path.'), motherduck: no('Runs in the cloud, on tables it can reach.'), flowctl: no() } },
      { id: 'json-out', title: 'Print results as JSON', tech: ['JSON', 'Pipes'], cells: {
        iceblood: yes(`iceblood --mode json "SELECT * FROM 'sales.csv'"`, 'Use jsonlines for one object per line.', '"region":"west"'),
        duckdb: yes(`duckdb -json -c "SELECT * FROM 'sales.csv'"`, 'Use -jsonlines for one object per line.', '"region":"west"'),
        polars: yes(`polars --format ndjson -c "SELECT * FROM 'sales.csv'"`, 'One object per line.', '"region":"west"'),
        datafusion: yes(`datafusion-cli -q --format json -c "SELECT * FROM 'sales.csv'"`, 'Use nd-json for one object per line.', '"region":"west"'),
        vortex: vx('SELECT * FROM data', 'Always JSON, with the schema included.', '"region": "west"'), motherduck: doc(`motherduck query "SELECT 42 AS answer" -o json`), flowctl: doc('flowctl catalog list -o json', 'Applies to catalog output rather than query results.') } },
      { id: 'csv-out', title: 'Print results as CSV', tech: ['CSV', 'Pipes'], cells: {
        iceblood: ice(`SELECT * FROM 'sales.csv'`, 'The default outside the shell. Timing goes to standard error.', '1,west'),
        duckdb: yes(`duckdb -csv -c "SELECT * FROM 'sales.csv'"`, undefined, '1,west'), polars: yes(`polars --format csv -c "SELECT * FROM 'sales.csv'"`, undefined, '1,west'),
        datafusion: yes(`datafusion-cli -q --format csv -c "SELECT * FROM 'sales.csv'"`, undefined, '1,west'), vortex: no('Prints JSON only.'),
        motherduck: doc(`motherduck query "SELECT 42 AS answer" -o csv`), flowctl: no('Prints a table, JSON or YAML.') } },
      { id: 'markdown-out', title: 'Print results as Markdown', tech: ['Pipes'], cells: {
        iceblood: yes(`iceblood --mode markdown "SELECT * FROM 'sales.csv'"`, undefined, '\\|--'),
        duckdb: yes(`duckdb -markdown -c "SELECT * FROM 'sales.csv'"`, undefined, '\\|--'),
        polars: no(undefined, `polars --format markdown -c "SELECT 1"`), datafusion: no(undefined, `datafusion-cli --format markdown -c "SELECT 1"`), vortex: no('Prints JSON only.'), motherduck: no('Prints a table, JSON or CSV.'), flowctl: no('Prints a table, JSON or YAML.') } },
      { id: 'parquet-stdout', title: 'Stream Parquet to standard output', tech: ['Parquet', 'Pipes'], cells: {
        iceblood: no('Refuses to write to /dev/stdout.', `iceblood "COPY (SELECT * FROM 'sales.csv') TO '/dev/stdout' (FORMAT parquet)"`),
        duckdb: yes(`duckdb -c "COPY (SELECT * FROM 'sales.csv') TO '/dev/stdout' (FORMAT parquet)" | head -c 4`, undefined, 'PAR1'),
        polars: yes(`polars --format parquet -c "SELECT * FROM 'sales.csv'" | head -c 4`, 'arrow-stream works the same way.', 'PAR1'),
        datafusion: no('No binary output format.', `datafusion-cli --format parquet -c "SELECT 1"`), vortex: no('Prints JSON only.'), motherduck: no('Prints a table, JSON or CSV.'), flowctl: noFlow } },
      { id: 'read-only', title: 'Block writes', tech: ['Safety'], cells: {
        iceblood: part(`iceblood --safe-mode "SELECT 1"`, 'Safe mode blocks all external files, reads included. Add READ_ONLY to ATTACH to protect a catalog.'),
        duckdb: part(`duckdb -safe -c "SELECT 1"`, 'Safe mode blocks all file access, reads included. -readonly protects only the database file.'),
        polars: yes(`polars --read-only -c "SELECT * FROM 'sales.csv'"`, 'Reads still work; COPY to a file is refused.'),
        datafusion: no(undefined, `datafusion-cli --read-only -c "SELECT 1"`), vortex: no(undefined, `vx query --read-only --sql "SELECT 1" sales.vortex`), motherduck: { s: 'unknown' }, flowctl: noFlow } },
      { id: 'memory', title: 'Cap memory use', tech: ['Safety'], cells: {
        iceblood: yes(`iceblood --memory 1000 "SELECT count(*) FROM 'sales.csv'"`, 'In MB.'),
        duckdb: duck(`SET memory_limit = '1GB'; SELECT count(*) FROM 'sales.csv'`), polars: no('No option for it.'),
        datafusion: yes(`datafusion-cli -m 1g -c "SELECT count(*) FROM 'sales.csv'"`, 'Use -d to cap spill space on disk.'), vortex: no('No option for it.'), motherduck: { s: 'unknown' }, flowctl: noFlow } },
      { id: 'timeout', title: 'Set a query timeout', tech: ['Safety'], cells: {
        iceblood: ice(`SET max_execution_time = 5000; SELECT count(*) FROM 'sales.csv'`, 'In milliseconds.'),
        duckdb: duck(`SET max_execution_time = 5000; SELECT count(*) FROM 'sales.csv'`, 'In milliseconds.'), polars: no('No option for it.'), datafusion: no('No option for it.'), vortex: no('No option for it.'),
        motherduck: doc('motherduck query --file report.sql --timeout 600', 'In seconds. The default is 120.'), flowctl: docPart('flowctl preview --source flow.yaml --timeout 30s', 'For previews, not queries.') } },
    ],
  },
  {
    id: 'interactive', title: 'Work interactively',
    features: [
      { id: 'repl', title: 'Interactive SQL shell', tech: ['SQL'], cells: {
        iceblood: doc('iceblood', 'Modeled on the DuckDB shell.'),
        duckdb: doc('duckdb'), polars: no('Says so itself: "polars has no interactive shell".', 'polars -c'), datafusion: doc('datafusion-cli'), vortex: no('vx browse is interactive, but has no SQL prompt.'), motherduck: no('Use the DuckDB CLI for a shell.'), flowctl: noFlow } },
      { id: 'visual', title: 'Visual browser', tech: [], cells: {
        iceblood: doc('iceblood notebook', 'SQL and Markdown cells in a native window.'),
        duckdb: doc('duckdb -ui', 'Opens a web interface.'), polars: no('No option for it.'), datafusion: no('No option for it.'),
        vortex: doc('vx browse sales.vortex', 'Explores the file layout in the terminal.'), motherduck: docPart('motherduck dive watch my_dive', 'Live preview of an app you are building.'), flowctl: no('Use the Estuary web app.') } },
      { id: 'function-help', title: 'Look up a SQL function', tech: ['SQL'], cells: {
        iceblood: ice(`SELECT function_name, description FROM duckdb_functions() WHERE function_name = 'regexp_replace'`, undefined, 'replaces the matching'),
        duckdb: yes('duckdb -manual regexp_replace', 'Prints a full manual page.', 'SIGNATURE'),
        polars: part(`polars -c "SHOW FUNCTIONS LIKE '%date%'"`, 'Lists names only.'),
        datafusion: df(`SHOW FUNCTIONS LIKE 'regexp_replace'`, 'Includes arguments and a description.'), vortex: { s: 'unknown' }, motherduck: { s: 'unknown' }, flowctl: noFlow } },
      { id: 'startup', title: 'Load settings at startup', tech: [], cells: {
        iceblood: doc(`iceblood --init setup.sql "SHOW SCHEMAS"`, 'Reads ~/.iceblood/init.sql by default.'),
        duckdb: doc('duckdb -init setup.sql', 'Also reads ~/.duckdbrc.'), polars: no('No option for it.'), datafusion: doc('datafusion-cli --rc setup.sql', 'Also reads ~/.datafusionrc.'), vortex: no('No option for it.'), motherduck: no('No option for it.'), flowctl: docPart('flowctl --profile staging catalog list', 'Named profiles for accounts and endpoints.') } },
      { id: 'persist', title: 'Save tables between sessions', tech: ['SQL'], cells: {
        iceblood: yes(`iceblood --folder shop "CREATE TABLE sales AS SELECT * FROM 'sales.csv'"`, 'Saved as an Iceberg table, which other engines can read.'),
        duckdb: yes(`duckdb shop.db -c "CREATE TABLE sales AS SELECT * FROM 'sales.csv'"`, 'Open the same file again to continue.'),
        polars: no('Tables last for one run. Write files instead.'), datafusion: no('Tables last for one session. Write files instead.'), vortex: no(), motherduck: md('CREATE TABLE my_db.main.sales AS SELECT 1 AS id', 'Stored in your MotherDuck account.'), flowctl: noFlow } },
    ],
  },
  {
    id: 'pipelines', title: 'Build and run pipelines',
    features: [
      { id: 'login', title: 'Sign in to a hosted service', tech: ['Cloud'], cells: {
        iceblood: docPart('iceblood login --endpoint <url> --output <file>', 'Signs in to an iceblood server that you or your team run.'),
        duckdb: no('Runs locally, with no account.'), polars: no('Runs locally, with no account.'), datafusion: no('Runs locally, with no account.'), vortex: no('Runs locally, with no account.'),
        motherduck: doc('motherduck login', 'In CI, set MOTHERDUCK_TOKEN instead.'), flowctl: doc('flowctl auth login', 'Without a browser, use flowctl auth token --token.') } },
      { id: 'deploy', title: 'Deploy a pipeline from local files', tech: ['Cloud', 'CI'], cells: {
        iceblood: no(),
        duckdb: no(), polars: no(), datafusion: no(), vortex: no(),
        motherduck: doc('motherduck flight push my_flight', 'A Flight is a Python script.'), flowctl: doc('flowctl catalog publish --source flow.yaml --auto-approve', 'Specs are YAML. --auto-approve is required in scripts.') } },
      { id: 'pull', title: 'Pull a deployed pipeline to edit', tech: ['Cloud', 'CI'], cells: {
        iceblood: no(),
        duckdb: no(), polars: no(), datafusion: no(), vortex: no(),
        motherduck: doc('motherduck flight pull <id-or-url>'), flowctl: doc('flowctl catalog pull-specs --name acmeCo/orders') } },
      { id: 'test', title: 'Test or preview before deploying', tech: ['CI'], cells: {
        iceblood: no(),
        duckdb: no(), polars: no(), datafusion: no(), vortex: no(),
        motherduck: docPart('motherduck dive watch my_dive', 'Dives have a local preview. The Flight commands do not list one.'), flowctl: doc('flowctl preview --source flow.yaml', 'Needs Docker or Podman. Previews make live changes to connected endpoints. catalog test runs your catalog tests.') } },
      { id: 'logs', title: 'Read logs from a running task', tech: ['Cloud'], cells: {
        iceblood: no(),
        duckdb: no(), polars: no(), datafusion: no(), vortex: no(),
        motherduck: doc('motherduck flight logs my_flight --run 4'), flowctl: doc('flowctl task logs --task acmeCo/orders') } },
      { id: 'history', title: 'See past versions', tech: ['Cloud'], cells: {
        iceblood: no(),
        duckdb: no(), polars: no(), datafusion: no(), vortex: no(),
        motherduck: doc('motherduck flight list-versions my_flight'), flowctl: doc('flowctl catalog history --name acmeCo/orders') } },
      { id: 'secrets', title: 'Manage secrets', tech: ['Cloud', 'Safety'], cells: {
        iceblood: docPart(`iceblood "CREATE SECRET (TYPE iceberg, CLIENT_ID '...', CLIENT_SECRET '...')"`, 'For catalogs and storage. Keep it in ~/.iceblood/init.sql to load it every time.'),
        duckdb: docPart(`duckdb -c "CREATE PERSISTENT SECRET my_s3 (TYPE s3, KEY_ID '...', SECRET '...')"`, 'Stored on your machine, for reaching remote data.'), polars: no('Uses your AWS profile or environment.'), datafusion: no('Credentials go in table options or the environment.'), vortex: no(),
        motherduck: doc('motherduck flight create-secret my_api --secrets-file ./secrets.env'), flowctl: doc('echo "$TOKEN" | flowctl secret set acmeCo/orders/token') } },
    ],
  },
];

export const allFeatures = useCases.flatMap((u) => u.features.map((f) => ({ ...f, useCase: u })));
export const technologies = [...new Set(allFeatures.flatMap((f) => f.tech))].sort((a, b) => a.localeCompare(b));
export const cellFor = (f: Feature, id: CliId): Cell => f.cells[id] ?? { s: 'unknown' };
