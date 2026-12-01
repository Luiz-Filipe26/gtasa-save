import {
    ConditionMode,
    INTEGER_SIZES,
    PRIMITIVE_SIZES,
    type ArrayField,
    type BitfieldsEncoding,
    type FieldDef,
    type IntegerType,
    type SaveMetadata,
    type SchemaDef,
} from "./types/metadata";
import type { ParsedStruct, ParsedText, ParsedValue } from "./types/saveGame";

const CONDITION_MODES = Object.values(ConditionMode);
const UTF8_DECODER = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });

function isIntegerType(value: unknown): value is IntegerType {
    return typeof value === "string" && Object.hasOwn(INTEGER_SIZES, value);
}

export function isNonnegativeInteger(value: unknown): value is number {
    return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

export function validateMetadata(metadata: SaveMetadata, signature: Uint8Array): void {
    if (signature.length === 0) throw new Error("Block signature must not be empty.");
    if (metadata.fileSize !== undefined && !isNonnegativeInteger(metadata.fileSize)) {
        throw new Error(`Invalid file size declaration: ${metadata.fileSize}.`);
    }
    const checksum = metadata.byteSumChecksumAtEndType;
    if (checksum !== undefined && !isIntegerType(checksum)) {
        throw new Error(`Invalid checksum type '${checksum}'.`);
    }

    const blockIds = new Set<string>();
    for (const block of metadata.blocks) {
        validateOutputKey(block.id, blockIds, "block ID", "catalog");
        validateSchema(block, metadata.schemas, `block '${block.id}'`);
    }
    for (const [name, schema] of Object.entries(metadata.schemas)) {
        validateSchema(schema, metadata.schemas, `schema '${name}'`);
    }
}

function validateOutputKey(key: string, keys: Set<string>, kind: string, location: string): void {
    if (typeof key !== "string" || key === "__proto__") {
        throw new Error(`Invalid ${kind} '${key}' in ${location}.`);
    }
    if (keys.has(key)) throw new Error(`Duplicate ${kind} '${key}' in ${location}.`);
    keys.add(key);
}

function validateSchema(schema: SchemaDef, schemas: SaveMetadata["schemas"], location: string): void {
    if (schema.sizeGuard !== undefined && !isNonnegativeInteger(schema.sizeGuard)) {
        throw new Error(`Invalid size guard ${schema.sizeGuard} in ${location}.`);
    }
    if (schema.sizePrefix !== undefined && (
        schema.sizePrefix.type !== "uint32" || typeof schema.sizePrefix.validate !== "boolean" ||
        schema.sizeGuard === undefined
    )) {
        throw new Error(`Size prefix in ${location} requires a uint32, a validation policy and a body size guard.`);
    }

    const keys = new Set<string>();
    for (const field of schema.fields) {
        const path = `${location}, field '${field.key}'`;
        if (field.type !== "align" && field.type !== "sizeGuard") {
            validateOutputKey(field.key, keys, "field key", location);
        }
        if ((field.type === "text" || field.type === "opaque") && !isNonnegativeInteger(field.length)) {
            throw new Error(`Invalid length ${field.length} in ${path}.`);
        }
        if (field.condition) {
            const { mode } = field.condition;
            if (!CONDITION_MODES.includes(mode)) {
                throw new Error(`Unknown condition mode '${mode}' in ${path}.`);
            }
        }
        switch (field.type) {
            case "text":
                if (field.encoding !== "ascii" && field.encoding !== "utf8") {
                    throw new Error(`Invalid text encoding '${field.encoding}' in ${path}.`);
                }
                break;
            case "opaque":
                break;
            case "align":
                if (!isNonnegativeInteger(field.boundary) || field.boundary === 0) {
                    throw new Error(`Invalid alignment boundary ${field.boundary} in ${path}.`);
                }
                break;
            case "sizeGuard":
                if (!isNonnegativeInteger(field.expected)) {
                    throw new Error(`Invalid size guard ${field.expected} in ${path}.`);
                }
                break;
            case "struct":
                validateSchemaReference(schemas, field.schema, path);
                break;
            case "bitfields":
                validateBitfieldEncoding(field, path);
                break;
            case "array":
                validateArray(field, schemas, path);
                break;
            default:
                if (!Object.hasOwn(PRIMITIVE_SIZES, field.type)) {
                    throw new Error(`Unsupported type: ${field.type} in ${path}.`);
                }
        }
    }
}

function validateSchemaReference(schemas: SaveMetadata["schemas"], name: string, path: string): void {
    if (!Object.hasOwn(schemas, name)) throw new Error(`Schema '${name}' is not registered for ${path}.`);
}

function validateArray(field: ArrayField, schemas: SaveMetadata["schemas"], path: string): void {
    const { content, size, layout, dims } = field;
    const { contentMode } = content;
    switch (contentMode) {
        case "schema":
            validateSchemaReference(schemas, content.schema, path);
            break;
        case "bitfields":
            validateBitfieldEncoding(content, path);
            break;
        case "primitive":
            if (typeof content.elementType !== "string" || !Object.hasOwn(PRIMITIVE_SIZES, content.elementType)) {
                throw new Error(`Invalid array element type '${content.elementType}' in ${path}.`);
            }
            break;
        default:
            throw new Error(`Unknown array content mode '${contentMode}' in ${path}.`);
    }

    if (layout !== undefined || dims !== undefined) {
        if (layout !== "column-major" || !Array.isArray(dims) || dims.length !== 2 ||
            !dims.every(dimension => isNonnegativeInteger(dimension) && dimension > 0) ||
            !Number.isSafeInteger(dims[0] * dims[1])) {
            throw new Error(`Invalid matrix layout or dimensions in ${path}.`);
        }
        if (size.sizeMode === "fixed" && size.count !== dims[0] * dims[1]) {
            throw new Error(`Matrix in ${path} expects ${dims[0] * dims[1]} items, declared ${size.count}.`);
        }
    }

    const { sizeMode } = size;
    switch (sizeMode) {
        case "fixed":
            if (!isNonnegativeInteger(size.count)) {
                throw new Error(`Invalid count ${size.count} in ${path}.`);
            }
            break;
        case "prefix":
            if (size.adjustment !== undefined && !Number.isSafeInteger(size.adjustment)) {
                throw new Error(`Invalid count adjustment ${size.adjustment} in ${path}.`);
            }
            break;
        case "terminator": {
            if (!isIntegerType(size.type)) {
                throw new Error(`Invalid terminator type '${size.type}' in ${path}.`);
            }
            const signed = size.type.startsWith("int");
            const limit = 2 ** (PRIMITIVE_SIZES[size.type] * 8 - (signed ? 1 : 0));
            if (!Number.isInteger(size.value) || size.value < (signed ? -limit : 0) || size.value >= limit) {
                throw new Error(`Invalid ${size.type} terminator ${size.value} in ${path}.`);
            }
            break;
        }
        case "byteSize":
        case "dynamicRef":
            break;
        default:
            throw new Error(`Unknown array size mode '${sizeMode}' in ${path}.`);
    }
}

function validateBitfieldEncoding(encoding: BitfieldsEncoding, path: string): void {
    if (encoding.size !== 1 && encoding.size !== 2 && encoding.size !== 4) {
        throw new Error(`Invalid bitfield word size in ${path}.`);
    }
    const width = encoding.size * 8;
    const limit = 2 ** width;
    const names = new Set<string>();
    let occupied = 0;
    for (const { key, bit: position, startBit, endBit } of encoding.bits) {
        validateOutputKey(key, names, "bitfield key", path);
        if (position !== undefined && (startBit !== undefined || endBit !== undefined)) {
            throw new Error(`Bitfield '${key}' in ${path} declares both a bit and a range.`);
        }
        const start = position ?? startBit;
        const end = position ?? endBit;
        if (!isNonnegativeInteger(start) || !isNonnegativeInteger(end) || end < start || end >= width) {
            throw new Error(`Invalid bit range for '${key}' in ${path}.`);
        }
        const mask = (2 ** (end - start + 1) - 1) * 2 ** start;
        if ((occupied & mask) !== 0) throw new Error(`Overlapping bits for '${key}' in ${path}.`);
        occupied += mask;
    }
    if (occupied !== limit - 1) throw new Error(`Bitfields in ${path} must cover all ${width} bits.`);
    const { sentinel } = encoding;
    if (sentinel !== undefined && (!Number.isInteger(sentinel) || sentinel < 0 || sentinel >= limit)) {
        throw new Error(`Invalid bitfield sentinel in ${path}.`);
    }
}

export function requireContextValue(context: ParsedStruct, key: string): ParsedValue {
    const value = Object.hasOwn(context, key) ? context[key] : undefined;
    if (value === undefined) throw new Error(`Reference '${key}' is not available in the current context.`);
    return value;
}

export function checkCondition(field: FieldDef, context: ParsedStruct): boolean {
    if (!field.condition) return true;

    const condition = field.condition;
    const { mode } = condition;
    const value = requireContextValue(context, condition.field);

    switch (mode) {
        case ConditionMode.IN:
        case ConditionMode.NOT_IN:
            if (typeof value !== "number" && typeof value !== "string") {
                throw new Error(
                    `Field '${condition.field}' has an incompatible type for the '${mode}' condition.`,
                );
            }

            return mode === ConditionMode.IN ? condition.in.includes(value) : !condition.notIn.includes(value);

        case ConditionMode.EQUALS:
            if (typeof value !== typeof condition.value) {
                throw new Error(
                    `Field '${condition.field}' has an incompatible type for the 'equals' condition: ` +
                    `expected ${typeof condition.value}, got ${typeof value}.`,
                );
            }
            return value === condition.value;
        default:
            throw new Error(`Unknown condition mode '${mode}'.`);
    }
}

export function withErrorContext(context: string, cause: unknown): Error {
    return new Error(`${context}: ${cause instanceof Error ? cause.message : String(cause)}`, { cause });
}

export function encodeHex(bytes: Uint8Array): string {
    return Array.from(bytes, byte => byte.toString(16).padStart(2, "0")).join("");
}

export function parseText(bytes: Uint8Array, encoding: "ascii" | "utf8"): ParsedText {
    const end = bytes.indexOf(0);
    if (end >= 0) {
        const text = bytes.subarray(0, end);
        if (encoding === "ascii") {
            if (text.every(byte => byte < 0x80)) return UTF8_DECODER.decode(text);
        } else {
            try {
                return UTF8_DECODER.decode(text);
            } catch {
                // Retain the entire field when its encoded prefix cannot be decoded.
            }
        }
    }
    return { invalidBytes: encodeHex(bytes) };
}
