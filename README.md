# GTA San Andreas Save Engine

A schema-driven TypeScript reader and writer for classic PC GTA San Andreas `.b` save files. It validates the standard file size and checksum, then decodes all 28 blocks in order into typed data. The parser retains unknown fields and embedded references for further analysis. It does not certify that a parsed save will load in every installation.

This npm workspace contains `gtasa-save-engine` and `gtasa-chronicle`, the planned application for comparing and tracking saved playthroughs. Chronicle development begins after the engine is complete. Domain lookups are planned.

## Documentation

- [Save format](docs/save-format.md) — file structure, representations, the 28 blocks, and compatibility.
- [Binary layout](docs/binary-layout.md) — generated field order, widths, offsets, counts, nesting, and bitfields.
- [Field evidence](docs/field-evidence.md) — generated declaration index and the evidence for each field's layout, meaning, and disposal.
- [Research findings](docs/research-findings.md) — source comparison, executable observations, and reproducible checks.

## Inspect a save

Install dependencies with `npm ci` when needed. Run the development CLI from the repository root.

```sh
npm run dev -- /path/to/GTASAsf1.b
npm run dev -- /path/to/GTASAsf1.b --blocks block03,block12
npm run dev -- /path/to/GTASAsf1.b --verbose
npm run typecheck
```

With no path, the CLI looks for `GTASAsf1.b` in the engine workspace. `--blocks` accepts exact block IDs or unambiguous prefixes and filters the printed result after parsing and validation. `--verbose` includes disposable values. The CLI prints non-finite numbers as JSON `null`. Use the TypeScript parser directly to distinguish those numbers from actual `null` values.

The parser is exposed in the [engine source](packages/gtasa-save-engine/src/parser.ts). `parse(rawData)` accepts bytes and returns the inferred `GtaSave` in concise mode. `parse(rawData, { mode: "verbose" })` returns `VerboseGtaSave`. Both modes consume and validate the same bytes and keep values of unknown relevance. Pass `{ metadata: customMetadata }` to read another layout. A concrete catalog provides an inferred return type. A catalog typed only as `SaveMetadata` returns `ParsedStruct`, whose lookups may return `undefined`.

The default profile requires 202,752 bytes and a little-endian checksum that includes the padding after block 27. The parser interprets through block 27 and omits tail and checksum from its result. Console, mobile, and Definitive Edition variants are outside scope. See the [compatibility notes](docs/save-format.md#compatibility-and-writing) for distinctions between layout validation and compatibility with a particular game and resource set.

## Write a save

Pass the parsed object to the [serializer](packages/gtasa-save-engine/src/serializer.ts). It uses the GTA San Andreas catalog by default. With a custom layout, pass the same catalog as the second argument to `serialize(save, metadata)`.

```typescript
import { parse } from "./packages/gtasa-save-engine/src/parser";
import { serialize } from "./packages/gtasa-save-engine/src/serializer";

const save = parse(rawData);
const encoded = serialize(save); // Uint8Array
```

The writer accepts parsed objects with any subset of disposable fields. It writes supplied values and fills omitted disposable fields with zeros within the layout constraints. It rejects unknown properties and missing required fields. Use `parse(rawData, { mode: "verbose" })` to retain disposable values such as the padding next to a malformed garage name. Use the in-memory result of `parse` for round trips to keep non-finite numbers.

The serializer rebuilds structural prefixes, emits zero-filled tail padding and calculates the checksum. See [compatibility and writing](docs/save-format.md#compatibility-and-writing) for normalization rules and validation limits.

## Run the engine tests

Run `npm test` from the repository root or the engine workspace. The command first checks the TypeScript tests and then runs the runtime suite with Vitest. Fixtures use artificial schemas and bytes to exercise the reader, writer and DSL. The game catalog and private save corpus are outside the suite's scope.

## Regenerate the format references

```sh
npm run docs:generate
npm run docs:check
```

Both commands run locally with the workspace's existing TypeScript tooling. They use [the catalog](packages/gtasa-save-engine/src/schemas/saveMetadata.ts) directly. `docs:check` re-renders both generated files in memory, validates evidence coverage and checks that the files on disk match.

Edit the catalog for layout changes and [the evidence records](docs/evidence/records.json) for editorial changes. Evidence groups list exact `scope.field` or `scope.field.bitMember` keys. Later, more specific groups refine the physical and semantic labels of those declarations. A field that is added, removed or renamed requires reviewing these records. The [stats source index](docs/evidence/stats.json) maps ordered statistic slots to source aliases and IDs independently of the engine's field names. Keep explanatory prose in the format guide or the research findings and regenerate the two reference files after edits.

## Acknowledgements

The format documentation builds on work by the GTAMods Wiki contributors, Seemann, OrionSR, the gta-reversed and Plugin-SDK communities, and other researchers listed in the [source notes](docs/research-findings.md#sources-and-method).

## License

MIT.
