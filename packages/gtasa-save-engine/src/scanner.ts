export class Scanner {
    private readonly data: Uint8Array;
    private readonly view: DataView;
    private offset: number = 0;
    private readonly textDecoder = new TextDecoder("utf-8");

    constructor(data: Uint8Array) {
        this.data = data;
        this.view = new DataView(data.buffer, data.byteOffset, data.byteLength);
    }

    private ensure(bytes: number): void {
        if (!this.canRead(bytes)) {
            throw new Error(
                `Scanner Error: Out of bounds. Tried to read ${bytes} bytes at offset ${this.offset}`,
            );
        }
    }

    public getOffset(): number {
        return this.offset;
    }

    public canRead(bytes: number): boolean {
        return this.offset + bytes <= this.data.length;
    }

    public advance(): number {
        this.ensure(1);
        return this.data[this.offset++];
    }

    public peek(): number {
        this.ensure(1);
        return this.data[this.offset];
    }

    public align(boundary: number = 4): void {
        const remainder = this.offset % boundary;
        if (remainder !== 0) {
            this.offset += boundary - remainder;
        }
    }

    public seek(absoluteOffset: number): void {
        if (absoluteOffset < 0 || absoluteOffset > this.data.length) {
            throw new Error(
                `Scanner Error: Invalid seek offset ${absoluteOffset}`,
            );
        }
        this.offset = absoluteOffset;
    }

    public skip(bytes: number): void {
        this.seek(this.offset + bytes);
    }

    public readUint8(): number {
        this.ensure(1);
        const value = this.view.getUint8(this.offset);
        this.offset += 1;
        return value;
    }

    public readInt8(): number {
        this.ensure(1);
        const value = this.view.getInt8(this.offset);
        this.offset += 1;
        return value;
    }

    public readUint16(): number {
        this.ensure(2);
        const value = this.view.getUint16(this.offset, true);
        this.offset += 2;
        return value;
    }

    public readInt16(): number {
        this.ensure(2);
        const value = this.view.getInt16(this.offset, true);
        this.offset += 2;
        return value;
    }

    public readUint32(): number {
        this.ensure(4);
        const value = this.view.getUint32(this.offset, true);
        this.offset += 4;
        return value;
    }

    public readInt32(): number {
        this.ensure(4);
        const value = this.view.getInt32(this.offset, true);
        this.offset += 4;
        return value;
    }

    public readFloat32(): number {
        this.ensure(4);
        const value = this.view.getFloat32(this.offset, true);
        this.offset += 4;
        return value;
    }

    public readBytes(length: number): Uint8Array {
        this.ensure(length);
        const chunk = this.data.subarray(this.offset, this.offset + length);
        this.offset += length;
        return chunk;
    }

    public readString(length: number): string {
        this.ensure(length);

        const chunk = this.data.subarray(this.offset, this.offset + length);
        this.offset += length;

        const nullIndex = chunk.indexOf(0);
        const actualLength = nullIndex !== -1 ? nullIndex : length;
        const textChunk = chunk.subarray(0, actualLength);

        return this.textDecoder.decode(textChunk);
    }
}
