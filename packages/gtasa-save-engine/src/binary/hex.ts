export function decodeHex(value: unknown, length: number): Uint8Array {
    if (typeof value !== "string" || value.length !== length * 2 || !/^[0-9a-f]*$/i.test(value)) {
        throw new Error(`Expected ${length} bytes of hexadecimal data.`);
    }
    return Uint8Array.from({ length }, (_, index) => Number.parseInt(value.slice(index * 2, index * 2 + 2), 16));
}

export function encodeHex(bytes: Uint8Array): string {
    return Array.from(bytes, byte => byte.toString(16).padStart(2, "0")).join("");
}
