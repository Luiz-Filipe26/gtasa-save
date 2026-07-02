export const PRIMITIVE_SIZES: Record<PrimitiveType | VectorType, number> = {
    uint8: 1,
    int8: 1,
    bool8: 1,
    uint16: 2,
    int16: 2,
    uint32: 4,
    int32: 4,
    float32: 4,
    vec2: 8,
    vec3: 12,
};

export type ConditionDef =
    | { mode: "notIn"; field: string; notIn: (number | string)[] }
    | { mode: "equals"; field: string; value: number | string | boolean };

export type PrimitiveType =
    | "uint8"
    | "int8"
    | "uint16"
    | "int16"
    | "uint32"
    | "int32"
    | "float32"
    | "bool8";

export type VectorType = "vec2" | "vec3";

export interface BaseField {
    key: string;
    condition?: ConditionDef;
}

export interface PrimitiveField extends BaseField {
    type: PrimitiveType;
}

export interface VectorField extends BaseField {
    type: VectorType;
}

export interface CharField extends BaseField {
    type: "char";
    length: number;
}

export interface FlagsField extends BaseField {
    type: "flags";
    size: 1 | 2 | 4;
    bits: Record<string, number>;
}

export interface SkipField extends BaseField {
    type: "skip";
    length: number;
}

export interface SizeGuardField extends BaseField {
    type: "sizeGuard";
    expected: number;
}

export interface StructField extends BaseField {
    type: "struct";
    schema: string;
}

export type ArrayContent =
    | { contentMode: "schema"; schema: string }
    | { contentMode: "primitive"; elementType: PrimitiveType | VectorType };

export type ArraySize =
    | { sizeMode: "prefix" }
    | { sizeMode: "fixed"; count: number }
    | { sizeMode: "byteSize"; byteSize: string }
    | { sizeMode: "dynamicRef"; countRef: string };

export interface ArrayField extends BaseField {
    type: "array";
    layout?: "column-major";
    dims?: [number, number];
    content: ArrayContent;
    size: ArraySize;
}

export interface AlignField extends BaseField {
    type: "align";
    boundary: number;
}

export type FieldDef =
    | PrimitiveField
    | VectorField
    | CharField
    | FlagsField
    | SkipField
    | SizeGuardField
    | StructField
    | ArrayField
    | AlignField;

export interface OffsetFieldDef {
    offset: string;
    field: FieldDef;
}

export interface OffsetSchemaDef {
    orderType: "offset";
    fields: OffsetFieldDef[];
}

export interface SequenceSchemaDef {
    orderType: "sequence";
    fields: FieldDef[];
}

export type SchemaDef = OffsetSchemaDef | SequenceSchemaDef;

export interface BaseBlockDef {
    id: string;
}

export interface OffsetBlockDef extends BaseBlockDef {
    orderType: "offset";
    fields: OffsetFieldDef[];
}

export interface SequenceBlockDef extends BaseBlockDef {
    orderType: "sequence";
    fields: FieldDef[];
}

export type BlockDef = OffsetBlockDef | SequenceBlockDef;

export interface SaveMetadata {
    blockStartSignature: string;
    schemas: Record<string, SchemaDef>;
    blocks: BlockDef[];
}
