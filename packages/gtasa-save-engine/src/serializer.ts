import {
    checkCondition,
    isNonnegativeInteger,
    parseText,
    requireContextValue,
    validateMetadata,
    withErrorContext,
} from "./format";
import { saveMetadata } from "./schemas/saveMetadata";
import type { InferSaveInput } from "./types/inferSave";
import {
    PRIMITIVE_SIZES,
    type ArrayField,
    type BitfieldsEncoding,
    type FieldDef,
    type PrimitiveType,
    type SaveMetadata,
    type SchemaDef,
    type VectorType,
} from "./types/metadata";
import type { ParsedStruct, ParsedValue } from "./types/saveGame";
import { BinaryWriter } from "./writer";

export function serialize(save: InferSaveInput<typeof saveMetadata>): Uint8Array;
export function serialize<const Metadata extends SaveMetadata>(
    save: NoInfer<InferSaveInput<Metadata>>,
    metadata: Metadata,
): Uint8Array;
export function serialize(save: ParsedStruct, metadata: SaveMetadata = saveMetadata): Uint8Array {
    const signature = new TextEncoder().encode(metadata.blockStartSignature);
    validateMetadata(metadata, signature);

    const checksumType = metadata.byteSumChecksumAtEndType;
    const checksumWidth = checksumType === undefined ? 0 : PRIMITIVE_SIZES[checksumType];
    const payloadLimit = metadata.fileSize === undefined ? undefined : metadata.fileSize - checksumWidth;
    if (payloadLimit !== undefined && payloadLimit < 0) {
        throw new Error("File size is too small for the declared checksum.");
    }
    const writer = new BinaryWriter(payloadLimit);
    const record = requireStruct(save);
    checkKeys(record, new Set(metadata.blocks.map(block => block.id)));

    for (const block of metadata.blocks) {
        const offset = writer.offset;
        try {
            writer.writeBytes(signature);
            writeSchema(writer, block, requireStruct(ownValue(record, block.id)), block.id, {}, metadata.schemas);
        } catch (cause) {
            throw withErrorContext(`Block '${block.id}' at offset ${offset}`, cause);
        }
    }

    if (payloadLimit !== undefined) writer.writeZeros(payloadLimit - writer.offset);
    const payload = writer.bytes();
    if (checksumType === undefined) return payload;
    let checksum = 0;
    for (const byte of payload) checksum += byte;
    const trailer = new BinaryWriter(checksumWidth);
    trailer.writeNumber(checksumType, checksum);
    const file = new Uint8Array(payload.length + checksumWidth);
    file.set(payload);
    file.set(trailer.bytes(), payload.length);
    return file;
}

function ownValue(value: ParsedStruct, key: string): ParsedValue | undefined {
    return Object.hasOwn(value, key) ? value[key] : undefined;
}

function checkKeys(value: ParsedStruct, known: ReadonlySet<string>): void {
    for (const key of Reflect.ownKeys(value)) {
        if (typeof key !== "string" || !known.has(key)) {
            throw new Error(`Unknown property '${String(key)}'.`);
        }
    }
}

function requireStruct(value: unknown): ParsedStruct {
    if (value === null || typeof value !== "object" || Array.isArray(value)) {
        throw new Error("Expected a record.");
    }
    return value as ParsedStruct;
}

function decodeHex(value: unknown, length: number): Uint8Array {
    if (typeof value !== "string" || value.length !== length * 2 || !/^[0-9a-f]*$/i.test(value)) {
        throw new Error(`Expected ${length} bytes of hexadecimal data.`);
    }
    return Uint8Array.from({ length }, (_, index) => Number.parseInt(value.slice(index * 2, index * 2 + 2), 16));
}

function writeText(writer: BinaryWriter, field: Extract<FieldDef, { type: "text" }>, value: ParsedValue): ParsedValue {
    if (typeof value !== "string") {
        const record = requireStruct(value);
        checkKeys(record, new Set(["invalidBytes"]));
        const bytes = decodeHex(ownValue(record, "invalidBytes"), field.length);
        const decoded = parseText(bytes, field.encoding);
        if (typeof decoded === "string") throw new Error("invalidBytes encodes valid text.");
        writer.writeBytes(bytes);
        return decoded;
    }
    const bytes = new TextEncoder().encode(value);
    const terminated = new Uint8Array(bytes.length + 1);
    terminated.set(bytes);
    if (terminated.length > field.length || parseText(terminated, field.encoding) !== value) {
        throw new Error(`Expected NUL-free ${field.encoding} text fitting ${field.length} bytes including its terminator.`);
    }
    writer.writeBytes(bytes);
    writer.writeZeros(field.length - bytes.length);
    return value;
}

function writeSimple(writer: BinaryWriter, type: PrimitiveType | VectorType, value?: ParsedValue): ParsedValue {
    switch (type) {
        case "bool8":
        case "bool32":
            if (value === undefined) value = false;
            if (typeof value !== "boolean") throw new Error(`Expected a boolean for ${type}.`);
            writer.writeNumber(type === "bool8" ? "uint8" : "uint32", Number(value));
            return value;
        case "vec2":
        case "vec3":
        case "packedVec2":
        case "packedVec3": {
            const hasZ = type.endsWith("3");
            const record = value === undefined ? undefined : requireStruct(value);
            if (record) checkKeys(record, new Set(hasZ ? ["x", "y", "z"] : ["x", "y"]));
            const component = type.startsWith("packed") ? "int16" : "float32";
            const x = writer.writeNumber(component, record ? ownValue(record, "x") : 0);
            const y = writer.writeNumber(component, record ? ownValue(record, "y") : 0);
            return hasZ ? { x, y, z: writer.writeNumber(component, record ? ownValue(record, "z") : 0) } : { x, y };
        }
        default:
            return writer.writeNumber(type, value === undefined ? 0 : value);
    }
}

function writeSchema(
    writer: BinaryWriter, schema: SchemaDef, record: ParsedStruct | undefined,
    path: string, parent: ParsedStruct, schemas: SaveMetadata["schemas"],
): ParsedStruct {
    if (record) {
        const keys = schema.fields.filter(field => field.type !== "align" && field.type !== "sizeGuard")
            .map(field => field.key);
        checkKeys(record, new Set(keys));
    }
    if (schema.sizePrefix) writer.writeNumber(schema.sizePrefix.type, schema.sizeGuard);
    const start = writer.offset;
    const context: ParsedStruct = { ...parent };
    const result: ParsedStruct = {};

    for (const field of schema.fields) {
        const fieldPath = `${path}.${field.key}`;
        const offset = writer.offset;
        try {
            const present = record !== undefined && Object.hasOwn(record, field.key);
            if (!checkCondition(field, context)) {
                if (present && field.type !== "align" && field.type !== "sizeGuard") {
                    throw new Error("Property is present but its condition is not met.");
                }
                continue;
            }
            if (field.type === "align") {
                writer.writeZeros((field.boundary - offset % field.boundary) % field.boundary);
                continue;
            }
            if (field.type === "sizeGuard") {
                checkSize(offset - start, field.expected);
                continue;
            }
            const value = present ? record[field.key] : undefined;
            if (present && value === undefined) throw new Error("Expected a field value, got undefined.");
            if (record && !present && !field.disposable) throw new Error("Missing required field value.");
            let encoded: ParsedValue;
            switch (field.type) {
                case "text":
                    if (value === undefined) {
                        writer.writeZeros(field.length);
                        encoded = field.length === 0 ? { invalidBytes: "" } : "";
                    } else {
                        encoded = writeText(writer, field, value);
                    }
                    break;
                case "opaque":
                    if (value === undefined) {
                        writer.writeZeros(field.length);
                        encoded = "00".repeat(field.length);
                    } else {
                        writer.writeBytes(decodeHex(value, field.length));
                        encoded = (value as string).toLowerCase();
                    }
                    break;
                case "struct":
                    encoded = writeSchema(writer, schemas[field.schema],
                        value === undefined ? undefined : requireStruct(value), fieldPath, context, schemas);
                    break;
                case "array":
                    encoded = writeArray(writer, field, value, fieldPath, context, schemas);
                    break;
                case "bitfields":
                    encoded = writeBitfields(writer, field, value);
                    break;
                default:
                    encoded = writeSimple(writer, field.type, value);
            }
            context[field.key] = encoded;
            result[field.key] = encoded;
        } catch (cause) {
            throw withErrorContext(`Field '${fieldPath}' at offset ${offset}`, cause);
        }
    }
    if (schema.sizeGuard !== undefined) checkSize(writer.offset - start, schema.sizeGuard);
    return result;
}

function checkSize(actual: number, expected: number): void {
    if (actual !== expected) throw new Error(`Size guard expected ${expected} bytes, wrote ${actual}.`);
}

function writeBitfields(
    writer: BinaryWriter, encoding: BitfieldsEncoding, value: ParsedValue | undefined,
): ParsedValue {
    const type = { 1: "uint8", 2: "uint16", 4: "uint32" } as const;
    if ((value === null && encoding.sentinel !== undefined) || (value === undefined && encoding.sentinel === 0)) {
        writer.writeNumber(type[encoding.size], encoding.sentinel);
        return null;
    }
    const record = value === undefined ? undefined : requireStruct(value);
    if (record) checkKeys(record, new Set(encoding.bits.map(bit => bit.key)));
    const result: ParsedStruct = {};
    let word = 0;
    for (const bit of encoding.bits) {
        const present = record !== undefined && Object.hasOwn(record, bit.key);
        if (record && !present && !bit.disposable) throw new Error(`Missing required bit '${bit.key}'.`);
        const member = present ? record[bit.key] : bit.bit !== undefined ? false : 0;
        if (bit.bit !== undefined) {
            if (typeof member !== "boolean") throw new Error(`Expected a boolean for bit '${bit.key}'.`);
            word += Number(member) * 2 ** bit.bit;
        } else {
            const limit = 2 ** (bit.endBit - bit.startBit + 1);
            if (!isNonnegativeInteger(member) || member >= limit) {
                throw new Error(`Expected an integer from 0 to ${limit - 1} for bit range '${bit.key}'.`);
            }
            word += member * 2 ** bit.startBit;
        }
        result[bit.key] = member;
    }
    if (word === encoding.sentinel) throw new Error("Bitfield value collides with its sentinel.");
    writer.writeNumber(type[encoding.size], word);
    return result;
}

function checkArrayKeys(value: ParsedValue[]): void {
    for (const key of Reflect.ownKeys(value)) {
        if (key === "length") continue;
        if (typeof key === "string") {
            const index = Number(key);
            if (isNonnegativeInteger(index) && index < value.length && String(index) === key) continue;
        }
        throw new Error(`Unknown array property '${String(key)}'.`);
    }
}

function writeArray(
    writer: BinaryWriter, field: ArrayField, value: ParsedValue | undefined, path: string, context: ParsedStruct,
    schemas: SaveMetadata["schemas"],
): ParsedValue[] {
    if (value !== undefined) {
        if (!Array.isArray(value)) throw new Error("Expected an array.");
        checkArrayKeys(value);
    }
    const { size, content, dims } = field;
    if (dims && value && (value.length !== dims[0] ||
        Array.from(value).some((row, index) => !Object.hasOwn(value, index) ||
            !Array.isArray(row) || row.length !== dims[1]))) {
        throw new Error(`Expected a matrix of ${dims[0]} rows and ${dims[1]} columns.`);
    }
    if (dims && value) {
        for (const row of value as ParsedValue[][]) checkArrayKeys(row);
    }
    let count = dims ? dims[0] * dims[1] : value?.length;
    let byteBudget: number | undefined;
    let terminator: Uint8Array | undefined;
    switch (size.sizeMode) {
        case "prefix":
            // A positive adjustment can imply items even with a zero prefix.
            count ??= Math.max(0, size.adjustment ?? 0);
            writer.writeNumber("uint32", count - (size.adjustment ?? 0));
            break;
        case "fixed":
        case "dynamicRef": {
            const expected = size.sizeMode === "fixed" ? size.count : requireContextValue(context, size.countRef);
            if (!isNonnegativeInteger(expected)) throw new Error("Expected a nonnegative integer item count.");
            if (count !== undefined && expected !== count) {
                throw new Error(`Expected ${expected} items, got ${count}.`);
            }
            count = expected;
            break;
        }
        case "byteSize": {
            const budget = requireContextValue(context, size.byteSize);
            if (!isNonnegativeInteger(budget)) throw new Error("Expected a nonnegative integer byte budget.");
            byteBudget = budget;
            break;
        }
        case "terminator": {
            const terminalWriter = new BinaryWriter(PRIMITIVE_SIZES[size.type]);
            terminalWriter.writeNumber(size.type, size.value);
            terminator = terminalWriter.bytes();
            count ??= 0;
            break;
        }
    }

    const start = writer.offset;
    const itemOffsets: number[] = [];
    const result: ParsedValue[] = dims ? Array.from({ length: dims[0] }, () => []) : [];
    for (let index = 0; count === undefined ? byteBudget !== undefined && writer.offset - start < byteBudget : index < count; index++) {
        const offset = writer.offset;
        const row = dims ? index % dims[0] : 0;
        const column = dims ? Math.floor(index / dims[0]) : 0;
        const items = dims ? value?.[row] as ParsedValue[] | undefined : value;
        const itemIndex = dims ? column : index;
        const item = items && Object.hasOwn(items, itemIndex) ? items[itemIndex] : undefined;
        const itemPath = dims ? `${path}[${row}][${column}]` : `${path}[${index}]`;
        try {
            if (value && item === undefined) throw new Error("Missing array item.");
            let encoded: ParsedValue;
            switch (content.contentMode) {
                case "primitive":
                    encoded = writeSimple(writer, content.elementType, item);
                    break;
                case "bitfields":
                    encoded = writeBitfields(writer, content, item);
                    break;
                case "schema":
                    encoded = writeSchema(writer, schemas[content.schema],
                        item === undefined ? undefined : requireStruct(item), itemPath, context, schemas);
                    break;
            }
            if (writer.offset === offset) throw new Error("Array item emitted no bytes.");
            if (byteBudget !== undefined && writer.offset - start > byteBudget) {
                checkSize(writer.offset - start, byteBudget);
            }
            if (dims) (result[row] as ParsedValue[]).push(encoded);
            else result.push(encoded);
            if (terminator) itemOffsets.push(offset);
        } catch (cause) {
            throw withErrorContext(`Item ${index} at offset ${offset}`, cause);
        }
    }
    if (byteBudget !== undefined) checkSize(writer.offset - start, byteBudget);
    if (terminator) {
        writer.writeBytes(terminator);
        for (const [index, offset] of itemOffsets.entries()) {
            if (writer.matches(offset, terminator)) {
                throw new Error(`Item ${index} at offset ${offset} collides with the array terminator.`);
            }
        }
    }
    return result;
}
