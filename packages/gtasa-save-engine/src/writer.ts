import { PRIMITIVE_SIZES, type IntegerType } from "./types/metadata";

export class BinaryWriter {
    private data: Uint8Array<ArrayBuffer>;
    private view: DataView<ArrayBuffer>;
    private position = 0;

    constructor(private readonly limit?: number) {
        if (limit !== undefined && (!Number.isSafeInteger(limit) || limit < 0)) {
            throw new Error(`Invalid output limit ${limit}.`);
        }
        this.data = new Uint8Array(Math.min(limit ?? 1024, 1024));
        this.view = new DataView(this.data.buffer);
    }

    get offset(): number {
        return this.position;
    }

    bytes(): Uint8Array {
        return this.data.slice(0, this.position);
    }

    private reserve(length: number): number {
        if (!Number.isSafeInteger(length) || length < 0) throw new Error(`Invalid write length ${length}.`);
        const start = this.position;
        const end = start + length;
        if (!Number.isSafeInteger(end) || (this.limit !== undefined && end > this.limit)) {
            throw new Error(`Encoded size ${end} exceeds the output limit ${this.limit ?? Number.MAX_SAFE_INTEGER}.`);
        }
        if (end > this.data.length) {
            const capacity = Math.min(this.limit ?? Infinity, Math.max(end, this.data.length * 2));
            const next = new Uint8Array(capacity);
            next.set(this.data);
            this.data = next;
            this.view = new DataView(next.buffer);
        }
        this.position = end;
        return start;
    }

    writeZeros(length: number): void {
        this.reserve(length);
    }

    writeBytes(bytes: Uint8Array): void {
        const offset = this.reserve(bytes.length);
        this.data.set(bytes, offset);
    }

    matches(offset: number, bytes: Uint8Array): boolean {
        return offset + bytes.length <= this.position &&
            bytes.every((byte, index) => this.data[offset + index] === byte);
    }

    writeNumber(type: IntegerType | "float32", value: unknown): number {
        const width = PRIMITIVE_SIZES[type];
        if (type === "float32") {
            if (typeof value !== "number" || (Number.isFinite(value) && !Number.isFinite(Math.fround(value)))) {
                throw new Error("Expected a representable float32 value.");
            }
            const offset = this.reserve(width);
            this.view.setFloat32(offset, value, true);
            return Math.fround(value);
        }

        const signed = type.startsWith("int");
        const limit = 2 ** (width * 8 - Number(signed));
        if (typeof value !== "number" || !Number.isInteger(value) || value < (signed ? -limit : 0) || value >= limit) {
            throw new Error(`Expected a ${type} integer, got ${String(value)}.`);
        }
        const offset = this.reserve(width);
        // Signed and unsigned values of the same width have the same two's-complement bytes.
        switch (width) {
            case 1: this.view.setUint8(offset, value); break;
            case 2: this.view.setUint16(offset, value, true); break;
            case 4: this.view.setUint32(offset, value, true); break;
        }
        return value === 0 ? 0 : value;
    }
}
