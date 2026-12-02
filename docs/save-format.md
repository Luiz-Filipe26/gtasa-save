# GTA San Andreas save format for classic PC

This guide describes the standard classic PC `.b` profile modeled by the engine. The [binary layout](binary-layout.md) lists the exact field order, offsets, widths and conditions. The [field evidence index](field-evidence.md) separates evidence for storage, meaning and disposal, and the [research findings](research-findings.md) explain discrepancies and how to reproduce selected checks.

## File structure

A standard file is **202,752 bytes** (`0x31800`). It contains **28 blocks in a fixed order**, followed by padding and a four-byte little-endian checksum. Every block starts with the five ASCII bytes `42 4C 4F 43 4B` (`BLOCK`, no NUL). The signature does not encode a block number or length. The reader determines the next boundary by consuming the current block according to its layout. Empty blocks still have a signature. Block 00 starts at file offset zero, and block 01 starts at `0x13D` because block 00 has a `0x138`-byte body.

```text
[BLOCK][00 body][BLOCK][01 body] ... [BLOCK][27 body][tail][uint32 checksum]
```

The tail starts immediately after the fifth user marker record in block 27 and ends before `0x317FC`. It has no gameplay interpretation. The original writer observed in the investigation uses a `0xC800`-byte work buffer and extends its final write into unchanged buffer contents to reach the target size. As a result, signatures and other payload patterns can reappear in the tail. A signature search can also find that byte sequence in actual fields. Read sequentially from known boundaries.

The final word is the sum of every preceding **unsigned byte**, including signatures and tail, modulo 2³². The maximum sum for this profile is below 2³². Compare the computed sum with the stored word before parsing blocks. The sum detects some changes but does not authenticate a file or validate its fields. The engine requires the standard size even though the inspected game's reader accepts certain other aligned lengths. [File integrity findings](research-findings.md#the-file-tail-and-checksum).

## Representation

- Multibyte integers use little-endian order. Signed integers are two's complement. `float32` is IEEE 754 binary32. Non-finite values can be stored and are retained as numbers by the parser. A JSON dump turns them into `null`, which also represents the streaming sentinel in parsed data. For diagnosis, inspect the typed parse or the bytes directly.
- `bool8` and `bool32` consume a byte and a four-byte word, respectively. Zero decodes as false and any other bit pattern as true. The widths matter even when all observed values are zero or one.
- Vectors store consecutive components in X/Y[/Z] order. Ordinary vectors contain floats. Packed vectors contain signed halfwords. A packed component's scale belongs to its subsystem. Divide by 8 for pickups and vehicle generators and by 4 for set pieces. The car generator's packed heading advances by `360 / 256` degrees per count, wrapping after a full turn.
- A bitfield is read as an unsigned word. Bit 0 is the least significant bit. Single bits are booleans and ranges are inclusive unsigned subfields. Preserve unknown bits. When a sentinel is defined, test the entire word first. In block 18, `0xFF` means there are no flags to apply for that resource, independently of all eight bit meanings.
- Fixed-capacity strings consume the whole field. A valid ASCII field uses the bytes before the first NUL. An invalid field, including a missing NUL, is represented by the whole buffer as `{ invalidBytes }` in the engine. This prevents a malformed name from shifting the cursor or losing the original evidence. The save title is already translated in the game's GXT encoding and is retained as opaque bytes.
- Some records copy memory, including alignment bytes or obsolete runtime pointers. A field marked disposable still takes up physical space. Concise output omits it, while verbose output exposes it. The writer accepts either representation, writing supplied values and emitting zeros for omitted disposable payloads subject to the declared framing.

### Counts, lengths, and terminators

A count can describe how many records are present or how many slots are occupied. The number of special plates and active set pieces does not determine the physical array length. The script-variable region uses a byte budget, and the IPL capacity includes a slot that has no corresponding flag. A count-prefixed array starts with a little-endian uint32. Read that word once, add the declared adjustment if any, then read the resulting number of elements. Counts stored in earlier fields are referenced directly and do not add another word before the array.

The ped, player extension, object, player info, and gang wars use a four-byte size prefix followed by a fixed-size body. In the examined original load paths the prefix value is skipped. The engine consumes the prefix and checks the fixed body consumption. The binary layout measures those fields from the **body start**, not from the prefix. A writer should emit the actual body size.

ENEX connections use a two-byte signed sentinel at an item boundary. The sentinel ends the list without flags or destination fields. A destination of `-1` within a complete record is still part of that record.

## Blocks in file order

### 00 · General state

The first body records build ID, translated title, Mission Pack ID, camera and region state, weather, clock state, settings, and selected cheat flags. Civil time (`SYSTEMTIME`) is for the saved slot, while `gameTimeMs` is the game timer used by other subsystems. Game clock fields and stored clock copies have separate purposes. A forced-weather value of `-1` leaves the weather unforced. The camera help countdown distinguishes zero, one and two. The cancel-entry hint latch is set when the game requests the player hint in the slow drag-out subtask. The waypoint uses a radar handle and the two `currentTown` members in blocks 00 and 10 are separate. [Layout](binary-layout.md#block00).

### 01 · Scripts

After a byte count and 32-bit cells of global SCM state, the file stores script brains, mission metadata, model swaps, invisible objects, blocked vehicle models, LOD links, attached animation groups, and active threads. SCM cell types depend on the target script; a consumer cannot infer them from the raw words. Model swap and visibility references carry a pool type and a one-based index; LOD references are separate. The 20 blocked vehicle model IDs are signed, with `-1` marking a free slot.

The 70 script brains each contain an eight-byte selector-dependent payload. Selectors 0/1 store model and chance, 3/5 store a name, and `-1` denotes an unused arm. Selectors 2/4 and other unmodeled arms retain opaque bytes. A thread stores a runtime image plus script-relative instruction and return offsets. The loader rebuilds list links and uses the relative offsets in place of the old absolute instruction pointer and return stack. Keep stack depth and the base pointer separate. The mission timestamp here is used by the speech logic and is distinct from the mission key in block 16. [Layout](binary-layout.md#block01) · [Script findings](research-findings.md#script-state).

### 02 · Player and object pools

Two counted lists store players and objects. A player record starts with a handle, model ID and ped type, then the ped state and player extension. The ped body carries coordinates, vitals, 13 weapon slots, current slot, area and other state. The loader recreates each weapon and restores the type, total ammo and clip; some internal weapon fields are not carried into that weapon. The player extension has a separate chosen weapon slot, wanted state and packed clothing keys. Its fat and muscle floats coexist with the statistics that drive progression.

An object has a handle and model ID followed by its prefixed body. Position is a float vector and two signed byte basis vectors are stored with scale 127. The game reconstructs the third axis. The removal deadline is an unsigned game-time value in milliseconds. Entity and object flags are separate words and the physical flag byte retains unknown bits. [Layout](binary-layout.md#block02) · [Player and object findings](research-findings.md#player-and-objects).

### 03 · Garages and stored vehicles

The block starts with garage count, charging flags, collection counters and help time. The 20×4 stored-car matrix is serialized column first: the file index for row `r` and column `c` is `c * 20 + r`. Every slot occupies `0x40` bytes, with model zero indicating a free slot. Saved forward vectors use signed byte components with scale 100. Do not infer that other slot data is disposable from model zero alone.

Counted garage records follow the matrix. Each records its type, door state, flags, geometry, timer and name. Door position is a float and the open deadline is an unsigned game timer. The door state code and closed flag are independent. Global free repaints and the individual garage's free-repaint flag are different policies. [Layout](binary-layout.md#block03) · [Garage findings](research-findings.md#garages-and-vehicles).

### 04 · Game logic

The block stores the count of after-death start points, the two policies for losing items after death or arrest, a game-state byte, and the last event time. Each optional start point stores a float position and angle. The sample has empty lists for this block; a synthetic load verified consumption of a nonempty entry but not the gameplay result. [Layout](binary-layout.md#block04).

### 05 · Road and path overrides

A count precedes records of six float bounds and two booleans. They retain which regions had path nodes toggled and whether the operation concerns vehicle paths. The loader reapplies the sequence, so keep the order. Two final alignment bytes complete each `0x1C`-byte record. [Layout](binary-layout.md#block05).

### 06 · Pickups

The payload contains 620 slots of 32 bytes, then a two-byte collected-reference write index, a one-byte count of remaining weapon pickup hints, and 20 references in ring-buffer order. References begin at **payload offset `0x4D83`**, with no alignment before the array. The position is three signed halfwords at scale 8. Pickup type determines the meaning of the shared value and time fields, including ammo, cash, revenue, last update, or respawn deadline. The property-text selector uses three bits of the flags byte.

The stored object pointer and visibility are coupled at load. For a nonzero type and nonzero pointer, the game zeros the pointer and clears visibility. If the pointer is already zero, it retains visibility. A type-zero slot retains both in the inspected loader. The serializer preserves both fields as stored, including for inactive records. [Layout](binary-layout.md#block06) · [Executable reproduction](research-findings.md#pickups).

### 07 · Phone information

Signature only in the examined classic PC layout. There is no payload. [Layout](binary-layout.md#block07).

### 08 · Restart positions

The game writes hospital and police lists separately, each with a 16-bit count. Position, heading and a minimum city progression stage select candidates. The general override position and the per-event override position/radius/heading have separate storage, as do the fade flags. A fixed-size structure for one point does not make the block fixed-size. [Layout](binary-layout.md#block08).

### 09 · Radar

All 175 blip slots occupy space. A referenced slot can be reused, so a handle carries both a slot and generation. Display mode, tracking and icon ID have independent meanings. A radar ENEX link is a one-based pool slot, with zero for no entry. The ENEX stack, connection indices and the player reference use different conventions. [Layout](binary-layout.md#block09) · [Cross-reference findings](research-findings.md#independent-state-and-cross-references).

### 10 · Zones and map fog

The town and counts precede three arrays: navigation zone records (`infoZones`), population/radar records (`popZones`) and map zone records (`mapZones`). A zone record has two eight-byte names, packed bounds, a signed population-info index and byte-sized type and island codes. Population records contain gang and dealer densities, RGBA, and packed population and radar settings. Their physical stride is 17 bytes.

The map reveal grid uses 100 bytes, with increasing X and inverted Y. Its separately restored opened-sector count does not always equal the number of marked cells. Keep both. A damaged zone name can affect lookup because the game compares the full fixed-size name in relevant paths. [Layout](binary-layout.md#block10) · [Text findings](research-findings.md#zones-and-text).

### 11 · Gangs

Ten records store a signed pedestrian group override, three alignment bytes and three weapon types. An override of `-1` leaves normal pedestrian selection active. This is gang equipment/configuration, separate from the directed relationships in block 19. [Layout](binary-layout.md#block11).

### 12 · Vehicle generators and special plates

The prefix stores a generator count and two processing counters. Each generator is its two-byte index followed by a `0x20`-byte body. Fields include model and color selection, compressed position, heading, probabilities, flags, delays, next generation deadline and vehicle handle. The deadline is at record offset `+0x16` including the index. A handle of `-1` indicates absence, while `0xFFFF` in the generation count means unlimited generations.

The occupied plate count precedes **15 physical slots**, each a signed generator index plus a 12-byte plate buffer. Index `-1` marks an unused slot. Plate text may use eight visible characters plus NUL within the 12-byte capacity. [Layout](binary-layout.md#block12) · [Vehicle findings](research-findings.md#garages-and-vehicles).

### 13 · Pedestrian generators

Signature only in the examined classic PC layout. [Layout](binary-layout.md#block13).

### 14 · Audio script objects

Signature only in the examined classic PC layout. [Layout](binary-layout.md#block14).

### 15 · Player info

The 40-byte prefixed body contains money, display money, player state, food and collectable counters, traffic densities, maximum health and armor, ability flags, and arrest audio state. The six ability booleans and two numeric maxima are distinct. Do not reconcile the displayed balance with the actual balance or substitute maxima for the current vitals in block 02. [Layout](binary-layout.md#block15).

### 16 · Statistics

The file stores 82 floats at stat IDs 0–81 and 223 words at IDs 120–342. There is no on-disk space for the ID gap. Some words are booleans with physical width four. Pedestrian kill counts, the latest mission's eight-byte localization key, station listen times, mission attempts, and 128 displayed-message bytes follow. Labels in the reconstructed enum can refer to a derived query rather than the persistent word, and a label alone does not establish units or gameplay semantics. The [evidence index](field-evidence.md#evidence-block16-stats) maps fields to stat IDs and recorded evidence. [Layout](binary-layout.md#block16).

### 17 · Set pieces

The active count and **210 physical slots** are separate. The `0x20`-byte record contains last generation time, two area corners, two spawn positions, two target positions and a type. All six positions are packed planar vectors in quarter world units. The inspected executable compares against the last generation time plus 40,000 ms. [Layout](binary-layout.md#block17) · [Scale and timer evidence](research-findings.md#set-pieces).

### 18 · Streaming

The 26,316 bytes follow global resource IDs and cover models, texture dictionaries, scripts and other resource classes. The writer uses `0xFF` when it has no loaded flags for the resource. The inspected loader skips that sentinel and ORs other bytes into currently loaded resources. This is different from the explicit IPL request state saved in block 21. Bits 0, 6 and 7 have no complete behavioral identification. [Layout](binary-layout.md#block18) · [Streaming findings](research-findings.md#streaming).

### 19 · Pedestrian relationships

Each of 32 pedestrian types has five unsigned 32-bit masks: respect, like, ignore, dislike and hate. Bits refer to the target pedestrian type. Relationships are directed and the masks are stored independently. The ignore mask is present even in files where every such word is zero. [Layout](binary-layout.md#block19).

### 20 · Tags

A stored count is followed by alpha bytes in the initialized tag pool order. For the verified classic PC profile, index `i` corresponds to the location at zero-based slot `i` in the [semantic catalog](semantic-interpretation.md#verified-coverage-and-profile-differences). The native reader examined uses its initialized pool when consuming the alpha bytes. Match both count and placement order to the intended resources for compatibility. Intermediate alpha is persisted. A tag counts as completed when alpha is **greater than 228**. The stat with ID 322 in block 16 is saved independently. [Layout](binary-layout.md#block20) · [Tag order evidence](research-findings.md#tag-slot-order).

### 21 · IPL store

The stored capacity includes slot 0, called `generic`. Flags are serialized for slots **1 through capacity minus one**, so output index `i` is pool slot `i + 1`. The flags record the persisted request policy for loaded placement resources, separately from the streaming table. A capacity count alone cannot prove that slot IDs map to the same IPL assets in another installation. [Layout](binary-layout.md#block21).

### 22 · Shopping

The file first stores a counted list of key/price overrides, followed by a separately counted byte array for purchases. The item key's domain depends on the shopping section and can be a model ID, weapon ID, code or name hash. Purchase flags follow item order in the `prices` section of the installed `shopping.dat`. [Layout](binary-layout.md#block22).

### 23 · Gang wars

The 88-byte prefixed body keeps offensive and defensive states, two zone references, gangs, positions, timers, radar handle, territory fraction and difficulty. The difficulty snapshot and current territory fraction have different producers and are frequently different. The PE uses a signed test for the fight countdown. That does not make the other timestamps signed or equivalent to the countdown. [Layout](binary-layout.md#block23).

### 24 · Stunt jumps

A count precedes in-use jump records. Each `0x44`-byte record stores launch and landing bounds, camera position, reward, discovered and completed flags, and trailing padding. The flags are not aliases for global counters. The layout does not supply a stable installation ID for every jump. [Layout](binary-layout.md#block24).

### 25 · Entrances and exits (ENEX)

A counted stack of 16-bit indices precedes directed connections. Each connection has a signed source index, a 16-bit flags word and a signed destination. A source of `-1` ends the list and consumes just two bytes. A destination of `-1` means unlinked. Indices are direct pool slots, while the radar uses a one-based association. Many flags have known transition effects; others have partial or no identification. Preserve them and keep source and destination direction. [Layout](binary-layout.md#block25) · [Transition findings](research-findings.md#gang-wars-and-enex).

### 26 · Radio

The block contains 14 station records of `0x110` bytes. Each carries 20 signed byte track indices and histories of 8, 40 and 15 signed 32-bit indices for station idents, adverts and DJ banter. Empty entries use `-1`. A progress snapshot follows those histories. The radio compares it to stats to detect changes. Separate bytes record when special banter was queued, its window, state and index. State codes include 1 for city progress, 2 for mission progress and 3 for inactive or expired. Several other bytes initialize to `0xFF`. [Layout](binary-layout.md#block26).

### 27 · User 3D markers

The last block contains five `0x1C`-byte slots, each with an in-use flag, padding, position and three stored 32-bit color channels. Rendering uses the low byte of each channel. The end of the fifth record is the logical end of the save, immediately followed by tail padding. [Layout](binary-layout.md#block27).

## Compatibility and writing

The scope is the canonical classic PC layout. The sample includes different PC build IDs and SCM sizes. It does not establish complete compatibility with every classic PC edition, mod, localization or Mission Pack. Console, mobile and Definitive Edition layouts are outside scope. A valid length, checksum and block sequence establish structural compatibility. Gameplay compatibility also depends on matching executable expectations, script globals and opcodes, placement pools, streaming and audio IDs, and asset ordering. The saved build ID does not authenticate these.

The serializer writes the catalog in order and preserves opaque SCM data, unresolved fields, physical slot numbering, stored references and independent snapshots. It derives structural count and size prefixes from the array length or body declaration. Where the catalog retains an explicit count or byte budget, it checks that value against the encoded array. It also checks size guards and prevents values from colliding with sentinels.

The same writer accepts objects from either parser mode, as well as objects that supply only some disposable values. It writes supplied values and fills omitted disposable payloads with zeros. It uses the smallest extent allowed by the declaration and its context, while emitting required size prefixes, count prefixes and terminators. It rejects an omission whose generated extent conflicts with a structural constraint. It also rejects missing required fields, unknown properties and supplied fields whose conditions are false.

Valid text is emitted with NUL termination and zero padding, and invalid text retains the original bytes. For a garage name without a NUL, the native loader can read into the following padding. If that padding was omitted from the input, zeroing it can change the restored door state. A verbose parse retains the padding for writing. Boolean encodings are normalized to zero or one. Float values retain their numerical meaning, including infinities and NaN, with no guarantee of preserving the original NaN payload.

The serializer fills the tail with zeros and recalculates the checksum. Zero padding passed isolated checks in the inspected executable. A complete in-game load of a rewritten save is still pending. Byte comparisons help identify normalization, while gameplay state equivalence is the goal.

See [research findings](research-findings.md) for the inspected image, corroboration limits and reproduction steps.
