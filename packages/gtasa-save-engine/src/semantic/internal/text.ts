import { decodeHex } from "../../binary/hex";

// Glyph bytes verified against the inspected classic PC CText conversion routine.
const western = "ÀÁÂÃÆÇÈÉÊËÌÍÎÏÒÓÔÕÙÚÛÜßàáâãæçèéêëìíîïòóôõùúûüýþÿ";
const special = "Ññ¿";

export function decodeGxtText(hex: string): string | undefined {
    if (!/^(?:[0-9a-f]{2})*$/i.test(hex)) return undefined;
    const bytes = decodeHex(hex, hex.length / 2);
    let text = "";
    for (const byte of bytes) {
        if (byte === 0) break;
        if (byte < 0x80) text += String.fromCharCode(byte);
        else if (byte <= 0xaf) text += western[byte - 0x80];
        else if (byte >= 0xcd && byte <= 0xcf) text += special[byte - 0xcd];
        else return undefined;
    }
    return text;
}
