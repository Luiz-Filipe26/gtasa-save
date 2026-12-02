import { describe, expect, test } from "vitest";
import { parse } from "../src/binary/parser";
import type { ArrayContent, ArraySize } from "../src/binary/types/metadata";
import { bytes, catalog, float32, record, uint32 } from "./fixtures";

function items(size: ArraySize, content: ArrayContent = { contentMode: "primitive", elementType: "uint8" }) {
    return { key: "items", type: "array", content, size } as const;
}

const after = { key: "after", type: "uint8" } as const;
const reference = { key: "count", type: "uint8", disposable: true } as const;
const pairs = { contentMode: "primitive", elementType: "uint16" } as const;

describe("array framing", () => {
    test("reads a fixed count of vectors, then resumes at the next field", () => {
        const metadata = catalog([
            items({ sizeMode: "fixed", count: 2 }, { contentMode: "primitive", elementType: "packedVec2" }), after,
        ], {});
        expect(parse(bytes(0x42, 0xff, 0xff, 0x34, 0x12, 0, 0x80, 0xff, 0x7f, 99), { metadata }))
            .toStrictEqual({ sample: { items: [{ x: -1, y: 4660 }, { x: -32768, y: 32767 }], after: 99 } });
    });

    test.each([
        { adjustment: -1, count: 3, values: [20, 30] },
        { adjustment: 0, count: 2, values: [20, 30] },
        { adjustment: 1, count: 0, values: [20] },
    ])("reads a uint32 prefix with adjustment $adjustment and consumes no extra count", ({ adjustment, count, values }) => {
        const metadata = catalog([items({ sizeMode: "prefix", adjustment }), after], {});
        expect(parse(bytes(0x42, uint32(count), ...values, 99), { metadata }))
            .toStrictEqual({ sample: { items: values, after: 99 } });
    });

    test("rejects negative and unsafe effective prefix counts", () => {
        for (const adjustment of [-2, Number.MAX_SAFE_INTEGER]) {
            const metadata = catalog([items({ sizeMode: "prefix", adjustment })], {});
            expect(() => parse(bytes(0x42, uint32(1)), { metadata }))
                .toThrow(/Invalid count for array 'items' at offset 1: prefix 1/);
        }
    });

    test("uses a byte budget across records of different widths", () => {
        const metadata = catalog([reference, items({ sizeMode: "byteSize", byteSize: "count" }, { contentMode: "schema", schema: "item" }), after], {
            item: record([
                { key: "extended", type: "bool8" },
                { key: "value", type: "uint16", condition: { mode: "equals", field: "extended", value: true } },
            ]),
        });
        expect(parse(bytes(0x42, 4, 0, 1, 0x34, 0x12, 99), { metadata })).toStrictEqual({
            sample: { items: [{ extended: false }, { extended: true, value: 4660 }], after: 99 },
        });
    });

    test("rejects a budget beyond input and an item that overshoots an available budget", () => {
        const metadata = catalog([reference, items({ sizeMode: "byteSize", byteSize: "count" }, pairs), after], {});
        expect(() => parse(bytes(0x42, 5, 1, 0, 99), { metadata })).toThrow(/Byte budget of 5 bytes at offset 2 exceeds/);
        expect(() => parse(bytes(0x42, 3, 1, 0, 2, 0, 99), { metadata })).toThrow(/expected 3 bytes, read 4/);
    });

    test.each([-1, 0.5, NaN, Infinity, 2 ** 53])("rejects non-count reference %s for both reference modes", value => {
        const count = { key: "count", type: "float32" } as const;
        const raw = bytes(0x42, float32(value));
        expect(() => parse(raw, { metadata: catalog([count, items({ sizeMode: "dynamicRef", countRef: "count" })], {}) }))
            .toThrow(/Invalid count from 'count'/);
        expect(() => parse(raw, { metadata: catalog([count, items({ sizeMode: "byteSize", byteSize: "count" })], {}) }))
            .toThrow(/Invalid byte budget from 'count'/);
    });

    test("uses a signed terminator only at record boundaries and consumes just its width", () => {
        const metadata = catalog([items({ sizeMode: "terminator", type: "int16", value: -1 }, { contentMode: "schema", schema: "item" }), after], {
            item: record([{ key: "id", type: "int16" }, { key: "payload", type: "uint16" }]),
        });
        const raw = bytes(0x42, 1, 0, 0xff, 0xff, 0x00, 0x80, 9, 0, 0xff, 0xff, 99);
        expect(parse(raw, { metadata })).toStrictEqual({
            sample: { items: [{ id: 1, payload: 65535 }, { id: -32768, payload: 9 }], after: 99 },
        });
        expect(() => parse(raw.subarray(0, 10), { metadata })).toThrow(/Missing or truncated terminator.*offset 9/);
        expect(() => parse(raw.subarray(0, 9), { metadata })).toThrow(/Missing or truncated terminator.*offset 9/);
    });

    test.each([
        { size: { sizeMode: "fixed", count: 0 }, framing: [] },
        { size: { sizeMode: "prefix" }, framing: [0, 0, 0, 0] },
        { size: { sizeMode: "dynamicRef", countRef: "count" }, framing: [] },
        { size: { sizeMode: "byteSize", byteSize: "count" }, framing: [] },
        { size: { sizeMode: "terminator", type: "uint16", value: 0xabcd }, framing: [0xcd, 0xab] },
    ] as const)("supports empty $size.sizeMode arrays without executing the item schema", ({ size, framing }) => {
        const metadata = catalog([reference, items(size, { contentMode: "schema", schema: "item" }), after], {
            item: record([{ key: "required", type: "uint32" }]),
        });
        expect(parse(bytes(0x42, 0, ...framing, 99), { metadata })).toStrictEqual({ sample: { items: [], after: 99 } });
    });

    test.each([
        { size: { sizeMode: "fixed", count: 1 }, framing: [] },
        { size: { sizeMode: "prefix" }, framing: [1, 0, 0, 0] },
        { size: { sizeMode: "dynamicRef", countRef: "count" }, framing: [] },
        { size: { sizeMode: "byteSize", byteSize: "count" }, framing: [] },
        { size: { sizeMode: "terminator", type: "uint8", value: 0xff }, framing: [] },
    ] as const)("rejects an executed $size.sizeMode item that does not advance the cursor", ({ size, framing }) => {
        const metadata = catalog([reference, items(size, { contentMode: "schema", schema: "empty" })], {
            empty: record([{ key: "skipped", type: "uint8", condition: { mode: "equals", field: "count", value: 2 } }]),
        });
        expect(() => parse(bytes(0x42, 1, ...framing, 23), { metadata })).toThrow(/Item 0 of array 'items' consumed no bytes/);
    });

    test("reshapes a non-square column-major matrix and projects disposable array members", () => {
        const metadata = catalog([{
            ...items({ sizeMode: "fixed", count: 6 }, { contentMode: "schema", schema: "item" }),
            layout: "column-major", dims: [2, 3],
        }, after], {
            item: record([{ key: "n", type: "uint8" }, { key: "scratch", type: "uint8", disposable: true }]),
        });
        const raw = bytes(0x42, 1, 11, 2, 12, 3, 13, 4, 14, 5, 15, 6, 16, 99);
        expect(parse(raw, { metadata })).toStrictEqual({
            sample: { items: [[{ n: 1 }, { n: 3 }, { n: 5 }], [{ n: 2 }, { n: 4 }, { n: 6 }]], after: 99 },
        });
        expect(parse(raw, { metadata, mode: "verbose" }).sample.items).toStrictEqual([
            [{ n: 1, scratch: 11 }, { n: 3, scratch: 13 }, { n: 5, scratch: 15 }],
            [{ n: 2, scratch: 12 }, { n: 4, scratch: 14 }, { n: 6, scratch: 16 }],
        ]);
    });

    test("checks matrix cardinality against the actual runtime count", () => {
        const metadata = catalog([{
            ...items({ sizeMode: "prefix" }), layout: "column-major", dims: [1, 2],
        }], {});
        expect(() => parse(bytes(0x42, uint32(3), 1, 2, 3), { metadata })).toThrow(/Matrix 1×2 expects 2 items, read 3/);
    });

    test("retains block, array item, nested field, and scanner causes on truncation", () => {
        const metadata = catalog([items({ sizeMode: "fixed", count: 2 }, { contentMode: "schema", schema: "item" })], {
            item: record([{ key: "payload", type: "uint16" }]),
        });
        expect.assertions(4);
        try {
            parse(bytes(0x42, 1, 0, 2), { metadata });
        } catch (error) {
            if (!(error instanceof Error) || !(error.cause instanceof Error) || !(error.cause.cause instanceof Error)) throw error;
            expect(error.message).toContain("Block 'sample' at offset 0");
            expect(error.cause.message).toContain("Cannot read item 1 of array 'items' at offset 3");
            expect(error.cause.cause.message).toContain("Field 'payload' at offset 3");
            expect(error.cause.cause.cause).toBeInstanceOf(Error);
        }
    });
});
