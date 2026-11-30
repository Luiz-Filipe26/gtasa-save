export interface Vec2 {
    x: number;
    y: number;
}

export interface Vec3 {
    x: number;
    y: number;
    z: number;
}

export type ParsedPrimitive = number | boolean | string;

export type ParsedText = string | { invalidBytes: string };

export type ParseMode = "concise" | "verbose";

export interface ParsedStruct {
    [key: string]: ParsedValue | undefined;
}

export type ParsedValue =
    | null
    | ParsedPrimitive
    | Vec2
    | Vec3
    | ParsedText
    | ParsedStruct
    | ParsedValue[];
