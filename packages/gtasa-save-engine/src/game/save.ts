import { parse as parseBinary } from "../binary/parser";
import { serialize as serializeBinary } from "../binary/serializer";
import type { ParseMode } from "../binary/types/parsedSave";
import { saveMetadata } from "./saveMetadata";
import type { GtaSave, GtaSaveInput, VerboseGtaSave } from "./types/saveGame";

export interface ParseOptions {
    mode?: ParseMode;
}

export function parse(rawData: Uint8Array, options?: { mode?: "concise" }): GtaSave;
export function parse(rawData: Uint8Array, options: { mode: "verbose" }): VerboseGtaSave;
export function parse(rawData: Uint8Array, options?: ParseOptions): GtaSave | VerboseGtaSave;
export function parse(rawData: Uint8Array, { mode = "concise" }: ParseOptions = {}): GtaSave | VerboseGtaSave {
    return parseBinary(rawData, { metadata: saveMetadata, mode });
}

export function serialize(save: GtaSaveInput): Uint8Array {
    return serializeBinary(save, saveMetadata);
}
