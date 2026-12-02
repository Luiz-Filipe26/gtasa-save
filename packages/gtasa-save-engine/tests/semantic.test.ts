import { describe, expect, expectTypeOf, test } from "vitest";
import {
    convert,
    hasConversion,
    hasIdResolver,
    hasIndexResolver,
    interpretPickup,
    interpretObjectOrientation,
    interpretRadarColor,
    resolveId,
    resolveIndex,
    resolveTextKey,
    resolveSelectedWeapon,
    resolvePlayerMarker,
    resolveGangAttackMarker,
    resolveGangWarZones,
    resolveZonePopulation,
} from "gtasa-save-engine/semantic";

describe("semantic discovery and resolution", () => {
    test("distinguishes missing associations, invalid input, unknown values and sentinels", () => {
        expect(hasIdResolver("storedCarSchema", "modelId")).toBe(true);
        expect(hasIdResolver("__proto__", "toString")).toBe(false);
        expect(resolveId("storedCarSchema", "coords", 1)).toEqual({ kind: "noResolver" });
        expect(resolveId("storedCarSchema", "modelId", "411")).toEqual({ kind: "invalidInput" });
        expect(resolveId("storedCarSchema", "modelId", 999)).toEqual({ kind: "unknownValue" });
        expect(resolveId("storedCarSchema", "modelId", 0)).toEqual({ kind: "resolved", value: {
            kind: "special", meaning: "Empty stored-car slot",
        } });
        expect(resolveId("storedCarSchema", "modelId", 411)).toEqual({ kind: "resolved", value: {
            kind: "model", id: 411, name: "infernus", section: "cars", textKey: "INFERNU",
        } });
        expect(resolveId("carGenSchema", "modelId", -411)).toMatchObject({
            kind: "resolved", value: { kind: "model", id: 411, selection: "cached" },
        });
        expect(resolveId("storedCarSchema", "mods", 355)).toEqual({ kind: "unknownValue" });
        expect(resolveId("storedCarSchema", "mods", 1000)).toMatchObject({ kind: "resolved" });
    });

    test("resolves value and index independently on a shared attribute", () => {
        expect(hasIndexResolver("storedCarSchema", "colors")).toBe(true);
        expect(hasIdResolver("storedCarSchema", "colors")).toBe(true);
        expect(resolveId("storedCarSchema", "colors", 0)).toEqual({
            kind: "resolved", value: { kind: "color", id: 0, rgb: { red: 0, green: 0, blue: 0 } },
        });
        expect(resolveId("storedCarSchema", "colors", 98)).toEqual({
            kind: "resolved", value: { kind: "color", id: 98, rgb: { red: 77, green: 132, blue: 149 } },
        });
        expect(resolveId("storedCarSchema", "colors", 127)).toEqual({ kind: "unknownValue" });
        expect(resolveIndex("storedCarSchema", "colors", 0)).toMatchObject({ kind: "resolved", value: { name: "Primary" } });
        expect(resolveIndex("storedCarSchema", "colors", -1)).toEqual({ kind: "invalidInput" });
        expect(resolveIndex("storedCarSchema", "colors", 4)).toEqual({ kind: "unknownValue" });
    });

    test("resolves typed names, model hashes, localization keys and physical array identities", () => {
        expect(resolveId("playerStateSchema", "upperLeftArmTattoo", 0xb148505d)).toEqual({
            kind: "resolved", value: { kind: "candidates", hash: 0xb148505d, names: ["4weed.txd"] },
        });
        expect(resolveId("zoneInfoSchema", "zoneGxtKey", "sunma")).toMatchObject({
            kind: "resolved", value: { kind: "text", text: "Bayside Marina" },
        });
        expect(resolveId("pickupSchema", "flags.propertyTextIndex", 1)).toMatchObject({
            kind: "resolved", value: { kind: "textKey", key: "PROP_3" },
        });
        expect(resolveId("blipSchema", "iconId", 41)).toMatchObject({ kind: "resolved", value: { name: "Waypoint" } });
        expect(resolveIndex("block10-zones", "mapFogArray", 29)).toEqual({ kind: "resolved", value: {
            kind: "sector", column: 2, row: 9, minX: -1800, minY: -3000, maxX: -1200, maxY: -2400,
        } });
        expect(resolveIndex("block16-stats", "missionAttempts", 0)).toMatchObject({
            kind: "resolved", value: { kind: "missionSlot", scriptOffset: 194146, scriptNameCandidate: "INITIAL" },
        });
        expect(resolveIndex("block20-tags", "tagAlphas", 0)).toMatchObject({
            kind: "resolved", value: { kind: "tag", order: "classicPc", position: { x: 1549.890625, y: -1714.523438, z: 15.1015625 } },
        });
        expect(resolveIndex("block22-shopping", "itemsPurchased", 0)).toMatchObject({
            kind: "resolved", value: { kind: "purchase", section: "CarMods", textKey: "BMBLBS" },
        });
    });

    test("resolves only the reference labels required by the public operations", () => {
        expect(resolveId("block16-stats", "lastMissionPassedKey", "SWEET_1")).toEqual({
            kind: "resolved", value: { kind: "text", key: "SWEET_1", text: "Tagging up Turf" },
        });
        expect(resolveTextKey("RACE24")).toMatchObject({ kind: "resolved", value: { text: "Heli Hell" } });
        expect(resolveTextKey("BMBLBS")).toMatchObject({ kind: "resolved", value: { text: "Fury Scoop" } });
        expect(resolveId("carGenSchema", "modelId", 586)).toMatchObject({
            kind: "resolved", value: { name: "wayfarer", textKey: "WAYFARE" },
        });
        expect(resolveTextKey("WAYFARE")).toMatchObject({ kind: "resolved", value: { text: "Wayfarer" } });
        for (const key of ["THEMAP", "ARTICT1", "RUSLOW", "PROP_3", "ITBEG"]) {
            expect(resolveTextKey(key)).toEqual({ kind: "unknownValue" });
        }
        expect(resolveTextKey("")).toMatchObject({ kind: "resolved", value: { kind: "special" } });
        expect(resolveTextKey("MART\x01")).toEqual({ kind: "invalidInput" });
    });

    test("resolves classic tag slots through the end of the saved array", () => {
        expect(resolveIndex("block20-tags", "tagAlphas", 99)).toEqual({
            kind: "resolved", value: { kind: "tag", modelId: 1529, position: { x: 583.4609375, y: -1502.109375, z: 16 }, order: "classicPc" },
        });
        expect(resolveIndex("block20-tags", "tagAlphas", 100)).toEqual({ kind: "unknownValue" });
    });

    test("exposes one signature per operation without catalog or language settings", () => {
        expectTypeOf<typeof resolveId>().parameters.toEqualTypeOf<[string, string, unknown]>();
        expectTypeOf<typeof resolveIndex>().parameters.toEqualTypeOf<[string, string, number]>();
        expectTypeOf<typeof resolveTextKey>().parameters.toEqualTypeOf<[unknown]>();
        expectTypeOf<typeof interpretPickup>().parameters.toEqualTypeOf<[Parameters<typeof interpretPickup>[0]]>();
    });
});

describe("simple conversions", () => {
    test("discovers scale by association, orientation and channel encodings", () => {
        expect(hasConversion("pickupSchema", "coordsPacked")).toBe(true);
        expect(convert("pickupSchema", "modelId", 355)).toEqual({ kind: "noResolver" });
        expect(convert("pickupSchema", "coordsPacked", { x: 8, y: -24, z: 4 })).toEqual({
            kind: "resolved", value: { x: 1, y: -3, z: 0.5 },
        });
        expect(convert("setPieceSchema", "spawnCoord1Packed", { x: 8, y: -24 })).toEqual({
            kind: "resolved", value: { x: 2, y: -6 },
        });
        expect(convert("objectStateSchema", "rightVectorPacked", [127, -127, 0])).toEqual({
            kind: "resolved", value: { x: 1, y: -1, z: 0 },
        });
        expect(convert("pickupSchema", "coordsPacked", { x: 8, y: 0 })).toEqual({ kind: "invalidInput" });
        expect(convert("carGenSchema", "headingPacked", 64)).toEqual({ kind: "resolved", value: 90 });
        expect(convert("user3dMarkerSchema", "green", 0x12345678)).toEqual({ kind: "resolved", value: 0x78 });
        expect(convert("zonePopulationSchema", "rgbaColor", [1, 2, 3, 4])).toEqual({
            kind: "resolved", value: { red: 1, green: 2, blue: 3, alpha: 4 },
        });
    });

    test("decodes the supported title glyphs and preserves unidentified mask bits", () => {
        expect(convert("block00-simpleVars", "saveNameGxt", "50a2726500".padEnd(200, "f"))).toEqual({
            kind: "resolved", value: "Píre",
        });
        expect(convert("block00-simpleVars", "saveNameGxt", "d000".padEnd(200, "0"))).toEqual({ kind: "unknownValue" });
        expect(convert("storedCarSchema", "handlingFlags", 0x80000001)).toEqual({
            kind: "resolved", value: { names: ["1G boost"], remainingBits: 0x80000000 },
        });
        expect(convert("block20-tags", "tagAlphas", 228)).toEqual({ kind: "resolved", value: false });
        expect(convert("block20-tags", "tagAlphas", 229)).toEqual({ kind: "resolved", value: true });
    });
});

describe("record and save interpretations", () => {
    const pickup = { modelId: 355, pickupType: 15, ammoOrMonetaryValue: 0, currentAssetValue: 3.5,
        assetIncomePerDay: 400, flags: { empty: false, propertyTextIndex: 1 } };

    test("interprets picked values by type, model and ammunition flags", () => {
        expect(interpretPickup(pickup)).toEqual({ kind: "resolved", value: {
            kind: "weapon", weaponId: 30, ammunition: 80, source: "default",
        } });
        expect(interpretPickup({ ...pickup, flags: { ...pickup.flags, empty: true } })).toMatchObject({
            kind: "resolved", value: { kind: "weapon", ammunition: 0, source: "empty" },
        });
        expect(interpretPickup({ ...pickup, ammoOrMonetaryValue: 120 })).toMatchObject({
            kind: "resolved", value: { kind: "weapon", ammunition: 120, source: "stored" },
        });
        expect(interpretPickup({ ...pickup, modelId: 1242 })).toMatchObject({ kind: "resolved", value: { kind: "other" } });
        expect(interpretPickup({ ...pickup, modelId: 99999 })).toEqual({ kind: "unknownValue" });
        expect(interpretPickup({ ...pickup, pickupType: 0 })).toMatchObject({ kind: "resolved", value: { kind: "emptySlot" } });
        expect(interpretPickup({ ...pickup, pickupType: 16, ammoOrMonetaryValue: 500 })).toEqual({
            kind: "resolved", value: { kind: "assetRevenue", balance: 3.5, cap: 500, perDay: 400 },
        });
        expect(interpretPickup({ ...pickup, pickupType: 17 })).toEqual({
            kind: "resolved", value: { kind: "property", status: "locked", textKey: "PROP_3" },
        });
        expect(interpretPickup({ ...pickup, pickupType: 18, ammoOrMonetaryValue: 20_000 })).toEqual({
            kind: "resolved", value: { kind: "property", status: "forSale", price: 20_000, textKey: "PROP_3" },
        });
        expect(interpretPickup({ ...pickup, pickupType: 19, ammoOrMonetaryValue: 20 })).toMatchObject({
            kind: "resolved", value: { kind: "money", amount: 20 },
        });
    });

    test("uses HUD colors for radar codes and preserves the channels of a direct word", () => {
        expect(interpretRadarColor({ color: 7, properties: { bright: false, friendly: true } }))
            .toEqual({ kind: "resolved", value: { red: 20, green: 25, blue: 200, alpha: 255 } });
        expect(interpretRadarColor({ color: 0, properties: { bright: true, friendly: false } }))
            .toEqual({ kind: "resolved", value: { red: 180, green: 25, blue: 29, alpha: 255 } });
        expect(interpretRadarColor({ color: 0x33221199, properties: { bright: true, friendly: true } }))
            .toEqual({ kind: "resolved", value: { red: 51, green: 34, blue: 17, alpha: 153 } });
    });

    test("reconstructs a basis from the two stored directions and reports degeneracy", () => {
        expect(interpretObjectOrientation({ rightVectorPacked: [127, 0, 0], forwardVectorPacked: [0, 127, 0] }))
            .toEqual({ kind: "resolved", value: {
                right: { x: 1, y: 0, z: 0 }, forward: { x: 0, y: 1, z: 0 }, up: { x: 0, y: 0, z: 1 },
            } });
        expect(interpretObjectOrientation({ rightVectorPacked: [127, 0, 0], forwardVectorPacked: [1, 0, 0] }))
            .toEqual({ kind: "unknownValue" });
    });

    test("resolves the chosen weapon from the saved inventory", () => {
        const weapon = { weaponType: 30, totalAmmo: 100, ammoInClip: 20 };
        const value = { ped: { weapons: [weapon] }, player: { chosenWeaponSlot: 0 } };
        expect(resolveSelectedWeapon(value)).toEqual({ kind: "resolved", value: { kind: "record", record: weapon } });
        expect(resolveSelectedWeapon({ ...value, player: { chosenWeaponSlot: 13 } })).toEqual({ kind: "invalidReference" });
    });
    test("distinguishes absent, out-of-range and stale marker references", () => {
        const blip = {
            color: 8, entityHandle: 0, position: { x: 3, y: 2, z: 1 }, generation: 2,
            sphereRadius: 0, iconSize: 1, entryExitIndexPlusOne: 0, iconId: 41,
            properties: {
                bright: false, tracking: true, shortRange: false, friendly: false, remain: false, fade: false,
                coordinateAppearance: 0, displayMode: 0, blipType: 4, appearance: 0,
            },
        };
        const radar = { "block09-radarBlips": { blips: [blip] } };
        expect(resolvePlayerMarker({ ...radar, "block00-simpleVars": { playerTargetMarkerHandle: 0x20000 } }))
            .toEqual({ kind: "resolved", value: { kind: "record", record: blip } });
        expect(resolvePlayerMarker({ ...radar, "block00-simpleVars": { playerTargetMarkerHandle: 0x10000 } }))
            .toEqual({ kind: "staleReference" });
        expect(resolveGangAttackMarker({ ...radar, "block23-gangWars": { attackRadarBlipHandle: 0x20003 } }))
            .toEqual({ kind: "invalidReference" });
        expect(resolveGangAttackMarker({ ...radar, "block23-gangWars": { attackRadarBlipHandle: 0 } }))
            .toEqual({ kind: "resolved", value: { kind: "none" } });
    });

    test("distinguishes the population and navigation arrays and their absence conventions", () => {
        const population = {
            gangDensities: Array<number>(10).fill(0), dealerDensity: 0, rgbaColor: [1, 2, 3, 4],
            populationAndRadar: { populationType: 0, radarMode: 0, noPolice: false },
            pedPopulation: { allowedRaceMask: 0, unknownHighBits: 0 },
        };
        const zone = { zoneName: "Z", zoneGxtKey: "", coordsMin: [0, 0, 0], coordsMax: [1, 1, 1],
            zoneInfoIndex: 0, zoneType: 0, islandId: 0 };
        const zones = { popZones: [population], infoZones: [zone] };
        expect(resolveZonePopulation(zone, zones)).toEqual({ kind: "resolved", value: { kind: "record", record: population } });
        expect(resolveZonePopulation({ zoneInfoIndex: -1 }, zones)).toEqual({ kind: "invalidReference" });
        expect(resolveGangWarZones({ "block10-zones": zones,
            "block23-gangWars": { zoneInfoIndex: -1, navigationZoneIndex: 0 } })).toEqual({
            population: { kind: "resolved", value: { kind: "none" } },
            navigation: { kind: "resolved", value: { kind: "record", record: zone } },
        });
    });

});
