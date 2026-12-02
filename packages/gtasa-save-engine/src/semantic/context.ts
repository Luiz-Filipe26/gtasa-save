import type { Vec3 } from "../binary/types/parsedSave";
import type { GtaSave } from "../game/types/saveGame";
import { catalog } from "./internal/catalog";
import { pickupTypes, propertyTextKeys, weapons } from "./internal/domains";
import type { Rgba } from "./types/conversion";
import type { PickupMeaning, ReferenceResult } from "./types/interpretation";
import type { SemanticResult } from "./types/results";

type Player = GtaSave["block02-playersAndObjects"]["players"][number];
type SavedPickup = GtaSave["block06-pickups"]["pickups"][number];
type Pickup = Pick<SavedPickup, "pickupType" | "modelId" | "ammoOrMonetaryValue" | "currentAssetValue" | "assetIncomePerDay">
    & { flags: Pick<SavedPickup["flags"], "empty" | "propertyTextIndex"> };
type Blip = GtaSave["block09-radarBlips"]["blips"][number];
type Zones = GtaSave["block10-zones"];
type Zone = Zones["infoZones"][number];
type Population = Zones["popZones"][number];

export function resolveSelectedWeapon(player: { ped: Pick<Player["ped"], "weapons">; player: Pick<Player["player"], "chosenWeaponSlot"> }): ReferenceResult<Player["ped"]["weapons"][number]> {
    const record = player.ped.weapons[player.player.chosenWeaponSlot];
    return record === undefined ? { kind: "invalidReference" } : { kind: "resolved", value: { kind: "record", record } };
}

function resolveBlip(handle: number, blips: readonly Blip[]): ReferenceResult<Blip> {
    if (handle === 0 || handle === -1 || handle === 0xffffffff) return { kind: "resolved", value: { kind: "none" } };
    const record = blips[handle & 0xffff];
    if (record === undefined) return { kind: "invalidReference" };
    if ((handle >>> 16) !== record.generation || !record.properties.tracking) return { kind: "staleReference" };
    return { kind: "resolved", value: { kind: "record", record } };
}

export function resolvePlayerMarker(save: {
    "block00-simpleVars": Pick<GtaSave["block00-simpleVars"], "playerTargetMarkerHandle">;
    "block09-radarBlips": Pick<GtaSave["block09-radarBlips"], "blips">;
}): ReferenceResult<Blip> {
    return resolveBlip(save["block00-simpleVars"].playerTargetMarkerHandle, save["block09-radarBlips"].blips);
}

export function resolveGangAttackMarker(save: {
    "block23-gangWars": Pick<GtaSave["block23-gangWars"], "attackRadarBlipHandle">;
    "block09-radarBlips": Pick<GtaSave["block09-radarBlips"], "blips">;
}): ReferenceResult<Blip> {
    return resolveBlip(save["block23-gangWars"].attackRadarBlipHandle, save["block09-radarBlips"].blips);
}

function indexedReference<Value>(index: number, records: readonly Value[], absent?: number): ReferenceResult<Value> {
    if (index === absent) return { kind: "resolved", value: { kind: "none" } };
    const record = records[index];
    return record === undefined ? { kind: "invalidReference" } : { kind: "resolved", value: { kind: "record", record } };
}

export function resolveZonePopulation(zone: Pick<Zone, "zoneInfoIndex">, zones: Pick<Zones, "popZones">): ReferenceResult<Population> {
    return indexedReference(zone.zoneInfoIndex, zones.popZones);
}

export function resolveGangWarZones(save: {
    "block23-gangWars": Pick<GtaSave["block23-gangWars"], "zoneInfoIndex" | "navigationZoneIndex">;
    "block10-zones": Pick<Zones, "popZones" | "infoZones">;
}): { population: ReferenceResult<Population>; navigation: ReferenceResult<Zone> } {
    const war = save["block23-gangWars"];
    const zones = save["block10-zones"];
    return {
        population: indexedReference(war.zoneInfoIndex, zones.popZones, -1),
        navigation: indexedReference(war.navigationZoneIndex, zones.infoZones, -1),
    };
}

export function interpretRadarColor(blip: { color: number; properties: Pick<Blip["properties"], "bright" | "friendly"> }): SemanticResult<Rgba> {
    if (!Number.isInteger(blip.color) || blip.color < 0 || blip.color > 0xffffffff) return { kind: "invalidInput" };
    const { bright, friendly } = blip.properties;
    const red = 0xb4191dff;
    const blue = 0x1419c8ff;
    const cream = 0xe2c063ff;
    let rgba = blip.color;
    switch (blip.color) {
        case 0: case 5: rgba = bright ? red : 0x680f11ff; break;
        case 1: rgba = bright ? 0x36682cff : 0x26471fff; break;
        case 2: case 6: rgba = bright ? 0xaccbf1ff : blue; break;
        case 3: rgba = bright ? 0xe1e1e1ff : 0x969696ff; break;
        case 4: rgba = bright ? cream : 0x906210ff; break;
        case 7: rgba = friendly ? blue : red; break;
        case 8: rgba = cream; break;
    }
    return { kind: "resolved", value: {
        red: rgba >>> 24, green: (rgba >>> 16) & 255, blue: (rgba >>> 8) & 255, alpha: rgba & 255,
    } };
}

function cross(a: Vec3, b: Vec3): Vec3 {
    return { x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x };
}

function unit(vector: Vec3): Vec3 | undefined {
    const length = Math.hypot(vector.x, vector.y, vector.z);
    return !length || !Number.isFinite(length) ? undefined
        : { x: vector.x / length, y: vector.y / length, z: vector.z / length };
}

type ObjectState = GtaSave["block02-playersAndObjects"]["objects"][number]["state"];

export function interpretObjectOrientation(
    object: Pick<ObjectState, "rightVectorPacked" | "forwardVectorPacked">,
): SemanticResult<{ right: Vec3; forward: Vec3; up: Vec3 }> {
    const [rx, ry, rz] = object.rightVectorPacked;
    const [fx, fy, fz] = object.forwardVectorPacked;
    const forward = { x: fx / 127, y: fy / 127, z: fz / 127 };
    const up = unit(cross({ x: rx / 127, y: ry / 127, z: rz / 127 }, forward));
    if (!up) return { kind: "unknownValue" };
    const right = unit(cross(forward, up));
    if (!right) return { kind: "unknownValue" };
    return { kind: "resolved", value: { right, forward: cross(up, right), up } };
}

const weaponGrantTypes = new Set([2, 3, 4, 5, 15, 22]);

// These two model names are tested by the object-construction path.
const bonusModels = new Set(["bonus", "clothesp"]);

export function interpretPickup(pickup: Pickup): SemanticResult<PickupMeaning> {
    const { pickupType, ammoOrMonetaryValue: amount } = pickup;
    switch (pickupType) {
        case 0: return { kind: "resolved", value: { kind: "emptySlot" } };
        case 8: case 19: return { kind: "resolved", value: { kind: "money", amount } };
        case 16: return { kind: "resolved", value: { kind: "assetRevenue", balance: pickup.currentAssetValue,
            cap: amount, perDay: pickup.assetIncomePerDay } };
        case 17: return { kind: "resolved", value: { kind: "property", status: "locked",
            textKey: propertyTextKeys[pickup.flags.propertyTextIndex] } };
        case 18: return { kind: "resolved", value: { kind: "property", status: "forSale", price: amount,
            textKey: propertyTextKeys[pickup.flags.propertyTextIndex] } };
    }
    if (pickupTypes[pickupType] === undefined) return { kind: "unknownValue" };
    const model = catalog.models.get(pickup.modelId)?.[1].toLowerCase();
    if (model && bonusModels.has(model)) return { kind: "resolved", value: { kind: "bonus", code: amount } };
    if (weaponGrantTypes.has(pickupType)) {
        const candidates = catalog.weapons.get(pickup.modelId) ?? [];
        if (candidates.length === 1) {
            const weaponId = weapons.findIndex(([, technicalName]) => technicalName === candidates[0][1]);
            const weapon = weapons[weaponId];
            if (weaponId > 0 && weapon?.length === 3) {
                const source = amount !== 0 ? "stored" : pickup.flags.empty ? "empty" : "default";
                const ammunition = source === "stored" ? amount : source === "empty" ? 0 : weapon[2];
                return { kind: "resolved", value: { kind: "weapon", weaponId, ammunition, source } };
            }
            return { kind: "unknownValue" };
        }
        if (candidates.length > 1 || !model) return { kind: "unknownValue" };
    }
    return { kind: "resolved", value: { kind: "other", type: pickupTypes[pickupType] } };
}
