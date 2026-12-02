import type { saveMetadata } from "../../game/saveMetadata";

type Blocks = typeof saveMetadata.blocks[number];
type Schemas = typeof saveMetadata.schemas & { [Block in Blocks as Block["id"]]: Block };

type FieldPath<Field> = Field extends { key: infer Key extends string; type: infer Type }
    ? Type extends "align" | "sizeGuard" ? never
        : Field extends { bits: readonly { key: infer Bit extends string }[] } ? Key | `${Key}.${Bit}`
        : Key
    : never;

export type Associations<Operation, Kind extends "value" | "index" = "value"> = {
    [Schema in keyof Schemas]?: Partial<Record<FieldPath<Kind extends "index"
        ? Extract<Schemas[Schema]["fields"][number], { type: "array" }>
        : Schemas[Schema]["fields"][number]>, Operation>>;
};

export function findAssociation<Operation>(
    registry: Readonly<Record<string, Readonly<Record<string, Operation>>>>,
    schema: string,
    field: string,
): Operation | undefined {
    return Object.hasOwn(registry, schema) && Object.hasOwn(registry[schema], field) ? registry[schema][field] : undefined;
}
