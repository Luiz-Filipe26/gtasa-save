import { describe, expect, test } from "vitest";
import { Scanner } from "../src/binary/scanner";
import { bytes } from "./fixtures";

describe("Scanner", () => {
    test("reads signed and unsigned little-endian integers without implicit alignment", () => {
        const s = new Scanner(bytes(0xff, 0x80, 0x34, 0x12, 0x00, 0x80, 0xef, 0xcd, 0xab, 0x89, 0xff, 0xff, 0xff, 0x7f));
        expect(s.getOffset()).toBe(0);
        expect(s.readUint8()).toBe(255);
        expect(s.readInt8()).toBe(-128);
        expect(s.readUint16()).toBe(0x1234);
        expect(s.readInt16()).toBe(-32768);
        expect(s.readUint32()).toBe(0x89abcdef);
        expect(s.readInt32()).toBe(2147483647);
        expect(s.getOffset()).toBe(14);
    });

    test("reads a negative int32 at an odd offset", () => {
        const s = new Scanner(bytes(0xa0, 0, 0, 0, 0x80));
        s.seek(1);
        expect(s.readInt32()).toBe(-2147483648);
        expect(s.getOffset()).toBe(5);
    });

    test("preserves float32 special values and subnormal numbers", () => {
        const s = new Scanner(bytes(
            0, 0, 0xc0, 0xbf, // -1.5
            0, 0, 0, 0x80, // -0
            0, 0, 0x80, 0x7f, // +Infinity
            0, 0, 0x80, 0xff, // -Infinity
            0x34, 0x12, 0xc0, 0x7f, // NaN
            1, 0, 0, 0, // Smallest positive subnormal
        ));
        expect(s.readFloat32()).toBe(-1.5);
        expect(s.readFloat32()).toBe(-0);
        expect(s.readFloat32()).toBe(Infinity);
        expect(s.readFloat32()).toBe(-Infinity);
        expect(s.readFloat32()).toBeNaN();
        expect(s.readFloat32()).toBe(2 ** -149);
        expect(s.getOffset()).toBe(24);
    });

    test("bounds a typed-array window and uses relative offsets within it", () => {
        const backing = bytes(99, 0x12, 0x34, 0x56, 0x78, 0xaa, 100);
        const s = new Scanner(backing.subarray(1, -1));
        expect(s.readUint32()).toBe(0x78563412);
        expect(s.getOffset()).toBe(4);
        expect(s.canRead(2)).toBe(false);
        expect(s.readBytes(1)).toEqual(bytes(0xaa));
        expect(s.canRead(0)).toBe(true);
        expect(s.readBytes(0)).toEqual(bytes());
        expect(s.canRead(1)).toBe(false);
        expect(() => s.readUint8()).toThrow(/offset 5.*0 bytes remaining/);
    });

    test("seeks backward, forward and to the exact end", () => {
        const s = new Scanner(bytes(12, 34, 56));
        s.seek(3);
        expect(s.getOffset()).toBe(3);
        s.seek(0);
        expect(s.readBytes(2)).toEqual(bytes(12, 34));
        s.seek(1);
        expect(s.readUint8()).toBe(34);
        expect(s.getOffset()).toBe(2);
    });

    test.each([-1, 1.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1, 4])("rejects invalid length or position %s without moving", value => {
        const s = new Scanner(bytes(1, 2, 3));
        s.seek(1);
        expect(s.canRead(value)).toBe(false);
        expect(() => s.readBytes(value)).toThrow(/invalid length/);
        expect(() => s.seek(value)).toThrow(/Invalid seek offset/);
        expect(s.getOffset()).toBe(1);
    });

    test("aligns by absolute cursor position, including non-power-of-two boundaries and EOF", () => {
        const s = new Scanner(bytes(1, 2, 3, 4, 5, 6));
        s.seek(1);
        s.align(3);
        expect(s.getOffset()).toBe(3);
        s.align(3);
        expect(s.readUint8()).toBe(4);
        s.align(3);
        expect(s.getOffset()).toBe(6);
    });

    test.each([0, -1, 1.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1])("rejects alignment boundary %s", boundary => {
        const s = new Scanner(bytes(1, 2));
        s.seek(1);
        expect(() => s.align(boundary)).toThrow(/Invalid alignment boundary/);
        expect(s.getOffset()).toBe(1);
    });

    test("preserves the cursor after failed alignment and truncated reads", () => {
        const s = new Scanner(bytes(1, 2));
        s.seek(1);
        expect(() => s.align(4)).toThrow(/Out of bounds/);
        expect(() => s.readUint16()).toThrow(/Out of bounds/);
        expect(() => s.readInt16()).toThrow(/Out of bounds/);
        expect(() => s.readFloat32()).toThrow(/Out of bounds/);
        expect(() => s.readUint32()).toThrow(/Out of bounds/);
        expect(() => s.readInt32()).toThrow(/Out of bounds/);
        expect(s.getOffset()).toBe(1);
        expect(s.readUint8()).toBe(2);
        expect(() => s.readInt8()).toThrow(/Out of bounds/);
    });

    test("supports an empty input", () => {
        const s = new Scanner(bytes());
        s.seek(0);
        s.align(8);
        expect(s.canRead(0)).toBe(true);
        expect(s.readBytes(0)).toEqual(bytes());
        expect(() => s.readUint8()).toThrow(/Out of bounds/);
    });
});
