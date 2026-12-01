import { parse } from "../src/parser";
import { serialize } from "../src/serializer";
import type { SaveMetadata } from "../src/types/metadata";
import { catalog, record } from "./fixtures";

const metadata = catalog([
    { key: "items", type: "array", content: { contentMode: "schema", schema: "item" }, size: { sizeMode: "fixed", count: 1 } },
], {
    item: record([
        { key: "value", type: "uint8" },
        { key: "scratch", type: "uint8", disposable: true },
        { key: "flags", type: "bitfields", size: 1, bits: [
            { key: "enabled", bit: 0 },
            { key: "reserved", startBit: 1, endBit: 7, disposable: true },
        ] },
    ]),
});

declare const data: Uint8Array;
declare const widened: SaveMetadata;
const bytes: Uint8Array = serialize(parse(data, { metadata }), metadata);
serialize(parse(data, { metadata, mode: "verbose" }), metadata);
serialize({ sample: { items: [{ value: 1, scratch: 3, flags: { enabled: true } }] } }, metadata);
serialize({ sample: { items: [{ value: 1, flags: { enabled: true, reserved: 2 } }] } }, metadata);
serialize(parse(data));
serialize(parse(data, { mode: "verbose" }));
serialize(parse(data, { metadata: widened }), widened);
// @ts-expect-error required nested fields remain required
serialize({ sample: { items: [{ flags: { enabled: true } }] } }, metadata);
// @ts-expect-error required bit members remain required
serialize({ sample: { items: [{ value: 1, flags: {} }] } }, metadata);
// @ts-expect-error present disposable values still need their declared type
serialize({ sample: { items: [{ value: 1, scratch: "1", flags: { enabled: true } }] } }, metadata);
// @ts-expect-error block IDs follow the supplied metadata
serialize({ other: { items: [] } }, metadata);
// @ts-expect-error the writer takes the metadata directly
serialize(parse(data, { metadata }), { metadata });
void bytes;
