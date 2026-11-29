import { Scanner } from "./scanner";
import { saveMetadata, type GtaSave } from "./schemas/saveMetadata";
import type { InferSave } from "./types/inferSave";
import {
    FieldDef,
    SchemaDef,
    SaveMetadata,
    PrimitiveType,
    VectorType,
    ArrayField,
} from "./types/metadata";
import { ParsedFlags, ParsedStruct, ParsedValue, Vec2, Vec3 } from "./types/saveGame";

const SIMPLE_READERS: Record<PrimitiveType | VectorType, (s: Scanner) => ParsedValue> = {
    uint8: (s) => s.readUint8(),
    int8: (s) => s.readInt8(),
    uint16: (s) => s.readUint16(),
    int16: (s) => s.readInt16(),
    uint32: (s) => s.readUint32(),
    int32: (s) => s.readInt32(),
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
    const scanner = new Scanner(rawData);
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

        if (value !== null && field.type !== "align" && field.type !== "sizeGuard") {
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

function parseField(
    scanner: Scanner,
    field: FieldDef,
    baseOffset: number,
    schemas: SaveMetadata["schemas"],
    context: ParsedStruct,
): ParsedValue | null {
    if (field.type in SIMPLE_READERS) {
        return SIMPLE_READERS[field.type as PrimitiveType | VectorType](scanner);
    }

    switch (field.type) {
        case "align":
            scanner.align(field.boundary);
            return null;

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

            return null;

        case "flags":
            const rawValue = FLAG_READERS[field.size](scanner);

            const flagsObj: ParsedFlags = {};

            for (const [bitName, bitIndex] of Object.entries(field.bits)) {
                flagsObj[bitName] = (rawValue & (1 << bitIndex)) !== 0;
            }

            return flagsObj;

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

    while (shouldContinue()) {
        if (field.content.contentMode === "schema") {
            const schema = schemas[field.content.schema];

            if (!schema) throw new Error(`Array schema '${field.content.schema}' was not found.`);

            items.push(parseSchema(scanner, schema, scanner.getOffset(), schemas, context));
        } else {
            const value = parseField(
                scanner,
                { key: "", type: field.content.elementType },
                scanner.getOffset(),
                schemas,
                context,
            );

            if (value === null) continue;

            items.push(value);
        }
    }

    return items;
}

function createIterationCondition(
    scanner: Scanner,
    field: ArrayField,
    context: ParsedStruct,
): () => boolean {
    if (field.size.sizeMode === "byteSize") {
        const totalBytes = context[field.size.byteSize];

        if (typeof totalBytes !== "number") {
            throw new Error(
                `Referenced byteSize field '${field.size.byteSize}' was not found in the current context.`,
            );
        }

        const endOffset = scanner.getOffset() + totalBytes;

        return () => scanner.getOffset() < endOffset;
    }

    const count =
        field.size.sizeMode === "fixed"
            ? field.size.count
            : field.size.sizeMode === "dynamicRef"
                ? context[field.size.countRef]
                : scanner.readUint32();

    if (field.size.sizeMode === "dynamicRef" && typeof count !== "number") {
        throw new Error(
            `Dynamic reference '${field.size.countRef}' was not found in the current context for field '${field.key}'.`,
        );
    }

    let i = 0;
    return () => i++ < (count as number);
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
