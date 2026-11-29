# GTA San Andreas Save Engine

A schema-driven parser for GTA San Andreas save files (`.b`). The repository also contains a placeholder for `gtasa-chronicle`, a planned application for tracking how a save changes over time.

## Why

A GTA SA save file is a raw memory dump. It is not compressed or encoded, but it is also not meant to be human-readable: there is no schema, no field names, only a sequence of fixed and variable-length binary blocks. Community documentation for the format exists (notably the GTA WikiMods), but it is reference material for manual hex editing, not something a program can consume directly.

This project turns that raw format into structured, typed data (JSON), which makes two things possible:

- **Semantic diffing between saves.** Comparing two `.b` files byte-by-byte is close to useless, since volatile fields (frame timers, tick time, absolute pointers) change on almost every save regardless of what happened in-game. A structured parse lets you diff on meaning instead — "money changed from X to Y", "current interior changed" — while ignoring the noise.
- **A verifiable, machine-checked description of the format.** The parser is driven by a declarative schema (`saveMetadata`), rather than hardcoded per-field logic. That schema is, in effect, executable documentation: if it is wrong, parsing fails or produces visibly wrong output, instead of silently drifting from reality the way prose documentation can.

## What's in this repo

This is a monorepo with two packages:

- **`gtasa-save-engine`** reads the modeled blocks of a `.b` file and prints JSON through a development CLI.
- **`gtasa-chronicle`** is reserved for a future terminal UI and watcher. Development begins after the engine is complete.

## How the parser works

In TypeScript, `parse(rawData)` infers the result from the default catalog. Passing a concrete catalog infers its modeled blocks, and a catalog returned by `selectBlocks` makes those blocks optional. A catalog typed only as `SaveMetadata` returns `ParsedStruct`. The inferred types describe the shape of a successful read. Offsets, lengths, and input validation remain runtime concerns.

The engine is a generic interpreter over a schema, not a hand-written parser per block. The schema (`saveMetadata`) declares, for each block, a list of fields with a type (`uint8`, `float32`, `vec3`, `struct`, `array`, `flags`, and so on), and the engine walks that declaration against the binary buffer.

This means:

- Adding support for a new block means writing a schema entry, not new parsing code.
- Two layout styles from the source documentation are supported directly. Offset layouts use positions relative to the start of the block payload or nested structure. Sequential layouts advance the cursor as fields are read.
- Array fields support several sizing strategies found in the format: a fixed count, a count read inline before the array, a count referenced from an earlier field in the same struct, or a byte-length budget referenced from an earlier field.
- Conditional fields, bit flags, struct nesting, and non-trivial memory layouts (such as an array stored in a different order than its logical shape) are all expressible in the schema without special-casing the engine.

A schema with `sizePrefix` declares whether the prefix is validated and uses `sizeGuard` for the body size. The body size excludes the prefix, and the parsed result omits the prefix. Flag encodings can reserve a sentinel value represented by `null`, including in arrays.

When inspecting selected blocks, the parser skips intervening payloads by scanning for the next `BLOCK` signature. This is a heuristic for format investigation. A matching sequence can occur inside a payload.

## Status

The default catalog reads blocks `00`–`19`. Their boundaries were checked on 116 classic PC saves. Blocks `07` (phone info), `13` (ped generators), and `14` (audio script objects) have empty payloads in those saves and appear as empty objects. Block `15` models the fixed player-info record, `16` named statistics and homogeneous tables, `17` all 210 physical set-piece slots, `18` 26,316 streaming slots with named flags or `null` for the `0xff` sentinel, and `19` 32 records of named pedestrian relationship flags. Packed pickup and vehicle generator coordinates are objects with three signed 16-bit components. Divide each component by 8 to obtain world coordinates. Set Pieces use packed coordinate pairs and retain the stored values.

Block `20` (tags) is available for investigation with `--blocks block20`. It returns the count and raw alpha bytes. The game counts a tag as completed when its alpha exceeds 228. Selection still scans past preceding blocks rather than interpreting their schemas. Blocks `21`–`27` are not yet modeled.

Full-file parsing and checksum validation are still pending. The catalog currently ends after block `19`; opaque padding and the remaining blocks are outside the default parse result.

## Reverse serialization and domain lookups

The planned writer will produce valid saves that preserve the persisted game state. It will retain opaque state such as SCM data and fields whose relevance is still unknown. Proven irrelevant data can be normalized, and derivable structures such as file padding can be regenerated. Byte-for-byte comparisons help verify round trips. Semantic equivalence is the requirement.

The Save Engine will offer domain lookups for original IDs such as vehicles, weapons, and missions. The parser will continue to return those IDs. The catalog representation will be private to the engine, with a lookup function and public types for consumers. Associations between the schema and domains are still under design.

## Development

Install dependencies with `npm ci` on the platform where you run the project. From the repository root:

```sh
npm run dev -- /path/to/GTASAsf1.b
npm run dev -- /path/to/GTASAsf1.b --blocks block03,block12
npm run typecheck
```

The workspace command `npm run dev -w gtasa-save-engine` also works. With no path argument, both commands look for `GTASAsf1.b` in the engine workspace. The CLI prints a status line followed by JSON. The project currently runs TypeScript through `tsx` and checks types with `tsc --noEmit`.

## Format corrections

The schemas record some differences from the community documentation, such as the two 2D direction vectors in a garage record. The car generator block stores 15 special plate slots even when its count of occupied slots is lower.

## Roadmap

- Model blocks `20`–`27` and the opaque file tail, then validate full-file parsing.
- Watcher mode: detect and record new saves automatically as they're written during gameplay.
- Checksum validation on load.
- Round-trip support (encode back to a valid `.b` file), enabling safe save editing.
- Domain lookups for stored IDs, with the original IDs retained in parsed data.

## Acknowledgements

Block layout documentation is based on community reverse-engineering work from the GTA WikiMods.

## License

MIT.
