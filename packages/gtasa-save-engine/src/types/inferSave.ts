import type { ArrayContent, ArrayField, BlockDef, FieldDef, SaveMetadata, SchemaDef } from "./metadata";
import type { ParsedStruct, Vec2, Vec3 } from "./saveGame";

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
    char: string;
    skip: string;
};

type InferRegisteredSchema<Name extends string, Schemas extends SchemaRegistry> =
    string extends Name ? ParsedStruct
        : Schemas extends SchemaRegistry
            ? Name extends keyof Schemas ? InferSchema<Schemas[Name], Schemas> : never
        : never;

type InferFlags<Encoding> = Encoding extends { bits: infer Bits }
    ? { -readonly [Bit in keyof Bits]: boolean } | ("sentinel" extends keyof Encoding ? null : never)
    : never;

type InferArrayItem<Content extends ArrayContent, Schemas extends SchemaRegistry> =
    Content extends { contentMode: "schema"; schema: infer Name extends string }
        ? InferRegisteredSchema<Name, Schemas>
        : Content extends { contentMode: "flags" } ? InferFlags<Content>
        : Content extends { elementType: infer Type extends keyof ScalarValue }
            ? ScalarValue[Type]
            : never;

type InferArray<Field extends ArrayField, Schemas extends SchemaRegistry> =
    Field extends { layout: "column-major"; dims: readonly [number, number] }
        ? InferArrayItem<Field["content"], Schemas>[][]
        : "layout" | "dims" extends keyof Field
            ? InferArrayItem<Field["content"], Schemas>[] | InferArrayItem<Field["content"], Schemas>[][]
            : InferArrayItem<Field["content"], Schemas>[];

type InferField<Field extends FieldDef, Schemas extends SchemaRegistry> =
    Field extends { type: keyof ScalarValue } ? ScalarValue[Field["type"]]
        : Field extends { type: "flags" } ? InferFlags<Field>
        : Field extends { type: "struct"; schema: infer Name extends string }
            ? InferRegisteredSchema<Name, Schemas>
        : Field extends ArrayField ? InferArray<Field, Schemas>
        : never;

type UnwrapField<Entry> = Entry extends { field: infer Field } ? Field : Entry;
type OutputFields<Entry> = Extract<
    UnwrapField<Entry>,
    Exclude<FieldDef, { type: "align" | "sizeGuard" }>
>;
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

type RequiredFieldKeys<Slot> =
    Slot extends [infer Entry]
        ? GuaranteedKey<UnwrapField<Entry>, OutputFields<Entry> & { condition?: never }, "key">
        : never;

type RequiredBlockIds<Slot> =
    Slot extends [infer Block] ? GuaranteedKey<Block, Extract<Block, ModeledBlock>, "id"> : never;

type Simplify<Shape> = { [Key in keyof Shape]: Shape[Key] };
type WithRequired<Shape, Keys extends keyof Shape> =
    Simplify<Partial<Shape> & Pick<Shape, Keys>>;

type SchemaShape<Fields extends FieldDef, Schemas extends SchemaRegistry> = {
    [Field in Fields as Field["key"]]: InferField<Field, Schemas>;
};

type InferSchema<Schema extends SchemaDef, Schemas extends SchemaRegistry> =
    InferFields<Schema["fields"], Schemas>;

type InferFields<Fields extends readonly unknown[], Schemas extends SchemaRegistry> =
    Fields extends readonly unknown[]
        ? [IndexKey<OutputFields<Fields[number]>["key"]>] extends [never]
            ? WithRequired<
                SchemaShape<OutputFields<Fields[number]>, Schemas>,
                RequiredFieldKeys<FixedSlots<Fields>>
            >
            : ParsedStruct
        : never;

type SaveShape<Blocks extends BlockDef, Schemas extends SchemaRegistry> = {
    [Block in Extract<Blocks, ModeledBlock> as Block["id"]]: InferSchema<Block, Schemas>;
};

type InferBlocks<Blocks extends readonly BlockDef[], Schemas extends SchemaRegistry> =
    Blocks extends readonly BlockDef[]
        ? [IndexKey<Extract<Blocks[number], ModeledBlock>["id"]>] extends [never]
            ? WithRequired<
                SaveShape<Blocks[number], Schemas>,
                RequiredBlockIds<FixedSlots<Blocks>>
            >
            : ParsedStruct
        : never;

export type InferSave<Metadata extends SaveMetadata> =
    Metadata extends SaveMetadata ? InferBlocks<Metadata["blocks"], Metadata["schemas"]> : never;
