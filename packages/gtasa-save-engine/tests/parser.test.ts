import { describe, expect, test } from "vitest";
import { parse } from "../src/binary/parser";
import type { SaveMetadata } from "../src/binary/types/metadata";
import { bytes, catalog, float32, record, uint32 } from "./fixtures";

describe("binary encodings", () => {
    test("decodes every integer encoding, floats, and whole-width booleans", () => {
        const metadata = catalog([
            { key: "byte", type: "uint8" },
            { key: "signedByte", type: "int8" },
            { key: "short", type: "uint16" },
            { key: "signedShort", type: "int16" },
            { key: "word", type: "uint32" },
            { key: "signedWord", type: "int32" },
            { key: "value", type: "float32" },
            { key: "off8", type: "bool8" },
            { key: "on8", type: "bool8" },
            { key: "off32", type: "bool32" },
            { key: "on32", type: "bool32" },
        ], {});
        const input = bytes(
            0x42,
            0xff, 0x80, 0x34, 0x12, 0xff, 0xff,
            0, 0, 0, 0x80, 0xff, 0xff, 0xff, 0xff,
            0, 0, 0x80, 0x7f, // +Infinity
            0, 2, 0, 0, 0, 0, 0, 0, 0, 0x80,
        );
        expect(parse(input, { metadata })).toStrictEqual({
            sample: {
                byte: 255, signedByte: -128, short: 0x1234, signedShort: -1,
                word: 2147483648, signedWord: -1, value: Infinity,
                off8: false, on8: true, off32: false, on32: true,
            },
        });
    });

    test("decodes vectors in component order and leaves packed components unscaled", () => {
        const metadata = catalog([
            { key: "point2", type: "vec2" },
            { key: "point3", type: "vec3" },
            { key: "packed2", type: "packedVec2" },
            { key: "packed3", type: "packedVec3" },
        ], {});
        const raw = bytes(0x42, float32(1.5), float32(-2), float32(0), float32(8.25), float32(-0),
            0x34, 0x12, 0, 0x80, 0xfe, 0xff, 0xff, 0x7f, 0x10, 0);
        expect(parse(raw, { metadata })).toStrictEqual({
            sample: {
                point2: { x: 1.5, y: -2 }, point3: { x: 0, y: 8.25, z: -0 },
                packed2: { x: 0x1234, y: -32768 }, packed3: { x: -2, y: 32767, z: 16 },
            },
        });
    });

    test("retains opaque fields as lowercase, zero-padded hex, including an empty span", () => {
        const metadata = catalog([
            { key: "opaque", type: "opaque", length: 4 },
            { key: "empty", type: "opaque", length: 0 },
        ], {});
        expect(parse(bytes(0x42, 0, 0x0f, 0xa2, 0xff), { metadata })).toStrictEqual({
            sample: { opaque: "000fa2ff", empty: "" },
        });
    });

    test.each([
        { name: "ASCII prefix", encoding: "ascii", raw: [0x48, 0x69, 0, 0xff], expected: "Hi" },
        { name: "empty prefix", encoding: "ascii", raw: [0, 0x80], expected: "" },
        { name: "missing terminator", encoding: "ascii", raw: [0x41, 0x42], expected: { invalidBytes: "4142" } },
        { name: "non-ASCII prefix", encoding: "ascii", raw: [0x80, 0, 0xff], expected: { invalidBytes: "8000ff" } },
        { name: "UTF-8 multibyte prefix", encoding: "utf8", raw: [0xc3, 0xa9, 0, 0xff], expected: "é" },
        { name: "UTF-8 BOM as content", encoding: "utf8", raw: [0xef, 0xbb, 0xbf, 0x78, 0], expected: "\ufeffx" },
        { name: "invalid UTF-8 prefix", encoding: "utf8", raw: [0xc0, 0xaf, 0, 0xff], expected: { invalidBytes: "c0af00ff" } },
        { name: "incomplete UTF-8 prefix", encoding: "utf8", raw: [0xe2, 0x82, 0], expected: { invalidBytes: "e28200" } },
        { name: "zero-capacity field", encoding: "utf8", raw: [], expected: { invalidBytes: "" } },
    ] as const)("reads fixed-capacity text: $name", ({ encoding, raw, expected }) => {
        const metadata = catalog([
            { key: "text", type: "text", length: raw.length, encoding },
            { key: "trailing", type: "uint8" },
        ], {});
        expect(parse(bytes(0x42, ...raw, 0x7a), { metadata })).toStrictEqual({ sample: { text: expected, trailing: 122 } });
    });

    test("decodes 8-, 16-, and 32-bit words, with LSB numbering and unsigned ranges", () => {
        const metadata = catalog([
            { key: "small", type: "bitfields", size: 1, bits: [
                { key: "enabled", bit: 0 },
                { key: "numericBit", startBit: 1, endBit: 1 },
                { key: "code", startBit: 2, endBit: 7 },
            ] },
            { key: "medium", type: "bitfields", size: 2, bits: [
                { key: "rest", startBit: 0, endBit: 14 },
                { key: "top", bit: 15 },
            ] },
            { key: "wide", type: "bitfields", size: 4, bits: [
                { key: "low", startBit: 0, endBit: 30 },
                { key: "top", bit: 31 },
            ] },
            { key: "fullRange", type: "bitfields", size: 4, bits: [{ key: "code", startBit: 0, endBit: 31 }] },
        ], {});
        expect(parse(bytes(0x42, 0x92, 0x34, 0x92, 0x56, 0x34, 0x12, 0x80, 0xff, 0xff, 0xff, 0xff), { metadata }))
            .toStrictEqual({ sample: {
                small: { enabled: false, numericBit: 1, code: 36 },
                medium: { rest: 0x1234, top: true },
                wide: { low: 0x123456, top: true },
                fullRange: { code: 4294967295 },
            } });
    });

    test("checks a sentinel before projection for fields and array elements", () => {
        const encoding = {
            size: 1, sentinel: 0xff,
            bits: [{ key: "first", bit: 0 }, { key: "rest", startBit: 1, endBit: 7, disposable: true }],
        } as const;
        const metadata = catalog([
            { key: "one", type: "bitfields", ...encoding },
            { key: "many", type: "array", content: { contentMode: "bitfields", ...encoding }, size: { sizeMode: "fixed", count: 3 } },
        ], {});
        const raw = bytes(0x42, 0xff, 0xfe, 0xff, 0x01);
        expect(parse(raw, { metadata })).toStrictEqual({
            sample: { one: null, many: [{ first: false }, null, { first: true }] },
        });
        expect(parse(raw, { metadata, mode: "verbose" })).toStrictEqual({
            sample: { one: null, many: [{ first: false, rest: 127 }, null, { first: true, rest: 0 }] },
        });
    });
});

describe("schema composition", () => {
    test("consumes an empty block and uses byte offsets for a multibyte signature containing NUL", () => {
        const metadata = {
            blockStartSignature: "é\0",
            blocks: [{ id: "empty", fields: [] }, { id: "next", fields: [{ key: "value", type: "uint8" }] }],
            schemas: {},
        } as const satisfies SaveMetadata;
        expect(parse(bytes(0xc3, 0xa9, 0, 0xc3, 0xa9, 0, 9), { metadata })).toStrictEqual({
            empty: {}, next: { value: 9 },
        });
        expect(() => parse(bytes(0xc3, 0xa9, 0, 0xc3, 0xa9), { metadata })).toThrow(/Block 'next' at offset 3.*expected 3 bytes/);
    });

    test("does not scan ahead for a signature or mistake signature bytes inside a field for a boundary", () => {
        const metadata = {
            blockStartSignature: "B",
            blocks: [
                { id: "first", fields: [{ key: "payload", type: "opaque", length: 2 }] },
                { id: "second", fields: [] },
            ],
            schemas: {},
        } as const satisfies SaveMetadata;
        expect(parse(bytes(0x42, 0x42, 0x11, 0x42), { metadata })).toStrictEqual({ first: { payload: "4211" }, second: {} });
        expect(() => parse(bytes(0x42, 0x42, 0x11, 0x41, 0x42), { metadata }))
            .toThrow(/Block 'second' at offset 3.*Expected signature 'B'.*found hex 41/);
    });

    test("applies equals, in and notIn to prior string, numeric and boolean values", () => {
        const metadata = catalog([
            { key: "kind", type: "text", length: 2, encoding: "ascii" },
            { key: "code", type: "uint8" },
            { key: "active", type: "bool8" },
            { key: "skipString", type: "uint8", condition: { mode: "notIn", field: "kind", notIn: ["A"] } },
            { key: "matchedString", type: "uint8", condition: { mode: "in", field: "kind", in: ["A", 7] } },
            { key: "matchedNumber", type: "uint8", condition: { mode: "notIn", field: "code", notIn: [1, 2] } },
            { key: "matchedBool", type: "uint8", condition: { mode: "equals", field: "active", value: false } },
            { key: "skipBool", type: "uint8", condition: { mode: "equals", field: "active", value: true } },
        ], {});
        expect(parse(bytes(0x42, 0x41, 0, 7, 0, 11, 22, 33), { metadata })).toStrictEqual({
            sample: { kind: "A", code: 7, active: false, matchedString: 11, matchedNumber: 22, matchedBool: 33 },
        });
    });

    test("uses inherited references until a local value shadows them and projects only after all reads", () => {
        const metadata = catalog([
            { key: "count", type: "uint8", disposable: true },
            { key: "child", type: "struct", schema: "child" },
            { key: "tail", type: "array", content: { contentMode: "primitive", elementType: "uint8" },
                size: { sizeMode: "dynamicRef", countRef: "count" } },
        ], {
            child: record([
                { key: "fromParent", type: "uint8", condition: { mode: "equals", field: "count", value: 2 } },
                { key: "count", type: "uint8", disposable: true },
                { key: "rows", type: "array", content: { contentMode: "schema", schema: "row" },
                    size: { sizeMode: "dynamicRef", countRef: "count" } },
            ]),
            row: record([
                { key: "selected", type: "uint8", condition: { mode: "equals", field: "count", value: 1 } },
                { key: "unused", type: "uint8", disposable: true, condition: { mode: "equals", field: "count", value: 2 } },
                { key: "hidden", type: "uint8", disposable: true },
            ]),
        });
        const input = bytes(0x42, 2, 40, 1, 50, 60, 70, 80);
        expect(parse(input, { metadata })).toStrictEqual({
            sample: { child: { fromParent: 40, rows: [{ selected: 50 }] }, tail: [70, 80] },
        });
        expect(parse(input, { metadata, mode: "verbose" })).toStrictEqual({
            sample: { count: 2, child: { fromParent: 40, count: 1, rows: [{ selected: 50, hidden: 60 }] }, tail: [70, 80] },
        });
    });

    test("consumes a disposable aggregate before reading the next value", () => {
        const metadata = catalog([
            { key: "hidden", type: "struct", schema: "item", disposable: true },
            { key: "tail", type: "uint8" },
        ], { item: record([{ key: "value", type: "uint16" }]) });
        expect(parse(bytes(0x42, 1, 0, 9), { metadata })).toStrictEqual({ sample: { tail: 9 } });
    });

    test("combines nested prefixes, absolute alignment and body-relative guards", () => {
        const metadata = catalog([{ key: "child", type: "struct", schema: "child" }, { key: "tail", type: "uint8" }], {
            child: {
                sizePrefix: { type: "uint32", validate: true },
                sizeGuard: 5,
                fields: [
                    { key: "pad", type: "align", boundary: 8 },
                    { key: "pad", type: "sizeGuard", expected: 3 },
                    { key: "value", type: "uint16" },
                ],
            },
        });
        const body = bytes(99, 99, 99, 0x34, 0x12, 8);
        expect(parse(bytes(0x42, uint32(5), body), { metadata })).toStrictEqual({
            sample: { child: { value: 0x1234 }, tail: 8 },
        });
        expect(() => parse(bytes(0x42, uint32(9), body), { metadata })).toThrow(/Size prefix mismatch at offset 0x1.*read 9, expected 5/);
    });

    test("skips an unchecked prefix value but still enforces the schema body guard", () => {
        const block = { id: "sample", fields: [{ key: "one", type: "uint8" }], sizeGuard: 1,
            sizePrefix: { type: "uint32", validate: false } } as const;
        const metadata = { ...catalog([], {}), blocks: [block] };
        expect(parse(bytes(0x42, uint32(128), 5), { metadata })).toStrictEqual({ sample: { one: 5 } });
        expect(() => parse(bytes(0x42, uint32(128), 5, 6), { metadata: { ...metadata, blocks: [{ ...block, sizeGuard: 2 }] } }))
            .toThrow(/Schema size guard at offset 0x5: consumed 1, expected 2/);
    });

    test("reports a failed inline guard and an alignment that crosses the end of the input", () => {
        expect(() => parse(bytes(0x42, 1), { metadata: catalog([
            { key: "one", type: "uint8" }, { key: "check", type: "sizeGuard", expected: 2 },
        ], {}) })).toThrow(/Field 'check' at offset 2.*Current offset: 0x1, expected: 0x2/);
        expect(() => parse(bytes(0x42), { metadata: catalog([{ key: "pad", type: "align", boundary: 2 }], {}) }))
            .toThrow(/Field 'pad' at offset 1.*Out of bounds/);
    });
});
