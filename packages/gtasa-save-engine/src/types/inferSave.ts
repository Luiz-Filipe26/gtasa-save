import type { ArrayContent, ArrayField, BitfieldsEncoding, BlockDef, FieldDef, SaveMetadata, SchemaDef } from "./metadata";
import type { ParsedStruct, ParsedText, ParseMode, Vec2, Vec3 } from "./saveGame";

type SchemaRegistry = SaveMetadata["schemas"];

type ScalarValue = {
    uint8: number;
    int8: number;
    uint16: number;
    int16: number;
    uint32: number;
    int32: number;
    float32: number;
    bool8: boolean;
    bool32: boolean;
    vec2: Vec2;
    vec3: Vec3;
    packedVec2: Vec2;
    packedVec3: Vec3;
    text: ParsedText;
    opaque: string;
};

type InferRegisteredSchema<Name extends string, Schemas extends SchemaRegistry, Mode extends ParseMode> =
    string extends Name ? ParsedStruct
        : Schemas extends SchemaRegistry
            ? Name extends keyof Schemas ? InferSchema<Schemas[Name], Schemas, Mode> : never
        : never;

type Visible<Entry, Mode extends ParseMode> =
    Mode extends "verbose" ? Entry : Entry extends { disposable: true } ? never : Entry;

// A widened optional marker may omit the key in concise mode.
type AlwaysVisible<Mode extends ParseMode> =
    Mode extends "verbose" ? unknown : { disposable?: never };

type BitShape<Bit> = {
    -readonly [Entry in Extract<Bit, { key: string }> as Entry["key"]]:
        Entry extends { bit: number } ? boolean : number;
};

type InferBitfields<Encoding, Mode extends ParseMode> =
    Encoding extends BitfieldsEncoding ? WithRequired<
        BitShape<Visible<Encoding["bits"][number], Mode>>,
        RequiredBitKeys<FixedSlots<Encoding["bits"]>, Mode>
    > | ("sentinel" extends keyof Encoding ? null : never) : never;

type InferArrayItem<Content extends ArrayContent, Schemas extends SchemaRegistry, Mode extends ParseMode> =
    Content extends { contentMode: "schema"; schema: infer Name extends string }
        ? InferRegisteredSchema<Name, Schemas, Mode>
        : Content extends { contentMode: "bitfields" } ? InferBitfields<Content, Mode>
        : Content extends { elementType: infer Type extends keyof ScalarValue }
            ? ScalarValue[Type]
            : never;

type InferArray<Field extends ArrayField, Schemas extends SchemaRegistry, Mode extends ParseMode> =
    Field extends { layout: "column-major"; dims: readonly [number, number] }
        ? InferArrayItem<Field["content"], Schemas, Mode>[][]
        : "layout" | "dims" extends keyof Field
            ? InferArrayItem<Field["content"], Schemas, Mode>[] | InferArrayItem<Field["content"], Schemas, Mode>[][]
            : InferArrayItem<Field["content"], Schemas, Mode>[];

type InferField<Field extends FieldDef, Schemas extends SchemaRegistry, Mode extends ParseMode> =
    Field extends { type: keyof ScalarValue } ? ScalarValue[Field["type"]]
        : Field extends { type: "bitfields" } ? InferBitfields<Field, Mode>
        : Field extends { type: "struct"; schema: infer Name extends string }
            ? InferRegisteredSchema<Name, Schemas, Mode>
        : Field extends ArrayField ? InferArray<Field, Schemas, Mode>
        : never;

type UnwrapField<Entry> = Entry extends { field: infer Field } ? Field : Entry;
type OutputFields<Entry, Mode extends ParseMode> = Visible<Extract<
    UnwrapField<Entry>,
    Exclude<FieldDef, { type: "align" | "sizeGuard" }>
>, Mode>;
type ModeledBlock = Extract<BlockDef, SchemaDef>;

// A spread of scan entries can leave known entries on either side.
type VariadicSlots<Entries extends readonly unknown[], Slots = never> =
    Entries extends readonly [infer First, ...infer Rest] ? VariadicSlots<Rest, Slots | [First]>
        : Entries extends readonly [...infer Rest, infer Last] ? VariadicSlots<Rest, Slots | [Last]>
        : Slots;

// Box each slot so a union in one position does not become several guaranteed entries.
type FixedSlots<Entries extends readonly unknown[]> =
    number extends Entries["length"] ? VariadicSlots<Entries>
        : { [Index in keyof Entries]: [Entries[Index]] }[number];

type KeyOf<Entry, Property extends "id" | "key"> =
    Entry extends Record<Property, infer Key extends string> ? Key : never;

// An index signature, including a template pattern, cannot prove a named property exists.
type IndexKey<Key extends string> =
    Key extends string ? {} extends Record<Key, never> ? Key : never : never;

// A key is required only if every alternative in this slot emits that key.
type GuaranteedKey<Entry, Emitted, Property extends "id" | "key"> = {
    [Key in KeyOf<Emitted, Property>]: [Entry] extends [Emitted & Record<Property, Key>] ? Key : never;
}[KeyOf<Emitted, Property>];

type RequiredFieldKeys<Slot, Mode extends ParseMode> =
    Slot extends [infer Entry]
        ? GuaranteedKey<UnwrapField<Entry>, OutputFields<Entry, Mode> & { condition?: never } & AlwaysVisible<Mode>, "key">
        : never;

type RequiredBitKeys<Slot, Mode extends ParseMode> =
    Slot extends [infer Entry]
        ? GuaranteedKey<Entry, Visible<Entry, Mode> & AlwaysVisible<Mode>, "key">
        : never;

type RequiredBlockIds<Slot> =
    Slot extends [infer Block] ? GuaranteedKey<Block, Extract<Block, ModeledBlock>, "id"> : never;

type Simplify<Shape> = { [Key in keyof Shape]: Shape[Key] };
type WithRequired<Shape, Keys extends keyof Shape> =
    Simplify<Partial<Shape> & Pick<Shape, Keys>>;

type SchemaShape<Fields extends FieldDef, Schemas extends SchemaRegistry, Mode extends ParseMode> = {
    [Field in Fields as Field["key"]]: InferField<Field, Schemas, Mode>;
};

type InferSchema<Schema extends SchemaDef, Schemas extends SchemaRegistry, Mode extends ParseMode> =
    InferFields<Schema["fields"], Schemas, Mode>;

type InferFields<Fields extends readonly unknown[], Schemas extends SchemaRegistry, Mode extends ParseMode> =
    Fields extends readonly unknown[]
        ? [IndexKey<OutputFields<Fields[number], Mode>["key"]>] extends [never]
            ? WithRequired<
                SchemaShape<OutputFields<Fields[number], Mode>, Schemas, Mode>,
                RequiredFieldKeys<FixedSlots<Fields>, Mode>
            >
            : ParsedStruct
        : never;

type SaveShape<Blocks extends BlockDef, Schemas extends SchemaRegistry, Mode extends ParseMode> = {
    [Block in Extract<Blocks, ModeledBlock> as Block["id"]]: InferSchema<Block, Schemas, Mode>;
};

type InferBlocks<Blocks extends readonly BlockDef[], Schemas extends SchemaRegistry, Mode extends ParseMode> =
    Blocks extends readonly BlockDef[]
        ? [IndexKey<Extract<Blocks[number], ModeledBlock>["id"]>] extends [never]
            ? WithRequired<
                SaveShape<Blocks[number], Schemas, Mode>,
                RequiredBlockIds<FixedSlots<Blocks>>
            >
            : ParsedStruct
        : never;

// Distribute over modes at the save level so all nested values share one projection.
export type InferSave<Metadata extends SaveMetadata, Mode extends ParseMode = "concise"> =
    Metadata extends SaveMetadata
        ? Mode extends ParseMode ? InferBlocks<Metadata["blocks"], Metadata["schemas"], Mode> : never
        : never;
