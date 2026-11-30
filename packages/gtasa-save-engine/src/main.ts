import fs from "node:fs";
import { resolve } from "node:path";
import { parseArgs } from "node:util";
import { parse } from "./parser";
import { saveMetadata, selectBlocks } from "./schemas/saveMetadata";

function main() {
    const { values, positionals } = parseArgs({
        allowPositionals: true,
        options: { blocks: { type: "string" }, verbose: { type: "boolean" } },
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
            : selectBlocks(values.blocks.split(",").map((id) => id.trim()), saveMetadata);
    const parsedSave = parse(uint8Array, { metadata, mode: values.verbose ? "verbose" : "concise" });

    console.log("[Success] Save file validated and requested blocks parsed.");
    console.log(JSON.stringify(parsedSave, null, 2));
}

main();
