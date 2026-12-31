# Data CLIs to add next

Already on the site: DuckDB, Polars, DataFusion, Iceblood, Vortex, MotherDuck, Estuary.

None of the tools below have been tested yet. Roughly in the order I would add them.

## 1. Closest rivals to the current three

They fill in most rows of the existing table.

| Tool | Command | Why |
|---|---|---|
| ClickHouse Local | `clickhouse local` | SQL over local and remote files, with many formats |
| SQLite | `sqlite3` | The baseline everyone already has |
| qsv | `qsv` | CSV toolkit made of subcommands instead of SQL |
| Miller | `mlr` | awk, cut, join and sort for CSV and JSON |
| xan | `xan` | CSV processing in the terminal |

## 2. Warehouse and platform CLIs

They compare well with MotherDuck.

| Tool | Command |
|---|---|
| Snowflake CLI | `snow` |
| BigQuery | `bq` |
| Databricks | `databricks` |
| Trino | `trino` |

## 3. Pipelines and transformation

They compare well with Estuary, and need new rows such as incremental runs, tests and lineage.

| Tool | Command |
|---|---|
| dbt | `dbt` |
| SQLMesh | `sqlmesh` |
| dlt | `dlt` |
| Sling | `sling` |

## 4. Database shells and viewers

| Tool | Command |
|---|---|
| psql | `psql` |
| pgcli | `pgcli` |
| usql | `usql` |
| VisiData | `vd` |
| sqlite-utils | `sqlite-utils` |
