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

export type ParsedFlags = Record<string, boolean>;

export interface ParsedStruct {
    [key: string]: ParsedValue;
}

export type ParsedValue =
    | null
    | ParsedPrimitive
    | Vec2
    | Vec3
    | ParsedFlags
    | ParsedStruct
    | ParsedValue[];
