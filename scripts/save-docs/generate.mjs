import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { saveMetadata as metadata } from "../../packages/gtasa-save-engine/src/game/saveMetadata.ts";
import { PRIMITIVE_SIZES as widths } from "../../packages/gtasa-save-engine/src/binary/types/metadata.ts";

const docs = new URL("../../docs/", import.meta.url);
const catalog = "../packages/gtasa-save-engine/src/game/saveMetadata.ts";
const codes = ["A", "R", "E", "W", "I", "U"];
const axes = ["physical", "semantic", "disposal"];
const signature = new TextEncoder().encode(metadata.blockStartSignature);
const code = value => "`" + value + "`";
const hex = n => "0x" + n.toString(16).toUpperCase();
const measure = n => n === undefined ? "variable" : code(hex(n));
const blockAnchor = id => id.slice(0, 7);
const schemaAnchor = name => "schema-" + name.toLowerCase();
const title = (id, name) => ['<a id="' + id + '"></a>', "", "## " + name, ""];
const table = (columns, rows) => [
    "| " + columns.join(" | ") + " |",
    "| " + columns.map(() => "---").join(" | ") + " |",
    ...rows.map(row => "| " + row.join(" | ") + " |"),
    "",
];

function schemaLink(name) {
    return "[" + code(name) + "](#" + schemaAnchor(name) + ")";
}

function bitfields(field) {
    return field.type === "bitfields" ? field
        : field.type === "array" && field.content.contentMode === "bitfields" ? field.content : undefined;
}

function wordEncoding({ size, sentinel }) {
    return code("uint" + size * 8) + " bitfield" +
        (sentinel === undefined ? "" : ", " + code(hex(sentinel)) + " → null before decoding bits");
}

function encoding(field) {
    switch (field.type) {
        case "array": {
            const { content, size, layout, dims } = field;
            const item = content.contentMode === "schema" ? schemaLink(content.schema)
                : content.contentMode === "primitive" ? code(content.elementType) : wordEncoding(content);
            let count;
            switch (size.sizeMode) {
                case "fixed": count = size.count + " items"; break;
                case "prefix": count = "count from leading " + code("uint32") + " (adjustment " + (size.adjustment ?? 0) + ")"; break;
                case "dynamicRef": count = "count from " + code(size.countRef); break;
                case "byteSize": count = "byte budget from " + code(size.byteSize); break;
                case "terminator":
                    count = "until " + code(size.type + " " + size.value) + " at an item boundary (" +
                        widths[size.type] + "-byte marker consumed once)";
                    break;
                default: throw new Error("Unknown array size mode: " + size.sizeMode);
            }
            return (content.contentMode === "bitfields" ? "(" + item + ")" : item) + " × " + count + (layout ? ", " + layout + ", " + dims.join(" × ") + " logical rows × columns" : "");
        }
        case "struct": return schemaLink(field.schema);
        case "text": return code(field.encoding) + " text, NUL-terminated, capacity " + field.length + " bytes";
        case "opaque": return "opaque, " + field.length + (field.length === 1 ? " byte" : " bytes");
        case "bitfields": return wordEncoding(field);
        case "align": return "align absolute cursor to " + field.boundary + " bytes";
        case "sizeGuard": return "assert " + measure(field.expected) + " body bytes consumed";
        default:
            assert(Object.hasOwn(widths, field.type), "Unknown encoding: " + field.type);
            return code(field.type);
    }
}

function fieldWidth(field) {
    switch (field.type) {
        case "struct": return schemaWidth(metadata.schemas[field.schema]);
        case "array": {
            if (field.size.sizeMode !== "fixed") return undefined;
            if (field.size.count === 0) return 0;
            const { content } = field;
            const itemWidth = content.contentMode === "schema" ? schemaWidth(metadata.schemas[content.schema])
                : content.contentMode === "bitfields" ? content.size : widths[content.elementType];
            return itemWidth === undefined ? undefined : itemWidth * field.size.count;
        }
        case "text":
        case "opaque": return field.length;
        case "align": return undefined;
        case "bitfields": return field.size;
        case "sizeGuard": return 0;
        default:
            assert(Object.hasOwn(widths, field.type), "Unknown encoding: " + field.type);
            return widths[field.type];
    }
}

function schemaWidth(schema) {
    if (schema.sizeGuard !== undefined) return schema.sizeGuard + (schema.sizePrefix ? widths[schema.sizePrefix.type] : 0);
    return layout(schema.fields).end;
}

function operands(condition) {
    return condition.mode === "equals" ? [condition.value] : condition[condition.mode];
}

function matches(condition, value) {
    const contained = operands(condition).includes(value);
    return condition.mode === "notIn" ? !contained : contained;
}

function conditionText(condition) {
    if (!condition) return "—";
    const operation = { equals: "=", in: "in", notIn: "outside" }[condition.mode];
    return code(condition.field) + " " + operation + " " + operands(condition).map(v => code(JSON.stringify(v))).join(", ");
}

function layout(fields) {
    // A dynamic field resets the origin to its end. Keep offsets from that
    // origin even when the offset from the body start is unknown.
    const offsets = new Map();
    let origin;
    let cursor = 0;
    const other = Symbol("any selector value outside the listed literals");
    for (let i = 0; i < fields.length;) {
        const first = fields[i++];
        const group = [first];
        if (first.condition) {
            // A write to the selector would change the value seen by later fields.
            while (group.at(-1).key !== first.condition.field && fields[i]?.condition?.field === first.condition.field) {
                group.push(fields[i++]);
            }
        }
        const cases = first.condition ? [...new Set(group.flatMap(f => operands(f.condition))), other] : [other];
        const ends = new Set();
        const positions = new Map(group.map(f => [f, new Set()]));
        for (const value of cases) {
            let offset = cursor;
            for (const field of group) {
                if (field.condition && !matches(field.condition, value)) continue;
                positions.get(field).add(offset);
                const width = fieldWidth(field);
                offset = width === undefined || offset === undefined ? undefined : offset + width;
            }
            ends.add(offset);
        }
        for (const [field, values] of positions) {
            const fixed = values.size === 1 ? [...values][0] : undefined;
            offsets.set(field, fixed === undefined ? "variable" : origin === undefined
                ? code("+" + hex(fixed)) : "after " + code(origin) + (fixed ? " + " + code(hex(fixed)) : ""));
        }
        if (ends.size === 1 && !ends.has(undefined)) {
            cursor = [...ends][0];
        } else if (!first.condition) {
            origin = first.key;
            cursor = 0;
        } else {
            // There may be no last emitted field to anchor the cursor.
            cursor = undefined;
        }
    }
    return { offsets, end: origin === undefined ? cursor : undefined };
}

function renderSchema(schema) {
    const { offsets, end } = layout(schema.fields);
    const { sizePrefix, sizeGuard } = schema;
    if (end !== undefined && sizeGuard !== undefined) {
        assert.equal(end, sizeGuard, "Static body layout disagrees with size guard for " + (schema.id ?? schema.fields[0]?.key));
    }
    const lines = [];
    if (sizePrefix) {
        lines.push("Before body offset zero: " + code(sizePrefix.type) + " size prefix (" + widths[sizePrefix.type] + " bytes), " +
            (sizePrefix.validate ? "checked against the body size." : "consumed without checking its value."), "");
    }
    const sizeLabel = "id" in schema ? "Encoded size excluding block signature" : "Encoded size";
    lines.push(sizeLabel + ": **" + measure(schemaWidth(schema)) + "**." +
        (sizeGuard === undefined ? "" : " Body size guard: " + measure(sizeGuard) + "."), "");
    if (!schema.fields.length) return [...lines, "Empty body.", ""];
    lines.push(...table(["Body offset or anchor", "Field", "Encoding", "Bytes when present", "Condition", "Disposable"],
        schema.fields.map(field => [
            offsets.get(field), code(field.key), encoding(field), measure(fieldWidth(field)), conditionText(field.condition),
            field.disposable ? "yes" : "—",
        ])));
    for (const field of schema.fields) {
        const word = bitfields(field);
        if (!word) continue;
        lines.push("**" + code(field.key) + "** " + (field.type === "array" ? "item" : "word") + " (least significant bit = 0)", "",
            ...table(["Bits (inclusive)", "Member", "Decoded value", "Disposable"], word.bits.map(bit => [
                bit.bit === undefined ? bit.startBit + "–" + bit.endBit : bit.bit,
                code(bit.key), bit.bit === undefined ? "unsigned integer" : "boolean", bit.disposable ? "yes" : "—",
            ])));
    }
    return lines;
}

function renderBinaryLayout() {
    let offset = 0;
    const blocks = metadata.blocks.map(block => {
        const start = offset;
        const width = schemaWidth(block);
        offset = offset === undefined || width === undefined ? undefined : offset + signature.length + width;
        return ["[" + code(block.id) + "](#" + blockAnchor(block.id) + ")", measure(start), measure(width)];
    });
    const checksum = metadata.byteSumChecksumAtEndType;
    return [
        "# Binary layout", "", "<!-- Generated by npm run docs:generate. Edit the catalog for layout changes. -->", "",
        "This is the physical layout of the [default PC catalog](" + catalog + "). See the [format guide](save-format.md) for meaning and compatibility.", "",
        "File size: " + measure(metadata.fileSize) + " bytes. Each block begins with " +
            code(JSON.stringify(metadata.blockStartSignature)) + " (" + signature.length + " bytes: " +
            [...signature].map(byte => byte.toString(16).padStart(2, "0")).join(" ") + ").",
        "The " + code(checksum) + " checksum starts at " + measure(metadata.fileSize - widths[checksum]) +
            ". It sums all preceding bytes. Padding after the last block is outside the block catalog.", "",
        "All multibyte values are little-endian. Offsets in the block index are absolute and point to signatures. Within a block or nested schema, offsets start at the body, after any signature and schema size prefix. Widths of nested records include their own size prefixes. Conditional rows show widths when present. An `after` anchor denotes the end of a field with a runtime-dependent length. `variable` indicates a value that cannot be fixed from the declarations. A size guard constrains successful consumption and adds no bytes.", "",
        "Boolean scalars decode zero as false and any nonzero word as true. `vec2` and `vec3` use consecutive float32 components. `packedVec2` and `packedVec3` use consecutive int16 components, with scaling documented by subsystem. Text and opaque values consume their entire capacity. Disposable values still occupy bytes and may affect interpretation.", "",
        "## Block index", "", ...table(["Block", "Signature offset", "Size excluding signature"], blocks),
        "## Nested schema index", "",
        ...Object.keys(metadata.schemas).map(name => "- " + schemaLink(name)), "",
        ...metadata.blocks.flatMap(block => [...title(blockAnchor(block.id), code(block.id)), ...renderSchema(block)]),
        ...Object.entries(metadata.schemas).flatMap(([name, schema]) => [...title(schemaAnchor(name), code(name)), ...renderSchema(schema)]),
    ].join("\n");
}

const scopes = [...metadata.blocks.map(block => [block.id, block]), ...Object.entries(metadata.schemas)];
const fields = new Map(scopes.flatMap(([scope, schema]) => schema.fields.flatMap(field => [
    [scope + "." + field.key, field],
    ...(bitfields(field)?.bits ?? []).map(bit => [scope + "." + field.key + "." + bit.key, bit]),
])));

function readEditorial(name) {
    return JSON.parse(readFileSync(new URL("evidence/" + name + ".json", docs), "utf8"));
}

function evidenceRows(records) {
    const known = new Map([...fields.keys()].map(key => [key, []]));
    for (const [id, record] of Object.entries(records)) {
        assert(record.fields.length && record.note.trim() && record.sources.length, "Incomplete evidence: " + id);
        assert.equal(new Set(record.fields).size, record.fields.length, "Duplicate field in " + id);
        for (const axis of axes) {
            const tags = record[axis] ?? [];
            assert(Array.isArray(tags) && tags.every(tag => codes.includes(tag)) &&
                new Set(tags).size === tags.length && (axis === "disposal" || tags.length), "Invalid " + axis + " for " + id);
        }
        for (const key of record.fields) {
            assert(known.has(key), "Stale evidence: " + id + " refers to " + key);
            known.get(key).push([id, record]);
        }
    }
    return new Map([...known].map(([key, entries]) => {
        assert(entries.length, "Missing evidence: " + key);
        const [, current] = entries.at(-1);
        const disposal = entries.findLast(([, record]) => record.disposal)?.[1].disposal ?? [];
        assert.equal(Boolean(disposal.length), Boolean(fields.get(key).disposable), "Disposal evidence differs from catalog: " + key);
        return [key, { physical: current.physical, semantic: current.semantic, disposal, refs: entries.map(([id]) => id) }];
    }));
}

function renderFieldEvidence() {
    const records = readEditorial("records");
    const { source: statSource, fields: stats } = readEditorial("stats");
    const rows = evidenceRows(records);
    function blockRows(block) {
        const reachable = new Set();
        function visit(name, schema) {
            if (reachable.has(name)) return;
            reachable.add(name);
            for (const field of schema.fields) {
                const reference = field.type === "struct" ? field.schema
                    : field.type === "array" && field.content.contentMode === "schema" ? field.content.schema : undefined;
                if (reference) visit(reference, metadata.schemas[reference]);
            }
        }
        visit(block.id, block);
        return [...rows].filter(([key]) => reachable.has(key.split(".")[0])).map(([, row]) => row);
    }
    const counts = (data, axis) => codes.map(tag => data.filter(row => row[axis].includes(tag)).length);
    const statFields = new Set(metadata.blocks.find(b => b.id === "block16-stats").fields
        .filter(f => ["float32", "int32", "bool32"].includes(f.type)).map(f => "block16-stats." + f.key));
    assert.equal(Object.keys(stats).length, statFields.size, "Stats source count differs from catalog");
    const statIds = new Set();
    for (const [key, stat] of Object.entries(stats)) {
        assert(statFields.has(key) && Number.isInteger(stat.id) && stat.symbol && Number.isInteger(stat.line) && stat.line > 0, "Invalid stats source: " + key);
        assert(!statIds.has(stat.id), "Duplicate stat ID: " + stat.id);
        statIds.add(stat.id);
    }
    const expectedStatIds = [
        ...Array.from({ length: 82 }, (_, i) => i),
        ...Array.from({ length: 223 }, (_, i) => 120 + i),
    ];
    assert(statIds.size === expectedStatIds.length && expectedStatIds.every(id => statIds.has(id)),
        "Stats source IDs must cover exactly 0–81 and 120–342");
    return [
        "# Field evidence", "", "<!-- Generated by npm run docs:generate. Edit evidence/records.json or evidence/stats.json to revise evidence. -->", "",
        "This index covers each field and bit member declared in the [catalog](" + catalog + "). Container declarations and bit members each count once. Referenced schemas are listed once, regardless of the number of uses. Prefixes, terminators, signatures, and the checksum are documented in the [binary layout](binary-layout.md) and [research findings](research-findings.md).", "",
        "- **A** — direct executable or compiled-script analysis, including disassembly and isolated emulation.",
        "- **R** — reconstructed code, type definitions, enums, or scripts.",
        "- **E** — empirical observations that support a specific claim about the field.",
        "- **W** — a claim in community documentation without identified independent confirmation for that detail.",
        "- **I** — a plausible inference that goes beyond direct observations or source names.",
        "- **U** — unknown or materially unresolved behavior.", "",
        "Labels can overlap. An observed byte count supports framing and says little about meaning. An enum name may be only nominal evidence. Reused or derived sources are discussed in the [source notes](research-findings.md#sources-and-method). Groups are ordered from general context to specific evidence. The last applicable group supplies the physical and semantic labels. The last group with disposal evidence supplies the disposal labels. A dash means the catalog does not mark the declaration disposable.", "",
        ...table(["Declarations", "Axis", ...codes], axes.map((axis, i) => [
            i ? "" : rows.size, axis, ...counts([...rows.values()], axis),
        ])),
        "## Coverage by block", "",
        "Counts include referenced schemas once per block. The overall total above counts each declaration once across the entire catalog. Columns list A/R/E/W/I/U counts in that order.", "",
        ...table(["Block", "Declarations", "Physical", "Semantic", "Disposal"], metadata.blocks.map(block => {
            const data = blockRows(block);
            return ["[" + code(block.id) + "](#evidence-" + block.id.toLowerCase() + ")", data.length,
                ...axes.map(axis => counts(data, axis).join(" / "))];
        })),
        "## Declaration index", "", ...scopes.map(([name]) => "- [" + code(name) + "](#evidence-" + name.toLowerCase() + ")"), "",
        ...scopes.flatMap(([name, schema]) => {
            const link = "binary-layout.md#" + ("id" in schema ? blockAnchor(name) : schemaAnchor(name));
            const body = [...rows].filter(([key]) => key.startsWith(name + "."));
            return [...title("evidence-" + name.toLowerCase(), code(name)), "[Physical layout](" + link + ")", "",
                ...(body.length ? table(["Declaration", "Physical", "Semantic", "Disposal", "Evidence"], body.map(([key, row]) => {
                    const stat = stats[key];
                    const alias = stat ? " · stat " + stat.id + " ([" + code(stat.symbol) + "](" + statSource + "#L" + stat.line + "))" : "";
                    return [code(key.slice(name.length + 1)) + alias, row.physical.join(" "), row.semantic.join(" "),
                        row.disposal.join(" ") || "—", row.refs.map(ref => "[" + ref + "](#" + ref + ")").join(", ")];
                })) : ["No field declarations. See [block framing](save-format.md#file-structure).", ""])];
        }),
        "## Evidence groups", "",
        ...Object.entries(records).flatMap(([id, record]) => [
            '<a id="' + id + '"></a>', "", "**" + id + ".** " + record.note, "",
            record.sources.map(({ label, url }) => "[" + label + "](" + url + ")").join(" · "), "",
        ]),
    ].join("\n");
}

const check = process.argv.includes("--check");
for (const [name, content] of [
    ["binary-layout.md", renderBinaryLayout()],
    ["field-evidence.md", renderFieldEvidence()],
]) {
    const target = new URL(name, docs);
    if (check) {
        assert.equal(readFileSync(target, "utf8") === content, true, name + " is stale. Run npm run docs:generate.");
    } else {
        writeFileSync(target, content);
    }
}
console.log("Documentation " + (check ? "is current" : "generated") + " for " + metadata.blocks.length + " blocks, " +
    Object.keys(metadata.schemas).length + " schemas, and " + fields.size + " declarations.");
