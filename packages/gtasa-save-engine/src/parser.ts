import {
    checkCondition,
    isNonnegativeInteger,
    parseText,
    encodeHex,
    requireContextValue,
    validateMetadata,
    withErrorContext,
} from "./format";
import { Scanner } from "./scanner";
import { saveMetadata, type GtaSave } from "./schemas/saveMetadata";
import type { InferSave } from "./types/inferSave";
import {
    FieldDef,
    BitfieldsEncoding,
    SchemaDef,
    SaveMetadata,
    PrimitiveType,
    VectorType,
    ArrayField,
    ArrayContent,
    IntegerType,
    PRIMITIVE_SIZES,
} from "./types/metadata";
import type { ParsedStruct, ParsedValue, ParseMode, Vec2, Vec3 } from "./types/saveGame";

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

const BITFIELD_READERS = {
    1: INTEGER_READERS.uint8,
    2: INTEGER_READERS.uint16,
    4: INTEGER_READERS.uint32,
};

type Omissions = Map<ParsedStruct, Set<string>>;

export interface ParseOptions {
    metadata?: SaveMetadata;
    mode?: ParseMode;
}

type ParseResult<Metadata, Mode> = InferSave<
    Metadata extends SaveMetadata ? Metadata : typeof saveMetadata,
    Mode extends ParseMode ? Mode : "concise"
>;

export function parse(rawData: Uint8Array): GtaSave;
export function parse<const Options extends ParseOptions | undefined>(
    rawData: Uint8Array,
    options: Options,
): Options extends ParseOptions ? ParseResult<Options["metadata"], Options["mode"]> : GtaSave;
// The overloads bind the projected result to the metadata and mode used here.
export function parse(rawData: Uint8Array, options: ParseOptions = {}): ParsedStruct {
    const { metadata = saveMetadata, mode = "concise" } = options;
    const signature = new TextEncoder().encode(metadata.blockStartSignature);
    validateMetadata(metadata, signature);
    const scanner = new Scanner(validateFile(rawData, metadata));
    const omissions: Omissions | undefined = mode === "concise" ? new Map() : undefined;
    const result = parseBlocks(scanner, metadata, signature, omissions);

    // Remove only fields that actually ran, after all parsing contexts are finished.
    if (omissions) {
        for (const [record, keys] of omissions) {
            for (const key of keys) delete record[key];
        }
    }
    return result;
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

function parseBlocks(
    scanner: Scanner,
    metadata: SaveMetadata,
    signature: Uint8Array,
    omissions: Omissions | undefined,
): ParsedStruct {
    const jsonResult: ParsedStruct = {};

    for (const block of metadata.blocks) {
        const offset = scanner.getOffset();
        try {
            if (!scanner.canRead(signature.length)) {
                throw new Error(`Truncated signature, expected ${signature.length} bytes.`);
            }
            const bytes = scanner.readBytes(signature.length);
            if (!bytes.every((byte, index) => byte === signature[index])) {
                throw new Error(
                    `Expected signature '${metadata.blockStartSignature}' (hex ${encodeHex(signature)}), ` +
                    `found hex ${encodeHex(bytes)}.`,
                );
            }
            jsonResult[block.id] = parseSchema(scanner, block, metadata.schemas, omissions);
        } catch (error) {
            throw withErrorContext(`Block '${block.id}' at offset ${offset}`, error);
        }
    }

    return jsonResult;
}

function parseSchema(
    scanner: Scanner,
    schema: SchemaDef,
    schemas: SaveMetadata["schemas"],
    omissions: Omissions | undefined,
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
    }
    const baseOffset = scanner.getOffset();

    const result: ParsedStruct = {};
    let disposableKeys: Set<string> | undefined;

    for (const field of schema.fields) {
        const mergedContext: ParsedStruct = {
            ...parentContext,
            ...result,
        };

        const offset = scanner.getOffset();
        try {
            if (!checkCondition(field, mergedContext)) continue;
            const value = parseField(scanner, field, baseOffset, schemas, omissions, mergedContext);
            if (value !== undefined) {
                result[field.key] = value;
                if (omissions && "disposable" in field && field.disposable) {
                    (disposableKeys ??= new Set()).add(field.key);
                }
            }
        } catch (error) {
            throw withErrorContext(`Field '${field.key}' at offset ${offset}`, error);
        }
    }

    if (schema.sizeGuard !== undefined && scanner.getOffset() - baseOffset !== schema.sizeGuard) {
        throw new Error(
            `Schema size guard at offset 0x${baseOffset.toString(16)}: consumed ${scanner.getOffset() - baseOffset}, expected ${schema.sizeGuard}.`,
        );
    }

    if (omissions && disposableKeys?.size) omissions.set(result, disposableKeys);
    return result;
}

function parseBitfields(
    scanner: Scanner,
    encoding: BitfieldsEncoding,
    omissions: Omissions | undefined,
): ParsedStruct | null {
    const raw = BITFIELD_READERS[encoding.size](scanner);
    if (raw === encoding.sentinel) return null;

    // Arithmetic truncation keeps a full 32-bit range unsigned.
    const result = Object.fromEntries(encoding.bits.map(bit => [
        bit.key,
        bit.bit !== undefined
            ? (raw & (1 << bit.bit)) !== 0
            : (raw >>> bit.startBit) % 2 ** (bit.endBit - bit.startBit + 1),
    ]));
    if (omissions) {
        const keys = encoding.bits.filter(bit => bit.disposable).map(bit => bit.key);
        if (keys.length) omissions.set(result, new Set(keys));
    }
    return result;
}

function parseField(
    scanner: Scanner,
    field: FieldDef,
    baseOffset: number,
    schemas: SaveMetadata["schemas"],
    omissions: Omissions | undefined,
    context: ParsedStruct,
): ParsedValue | undefined {
    if (Object.hasOwn(SIMPLE_READERS, field.type)) {
        return SIMPLE_READERS[field.type as PrimitiveType | VectorType](scanner);
    }

    switch (field.type) {
        case "align":
            scanner.align(field.boundary);
            return undefined;

        case "text":
            return parseText(scanner.readBytes(field.length), field.encoding);

        case "opaque":
            return encodeHex(scanner.readBytes(field.length));

        case "sizeGuard":
            const currentOffset = scanner.getOffset() - baseOffset;

            if (currentOffset !== field.expected)
                throw new Error(
                    `SizeGuard failed for '${field.key}'. Current offset: 0x${currentOffset.toString(16)}, expected: 0x${field.expected.toString(16)}.`,
                );

            return undefined;

        case "bitfields":
            return parseBitfields(scanner, field, omissions);

        case "struct":
            return parseSchema(scanner, schemas[field.schema], schemas, omissions, context);

        case "array":
            return applyArrayLayout(field, parseArrayItems(scanner, field, schemas, omissions, context));

        default:
            throw new Error(`Unsupported type: ${field.type}.`);
    }
}

function applyArrayLayout(field: ArrayField, items: ParsedValue[]): ParsedValue[] {
    if (field.layout !== "column-major") return items;

    const [rows, cols] = field.dims;
    if (items.length !== rows * cols) {
        throw new Error(`Matrix ${rows}×${cols} expects ${rows * cols} items, read ${items.length}.`);
    }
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
    omissions: Omissions | undefined,
    context: ParsedStruct,
): ParsedValue[] {
    const items: ParsedValue[] = [];
    const shouldContinue = createIterationCondition(scanner, field, context);
    while (shouldContinue()) {
        const offset = scanner.getOffset();
        try {
            items.push(parseArrayItem(scanner, field.content, schemas, omissions, context));
        } catch (error) {
            throw withErrorContext(`Cannot read item ${items.length} of array '${field.key}' at offset ${offset}`, error);
        }
        if (scanner.getOffset() <= offset) {
            throw new Error(`Item ${items.length - 1} of array '${field.key}' consumed no bytes at offset ${offset}.`);
        }
    }

    return items;
}

function parseArrayItem(
    scanner: Scanner,
    content: ArrayContent,
    schemas: SaveMetadata["schemas"],
    omissions: Omissions | undefined,
    context: ParsedStruct,
): ParsedValue {
    const { contentMode } = content;
    switch (contentMode) {
        case "schema":
            return parseSchema(scanner, schemas[content.schema], schemas, omissions, context);
        case "bitfields":
            return parseBitfields(scanner, content, omissions);
        case "primitive":
            return SIMPLE_READERS[content.elementType](scanner);
        default:
            throw new Error(`Unknown array content mode '${contentMode}'.`);
    }
}

function createIterationCondition(
    scanner: Scanner,
    field: ArrayField,
    context: ParsedStruct,
): () => boolean {
    const size = field.size;
    const { sizeMode } = size;
    if (sizeMode === "terminator") {
        const width = PRIMITIVE_SIZES[size.type];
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

    if (sizeMode === "byteSize") {
        const totalBytes = requireContextValue(context, size.byteSize);
        if (!isNonnegativeInteger(totalBytes)) {
            throw new Error(`Invalid byte budget from '${size.byteSize}': expected a nonnegative safe integer.`);
        }
        const start = scanner.getOffset();
        if (!scanner.canRead(totalBytes)) {
            throw new Error(`Byte budget of ${totalBytes} bytes at offset ${start} exceeds the remaining input.`);
        }
        return () => {
            const consumed = scanner.getOffset() - start;
            if (consumed > totalBytes) {
                throw new Error(`Byte budget exceeded at offset ${scanner.getOffset()}: expected ${totalBytes} bytes, read ${consumed}.`);
            }
            return consumed < totalBytes;
        };
    }

    let count: number;
    if (sizeMode === "fixed") {
        count = size.count;
    } else if (sizeMode === "dynamicRef") {
        const reference = requireContextValue(context, size.countRef);
        if (!isNonnegativeInteger(reference)) {
            throw new Error(`Invalid count from '${size.countRef}': expected a nonnegative safe integer, got ${reference}.`);
        }
        count = reference;
    } else if (sizeMode === "prefix") {
        const offset = scanner.getOffset();
        const prefix = scanner.readUint32();
        const adjustment = size.adjustment ?? 0;
        count = prefix + adjustment;
        if (!isNonnegativeInteger(count)) {
            throw new Error(
                `Invalid count for array '${field.key}' at offset ${offset}: prefix ${prefix}, adjustment ${adjustment}.`,
            );
        }
    } else {
        throw new Error(`Unknown array size mode '${sizeMode}'.`);
    }

    let i = 0;
    return () => i++ < count;
}
