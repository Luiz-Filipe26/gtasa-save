export const PRIMITIVE_SIZES: Record<PrimitiveType | VectorType, number> = {
    uint8: 1,
    int8: 1,
    bool8: 1,
    uint16: 2,
    int16: 2,
    uint32: 4,
    int32: 4,
    bool32: 4,
    float32: 4,
    vec2: 8,
    vec3: 12,
    packedVec2: 4,
    packedVec3: 6,
};

export type ConditionDef =
    | { mode: "notIn"; field: string; notIn: readonly (number | string)[] }
    | { mode: "equals"; field: string; value: number | string | boolean };

export type IntegerType =
    | "uint8"
    | "int8"
    | "uint16"
    | "int16"
    | "uint32"
    | "int32";

export type PrimitiveType =
    | IntegerType
    | "float32"
    | "bool8"
    | "bool32";

export type VectorType = "vec2" | "vec3" | "packedVec2" | "packedVec3";

interface BaseField {
    key: string;
    condition?: ConditionDef;
}

interface ValueField extends BaseField {
    disposable?: true;
}

export interface PrimitiveField extends ValueField {
    type: PrimitiveType;
}

export interface VectorField extends ValueField {
    type: VectorType;
}

export interface TextField extends ValueField {
    type: "text";
    length: number;
    encoding: "ascii" | "utf8";
}

export interface BooleanBitDef {
    key: string;
    bit: number;
    disposable?: true;
}

export interface IntegerBitsDef {
    key: string;
    startBit: number;
    endBit: number;
    disposable?: true;
}

export interface BitfieldsEncoding {
    size: 1 | 2 | 4;
    bits: readonly (BooleanBitDef | IntegerBitsDef)[];
    sentinel?: number;
}

export interface BitfieldsField extends ValueField, BitfieldsEncoding {
    type: "bitfields";
}

export interface OpaqueField extends ValueField {
    type: "opaque";
    length: number;
}

export interface SizeGuardField extends BaseField {
    type: "sizeGuard";
    expected: number;
}

export interface StructField extends ValueField {
    type: "struct";
    schema: string;
}

export type ArrayContent =
    | { contentMode: "schema"; schema: string }
    | ({ contentMode: "bitfields" } & BitfieldsEncoding)
    | { contentMode: "primitive"; elementType: PrimitiveType | VectorType };

export type ArraySize =
    | { sizeMode: "prefix"; adjustment?: number }
    | { sizeMode: "terminator"; type: IntegerType; value: number }
    | { sizeMode: "fixed"; count: number }
    | { sizeMode: "byteSize"; byteSize: string }
    | { sizeMode: "dynamicRef"; countRef: string };

export interface ArrayField extends ValueField {
    type: "array";
    layout?: "column-major";
    dims?: readonly [number, number];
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
    | TextField
    | BitfieldsField
    | OpaqueField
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
    fields: readonly OffsetFieldDef[];
}

interface SequenceFields {
    orderType: "sequence";
    fields: readonly FieldDef[];
}

type SchemaSize =
    | { sizePrefix?: never; sizeGuard?: number }
    | { sizePrefix: { type: "uint32"; validate: boolean }; sizeGuard: number };

export type SequenceSchemaDef = SequenceFields & SchemaSize;
export type SchemaDef = (OffsetSchemaDef & SchemaSize) | SequenceSchemaDef;

export type ScanBlockDef = { id: string; scanForNextBlock: true };

export type BlockDef = ({ id: string } & SchemaDef) | ScanBlockDef;

export interface SaveMetadata {
    fileSize?: number;
    byteSumChecksumAtEndType?: IntegerType;
    blockStartSignature: string;
    schemas: Record<string, SchemaDef>;
    blocks: readonly BlockDef[];
}
