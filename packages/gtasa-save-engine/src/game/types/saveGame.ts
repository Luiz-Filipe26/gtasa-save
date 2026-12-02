import type { InferSave, InferSaveInput } from "../../binary/types/inferSave";
import type { saveMetadata } from "../saveMetadata";

export type GtaSave = InferSave<typeof saveMetadata>;
export type VerboseGtaSave = InferSave<typeof saveMetadata, "verbose">;
export type GtaSaveInput = InferSaveInput<typeof saveMetadata>;
