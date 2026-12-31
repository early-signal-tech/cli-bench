# CLI Bench

Compares command-line tools: what each can do, and the exact command for it in each one. Data tools only for now.

```sh
npm install
npm run dev      # local site
npm run build    # static site in dist/
npm run verify   # re-run every tested command against fixtures/
```

## Where things are

- `src/data/clis.ts`: the tools, their versions, and install commands
- `src/data/features.ts`: use cases, features, and one cell per tool
- `fixtures/`: the small files the commands run on
- `scripts/verify.ts`: checks the claims
- `Next.md`: data tools to add. `Later.md`: other industries.

## How a cell works

Each cell is `yes`, `partial`, `no` or `unknown`, with a command and an optional note.

- `yes` and `partial` commands must exit successfully, and match `expect` if it is set.
- `no` can carry a `probe`: a command that should fail. Set `expect` when the tool accepts the command but gives the wrong result.
- `community` shows a third-party add-on beside a `no`. It never earns a checkmark, and `verify` does not run it. DuckDB is judged out of the box: built-in features plus core extensions.
- `docs: true` means nobody ran it. The site labels it "From docs".

`npm run verify` skips tools that are not on your PATH. Commands run in a temporary copy of `fixtures/`. Checks on an Iceberg table need `iceblood`, which creates it. The script needs a network connection, and DuckDB downloads the `vortex`, `excel` and `iceberg` extensions to `~/.duckdb` if they are missing.

## Adding a tool

1. Add its id and entry in `src/data/clis.ts`.
2. Add cells in `src/data/features.ts`. Missing cells show as "Not checked".
3. Run `npm run verify`. Head to head pages are generated for every pair, and a phrasebook page for every feature.
