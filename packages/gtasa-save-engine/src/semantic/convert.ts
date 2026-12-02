import { findAssociation, type Associations } from "./internal/associations";
import type { Vec2, Vec3 } from "../binary/types/parsedSave";
import type { ConvertedValue, Rgba } from "./types/conversion";
import type { SemanticResult } from "./types/results";
import { decodeGxtText } from "./internal/text";

type Conversion = (value: unknown) => SemanticResult<ConvertedValue>;

function integer(value: unknown, min: number, max: number): value is number {
    return typeof value === "number" && Number.isInteger(value) && min <= value && value <= max;
}

function scaledVector(scale: number, dimensions: 2 | 3): Conversion {
    return value => {
        if (!value || typeof value !== "object") return { kind: "invalidInput" };
        const { x, y, z } = value as Partial<Vec3>;
        if (!integer(x, -32768, 32767) || !integer(y, -32768, 32767)) return { kind: "invalidInput" };
        if (dimensions === 2) return { kind: "resolved", value: { x: x / scale, y: y / scale } };
        if (!integer(z, -32768, 32767)) return { kind: "invalidInput" };
        return { kind: "resolved", value: { x: x / scale, y: y / scale, z: z / scale } };
    };
}

function packedDirection(scale: number): Conversion {
    return value => {
        if (!Array.isArray(value) || value.length !== 3) return { kind: "invalidInput" };
        const [x, y, z]: unknown[] = value;
        return integer(x, -128, 127) && integer(y, -128, 127) && integer(z, -128, 127)
            ? { kind: "resolved", value: { x: x / scale, y: y / scale, z: z / scale } }
            : { kind: "invalidInput" };
    };
}

const zoneBounds: Conversion = value => {
    if (!Array.isArray(value) || value.length !== 3) return { kind: "invalidInput" };
    const [x, y, z]: unknown[] = value;
    return integer(x, -32768, 32767) && integer(y, -32768, 32767) && integer(z, -32768, 32767)
        ? { kind: "resolved", value: { x, y, z } } : { kind: "invalidInput" };
};

const lowByte: Conversion = value => integer(value, 0, 0xffffffff)
    ? { kind: "resolved", value: value & 0xff } : { kind: "invalidInput" };
const worldPosition = scaledVector(8, 3);
const setPiecePosition = scaledVector(4, 2);
const objectDirection = packedDirection(127);

function mask(bits: Readonly<Record<number, string>>, width: number): Conversion {
    return value => {
        if (!integer(value, 0, 2 ** width - 1)) return { kind: "invalidInput" };
        const names: string[] = [];
        let remainingBits = value;
        for (const [index, name] of Object.entries(bits)) {
            const bit = 2 ** Number(index);
            if ((value & bit) !== 0) {
                names.push(name);
                remainingBits -= bit;
            }
        }
        return { kind: "resolved", value: { names, remainingBits } };
    };
}

const conversions = {
    pickupSchema: { coordsPacked: worldPosition },
    carGenSchema: {
        coordsPacked: worldPosition,
        headingPacked: value => integer(value, 0, 255)
            ? { kind: "resolved", value: value * 360 / 256 } : { kind: "invalidInput" },
    },
    setPieceSchema: {
        areaCorner1Packed: setPiecePosition, areaCorner2Packed: setPiecePosition,
        spawnCoord1Packed: setPiecePosition, spawnCoord2Packed: setPiecePosition,
        targetCoord1Packed: setPiecePosition, targetCoord2Packed: setPiecePosition,
    },
    objectStateSchema: {
        rightVectorPacked: objectDirection, forwardVectorPacked: objectDirection,
        entityFlags: mask({
            0: "Uses collision", 1: "Collision processed", 2: "Static", 3: "Has contacted", 4: "Stuck",
            5: "Safe position", 6: "Postponed processing", 7: "Visible", 8: "Big building",
            9: "Render damaged model", 10: "Retain during streaming", 11: "Remove from world", 12: "Hit wall",
            13: "Being rendered", 14: "Draw last", 15: "Distance fade", 16: "No shadows on entity",
            17: "Offscreen", 18: "Static pending collision", 19: "Do not stream", 20: "Underwater",
            21: "Pre-render effects", 22: "Temporary building", 23: "Skip hierarchy update",
            24: "Road sign text", 25: "Super-low LOD displayed", 26: "Procedural object", 27: "Backface culling",
            28: "Directional light object", 29: "Low streaming priority", 30: "Tunnel", 31: "Tunnel transition",
        }, 32),
        objectFlags: mask({
            0: "Pickup", 2: "Property for sale pickup", 3: "Pickup out of stock", 4: "Broken glass",
            5: "Glass broken completely", 6: "Exploded", 7: "Changes vehicle color", 8: "Lamp post",
            9: "Targetable", 10: "Broken", 11: "Train crossing enabled", 12: "Photographed",
            13: "Liftable", 14: "Door moving", 15: "Door open", 16: "No model", 17: "Scaled",
            18: "Magnet attachable", 19: "Damaged", 22: "Fading in", 23: "Collision brightness",
            24: "Enable disabled attractors", 25: "Do not render", 26: "Alternate fade-in flag",
        }, 32),
    },
    storedCarSchema: {
        forwardDirectionPacked: packedDirection(100),
        handlingFlags: mask({
            0: "1G boost", 1: "2G boost", 2: "NPC anti-roll", 3: "NPC neutral handling",
            4: "No handbrake", 5: "Rear-wheel steering", 6: "Handbrake rear-wheel steering",
            7: "Alternate steering", 8: "Front wheels narrow 2", 9: "Front wheels narrow",
            10: "Front wheels wide", 11: "Front wheels wide 2", 12: "Rear wheels narrow 2",
            13: "Rear wheels narrow", 14: "Rear wheels wide", 15: "Rear wheels wide 2",
            16: "Hydraulic geometry", 17: "Hydraulics installed", 18: "No hydraulics", 19: "Nitrous installed",
            20: "Off-road ability", 21: "Off-road ability 2", 22: "Halogen lights", 23: "Rear wheels first",
            24: "Use maximum speed limit", 25: "Lowrider", 26: "Street racer", 28: "Swinging chassis",
        }, 32),
    },
    user3dMarkerSchema: { red: lowByte, green: lowByte, blue: lowByte },
    zoneInfoSchema: { coordsMin: zoneBounds, coordsMax: zoneBounds },
    "block10-zones": {
        mapFogArray: value => integer(value, 0, 255)
            ? { kind: "resolved", value: value !== 0 } : { kind: "invalidInput" },
    },
    zonePopulationSchema: {
        rgbaColor: value => {
            if (!Array.isArray(value) || value.length !== 4) return { kind: "invalidInput" };
            const [red, green, blue, alpha]: unknown[] = value;
            return integer(red, 0, 255) && integer(green, 0, 255) && integer(blue, 0, 255) && integer(alpha, 0, 255)
                ? { kind: "resolved", value: { red, green, blue, alpha } } : { kind: "invalidInput" };
        },
        "pedPopulation.allowedRaceMask": mask({ 0: "Black", 1: "White", 2: "Asian", 3: "Hispanic" }, 4),
    },
    "block20-tags": {
        tagAlphas: value => integer(value, 0, 255)
            ? { kind: "resolved", value: value > 228 } : { kind: "invalidInput" },
    },
    "block00-simpleVars": {
        saveNameGxt: value => {
            if (typeof value !== "string" || !/^(?:[0-9a-f]{2}){100}$/i.test(value)) return { kind: "invalidInput" };
            const firstNul = value.match(/^(?:[0-9a-f]{2})*?00/i);
            if (!firstNul) return { kind: "unknownValue" };
            const text = decodeGxtText(firstNul[0]);
            return text === undefined ? { kind: "unknownValue" } : { kind: "resolved", value: text };
        },
    },
} satisfies Associations<Conversion>;

function findConversion(schema: string, field: string): Conversion | undefined {
    return findAssociation<Conversion>(conversions, schema, field);
}

export function hasConversion(schema: string, field: string): boolean {
    return findConversion(schema, field) !== undefined;
}

export function convert(schema: string, field: string, value: unknown): SemanticResult<ConvertedValue> {
    return findConversion(schema, field)?.(value) ?? { kind: "noResolver" };
}
