import type { Vec2, Vec3 } from "../../binary/types/parsedSave";

export interface Rgb {
    red: number;
    green: number;
    blue: number;
}

export interface Rgba extends Rgb {
    alpha: number;
}

export type ConvertedValue = number | string | boolean | Vec2 | Vec3 | Rgba
    | { names: readonly string[]; remainingBits: number };
