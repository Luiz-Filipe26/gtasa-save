# GTASA Save Engineering Guidelines

## Project Scope and Priorities

`gtasa-save` is an npm workspace monorepo. `gtasa-save-engine` is the declarative reader and writer for GTA San Andreas saves. `gtasa-chronicle` is the planned application for semantic comparison and the history of saved playthroughs.

**Current phase. Complete the Save Engine before starting Chronicle development.** Engine completion requires full interpretation of the supported save format, types derived from the metadata, reverse serialization to binary, preservation of persisted game state, format integrity handling, validation against multiple real saves, automated tests for the engine's contracts and invariants, and a consistent, documented public API. Reverse serialization is required for completion.

The initial scope is classic GTA San Andreas for PC. Establish the supported PC save variants through evidence, including any layout differences between releases. Support for PS2, Xbox, Mobile, Definitive Edition, or other editions is outside this scope. Any future expansion should be coordinated across the engine and Chronicle. Build for the variants the project currently needs.

## Engineering Principles

- Optimize for the cost of understanding, changing, and reasoning about the code. Prefer clear domain concepts, explicit data flow, localized effects, and state with obvious ownership. Size and line count alone are poor measures of simplicity.
- Read the relevant code and callers before changing behavior. Preserve intentional contracts. Change an existing design when evidence shows it causes the problem. Keep changes focused and add compatibility shims or legacy formats only for a demonstrated need. An existing semantic representation does not by itself establish a backward compatibility requirement.
- Before extending an abstraction, check whether existing mechanisms meet the need while preserving the intended semantics. Introduce abstractions that centralize invariants, clarify the model, or remove repeated reasoning. Prefer direct composition and shallow contracts. A wrapper, service, interface, or pattern needs a concrete purpose.
- Keep mutable state close to the operations that own it. Pass the data or capability a function needs. The `Scanner` class is useful because binary reads share a cursor and bounds. Use standalone functions for operations that are naturally transformations of data. Prefer composition to inheritance.
- Validate untrusted binary data at the boundary that can establish the relevant invariant. Handle expected absence explicitly. Report broken invariants near their source with enough context to diagnose them. Add guards and recovery paths for representable states with an established contract.
- Resolve routine decisions from the code, project conventions, and evidence. Discuss material semantic questions with the project owner when the available evidence cannot settle them reliably.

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
| `index.ts` | Binary API, read-only format catalog, and `Metadata` grammar namespace exposed as `gtasa-save-engine`. |
| `cli.ts` | Development CLI for reading and inspecting saves. |
| `binary/scanner.ts` and `binary/writer.ts` | Cursor management and fundamental binary reads and writes. |
| `binary/types/metadata.ts` | Grammar of the binary format DSL. |
| `binary/parser.ts` and `binary/serializer.ts` | Generic reading and writing driven by explicitly supplied metadata. |
| `binary/format.ts` and `binary/hex.ts` | Shared declaration validation, field semantics, and byte/hex conversions. |
| `binary/types/inferSave.ts` and `binary/types/parsedSave.ts` | Internal static inference and shared parsed value types. |
| `game/save.ts` | Public read and write contracts bound to the classic PC catalog. |
| `game/saveMetadata.ts` and `game/types/saveGame.ts` | Concrete format catalog and derived GTA save types. |
| `semantic/index.ts` | Semantic API exposed as `gtasa-save-engine/semantic`. |

Keep the binary interpreter independent of the GTA catalog and keep the library entry points independent of the CLI. Consumers use the two declared package entry points. Keep custom metadata internal for tests and investigation. Public operations use the standard catalog. Expose published constants as read-only in TypeScript. Deliberate mutation by consumers falls outside the API contract.

Re-export an entire module when all its exports belong to the public API. Reserve selective re-exports for modules with a meaningful distinction between public and internal declarations. Use type-only re-exports for modules containing only types.

Follow established architectural patterns and keep each component within its responsibility. Keep game-specific layout knowledge in the metadata and binary operations in the scanner. Use the existing grammar to add blocks wherever it expresses the required layout. Avoid imperative per-block parsers and game-specific branches in the generic interpreter when a schema can express the behavior.

The DSL separates the binary format description from parsing and serialization algorithms. Give schemas enough expressive power to document the layout directly. Design around concrete GTA San Andreas save requirements and defer general-purpose extensions until a demonstrated need arises.

Extend the DSL for demonstrated format needs. Give each new construct clear semantics that fit the existing grammar. When the DSL changes, check that its declarations, parser, serializer and static inference agree. Obtain explicit approval before adding any DSL construct or making a significant architectural decision, including when the need arises while implementing an approved change.

### Output Type Inference

`saveMetadata.ts` is the single source of truth for the decoded shape. Preserve literal information with `as const satisfies SaveMetadata` or an equivalent declaration. Derive game-specific types from the catalog, as in `type GtaSave = InferSave<typeof saveMetadata>`. Keep shared primitives and structures where they serve a distinct purpose.

- `parse(rawData)` uses the classic PC catalog and returns `GtaSave` in concise mode. The verbose mode returns `VerboseGtaSave`. `serialize(save)` accepts `GtaSaveInput`, including concise and verbose parsed values.
- Use `{ mode: "verbose" }` to include disposable fields and bitfield members. Both modes use the same catalog, byte consumption, validations, and interpretation context. Infer the projected shape, including for nested schemas and arrays. A mode determined at runtime can yield either shape.
- The internal interpreter processes every block in its supplied catalog. A known empty block produces an empty object. For widened internal catalogs, expose missing keys as `undefined` through `ParsedStruct`.
- Keep overloads and assertions local and tied to the actual catalog passed to the interpreter. Never expose a caller-chosen result type through `parse<T>()`.
- Prefer practical precision, such as ordinary arrays and optional properties. Avoid giant fixed-size tuples, speculative value-dependent types, and additional dependencies or code generation for output inference. Runtime checks remain responsible for offsets, bounds, cardinalities, integrity, and field semantics.

## Format Research and Schema Modeling

Distinguish structural evidence such as offsets, alignment, and physical counts from representation such as signedness, scale, encoding, and bit layout. Establish in-game meaning and load or save behavior separately. Record whether a finding is established, inferred, experimental, unknown, or disputed. A byte count, next signature, plausible range, or successful parse establishes only what the observation actually tests.

Corroborate format claims as needed with documentation, independent implementations, reconstructed game read and write routines, and real saves. Check whether agreeing sources share an origin, and resolve discrepancies in the context of the supported variant. Record the evidence behind non-obvious decisions. Playwright MCP can help with difficult sources when available in the local environment. It is optional tooling.

Use the semantic representation best supported by the available evidence. Weigh uncertainties according to their practical impact and proceed without requiring disproof of hypothetical states that have no concrete evidence. Record gaps that matter and revise the model when new evidence emerges, including longitudinal observations of saved playthroughs through Chronicle.

Choose clear English names for schemas and fields based on the evidence and the needs of engine consumers. Prefer the project's own consistent domain vocabulary over mechanically adopting identifiers from external implementations or documentation. Preserve unknown values under names that express the uncertainty, and update provisional names when the meaning is established. Comments should capture constraints, evidence, disagreements, or reasoning that the declaration alone cannot convey.

Keep raw stored values when they support faithful writes. Document the conversion for packed values and derive gameplay views separately. For example, keep tag alpha as a byte and count a tag as completed when its alpha is greater than 228.

Declare every bit of a `bitfields` word exactly once, including unknown bits and ranges. Use individual bits for booleans and inclusive ranges for unsigned integers. A declared sentinel takes precedence over the component values.

Use `text` for fixed-capacity, NUL-terminated fields with an established encoding. Preserve the whole field in `invalidBytes` when termination or encoding fails. Use `opaque` for undecoded buffers, including the GXT save title until its codec is established.

## Serialization and Semantic Equivalence

Reverse serialization must produce a valid save that preserves the persisted game state. Give known fields representations that reflect their semantics. Internal game structures provide evidence about the binary layout. Choose the engine model according to the data's meaning and the needs of its consumers.

Preserve semantically opaque data such as SCM script state, and retain data of unknown relevance until evidence establishes that it can be discarded. Normalize or omit data shown to be irrelevant and reconstruct derivable structural data. Check whether conversions preserve meaningful distinctions, including text encoding, packed values, and the order of physical records.

Mark a value `disposable` when discarding the original is supported by the game's behavior. This controls parser projection independently of the binary encoding. The serializer writes supplied values and zero-fills omitted disposable payloads within the constraints of the schema. Required framing is still emitted. Consider the effect of zero-filling when classifying a field.

Decode float values, including NaN and infinity. The serializer need not reproduce the original bit pattern of unchanged floats. Determine which numeric distinctions affect loading or game behavior before normalizing values.

The classic PC tail is opaque padding after the 28 logical blocks and before the checksum. Declare file size and checksum in the catalog's file metadata. Keep the checksum word outside the interpreter's input and the tail outside the DSL and the parsed state.

The serializer fills the tail with zeros. Confirm compatibility through a complete load in the game. Include the emitted padding in the checksum and exclude it from semantic comparisons. Tail patterns can provide evidence of a save's provenance.

Reuse the declarative metadata for serialization where applicable. Use byte-for-byte comparisons to locate changes and investigate their effects. Semantic equivalence and format validity determine whether a round trip succeeds.

## Domain Knowledge

Keep semantic interpretation in the Save Engine, separate from the DSL and parsed representation. Keep field associations and catalog storage behind the functions exposed in `src/semantic/index.ts`. Distinguish value lookups, positional lookups and simple conversions. Use explicit contextual operations when a record or the rest of the save is required. Bundle the approved technical reference catalogs and English labels. Generate them offline from identified sources and record provenance and coverage. Evaluate redistribution by the nature and scope of the data, including any applicable rights in source material or compilations. Treat facts and technical identifiers separately from expressive content. Limit extraction to the data needed by approved semantic operations. See [Semantic interpretation](docs/semantic-interpretation.md).

## Verification and Testing

When dependency installation is necessary, use `npm ci`. Use `npm run typecheck` for the engine's TypeScript check and `npm run dev -- /path/to/save.b` to inspect a save. When `packages/gtasa-save-engine/GTASAsf1.b` is available locally, use it as the initial real sample. Use `--blocks` to filter the printed output after parsing and `--verbose` to include disposable values. The CLI prints non-finite numbers as JSON `null`. Use the parser directly when inspecting those values. Private scripts and experiments under `packages/gtasa-save-engine/private.local/` can assist where available.

Run the parser and examine its output when changing schemas. Verify the relevant block boundaries, actual byte consumption, offsets, sizes, alignment, physical and logical counts, value coherence, data preservation, and agreement with inferred types. Use multiple real saves where available. Schemas consume the binary sequentially, and the signature at the resulting position confirms each next block boundary. Report what each check establishes and what remains unverified.

**Current phase.** Use real saves, targeted scripts, synthetic cases, and private experiments while completing format interpretation. Establish the formal automated test strategy after multiple real saves can be parsed in full. Leave permanent test infrastructure and CI for tasks that explicitly include them. Once that phase starts, test observable contracts, invariants, edge cases, and regressions with deterministic cases. Keep production design driven by its own requirements and prefer simple fixtures to excessive mocking.

## Documentation and Language

- Use English for code, identifiers, comments, versioned documentation, and commit messages. Use Portuguese for private investigation notes and direct communication with the project owner.
- Keep durable rules in this file and user-facing usage and status in `README.md`. Under `packages/gtasa-save-engine/private.local/`, keep the format source catalog in `REFERENCES.md`, local reference materials in `references/`, and open technical work in `TODO.md`.
- Keep the private corpus and its catalogs under `private.local/saves/`. Record provenance, hashes, and the evidence for each classification. Use regular saves as the primary development corpus and keep suspected and spurious saves separate for investigation and robustness checks.
- Keep private saves and research artifacts, installed dependencies, and secrets out of version control. Keep credentials and sensitive values out of logs and documentation.

## Version Control

**Never create commits unless the user explicitly requests them.** Permission to implement a change does not authorize a commit.

When commits are requested, use concise Conventional Commits in English. Group changes by behavior or contract so each commit represents a coherent, independently verifiable state where practical. Preserve unrelated user changes. Obtain explicit authorization before pushing, publishing, releasing, rewriting history, or performing other destructive or externally consequential operations.
