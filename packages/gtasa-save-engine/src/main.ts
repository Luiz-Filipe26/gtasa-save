import fs from "node:fs";
import { resolve } from "node:path";
import { parseArgs } from "node:util";
import { parse } from "./parser";
import { investigationMetadata, saveMetadata, selectBlocks } from "./schemas/saveMetadata";

function main() {
    const { values, positionals } = parseArgs({
        allowPositionals: true,
        options: { blocks: { type: "string" } },
    });
    if (positionals.length > 1) throw new Error("Expected at most one save path.");
    const savePath = positionals[0] === undefined
        ? "./GTASAsf1.b"
        : resolve(process.env.INIT_CWD ?? process.cwd(), positionals[0]);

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

    const metadata =
        values.blocks === undefined
            ? saveMetadata
            : selectBlocks(values.blocks.split(",").map((id) => id.trim()), investigationMetadata);
    const parsedSave = parse(uint8Array, metadata);

    console.log("[Success] Initial structure parsed.");
    console.log(JSON.stringify(parsedSave, null, 2));
}

main();
