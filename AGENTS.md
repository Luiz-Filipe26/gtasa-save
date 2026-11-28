# GTASA Save Engineering Guidelines

## Project Scope and Priorities

`gtasa-save` is an npm workspace monorepo. `gtasa-save-engine` is the declarative reader and future writer for GTA San Andreas saves. `gtasa-chronicle` is the planned application for semantic comparison and the history of saved playthroughs.

**Current phase. Complete the Save Engine before starting Chronicle development.** Engine completion requires full interpretation of the supported save format, types derived from the metadata, reverse serialization to binary, preservation of data needed for faithful reconstruction, format integrity handling, validation against multiple real saves, automated tests for the engine's contracts and invariants, and a consistent, documented public API. Reverse serialization is required for completion.

The initial scope is classic GTA San Andreas for PC. Establish the supported PC save variants through evidence, including any layout differences between releases. Support for PS2, Xbox, Mobile, Definitive Edition, or other editions is outside this scope. Any future expansion should be coordinated across the engine and Chronicle. Build for the variants the project currently needs.

## Engineering Principles

- Optimize for the cost of understanding, changing, and reasoning about the code. Prefer clear domain concepts, explicit data flow, localized effects, and state with obvious ownership. Size and line count alone are poor measures of simplicity.
- Read the relevant code and callers before changing behavior. Preserve intentional contracts. Change an existing design when evidence shows it causes the problem. Keep changes focused and add compatibility shims or legacy formats only for a demonstrated need.
- Introduce abstractions that centralize invariants, clarify the model, or remove repeated reasoning. Prefer direct composition and shallow contracts. A wrapper, service, interface, or pattern needs a concrete purpose.
- Keep mutable state close to the operations that own it. Pass the data or capability a function needs. The `Scanner` class is useful because binary reads share a cursor and bounds. Use standalone functions for operations that are naturally transformations of data. Prefer composition to inheritance.
- Validate untrusted binary data at the boundary that can establish the relevant invariant. Handle expected absence explicitly. Report broken invariants near their source with enough context to diagnose them. Add guards and recovery paths for representable states with an established contract.
- Resolve routine decisions from the code, project conventions, and evidence. Discuss significant architectural changes or material semantic questions with the project owner when the available evidence cannot settle them reliably.

## TypeScript and Style

- Prefer `interface` for object structures when either syntax works. Use `type` for unions, intersections, inference, and other derived types where it expresses the model more directly.
- Prefer `function` declarations at module scope. Use arrow functions where natural, especially for callbacks and local functions. Apply these preferences with judgment.
- Use literal types, discriminated unions, and derived types for meaningful distinctions. For a finite domain that also needs runtime values, prefer an enum-like `as const` object with a union derived from its values.
- Keep types precise. Use `any` only at an unavoidable external boundary and contain it there. Derive information from its authoritative representation when possible.
- Follow `.prettierrc` and `.editorconfig`. The repository specifies four-space indentation, double quotes, and semicolons for TypeScript formatting, and LF line endings.

## Declarative Engine Architecture

Paths in this section are relative to `packages/gtasa-save-engine/src/`.

| Component | Responsibility |
| --- | --- |
| `scanner.ts` | Cursor management and fundamental binary reads. |
| `types/metadata.ts` | Grammar of the binary format DSL. |
| `parser.ts` | Generic runtime interpretation of the grammar. |
| `schemas/saveMetadata.ts` | Concrete GTA San Andreas block layouts and reusable schema definitions. |
| `types/inferSave.ts` | Static interpretation of the grammar to derive output types. |
| `types/saveGame.ts` | Shared value and structure types used by the engine. |
| `main.ts` | Development CLI for reading and inspecting saves. |

Keep game-specific layout knowledge in the metadata and binary operations in the scanner. Use the existing grammar to add blocks wherever it expresses the required layout. Avoid imperative per-block parsers and game-specific branches in the generic interpreter when a schema can express the behavior.

Extend the DSL for demonstrated format needs. Give each new construct clear semantics that fit the existing grammar. When the DSL changes, check that its declarations, runtime interpreter, static inference, and eventual serializer agree. Local extensions with well-supported semantics can proceed within the task scope. Discuss significant architectural departures before implementation.

### Output Type Inference

`saveMetadata.ts` is the single source of truth for the decoded shape. Preserve literal information with `as const satisfies SaveMetadata` or an equivalent declaration. Derive game-specific types from the catalog, as in `type GtaSave = InferSave<typeof saveMetadata>`. Keep shared primitives and structures where they serve a distinct purpose.

- `parse(rawData)` uses the default catalog's inferred type. Passing a concrete catalog derives its result. A catalog known only as `SaveMetadata` returns `ParsedStruct`.
- Block selection produces a typed partial result. Keep omitted blocks optional and distinguish a known empty block from a scan-only entry. Exact inference of selector combinations was deliberately declined and requires a new concrete requirement.
- Keep overloads and assertions local and tied to the actual catalog passed to the interpreter. Never expose a caller-chosen result type through `parse<T>()`.
- Prefer practical precision, such as ordinary arrays and optional properties. Avoid giant fixed-size tuples, speculative value-dependent types, and additional dependencies or code generation for output inference. Runtime checks remain responsible for offsets, bounds, cardinalities, integrity, and field semantics.

## Format Research and Schema Modeling

Distinguish structural evidence such as offsets, alignment, and physical counts from representation such as signedness, scale, encoding, and bit layout. Establish in-game meaning and load or save behavior separately. Record whether a finding is established, inferred, experimental, unknown, or disputed. A byte count, next signature, plausible range, or successful parse establishes only what the observation actually tests.

Corroborate format claims as needed with documentation, independent implementations, reconstructed game read and write routines, and real saves. Check whether agreeing sources share an origin, and resolve discrepancies in the context of the supported variant. Record the evidence behind non-obvious decisions. Playwright MCP can help with difficult sources when available in the local environment. It is optional tooling.

Choose clear English names for schemas and fields based on the evidence and the needs of engine consumers. Prefer the project's own consistent domain vocabulary over mechanically adopting identifiers from external implementations or documentation. Preserve unknown values under names that express the uncertainty, and update provisional names when the meaning is established. Comments should capture constraints, evidence, disagreements, or reasoning that the declaration alone cannot convey.

Keep raw stored values when they support faithful writes. Document the conversion for packed values and derive gameplay views separately. For example, keep tag alpha as a byte and count a tag as completed when its alpha is greater than 228.

## Serialization and Data Fidelity

Design parser changes with the required reverse serialization in mind. Preserve unknown bytes, relevant padding, unnamed bits, reserved values, and physically stored records needed to reconstruct the file or maintain its integrity. Model physical capacity separately from logical occupancy when they differ.

Check whether each transformation is invertible. Boolean conversion can collapse distinct stored values. Named flags can omit unknown bits. String decoding can lose bytes after a terminator or change the byte representation. Reshaping a matrix must retain enough information to restore its physical order. Avoid new unnecessary losses and record unresolved fidelity issues for the serialization work.

Decode floating-point values as stored, including NaN and infinity. For faithful serialization, retain the original bits of unchanged floats, including NaN sign and payload and negative zero. JSON inspection output cannot preserve this representation.

For classic PC saves, the tail begins after the last of the 28 logical blocks and ends before the checksum. Treat it as opaque binary padding outside the block catalog. Preserve its bytes for faithful reconstruction and include them in the checksum. Exclude padding from Chronicle's future semantic comparisons. Use padding patterns as provenance clues and validate integrity independently.

Reuse the declarative metadata for serialization where its semantics apply. Use byte-for-byte round trips as an important verification goal and investigate any differences. Distinguish established format normalization from data loss. Derive byte layout, padding, reconstruction, and integrity rules from evidence.

## Verification and Testing

When dependency installation is necessary, use `npm ci`. Use `npm run typecheck` for the engine's TypeScript check and `npm run dev -- /path/to/save.b` to inspect a save. When `packages/gtasa-save-engine/GTASAsf1.b` is available locally, use it as the initial real sample. `--blocks` supports targeted inspection. Private scripts and experiments under `packages/gtasa-save-engine/private.local/` can assist where available.

Run the parser and examine its output when changing schemas. Verify the relevant block boundaries, actual byte consumption, offsets, sizes, alignment, physical and logical counts, value coherence, data preservation, and agreement with inferred types. Use multiple real saves where available. `BLOCK` scanning is a heuristic for investigating unknown or omitted layouts. For a known layout, verify the boundary through consumption according to the schema. Report what each check establishes and what remains unverified.

**Current phase.** Use real saves, targeted scripts, synthetic cases, and private experiments while completing format interpretation. Establish the formal automated test strategy after multiple real saves can be parsed in full. Leave permanent test infrastructure and CI for tasks that explicitly include them. Once that phase starts, test observable contracts, invariants, edge cases, and regressions with deterministic cases. Keep production design driven by its own requirements and prefer simple fixtures to excessive mocking.

## Documentation and Language

- Use English for code, identifiers, comments, versioned documentation, and commit messages. Use Portuguese for private investigation notes and direct communication with the project owner.
- Keep durable rules in this file and user-facing usage and status in `README.md`. Under `packages/gtasa-save-engine/private.local/`, keep the format source catalog in `REFERENCES.md`, local reference materials in `references/`, and open technical work in `TODO.md`.
- Keep the private corpus and its catalogs under `private.local/saves/`. Record provenance, hashes, and the evidence for each classification. Use regular saves as the primary development corpus and keep suspected and spurious saves separate for investigation and robustness checks.
- Keep private saves and research artifacts, installed dependencies, and secrets out of version control. Keep credentials and sensitive values out of logs and documentation.

## Version Control

**Never create commits unless the user explicitly requests them.** Permission to implement a change does not authorize a commit.

When commits are requested, use concise Conventional Commits in English. Group changes by behavior or contract so each commit represents a coherent, independently verifiable state where practical. Preserve unrelated user changes. Obtain explicit authorization before pushing, publishing, releasing, rewriting history, or performing other destructive or externally consequential operations.
