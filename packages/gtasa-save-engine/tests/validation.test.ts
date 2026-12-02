import { describe, expect, test } from "vitest";
import { parse } from "../src/binary/parser";
import type { ArrayField, SaveMetadata } from "../src/binary/types/metadata";
import { bytes, catalog, record, uint32 } from "./fixtures";

const scalar = { key: "value", type: "uint8" } as const;
const array = {
    key: "items", type: "array",
    content: { contentMode: "primitive", elementType: "uint8" },
    size: { sizeMode: "fixed", count: 1 },
} as const satisfies ArrayField;

// Invalid declarations can arrive from JavaScript or dynamically loaded data.
function parseExternal(metadata: unknown, input: Uint8Array = bytes(0x42, 1)) {
    return parse(input, { metadata: metadata as SaveMetadata });
}

function externalField(field: object) {
    return { ...catalog([], {}), blocks: [{ id: "sample", fields: [field] }] };
}

describe("metadata validation", () => {
    test("rejects empty signatures, duplicate block IDs and reserved output keys", () => {
        const metadata = catalog([scalar], {});
        expect(() => parseExternal({ ...metadata, blockStartSignature: "" })).toThrow(/signature must not be empty/);
        expect(() => parseExternal({ ...metadata, blocks: [...metadata.blocks, ...metadata.blocks] })).toThrow(/Duplicate block ID 'sample'/);
        expect(() => parseExternal({ ...metadata, blocks: [{ id: "__proto__", fields: [] }] })).toThrow(/Invalid block ID '__proto__'/);
        expect(() => parseExternal(externalField({ ...scalar, key: "__proto__" }))).toThrow(/Invalid field key '__proto__'/);
        expect(() => parse(bytes(0x42, 1, 2), {
            metadata: catalog([scalar, { ...scalar, condition: { mode: "equals", field: "value", value: 1 } }], {}),
        })).toThrow(/Duplicate field key 'value'/);
    });

    test("rejects inherited or absent registered schemas in fields and arrays", () => {
        expect(() => parse(bytes(0x42), {
            metadata: catalog([{ key: "nested", type: "struct", schema: "constructor" }], {}),
        })).toThrow(/Schema 'constructor' is not registered.*'nested'/);
        expect(() => parse(bytes(0x42), {
            metadata: catalog([{ ...array, content: { contentMode: "schema", schema: "absent" } }], {}),
        })).toThrow(/Schema 'absent' is not registered.*'items'/);
    });

    test("validates unused registered schemas before reading the file", () => {
        const metadata = catalog([], { unused: record([scalar, scalar]) });
        expect(() => parse(bytes(), { metadata })).toThrow(/Duplicate field key 'value' in schema 'unused'/);
    });

    test("allows own fields and schema names that overlap names on Object.prototype", () => {
        const metadata = catalog([
            { key: "constructor", type: "uint8" },
            { key: "toString", type: "struct", schema: "constructor" },
        ], { constructor: record([
            { key: "found", type: "uint8", condition: { mode: "equals", field: "constructor", value: 1 } },
        ]) });
        const output = parse(bytes(0x42, 1, 2), { metadata }).sample;
        expect(Object.hasOwn(output, "constructor")).toBe(true);
        expect(output).toStrictEqual({ constructor: 1, toString: { found: 2 } });
    });

    test.each([
        [{ key: "item", type: "opaque", length: -1 }, /Invalid length/],
        [{ key: "item", type: "text", length: 1.5, encoding: "ascii" }, /Invalid length/],
        [{ key: "item", type: "text", length: 2, encoding: "latin1" }, /Invalid text encoding/],
        [{ key: "item", type: "align", boundary: 0 }, /Invalid alignment boundary/],
        [{ key: "item", type: "sizeGuard", expected: -1 }, /Invalid size guard/],
        [{ ...array, size: { sizeMode: "fixed", count: -1 } }, /Invalid count/],
        [{ ...array, size: { sizeMode: "fixed", count: Number.MAX_SAFE_INTEGER + 1 } }, /Invalid count/],
        [{ ...array, size: { sizeMode: "prefix", adjustment: 0.25 } }, /Invalid count adjustment/],
        [{ ...array, size: { sizeMode: "terminator", type: "int8", value: -129 } }, /Invalid int8 terminator/],
        [{ ...array, size: { sizeMode: "terminator", type: "int8", value: 128 } }, /Invalid int8 terminator/],
        [{ ...array, size: { sizeMode: "terminator", type: "uint8", value: 256 } }, /Invalid uint8 terminator/],
        [{ ...array, size: { sizeMode: "terminator", type: "uint8", value: -1 } }, /Invalid uint8 terminator/],
        [{ ...array, size: { sizeMode: "terminator", type: "float32", value: 0 } }, /Invalid terminator type/],
        [{ ...array, layout: "column-major" }, /Invalid matrix layout or dimensions/],
        [{ ...array, dims: [1, 1] }, /Invalid matrix layout or dimensions/],
        [{ ...array, layout: "column-major", dims: [1, 0] }, /Invalid matrix layout or dimensions/],
        [{ ...array, layout: "column-major", dims: [1, 1, 1] }, /Invalid matrix layout or dimensions/],
        [{ ...array, layout: "column-major", dims: [1, 2] }, /expects 2 items, declared 1/],
        [{ ...array, layout: "column-major", dims: [2, Number.MAX_SAFE_INTEGER] }, /Invalid matrix layout or dimensions/],
    ] as const)("validates intrinsic field declaration %# before reading bytes", (field, error) => {
        expect(() => parseExternal(externalField(field), bytes())).toThrow(error);
    });

    test.each([
        { sizePrefix: { type: "uint32", validate: true } },
        { sizePrefix: { type: "uint16", validate: true }, sizeGuard: 0 },
        { sizePrefix: { type: "uint32", validate: 1 }, sizeGuard: 0 },
    ])("requires a uint32 size prefix, boolean policy and body guard %#", declaration => {
        expect(() => parseExternal({
            ...catalog([], {}), blocks: [{ id: "sample", fields: [], ...declaration }],
        })).toThrow(/requires a uint32, a validation policy and a body size guard/);
    });

    test.each([
        { size: 3, bits: [], error: /Invalid bitfield word size/ },
        { bits: [{ key: "flag", bit: 0, startBit: 1, endBit: 7 }], error: /declares both a bit and a range/ },
        { bits: [{ key: "flag", bit: 1.5 }], error: /Invalid bit range/ },
        { bits: [{ key: "flag", bit: 8 }], error: /Invalid bit range/ },
        { bits: [{ key: "flag", startBit: 7, endBit: 2 }], error: /Invalid bit range/ },
        { bits: [{ key: "flag", startBit: 0 }], error: /Invalid bit range/ },
        { bits: [{ key: "flag", bit: 7 }, { key: "code", startBit: 0, endBit: 7 }], error: /Overlapping bits/ },
        { bits: [{ key: "flag", startBit: 0, endBit: 6 }], error: /must cover all 8 bits/ },
        { bits: [{ key: "flag", bit: 0 }, { key: "flag", startBit: 1, endBit: 7 }], error: /Duplicate bitfield key/ },
        { bits: [{ key: "__proto__", startBit: 0, endBit: 7 }], error: /Invalid bitfield key/ },
        { bits: [{ key: "code", startBit: 0, endBit: 7 }], sentinel: 256, error: /Invalid bitfield sentinel/ },
    ])("validates bitfield declaration %# for stand-alone fields and array items", ({ error, ...def }) => {
        const encoding = { size: 1, ...def };
        expect(() => parseExternal(externalField({ key: "word", type: "bitfields", ...encoding }))).toThrow(error);
        expect(() => parseExternal(externalField({ ...array, content: { contentMode: "bitfields", ...encoding } }))).toThrow(error);
    });
});

describe("context-dependent validation", () => {
    test.each(["constructor", "later", "missing"])("rejects a reference to unavailable field %s", field => {
        const metadata = catalog([
            { key: "chosen", type: "uint8", condition: { mode: "equals", field, value: 1 } },
            { ...scalar, key: "later" },
        ], {});
        expect(() => parse(bytes(0x42, 1), { metadata })).toThrow(/is not available in the current context/);
    });

    test("rejects a reference to a conditional field that did not run", () => {
        const metadata = catalog([
            scalar,
            { key: "length", type: "uint8", condition: { mode: "equals", field: "value", value: 1 } },
            { ...array, size: { sizeMode: "dynamicRef", countRef: "length" } },
        ], {});
        expect(() => parse(bytes(0x42, 0), { metadata })).toThrow(/Reference 'length' is not available/);
    });

    test("rejects unlike equality operands and objects or booleans in membership tests", () => {
        const bool = { key: "active", type: "bool8" } as const;
        const metadata = catalog([scalar, { key: "out", type: "uint8",
            condition: { mode: "equals", field: "value", value: "1" } }], {});
        expect(() => parse(bytes(0x42, 1), { metadata })).toThrow(/expected string, got number/);
        const member = catalog([bool, { key: "out", type: "uint8",
            condition: { mode: "in", field: "active", in: [1] } }], {});
        expect(() => parse(bytes(0x42, 1), { metadata: member })).toThrow(/incompatible type for the 'in' condition/);
        const text = catalog([{ key: "label", type: "text", length: 1, encoding: "ascii" },
            { key: "out", type: "uint8", condition: { mode: "notIn", field: "label", notIn: ["A"] } }], {});
        expect(() => parse(bytes(0x42, 0x41), { metadata: text })).toThrow(/incompatible type for the 'notIn' condition/);
    });
});

describe("file integrity", () => {
    test("checks exact file size and checksum, including bytes after the last block", () => {
        const metadata = { ...catalog([scalar], {}), fileSize: 8, byteSumChecksumAtEndType: "uint32" } as const;
        const input = bytes(0x42, 16, 0xff, 7, uint32(344)); // 66 + 16 + 255 + 7
        expect(parse(input, { metadata })).toStrictEqual({ sample: { value: 16 } });
        expect(() => parse(input.subarray(0, 7), { metadata })).toThrow(/expected 8 bytes, got 7/);
        expect(() => parse(bytes(input, 0), { metadata })).toThrow(/expected 8 bytes, got 9/);
        expect(() => parse(bytes(0x42, 16, 0xfe, 7, uint32(344)), { metadata }))
            .toThrow(/checksum mismatch at offset 0x4.*stored 0x158, calculated 0x157/);
    });

    test("checksum bytes are unavailable to field and signature reads", () => {
        const metadata = {
            ...catalog([{ ...scalar, type: "uint16" }], {}),
            byteSumChecksumAtEndType: "uint32",
        } as const;
        expect(() => parse(bytes(0x42, 1, uint32(67)), { metadata })).toThrow(/Field 'value' at offset 1.*1 bytes remaining/);
        const two = { ...metadata, blocks: [{ id: "first", fields: [] }, { id: "next", fields: [] }] };
        expect(() => parse(bytes(0x42, uint32(66)), { metadata: two })).toThrow(/Block 'next' at offset 1.*Truncated signature/);
    });

    test("supports size-only and checksum-only validation, with exact sums for a narrow checksum", () => {
        const metadata = catalog([scalar], {});
        expect(parse(bytes(0x42, 15), { metadata: { ...metadata, fileSize: 2 } })).toStrictEqual({ sample: { value: 15 } });
        expect(parse(bytes(0x42, 189, 255), { metadata: { ...metadata, byteSumChecksumAtEndType: "uint8" } }))
            .toStrictEqual({ sample: { value: 189 } });
        expect(() => parse(bytes(0x42, 190, 0), { metadata: { ...metadata, byteSumChecksumAtEndType: "uint8" } }))
            .toThrow(/calculated 0x100/);
        expect(() => parse(bytes(0x42, 1, 0), { metadata: { ...metadata, byteSumChecksumAtEndType: "uint32" } }))
            .toThrow(/too short for a trailing uint32 checksum/);
    });

    test("rejects invalid file constraints before reading signatures", () => {
        expect(() => parseExternal({ ...catalog([], {}), fileSize: -1 })).toThrow(/Invalid file size declaration/);
        expect(() => parseExternal({ ...catalog([], {}), byteSumChecksumAtEndType: "constructor" })).toThrow(/Invalid checksum type/);
    });
});

describe("invalid DSL discriminants", () => {
    test("rejects an unknown array size mode instead of reading a count prefix", () => {
        const metadata = externalField({ ...array, size: { sizeMode: "unknown" } });
        expect(() => parseExternal(metadata, bytes(0x42, uint32(1), 23)))
            .toThrow(/^Unknown array size mode 'unknown' in block 'sample', field 'items'/);
    });

    test("rejects an unknown array content mode instead of reading primitive elements", () => {
        const metadata = externalField({ ...array, content: { contentMode: "unknown", elementType: "uint8" } });
        expect(() => parseExternal(metadata, bytes(0x42, 23)))
            .toThrow(/^Unknown array content mode 'unknown' in block 'sample', field 'items'/);
    });

    test("rejects unsupported primitive element encodings even for empty arrays", () => {
        for (const elementType of ["opaque", "constructor", ["uint8"]]) {
            const metadata = externalField({
                ...array, size: { sizeMode: "fixed", count: 0 },
                content: { contentMode: "primitive", elementType },
            });
            expect(() => parseExternal(metadata, bytes(0x42)))
                .toThrow(`Invalid array element type '${elementType}' in block 'sample', field 'items'`);
        }
    });

    test("rejects an unknown condition operator instead of silently omitting the field", () => {
        const metadata = { ...catalog([], {}), blocks: [{ id: "sample", fields: [
            scalar,
            { key: "selected", type: "uint8", condition: { mode: "unknown", field: "value" } },
        ] }] };
        expect(() => parseExternal(metadata, bytes(0x42, 1, 23)))
            .toThrow(/^Unknown condition mode 'unknown' in block 'sample', field 'selected'/);
    });
});
