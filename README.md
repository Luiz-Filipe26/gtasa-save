# GTA San Andreas Save Engine

A schema-driven TypeScript reader and writer for classic PC GTA San Andreas `.b` save files. It validates the standard file size and checksum, then decodes all 28 blocks in order into typed data. The parser retains unknown fields and embedded references for further analysis. It does not certify that a parsed save will load in every installation.

This npm workspace contains `gtasa-save-engine` and `gtasa-chronicle`, the planned application for comparing and tracking saved playthroughs. Chronicle development begins after the engine is complete. The engine also provides independent semantic lookups and conversions for parsed values.

## Documentation

- [Save format](docs/save-format.md) — file structure, representations, the 28 blocks, and compatibility.
- [Binary layout](docs/binary-layout.md) — generated field order, widths, offsets, counts, nesting, and bitfields.
- [Field evidence](docs/field-evidence.md) — generated declaration index and the evidence for each field's layout, meaning, and disposal.
- [Research findings](docs/research-findings.md) — source comparison, executable observations, and reproducible checks.
- [Semantic interpretation](docs/semantic-interpretation.md) — field lookups, conversions, contextual interpretation and bundled classic PC catalogs.

## Inspect a save

Install dependencies with `npm ci` when needed. Run the development CLI from the repository root or the engine workspace.

```sh
npm run --silent dev -- --help
npm run --silent dev -- /path/to/GTASAsf1.b
npm run --silent dev -- /path/to/GTASAsf1.b --blocks block03,block12 --verbose
```

Provide exactly one save path. Relative paths resolve from the directory where you invoked the command, including when npm runs it in a workspace. Use `--help` or `-h` without a save path to see the full usage.

On success, the CLI prints a single JSON object keyed by block ID. The `--silent` flag suppresses npm's own script banners. `--blocks` filters the output after parsing and validation. Its comma-separated selectors match exact block IDs first, then unambiguous prefixes. `--verbose` includes disposable values. The CLI prints non-finite numbers as JSON `null`. Use the TypeScript parser directly to distinguish those numbers from actual `null` values.

Import the binary API from `gtasa-save-engine`. `parse(rawData)` accepts bytes and returns `GtaSave` in concise mode. `parse(rawData, { mode: "verbose" })` returns `VerboseGtaSave`. Both modes use the same classic PC catalog and retain values of unknown relevance.

Use the read-only `saveMetadata` to inspect the concrete format. The `Metadata` namespace contains the DSL grammar types, such as `Metadata.SaveMetadata` and `Metadata.FieldDef`, and the runtime constants `Metadata.ConditionMode`, `Metadata.INTEGER_SIZES` and `Metadata.PRIMITIVE_SIZES`.

Import semantic operations separately from `gtasa-save-engine/semantic`. The binary entry point can be used without loading the semantic reference data. Both workspace entry points expose TypeScript for the project's development tooling and bundlers. See [Semantic interpretation](docs/semantic-interpretation.md).

The default profile requires 202,752 bytes and a little-endian checksum that includes the padding after block 27. The parser interprets through block 27 and omits tail and checksum from its result. Console, mobile, and Definitive Edition variants are outside scope. See the [compatibility notes](docs/save-format.md#compatibility-and-writing) for distinctions between layout validation and compatibility with a particular game and resource set.

## Write a save

Pass a `GtaSaveInput` to `serialize(save)`. Both concise and verbose parsed objects meet this contract.

```typescript
import { parse, serialize } from "gtasa-save-engine";

const save = parse(rawData);
const encoded = serialize(save); // Uint8Array
```

The writer accepts parsed objects with any subset of disposable fields. It writes supplied values and fills omitted disposable fields with zeros within the layout constraints. It rejects unknown properties and missing required fields. Use `parse(rawData, { mode: "verbose" })` to retain disposable values such as the padding next to a malformed garage name. Use the in-memory result of `parse` for round trips to keep non-finite numbers.

The serializer rebuilds structural prefixes, emits zero-filled tail padding and calculates the checksum. See [compatibility and writing](docs/save-format.md#compatibility-and-writing) for normalization rules and validation limits.

## Run the engine tests

Run `npm test` from the repository root or the engine workspace. The command first checks the TypeScript tests and then runs the runtime suite with Vitest. Binary engine tests use artificial schemas and bytes to exercise the reader, writer and DSL. Semantic API tests also exercise the bundled reference catalogs. The private save corpus is outside the test suite.

## Regenerate the format references

```sh
npm run docs:generate
npm run docs:check
```

Both commands run locally with the workspace's existing TypeScript tooling. They use [the catalog](packages/gtasa-save-engine/src/game/saveMetadata.ts) directly. `docs:check` re-renders both generated files in memory, validates evidence coverage and checks that the files on disk match.

Edit the catalog for layout changes and [the evidence records](docs/evidence/records.json) for editorial changes. Evidence groups list exact `scope.field` or `scope.field.bitMember` keys. Later, more specific groups refine the physical and semantic labels of those declarations. A field that is added, removed or renamed requires reviewing these records. The [stats source index](docs/evidence/stats.json) maps ordered statistic slots to source aliases and IDs independently of the engine's field names. Keep explanatory prose in the format guide or the research findings and regenerate the two reference files after edits.

## Acknowledgements

The format documentation builds on work by the GTAMods Wiki contributors, Seemann, OrionSR, the gta-reversed and Plugin-SDK communities, and other researchers listed in the [source notes](docs/research-findings.md#sources-and-method).

## License

MIT.
