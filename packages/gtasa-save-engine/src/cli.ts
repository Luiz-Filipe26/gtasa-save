import fs from "node:fs";
import { resolve } from "node:path";
import { parseArgs } from "node:util";
import { parse } from "gtasa-save-engine";

function filterOutput(save: Record<string, unknown>, selectors: string): Record<string, unknown> {
    const ids = Object.keys(save);
    const selected = new Set<string>();
    for (const selector of selectors.split(",").map(id => id.trim())) {
        if (selector.length === 0) throw new Error("Expected a block ID or prefix in --blocks.");
        if (Object.hasOwn(save, selector)) {
            selected.add(selector);
            continue;
        }
        const matches = ids.filter(id => id.startsWith(selector));
        if (matches.length === 0) throw new Error(`Unknown block selector '${selector}'.`);
        if (matches.length > 1) {
            throw new Error(`Ambiguous block selector '${selector}': ${matches.join(", ")}.`);
        }
        selected.add(matches[0]);
    }
    return Object.fromEntries(Object.entries(save).filter(([id]) => selected.has(id)));
}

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

    const parsedSave = parse(uint8Array, { mode: values.verbose ? "verbose" : "concise" });
    const output = values.blocks === undefined ? parsedSave : filterOutput(parsedSave, values.blocks);

    console.log("[Success] Save file validated and parsed.");
    console.log(JSON.stringify(output, null, 2));
}

main();
