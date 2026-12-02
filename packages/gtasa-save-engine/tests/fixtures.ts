import type { FieldDef, SaveMetadata, SchemaDef } from "../src/binary/types/metadata";

export function bytes(...parts: (number | Uint8Array)[]): Uint8Array {
    return Uint8Array.from(parts.flatMap(part => typeof part === "number" ? [part] : [...part]));
}

export function uint32(value: number): Uint8Array {
    const data = new Uint8Array(4);
    new DataView(data.buffer).setUint32(0, value, true);
    return data;
}

export function float32(value: number): Uint8Array {
    const data = new Uint8Array(4);
    new DataView(data.buffer).setFloat32(0, value, true);
    return data;
}

export function catalog<const Fields extends readonly FieldDef[], const Schemas extends SaveMetadata["schemas"]>(
    fields: Fields,
    schemas: Schemas,
) {
    return {
        blockStartSignature: "B",
        blocks: [{ id: "sample", fields }],
        schemas,
    } as const satisfies SaveMetadata;
}

export function record<const Fields extends readonly FieldDef[]>(fields: Fields) {
    return { fields } satisfies SchemaDef;
}
