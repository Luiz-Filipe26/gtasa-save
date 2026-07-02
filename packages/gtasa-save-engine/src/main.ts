import fs from "node:fs";
import { parse } from "./parser";
import { GtaSave } from "./types/saveGame";

function main() {
    const savePath = process.argv[2] ?? "./GTASAsf1.b";

    if (!fs.existsSync(savePath)) {
        console.error(`[Error] Save file not found at: ${savePath}`);
        process.exit(1);
    }

    const nodeBuffer = fs.readFileSync(savePath);

    const uint8Array = new Uint8Array(
        nodeBuffer.buffer,
        nodeBuffer.byteOffset,
        nodeBuffer.byteLength,
    );

    const parsedSave = parse<GtaSave>(uint8Array);

    console.log("[Success] Initial structure parsed.");
    console.log(JSON.stringify(parsedSave, null, 2));
}

main();
