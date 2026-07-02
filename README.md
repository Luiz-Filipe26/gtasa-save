# GTA San Andreas Save Engine

A structured parser for GTA San Andreas save files (`.b`), plus a TUI (`gtasa-chronicle`) built on top of it to track how a save changes over time.

## Why

A GTA SA save file is a raw memory dump. It is not compressed or encoded, but it is also not meant to be human-readable: there is no schema, no field names, only a sequence of fixed and variable-length binary blocks. Community documentation for the format exists (notably the GTA WikiMods), but it is reference material for manual hex editing, not something a program can consume directly.

This project turns that raw format into structured, typed data (JSON), which makes two things possible:

- **Semantic diffing between saves.** Comparing two `.b` files byte-by-byte is close to useless, since volatile fields (frame timers, tick time, absolute pointers) change on almost every save regardless of what happened in-game. A structured parse lets you diff on meaning instead — "money changed from X to Y", "current interior changed" — while ignoring the noise.
- **A verifiable, machine-checked description of the format.** The parser is driven by a declarative schema (`saveMetadata`), rather than hardcoded per-field logic. That schema is, in effect, executable documentation: if it is wrong, parsing fails or produces visibly wrong output, instead of silently drifting from reality the way prose documentation can.

## What's in this repo

This is a monorepo with two packages:

- **`gtasa-save-engine`** — the parser. Reads a `.b` file and produces a structured JSON representation of it, based on a schema describing each of the game's 28 save blocks. Framework-agnostic, no UI.
- **`gtasa-chronicle`** — the application. A terminal UI, built on top of the engine, for observing how a save evolves across a play session or between sessions. It can also run in watcher mode: it monitors the game's save folder and, as soon as a new save file is written during gameplay, parses it and records it into the history automatically, with no manual step needed.

## How the parser works

The engine is a generic interpreter over a schema, not a hand-written parser per block. The schema (`saveMetadata`) declares, for each block, a list of fields with a type (`uint8`, `float32`, `vec3`, `struct`, `array`, `flags`, and so on), and the engine walks that declaration against the binary buffer.

This means:

- Adding support for a new block means writing a schema entry, not new parsing code.
- Two layout styles from the source documentation are both supported directly: tables keyed by absolute offset, and sequential layouts with no fixed offsets (used for variable-length structures).
- Array fields support several sizing strategies found in the format: a fixed count, a count read inline before the array, a count referenced from an earlier field in the same struct, or a byte-length budget referenced from an earlier field.
- Conditional fields, bit flags, struct nesting, and non-trivial memory layouts (such as an array stored in a different order than its logical shape) are all expressible in the schema without special-casing the engine.

Blocks that don't yet have a schema entry are skipped over, not left unhandled — the engine scans forward for the next block boundary and continues, so the file can still be parsed in full while individual blocks are implemented incrementally.

## Status

Actively in progress. The save format has 28 data blocks; blocks 0 through 3 are currently modeled. The remaining blocks are being added incrementally, one at a time, verified against known save states.

Checksum validation (present at the end of the save file, after all blocks) is planned for once the last block is reached.

## Format corrections

While implementing this, discrepancies with the existing WikiMods documentation have already been found and corrected in this project's schema — for example, a field documented as a 4-byte integer that is actually a 32-bit float, and a field documented as a single 4-dimensional vector that is actually two separate 2D vectors. Corrections like these are being tracked with the evidence used to verify them, with the intent of contributing fixes back upstream.

## Roadmap

- Finish modeling all 28 blocks.
- Watcher mode: detect and record new saves automatically as they're written during gameplay.
- Checksum validation on load.
- Round-trip support (encode back to a valid `.b` file), enabling safe save editing.
- Optional enrichment layer to resolve numeric IDs (vehicle models, weapons, etc.) to readable names, kept separate from the raw parsed data used for diffing.

## Acknowledgements

Block layout documentation is based on community reverse-engineering work from the GTA WikiMods.

## License

MIT.
