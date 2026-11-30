# GTA San Andreas Save Engine

A schema-driven parser for GTA San Andreas save files (`.b`). The repository also contains a placeholder for `gtasa-chronicle`, a planned application for tracking how a save changes over time.

## Why

A GTA SA save stores a sequence of fixed and variable-length binary blocks, followed by padding and a checksum. Some blocks contain copies of in-memory structures, and others serialize selected fields. The format carries no field names or embedded schema. Community documentation such as the GTAMods Wiki provides a starting point for interpreting the bytes.

This project turns that raw format into structured, typed data (JSON), which makes two things possible:

- **Semantic diffing between saves.** Comparing two `.b` files byte-by-byte is close to useless, since volatile fields (frame timers, tick time, absolute pointers) change on almost every save regardless of what happened in-game. A structured parse lets you diff on meaning instead — "money changed from X to Y", "current interior changed" — while ignoring the noise.
- **A verifiable, machine-checked description of the format.** The parser is driven by a declarative schema (`saveMetadata`), rather than hardcoded per-field logic. That schema is, in effect, executable documentation: if it is wrong, parsing fails or produces visibly wrong output, instead of silently drifting from reality the way prose documentation can.

## What's in this repo

This is a monorepo with two packages:

- **`gtasa-save-engine`** reads the modeled blocks of a `.b` file and prints JSON through a development CLI.
- **`gtasa-chronicle`** is reserved for a future terminal UI and watcher. Development begins after the engine is complete.

## How the parser works

In TypeScript, `parse(rawData)` returns the inferred `GtaSave` in concise mode. Use `parse(rawData, { mode: "verbose" })` to include disposable fields and obtain `VerboseGtaSave`. Both modes read and validate the same bytes. Disposable fields stay available to conditions and references during interpretation. Values of unknown relevance remain in both modes.

Pass a concrete catalog with `parse(rawData, { metadata: customMetadata })` to infer its modeled blocks. A catalog returned by `selectBlocks` makes those blocks optional, and one typed only as `SaveMetadata` returns `ParsedStruct`. The inferred types describe the shape of a successful read. Offsets, lengths, and input validation remain runtime concerns.

File validation follows the catalog. `fileSize` declares the exact byte length. `byteSumChecksumAtEndType` declares the integer type of a trailing checksum equal to the sum of all preceding bytes. The interpreter receives only the bytes before the checksum. The built-in classic PC catalog declares `fileSize: 0x31800` and a little-endian `uint32` checksum that covers the padding after block `27`. Both declarations are optional and survive `selectBlocks`. To interpret a fragment, use metadata with both properties omitted.

The interpreter walks the field declarations in `saveMetadata` against the binary buffer. The catalog describes each block using scalar values, vectors, nested structs, arrays, bitfields, and other declarative encodings.

This means:

- Existing encodings can describe new blocks through schema entries alone.
- Two layout styles from the source documentation are supported directly. Offset layouts use positions relative to the start of the block payload or nested structure. Sequential layouts advance the cursor as fields are read.
- Array fields can use a fixed count, a count read before the array, a count or byte budget from an earlier field, or an integer terminator checked at the start of each element.
- Conditional fields, bit flags, struct nesting, and non-trivial memory layouts (such as an array stored in a different order than its logical shape) are all expressible in the schema without special-casing the engine.

A schema with `sizePrefix` declares whether the prefix is validated and uses `sizeGuard` for the body size. The body size excludes the prefix, and the parsed result omits the prefix. The classic PC loader inspected for block `02` consumes the ped and object prefixes without comparing their values. The catalog follows that behavior and checks the size consumed by each body.

Bitfield declarations cover every bit in a stored word exactly once. A single `bit` produces a boolean and an inclusive `startBit`–`endBit` range produces an unsigned integer. An optional sentinel takes precedence and produces `null`, including for array elements.

`text` reads a fixed-capacity NUL-terminated field with an explicit encoding. The result is a string for valid content or `{ invalidBytes: "…" }` with the full field in hexadecimal. `opaque` always returns hexadecimal bytes. The translated GXT save title remains opaque pending a verified codec.

For a prefixed array, `adjustment` is added to the stored count to determine how many elements to read. A terminated array consumes its marker once and returns the preceding elements. These framing values are omitted from the result. A future writer will derive the stored count as the array length minus the adjustment and emit a terminator after the last element where required.

When inspecting selected blocks, the parser skips intervening payloads by scanning for the next `BLOCK` signature. This is a heuristic for format investigation. A matching sequence can occur inside a payload.

## Status

The default catalog reads all 28 blocks sequentially. A corpus of 117 classic PC saves verified 3,276 block boundaries. Blocks `07` (phone info), `13` (ped generators), and `14` (audio script objects) have empty payloads in those saves and appear as empty objects. Block `15` models the fixed player-info record, `16` named statistics and homogeneous tables, `17` all 210 physical set-piece slots, and `19` 32 records of named pedestrian relationship flags. Block `18` returns `resourceStreamingFlags`, with 26,316 entries indexed by streaming ID. The table includes models, textures, scripts, and other resources. The `0xff` sentinel appears as `null`.

Block `06` stores the remaining weapon-pickup tips in `weaponPickupHelpMessagesRemaining`. Packed pickup and vehicle generator coordinates are objects with three signed 16-bit components. Divide each component by 8 to obtain world coordinates. For vehicle generators, multiply `headingPacked` by `360 / 256` to obtain an angle in degrees. The inspected PC executable divides the packed Set Piece coordinates by 4.

Block `20` returns raw `tagAlphas`. The game counts a tag as completed when its alpha exceeds 228. Block `21` returns `iplRequestFlags`, where array index `i` corresponds to pool slot `i + 1`. Slot `0` (`generic`) counts toward the stored capacity and has no flag in the save. Blocks `22`–`24` contain shopping state, gang wars, and unique stunt jumps.

Block `25` preserves the entry-exit stack and the directed connections. The `int16(-1)` at the start of a record ends the connection array. The same value in a record's destination field means the entry is unlinked. Block `26` preserves radio histories and the radio's own snapshot of progress flags. Block `27` holds five user 3D marker slots. The default parse stops at the end of block `27`. The result contains the decoded blocks.

## Reverse serialization and domain lookups

The planned writer will produce valid saves that preserve the persisted game state. It will retain opaque state such as SCM data and fields whose relevance is still unknown. Proven irrelevant data can be normalized, and derivable structures such as file padding can be regenerated. Byte-for-byte comparisons help verify round trips. Semantic equivalence is the requirement. The planned writer will fill the tail with zeros and calculate the checksum over the emitted bytes. Compatibility still needs confirmation through a complete load in the game.

The Save Engine will offer domain lookups for original IDs such as vehicles, weapons, and missions. The parser will continue to return those IDs. The catalog representation will be private to the engine, with a lookup function and public types for consumers. Associations between the schema and domains are still under design.

## Development

When dependency installation is necessary, use `npm ci` on the platform where you run the project. Run these commands from the repository root.

```sh
npm run dev -- /path/to/GTASAsf1.b
npm run dev -- /path/to/GTASAsf1.b --blocks block03,block12
npm run dev -- /path/to/GTASAsf1.b --verbose
npm run typecheck
```

The workspace command `npm run dev -w gtasa-save-engine` also works. With no path argument, both commands look for `GTASAsf1.b` in the engine workspace. The CLI prints a status line followed by JSON. The project currently runs TypeScript through `tsx` and checks types with `tsc --noEmit`.

## Format corrections

The schemas record differences from the community documentation, including two 2D direction vectors in each garage and three weapon IDs after the pedestrian group override and padding in each gang record. The car generator block stores 15 special plate slots even when its count of occupied slots is lower. Each slot contains a signed generator index and a 12-byte text buffer.

## Roadmap

- Watcher mode: detect and record new saves automatically as they're written during gameplay.
- Round-trip support (encode back to a valid `.b` file), enabling safe save editing.
- Domain lookups for stored IDs, with the original IDs retained in parsed data.

## Acknowledgements

Block layout documentation is based on community reverse-engineering work from the GTA WikiMods.

## License

MIT.
