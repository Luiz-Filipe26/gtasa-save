type ModelRow = readonly [id: number, name: string, section: string];
export type WeaponRow = readonly [model: number, name: string, slot: number];

export interface CatalogSource {
    models: readonly ModelRow[];
    vehicleTextKeys: readonly (readonly [id: number, key: string])[];
    colors: readonly (readonly [red: number, green: number, blue: number])[];
    weapons: readonly WeaponRow[];
    purchases: readonly (readonly [section: string, name: string, textKey: string])[];
    tags: readonly (readonly [model: number, x: number, y: number, z: number])[];
    missions: readonly (readonly [offset: number, candidate: string | null])[];
    labels: readonly (readonly [key: string, label: string])[];
    clothing: readonly string[];
    upgrades: readonly number[];
}
