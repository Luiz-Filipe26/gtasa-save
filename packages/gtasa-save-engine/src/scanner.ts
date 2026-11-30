export class Scanner {
    private readonly data: Uint8Array;
    private readonly view: DataView;
    private offset: number = 0;

    constructor(data: Uint8Array) {
        this.data = data;
        this.view = new DataView(data.buffer, data.byteOffset, data.byteLength);
    }

    public getOffset(): number {
        return this.offset;
    }

    public canRead(length: number): boolean {
        return Number.isSafeInteger(length) && length >= 0 && length <= this.data.length - this.offset;
    }

    public seek(absoluteOffset: number): void {
        if (!Number.isSafeInteger(absoluteOffset) || absoluteOffset < 0 || absoluteOffset > this.data.length) {
            throw new Error(`Invalid seek offset ${absoluteOffset} for input of ${this.data.length} bytes.`);
        }
        this.offset = absoluteOffset;
    }

    private consume(length: number): number {
        if (!this.canRead(length)) {
            throw new Error(
                `Out of bounds or invalid length: cannot read ${length} bytes at offset ${this.offset} ` +
                `with ${this.data.length - this.offset} bytes remaining.`,
            );
        }

        const start = this.offset;
        this.offset = start + length;
        return start;
    }

    public align(boundary: number): void {
        if (!Number.isSafeInteger(boundary) || boundary <= 0) {
            throw new Error(`Invalid alignment boundary ${boundary}.`);
        }
        const remainder = this.offset % boundary;
        if (remainder !== 0) this.consume(boundary - remainder);
    }

    public readUint8(): number {
        return this.view.getUint8(this.consume(1));
    }

    public readInt8(): number {
        return this.view.getInt8(this.consume(1));
    }

    public readUint16(): number {
        return this.view.getUint16(this.consume(2), true);
    }

    public readInt16(): number {
        return this.view.getInt16(this.consume(2), true);
    }

    public readUint32(): number {
        return this.view.getUint32(this.consume(4), true);
    }

    public readInt32(): number {
        return this.view.getInt32(this.consume(4), true);
    }

    public readFloat32(): number {
        return this.view.getFloat32(this.consume(4), true);
    }

    public readBytes(length: number): Uint8Array {
        const start = this.consume(length);
        return this.data.subarray(start, this.offset);
    }
}
