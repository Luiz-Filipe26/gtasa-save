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
        options: {
            blocks: { type: "string" },
            verbose: { type: "boolean" },
            help: { type: "boolean", short: "h" },
        },
    });
    if (values.help) {
        console.log(`Usage:
  npm run --silent dev -- <save-path> [options]
  npm run --silent dev -- --help

Run from the repository root or the engine workspace.

Argument:
  <save-path>            Path to one classic PC GTA San Andreas save.
                         Relative paths resolve from the invocation directory.

Options:
  --blocks <selectors>   Print only the selected blocks after parsing the full save.
                         Separate selectors with commas. Each selector matches an
                         exact block ID first, then an unambiguous ID prefix.
  --verbose              Include disposable fields.
  -h, --help             Print this help. A save path is optional.

Output:
  One JSON object keyed by block ID on stdout. Non-finite numbers appear as null.`);
        return;
    }
    if (positionals.length !== 1) throw new Error("Expected exactly one save path. Use --help for usage.");
    const savePath = resolve(process.env.INIT_CWD ?? process.cwd(), positionals[0]);

    if (!fs.existsSync(savePath)) {
        console.error(`[Error] Save file not found at: ${savePath}`);
        process.exit(1);
    }

    const parsedSave = parse(fs.readFileSync(savePath), { mode: values.verbose ? "verbose" : "concise" });
    const output = values.blocks === undefined ? parsedSave : filterOutput(parsedSave, values.blocks);

    console.log(JSON.stringify(output, null, 2));
}

main();
