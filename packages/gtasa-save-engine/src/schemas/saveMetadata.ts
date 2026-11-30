import type { InferSave } from "../types/inferSave";
import type { BlockDef, SaveMetadata, ScanBlockDef } from "../types/metadata";

export const saveMetadata = {
    fileSize: 0x31800,
    byteSumChecksumAtEndType: "uint32",
    blockStartSignature: "BLOCK",
    schemas: {
        storedCarSchema: {
            orderType: "sequence",
            fields: [
                { key: "coords", type: "vec3" },
                { key: "handlingFlags", type: "uint32" },
                {
                    key: "carFlags",
                    type: "bitfields",
                    size: 1,
                    bits: [
                        { key: "bulletproof", bit: 0 },
                        { key: "fireproof", bit: 1 },
                        { key: "explosionProof", bit: 2 },
                        { key: "collisionProof", bit: 3 },
                        { key: "meleeProof", bit: 4 },
                        { key: "bassBoost", bit: 5 },
                        { key: "hydraulics", bit: 6 },
                        { key: "nitrousFlag", bit: 7 },
                    ],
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
                { key: "_align1", type: "opaque", length: 1 },
            ],
        },
        saveGarageSchema: {
            orderType: "sequence",
            fields: [
                { key: "garageType", type: "uint8" },
                {
                    key: "doorFlags",
                    type: "bitfields",
                    size: 2,
                    bits: [
                        { key: "isDoorOpen", bit: 0 },
                        { key: "unknownBits1To7", startBit: 1, endBit: 7 },
                        { key: "usedModShop", bit: 8 },
                        { key: "inactiveDoor", bit: 9 },
                        { key: "usedPayNSpray", bit: 10 },
                        { key: "smallDoor", bit: 11 },
                        { key: "upAndInDoor", bit: 12 },
                        { key: "cameraFollowsPlayer", bit: 13 },
                        { key: "isDoorClosed", bit: 14 },
                        { key: "girlfriendPnS", bit: 15 },
                    ],
                },
                { key: "_align1", type: "opaque", length: 1 },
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
                { key: "garageName", type: "text", length: 8, encoding: "ascii" },
                { key: "originalType", type: "uint16" },
                { key: "_align2", type: "opaque", length: 2 },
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
                { key: "scriptHandle", type: "text", length: 16, encoding: "ascii" },
            ],
        },
        threadSchema: {
            orderType: "sequence",
            fields: [
                { key: "handle", type: "uint16" },

                // --- Thread Memory Dump Starts Here (0x02 to 0xE1) ---
                { key: "nextPointer", type: "uint32" },
                { key: "previousPointer", type: "uint32" },
                { key: "threadName", type: "text", length: 8, encoding: "ascii" },
                { key: "absoluteBaseAddress", type: "uint32" },
                { key: "absoluteIP", type: "uint32" },
                {
                    key: "absoluteReturnStack",
                    type: "array",
                    content: { contentMode: "primitive", elementType: "uint32" },
                    size: { sizeMode: "fixed", count: 8 },
                },
                { key: "stackPointer", type: "uint16" },
                { key: "_align1", type: "opaque", length: 2 },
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
                { key: "_align2", type: "opaque", length: 2 },
                { key: "wakeupTime", type: "uint32" },
                { key: "ifCheckResult", type: "uint16" },
                { key: "notFlag", type: "bool8" },
                { key: "isWastedBustedCheckActive", type: "bool8" },
                { key: "isWastedBusted", type: "bool8" },
                { key: "_align3", type: "opaque", length: 3 },
                { key: "skipScenePos", type: "uint32" },
                { key: "isMission", type: "bool8" },
                { key: "_align4", type: "opaque", length: 3 },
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
        playerPedSchema: {
            orderType: "sequence",
            fields: [
                { key: "handle", type: "uint32" },
                { key: "modelId", type: "uint32" },
                { key: "pedType", type: "uint32" },
                { key: "ped", type: "struct", schema: "pedStateSchema" },
                { key: "player", type: "struct", schema: "playerStateSchema" },
            ],
        },
        pedStateSchema: {
            orderType: "sequence",
            sizePrefix: { type: "uint32", validate: true },
            sizeGuard: 0x18c,
            fields: [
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
                { key: "_align1", type: "opaque", length: 1 },
                { key: "enexRelated", type: "uint32" },
                { key: "meleeStyle1", type: "uint8" },
                { key: "meleeStyle2", type: "uint8" },
                { key: "_align2", type: "opaque", length: 2 },
            ],
        },
        playerStateSchema: {
            orderType: "sequence",
            sizePrefix: { type: "uint32", validate: false },
            sizeGuard: 0x84,
            fields: [
                { key: "chaos", type: "uint32" },
                { key: "wantedLevel", type: "uint8" },
                { key: "_align3", type: "opaque", length: 3 },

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
                { key: "_align4", type: "opaque", length: 4 }, // 0x0220
            ],
        },
        objectSchema: {
            orderType: "sequence",
            fields: [
                { key: "handle", type: "uint32" },
                { key: "modelId", type: "uint32" },
                { key: "state", type: "struct", schema: "objectStateSchema" },
            ],
        },
        objectStateSchema: {
            orderType: "sequence",
            sizePrefix: { type: "uint32", validate: true },
            sizeGuard: 0x30,
            fields: [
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
                { key: "coordsPacked", type: "packedVec3" }, // Divide components by 8 for world units.
                { key: "assetRate", type: "uint16" }, // 0x16 word
                { key: "modelId", type: "uint16" }, // 0x18 word
                { key: "index", type: "uint16" }, // 0x1A word
                { key: "pickupType", type: "uint8" }, // 0x1C byte
                {
                    key: "flags", // 0x1D byte
                    type: "bitfields",
                    size: 1,
                    bits: [
                        { key: "usedPickup", bit: 0 },
                        { key: "droppedJetpack", bit: 1 },
                        { key: "switchedWeapon", bit: 2 },
                        { key: "collectedPickup", bit: 3 },
                        { key: "canBuyProperty", bit: 4 },
                        { key: "cannotBuyProperty", bit: 5 },
                        { key: "unknownBits6To7", startBit: 6, endBit: 7 },
                    ],
                },
                { key: "_align1", type: "opaque", length: 2 }, // 0x1E byte[2] (Struct align of 0x20 bytes)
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
                { key: "_align1", type: "opaque", length: 2 }, // 0x16 byte[2] (Align)
                { key: "debugSphereOffset", type: "float32" }, // 0x18 float (unused, always 1.0)
                { key: "iconSize", type: "uint16" }, // 0x1C word
                { key: "_align2", type: "opaque", length: 2 }, // 0x1E byte[2] (Align)
                { key: "enexMarker", type: "uint32" }, // 0x20 dword (unknown/enex marker)
                { key: "iconId", type: "uint8" }, // 0x24 byte
                {
                    key: "properties", // 0x25 byte[2]
                    type: "array",
                    content: { contentMode: "primitive", elementType: "uint8" },
                    size: { sizeMode: "fixed", count: 2 },
                },
                { key: "_align3", type: "opaque", length: 1 }, // 0x27 byte (Align)
            ],
        },
        // --- End: Block 09 Schemas ---
        // --- Start: Block 10 Schemas ---
        zoneInfoSchema: {
            orderType: "sequence",
            fields: [
                { key: "zoneName", type: "text", length: 8, encoding: "ascii" }, // 0x00 char[8]
                { key: "zoneGxtKey", type: "text", length: 8, encoding: "ascii" }, // 0x08 char[8]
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
                // { key: "_align1", type: "opaque", length: 3 }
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
                { key: "coordsPacked", type: "packedVec3" }, // Divide components by 8 for world units.
                { key: "headingPacked", type: "uint8" }, // 0x0C byte (heading / 360 * 256)
                { key: "alarmChance", type: "uint8" }, // 0x0D byte
                { key: "lockedChance", type: "uint8" }, // 0x0E byte
                { key: "flags", type: "uint8" }, // 0x0F byte (bit 2=force spawn, bit 8=player owned)
                { key: "unknownSetting", type: "uint16" }, // 0x10 word (IPL field 11)
                { key: "monetaryValue", type: "uint16" }, // 0x12 word
                { key: "_align1", type: "opaque", length: 2 }, // 0x14 bytes[2] (Align)
                { key: "timer", type: "uint32" }, // 0x16 dword
                { key: "unknownActivity", type: "uint16" }, // 0x1A word
                { key: "carsToGenerate", type: "uint16" }, // 0x1C word
                { key: "iplStream", type: "uint8" }, // 0x1E byte
                { key: "allocationFlag", type: "uint8" }, // 0x1F byte
                { key: "_align2", type: "opaque", length: 2 }, // 0x20 byte[2] (Align)
            ],
        },
        numplateSchema: {
            orderType: "sequence",
            fields: [
                { key: "carGenHandle", type: "uint32" }, // 0x00 dword
                { key: "plateText", type: "text", length: 12, encoding: "ascii" },
            ],
        },
        // --- End: Block 12 Schemas ---
        // --- Start: Block 17 Schemas ---
        setPieceSchema: {
            orderType: "sequence",
            sizeGuard: 0x20,
            fields: [
                { key: "lastGenerationTime", type: "int32" },
                // The reconstructed types use a scale of 4; GTAMods documents 8.
                { key: "areaCorner1Packed", type: "packedVec2" },
                { key: "areaCorner2Packed", type: "packedVec2" },
                { key: "spawnCoord1Packed", type: "packedVec2" },
                { key: "spawnCoord2Packed", type: "packedVec2" },
                { key: "targetCoord1Packed", type: "packedVec2" },
                { key: "targetCoord2Packed", type: "packedVec2" },
                { key: "type", type: "uint8" },
                { key: "_align1", type: "opaque", length: 3 },
            ],
        },
        // --- End: Block 17 Schemas ---
        // --- Start: Block 19 Schemas ---
        pedTypeFlagsSchema: {
            orderType: "sequence",
            fields: [
                {
                    key: "flags",
                    type: "bitfields",
                    size: 4,
                    bits: [
                        { key: "player1", bit: 0 },
                        { key: "player2", bit: 1 },
                        { key: "networkPlayer", bit: 2 },
                        { key: "unusedPlayer", bit: 3 },
                        { key: "civilianMale", bit: 4 },
                        { key: "civilianFemale", bit: 5 },
                        { key: "police", bit: 6 },
                        { key: "gang1", bit: 7 },
                        { key: "gang2", bit: 8 },
                        { key: "gang3", bit: 9 },
                        { key: "gang4", bit: 10 },
                        { key: "gang5", bit: 11 },
                        { key: "gang6", bit: 12 },
                        { key: "gang7", bit: 13 },
                        { key: "gang8", bit: 14 },
                        { key: "gang9", bit: 15 },
                        { key: "gang10", bit: 16 },
                        { key: "dealer", bit: 17 },
                        { key: "medic", bit: 18 },
                        { key: "firefighter", bit: 19 },
                        { key: "criminal", bit: 20 },
                        { key: "homeless", bit: 21 },
                        { key: "prostitute", bit: 22 },
                        { key: "special", bit: 23 },
                        { key: "mission1", bit: 24 },
                        { key: "mission2", bit: 25 },
                        { key: "mission3", bit: 26 },
                        { key: "mission4", bit: 27 },
                        { key: "mission5", bit: 28 },
                        { key: "mission6", bit: 29 },
                        { key: "mission7", bit: 30 },
                        { key: "mission8", bit: 31 },
                    ],
                },
            ],
        },
        pedRelationshipSchema: {
            orderType: "sequence",
            sizeGuard: 0x14,
            fields: [
                { key: "respect", type: "struct", schema: "pedTypeFlagsSchema" },
                { key: "like", type: "struct", schema: "pedTypeFlagsSchema" },
                { key: "ignore", type: "struct", schema: "pedTypeFlagsSchema" },
                { key: "dislike", type: "struct", schema: "pedTypeFlagsSchema" },
                { key: "hate", type: "struct", schema: "pedTypeFlagsSchema" },
            ],
        },
        // --- End: Block 19 Schemas ---
        shoppingPriceModifierSchema: {
            orderType: "sequence",
            sizeGuard: 8,
            fields: [
                // The section determines whether the key is a hash, model ID, weapon type, or code.
                { key: "itemKey", type: "uint32" },
                { key: "price", type: "uint32" },
            ],
        },
        stuntJumpBoundsSchema: {
            orderType: "sequence",
            sizeGuard: 0x18,
            fields: [
                { key: "min", type: "vec3" },
                { key: "max", type: "vec3" },
            ],
        },
        stuntJumpSchema: {
            orderType: "sequence",
            sizeGuard: 0x44,
            fields: [
                { key: "startBounds", type: "struct", schema: "stuntJumpBoundsSchema" },
                { key: "landingBounds", type: "struct", schema: "stuntJumpBoundsSchema" },
                { key: "cameraCoords", type: "vec3" },
                { key: "reward", type: "int32" },
                { key: "completed", type: "bool8" },
                { key: "discovered", type: "bool8" },
                { key: "_align", type: "opaque", length: 2 },
            ],
        },
        entryExitConnectionSchema: {
            orderType: "sequence",
            sizeGuard: 6,
            fields: [
                { key: "sourceIndex", type: "int16" },
                {
                    key: "flags",
                    type: "bitfields",
                    size: 2,
                    bits: [
                        { key: "unknownInterior", bit: 0 },
                        { key: "skipDoorTask", bit: 1 },
                        { key: "createLinkedPair", bit: 2 },
                        { key: "rewardInterior", bit: 3 },
                        { key: "usedRewardEntrance", bit: 4 },
                        { key: "allowCarsAndAircraft", bit: 5 },
                        { key: "allowBikesAndMotorcycles", bit: 6 },
                        { key: "disableOnFoot", bit: 7 },
                        { key: "acceptNpcGroup", bit: 8 },
                        { key: "unknownTransitionFlag9", bit: 9 },
                        { key: "burglaryTimingFlag", bit: 10 },
                        { key: "disableExit", bit: 11 },
                        { key: "burglaryAccess", bit: 12 },
                        { key: "enteredWithoutExit", bit: 13 },
                        { key: "accessEnabled", bit: 14 },
                        { key: "deleteEntryExit", bit: 15 },
                    ],
                },
                // A destination of -1 is an unlinked entry. Only a source of -1 ends the array.
                { key: "destinationIndex", type: "int16" },
            ],
        },
        radioStationHistorySchema: {
            orderType: "sequence",
            sizeGuard: 0x110,
            fields: [
                // The game initializes unused entries in each history to -1.
                {
                    key: "musicTrackIndices",
                    type: "array",
                    content: { contentMode: "primitive", elementType: "int8" },
                    size: { sizeMode: "fixed", count: 20 },
                },
                {
                    key: "stationIdentIndices",
                    type: "array",
                    content: { contentMode: "primitive", elementType: "int32" },
                    size: { sizeMode: "fixed", count: 8 },
                },
                {
                    key: "advertIndices",
                    type: "array",
                    content: { contentMode: "primitive", elementType: "int32" },
                    size: { sizeMode: "fixed", count: 40 },
                },
                {
                    key: "djBanterIndices",
                    type: "array",
                    content: { contentMode: "primitive", elementType: "int32" },
                    size: { sizeMode: "fixed", count: 15 },
                },
            ],
        },
        radioProgressSnapshotSchema: {
            orderType: "sequence",
            sizeGuard: 23,
            fields: [
                // Cached progression indicators used to detect changes for DJ banter.
                { key: "cityProgressStage", type: "uint8" },
                { key: "casinoArcUnlocked", type: "bool8" },
                { key: "theMeatBusinessMissionAccomplished", type: "bool8" },
                { key: "stMarksBistroMissionAccomplished", type: "bool8" },
                { key: "localLiquorStoreMissionAccomplished", type: "bool8" },
                { key: "monsterMissionAccomplished", type: "bool8" },
                { key: "interdictionMissionAccomplished", type: "bool8" },
                { key: "learningToFlyMissionAccomplished", type: "bool8" },
                { key: "blackProjectMissionAccomplished", type: "bool8" },
                { key: "greenGooMissionAccomplished", type: "bool8" },
                { key: "mikeTorenoMissionAccomplished", type: "bool8" },
                { key: "greenSabreTransitionCompleted", type: "bool8" },
                { key: "aHomeInTheHillsMissionAccomplished", type: "bool8" },
                { key: "rydersMissionRobbingUncleSamAccomplished", type: "bool8" },
                { key: "riotMissionAccomplished", type: "bool8" },
                { key: "fiveFiveFiveWeTipCompletionMilestone", type: "bool8" },
                { key: "housePartyMilestoneReached", type: "bool8" },
                { key: "driveThruMissionAccomplished", type: "bool8" },
                { key: "areYouGoingToSanFierroMissionAccomplished", type: "bool8" },
                { key: "highNoonMissionAccomplished", type: "bool8" },
                { key: "theGreenSabreMissionAccomplished", type: "bool8" },
                { key: "catalinaRobberyArcStarted", type: "bool8" },
                { key: "farewellMyLoveRaceStarted", type: "bool8" },
            ],
        },
        user3dMarkerSchema: {
            orderType: "sequence",
            sizeGuard: 0x1c,
            fields: [
                { key: "inUse", type: "bool8" },
                { key: "_align", type: "opaque", length: 3 },
                { key: "coords", type: "vec3" },
                // Rendering uses the low byte of each stored 32-bit channel.
                { key: "red", type: "uint32" },
                { key: "green", type: "uint32" },
                { key: "blue", type: "uint32" },
            ],
        },
    },
    blocks: [
        {
            id: "block00-simpleVars",
            orderType: "offset",
            sizeGuard: 0x138,
            fields: [
                { offset: "0x0000", field: { key: "versionId", type: "uint32" } },
                { offset: "0x0004", field: { key: "saveNameGxt", type: "opaque", length: 100 } },
                { offset: "0x0068", field: { key: "currentMissionPack", type: "uint8" } },
                { offset: "0x0069", field: { key: "_align1", type: "opaque", length: 3 } },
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
                { offset: "0x0091", field: { key: "_align2", type: "opaque", length: 3 } },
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
                { offset: "0x00C9", field: { key: "_align3", type: "opaque", length: 3 } },
                { offset: "0x00CC", field: { key: "extraColorId", type: "uint32" } },
                { offset: "0x00D0", field: { key: "extraColorToggle", type: "uint8" } },
                { offset: "0x00D1", field: { key: "_align4", type: "opaque", length: 3 } },
                { offset: "0x00D4", field: { key: "extraColorInterpolation", type: "float32" } },
                { offset: "0x00D8", field: { key: "extraColorWeatherId", type: "uint32" } },
                { offset: "0x00DC", field: { key: "currentWaterConfig", type: "uint32" } },
                { offset: "0x00E0", field: { key: "riotModeFlag", type: "bool8" } },
                { offset: "0x00E1", field: { key: "riotUnknownFlag", type: "bool8" } },
                { offset: "0x00E2", field: { key: "_align5", type: "opaque", length: 2 } },
                { offset: "0x00E4", field: { key: "maxWantedLevel", type: "uint32" } },
                { offset: "0x00E8", field: { key: "maxChaos", type: "uint32" } },
                { offset: "0x00EC", field: { key: "isFrenchLanguage", type: "bool8" } },
                { offset: "0x00ED", field: { key: "isGermanGame", type: "bool8" } },
                { offset: "0x00EE", field: { key: "censorFlag", type: "bool8" } },
                { offset: "0x00EF", field: { key: "_unknownGap6", type: "opaque", length: 45 } },
                { offset: "0x011C", field: { key: "cinematicCameraHelpLeft", type: "uint8" } },
                { offset: "0x011D", field: { key: "_align6", type: "opaque", length: 1 } },
                { offset: "0x011E", field: { key: "sysYear", type: "uint16" } },
                { offset: "0x0120", field: { key: "sysMonth", type: "uint16" } },
                { offset: "0x0122", field: { key: "sysDayOfWeek", type: "uint16" } },
                { offset: "0x0124", field: { key: "sysDay", type: "uint16" } },
                { offset: "0x0126", field: { key: "sysHour", type: "uint16" } },
                { offset: "0x0128", field: { key: "sysMinute", type: "uint16" } },
                { offset: "0x012A", field: { key: "sysSecond", type: "uint16" } },
                { offset: "0x012C", field: { key: "sysMilliseconds", type: "uint16" } },
                { offset: "0x012E", field: { key: "_align7", type: "opaque", length: 2 } },
                { offset: "0x0130", field: { key: "playerTargetMarkerHandle", type: "uint32" } },
                { offset: "0x0134", field: { key: "vehicleStealingHelpShown", type: "bool8" } },
                { offset: "0x0135", field: { key: "allTaxisHaveNitro", type: "bool8" } },
                { offset: "0x0136", field: { key: "prostitutesPayYou", type: "bool8" } },
                { offset: "0x0137", field: { key: "_align8", type: "opaque", length: 1 } },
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
                    content: { contentMode: "schema", schema: "playerPedSchema" },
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
            sizeGuard: 0x1b58,
            fields: [
                {
                    key: "blips", // 0x0000
                    type: "array",
                    content: { contentMode: "schema", schema: "blipSchema" },
                    size: { sizeMode: "fixed", count: 175 },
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
            sizeGuard: 160,
            fields: [
                {
                    key: "gangs",
                    type: "array",
                    content: { contentMode: "schema", schema: "gangInfoSchema" },
                    size: { sizeMode: "fixed", count: 10 },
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
        {
            id: "block13-pedGenerators",
            orderType: "sequence",
            fields: [], // No payload in the classic PC saves examined; unused in gta-reversed.
        },
        {
            id: "block14-audioScriptObjects",
            orderType: "sequence",
            fields: [], // No payload in the classic PC saves examined; unused in gta-reversed.
        },
        {
            id: "block15-playerInfo",
            orderType: "sequence",
            sizePrefix: { type: "uint32", validate: false },
            sizeGuard: 0x28,
            fields: [
                { key: "money", type: "int32" },
                { key: "carDensityForCurrentZone", type: "uint16" },
                { key: "playerState", type: "uint8" },
                { key: "_align1", type: "opaque", length: 1 },
                { key: "roadDensityAroundPlayer", type: "float32" },
                { key: "displayMoney", type: "int32" },
                { key: "hoursSinceLastMeal", type: "uint8" },
                { key: "_align2", type: "opaque", length: 3 },
                { key: "collectablesPickedUp", type: "uint32" },
                { key: "totalCollectables", type: "uint32" },
                { key: "doesNotGetTired", type: "bool8" },
                { key: "fastReload", type: "bool8" },
                { key: "fireProof", type: "bool8" },
                { key: "maxHealth", type: "uint8" },
                { key: "maxArmor", type: "uint8" },
                { key: "getOutOfJailFree", type: "bool8" },
                { key: "freeHealthCare", type: "bool8" },
                { key: "canDoDriveBy", type: "bool8" },
                { key: "bustedAudioStatus", type: "uint8" },
                { key: "_align3", type: "opaque", length: 1 },
                { key: "lastBustMessageNumber", type: "uint16" },
            ],
        },
        {
            id: "block16-stats",
            orderType: "sequence",
            sizeGuard: 0x794,
            fields: [
                // SCM stat IDs 0–81, in storage order.
                { key: "progressMade", type: "float32" },
                { key: "totalProgress", type: "float32" },
                { key: "furthestHoop", type: "float32" },
                { key: "distanceTraveledOnFoot", type: "float32" },
                { key: "distanceTraveledByCar", type: "float32" },
                { key: "distanceTraveledByMotorbike", type: "float32" },
                { key: "distanceTraveledByBoat", type: "float32" },
                { key: "distanceTraveledByGolfCart", type: "float32" },
                { key: "distanceTraveledByHelicopter", type: "float32" },
                { key: "distanceTraveledByPlane", type: "float32" },
                { key: "longestWheelieDistance", type: "float32" },
                { key: "longestStoppieDistance", type: "float32" },
                { key: "longest2WheelsDistance", type: "float32" },
                { key: "moneySpentOnWeapons", type: "float32" },
                { key: "moneySpentOnClothes", type: "float32" },
                { key: "moneySpentOnProperties", type: "float32" },
                { key: "autoRepairAndPaintingBudget", type: "float32" },
                { key: "longestWheelieTime", type: "float32" },
                { key: "longestStoppieTime", type: "float32" },
                { key: "longest2WheelsTime", type: "float32" },
                { key: "moneySpentOnFood", type: "float32" },
                { key: "fat", type: "float32" },
                { key: "stamina", type: "float32" },
                { key: "muscle", type: "float32" },
                { key: "maxHealth", type: "float32" },
                { key: "sexAppeal", type: "float32" },
                { key: "distanceTraveledBySwimming", type: "float32" },
                { key: "distanceTraveledByBicycle", type: "float32" },
                { key: "distanceTraveledOnTreadmill", type: "float32" },
                { key: "distanceTraveledOnExerciseBike", type: "float32" },
                { key: "moneySpentOnTattoos", type: "float32" },
                { key: "moneySpentOnHaircuts", type: "float32" },
                { key: "girlfriendBudget", type: "float32" },
                { key: "moneySpentOnProstitutes", type: "float32" },
                { key: "furnitureBudget", type: "float32" },
                { key: "moneySpentGambling", type: "float32" },
                { key: "moneyMadeFromPimping", type: "float32" },
                { key: "moneyWonGambling", type: "float32" },
                { key: "biggestGamblingWin", type: "float32" },
                { key: "biggestGamblingLoss", type: "float32" },
                { key: "largestBurglarySwag", type: "float32" },
                { key: "moneyMadeFromBurglary", type: "float32" },
                { key: "moneySpentBuildingProperty", type: "float32" },
                { key: "unknownStat43", type: "float32" },
                { key: "longestTreadmillTime", type: "float32" },
                { key: "longestExerciseBikeTime", type: "float32" },
                { key: "heaviestWeightOnBenchPress", type: "float32" },
                { key: "heaviestWeightOnDumbbells", type: "float32" },
                { key: "bestTimeIn8Track", type: "float32" },
                { key: "bmxBestTime", type: "float32" },
                { key: "lightestWeight", type: "float32" },
                { key: "longestChaseTimeWith5OrMoreStars", type: "float32" },
                { key: "lastChaseTimeWith5OrMoreStars", type: "float32" },
                { key: "wageBill", type: "float32" },
                { key: "moneySpentAtStripClubs", type: "float32" },
                { key: "moneySpentOnCarModifications", type: "float32" },
                { key: "timeSpentShopping", type: "float32" },
                { key: "timeSpentGambling", type: "float32" },
                { key: "timeSpentOnLongestMission", type: "float32" },
                { key: "timeSpentOnQuickestMission", type: "float32" },
                { key: "averageMissionTime", type: "float32" },
                { key: "drugsBudget", type: "float32" },
                { key: "totalMoneySpentShopping", type: "float32" },
                { key: "timeSpentUnderwater", type: "float32" },
                { key: "totalRespect", type: "float32" },
                { key: "girlfriendRespect", type: "float32" },
                { key: "clothesRespect", type: "float32" },
                { key: "fitnessRespect", type: "float32" },
                { key: "respect", type: "float32" },
                { key: "pistolSkill", type: "float32" },
                { key: "silencedPistolSkill", type: "float32" },
                { key: "desertEagleSkill", type: "float32" },
                { key: "shotgunSkill", type: "float32" },
                { key: "sawnOffShotgunSkill", type: "float32" },
                { key: "combatShotgunSkill", type: "float32" },
                { key: "machinePistolSkill", type: "float32" },
                { key: "smgSkill", type: "float32" },
                { key: "ak47Skill", type: "float32" },
                { key: "m4Skill", type: "float32" },
                { key: "rifleSkill", type: "float32" },
                { key: "appearanceScore", type: "float32" },
                { key: "gamblingSkill", type: "float32" },
                // SCM stat IDs 120–342, in storage order.
                { key: "peopleKilledByOthers", type: "int32" },
                { key: "peopleKilledByPlayer", type: "int32" },
                { key: "roadVehiclesDestroyed", type: "int32" },
                { key: "boatsDestroyed", type: "int32" },
                { key: "planesHelicoptersDestroyed", type: "int32" },
                { key: "costOfPropertyDamaged", type: "int32" },
                { key: "bulletsFired", type: "int32" },
                { key: "kgsOfExplosivesUsed", type: "int32" },
                { key: "bulletsThatHit", type: "int32" },
                { key: "tiresPoppedWithGunfire", type: "int32" },
                { key: "headshots", type: "int32" },
                { key: "totalNumberOfWantedStarsAttained", type: "int32" },
                { key: "totalNumberOfWantedStarsEvaded", type: "int32" },
                { key: "timesArrested", type: "int32" },
                { key: "daysPassedInGame", type: "int32" },
                { key: "hospitalVisits", type: "int32" },
                { key: "safehouseVisits", type: "int32" },
                { key: "timesCheated", type: "int32" },
                { key: "vehicleResprays", type: "int32" },
                { key: "maximumInsaneJumpDistance", type: "int32" },
                { key: "maximumInsaneJumpHeight", type: "int32" },
                { key: "maximumInsaneJumpFlips", type: "int32" },
                { key: "maximumInsaneJumpRotation", type: "int32" },
                { key: "bestInsaneStuntAwarded", type: "int32" },
                { key: "uniqueJumpsFound", type: "int32" },
                { key: "uniqueJumpsDone", type: "int32" },
                { key: "missionAttemptCount", type: "int32" },
                { key: "missionsPassed", type: "int32" },
                { key: "totalNumberOfMissionsInGame", type: "int32" },
                { key: "cashMadeInATaxi", type: "int32" },
                { key: "passengersDroppedOff", type: "int32" },
                { key: "peopleSavedInAnAmbulance", type: "int32" },
                { key: "criminalsKilledOnVigilanteMission", type: "int32" },
                { key: "totalFiresExtinguished", type: "int32" },
                { key: "packagesDelivered", type: "int32" },
                { key: "assassinations", type: "int32" },
                { key: "lastDanceScore", type: "int32" },
                { key: "highestVigilanteMissionLevel", type: "int32" },
                { key: "highestParamedicMissionLevel", type: "int32" },
                { key: "highestFirefighterMissionLevel", type: "int32" },
                { key: "drivingSkill", type: "int32" },
                { key: "truckMissionsPassed", type: "int32" },
                { key: "moneyMadeInTruck", type: "int32" },
                { key: "recruitedGangMembersKilled", type: "int32" },
                { key: "armor", type: "int32" },
                { key: "energy", type: "int32" },
                { key: "photographsTaken", type: "int32" },
                { key: "rampagesAttempted", type: "int32" },
                { key: "rampagesPassed", type: "int32" },
                { key: "flightTime", type: "int32" },
                { key: "timesDrowned", type: "int32" },
                { key: "girlsPimped", type: "int32" },
                { key: "bestPositionIn8Track", type: "int32" },
                { key: "timeOnJetpack", type: "int32" },
                { key: "shootingRangeLevelsPassed", type: "int32" },
                { key: "mostCarsParkedOnValetParking", type: "int32" },
                { key: "killsSinceLastCheckpoint", type: "int32" },
                { key: "totalLegitimateKills", type: "int32" },
                { key: "bloodringKills", type: "int32" },
                { key: "totalTimeInBloodring", type: "int32" },
                { key: "noMoreHurricanesFlag", type: "int32" }, // Provisional name. Observed only as zero.
                { key: "cityProgressStage", type: "int32" }, // Story stage used for regional gates and restarts.
                { key: "policeBribes", type: "int32" },
                { key: "carsStolen", type: "int32" },
                { key: "currentNumberOfGirlfriends", type: "int32" },
                { key: "disastrousDates", type: "int32" },
                { key: "girlsDated", type: "int32" },
                { key: "timesScoredWithAGirl", type: "int32" },
                { key: "successfulDates", type: "int32" },
                { key: "girlsDumped", type: "int32" },
                { key: "prostitutesVisited", type: "int32" },
                { key: "housesBurgled", type: "int32" },
                { key: "safesCracked", type: "int32" },
                { key: "burglarStatus", type: "int32" },
                { key: "stolenItemsSold", type: "int32" },
                { key: "eightBallsInPool", type: "int32" },
                { key: "totalNumberOfWinsPlayingPool", type: "int32" },
                { key: "totalNumberOfLossesPlayingPool", type: "int32" },
                { key: "timesVisitedTheGym", type: "int32" },
                { key: "bodyType", type: "int32" },
                { key: "mealsEaten", type: "int32" },
                { key: "moneyMadeInQuarry", type: "int32" },
                { key: "timeTakenToCompleteQuarry", type: "int32" },
                { key: "furniturePurchased", type: "int32" },
                { key: "favoriteConsoleGame", type: "int32" },
                { key: "highestCivilianPedsKilledOnRampage", type: "int32" },
                { key: "highestPolicePedsKilledOnRampage", type: "int32" },
                { key: "highestCivilianVehiclesDestroyedOnRampage", type: "int32" },
                { key: "highestPoliceVehiclesDestroyedOnRampage", type: "int32" },
                { key: "highestNumberOfTanksDestroyedOnRampage", type: "int32" },
                { key: "pimpingLevel", type: "int32" },
                { key: "kickstartBestScore", type: "int32" },
                { key: "bestLapTimeIn8Track", type: "int32" },
                { key: "vehiclesExported", type: "int32" },
                { key: "vehiclesImported", type: "int32" },
                { key: "highestBasketballScore", type: "int32" },
                { key: "firesStarted", type: "int32" },
                { key: "unknownStat217", type: "int32" },
                { key: "unknownStat218", type: "int32" },
                { key: "bestLapTimeInDirtTrack", type: "int32" },
                { key: "bestTimeInDirtTrack", type: "int32" },
                { key: "bestPositionInDirtTrack", type: "int32" },
                { key: "nrg500BestTime", type: "int32" },
                { key: "flyingSkill", type: "int32" },
                { key: "respectMission", type: "int32" },
                { key: "lungCapacity", type: "int32" },
                { key: "unknownStat226", type: "int32" },
                { key: "unknownStat227", type: "int32" },
                { key: "respectMissionTotal", type: "int32" },
                { key: "bikeSkill", type: "int32" },
                { key: "cyclingSkill", type: "int32" },
                { key: "snapshotsTaken", type: "int32" },
                { key: "totalSnapshots", type: "int32" },
                { key: "luck", type: "int32" },
                { key: "territoriesTakenOver", type: "int32" },
                { key: "territoriesLost", type: "int32" },
                { key: "territoriesHeld", type: "int32" },
                { key: "highestNumberOfTerritoriesHeld", type: "int32" },
                { key: "gangMembersRecruited", type: "int32" },
                { key: "enemyGangMembersKilled", type: "int32" },
                { key: "friendlyGangMembersKilled", type: "int32" },
                { key: "horseshoesCollected", type: "int32" },
                { key: "totalHorseshoes", type: "int32" },
                { key: "oystersCollected", type: "int32" },
                { key: "totalOysters", type: "int32" },
                { key: "calories", type: "int32" },
                { key: "twoPlayerRampageBestTime", type: "int32" },
                { key: "twoPlayerCarRampageBestTime", type: "int32" },
                { key: "twoPlayerOnFootRampageBestTime", type: "int32" },
                { key: "twoPlayerChopperRampageBestTime", type: "int32" },
                { key: "twoPlayerBikeRampageBestTime", type: "int32" },
                { key: "keepieUppyBestTime", type: "int32" },
                { key: "progressWithDenise", type: "int32" },
                { key: "progressWithMichelle", type: "int32" },
                { key: "progressWithHelena", type: "int32" },
                { key: "progressWithBarbara", type: "int32" },
                { key: "progressWithKatie", type: "int32" },
                { key: "progressWithMillie", type: "int32" },
                { key: "bestPositionInLowriderRace", type: "int32" },
                { key: "bestTimeInLowriderRace", type: "int32" },
                { key: "bestPositionInLittleLoop", type: "int32" },
                { key: "bestTimeInLittleLoop", type: "int32" },
                { key: "bestPositionInBackroadWanderer", type: "int32" },
                { key: "bestTimeInBackroadWanderer", type: "int32" },
                { key: "bestPositionInCityCircuit", type: "int32" },
                { key: "bestTimeInCityCircuit", type: "int32" },
                { key: "bestPositionInVinewood", type: "int32" },
                { key: "bestTimeInVinewood", type: "int32" },
                { key: "bestPositionInFreeway", type: "int32" },
                { key: "bestTimeInFreeway", type: "int32" },
                { key: "bestPositionInIntoTheCountry", type: "int32" },
                { key: "bestTimeInIntoTheCountry", type: "int32" },
                { key: "bestPositionInBadlandsA", type: "int32" },
                { key: "bestTimeInBadlandsA", type: "int32" },
                { key: "bestPositionInBadlandsB", type: "int32" },
                { key: "bestTimeInBadlandsB", type: "int32" },
                { key: "bestPositionInDirtbikeDanger", type: "int32" },
                { key: "bestTimeInDirtbikeDanger", type: "int32" },
                { key: "bestPositionInBanditoCounty", type: "int32" },
                { key: "bestTimeInBanditoCounty", type: "int32" },
                { key: "bestPositionInGoGoKart", type: "int32" },
                { key: "bestTimeInGoGoKart", type: "int32" },
                { key: "bestPositionInSanFierroFastlane", type: "int32" },
                { key: "bestTimeInSanFierroFastlane", type: "int32" },
                { key: "bestPositionInSanFierroHills", type: "int32" },
                { key: "bestTimeInSanFierroHills", type: "int32" },
                { key: "bestPositionInCountryEndurance", type: "int32" },
                { key: "bestTimeInCountryEndurance", type: "int32" },
                { key: "bestPositionInSfToLv", type: "int32" },
                { key: "bestTimeInSfToLv", type: "int32" },
                { key: "bestPositionInDamRider", type: "int32" },
                { key: "bestTimeInDamRider", type: "int32" },
                { key: "bestPositionInDesertTricks", type: "int32" },
                { key: "bestTimeInDesertTricks", type: "int32" },
                { key: "bestPositionInLvRingroad", type: "int32" },
                { key: "bestTimeInLvRingroad", type: "int32" },
                { key: "bestTimeInWorldWarAces", type: "int32" },
                { key: "bestTimeInBarnstorming", type: "int32" },
                { key: "bestTimeInMilitaryService", type: "int32" },
                { key: "bestTimeInChopperCheckpoint", type: "int32" },
                { key: "bestTimeInWhirlyBirdWaypoint", type: "int32" },
                { key: "bestTimeInHeliHell", type: "int32" },
                { key: "driveThruMissionAccomplished", type: "bool32" },
                { key: "managementIssuesMissionAccomplished", type: "bool32" },
                { key: "fiveFiveFiveWeTipMissionAccomplished", type: "bool32" },
                { key: "yayKaBoomBoomMissionAccomplished", type: "bool32" },
                { key: "fishInABarrelMissionAccomplished", type: "bool32" },
                { key: "breakingTheBankAtCaligulasMissionAccomplished", type: "bool32" },
                { key: "aHomeInTheHillsMissionAccomplished", type: "bool32" },
                { key: "unknownStat309", type: "bool32" },
                { key: "rydersMissionRobbingUncleSamAccomplished", type: "bool32" },
                { key: "mikeTorenoMissionAccomplished", type: "bool32" },
                { key: "architecturalEspionageMissionAccomplished", type: "bool32" },
                { key: "jizzyMissionAccomplished", type: "bool32" },
                { key: "reunitingTheFamiliesMissionAccomplished", type: "bool32" },
                { key: "smallTownBankMissionAccomplished", type: "bool32" },
                { key: "photoOpportunityMissionAccomplished", type: "bool32" },
                { key: "donPeyoteMissionAccomplished", type: "bool32" },
                { key: "localLiquorStoreMissionAccomplished", type: "bool32" },
                { key: "badlandsMissionAccomplished", type: "bool32" },
                { key: "monsterMissionAccomplished", type: "bool32" },
                { key: "hiddenPackagesFound", type: "int32" },
                { key: "tagsSprayed", type: "int32" }, // SCM 322 can differ from the tag pool.
                { key: "greenSabreTransitionCompleted", type: "bool32" },
                { key: "gangMembersKilled", type: "int32" },
                { key: "criminalsKilled", type: "int32" },
                { key: "mostFavoriteRadioStation", type: "int32" },
                { key: "casinoArcUnlocked", type: "bool32" },
                { key: "theMeatBusinessMissionAccomplished", type: "bool32" },
                { key: "stMarksBistroMissionAccomplished", type: "bool32" },
                { key: "interdictionMissionAccomplished", type: "bool32" },
                { key: "learningToFlyMissionAccomplished", type: "bool32" },
                { key: "blackProjectMissionAccomplished", type: "bool32" },
                { key: "greenGooMissionAccomplished", type: "bool32" },
                { key: "moneyLostGambling", type: "int32" },
                { key: "riotMissionAccomplished", type: "bool32" },
                { key: "fiveFiveFiveWeTipCompletionMilestone", type: "bool32" },
                { key: "housePartyMilestoneReached", type: "bool32" },
                { key: "areYouGoingToSanFierroMissionAccomplished", type: "bool32" },
                { key: "highNoonMissionAccomplished", type: "bool32" },
                { key: "theGreenSabreMissionAccomplished", type: "bool32" },
                { key: "catalinaRobberyArcStarted", type: "bool32" },
                { key: "farewellMyLoveRaceStarted", type: "bool32" },
                {
                    key: "pedKillsByType",
                    type: "array",
                    content: { contentMode: "primitive", elementType: "int32" },
                    size: { sizeMode: "fixed", count: 32 },
                },
                { key: "lastMissionPassedKey", type: "text", length: 8, encoding: "ascii" },
                {
                    key: "radioStationListenTimes",
                    type: "array",
                    content: { contentMode: "primitive", elementType: "int32" },
                    size: { sizeMode: "fixed", count: 14 },
                },
                {
                    key: "missionAttempts",
                    type: "array",
                    content: { contentMode: "primitive", elementType: "int32" },
                    size: { sizeMode: "fixed", count: 100 },
                },
                {
                    // The game writes only each stat message's displayed byte, not its full in-memory struct.
                    key: "statMessagesDisplayed",
                    type: "array",
                    content: { contentMode: "primitive", elementType: "bool8" },
                    size: { sizeMode: "fixed", count: 128 },
                },
            ],
        },
        {
            id: "block17-setPieces",
            orderType: "sequence",
            sizeGuard: 0x1a44,
            fields: [
                { key: "numSetPieces", type: "uint32" }, // Active count; the full physical array follows.
                {
                    key: "setPieces",
                    type: "array",
                    content: { contentMode: "schema", schema: "setPieceSchema" },
                    size: { sizeMode: "fixed", count: 210 },
                },
            ],
        },
        {
            id: "block18-streamingInfo",
            orderType: "sequence",
            sizeGuard: 0x66cc,
            fields: [
                {
                    // One byte per model ID; 0xff denotes an unloaded model in the reconstructed writer.
                    key: "modelStreamingFlags",
                    type: "array",
                    content: {
                        contentMode: "bitfields",
                        size: 1,
                        sentinel: 0xff,
                        bits: [
                            { key: "unknownBit0", bit: 0 },
                            { key: "gameRequired", bit: 1 },
                            { key: "missionRequired", bit: 2 },
                            { key: "keepInMemory", bit: 3 },
                            { key: "priorityRequest", bit: 4 },
                            { key: "loadingScene", bit: 5 },
                            { key: "unknownBit6", bit: 6 },
                            { key: "unknownBit7", bit: 7 },
                        ],
                    },
                    size: { sizeMode: "fixed", count: 26316 },
                },
            ],
        },
        {
            id: "block19-pedRelationships",
            orderType: "sequence",
            sizeGuard: 0x280,
            fields: [
                {
                    key: "relationshipsByPedType",
                    type: "array",
                    content: { contentMode: "schema", schema: "pedRelationshipSchema" },
                    size: { sizeMode: "fixed", count: 32 },
                },
            ],
        },
        {
            id: "block20-tags",
            orderType: "sequence",
            fields: [
                {
                    // The original PC loader uses the initialized tag pool. Alpha > 228 counts as complete.
                    key: "tagAlphas",
                    type: "array",
                    content: { contentMode: "primitive", elementType: "uint8" },
                    size: { sizeMode: "prefix" },
                },
            ],
        },
        {
            id: "block21-iplStore",
            orderType: "sequence",
            fields: [
                {
                    // The capacity prefix includes slot 0 (generic), which has no saved flag.
                    // Array index i represents pool slot i + 1.
                    key: "iplRequestFlags",
                    type: "array",
                    content: { contentMode: "primitive", elementType: "bool8" },
                    size: { sizeMode: "prefix", adjustment: -1 },
                },
            ],
        },
        {
            id: "block22-shopping",
            orderType: "sequence",
            fields: [
                {
                    key: "priceModifiers",
                    type: "array",
                    content: { contentMode: "schema", schema: "shoppingPriceModifierSchema" },
                    size: { sizeMode: "prefix" },
                },
                {
                    // Indexed by item row in the prices section of shopping.dat.
                    key: "itemsPurchased",
                    type: "array",
                    content: { contentMode: "primitive", elementType: "bool8" },
                    size: { sizeMode: "prefix" },
                },
            ],
        },
        {
            id: "block23-gangWars",
            orderType: "sequence",
            sizePrefix: { type: "uint32", validate: false },
            sizeGuard: 0x58,
            fields: [
                { key: "enabled", type: "bool8" },
                { key: "_align1", type: "opaque", length: 3 },
                { key: "offensiveStage", type: "uint32" },
                { key: "offensiveStageStartedAt", type: "uint32" },
                { key: "zoneInfoIndex", type: "int32" },
                { key: "navigationZoneIndex", type: "int32" },
                { key: "playerCoordsAtStart", type: "vec3" },
                { key: "primaryEnemyGangId", type: "uint32" },
                { key: "secondaryEnemyGangId", type: "uint32" },
                { key: "warFerocity", type: "int32" },
                { key: "playerLastInAreaAt", type: "uint32" },
                { key: "defensiveStage", type: "uint32" },
                { key: "timeUntilNextAttack", type: "float32" },
                { key: "attackCoords", type: "vec3" },
                { key: "fightTimer", type: "uint32" },
                { key: "attackRadarBlipHandle", type: "int32" },
                { key: "playerNearby", type: "bool8" },
                { key: "_align2", type: "opaque", length: 3 },
                { key: "territoryControlledFraction", type: "float32" },
                { key: "difficulty", type: "float32" },
            ],
        },
        {
            id: "block24-stuntJumps",
            orderType: "sequence",
            fields: [
                {
                    key: "jumps",
                    type: "array",
                    content: { contentMode: "schema", schema: "stuntJumpSchema" },
                    size: { sizeMode: "prefix" },
                },
            ],
        },
        {
            id: "block25-entryExits",
            orderType: "sequence",
            fields: [
                {
                    key: "entryExitStack",
                    type: "array",
                    content: { contentMode: "primitive", elementType: "uint16" },
                    size: { sizeMode: "prefix" },
                },
                {
                    key: "connections",
                    type: "array",
                    content: { contentMode: "schema", schema: "entryExitConnectionSchema" },
                    size: { sizeMode: "terminator", type: "int16", value: -1 },
                },
            ],
        },
        {
            id: "block26-radio",
            orderType: "sequence",
            sizeGuard: 0xefc,
            fields: [
                {
                    // The station index follows eRadioID, including User Tracks and Off.
                    key: "stationHistories",
                    type: "array",
                    content: { contentMode: "schema", schema: "radioStationHistorySchema" },
                    size: { sizeMode: "fixed", count: 14 },
                },
                { key: "progressSnapshot", type: "struct", schema: "radioProgressSnapshotSchema" },
                // The reconstructed reset sets day, hour, duration, and index to 0xff.
                { key: "lastProgressChangeDayOfMonth", type: "uint8" },
                { key: "lastProgressChangeHour", type: "uint8" },
                { key: "specialBanterWindowHours", type: "uint8" },
                // 1: city transition, 2: mission, 3: idle or expired.
                { key: "specialBanterState", type: "uint8" },
                { key: "specialBanterIndex", type: "uint8" },
            ],
        },
        {
            id: "block27-user3dMarkers",
            orderType: "sequence",
            sizeGuard: 0x8c,
            fields: [
                {
                    key: "markers",
                    type: "array",
                    content: { contentMode: "schema", schema: "user3dMarkerSchema" },
                    size: { sizeMode: "fixed", count: 5 },
                },
            ],
        },
    ],
} as const satisfies SaveMetadata;

export type GtaSave = InferSave<typeof saveMetadata>;
export type VerboseGtaSave = InferSave<typeof saveMetadata, "verbose">;

// Selection preserves file metadata but loses the fixed positions of modeled blocks.
type SelectedMetadata<M extends SaveMetadata> = M extends SaveMetadata ? Omit<M, "blocks"> & {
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
