import type { propertyTextKeys } from "../internal/domains";

type PropertyKey = typeof propertyTextKeys[number];

export type ReferenceResult<Value> =
    | { kind: "resolved"; value: { kind: "record"; record: Value } | { kind: "none" } }
    | { kind: "invalidReference" }
    | { kind: "staleReference" };

export type PickupMeaning =
    | { kind: "emptySlot" }
    | { kind: "money"; amount: number }
    | { kind: "assetRevenue"; balance: number; cap: number; perDay: number }
    | { kind: "property"; status: "locked"; textKey?: PropertyKey }
    | { kind: "property"; status: "forSale"; price: number; textKey?: PropertyKey }
    | { kind: "weapon"; weaponId: number; ammunition: number; source: "stored" | "default" | "empty" }
    | { kind: "bonus"; code: number }
    | { kind: "other"; type: string };
