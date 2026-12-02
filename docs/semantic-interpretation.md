# Semantic interpretation

The semantic API interprets values from the [classic PC save format](save-format.md). It runs after parsing and leaves the parsed object intact. The reference catalogs are bundled with the engine and work in the browser without access to a game installation. The binary reader and writer use their own format metadata.

## Field associations

Import the functions from `gtasa-save-engine/semantic`. Pass the registered schema name or the full block ID, followed by the field key. For a bitfield member, pass a key such as `flags.propertyTextIndex`. Field associations and catalog tables are encapsulated behind the semantic API.

```ts
import {
    convert, hasConversion, hasIdResolver, hasIndexResolver,
    resolveId, resolveIndex,
} from "gtasa-save-engine/semantic";

const channel = resolveIndex("storedCarSchema", "colors", 0);
const weapon = resolveId("weaponSchema", "weaponType", 30);
const heading = convert("carGenSchema", "headingPacked", 64);

for (const [field, value] of Object.entries(parsedRecord)) {
    if (hasIdResolver(schema, field)) {
        const result = resolveId(schema, field, value);
        if (result.kind === "resolved") consume(result.value);
    }
    if (hasConversion(schema, field)) {
        const result = convert(schema, field, value);
        if (result.kind === "resolved") consume(result.value);
    }
}
```

Use `hasIndexResolver(schema, field)` while traversing array declarations. Pass the physical zero-based index to `resolveIndex`. For an association defined on array elements, call `resolveId` or `convert` with each element's value. For a conversion defined on the whole vector or color array, pass the array itself. An attribute can have both positional and value-based interpretations. Use the documented operation for each field when choosing between an array and its elements. Programmatic discovery of that distinction is deferred to Chronicle development. A stored-car color index selects a palette entry, while the element's position selects the vehicle's color channel.

Each operation returns a discriminated result:

| `kind` | Meaning |
| --- | --- |
| `resolved` | The value was interpreted. Known sentinels are successful results. |
| `noResolver` | No association exists for the schema and field in this operation. |
| `invalidInput` | The input has the wrong shape, representation or index syntax. |
| `unknownValue` | The input is representable but the reference catalog or applicable conversion cannot interpret it. |

## Catalog data

Model IDs, vehicle colors and upgrades, weapon models, clothing resource hashes, shopping items, tag slots, mission slots and English labels are available through the public API. These lookups use a single classic PC reference profile. A save's recorded build ID does not establish which resources its installation used.

```ts
import { resolveId, resolveIndex, resolveTextKey } from "gtasa-save-engine/semantic";

const car = resolveId("storedCarSchema", "modelId", 411);
// Resolved model with technical name "infernus" and the display key "INFERNU".
const purchase = resolveIndex("block22-shopping", "itemsPurchased", 0);
// Resolved item with technical name "bnt_b_sc_l" and the display key "BMBLBS".
const locality = resolveId("zoneInfoSchema", "zoneGxtKey", "SUNMA");
const mission = resolveId("block16-stats", "lastMissionPassedKey", "SWEET_1");

if (car.kind === "resolved" && car.value.kind === "model" && car.value.textKey !== undefined) {
    const displayName = resolveTextKey(car.value.textKey);
}
if (purchase.kind === "resolved" && purchase.value.kind === "purchase") {
    const displayName = resolveTextKey(purchase.value.textKey);
}
```

### Verified coverage and profile differences

- The reference catalog has 14,832 model IDs, 127 palette slots, 192 upgrade IDs, 46 weapon model associations, 542 clothing resource names and 544 purchase rows. It follows the IDE and IPL registrations in `default.dat` and `gta.dat`, uses `weapon.dat` and `carmods.dat` for weapon models and upgrades, and indexes `shopping.dat` purchases by row within `prices`. Clothing candidates come from filenames in the `player.img` directory. Lookups use the game's uppercase CRC and distinguish DFF from TXD. Multiple matches remain candidates.
- The source palette has a malformed line `77.93,96` at index 98. The inspected reader scans with `%d %d %d` and reuses the channel outputs between rows. The line assigns red and leaves green and blue from index 97. The reference result is `77,132,149`. An installation that repairs the source line can instead produce `77,93,96`.
- The tag catalog maps all 100 `tagAlphas` slots to model IDs and positions in the verified initialization order. The positions match the 100 ordinal-linked Savegame Editor markers. Seven GTASnP maps yielded the expected pending positions for their saves. The extractor checks this order against the fingerprint of ordered model IDs and binary32 coordinates. Public guide numbers and map marker IDs can use other orders. [Tag order evidence](research-findings.md#tag-slot-order)
- The 100 mission attempt slots give SCM offsets and nearby script-name candidates. These candidates do not establish an association between the attempt index and a mission title. The stored attempt value `-1` is interpreted separately as a completed attempt.

### English labels

The extractor intersects the following key sets with `MAIN` in the verified classic PC English GXT. It decodes the labels to Unicode and stores the technical keys alongside them.

| Category | Requested keys | Labels found |
| --- | ---: | ---: |
| Last completed mission or activity | 127 | 127 |
| Locality | 172 | 170 |
| Vehicle | 209 | 200 |
| Shopping item | 544 | 541 |
| Distinct total | 1,050 | 1,036 |

Mission keys come from 102 literal SCM completion keys and 25 entries in its race-name array. Locality keys come from zone files and the startup zones. Vehicle keys come from the IDE game-name column for all 212 vehicle slots. Item keys come from the `prices` rows. `BMX` and `NRG500` are shared between vehicle and mission lookups.

The source GXT has no label for these 14 keys. Model and item lookups retain their original keys. An individual text lookup for any of these keys returns `unknownValue`.

- **Localities** — `THEMAP`, `UNUSED`.
- **Vehicles** — `ARTICT1`, `ARTICT2`, `ARTICT3`, `BAGBOXA`, `BAGBOXB`, `FARMTR1`, `FRBOX`, `TUGSTAI`, `UTILTR1`.
- **Items** — `RUSHIG`, `RUSLOW`, `RUSMED`.

Only the selected labels are bundled. Dialogue, subtitles, help prompts and mission-local text tables are outside the selection. Property pickups still expose their known message keys and semantic state. The saved title (`saveNameGxt`) already contains encoded text and uses the Western GXT decoder directly.

### Regenerating the reference data

Consumers use the generated TypeScript module directly. To regenerate it during development, use Python 3, the default npm dependencies, and the reference game resources identified by SHA-256 in [reference-provenance.json](../packages/gtasa-save-engine/src/semantic/data/reference-provenance.json). Run from the repository root.

```sh
python3 scripts/save-semantics/extract.py /path/to/GTA-SA
python3 scripts/save-semantics/extract.py /path/to/GTA-SA --check
```

The generator writes `reference-data.ts` and its provenance manifest. Use `--english-gxt /path/to/american.gxt` if the verified English input is separate from the other reference files. This option is specific to maintainer regeneration. The expected English file also matches the XXH32 and XXH3 checksums independently cataloged for PC 1.0. [PC 1.0 file checksums](https://gist.github.com/Shivelight/0087493603aafce6e0f4860e30264206)

## Contextual operations

- `interpretPickup(pickup)` distinguishes unused slots, cash amounts, property prices, asset balances and limits, and weapon ammunition. The type selects the interpretation. Weapon grants also depend on the model and empty flag. A zero stored amount can select the game's default, while an empty pickup yields zero. For bonus objects the verified output is a code, with its meaning still open. Unconfirmed paths retain the known pickup type.
- `interpretRadarColor(blip)` combines the saved color code with the applicable bright or friendly flag. Values outside the palette enum are packed RGBA. The result uses the standard HUD palette. It conveys color, with visibility handled elsewhere.
- `interpretObjectOrientation(object)` reconstructs an orthogonal basis from the two saved vectors. A degenerate basis cannot identify an orientation. Individual packed vectors can also be converted through their field associations.
- `resolveSelectedWeapon(player)` follows the saved chosen slot. `resolvePlayerMarker(save)` and `resolveGangAttackMarker(save)` check the saved blip slot, generation and tracking flag. `resolveZonePopulation(zone, zones)` and `resolveGangWarZones(save)` look up the saved population and navigation indices in their corresponding arrays. Reference results distinguish a known absence from an invalid or stale reference.

Sources include the reconstructed [pickup grant and revenue paths](https://github.com/gta-reversed/gta-reversed/blob/bd648c350ab694fb1989e35af29083f100deebe7/source/game_sa/Pickup.cpp#L205), [radar handle validation](https://github.com/gta-reversed/gta-reversed/blob/bd648c350ab694fb1989e35af29083f100deebe7/source/game_sa/Radar.cpp#L227), [radar color selection](https://github.com/gta-reversed/gta-reversed/blob/bd648c350ab694fb1989e35af29083f100deebe7/source/game_sa/Radar.cpp#L932), [vehicle palette loader](https://github.com/gta-reversed/gta-reversed/blob/bd648c350ab694fb1989e35af29083f100deebe7/source/game_sa/Models/VehicleModelInfo.cpp#L1278), [tag registration](https://github.com/gta-reversed/gta-reversed/blob/bd648c350ab694fb1989e35af29083f100deebe7/source/game_sa/TagManager.cpp#L63), and the [field evidence index](field-evidence.md).

## Future semantic extensions

After Chronicle is consolidated, the same parsed data can support price overrides, paintjobs and vehicle component variations, radio history and special banter, stat-message identities, streaming and IPL resources, ENEX links, special-plate associations, collected pickup references and contextual timers. These are extensions of the semantic API. Their binary data remains available through the existing reader and writer.

Additional localization and dynamic catalogs for a user's installation are deferred. A future user-provided GXT import could replace the bundled English labels by key while retaining the technical model, item, coordinate and index mappings. Importing labels and deriving a technical profile from a different installation are separate operations.

Formatting, presentation, rendering, comparison between saves and inference about a playthrough belong in Chronicle.
