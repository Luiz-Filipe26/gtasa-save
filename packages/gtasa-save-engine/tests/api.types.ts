import { expectTypeOf } from "vitest";
import { Metadata, parse, serialize, saveMetadata } from "gtasa-save-engine";
import type { GtaSave, GtaSaveInput, ParsedPrimitive, ParseMode, ParseOptions, VerboseGtaSave } from "gtasa-save-engine";
import { resolveId } from "gtasa-save-engine/semantic";

// @ts-expect-error Inference helpers are internal to the binary interpreter.
import type { InferSave, InferSaveInput } from "gtasa-save-engine";
// @ts-expect-error Grammar types belong to the Metadata namespace.
import type { SaveMetadata } from "gtasa-save-engine";

declare const bytes: Uint8Array;
declare const mode: ParseMode;
declare const options: ParseOptions;

expectTypeOf(saveMetadata).toExtend<Metadata.SaveMetadata>();
expectTypeOf<ParsedPrimitive>().toEqualTypeOf<number | boolean | string>();
expectTypeOf<Metadata.IntegerType>().toEqualTypeOf<keyof typeof Metadata.INTEGER_SIZES>();
expectTypeOf(parse(bytes)).toEqualTypeOf<GtaSave>();
expectTypeOf(parse(bytes, { mode: "concise" })).toEqualTypeOf<GtaSave>();
expectTypeOf(parse(bytes, { mode: "verbose" })).toEqualTypeOf<VerboseGtaSave>();
expectTypeOf(parse(bytes, { mode })).toEqualTypeOf<GtaSave | VerboseGtaSave>();
expectTypeOf(parse(bytes, options)).toEqualTypeOf<GtaSave | VerboseGtaSave>();
expectTypeOf(serialize).parameters.toEqualTypeOf<[GtaSaveInput]>();
expectTypeOf(serialize(parse(bytes))).toEqualTypeOf<Uint8Array>();
expectTypeOf(serialize(parse(bytes, { mode: "verbose" }))).toEqualTypeOf<Uint8Array>();
expectTypeOf(resolveId("storedCarSchema", "modelId", 411).kind)
    .toEqualTypeOf<"resolved" | "invalidInput" | "unknownValue" | "noResolver">();

// @ts-expect-error Public parsing always uses the GTA catalog.
parse(bytes, { metadata: saveMetadata });
// @ts-expect-error Public serialization always uses the GTA catalog.
serialize(parse(bytes), saveMetadata);
// @ts-expect-error Catalog declarations are read-only.
saveMetadata.blocks[0].id = "replaced";
// @ts-expect-error Primitive sizes are read-only.
Metadata.PRIMITIVE_SIZES.uint8 = 4;
