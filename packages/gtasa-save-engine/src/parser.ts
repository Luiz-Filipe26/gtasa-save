import { Scanner } from "./scanner";
import { saveMetadata, type GtaSave } from "./schemas/saveMetadata";
import type { InferSave } from "./types/inferSave";
import {
    FieldDef,
    FlagsEncoding,
    SchemaDef,
    SaveMetadata,
    PrimitiveType,
    VectorType,
    ArrayField,
    ArrayContent,
    IntegerType,
    PRIMITIVE_SIZES,
} from "./types/metadata";
import { ParsedFlags, ParsedStruct, ParsedValue, Vec2, Vec3 } from "./types/saveGame";

const INTEGER_READERS: Record<IntegerType, (s: Scanner) => number> = {
    uint8: (s) => s.readUint8(),
    int8: (s) => s.readInt8(),
    uint16: (s) => s.readUint16(),
    int16: (s) => s.readInt16(),
    uint32: (s) => s.readUint32(),
    int32: (s) => s.readInt32(),
};

const SIMPLE_READERS: Record<PrimitiveType | VectorType, (s: Scanner) => ParsedValue> = {
    ...INTEGER_READERS,
    float32: (s) => s.readFloat32(),
    bool8: (s) => s.readUint8() !== 0,
    bool32: (s) => s.readUint32() !== 0,
    vec2: (s): Vec2 => ({ x: s.readFloat32(), y: s.readFloat32() }),
    vec3: (s): Vec3 => ({
        x: s.readFloat32(),
        y: s.readFloat32(),
        z: s.readFloat32(),
    }),
    packedVec2: (s): Vec2 => ({ x: s.readInt16(), y: s.readInt16() }),
    packedVec3: (s): Vec3 => ({
        x: s.readInt16(),
        y: s.readInt16(),
        z: s.readInt16(),
    }),
};

const FLAG_READERS = {
    1: (s: Scanner) => s.readUint8(),
    2: (s: Scanner) => s.readUint16(),
    4: (s: Scanner) => s.readUint32(),
};

export function parse(rawData: Uint8Array): GtaSave;
export function parse<const M extends SaveMetadata | undefined>(
    rawData: Uint8Array,
    metadata: M,
): M extends SaveMetadata ? InferSave<M> : GtaSave;
// The overloads describe how the interpreter fills this dynamic object from metadata.
export function parse(rawData: Uint8Array, metadata: SaveMetadata = saveMetadata): ParsedStruct {
    return parseBlocks(new Scanner(validateFile(rawData, metadata)), metadata);
}

function validateFile(rawData: Uint8Array, metadata: SaveMetadata): Uint8Array {
    const { fileSize, byteSumChecksumAtEndType: checksumType } = metadata;
    if (fileSize !== undefined && rawData.byteLength !== fileSize) {
        throw new Error(`Invalid file size: expected ${fileSize} bytes, got ${rawData.byteLength}.`);
    }
    if (checksumType === undefined) return rawData;

    const checksumOffset = rawData.byteLength - PRIMITIVE_SIZES[checksumType];
    if (checksumOffset < 0) {
        throw new Error(`File is too short for a trailing ${checksumType} checksum.`);
    }
    const stored = INTEGER_READERS[checksumType](new Scanner(rawData.subarray(checksumOffset)));
    const body = rawData.subarray(0, checksumOffset);
    let sum = 0;
    for (const byte of body) sum += byte;
    if (sum !== stored) {
        throw new Error(
            `File checksum mismatch at offset 0x${checksumOffset.toString(16)}: ` +
            `stored 0x${stored.toString(16)}, calculated 0x${sum.toString(16)}.`,
        );
    }
    return body;
}

function parseBlocks(scanner: Scanner, metadata: SaveMetadata): ParsedStruct {
    const jsonResult: ParsedStruct = {};

    const { blockStartSignature, blocks, schemas } = metadata;
    const signatureLength = blockStartSignature.length;

    for (const block of blocks) {
        const signature = scanner.readString(signatureLength);

        if (signature !== blockStartSignature) {
            throw new Error(
                `Expected signature '${blockStartSignature}' for block '${block.id}', ` +
                `but found '${signature}' at offset 0x${(scanner.getOffset() - signatureLength).toString(16)}.`,
            );
        }

        if ("scanForNextBlock" in block) {
            const payloadOffset = scanner.getOffset();
            while (scanner.canRead(signatureLength)) {
                const pos = scanner.getOffset();
                if (scanner.readString(signatureLength) === blockStartSignature) {
                    scanner.seek(pos);
                    break;
                }
                scanner.seek(pos + 1);
            }
            if (!scanner.canRead(signatureLength)) {
                throw new Error(
                    `Could not find a block signature after '${block.id}' from offset 0x${payloadOffset.toString(16)}.`,
                );
            }
            continue;
        }

        const blockBaseOffset = scanner.getOffset();
        jsonResult[block.id] = parseSchema(scanner, block, blockBaseOffset, schemas);
    }

    return jsonResult;
}

function parseSchema(
    scanner: Scanner,
    schema: SchemaDef,
    baseOffset: number,
    schemas: SaveMetadata["schemas"],
    parentContext: ParsedStruct = {},
): ParsedStruct {
    if (schema.sizePrefix) {
        const prefixOffset = scanner.getOffset();
        const size = scanner.readUint32();
        if (schema.sizePrefix.validate && size !== schema.sizeGuard) {
            throw new Error(
                `Size prefix mismatch at offset 0x${prefixOffset.toString(16)}: read ${size}, expected ${schema.sizeGuard}.`,
            );
        }
        baseOffset = scanner.getOffset();
    }

    const result: ParsedStruct = {};

    const fieldsToProcess =
        schema.orderType === "offset"
            ? schema.fields.map((f) => ({
                field: f.field,
                offset: parseInt(f.offset, 16),
            }))
            : schema.fields.map((field) => ({
                field,
                offset: null,
            }));

    for (const { field, offset } of fieldsToProcess) {
        const mergedContext: ParsedStruct = {
            ...parentContext,
            ...result,
        };

        if (!checkCondition(field, mergedContext)) continue;

        if (offset !== null) scanner.seek(baseOffset + offset);

        const value = parseField(scanner, field, baseOffset, schemas, mergedContext);

        if (value !== undefined) {
            result[field.key] = value;
        }
    }

    if (schema.sizeGuard !== undefined && scanner.getOffset() - baseOffset !== schema.sizeGuard) {
        throw new Error(
            `Schema size guard at offset 0x${baseOffset.toString(16)}: consumed ${scanner.getOffset() - baseOffset}, expected ${schema.sizeGuard}.`,
        );
    }

    return result;
}

function parseFlags(scanner: Scanner, field: FlagsEncoding): ParsedFlags | null {
    const rawValue = FLAG_READERS[field.size](scanner);
    if (rawValue === field.sentinel) return null;

    const result: ParsedFlags = {};
    for (const [name, bit] of Object.entries(field.bits)) {
        result[name] = (rawValue & (1 << bit)) !== 0;
    }
    return result;
}

function parseField(
    scanner: Scanner,
    field: FieldDef,
    baseOffset: number,
    schemas: SaveMetadata["schemas"],
    context: ParsedStruct,
): ParsedValue | undefined {
    if (field.type in SIMPLE_READERS) {
        return SIMPLE_READERS[field.type as PrimitiveType | VectorType](scanner);
    }

    switch (field.type) {
        case "align":
            scanner.align(field.boundary);
            return undefined;

        case "char":
            return scanner.readString(field.length);

        case "skip":
            return Array.from(scanner.readBytes(field.length))
                .map((b) => b.toString(16).padStart(2, "0"))
                .join("");

        case "sizeGuard":
            const currentOffset = scanner.getOffset() - baseOffset;

            if (currentOffset !== field.expected)
                throw new Error(
                    `SizeGuard failed for '${field.key}'. Current offset: 0x${currentOffset.toString(16)}, expected: 0x${field.expected.toString(16)}.`,
                );

            return undefined;

        case "flags":
            return parseFlags(scanner, field);

        case "struct":
            const structSchema = schemas[field.schema];

            if (!structSchema)
                throw new Error(
                    `Schema '${field.schema}' is not registered in the catalog.`,
                );

            return parseSchema(scanner, structSchema, scanner.getOffset(), schemas, context);

        case "array":
            return applyArrayLayout(field, parseArrayItems(scanner, field, schemas, context));

        default:
            throw new Error(`Unsupported type: ${field.type}.`);
    }
}

function applyArrayLayout(field: ArrayField, items: ParsedValue[]): ParsedValue[] {
    if (field.layout !== "column-major" || !field.dims) return items;

    const [rows, cols] = field.dims;
    const reshaped: ParsedValue[][] = Array.from(
        { length: rows },
        () => new Array<ParsedValue>(cols),
    );

    for (let i = 0; i < items.length; i++) {
        const row = i % rows;
        const column = Math.floor(i / rows);
        reshaped[row][column] = items[i];
    }

    return reshaped;
}

function parseArrayItems(
    scanner: Scanner,
    field: ArrayField,
    schemas: SaveMetadata["schemas"],
    context: ParsedStruct,
): ParsedValue[] {
    const items: ParsedValue[] = [];
    const shouldContinue = createIterationCondition(scanner, field, context);
    const terminated = field.size.sizeMode === "terminator";

    while (shouldContinue()) {
        const offset = scanner.getOffset();
        try {
            items.push(parseArrayItem(scanner, field.content, schemas, context));
        } catch (error) {
            if (!terminated) throw error;
            throw new Error(`Cannot read an item of array '${field.key}' at offset ${offset}.`, {
                cause: error,
            });
        }
        if (terminated && scanner.getOffset() <= offset) {
            throw new Error(`Item of array '${field.key}' consumed no bytes at offset ${offset}.`);
        }
    }

    return items;
}

function parseArrayItem(
    scanner: Scanner,
    content: ArrayContent,
    schemas: SaveMetadata["schemas"],
    context: ParsedStruct,
): ParsedValue {
    if (content.contentMode === "schema") {
        const schema = schemas[content.schema];
        if (!schema) throw new Error(`Array schema '${content.schema}' was not found.`);
        return parseSchema(scanner, schema, scanner.getOffset(), schemas, context);
    }
    if (content.contentMode === "flags") return parseFlags(scanner, content);
    return SIMPLE_READERS[content.elementType](scanner);
}

function createIterationCondition(
    scanner: Scanner,
    field: ArrayField,
    context: ParsedStruct,
): () => boolean {
    const size = field.size;
    if (size.sizeMode === "terminator") {
        const width = PRIMITIVE_SIZES[size.type];
        const signed = size.type.startsWith("int");
        const bits = width * 8;
        const limit = 2 ** (signed ? bits - 1 : bits);
        const minimum = signed ? -limit : 0;
        if (!Number.isInteger(size.value) || size.value < minimum || size.value >= limit) {
            throw new Error(`Invalid ${size.type} terminator for array '${field.key}': ${size.value}.`);
        }

        const read = INTEGER_READERS[size.type];
        return () => {
            const offset = scanner.getOffset();
            if (!scanner.canRead(width)) {
                throw new Error(
                    `Missing or truncated terminator for array '${field.key}' at offset ${offset}.`,
                );
            }
            if (read(scanner) === size.value) return false;
            scanner.seek(offset);
            return true;
        };
    }

    if (size.sizeMode === "byteSize") {
        const totalBytes = context[size.byteSize];

        if (typeof totalBytes !== "number") {
            throw new Error(
                `Referenced byteSize field '${size.byteSize}' was not found in the current context.`,
            );
        }

        const endOffset = scanner.getOffset() + totalBytes;

        return () => scanner.getOffset() < endOffset;
    }

    let count: number;
    if (size.sizeMode === "fixed") {
        count = size.count;
    } else if (size.sizeMode === "dynamicRef") {
        const reference = context[size.countRef];
        if (typeof reference !== "number") {
            throw new Error(
                `Dynamic reference '${size.countRef}' was not found in the current context for field '${field.key}'.`,
            );
        }
        count = reference;
    } else {
        const offset = scanner.getOffset();
        const prefix = scanner.readUint32();
        const adjustment = size.adjustment ?? 0;
        count = prefix + adjustment;
        if (!Number.isSafeInteger(adjustment) || !Number.isSafeInteger(count) || count < 0) {
            throw new Error(
                `Invalid count for array '${field.key}' at offset ${offset}: prefix ${prefix}, adjustment ${adjustment}.`,
            );
        }
    }

    let i = 0;
    return () => i++ < count;
}

function checkCondition(field: FieldDef, context: ParsedStruct): boolean {
    if (!field.condition) return true;

    const condition = field.condition;
    const value = context[condition.field];

    if (value === undefined) return true;

    switch (condition.mode) {
        case "notIn":
            if (typeof value !== "number" && typeof value !== "string") {
                throw new Error(
                    `Field '${condition.field}' has an incompatible type for the 'notIn' condition.`,
                );
            }

            return !condition.notIn.includes(value);

        case "equals":
            return value === condition.value;
    }
}
