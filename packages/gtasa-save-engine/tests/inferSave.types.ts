// Compiled by tsc; Vitest does not execute this file.
import { expectTypeOf } from "vitest";
import { parse } from "../src/binary/parser";
import type { InferSave } from "../src/binary/types/inferSave";
import type { BitfieldsField, FieldDef, PrimitiveField, SaveMetadata, SchemaDef } from "../src/binary/types/metadata";
import type { ParsedStruct, ParsedText, ParsedValue, ParseMode, Vec2, Vec3 } from "../src/binary/types/parsedSave";
import { catalog, record } from "./fixtures";

const metadata = catalog([
    { key: "kind", type: "uint8" },
    { key: "flag", type: "bool8" },
    { key: "wideFlag", type: "bool32" },
    { key: "number", type: "float32" },
    { key: "coords", type: "vec3" },
    { key: "packedPair", type: "packedVec2" },
    { key: "pair", type: "vec2" },
    { key: "packedCoords", type: "packedVec3" },
    { key: "label", type: "text", encoding: "utf8", length: 5 },
    { key: "raw", type: "opaque", length: 1 },
    { key: "derived", type: "uint16", condition: { mode: "in", field: "kind", in: [1, 2] } },
    { key: "scratch", type: "uint32", disposable: true },
    { key: "child", type: "struct", schema: "child" },
    { key: "matrix", type: "array", content: { contentMode: "schema", schema: "child" },
        size: { sizeMode: "fixed", count: 2 }, layout: "column-major", dims: [1, 2] },
    { key: "numbers", type: "array", content: { contentMode: "primitive", elementType: "int16" },
        size: { sizeMode: "terminator", type: "int16", value: -1 } },
    { key: "words", type: "array", content: { contentMode: "bitfields", size: 1, sentinel: 255, bits: [
        { key: "flag", bit: 0 },
        { key: "payload", startBit: 1, endBit: 7, disposable: true },
    ] }, size: { sizeMode: "prefix" } },
], {
    child: {
        sizePrefix: { type: "uint32", validate: true }, sizeGuard: 3,
        fields: [
            { key: "alignHere", type: "align", boundary: 1 },
            { key: "word", type: "bitfields", size: 1, bits: [
                { key: "value", startBit: 0, endBit: 6 }, { key: "hidden", bit: 7, disposable: true },
            ] },
            { key: "guardHere", type: "sizeGuard", expected: 1 },
            { key: "local", type: "uint16", disposable: true },
        ],
    },
});

interface ConciseChild {
    word: { value: number };
}

interface VerboseChild {
    word: { value: number; hidden: boolean };
    local: number;
}

interface Common {
    kind: number;
    flag: boolean;
    wideFlag: boolean;
    number: number;
    coords: Vec3;
    packedPair: Vec2;
    pair: Vec2;
    packedCoords: Vec3;
    label: ParsedText;
    raw: string;
    derived?: number;
    numbers: number[];
}

type Concise = Common & { child: ConciseChild; matrix: ConciseChild[][]; words: ({ flag: boolean } | null)[] };
type Verbose = Common & {
    scratch: number;
    child: VerboseChild;
    matrix: VerboseChild[][];
    words: ({ flag: boolean; payload: number } | null)[];
};

type ConciseResult = InferSave<typeof metadata>;
type VerboseResult = InferSave<typeof metadata, "verbose">;
expectTypeOf<ConciseResult["sample"]>().toExtend<Concise>();
expectTypeOf<Concise>().toExtend<ConciseResult["sample"]>();
expectTypeOf<VerboseResult["sample"]>().toExtend<Verbose>();
expectTypeOf<Verbose>().toExtend<VerboseResult["sample"]>();
expectTypeOf<keyof ConciseResult>().toEqualTypeOf<"sample">();
expectTypeOf<keyof ConciseResult["sample"]>().toEqualTypeOf<keyof Concise>();
expectTypeOf<keyof VerboseResult["sample"]>().toEqualTypeOf<keyof Verbose>();
expectTypeOf<keyof VerboseResult["sample"]["child"]>().toEqualTypeOf<"word" | "local">();
expectTypeOf<ConciseResult["sample"]["derived"]>().toEqualTypeOf<number | undefined>();
expectTypeOf<InferSave<typeof metadata, ParseMode>>().toEqualTypeOf<ConciseResult | VerboseResult>();

declare const raw: Uint8Array;
declare const mode: ParseMode;
expectTypeOf(parse(raw, { metadata })).toEqualTypeOf<ConciseResult>();
expectTypeOf(parse(raw, { metadata, mode: "verbose" })).toEqualTypeOf<VerboseResult>();
expectTypeOf(parse(raw, { metadata, mode })).toEqualTypeOf<ConciseResult | VerboseResult>();

const concise = parse(raw, { metadata });
// @ts-expect-error This property is not emitted in concise mode.
concise.sample.scratch;
// @ts-expect-error Its nested word omits the disposable bit.
concise.sample.child.word.hidden;
// @ts-expect-error No sentinel was declared for child.word.
const unexpectedNull: typeof concise.sample.child.word = null;
// @ts-expect-error Column-major arrays infer a matrix, not a flat list.
const flat: ConciseChild[] = concise.sample.matrix;
// @ts-expect-error A conditionally read field is not always present.
const unconditional: number = concise.sample.derived;

declare const widenedMetadata: SaveMetadata;
declare const dynamicReference: string;
declare const wideFields: readonly FieldDef[];
declare const wideRegistry: SaveMetadata["schemas"];
expectTypeOf(parse(raw, { metadata: widenedMetadata })).toEqualTypeOf<ParsedStruct>();
expectTypeOf(parse(raw, { metadata: widenedMetadata }).unknown).toEqualTypeOf<ParsedValue | undefined>();
expectTypeOf<InferSave<ReturnType<typeof catalog<typeof wideFields, {}>>>["sample"]>().toEqualTypeOf<ParsedStruct>();
const widening = catalog([
    { key: "dynamic", type: "struct", schema: dynamicReference },
    { key: "registered", type: "struct", schema: "child" },
], wideRegistry);
expectTypeOf<InferSave<typeof widening>["sample"]>().toEqualTypeOf<{ dynamic: ParsedStruct; registered: ParsedStruct }>();

type RowField = { readonly key: "row"; readonly type: "uint8" };
declare const prefix: { readonly key: "prefix"; readonly type: "uint32" };
declare const tail: { readonly key: "tail"; readonly type: "bool8" };
declare const variableFields: readonly RowField[];
const mixed = catalog([prefix, ...variableFields, tail], {});
expectTypeOf<InferSave<typeof mixed>["sample"]>().toEqualTypeOf<{ prefix: number; row?: number; tail: boolean }>();

declare const possibleField:
    | { readonly key: "alpha"; readonly type: "uint8" }
    | { readonly key: "beta"; readonly type: "bool8" };
declare const sameKey:
    | { readonly key: "shared"; readonly type: "int16" }
    | { readonly key: "shared"; readonly type: "bool8" };
const choice = catalog([possibleField, sameKey], {});
expectTypeOf<InferSave<typeof choice>["sample"]>()
    .toEqualTypeOf<{ alpha?: number; beta?: boolean; shared: number | boolean }>();

declare const widenedMarker: PrimitiveField & { readonly key: "maybe"; readonly type: "uint8"; readonly condition?: never };
declare const widenedWord: BitfieldsField & { readonly key: "word"; readonly size: 1; readonly condition?: never; readonly disposable?: never; readonly bits: readonly [
    { readonly key: "present"; readonly bit: 0; readonly disposable?: true },
    { readonly key: "count"; readonly startBit: 1; readonly endBit: 7 },
] };
const widenedProperties = catalog([widenedMarker, widenedWord], {});
expectTypeOf<InferSave<typeof widenedProperties>["sample"]>()
    .toEqualTypeOf<{ maybe?: number; word: { present?: boolean; count: number } | null }>();
expectTypeOf<InferSave<typeof widenedProperties, "verbose">["sample"]>()
    .toEqualTypeOf<{ maybe: number; word: { present: boolean; count: number } | null }>();

declare const selectedBlock:
    | { id: "first"; fields: readonly [] }
    | { id: "second"; fields: readonly [] };
const blocks = {
    blockStartSignature: "B", schemas: {}, blocks: [selectedBlock, { id: "last", fields: [] }],
} as const satisfies SaveMetadata;
expectTypeOf<InferSave<typeof blocks>>().toEqualTypeOf<{ first?: {}; second?: {}; last: {} }>();

declare const patternId: `sample-${number}`;
const pattern = { blockStartSignature: "B", schemas: {}, blocks: [{ id: patternId, fields: [] }] } as const;
expectTypeOf<InferSave<typeof pattern>>().toEqualTypeOf<ParsedStruct>();

declare const unknownSchema: SchemaDef;
const fallback = catalog([{ key: "data", type: "struct", schema: "child" }], { child: unknownSchema });
expectTypeOf<InferSave<typeof fallback>["sample"]>().toEqualTypeOf<{ data: ParsedStruct }>();

declare const optionalMode: { metadata: typeof metadata; mode?: "verbose" };
expectTypeOf(parse(raw, optionalMode)).toEqualTypeOf<ConciseResult | VerboseResult>();

declare const maybeConditional:
    | { key: "optional"; type: "uint8" }
    | { key: "optional"; type: "uint8"; condition: { mode: "equals"; field: "kind"; value: 1 } };
const conditionChoice = catalog([{ key: "kind", type: "uint8" }, maybeConditional], {});
expectTypeOf<InferSave<typeof conditionChoice>["sample"]>().toEqualTypeOf<{ kind: number; optional?: number }>();
