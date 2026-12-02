import { findAssociation, type Associations } from "./internal/associations";
import { catalog } from "./internal/catalog";
import { gangs, garageTypes, pedTypes, pickupTypes, populationTypes, radios, weapons, weaponSlots, weather, radarSprites, propertyTextKeys } from "./internal/domains";
import type { IdValue, IndexValue } from "./types/resolution";
import type { SemanticResult } from "./types/results";

type Lookup<Value> = (input: unknown) => SemanticResult<Value>;
type IndexLookup = (index: number) => SemanticResult<IndexValue>;
function named(names: Readonly<Record<number, string>>, specials: Readonly<Record<number, string>> = {}): Lookup<IdValue> {
    return input => {
        if (typeof input !== "number" || !Number.isSafeInteger(input)) return { kind: "invalidInput" };
        if (Object.hasOwn(specials, input)) return { kind: "resolved", value: { kind: "special", meaning: specials[input] } };
        const name = names[input];
        return name === undefined ? { kind: "unknownValue" } : { kind: "resolved", value: { kind: "named", id: input, name } };
    };
}

function resolveNumber<Value>(lookup: (id: number) => Value | undefined): (id: number) => SemanticResult<Value> {
    return id => {
        const value = lookup(id);
        return value === undefined ? { kind: "unknownValue" } : { kind: "resolved", value };
    };
}

function lookupNumber<Value>(lookup: (id: number) => Value | undefined): Lookup<Value> {
    const resolve = resolveNumber(lookup);
    return input => {
        if (typeof input !== "number" || !Number.isSafeInteger(input)) return { kind: "invalidInput" };
        return resolve(input);
    };
}

function model(specials: Readonly<Record<number, string>> = {}, section?: string): Lookup<IdValue> {
    const lookup = lookupNumber<IdValue>(id => {
        const entry = catalog.models.get(id);
        if (!entry || (section === "upgrade" ? !catalog.upgrades.has(id) : section !== undefined && entry[2] !== section)) return;
        const textKey = catalog.vehicleTextKeys.get(id);
        return { kind: "model", id, name: entry[1], section: entry[2], ...(textKey === undefined ? {} : { textKey }) };
    });
    return input => typeof input === "number" && Object.hasOwn(specials, input)
        ? { kind: "resolved", value: { kind: "special", meaning: specials[input] } }
        : lookup(input);
}

function clothing(extension: ".dff" | ".txd"): Lookup<IdValue> {
    const lookup = lookupNumber<IdValue>(hash => {
        const names = catalog.clothing.get(hash)?.filter(name => name.endsWith(extension));
        return names?.length ? { kind: "candidates", hash, names } : undefined;
    });
    return input => input === 0
        ? { kind: "resolved", value: { kind: "special", meaning: "No resource assigned" } }
        : lookup(input);
}

export function resolveTextKey(input: unknown): SemanticResult<IdValue> {
    if (typeof input !== "string" || !/^[\x20-\x7e]*$/.test(input)) return { kind: "invalidInput" };
    if (input === "") return { kind: "resolved", value: { kind: "special", meaning: "No text key" } };
    const text = catalog.labels.get(input.toUpperCase());
    return text === undefined ? { kind: "unknownValue" } : { kind: "resolved", value: { kind: "text", key: input, text } };
}

const vehicleColor = lookupNumber<IdValue>(id => {
    const color = catalog.colors[id];
    return color ? { kind: "color", id, rgb: { red: color[0], green: color[1], blue: color[2] } } : undefined;
});
const generatorColor: Lookup<IdValue> = input => input === -1
    ? { kind: "resolved", value: { kind: "special", meaning: "Use the vehicle's assigned colors" } }
    : vehicleColor(input);
const dff = clothing(".dff");
const txd = clothing(".txd");
const weatherId = named(weather, { [-1]: "Undefined weather" });
const town = named(["Countryside", "Los Santos", "San Fierro", "Las Venturas"]);
const progress = named(["Initial", "San Fierro transition", "Desert transition", "Las Venturas transition", "Story complete"]);
const modelId = model();
const generatorVehicle = model({ [-1]: "Choose a vehicle model" }, "cars");
const generatorModel: Lookup<IdValue> = value => {
    if (typeof value === "number" && Number.isInteger(value) && value < -1) {
        const result = generatorVehicle(-value);
        return result.kind === "resolved" && result.value.kind === "model"
            ? { kind: "resolved", value: { ...result.value, selection: "cached" } } : result;
    }
    return generatorVehicle(value);
};
const area = named(["Exterior", ...Array.from({ length: 18 }, (_, i) => `Interior area ${i + 1}`)], { [-1]: "No area" });
const savedObjectType = named({ 2: "Building", 3: "Object", 4: "Dummy" }, { 0: "No saved object" });
const propertyText: Lookup<IdValue> = value => {
    if (typeof value !== "number" || !Number.isInteger(value)) return { kind: "invalidInput" };
    const key = propertyTextKeys[value];
    return key === undefined ? { kind: "unknownValue" } : { kind: "resolved", value: { kind: "textKey", key } };
};

const weapon = named(weapons.map(([label]) => label));

const ids = {
    storedCarSchema: {
        modelId: model({ 0: "Empty stored-car slot" }, "cars"),
        mods: model({ [-1]: "No upgrade" }, "upgrade"), colors: vehicleColor,
        radioStation: named(radios),
        bombType: named(["None", "Timed", "Ignition", "Remote/sticky", "Timed armed", "Ignition armed"]),
    },
    carGenSchema: { modelId: generatorModel, colors: generatorColor,
        carsToGenerate: named({}, { 65535: "Unlimited generations" }), vehicleHandle: named({}, { [-1]: "No active vehicle" }) },
    playerPedSchema: { pedType: named(pedTypes, { 4294967295: "No pedestrian type" }), modelId: modelId },
    objectSchema: { modelId },
    pickupSchema: { pickupType: named(pickupTypes, { 0: "Unused pickup slot" }), modelId, "flags.propertyTextIndex": propertyText },
    scriptBrainModelBindingSchema: { modelId },
    scriptBrainSchema: { brainType: named({ 0: "Numeric model binding", 1: "Numeric model binding", 3: "Named script", 5: "Named script" }, { [-1]: "Unused script brain" }) },
    staticReplacementSchema: { type: savedObjectType, newModelId: modelId, oldModelId: modelId },
    invisibleObjectSchema: { type: savedObjectType },
    attachedAnimationGroupSchema: { modelId },
    saveGarageSchema: { garageType: named(garageTypes), originalType: named(garageTypes),
        doorState: named(["Closed", "Open", "Closing", "Opening", "Waiting for player to exit", "Closed after dropping car"]) },
    weaponSchema: { weaponType: weapon, state: named(["Ready", "Firing", "Reloading", "Out of ammo", "Melee contact"]) },
    gangInfoSchema: { weaponTypes: weapon, pedGroupOverride: named({}, { [-1]: "Normal gang pedestrian selection" }) },
    pedStateSchema: { areaCode: area, currentWeaponSlot: named(weaponSlots), createdBy: named(["Unknown producer", "Game", "Mission", "Game mission"]),
        fightingStyle: named({ 4: "Standard", 5: "Boxing", 6: "Kung fu", 7: "Knee and head", 15: "Grab and kick", 16: "Elbows" }) },
    playerStateSchema: {
        chosenWeaponSlot: named(weaponSlots),
        torsoModel: dff, headModel: dff, handsModel: dff, legsModel: dff, feetModel: dff, chainModel: dff,
        watchModel: dff, shadesModel: dff, hatModel: dff, specialModel: dff,
        torsoTexture: txd, headTexture: txd, legsTexture: txd, feetTexture: txd, chainTexture: txd,
        watchTexture: txd, shadesTexture: txd, hatTexture: txd, specialTexture: txd,
        upperLeftArmTattoo: txd, lowerLeftArmTattoo: txd, upperRightArmTattoo: txd, lowerRightArmTattoo: txd,
        backTattoo: txd, leftChestTattoo: txd, rightChestTattoo: txd, stomachTattoo: txd, lowerBackTattoo: txd,
    },
    zoneInfoSchema: { zoneGxtKey: resolveTextKey, zoneType: named(["Navigation", "Local navigation", "Info", "Map"]), islandId: town },
    objectStateSchema: {
        objectType: named(["Unknown", "Game", "Mission", "Temporary", "Cutscene", "Decoration", "Mission 2"]),
        collisionDamageEffect: named({ 0: "None", 1: "Change model", 20: "Smash", 21: "Change then smash",
            200: "Breakable", 202: "Breakable, removed permanently" }),
        specialCollisionResponse: named(["None", "Lamp post", "Small box", "Big box", "Fence", "Grenade", "Swing door",
            "Lock door", "Hanging", "Pool ball"]),
    },
    zonePopulationSchema: {
        "populationAndRadar.populationType": named(populationTypes),
        "populationAndRadar.radarMode": named(["No overlay", "Steady overlay", "Pulsing overlay"]),
    },
    blipSchema: {
        iconId: named(radarSprites),
        "properties.blipType": named(["None", "Car", "Pedestrian", "Object", "Coordinate", "Contact point",
            "Spotlight", "Pickup", "Airstrip"]),
        "properties.displayMode": named(["Neither", "Marker only", "Blip only", "Both"]),
        "properties.appearance": named(["Friend", "Threat", "Unknown appearance"]),
    },
    restartLocationSchema: { minimumCityProgressStage: progress },
    setPieceSchema: { type: named(["None", "2 slow cars", "1 fast car", "1 medium car", "1 pedestrian", "2 pedestrians",
        "2 fast cars before hit", "2 fast cars", "2 medium cars"]) },
    "block00-simpleVars": { previousWeatherId: weatherId, currentWeatherId: weatherId, forcedWeatherId: named(weather, { [-1]: "No weather forced" }),
        extraColorWeatherId: weatherId, currentTown: town, currentInterior: area,
        currentWaterConfig: named(["Default water", "Alternate water"]),
        missionPackId: named({}, { 0: "Main game" }),
        versionId: named({ 0x35da8175: "Original 1.00 identifier", 0xfd148df6: "2.00 identifier", 0x65f3e583: "Modified 1.00 identifier" }) },
    "block01-script": { blockedVehicleModelIds: model({ [-1]: "Unused slot" }, "cars") },
    "block04-gameLogic": { gameState: named(["Playing", "Wasted", "Busted", "Mission failed", "Mission passed"]) },
    "block10-zones": { currentTown: town },
    "block15-playerInfo": { playerState: named(["Playing", "Died", "Arrested", "Failed mission", "Left game"]) },
    "block16-stats": { mostFavoriteRadioStation: named(radios, { [-1]: "No station" }), lastMissionPassedKey: resolveTextKey, cityProgressStage: progress,
        missionAttempts: named({}, { [-1]: "Mission passed" }) },
    radioProgressSnapshotSchema: { cityProgressStage: progress },
    "block23-gangWars": { primaryEnemyGangId: named(gangs), secondaryEnemyGangId: named(gangs),
        offensiveStage: named(["Not in war", "Before wave 1", "Wave 1", "Before wave 2", "Wave 2", "Before wave 3", "Wave 3"]),
        defensiveStage: named(["No attack", "Attack notified", "Player arrived"]) },
} satisfies Associations<Lookup<IdValue>>;

function indexName(names: readonly string[]): IndexLookup {
    return resolveNumber(index => {
        const name = names[index];
        return name === undefined ? undefined : { kind: "named", id: index, name };
    });
}

const indexes = {
    storedCarSchema: { colors: indexName(["Primary", "Secondary", "Tertiary", "Quaternary"]) },
    carGenSchema: { colors: indexName(["Primary", "Secondary"]) },
    pedStateSchema: { weapons: indexName(weaponSlots) },
    zonePopulationSchema: { gangDensities: indexName(gangs) },
    "block11-gangs": { gangs: indexName(gangs) },
    "block19-pedRelationships": { relationshipsByPedType: indexName(pedTypes) },
    "block16-stats": {
        pedKillsByType: indexName(pedTypes),
        radioStationListenTimes: indexName(radios),
        missionAttempts: resolveNumber<IndexValue>(index => {
            const mission = catalog.missions[index];
            return mission
                ? { kind: "missionSlot", index, scriptOffset: mission[0], scriptNameCandidate: mission[1] ?? undefined }
                : undefined;
        }),
    },
    "block20-tags": { tagAlphas: resolveNumber<IndexValue>(index => {
        const tag = catalog.tags[index];
        return tag ? { kind: "tag", modelId: tag[0], position: { x: tag[1], y: tag[2], z: tag[3] }, order: "classicPc" } : undefined;
    }) },
    "block22-shopping": { itemsPurchased: resolveNumber<IndexValue>(index => {
        const row = catalog.purchases[index];
        return row ? { kind: "purchase", section: row[0], name: row[1], textKey: row[2] } : undefined;
    }) },
    "block10-zones": { mapFogArray: (index) => {
        if (index >= 100) return { kind: "unknownValue" };
        const column = Math.floor(index / 10);
        const row = index % 10;
        const minX = -3000 + column * 600;
        const maxY = 3000 - row * 600;
        return { kind: "resolved", value: { kind: "sector", column, row, minX, minY: maxY - 600, maxX: minX + 600, maxY } };
    } },
} satisfies Associations<IndexLookup, "index">;

export function hasIdResolver(schema: string, field: string): boolean {
    return findAssociation<Lookup<IdValue>>(ids, schema, field) !== undefined;
}

export function resolveId(schema: string, field: string, value: unknown): SemanticResult<IdValue> {
    return findAssociation<Lookup<IdValue>>(ids, schema, field)?.(value) ?? { kind: "noResolver" };
}

export function hasIndexResolver(schema: string, field: string): boolean {
    return findAssociation<IndexLookup>(indexes, schema, field) !== undefined;
}

export function resolveIndex(schema: string, field: string, index: number): SemanticResult<IndexValue> {
    const lookup = findAssociation<IndexLookup>(indexes, schema, field);
    if (!lookup) return { kind: "noResolver" };
    if (!Number.isSafeInteger(index) || index < 0) return { kind: "invalidInput" };
    return lookup(index);
}
