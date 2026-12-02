import { expect, test } from "vitest";
import * as engine from "gtasa-save-engine";
import * as semantic from "gtasa-save-engine/semantic";
import { parse as parseBinary } from "../src/binary/parser";
import { catalog, bytes } from "./fixtures";

test("keeps the two runtime entry points explicit", () => {
    expect(Object.keys(engine).sort()).toEqual(["Metadata", "parse", "saveMetadata", "serialize"]);
    expect(Object.keys(engine.Metadata).sort()).toEqual(["ConditionMode", "INTEGER_SIZES", "PRIMITIVE_SIZES"]);
    expect(engine.Metadata.INTEGER_SIZES.uint32).toBe(4);
    expect(Object.keys(semantic).sort()).toEqual([
        "convert", "hasConversion", "hasIdResolver", "hasIndexResolver", "interpretObjectOrientation",
        "interpretPickup", "interpretRadarColor", "resolveGangAttackMarker", "resolveGangWarZones",
        "resolveId", "resolveIndex", "resolvePlayerMarker", "resolveSelectedWeapon", "resolveTextKey", "resolveZonePopulation",
    ]);
});

test("uses the public catalog while accepting synthetic metadata internally", () => {
    const metadata = catalog([{ key: "value", type: "uint8" }], {});
    const raw = bytes(0x42, 7);
    expect(parseBinary(raw, { metadata })).toEqual({ sample: { value: 7 } });

    const options = { mode: "concise", metadata } as const;
    expect(() => engine.parse(raw, options)).toThrow(/Invalid file size/);
});
