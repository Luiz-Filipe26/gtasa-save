// Compiled by tsc; Vitest does not execute this file.
import { expectTypeOf } from "vitest";
import { PRIMITIVE_SIZES } from "../src/binary/types/metadata";
import type {
    ArrayContent, ArrayField, ArraySize, BitfieldsEncoding, ConditionDef, FieldDef,
    IntegerType, PrimitiveType, SaveMetadata, SchemaDef, VectorType,
} from "../src/binary/types/metadata";

const layouts = [
    { sizeMode: "fixed", count: 6 },
    { sizeMode: "prefix", adjustment: -1 },
    { sizeMode: "terminator", type: "int16", value: -1 },
    { sizeMode: "byteSize", byteSize: "length" },
    { sizeMode: "dynamicRef", countRef: "count" },
] as const satisfies readonly ArraySize[];

const conditions = [
    { mode: "equals", field: "enabled", value: true },
    { mode: "in", field: "label", in: ["A", "B"] },
    { mode: "notIn", field: "state", notIn: [1, 2] },
] as const satisfies readonly ConditionDef[];

const pointField = {
    key: "points", type: "array", content: { contentMode: "primitive", elementType: "packedVec2" },
    layout: "column-major", dims: [2, 3],
    size: layouts[0],
} as const satisfies ArrayField;

const metadata = {
    blockStartSignature: "T",
    fileSize: 12,
    byteSumChecksumAtEndType: "uint16",
    schemas: {},
    blocks: [{
        id: "pointTable", sizePrefix: { type: "uint32", validate: true },
        sizeGuard: 24, fields: [pointField],
    }],
} as const satisfies SaveMetadata;

expectTypeOf(metadata.blocks[0].fields[0].dims).toEqualTypeOf<readonly [2, 3]>();
expectTypeOf(conditions[1].in).toEqualTypeOf<readonly ["A", "B"]>();
expectTypeOf<keyof typeof PRIMITIVE_SIZES>().toEqualTypeOf<PrimitiveType | VectorType>();
expectTypeOf<IntegerType>().toEqualTypeOf<"int8" | "uint8" | "int16" | "uint16" | "int32" | "uint32">();

// @ts-expect-error A member is either a boolean bit or an unsigned range, never both.
const mixedBits: BitfieldsEncoding = { size: 1, bits: [{ key: "mixed", bit: 0, startBit: 0, endBit: 7 }] };
// @ts-expect-error A range requires both endpoints.
const halfRange: BitfieldsEncoding = { size: 1, bits: [{ key: "partial", startBit: 0 }] };
// @ts-expect-error A word must be 1, 2 or 4 bytes.
const word24: BitfieldsEncoding = { size: 3, bits: [] };

// @ts-expect-error Column-major arrays require exactly two dimensions.
const threeDimensions: ArrayField = { ...pointField, dims: [1, 2, 3] };
// @ts-expect-error Dimensions require their layout.
const dimensionsOnly: ArrayField = { key: "p", type: "array", content: pointField.content, size: layouts[0], dims: [2, 3] };
// @ts-expect-error Layout requires its dimensions.
const layoutOnly: ArrayField = { key: "p", type: "array", content: pointField.content, size: layouts[0], layout: "column-major" };
// @ts-expect-error Terminators use integer encodings.
const floatTerminator: ArraySize = { sizeMode: "terminator", type: "float32", value: 0 };
// @ts-expect-error Prefix adjustment belongs to the prefix mode.
const fixedAdjustment: ArraySize = { sizeMode: "fixed", count: 1, adjustment: -1 };
// @ts-expect-error The element encoding is not a structural field.
const structAsPrimitive: ArrayContent = { contentMode: "primitive", elementType: "struct" };

// @ts-expect-error A size-prefixed body requires a guard.
const missingGuard: SchemaDef = { fields: [], sizePrefix: { type: "uint32", validate: false } };
// @ts-expect-error A prefix requires a validation policy.
const missingPolicy: SchemaDef = { fields: [], sizePrefix: { type: "uint32" }, sizeGuard: 0 };
// @ts-expect-error Size prefixes are uint32.
const shortPrefix: SchemaDef = { fields: [], sizePrefix: { type: "uint16", validate: false }, sizeGuard: 0 };
// @ts-expect-error Only ASCII and UTF-8 are declared encodings.
const unsupportedEncoding: FieldDef = { key: "text", type: "text", encoding: "latin1", length: 1 };
// @ts-expect-error Control fields do not produce disposable values.
const hiddenControl: FieldDef = { key: "alignment", type: "align", boundary: 4, disposable: true };
// @ts-expect-error Membership operands must be strings or numbers.
const booleanMembership: ConditionDef = { mode: "in", field: "enabled", in: [true] };
// @ts-expect-error Checksums use integer encodings, not decoded booleans.
const boolChecksum: SaveMetadata = { ...metadata, byteSumChecksumAtEndType: "bool32" };
