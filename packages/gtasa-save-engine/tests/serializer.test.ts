import { describe, expect, test } from "vitest";
import { parse } from "../src/binary/parser";
import { serialize } from "../src/binary/serializer";
import { bytes, catalog, float32, record, uint32 } from "./fixtures";

const byteItems = { contentMode: "primitive", elementType: "uint8" } as const;

describe("serializer", () => {
    test("writes signed and unsigned scalars, booleans, vectors and opaque data", () => {
        const metadata = catalog([
            { key: "byte", type: "int8" },
            { key: "word", type: "uint16" },
            { key: "integer", type: "int32" },
            { key: "unsigned", type: "uint32" },
            { key: "smallFlag", type: "bool8" },
            { key: "largeFlag", type: "bool32" },
            { key: "point", type: "vec2" },
            { key: "direction", type: "vec3" },
            { key: "packed2", type: "packedVec2" },
            { key: "packed3", type: "packedVec3" },
            { key: "opaque", type: "opaque", length: 3 },
        ], {});
        const save = { sample: {
            byte: -2, word: 0xfedc, integer: -2, unsigned: 0xfedcba98,
            smallFlag: true, largeFlag: false, point: { x: -0, y: Infinity },
            direction: { x: 1.25, y: -Infinity, z: 2 },
            packed2: { x: -1, y: 0x1234 }, packed3: { x: -10, y: -32768, z: 32767 }, opaque: "00a1ff",
        } };
        const encoded = serialize(save, metadata);
        expect(encoded).toEqual(bytes(
            0x42, 0xfe, 0xdc, 0xfe, 0xfe, 0xff, 0xff, 0xff, 0x98, 0xba, 0xdc, 0xfe,
            1, 0, 0, 0, 0, float32(-0), float32(Infinity), float32(1.25), float32(-Infinity), float32(2),
            0xff, 0xff, 0x34, 0x12, 0xf6, 0xff, 0, 0x80, 0xff, 0x7f, 0, 0xa1, 0xff,
        ));
        expect(parse(encoded, { metadata })).toStrictEqual(save);
    });

    test("retains NaN and canonicalizes nonzero boolean encodings", () => {
        const metadata = catalog([{ key: "value", type: "float32" }, { key: "flag", type: "bool8" }], {});
        const save = parse(bytes(0x42, 0x27, 0, 0xc0, 0xff, 42), { metadata });
        expect(save.sample).toStrictEqual({ value: NaN, flag: true });
        const encoded = serialize(save, metadata);
        expect(encoded[5]).toBe(1);
        expect(parse(encoded, { metadata })).toStrictEqual(save);
    });

    test("grows the buffer when a byte sequence or float crosses its capacity", () => {
        const metadata = catalog([
            { key: "prefix", type: "opaque", length: 1022 },
            { key: "crossesFirstCapacity", type: "float32" },
            { key: "crossesSecondCapacity", type: "opaque", length: 1100 },
        ], {});
        const save = { sample: { prefix: "a5".repeat(1022), crossesFirstCapacity: 1.5, crossesSecondCapacity: "7f".repeat(1100) } };
        const output = serialize(save, metadata);
        expect(output.length).toBe(2127);
        expect(output.subarray(1023, 1027)).toEqual(float32(1.5));
        expect(parse(output, { metadata })).toStrictEqual(save);
    });

    test("writes bounded text and preserves malformed text bytes in full", () => {
        const metadata = catalog([
            { key: "ascii", type: "text", length: 4, encoding: "ascii" },
            { key: "utf8", type: "text", length: 5, encoding: "utf8" },
            { key: "malformed", type: "text", length: 3, encoding: "ascii" },
        ], {});
        const save = parse(bytes(0x42, 65, 0, 77, 88, 0xc3, 0xa9, 0, 0, 0, 65, 66, 67), { metadata });
        expect(save.sample).toEqual({ ascii: "A", utf8: "é", malformed: { invalidBytes: "414243" } });
        expect(serialize(save, metadata)).toEqual(bytes(0x42, 65, 0, 0, 0, 0xc3, 0xa9, 0, 0, 0, 65, 66, 67));
        expect(parse(serialize(save, metadata), { metadata })).toStrictEqual(save);
        for (const ascii of ["é", "ABCD", "A\0B", { invalidBytes: "41000000" }]) {
            expect(() => serialize({ sample: { ...save.sample, ascii } }, metadata)).toThrow(/Field 'sample.ascii'/);
        }
        expect(() => serialize({ sample: { ...save.sample, utf8: "\ud800" } }, metadata)).toThrow(/utf8 text/);
    });

    test("reconstructs a size prefix, applies absolute alignment and checks both guards", () => {
        const metadata = catalog([{ key: "child", type: "struct", schema: "child" }], {
            child: {
                sizePrefix: { type: "uint32", validate: false },
                sizeGuard: 4,
                fields: [
                    { key: "a", type: "uint8" },
                    { key: "align", type: "align", boundary: 4 },
                    { key: "position", type: "sizeGuard", expected: 3 },
                    { key: "b", type: "uint8" },
                ],
            },
        });
        const save = parse(bytes(0x42, uint32(99), 10, 0xff, 0xff, 20), { metadata });
        expect(serialize(save, metadata)).toEqual(bytes(0x42, uint32(4), 10, 0, 0, 20));
        const badGuard = { ...metadata, schemas: { child: { ...metadata.schemas.child, sizeGuard: 5 } } };
        expect(() => serialize(save, badGuard)).toThrow(/expected 5 bytes, wrote 4/);
    });

    test("writes the file signature, zero tail and checksum using metadata", () => {
        const metadata = {
            ...catalog([{ key: "value", type: "uint8" }], {}),
            blockStartSignature: "é",
            fileSize: 8,
            byteSumChecksumAtEndType: "uint16",
        } as const;
        const save = { sample: { value: 3 } };
        const output = serialize(save, metadata);
        expect(output).toEqual(bytes(0xc3, 0xa9, 3, 0, 0, 0, 0x6f, 1));
        expect(parse(output, { metadata })).toStrictEqual(save);
        expect(() => serialize(save, { ...metadata, fileSize: 4 })).toThrow(/output limit/);
        expect(() => serialize(save, { ...metadata, byteSumChecksumAtEndType: "uint8" })).toThrow(/uint8 integer/);
    });

    test("uses supplied disposable values and puts zero defaults in condition and count contexts", () => {
        const metadata = catalog([
            { key: "count", type: "uint8", disposable: true },
            { key: "nested", type: "struct", schema: "nested" },
            { key: "matrix", type: "array", layout: "column-major", dims: [2, 2],
                size: { sizeMode: "prefix", adjustment: -1 }, content: byteItems },
        ], {
            nested: record([
                { key: "input", type: "array", size: { sizeMode: "dynamicRef", countRef: "count" }, content: byteItems },
                { key: "fromZero", type: "uint8", condition: { mode: "equals", field: "count", value: 0 } },
                { key: "count", type: "uint8" },
                { key: "extra", type: "uint8", condition: { mode: "in", field: "count", in: [7] } },
            ]),
        });
        const concise = { sample: { nested: { input: [], fromZero: 9, count: 7, extra: 8 }, matrix: [[1, 2], [3, 4]] } };
        const verbose = { sample: { ...concise.sample, count: 2, nested: { input: [5, 6], count: 7, extra: 8 } } };
        const zeroEncoded = bytes(0x42, 0, 9, 7, 8, uint32(5), 1, 3, 2, 4);
        const suppliedEncoded = bytes(0x42, 2, 5, 6, 7, 8, uint32(5), 1, 3, 2, 4);
        expect(serialize(concise, metadata)).toEqual(zeroEncoded);
        expect(serialize(verbose, metadata)).toEqual(suppliedEncoded);
        expect(parse(zeroEncoded, { metadata })).toStrictEqual(concise);
        expect(parse(suppliedEncoded, { metadata, mode: "verbose" })).toStrictEqual(verbose);
        expect(() => serialize({ sample: { ...verbose.sample, count: 3 } }, metadata)).toThrow(/Expected 3 items, got 2/);
        expect(() => serialize({ sample: { ...concise.sample, matrix: [[1], [2]] } }, metadata))
            .toThrow(/matrix of 2 rows and 2 columns/);
        const extraArrayProperty = Object.assign([1, 2], { typo: true });
        expect(() => serialize({ sample: { ...concise.sample, matrix: [extraArrayProperty, [3, 4]] } }, metadata))
            .toThrow(/matrix.*Unknown array property 'typo'/);
        expect(() => serialize({ sample: { ...concise.sample, count: 1, nested: { ...concise.sample.nested, input: [5] } } }, metadata))
            .toThrow(/fromZero.*condition is not met/);
    });

    test("zeroes omitted structures and minimal arrays while emitting required framing", () => {
        const metadata = catalog([
            { key: "budget", type: "uint8" },
            { key: "section", type: "struct", schema: "section", disposable: true },
            { key: "matrix", type: "array", layout: "column-major", dims: [1, 2],
                size: { sizeMode: "fixed", count: 2 }, content: byteItems, disposable: true },
            { key: "prefixed", type: "array", size: { sizeMode: "prefix", adjustment: 2 }, content: byteItems, disposable: true },
            { key: "negativeAdjustment", type: "array", size: { sizeMode: "prefix", adjustment: -1 }, content: byteItems, disposable: true },
            { key: "byBytes", type: "array", size: { sizeMode: "byteSize", byteSize: "budget" },
                content: { contentMode: "primitive", elementType: "uint16" }, disposable: true },
            { key: "terminated", type: "array", size: { sizeMode: "terminator", type: "uint8", value: 0xff },
                content: byteItems, disposable: true },
            { key: "flags", type: "bitfields", size: 1, sentinel: 0,
                bits: [{ key: "code", startBit: 0, endBit: 7 }], disposable: true },
        ], {
            section: {
                sizePrefix: { type: "uint32", validate: true },
                sizeGuard: 6,
                fields: [
                    { key: "active", type: "bool8" },
                    { key: "label", type: "text", length: 3, encoding: "ascii", condition: { mode: "equals", field: "active", value: false } },
                    { key: "data", type: "opaque", length: 2 },
                ],
            },
        });
        const zeroEncoded = bytes(0x42, 4, uint32(6), 0, 0, 0, 0, 0, 0, 0, 0,
            uint32(0), 0, 0, uint32(1), 0, 0, 0, 0, 0xff, 0);
        expect(serialize({ sample: { budget: 4 } }, metadata)).toEqual(zeroEncoded);
        expect(parse(zeroEncoded, { metadata, mode: "verbose" })).toStrictEqual({
            sample: { budget: 4, section: { active: false, label: "", data: "0000" }, matrix: [[0, 0]],
                prefixed: [0, 0], negativeAdjustment: [], byBytes: [0, 0], terminated: [], flags: null },
        });
        expect(() => serialize({ sample: { budget: 3 } }, metadata)).toThrow(/expected 3 bytes, wrote 4/);
    });

    test("rejects unknown attributes throughout the input and distinguishes absent from undefined", () => {
        const metadata = catalog([
            { key: "record", type: "struct", schema: "record" },
            { key: "point", type: "packedVec2" },
            { key: "scratch", type: "uint8", disposable: true },
        ], { record: record([{ key: "code", type: "uint8" }]) });
        const save = { sample: { record: { code: 1 }, point: { x: 2, y: 3 } } };
        const extraBlock = { ...save, other: {} };
        const extraField = { sample: { ...save.sample, record: { code: 1, typo: 9 } } };
        const extraComponent = { sample: { ...save.sample, point: { x: 2, y: 3, z: 4 } } };
        expect(() => serialize(extraBlock, metadata)).toThrow(/Unknown property 'other'/);
        expect(() => serialize(extraField, metadata)).toThrow(/record.*Unknown property 'typo'/);
        expect(() => serialize(extraComponent, metadata)).toThrow(/point.*Unknown property 'z'/);
        // @ts-expect-error required members cannot be omitted
        expect(() => serialize({ sample: { point: { x: 2, y: 3 } } }, metadata)).toThrow(/Missing required field/);
        expect(() => serialize({ sample: { ...save.sample, scratch: undefined } }, metadata)).toThrow(/got undefined/);
    });

    test("checks byte budgets and prevents terminator collisions across adjacent records", () => {
        const metadata = catalog([
            { key: "budget", type: "uint8" },
            { key: "sized", type: "array", size: { sizeMode: "byteSize", byteSize: "budget" },
                content: { contentMode: "primitive", elementType: "uint16" } },
            { key: "terminated", type: "array", size: { sizeMode: "terminator", type: "uint16", value: 0x0201 }, content: byteItems },
        ], {});
        const save = { sample: { budget: 2, sized: [0x4321], terminated: [9, 8] } };
        const expected = bytes(0x42, 2, 0x21, 0x43, 9, 8, 1, 2);
        expect(serialize(save, metadata)).toEqual(expected);
        expect(parse(expected, { metadata })).toStrictEqual(save);
        expect(() => serialize({ sample: { ...save.sample, budget: 3 } }, metadata))
            .toThrow(/expected 3 bytes, wrote 2/);
        expect(() => serialize({ sample: { ...save.sample, terminated: [1, 2] } }, metadata))
            .toThrow(/Item 0.*collides with the array terminator/);
    });

    test("rejects a synthesized array item with zero width", () => {
        const metadata = catalog([
            { key: "budget", type: "uint8" },
            { key: "items", type: "array", size: { sizeMode: "byteSize", byteSize: "budget" },
                content: { contentMode: "schema", schema: "empty" }, disposable: true },
        ], { empty: record([]) });
        expect(() => serialize({ sample: { budget: 1 } }, metadata)).toThrow(/Array item emitted no bytes/);
    });

    test("writes numeric bit ranges, high bits, disposal and null sentinels", () => {
        const metadata = catalog([
            { key: "items", type: "array", size: { sizeMode: "fixed", count: 2 },
                content: { contentMode: "bitfields", size: 4, sentinel: 0xffffffff, bits: [
                    { key: "top", bit: 31 },
                    { key: "mode", startBit: 30, endBit: 30 },
                    { key: "reserved", startBit: 0, endBit: 29, disposable: true },
                ] } },
        ], {});
        const save = { sample: { items: [{ top: true, mode: 1 }, null] } };
        const withOmitted = bytes(0x42, 0, 0, 0, 0xc0, 0xff, 0xff, 0xff, 0xff);
        const withSupplied = bytes(0x42, 2, 0, 0, 0xc0, 0xff, 0xff, 0xff, 0xff);
        expect(serialize(save, metadata)).toEqual(withOmitted);
        expect(parse(withOmitted, { metadata })).toStrictEqual(save);
        expect(serialize(parse(withSupplied, { metadata, mode: "verbose" }), metadata)).toEqual(withSupplied);
        expect(() => serialize({ sample: { items: [{ top: true, mode: 1, reserved: 0x3fffffff }, null] } }, metadata))
            .toThrow(/collides with its sentinel/);
        expect(() => serialize({ sample: { items: [{ top: true, mode: 1, reserved: 0x40000000 }, null] } }, metadata))
            .toThrow(/bit range 'reserved'/);
        expect(() => serialize({ sample: { items: [] } }, metadata)).toThrow(/Expected 2 items, got 0/);
    });

    test("reports invalid values and invalid metadata with context", () => {
        const metadata = catalog([{ key: "value", type: "int8" }], {});
        for (const value of [128, -129, 0.5, NaN]) {
            expect(() => serialize({ sample: { value } }, metadata)).toThrow(/Block 'sample'.*Field 'sample.value' at offset 1.*int8/);
        }
        expect(() => serialize({ sample: { value: 0 } }, { ...metadata, blockStartSignature: "" }))
            .toThrow(/signature must not be empty/);
        const negativePrefix = catalog([
            { key: "items", type: "array", size: { sizeMode: "prefix", adjustment: 2 }, content: byteItems },
        ], {});
        expect(() => serialize({ sample: { items: [9] } }, negativePrefix)).toThrow(/uint32 integer, got -1/);
    });
});
