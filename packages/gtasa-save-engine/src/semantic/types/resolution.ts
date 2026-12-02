import type { Vec3 } from "../../binary/types/parsedSave";
import type { Rgb } from "./conversion";

export type IdValue =
    | { kind: "named"; id: number; name: string }
    | { kind: "special"; meaning: string }
    | { kind: "model"; id: number; name: string; section: string; textKey?: string; selection?: "cached" }
    | { kind: "textKey"; key: string }
    | { kind: "color"; id: number; rgb: Rgb }
    | { kind: "candidates"; hash: number; names: readonly string[] }
    | { kind: "text"; key: string; text: string };

export type IndexValue =
    | { kind: "named"; id: number; name: string }
    | { kind: "purchase"; section: string; name: string; textKey: string }
    | { kind: "tag"; modelId: number; position: Vec3; order: "classicPc" }
    | { kind: "missionSlot"; index: number; scriptOffset: number; scriptNameCandidate?: string }
    | { kind: "sector"; column: number; row: number; minX: number; minY: number; maxX: number; maxY: number };
