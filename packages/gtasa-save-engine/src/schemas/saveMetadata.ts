import type { InferSave } from "../types/inferSave";
import type { BlockDef, SaveMetadata, ScanBlockDef } from "../types/metadata";

export const saveMetadata = {
    blockStartSignature: "BLOCK",
    schemas: {
        storedCarSchema: {
            orderType: "sequence",
            fields: [
                { key: "coords", type: "vec3" },
                { key: "handlingFlags", type: "uint32" },
                {
                    key: "carFlags",
                    type: "flags",
                    size: 1,
                    bits: {
                        bulletproof: 0,
                        fireproof: 1,
                        explosionProof: 2,
                        collisionProof: 3,
                        meleeProof: 4,
                        bassBoost: 5,
                        hydraulics: 6,
                        nitrousFlag: 7,
                    },
                },
                { key: "unknown1", type: "uint8" },
                { key: "modelId", type: "uint16" },
                {
                    key: "mods",
                    type: "array",
                    content: { contentMode: "primitive", elementType: "uint16" },
                    size: { sizeMode: "fixed", count: 15 },
                },
                {
                    key: "colors",
                    type: "array",
                    content: { contentMode: "primitive", elementType: "uint8" },
                    size: { sizeMode: "fixed", count: 4 },
                },
                { key: "radioStation", type: "uint8" },
                {
                    key: "variation",
                    type: "array",
                    content: { contentMode: "primitive", elementType: "uint8" },
                    size: { sizeMode: "fixed", count: 2 },
                },
                { key: "bombType", type: "uint8" },
                { key: "paintjob", type: "uint8" },
                { key: "nitrousCount", type: "uint8" },
                {
                    key: "vectorRotation",
                    type: "array",
                    content: { contentMode: "primitive", elementType: "uint8" },
                    size: { sizeMode: "fixed", count: 3 },
                },
                { key: "_align1", type: "skip", length: 1 },
            ],
        },
        saveGarageSchema: {
            orderType: "sequence",
            fields: [
                { key: "garageType", type: "uint8" },
                {
                    key: "doorFlags",
                    type: "flags",
                    size: 2,
                    bits: {
                        isDoorOpen: 0,
                        usedModShop: 8,
                        inactiveDoor: 9,
                        usedPayNSpray: 10,
                        smallDoor: 11,
                        upAndInDoor: 12,
                        cameraFollowsPlayer: 13,
                        isDoorClosed: 14,
                        girlfriendPnS: 15,
                    },
                },
                { key: "_align1", type: "skip", length: 1 },
                { key: "llX", type: "float32" },
                { key: "llY", type: "float32" },
                { key: "zFloor", type: "float32" },
                { key: "forwardDir", type: "vec2" },
                { key: "rightDir", type: "vec2" },
                { key: "zCeiling", type: "float32" },
                { key: "width", type: "float32" },
                { key: "depth", type: "float32" },
                { key: "minX", type: "float32" },
                { key: "maxX", type: "float32" },
                { key: "minY", type: "float32" },
                { key: "maxY", type: "float32" },
                { key: "doorState", type: "float32" },
                { key: "doorTimer", type: "uint32" },
                { key: "garageName", type: "char", length: 8 },
                { key: "originalType", type: "uint16" },
                { key: "_align2", type: "skip", length: 2 },
            ],
        },
        externalScriptTriggerSchema: {
            orderType: "sequence",
            fields: [
                { key: "indexInScript", type: "uint16" },
                { key: "attachType", type: "uint8" },
                { key: "triggerType", type: "uint8" },
                { key: "status", type: "uint32" },
                { key: "radius", type: "float32" },
                { key: "modelId", type: "uint16" },
                { key: "initChance", type: "uint16" },
                { key: "unknown1", type: "uint32" },
            ],
        },
        staticReplacementSchema: {
            orderType: "sequence",
            fields: [
                { key: "type", type: "uint32" },
                { key: "handle", type: "uint32" },
                { key: "newModelId", type: "uint32" },
                { key: "oldModelId", type: "uint32" },
            ],
        },
        invisibleObjectSchema: {
            orderType: "sequence",
            fields: [
                { key: "type", type: "uint32" },
                { key: "handle", type: "uint32" },
            ],
        },
        lodAssignmentSchema: {
            orderType: "sequence",
            fields: [
                { key: "handle", type: "uint32" },
                { key: "lodHandle", type: "uint32" },
            ],
        },
        scriptAssignmentSchema: {
            orderType: "sequence",
            fields: [
                { key: "modelId", type: "uint32" },
                { key: "scriptHandle", type: "char", length: 8 },
                { key: "unknown1", type: "uint32" },
                { key: "unknown2", type: "uint32" },
            ],
        },
        threadSchema: {
            orderType: "sequence",
            fields: [
                { key: "handle", type: "uint16" },

                // --- Thread Memory Dump Starts Here (0x02 to 0xE1) ---
                { key: "nextPointer", type: "uint32" },
                { key: "previousPointer", type: "uint32" },
                { key: "threadName", type: "char", length: 8 },
                { key: "absoluteBaseAddress", type: "uint32" },
                { key: "absoluteIP", type: "uint32" },
                {
                    key: "absoluteReturnStack",
                    type: "array",
                    content: { contentMode: "primitive", elementType: "uint32" },
                    size: { sizeMode: "fixed", count: 8 },
                },
                { key: "stackPointer", type: "uint16" },
                { key: "_align1", type: "skip", length: 2 },
                {
                    key: "localVariables",
                    type: "array",
                    content: { contentMode: "primitive", elementType: "uint32" },
                    size: { sizeMode: "fixed", count: 32 },
                },
                {
                    key: "localTimers",
                    type: "array",
                    content: { contentMode: "primitive", elementType: "uint32" },
                    size: { sizeMode: "fixed", count: 2 },
                },
                { key: "isActive", type: "bool8" },
                { key: "ifStatementResult", type: "bool8" },
                { key: "usesMissionCleanup", type: "bool8" },
                { key: "isExternal", type: "bool8" },
                { key: "overridesTextBox", type: "bool8" },
                { key: "externalScriptAttachType", type: "uint8" },
                { key: "_align2", type: "skip", length: 2 },
                { key: "wakeupTime", type: "uint32" },
                { key: "ifCheckResult", type: "uint16" },
                { key: "notFlag", type: "bool8" },
                { key: "isWastedBustedCheckActive", type: "bool8" },
                { key: "isWastedBusted", type: "bool8" },
                { key: "_align3", type: "skip", length: 3 },
                { key: "skipScenePos", type: "uint32" },
                { key: "isMission", type: "bool8" },
                { key: "_align4", type: "skip", length: 3 },
                // --- Thread Memory Dump Ends Here ---

                // --- Relative Addresses Starts Here (0xE2) ---
                { key: "relativeIP", type: "uint32" },
                {
                    key: "relativeReturnStack",
                    type: "array",
                    content: { contentMode: "primitive", elementType: "uint32" },
                    size: { sizeMode: "fixed", count: 8 },
                },
            ],
        },
        weaponSchema: {
            orderType: "sequence",
            fields: [
                { key: "weaponType", type: "uint32" },
                { key: "state", type: "uint32" },
                { key: "ammoInClip", type: "uint32" },
                { key: "totalAmmo", type: "uint32" },
                { key: "shotsFired", type: "uint32" },
                {
                    key: "unknownBytes",
                    type: "array",
                    content: { contentMode: "primitive", elementType: "uint8" },
                    size: { sizeMode: "fixed", count: 8 },
                },
            ],
        },
        playerSchema: {
            orderType: "sequence",
            fields: [
                { key: "handle", type: "uint32" },
                { key: "modelId", type: "uint32" },
                { key: "pedType", type: "uint32" },
                { key: "sizeOfData1", type: "uint32" }, // Expected 0x18C

                // --- Start of Data 1 (0x0010) ---
                { key: "coords", type: "vec3" },
                { key: "health", type: "float32" },
                { key: "armor", type: "float32" },
                {
                    key: "weapons",
                    type: "array",
                    content: { contentMode: "schema", schema: "weaponSchema" },
                    size: { sizeMode: "fixed", count: 13 },
                },
                { key: "pedReference", type: "uint8" },
                { key: "currentWeaponSlot", type: "uint8" },
                { key: "unknown1", type: "uint8" },
                { key: "_align1", type: "skip", length: 1 },
                { key: "enexRelated", type: "uint32" },
                { key: "meleeStyle1", type: "uint8" },
                { key: "meleeStyle2", type: "uint8" },
                { key: "_align2", type: "skip", length: 2 },
                // --- End of Data 1 (0x019C) ---

                { key: "guardData1", type: "sizeGuard", expected: 0x19c },

                { key: "sizeOfData2", type: "uint32" }, // Expected 0x84

                // --- Start of Data 2 (0x01A0) ---
                { key: "chaos", type: "uint32" },
                { key: "wantedLevel", type: "uint8" },
                { key: "_align3", type: "skip", length: 3 },

                // Model CRC32 values
                { key: "torsoModel", type: "uint32" },
                { key: "headModel", type: "uint32" },
                { key: "handsModel", type: "uint32" },
                { key: "legsModel", type: "uint32" },
                { key: "feetModel", type: "uint32" },
                { key: "chainModel", type: "uint32" },
                { key: "watchModel", type: "uint32" },
                { key: "shadesModel", type: "uint32" },
                { key: "hatModel", type: "uint32" },
                { key: "specialModel", type: "uint32" },

                // Clothing texture CRC32 values
                { key: "torsoTexture", type: "uint32" },
                { key: "headTexture", type: "uint32" },
                { key: "legsTexture", type: "uint32" },
                { key: "feetTexture", type: "uint32" },

                // Tattoo texture CRC32 values
                { key: "upperLeftArmTattoo", type: "uint32" },
                { key: "lowerLeftArmTattoo", type: "uint32" },
                { key: "upperRightArmTattoo", type: "uint32" },
                { key: "lowerRightArmTattoo", type: "uint32" },
                { key: "backTattoo", type: "uint32" },
                { key: "leftChestTattoo", type: "uint32" },
                { key: "rightChestTattoo", type: "uint32" },
                { key: "stomachTattoo", type: "uint32" },
                { key: "lowerBackTattoo", type: "uint32" },

                // Accessory texture CRC32 values
                { key: "chainTexture", type: "uint32" },
                { key: "watchTexture", type: "uint32" },
                { key: "shadesTexture", type: "uint32" },
                { key: "hatTexture", type: "uint32" },
                { key: "specialTexture", type: "uint32" },

                // Corrected physical attributes
                { key: "bodyFat", type: "float32" }, // 0x0218
                { key: "bodyMuscle", type: "float32" }, // 0x021C (Corrected from the Wiki, which stated 0x22C)
                { key: "_align4", type: "skip", length: 4 }, // 0x0220
                // --- End of Data 2 (0x0224) ---

                { key: "guardData2", type: "sizeGuard", expected: 0x224 },
            ],
        },
        objectSchema: {
            orderType: "sequence",
            fields: [
                { key: "handle", type: "uint32" },
                { key: "modelId", type: "uint32" },
                { key: "sizeOfData", type: "uint32" }, // Constant 48 (0x30)
                { key: "coords", type: "vec3" },
                {
                    key: "cxyzRight",
                    type: "array",
                    content: { contentMode: "primitive", elementType: "uint8" },
                    size: { sizeMode: "fixed", count: 3 },
                },
                {
                    key: "cxyzTop",
                    type: "array",
                    content: { contentMode: "primitive", elementType: "uint8" },
                    size: { sizeMode: "fixed", count: 3 },
                },
                {
                    key: "unknownData",
                    type: "array",
                    content: { contentMode: "primitive", elementType: "uint8" },
                    size: { sizeMode: "fixed", count: 30 },
                },
                { key: "guardObjectSize", type: "sizeGuard", expected: 0x3c },
            ],
        },
        afterDeathStartSchema: {
            orderType: "sequence",
            fields: [
                { key: "coords", type: "vec3" },
                { key: "angle", type: "float32" },
            ],
        },
        pathEntrySchema: {
            orderType: "sequence",
            fields: [
                { key: "x1", type: "float32" },
                { key: "x2", type: "float32" },
                { key: "y1", type: "float32" },
                { key: "y2", type: "float32" },
                { key: "z1", type: "float32" },
                { key: "z2", type: "float32" },
                {
                    key: "pathTypeFlags",
                    type: "array",
                    content: { contentMode: "primitive", elementType: "uint8" },
                    size: { sizeMode: "fixed", count: 4 },
                },
            ],
        },
        pickupSchema: {
            orderType: "sequence",
            fields: [
                { key: "currentAssetValue", type: "float32" }, // 0x00 float
                { key: "coBjectPointer", type: "uint32" }, // 0x04 dword
                { key: "ammoOrMaxAssetValue", type: "uint32" }, // 0x08 dword
                { key: "timer", type: "uint32" }, // 0x0C dword
                {
                    key: "coordsPacked", // 0x10 int16[3]. Divide each component by 8 for world coordinates.
                    type: "array",
                    content: { contentMode: "primitive", elementType: "int16" },
                    size: { sizeMode: "fixed", count: 3 },
                },
                { key: "assetRate", type: "uint16" }, // 0x16 word
                { key: "modelId", type: "uint16" }, // 0x18 word
                { key: "index", type: "uint16" }, // 0x1A word
                { key: "pickupType", type: "uint8" }, // 0x1C byte
                {
                    key: "flags", // 0x1D byte
                    type: "flags",
                    size: 1,
                    bits: {
                        usedPickup: 0,
                        droppedJetpack: 1,
                        switchedWeapon: 2,
                        collectedPickup: 3,
                        canBuyProperty: 4,
                        cannotBuyProperty: 5,
                    },
                },
                { key: "_align1", type: "skip", length: 2 }, // 0x1E byte[2] (Struct align of 0x20 bytes)
            ],
        },
        // --- Start: Block 08 Schemas ---
        restartLocationSchema: {
            orderType: "sequence",
            fields: [
                { key: "coords", type: "vec3" }, // 0x00 float[3]
                { key: "heading", type: "float32" }, // 0x0C float
                { key: "town", type: "uint32" }, // 0x10 dword (Island ID)
            ],
        },
        // --- End: Block 08 Schemas ---
        // --- Start: Block 09 Schemas ---
        blipSchema: {
            orderType: "sequence",
            fields: [
                { key: "color", type: "uint32" }, // 0x00 dword
                { key: "entityHandle", type: "uint32" }, // 0x04 dword (handle of attached entity)
                { key: "position", type: "vec3" }, // 0x08 float[3]
                { key: "index", type: "uint16" }, // 0x14 word
                { key: "_align1", type: "skip", length: 2 }, // 0x16 byte[2] (Align)
                { key: "debugSphereOffset", type: "float32" }, // 0x18 float (unused, always 1.0)
                { key: "iconSize", type: "uint16" }, // 0x1C word
                { key: "_align2", type: "skip", length: 2 }, // 0x1E byte[2] (Align)
                { key: "enexMarker", type: "uint32" }, // 0x20 dword (unknown/enex marker)
                { key: "iconId", type: "uint8" }, // 0x24 byte
                {
                    key: "properties", // 0x25 byte[2]
                    type: "array",
                    content: { contentMode: "primitive", elementType: "uint8" },
                    size: { sizeMode: "fixed", count: 2 },
                },
                { key: "_align3", type: "skip", length: 1 }, // 0x27 byte (Align)
            ],
        },
        // --- End: Block 09 Schemas ---
        // --- Start: Block 10 Schemas ---
        zoneInfoSchema: {
            orderType: "sequence",
            fields: [
                { key: "zoneName", type: "char", length: 8 }, // 0x00 char[8]
                { key: "zoneGxtKey", type: "char", length: 8 }, // 0x08 char[8]
                {
                    key: "coordsMin", // 0x10 word[3] (Bounding box min x,y,z rounded to short ints)
                    type: "array",
                    content: { contentMode: "primitive", elementType: "int16" },
                    size: { sizeMode: "fixed", count: 3 },
                },
                {
                    key: "coordsMax", // 0x16 word[3] (Bounding box max x,y,z rounded to short ints)
                    type: "array",
                    content: { contentMode: "primitive", elementType: "int16" },
                    size: { sizeMode: "fixed", count: 3 },
                },
                { key: "zoneId", type: "uint16" }, // 0x1C word
                { key: "zoneType", type: "uint8" }, // 0x1E byte
                { key: "islandId", type: "uint8" }, // 0x1F byte
            ],
        },
        zonePopSchema: {
            orderType: "sequence",
            fields: [
                {
                    key: "gangDensities", // 0x00 byte[10] (Density for gangs 0 to 9)
                    type: "array",
                    content: { contentMode: "primitive", elementType: "uint8" },
                    size: { sizeMode: "fixed", count: 10 },
                },
                { key: "dealerDensity", type: "uint8" }, // 0x0A byte
                {
                    key: "rgbaColor", // 0x0B byte[4] (Radar/map zone color mask)
                    type: "array",
                    content: { contentMode: "primitive", elementType: "uint8" },
                    size: { sizeMode: "fixed", count: 4 },
                },
                { key: "popcycleGroup", type: "uint8" }, // 0x0F byte
                { key: "pedRelated", type: "uint8" }, // 0x10 byte
                // NOTE: Raw structure size is 17 bytes (0x11).
                // If your parser shifts on the next arrays, the C++ compiler might have
                // padded this struct to a 4-byte boundary (20 bytes). If so, uncomment below:
                // { key: "_align1", type: "skip", length: 3 }
            ],
        },
        // --- End: Block 10 Schemas ---
        // --- Start: Block 11 Schemas ---
        gangInfoSchema: {
            orderType: "sequence",
            fields: [
                { key: "weapon1", type: "int32" }, // 0x00 dword (Weapon ID 1)
                { key: "weapon2", type: "int32" }, // 0x04 dword (Weapon ID 2)
                { key: "weapon3", type: "int32" }, // 0x08 dword (Weapon ID 3)
                { key: "pedModelOverride", type: "int32" }, // 0x0C dword (-1 = No override)
            ],
        },
        // --- End: Block 11 Schemas ---
        // --- Start: Block 12 Schemas ---
        carGenSchema: {
            orderType: "sequence",
            fields: [
                { key: "index", type: "uint16" }, // 0x00 word (0..499)
                { key: "modelId", type: "uint16" }, // 0x02 word
                {
                    key: "colors", // 0x04 byte[2]
                    type: "array",
                    content: { contentMode: "primitive", elementType: "uint8" },
                    size: { sizeMode: "fixed", count: 2 },
                },
                {
                    key: "coordsPacked", // 0x06 word[3] (x,y,z multiplied by 8)
                    type: "array",
                    content: { contentMode: "primitive", elementType: "int16" },
                    size: { sizeMode: "fixed", count: 3 },
                },
                { key: "headingPacked", type: "uint8" }, // 0x0C byte (heading / 360 * 256)
                { key: "alarmChance", type: "uint8" }, // 0x0D byte
                { key: "lockedChance", type: "uint8" }, // 0x0E byte
                { key: "flags", type: "uint8" }, // 0x0F byte (bit 2=force spawn, bit 8=player owned)
                { key: "unknownSetting", type: "uint16" }, // 0x10 word (IPL field 11)
                { key: "monetaryValue", type: "uint16" }, // 0x12 word
                { key: "_align1", type: "skip", length: 2 }, // 0x14 bytes[2] (Align)
                { key: "timer", type: "uint32" }, // 0x16 dword
                { key: "unknownActivity", type: "uint16" }, // 0x1A word
                { key: "carsToGenerate", type: "uint16" }, // 0x1C word
                { key: "iplStream", type: "uint8" }, // 0x1E byte
                { key: "allocationFlag", type: "uint8" }, // 0x1F byte
                { key: "_align2", type: "skip", length: 2 }, // 0x20 byte[2] (Align)
            ],
        },
        numplateSchema: {
            orderType: "sequence",
            fields: [
                { key: "carGenHandle", type: "uint32" }, // 0x00 dword
                { key: "plateText", type: "char", length: 8 }, // 0x04 char[8]
                { key: "_align", type: "skip", length: 4 }, // 0x0C byte[4] (Align)
            ],
        },
        // --- End: Block 12 Schemas ---
    },
    blocks: [
        {
            id: "block00-simpleVars",
            orderType: "offset",
            fields: [
                { offset: "0x0000", field: { key: "versionId", type: "uint32" } },
                { offset: "0x0004", field: { key: "saveName", type: "char", length: 100 } },
                { offset: "0x0068", field: { key: "currentMissionPack", type: "uint8" } },
                { offset: "0x0069", field: { key: "_align1", type: "skip", length: 3 } },
                { offset: "0x006C", field: { key: "currentTown", type: "uint32" } },
                { offset: "0x0070", field: { key: "cameraCoords", type: "vec3" } },
                { offset: "0x007C", field: { key: "minuteLength", type: "uint32" } },
                { offset: "0x0080", field: { key: "weatherTimer", type: "uint32" } },
                { offset: "0x0084", field: { key: "month", type: "uint8" } },
                { offset: "0x0085", field: { key: "day", type: "uint8" } },
                { offset: "0x0086", field: { key: "hour", type: "uint8" } },
                { offset: "0x0087", field: { key: "minute", type: "uint8" } },
                { offset: "0x0088", field: { key: "weekday", type: "uint8" } },
                { offset: "0x0089", field: { key: "monthCopy", type: "uint8" } },
                { offset: "0x008A", field: { key: "dayCopy", type: "uint8" } },
                { offset: "0x008B", field: { key: "hourCopy", type: "uint8" } },
                { offset: "0x008C", field: { key: "minuteCopy", type: "uint8" } },
                { offset: "0x008D", field: { key: "timeCopyFlag", type: "bool8" } },
                { offset: "0x008E", field: { key: "padMode", type: "uint16" } },
                { offset: "0x0090", field: { key: "hasEverCheated", type: "bool8" } },
                { offset: "0x0091", field: { key: "_align2", type: "skip", length: 3 } },
                { offset: "0x0094", field: { key: "globalTimer", type: "uint32" } },
                { offset: "0x0098", field: { key: "gameSpeed", type: "float32" } },
                { offset: "0x009C", field: { key: "frameDeltaTime", type: "float32" } },
                { offset: "0x00A0", field: { key: "tickTime", type: "float32" } },
                { offset: "0x00A4", field: { key: "framesProcessed", type: "uint32" } },
                { offset: "0x00A8", field: { key: "previousWeatherId", type: "uint16" } },
                { offset: "0x00AA", field: { key: "currentWeatherId", type: "uint16" } },
                { offset: "0x00AC", field: { key: "forcedWeatherId", type: "uint16" } },
                { offset: "0x00B0", field: { key: "weatherInterpolation", type: "float32" } },
                { offset: "0x00B4", field: { key: "weatherTypeInList", type: "uint32" } },
                { offset: "0x00B8", field: { key: "rainAmount", type: "float32" } },
                { offset: "0x00BC", field: { key: "vehicleCameraView", type: "uint32" } },
                { offset: "0x00C0", field: { key: "onfootCameraView", type: "uint32" } },
                { offset: "0x00C4", field: { key: "currentInterior", type: "uint32" } },
                { offset: "0x00C8", field: { key: "invertLook", type: "bool8" } },
                { offset: "0x00C9", field: { key: "_align3", type: "skip", length: 3 } },
                { offset: "0x00CC", field: { key: "extraColorId", type: "uint32" } },
                { offset: "0x00D0", field: { key: "extraColorToggle", type: "uint8" } },
                { offset: "0x00D1", field: { key: "_align4", type: "skip", length: 3 } },
                { offset: "0x00D4", field: { key: "extraColorInterpolation", type: "float32" } },
                { offset: "0x00D8", field: { key: "extraColorWeatherId", type: "uint32" } },
                { offset: "0x00DC", field: { key: "currentWaterConfig", type: "uint32" } },
                { offset: "0x00E0", field: { key: "riotModeFlag", type: "bool8" } },
                { offset: "0x00E1", field: { key: "riotUnknownFlag", type: "bool8" } },
                { offset: "0x00E2", field: { key: "_align5", type: "skip", length: 2 } },
                { offset: "0x00E4", field: { key: "maxWantedLevel", type: "uint32" } },
                { offset: "0x00E8", field: { key: "maxChaos", type: "uint32" } },
                { offset: "0x00EC", field: { key: "isFrenchLanguage", type: "bool8" } },
                { offset: "0x00ED", field: { key: "isGermanGame", type: "bool8" } },
                { offset: "0x00EE", field: { key: "censorFlag", type: "bool8" } },
                { offset: "0x00EF", field: { key: "_unknownGap6", type: "skip", length: 45 } },
                { offset: "0x011C", field: { key: "cinematicCameraHelpLeft", type: "uint8" } },
                { offset: "0x011D", field: { key: "_align6", type: "skip", length: 1 } },
                { offset: "0x011E", field: { key: "sysYear", type: "uint16" } },
                { offset: "0x0120", field: { key: "sysMonth", type: "uint16" } },
                { offset: "0x0122", field: { key: "sysDayOfWeek", type: "uint16" } },
                { offset: "0x0124", field: { key: "sysDay", type: "uint16" } },
                { offset: "0x0126", field: { key: "sysHour", type: "uint16" } },
                { offset: "0x0128", field: { key: "sysMinute", type: "uint16" } },
                { offset: "0x012A", field: { key: "sysSecond", type: "uint16" } },
                { offset: "0x012C", field: { key: "sysMilliseconds", type: "uint16" } },
                { offset: "0x012E", field: { key: "_align7", type: "skip", length: 2 } },
                { offset: "0x0130", field: { key: "playerTargetMarkerHandle", type: "uint32" } },
                { offset: "0x0134", field: { key: "vehicleStealingHelpShown", type: "bool8" } },
                { offset: "0x0135", field: { key: "allTaxisHaveNitro", type: "bool8" } },
                { offset: "0x0136", field: { key: "prostitutesPayYou", type: "bool8" } },
                { offset: "0x0137", field: { key: "_align8", type: "skip", length: 1 } },
                {
                    offset: "0x0138",
                    field: {
                        key: "block0_sizeGuard",
                        type: "sizeGuard",
                        expected: 0x138,
                    },
                },
            ],
        },
        {
            id: "block01-script",
            orderType: "sequence",
            fields: [
                { key: "globalVarSpaceSize", type: "uint32" },
                {
                    key: "globalVars",
                    type: "array",
                    content: { contentMode: "primitive", elementType: "uint32" },
                    size: { sizeMode: "byteSize", byteSize: "globalVarSpaceSize" },
                },
                {
                    key: "externalScriptTriggers",
                    type: "array",
                    content: { contentMode: "schema", schema: "externalScriptTriggerSchema" },
                    size: { sizeMode: "fixed", count: 70 },
                },
                { key: "onMissionFlagOffset", type: "uint32" },
                { key: "lastMissionPassedTime", type: "uint32" },
                {
                    key: "staticReplacements",
                    type: "array",
                    content: { contentMode: "schema", schema: "staticReplacementSchema" },
                    size: { sizeMode: "fixed", count: 25 },
                },
                {
                    key: "invisibleObjects",
                    type: "array",
                    content: { contentMode: "schema", schema: "invisibleObjectSchema" },
                    size: { sizeMode: "fixed", count: 20 },
                },
                {
                    key: "carparkingExclusions",
                    type: "array",
                    content: { contentMode: "primitive", elementType: "uint32" },
                    size: { sizeMode: "fixed", count: 20 },
                },
                {
                    key: "lodAssignments",
                    type: "array",
                    content: { contentMode: "schema", schema: "lodAssignmentSchema" },
                    size: { sizeMode: "fixed", count: 10 },
                },
                {
                    key: "scriptAssignments",
                    type: "array",
                    content: { contentMode: "schema", schema: "scriptAssignmentSchema" },
                    size: { sizeMode: "fixed", count: 8 },
                },
                { key: "unknownFlag1", type: "bool8" },
                { key: "unknownFlag2", type: "bool8" },
                { key: "scmSize", type: "uint32" },
                { key: "maxMissionSize", type: "uint32" },
                { key: "missionsNumber", type: "uint32" },
                { key: "highestLocalVar", type: "uint32" },
                { key: "nThreads", type: "uint32" },
                {
                    key: "threads",
                    type: "array",
                    content: { contentMode: "schema", schema: "threadSchema" },
                    size: { sizeMode: "dynamicRef", countRef: "nThreads" },
                },
            ],
        },
        {
            id: "block02-playersAndObjects",
            orderType: "sequence",
            fields: [
                { key: "numberOfPlayers", type: "uint32" },
                {
                    key: "players",
                    type: "array",
                    content: { contentMode: "schema", schema: "playerSchema" },
                    size: { sizeMode: "dynamicRef", countRef: "numberOfPlayers" },
                },
                { key: "numberOfObjects", type: "uint32" },
                {
                    key: "objects",
                    type: "array",
                    content: { contentMode: "schema", schema: "objectSchema" },
                    size: { sizeMode: "dynamicRef", countRef: "numberOfObjects" },
                },
            ],
        },
        {
            id: "block03-garages",
            orderType: "sequence",
            fields: [
                { key: "numberOfGarages", type: "uint32" },
                { key: "freeBombs", type: "uint8" },
                { key: "freeResprays", type: "uint8" },
                { key: "respraysDisabled", type: "bool8" },
                { key: "carsCollected", type: "uint32" },
                { key: "bankVansCollected", type: "uint32" },
                { key: "policeCarsCollected", type: "uint32" },
                {
                    key: "carTypesCollected",
                    type: "array",
                    content: { contentMode: "primitive", elementType: "uint32" },
                    size: { sizeMode: "fixed", count: 4 },
                },
                { key: "lastGarageHelpTime", type: "uint32" },
                {
                    key: "storedCars",
                    type: "array",
                    content: { contentMode: "schema", schema: "storedCarSchema" },
                    size: { sizeMode: "fixed", count: 80 },
                    layout: "column-major",
                    dims: [20, 4],
                },
                {
                    key: "garages",
                    type: "array",
                    content: { contentMode: "schema", schema: "saveGarageSchema" },
                    size: { sizeMode: "dynamicRef", countRef: "numberOfGarages" },
                },
            ],
        },
        {
            id: "block04-gameLogic",
            orderType: "sequence",
            fields: [
                { key: "numberOfAfterDeathStartPoints", type: "uint32" },
                { key: "loseStuffAfterWasted", type: "bool8" },
                { key: "loseStuffAfterBusted", type: "bool8" },
                { key: "gameState", type: "uint8" },
                { key: "timeOfLastEvent", type: "uint32" },
                {
                    key: "afterDeathStartPoints",
                    type: "array",
                    content: { contentMode: "schema", schema: "afterDeathStartSchema" },
                    size: { sizeMode: "dynamicRef", countRef: "numberOfAfterDeathStartPoints" },
                },
            ],
        },
        {
            id: "block05-paths",
            orderType: "sequence",
            fields: [
                { key: "count", type: "uint32" },
                {
                    key: "entries",
                    type: "array",
                    content: { contentMode: "schema", schema: "pathEntrySchema" },
                    size: { sizeMode: "dynamicRef", countRef: "count" },
                },
            ],
        },
        {
            id: "block06-pickups",
            orderType: "sequence",
            fields: [
                {
                    key: "pickups", // 0x0000
                    type: "array",
                    content: { contentMode: "schema", schema: "pickupSchema" },
                    size: { sizeMode: "fixed", count: 620 },
                },
                { key: "numberOfPickupsBeingPickedUp", type: "uint16" }, // 0x4D80 word (Until 20)
                { key: "weaponPickupMessageCounter", type: "uint8" }, // 0x4D82 byte
                {
                    key: "pickupsBeingPickedUp", // 0x4D83 dword[20]
                    type: "array",
                    content: { contentMode: "primitive", elementType: "uint32" },
                    size: { sizeMode: "fixed", count: 20 },
                },
            ],
        },
        {
            id: "block07-phoneInfo",
            orderType: "sequence",
            fields: [], // Empty on PC versions
        },
        {
            id: "block08-restartLocations",
            orderType: "sequence",
            fields: [
                { key: "wastedStructuresNumber", type: "uint16" }, // 0x00 word
                {
                    key: "wastedStructures", // 0x02
                    type: "array",
                    content: { contentMode: "schema", schema: "restartLocationSchema" },
                    size: { sizeMode: "dynamicRef", countRef: "wastedStructuresNumber" },
                },
                { key: "bustedStructuresNumber", type: "uint16" }, // 0x00 (relative) word
                {
                    key: "bustedStructures", // 0x02 (relative)
                    type: "array",
                    content: { contentMode: "schema", schema: "restartLocationSchema" },
                    size: { sizeMode: "dynamicRef", countRef: "bustedStructuresNumber" },
                },
                { key: "overrideRestart", type: "bool8" }, // 0x00 (relative) byte
                { key: "overrideNextRestartCoordinates", type: "vec3" }, // 0x01 float[3]
                { key: "fadeInAfterNextDeath", type: "bool8" }, // 0x0D byte
                { key: "fadeInAfterNextArrest", type: "bool8" }, // 0x0E byte
                { key: "overrideNextHospitalRestartCoordinates", type: "vec3" }, // 0x0F float[3]
                { key: "overrideNextHospitalRestartRadius", type: "float32" }, // 0x1B float
                { key: "overrideNextHospitalRestartHeading", type: "float32" }, // 0x1F float
                { key: "overrideNextPoliceRestartCoordinates", type: "vec3" }, // 0x23 float[3]
                { key: "overrideNextPoliceRestartRadius", type: "float32" }, // 0x2F float
                { key: "overrideNextPoliceRestartHeading", type: "float32" }, // 0x33 float
            ],
        },
        {
            id: "block09-radarBlips",
            orderType: "sequence",
            fields: [
                {
                    key: "blips", // 0x0000
                    type: "array",
                    content: { contentMode: "schema", schema: "blipSchema" },
                    size: { sizeMode: "fixed", count: 175 },
                },
                {
                    key: "block09_sizeGuard",
                    type: "sizeGuard",
                    expected: 0x1b58, // 175 * 0x28 = 0x1B58 bytes total
                },
            ],
        },
        {
            id: "block10-zones",
            orderType: "sequence",
            fields: [
                { key: "currentTown", type: "uint32" }, // 0x0000 dword
                { key: "numberOfInfoZones", type: "uint16" }, // 0x0004 word
                { key: "numberOfPopZones", type: "uint16" }, // 0x0006 word
                { key: "numberOfMapZones", type: "uint16" }, // 0x0008 word
                {
                    key: "infoZones", // 0x000A
                    type: "array",
                    content: { contentMode: "schema", schema: "zoneInfoSchema" },
                    size: { sizeMode: "dynamicRef", countRef: "numberOfInfoZones" },
                },
                {
                    key: "popZones",
                    type: "array",
                    content: { contentMode: "schema", schema: "zonePopSchema" },
                    size: { sizeMode: "dynamicRef", countRef: "numberOfPopZones" },
                },
                {
                    key: "mapZones",
                    type: "array",
                    content: { contentMode: "schema", schema: "zoneInfoSchema" },
                    size: { sizeMode: "dynamicRef", countRef: "numberOfMapZones" },
                },
                {
                    key: "mapFogArray", // 10x10 matrix grid mapping explored sectors (00=unvisited, 01=visited)
                    type: "array",
                    content: { contentMode: "primitive", elementType: "uint8" },
                    size: { sizeMode: "fixed", count: 100 },
                },
                { key: "numberOfOpenedMapSectors", type: "uint32" }, // 0x0064 dword (starts exactly 100 bytes after mapFogArray)
            ],
        },
        {
            id: "block11-gangs",
            orderType: "sequence",
            fields: [
                {
                    key: "gangs",
                    type: "array",
                    content: { contentMode: "schema", schema: "gangInfoSchema" },
                    size: { sizeMode: "fixed", count: 10 },
                },
                {
                    key: "block11_sizeGuard",
                    type: "sizeGuard",
                    expected: 160, // 10 gangs * 16 bytes = 160 bytes
                },
            ],
        },
        {
            id: "block12-carGenerators",
            orderType: "sequence",
            fields: [
                { key: "carGenCount", type: "uint32" }, // 0x00 dword
                { key: "unknownCounter1", type: "uint8" }, // 0x04 byte
                { key: "unknownCounter2", type: "uint8" }, // 0x05 byte
                {
                    key: "carGenerators", // 0x06
                    type: "array",
                    content: { contentMode: "schema", schema: "carGenSchema" },
                    size: { sizeMode: "dynamicRef", countRef: "carGenCount" },
                },
                { key: "numPlatesCount", type: "uint32" }, // 0x00 (relative dword)
                {
                    key: "numberPlates", // 0x04 (relative)
                    type: "array",
                    content: { contentMode: "schema", schema: "numplateSchema" },
                    // The count describes occupied slots; the save stores the whole table.
                    size: { sizeMode: "fixed", count: 15 },
                },
            ],
        },
    ],
} as const satisfies SaveMetadata;

export type GtaSave = InferSave<typeof saveMetadata>;

export const investigationMetadata = {
    ...saveMetadata,
    blocks: [
        ...saveMetadata.blocks,
        ...Array.from({ length: 7 }, (_, index): ScanBlockDef => ({
            id: `block${13 + index}`,
            scanForNextBlock: true,
        })),
        {
            id: "block20-tags",
            orderType: "sequence",
            fields: [
                { key: "totalTagsInPool", type: "uint32" },
                {
                    key: "tagsPaintStatus",
                    type: "array",
                    content: { contentMode: "primitive", elementType: "uint8" },
                    size: { sizeMode: "dynamicRef", countRef: "totalTagsInPool" },
                },
            ],
        },
    ],
} as const satisfies SaveMetadata;

// Selection keeps the registry and the possible block definitions, but loses fixed positions.
type SelectedMetadata<M extends SaveMetadata> = M extends SaveMetadata ? {
    blockStartSignature: M["blockStartSignature"];
    schemas: M["schemas"];
    blocks: readonly (M["blocks"][number] | ScanBlockDef)[];
} : never;

export function selectBlocks<const M extends SaveMetadata>(
    blockIds: readonly string[],
    metadata: M,
): SelectedMetadata<M>;
export function selectBlocks(blockIds: readonly string[], metadata: SaveMetadata): SaveMetadata {
    const selected = new Set(
        blockIds.map((id) => {
            const index = metadata.blocks.findIndex(
                (block) =>
                    !("scanForNextBlock" in block) &&
                    (block.id === id || block.id.startsWith(`${id}-`)),
            );
            if (index === -1) throw new Error(`Unknown or unmodeled block '${id}'.`);
            return index;
        }),
    );
    if (selected.size === 0) throw new Error("Select at least one block.");

    // Only scan past blocks before the last requested block.
    const blocks = metadata.blocks.slice(0, Math.max(...selected) + 1).map(
        (block, index): BlockDef =>
            selected.has(index) ? block : { id: block.id, scanForNextBlock: true },
    );
    return { ...metadata, blocks };
}
