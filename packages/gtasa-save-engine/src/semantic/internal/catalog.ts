import { referenceData } from "../data/reference-data";
import type { WeaponRow } from "../types/catalog";

export const catalog = {
    models: new Map(referenceData.models.map(row => [row[0], row])),
    vehicleTextKeys: new Map(referenceData.vehicleTextKeys),
    colors: referenceData.colors,
    weapons: indexWeapons(),
    purchases: referenceData.purchases,
    tags: referenceData.tags,
    missions: referenceData.missions,
    labels: new Map(referenceData.labels),
    clothing: indexClothing(),
    upgrades: new Set(referenceData.upgrades),
};

function indexWeapons(): Map<number, WeaponRow[]> {
    const weapons = new Map<number, WeaponRow[]>();
    for (const row of referenceData.weapons) {
        const candidates = weapons.get(row[0]) ?? [];
        candidates.push(row);
        weapons.set(row[0], candidates);
    }
    return weapons;
}

function indexClothing(): Map<number, string[]> {
    const clothing = new Map<number, string[]>();
    for (const filename of referenceData.clothing) {
        const key = gameKey(filename.slice(0, -4));
        const names = clothing.get(key) ?? [];
        names.push(filename);
        clothing.set(key, names);
    }
    return clothing;
}

function gameKey(name: string): number {
    let crc = 0xffffffff;
    for (const char of name.toUpperCase()) {
        crc ^= char.charCodeAt(0);
        for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
    }
    return crc >>> 0;
}
