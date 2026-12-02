export const INTEGER_SIZES = {
    uint8: 1,
    int8: 1,
    uint16: 2,
    int16: 2,
    uint32: 4,
    int32: 4,
} as const;

export const PRIMITIVE_SIZES: Readonly<Record<PrimitiveType | VectorType, number>> = {
    ...INTEGER_SIZES,
    bool8: 1,
    bool32: 4,
    float32: 4,
    vec2: 8,
    vec3: 12,
    packedVec2: 4,
    packedVec3: 6,
};

export const ConditionMode = {
    IN: "in",
    NOT_IN: "notIn",
    EQUALS: "equals",
} as const;

export type ConditionDef =
    | { mode: typeof ConditionMode.IN; field: string; in: readonly (number | string)[] }
    | { mode: typeof ConditionMode.NOT_IN; field: string; notIn: readonly (number | string)[] }
    | { mode: typeof ConditionMode.EQUALS; field: string; value: number | string | boolean };

export type IntegerType = keyof typeof INTEGER_SIZES;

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
    startBit?: never;
    endBit?: never;
    disposable?: true;
}

export interface IntegerBitsDef {
    key: string;
    bit?: never;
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

interface ArrayFieldDef extends ValueField {
    type: "array";
    content: ArrayContent;
    size: ArraySize;
}

export type ArrayField = ArrayFieldDef & (
    | { layout?: never; dims?: never }
    | { layout: "column-major"; dims: readonly [number, number] }
);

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

interface SchemaFields {
    fields: readonly FieldDef[];
}

type SchemaSize =
    | { sizePrefix?: never; sizeGuard?: number }
    | { sizePrefix: { type: "uint32"; validate: boolean }; sizeGuard: number };

export type SchemaDef = SchemaFields & SchemaSize;

export type BlockDef = { id: string } & SchemaDef;

export interface SaveMetadata {
    fileSize?: number;
    byteSumChecksumAtEndType?: IntegerType;
    blockStartSignature: string;
    schemas: Record<string, SchemaDef>;
    blocks: readonly BlockDef[];
}
