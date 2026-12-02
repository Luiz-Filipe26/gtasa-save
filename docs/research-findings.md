# Save format research findings

This companion to the [format guide](save-format.md) explains where sources disagree, what the observed game code does, and which claims can be reproduced from public material or an independently obtained game binary and save. The [field evidence index](field-evidence.md) gives the evidence and its limits for individual declarations.

## Contents

- [Sources and method](#sources-and-method)
- [The file tail and checksum](#the-file-tail-and-checksum)
- [Player and menu](#player-and-menu)
- [Script state](#script-state)
- [Player and objects](#player-and-objects)
- [Garages and vehicles](#garages-and-vehicles)
- [Restart and path state](#restart-and-path-state)
- [Pickups](#pickups)
- [Independent state and cross-references](#independent-state-and-cross-references)
- [Zones and text](#zones-and-text)
- [Stats and radio](#stats-and-radio)
- [Set pieces](#set-pieces)
- [Streaming](#streaming)
- [Tag slot order](#tag-slot-order)
- [Counts and sentinels](#counts-and-sentinels)
- [Gang wars and ENEX](#gang-wars-and-enex)
- [Writer validation and limits](#writer-validation-and-limits)

## Sources and method

| Source | Use and limits |
| --- | --- |
| [GTAMods Wiki, revision 16185](https://gtamods.com/mediawiki/index.php?title=Saves_%28GTA_SA%29&oldid=16185) | Baseline community layout and terminology. A useful starting point, with discrepancies in types, flags, and interpretation documented below. |
| [SAS.multi.bt by Seemann and OrionSR, pinned template](https://gist.github.com/OrionSR/704a36c9c3753fc896dbc7125540b61b/591e1ebd478628385364ae6212711f003014b759) | Cross-profile layout and original labels. It credits the wiki, so agreement between the two is not necessarily independent. |
| [gta-reversed, pinned source tree](https://github.com/gta-reversed/gta-reversed/tree/bd648c350ab694fb1989e35af29083f100deebe7/source/game_sa) and [Plugin-SDK, pinned tree](https://github.com/DK22Pac/plugin-sdk/tree/15f15b60bbf74c106e1b496ff92c98764abf4605/plugin_sa/game_sa) | File I/O, member types and runtime consumers. The projects share some structures. Some paths delegate to the original, and a reconstructed guard, enum, or alignment assumption can disagree with the inspected executable. |
| [Reconstructed SCM scripts, pinned tree](https://github.com/x87/GTA_SA_SCRIPT/tree/0cd6863b8c4f4f431da5187298c7e547bd300673) | Names and producers for mission, script-state and statistic comparisons. Script source and compiled SCM can differ by release. |
| [gtasa-savegame-editor documentation, pinned source](https://github.com/gtasa-savegame-editor/docs/tree/f1691155fc52969dc2c0281edfdf12b3feb91830), [libsavegame, pinned tree](https://github.com/gtasa-savegame-editor/libsavegame/tree/8d427e4b25f7183bd1aef10bdf49eaa3a29288a3) and [editor, pinned tree](https://github.com/gtasa-savegame-editor/gtasa-savegame-editor/tree/6611e3cf21422bdd530a38743c1d15178d5d5df2) | Comparisons with another implementation and provenance of alternate tails. These belong to the same project family. |
| [Wes Hampson's gta-save-data, pinned source](https://github.com/whampson/gta-save-data/tree/dea83b55ea636f6b4dfef7654f391a6cd37516c2), [GTAForums Save File Companion](https://gtaforums.com/topic/893779-san-andreas-save-file-companion/) and [GTASnP](https://gtasnp.com/) | Additional layout and compatibility context, public examples, and labels for save profiles. A host's version or cheat label is not proof of origin. |

The direct analysis refers to a PE i386 image based at `0x400000` with SHA-256 `90f2291225b8f0920ed274f06eb17e8d5a10411773a24b346b8ded7915b688e7`. It has distribution-specific code redirects and is not a pristine reference for every classic PC release. Addresses in the text are **virtual addresses** in that image unless explicitly stated as file or payload offsets. To verify a path with a local copy, check the hash with `sha256sum`, then use GNU objdump, for example:

```sh
objdump -d -Mintel --start-address=0x615ede --stop-address=0x615ef1 "$exe"
```

The experiments used isolated x86 emulation with the game buffer and selected dependencies replaced in memory. Results establish effects in the executed paths, without demonstrating all callers or a complete gameplay session. The sections below give reference addresses and synthetic inputs for tracing important cases.

### Corpus and interpretation of counts

The current default catalog parsed **117** classic PC files and matched **3,276** block boundaries and the logical end of each file. After reclassifying the save with the [additional San Fierro garages](#garages-and-vehicles), the set contains 99 regular examples, 13 suspect examples, and 5 robustness cases with stronger anomalies. Files sharing an installation, campaign, resource set or conversion history are not independent observations. Some findings use an earlier 116-file subset, noted where relevant. These aggregates are project measurements. Individual examples and the corpus are not distributed here, and the counts are not a release census.

Typical observed saved build values include `0x35DA8175` (associated with PC 1.00), `0x65F3E583` (associated with a modified 1.00 build) and `0xFD148DF6` (associated with PC 2.00 or converted saves). Common observed SCM sizes were 194,146 and 194,125 bytes. Build and SCM can vary independently. Size and identifiers establish neither gameplay compatibility nor exact asset identity.

## The file tail and checksum

The writer in the PE uses `0x5D1270` to append data to a 51,200-byte work buffer. A flush resets the write position without clearing the buffer. The finalizer at `0x5D15C2–0x5D16A7` pads to `0x317FC` before writing the checksum. The branch at `0x5D1698` extends the final write into retained bytes even if the payload ends in the fourth buffer. A reconstructed loop that only adjusts the length inside the full-buffer loop misses this case. [Reconstructed file I/O](https://github.com/gta-reversed/gta-reversed/blob/bd648c350ab694fb1989e35af29083f100deebe7/source/game_sa/GenericGameStorage.cpp#L422).

With a payload at least one full buffer long, a byte written as padding at file position `p` often repeats the byte at `p - 0xC800`. This model fits 111 of 117 examined tails. Other tails can have a valid checksum. Four examples matched an alternate editor's write pattern, while a two-byte deviation alone did not establish a producer. Repeated bytes are evidence about the write path, not a structural requirement or proof of provenance.

The checker at `0x5D1170` excludes the last four bytes from the checksum comparison. The buffer reader at `0x5D10B0` checks alignment of the last read segment. These paths accepted some size changes and did not enforce the catalog's exact `0x31800`; checksum acceptance alone can also occur with truncated logical structure. The engine checks exact size and sum over the full range before interpreting the payload. Its checksum input excludes the trailer word itself but includes the tail.

Use the logical end from the sequential layout, immediately after block 27, to reproduce the byte-offset comparison on your own file. The following read-only example checks size, checksum and repeated padding. It expects a file path and the exclusive logical end as arguments (for a hexadecimal offset, include `0x`):

```python
from pathlib import Path
import sys

raw = Path(sys.argv[1]).read_bytes()
end = int(sys.argv[2], 0)
assert len(raw) == 0x31800 and 0xC800 <= end <= 0x317FC
checksum_ok = int.from_bytes(raw[-4:], "little") == sum(raw[:-4])
tail = raw[end:-4]
different_bytes = sum(a != b for a, b in zip(tail, raw[end - 0xC800:0x317FC - 0xC800]))
print({"checksum_ok": checksum_ok, "tail_bytes": len(tail), "tail_differences": different_bytes})
```

Replacing the tail with zeros and recalculating the sum passed the emulated checker and end of the block-loading path for all 117 inputs. No full-game load was performed. The serializer rejects a logical payload larger than `0x317FC`. In isolated native finalizer experiments an oversized payload could yield incompatible length or checksum behavior.

## Player and menu

The first build field serves a compatibility check, and the title is already translated. Construct and the frontend use the game's character representation. The conversion routine at `0x69F7E0` and actual high-byte titles contradict the shortcut of treating every valid-looking sequence as UTF-8. The title's physical 100-byte capacity differs from the length displayed in the menu. The civil timestamp is read for the slot, while the in-game clock is restored separately. [Construct/Extract](https://github.com/gta-reversed/gta-reversed/blob/bd648c350ab694fb1989e35af29083f100deebe7/source/game_sa/SimpleVariablesSaveStructure.cpp#L18) · [Slot presentation](https://github.com/gta-reversed/gta-reversed/blob/bd648c350ab694fb1989e35af29083f100deebe7/source/game_sa/C_PcSave.cpp#L38).

Mission Pack selection is a byte ID in the inspected program despite a boolean declaration in the reconstructed structure. The camera hint byte initializes to two and decrements when used. The flag commonly described as a first-theft latch instead originates in the player's slow drag-out task at `0x63E8C7–0x63E903`. The game sets it and requests `JCK_HLP`, the hint for canceling vehicle entry, before the entry completes. With the player test and HUD stubbed during emulation, only a present player with an unset latch caused a HUD call. [Task path](https://github.com/gta-reversed/gta-reversed/blob/bd648c350ab694fb1989e35af29083f100deebe7/source/game_sa/Tasks/TaskTypes/TaskComplexEnterCar.cpp#L620).

## Script state

The reconstructed loader and writer at the model table use `VehicleModelsBlockedByScript` and a distinct, separately consulted suppression array. The table has 20 signed model IDs. In 2,340 observations, words `FF FF FF FF` decoded as the signed sentinel `-1`. The label “unused” in the wiki does not describe the reconstructed consumer, and complete original producer coverage remains open. [I/O and model table](https://github.com/gta-reversed/gta-reversed/blob/bd648c350ab694fb1989e35af29083f100deebe7/source/game_sa/Scripts/TheScripts.cpp#L1207) · [Selection](https://github.com/gta-reversed/gta-reversed/blob/bd648c350ab694fb1989e35af29083f100deebe7/source/game_sa/LoadedCarGroup.cpp#L74).

The PE reads SCM size/mission metadata into temporaries at `0x5D528D–0x5D52C4` and rewrites the active-thread linkage and instruction pointers at `0x5D532A–0x5D5386`. These are separate observations. The writer may need correct metadata even for fields read to temporaries, and the unchanged base instruction pointer warrants preservation. Script brain registrations store the numerical arm at `0x46A930` and use it at `0x46FF20`. Named arms use the NUL string at `0x15628A0` and `0x1569100`, while initialization at `0x156BB70` clears the unused arm. A dispatch index alone did not establish what selectors 2 and 4 store. [Reconstructed script I/O](https://github.com/gta-reversed/gta-reversed/blob/bd648c350ab694fb1989e35af29083f100deebe7/source/game_sa/Scripts/TheScripts.cpp#L1136).

## Player and objects

The examined executable consumes fixed prefixes before applying five fixed-size bodies. The ped at `0x5D4688/0x5D4697` and object at `0x5D287D/0x5D2889` consume the prefix without comparing its value, in contrast to asserts in reconstructed code. For player extension, player info and gang wars see the load paths at `0x5D46E0`, `0x5D3B00` and `0x5D3EB0`. The consumed body size is still useful as a parser boundary check. The weapon restore path at `0x5D4540–0x5D45B7` uses type and total ammo to create a weapon and reapplies clip ammo; the temporary FX pointer is not restored. [Pool writer/loader](https://github.com/gta-reversed/gta-reversed/blob/bd648c350ab694fb1989e35af29083f100deebe7/source/game_sa/Pools.cpp#L191).

The object's deadline is a word physically copied between body offset `+0x1C` and the object member at `+0x150`. Although the reconstructed save-structure declaration is signed, the expiry test loads the game timer at `0x615EDE` and uses unsigned `JA` at `0x615EEA`. To distinguish signedness, place clock/deadline pairs `1/0x80000000` and `0x80000000/1` in the comparison path. Only the latter should take the removal branch. Equality does not take it. Producers add delays in milliseconds to the game timer. The sample contained only zero deadlines, so signedness comes from the instructions and synthetic cases. [Object field and producer](https://github.com/gta-reversed/gta-reversed/blob/bd648c350ab694fb1989e35af29083f100deebe7/source/game_sa/Entity/Object/Object.h#L82) · [Population wrapper](https://github.com/gta-reversed/gta-reversed/blob/bd648c350ab694fb1989e35af29083f100deebe7/source/game_sa/Population.cpp#L1712).

### Clothing and tattoo order

At texture indices 4 and 5 the current layout uses upper and lower left arm, respectively. The community SDK enum reverses those labels. The [pinned shopping asset sample](https://huggingface.co/datasets/OrizonSAMP/data/blob/7fd877ccf2436274a6ea910ceea048c34150fa50/data-full/files/data/shopping.dat#L508) labels the indices, and the shop passes `type1` directly to the clothes description. At indices 8, 11 and 12 the asset distinguishes upper back, stomach, and lower back. [Shopping consumer](https://github.com/gta-reversed/gta-reversed/blob/bd648c350ab694fb1989e35af29083f100deebe7/source/game_sa/Shopping.cpp#L195) · [Conflicting enum](https://github.com/gta-reversed/gta-reversed/blob/bd648c350ab694fb1989e35af29083f100deebe7/source/game_sa/Enums/eClothesTexturePart.h#L14).

Keys for string names use the game's reflected CRC-32: ASCII uppercase, seed `0xFFFFFFFF`, no final XOR. For an ASCII name in Python, reproduce it as `zlib.crc32(name.upper().encode("ascii")) ^ 0xFFFFFFFF`. For example, `4weed` gives `0xB148505D` (index 4) and `5cross3` gives `0xD01CF91E` (index 5). Read nine little-endian words from player extension body offset `+0x40`. In a body with one player this corresponds to block 02 payload offset `+0x1E4`. All 368 nonzero words from regular and suspect examples matched their slots. Two reversed entries were found in one robustness case, without evidence identifying the cause. Keep the field order and stored numeric keys. [Key algorithm](https://github.com/gta-reversed/gta-reversed/blob/bd648c350ab694fb1989e35af29083f100deebe7/source/game_sa/Core/KeyGen.h#L41).

## Garages and vehicles

- **Door timing and geometry.** The garage record has two planar direction vectors. Record offset `+0x40` holds a `uint32` timer. The PE compares it with CTimer at `0x44AED3` and `0x44B5CF`. In isolated emulation, changing the padding at `+3` and `+0x4D–0x4F` left the restored state unchanged when the name contained a NUL. In the suspect save described below, the name had no terminator within its eight bytes. The native copy continued into adjacent fields. Zeroing the trailing padding changed the restored door state from 255 to 0 and changed the result of the native closed-door query. The experiment covered the full garage block and the query. It did not run the subsequent SCM or a complete game load. [Garage structure and copies](https://github.com/gta-reversed/gta-reversed/blob/bd648c350ab694fb1989e35af29083f100deebe7/source/game_sa/Garage.cpp#L232).
- **Additional San Fierro garages.** The inspected PC IPLs contain 52 `GRGE` rows, including two at the start of `data/maps/SF/SFe.ipl` with an empty name field. Native `LoadGarage` at `0x5B4530` requires all 11 fields, so it skips both rows. One save titled *The Green Sabre* contains 52 records, with `bomb03` and `pier69` at zero-based indices 23 and 24. Their types (2 and 1) and starting coordinates (approximately `-1694.78, 1033.15, 44.1937` and `-1794.15, 1429.69, 4.37321`) match the two unnamed rows. The extra records shift the entry corresponding to `burbdoo` from index 48 to 50. The other three saves with that title contain 50 garages. The pair prompted reclassification of the 52-record save as suspect. [IPL loader](https://github.com/gta-reversed/gta-reversed/blob/bd648c350ab694fb1989e35af29083f100deebe7/source/game_sa/FileLoader.cpp#L1258) · [Garage table capacity](https://github.com/gta-reversed/gta-reversed/blob/bd648c350ab694fb1989e35af29083f100deebe7/source/game_sa/Garages.h#L19).
- **Provenance of the two records.** The local `SFe.ipl` matches a public PC 1.0 checksum inventory in XXH32 (`ac34c998`) and XXH3 (`7dda8cd5e694a02c`). The Steam manifest lists the file size without exposing the rows. The public description of *A Blast from the Past* mentions restoring the bomb shop in `SFe`. The published ZIP dated July 5, 2019 contains a modified `SFe.ipl`. Its six `GRGE` rows retain the original order and numeric values. The sole change is the name `bshopsf` on the first row. The second row is still unnamed. That file does not account for the saved pair `bomb03` and `pier69`. The save was uploaded on November 28, 2026, and the download with editing disabled matched the corpus copy byte for byte. The portal's v1 SCM and 1.00 Original executable labels do not identify the IPL in use. Named IPL rows or garage state inherited from another save remain possible explanations. The source of the pair remains unknown. [PC 1.0 checksum inventory](https://gist.github.com/Shivelight/0087493603aafce6e0f4860e30264206) · [Steam depot manifest](https://steamdb.info/depot/12121/manifests/) · [Mod description](https://libertycity.net/files/gta-san-andreas/128391-san-andreas-a-blast-from-the-past.html).
- **Free-service booleans.** The examined respray command path at `0x481811–0x48181F` converts its argument to 0/1. The global respray byte is tested at `0x44AC97` and `0x44B300`, the bomb byte at `0x44B49D` and `0x44B61D`. At all four sites `01`, `02`, `80` and `FF` take the same branch. The bomb byte is initialized to zero and can be enabled from the save. A direct producer enabling it outside load was not identified.
- **Stored vehicles and floating-point anomalies.** Raw bytes at the documented offsets can decode as NaN or infinity in both free and occupied records, and in player vitals. This supports the physical representation. It does not prove how a given value arose, or that it is safe to replace. A standalone parser should not silently repair these numbers or derive occupied vehicle positions from slot identity. [Stored car layout](https://github.com/gta-reversed/gta-reversed/blob/bd648c350ab694fb1989e35af29083f100deebe7/source/game_sa/StoredCar.h).
- **Gang records, generators and plates.** The gang override precedes the weapon array. A generator's leading index brings the encoded stride to 34 bytes, and its position has the same scale as pickups. The body retains delay fields even though the inspected `0x6F2E40` path returns the game time plus four without consulting them. The plate table has 15 index/text pairs even when its occupied count is lower, and the text buffer is 12 bytes. [Gang header](https://github.com/gta-reversed/gta-reversed/blob/bd648c350ab694fb1989e35af29083f100deebe7/source/game_sa/GangInfo.h) · [Generator I/O](https://github.com/gta-reversed/gta-reversed/blob/bd648c350ab694fb1989e35af29083f100deebe7/source/game_sa/TheCarGenerators.cpp#L58).

## Restart and path state

The corpus did not exercise an active after-death start point. To isolate the record layout, emulate `0x5D3440` with one count, the three control bytes and a game-time word, then one 12-byte point and four-byte angle. The routine copies the position and angle separately. A separate restart experiment at `0x5D3770` used one hospital point, no police points and an active override. The consumption and destination values agree with the layout, while gameplay effects after death or arrest were not tested. The path writer at `0x5D34C0` transfers 28 bytes per operation. Preserve the order in which the original applies them. [Game logic](https://github.com/gta-reversed/gta-reversed/blob/bd648c350ab694fb1989e35af29083f100deebe7/source/game_sa/GameLogic.cpp#L248) · [Restart](https://github.com/gta-reversed/gta-reversed/blob/bd648c350ab694fb1989e35af29083f100deebe7/source/game_sa/Restart.cpp#L182) · [Path I/O](https://github.com/gta-reversed/gta-reversed/blob/bd648c350ab694fb1989e35af29083f100deebe7/source/game_sa/PathFind.cpp#L1008).

## Pickups

The pickups use `int16` at scale 8. The layout puts the collected references at unaligned body offset `+0x4D83` because the 16-bit cursor and one-byte hint count follow 620 records. The main block is packed there by separate writes, even though the internal pickup structure is padded. [Pickup record](https://github.com/gta-reversed/gta-reversed/blob/bd648c350ab694fb1989e35af29083f100deebe7/source/game_sa/Pickup.h#L40) · [I/O](https://github.com/gta-reversed/gta-reversed/blob/bd648c350ab694fb1989e35af29083f100deebe7/source/game_sa/Pickups.cpp#L725).

To check the load effect, at `0x5D35A0` feed the 0x4DD3-byte payload using a memory shim for `0x5D1300`. Vary type `+0x1C` between 0, 1 and 12, the pointer word `+4` between zero and nonzero, and bit 3 of `+0x1D` independently. In 12 combinations the loader changed the pointer and cleared bit 3 only when both type and pointer were nonzero. It left adjacent bits unchanged. The native pre-save path calls `RemovePickupObjects` at `0x455470` from `0x618F50`, explaining why ordinary stored pointers are zero. The inspected free-slot reuse path also overwrites the old pointer and recomputes visibility. This is not a general policy for malformed inactive records. The reader and writer retain both original values, preserving their coupled behavior on load.

## Independent state and cross-references

| Related fields | Evidence and implication |
| --- | --- |
| Town in 00 and town in 10 | Different subsystems own these values. Do not merge them because the names look alike. |
| Waypoint handle and radar slots | Correlated saved slots and generations support the handle encoding. A related icon does not prove tracking, on-screen display, or an equivalent ENEX link. |
| Radar, player and ENEX | Radar's one-based reference uses zero for none. Player and stack indices and connection source/destination fields follow their own conventions. Preserve the pool identity and record order. |
| Map fog and opened-sector count | They are restored separately. Counts differed even in nominally regular files. Counting marked cells does not recover the saved value. |
| Stats and radio/territory/tag state | They have independent writers or lifetimes. A computed value can agree in many files and still be needed independently at load. See the subsystem sections below. |

[Menu waypoint path](https://github.com/gta-reversed/gta-reversed/blob/bd648c350ab694fb1989e35af29083f100deebe7/source/game_sa/Frontend/MenuManager_Input.cpp#L412) · [Radar I/O](https://github.com/gta-reversed/gta-reversed/blob/bd648c350ab694fb1989e35af29083f100deebe7/source/game_sa/Radar.cpp#L2003) · [Zones I/O](https://github.com/gta-reversed/gta-reversed/blob/bd648c350ab694fb1989e35af29083f100deebe7/source/game_sa/TheZones.cpp#L370).

## Zones and text

In the inspected PE, `CTheZones::Init` at `0x572670` clears the label buffers in both zone tables. `CreateZone` at `0x5728A0` uppercases the labels, limits them to seven bytes, and copies each through its NUL into a slot whose remaining bytes are already zero. The reconstructed implementation pads the destination directly because the original lookup at `0x572C96/0x572CA0` compares all eight bytes. Across 44,989 zone names in 117 saves, 44,974 contained a NUL, including 44,801 with room after it. Every byte after the first NUL was zero. A synthetic change to that suffix affected the eight-byte comparison. The corpus establishes no natural case of that state. [Zone construction and lookup](https://github.com/gta-reversed/gta-reversed/blob/bd648c350ab694fb1989e35af29083f100deebe7/source/game_sa/TheZones.cpp#L226).

The other 15 observations were the first navigation zone, `SAN_AND`, stored as `53 41 4E 5F 41 4E 44 01`. A map discovery path can write beyond the 100-byte grid, reproducing the loss of the terminator. This can make a name lookup fail, as in the taxi script's passenger search. The engine returns the entire invalid field in hex. A writer can reproduce well-formed names with a NUL and zero padding and retain invalid fields verbatim. The GXT key lookup uses text up to NUL. The native place-name update compares all eight bytes of that key at `0x571FD4–0x571FE2` to track zone transitions. The 15 keys with nonzero suffixes were all the sole `SUNMA` entry in their respective navigation tables. Zeroing those suffixes preserved the equality of every pair of saved navigation keys in the corpus. Two keys with the same text and different suffixes could behave differently in an edited or otherwise unobserved table. [Taxi script context](https://github.com/x87/GTA_SA_SCRIPT/blob/0cd6863b8c4f4f431da5187298c7e547bd300673/main/oddjobs/vehicle_R3/taxiodd.sc#L1126).

## Stats and radio

Stats are two dense arrays in the file. Source enum aliases sometimes describe a UI query unrelated to the persistent member at that ID. Trace the compiled script producer and consumer where the value matters. For example, compiled SCM stores distinct Riot milestones at script offsets `+0x2746FE` and `+0x2750FB` in the inspected script. The radio checks flags on progress transitions. In the sample all 4,095 stat bool words were 0 or 1 and all 2,691 paired snapshot fields agreed with Stats. These checks support representation but do not establish that a writer may recompute the snapshot: the radio compares it against new state to recognize a change. [Stats I/O](https://github.com/gta-reversed/gta-reversed/blob/bd648c350ab694fb1989e35af29083f100deebe7/source/game_sa/Stats.cpp#L714) · [Radio event producer/consumer](https://github.com/gta-reversed/gta-reversed/blob/bd648c350ab694fb1989e35af29083f100deebe7/source/game_sa/Audio/Managers/AERadioTrackManager.cpp#L279).

Radio banter clocks use the game's day of month and hour, including month rollover. The window length is stored separately, often 24 hours for city progress or 168 for a mission. State 3 can leave a prior index in its saved byte after expiry, and does not imply all related bytes have been cleared. The index domain depends on the state and media catalog. Unknown stat domains or units, and high bits not exercised in natural observations, remain documented as uncertainties.

## Set pieces

The wiki's scale of eight for police trigger coordinates does not match the examined classic PC binary. In `0x499AD0–0x499B42` the program sign-extends a halfword and multiplies by the value at `0x858C84`, which is binary32 `0.25`. Equivalently, divide the stored components by four. This agrees with the reconstructed compressed type. The same PE timer path adds `0x9C40` (40,000 ms) and compares unsigned, correcting the shorter duration in the reconstructed code. The corpus only verifies the observed range of timers. [Set piece header](https://github.com/gta-reversed/gta-reversed/blob/bd648c350ab694fb1989e35af29083f100deebe7/source/game_sa/SetPiece.h#L21).

## Streaming

The PE loader from `0x5D29E0` to `0x5D2A17` walks the resource table. With a loaded resource that already carries `0x08`, a saved `0x80` produces `0x88`. Feeding `0xFF` leaves the current flags unchanged, as does a saved value on a resource that is not loaded. Thus the table cannot simply be interpreted as a complete set of requested resources.

Bit 7 appeared 32 times across eight earlier corpus files, including a consistent `0x8A` pair in the player model and an associated texture dictionary slot. The byte could be reapplied, including on an otherwise normal file. The observations do not identify the original producer or establish that the bit signals tampering. Bits 0 and 6 were zero outside the sentinel in the current corpus, which does not establish absence of behavior. Similarly, all-zero ignore masks in block 19 do not justify dropping them. [Streaming save/load](https://github.com/gta-reversed/gta-reversed/blob/bd648c350ab694fb1989e35af29083f100deebe7/source/game_sa/Streaming.cpp#L1008) · [Pedestrian type I/O](https://github.com/gta-reversed/gta-reversed/blob/bd648c350ab694fb1989e35af29083f100deebe7/source/game_sa/PedType.cpp#L85).

## Tag slot order

In the inspected PC executable, `CTagManager::Save` at `0x5D3D60` writes the count, then one byte from `0xA9A8C4 + 8*i` for each initialized tag. This is the alpha member of descriptor `i`. `Load` at `0x5D3DA0` reads the alpha bytes into the same sequence. `AddTag` appends each initialized entity. Read helpers in the community mods follow the entity pointer and alpha of that same descriptor. [Reconstructed save and load](https://github.com/gta-reversed/gta-reversed/blob/bd648c350ab694fb1989e35af29083f100deebe7/source/game_sa/TagManager.cpp#L230) · [Flentric's pool traversal](https://github.com/Flentric/SA.MapCollectibles/blob/77dcc3d65e86df7a3806d4e1607445aacfda1855/source/SA.MapCollectibles.cpp#L357) · [MapMarkers pool traversal](https://github.com/nu11c0de/MapMarkers/blob/003ea74ec47e455ea9927d77a8957e963b547478/src/collectibles.cpp#L81).

The GTA San Andreas Savegame Editor assigns each map marker a zero-based index and reads and edits the saved byte for that index. All 100 XY coordinate pairs match, in the same order, the tag instances extracted from the text IPLs in manifest and file order. The local binary IPLs in `gta3.img` and `gta_int.img` contain no additional instances of those tag models. The extractor retains XYZ and model ID from the IPLs. [Editor's marker table](https://github.com/gtasa-savegame-editor/gtasa-savegame-editor/blob/6611e3cf21422bdd530a38743c1d15178d5d5df2/savegame-editor/src/main/java/nl/paulinternet/gtasaveedit/view/pages/collectables/CollectablePageTags.java#L88) · [Marker index access](https://github.com/gtasa-savegame-editor/gtasa-savegame-editor/blob/6611e3cf21422bdd530a38743c1d15178d5d5df2/savegame-editor/src/main/java/nl/paulinternet/gtasaveedit/view/selectable/SelectableTag.java#L44) · [Reader byte offsets](https://github.com/gtasa-savegame-editor/libsavegame/blob/8d427e4b25f7183bd1aef10bdf49eaa3a29288a3/src/main/java/nl/paulinternet/libsavegame/blocks/Block20.java#L8).

As a separate behavioral check, the seven GTASnP maps examined reported exactly the pending locations predicted by their saved alphas. Those maps display the matching coordinates sorted by X. The browser-only `gtasa-map` data also matched all 100 XYZ positions within 0.01 world units and matched every model ID. It uses its own numbering: its first marker corresponds to save slot 37. Guide numbers and marker list positions therefore need their own crosswalk. [GTASnP collectible maps](https://gtasnp.com/upload/updates/read/41) · [gtasa-map data and provenance](https://github.com/jakubfalenczyk/gtasa-map/blob/55ddc3fb557ddbf476b72b5e6b1d8db77cbaf732/docs/data-sources.md).

The result establishes the order for the corroborated classic PC assets. An installation with rearranged or replaced tag placements may have 100 tags in a different order. The catalog generator distinguishes the verified sequence by its ordered placement fingerprint. [Catalog usage](semantic-interpretation.md#verified-coverage-and-profile-differences).

## Counts and sentinels

- **Tags.** Inspect the initialized pool loop from `0x5D3DA0` for load and count-plus-byte writer for save. Partial alpha is stable state. The game tests `alpha > 228` for completion, not `alpha == 255`. Stat ID 322 differs from the count computed that way. [TagManager](https://github.com/gta-reversed/gta-reversed/blob/bd648c350ab694fb1989e35af29083f100deebe7/source/game_sa/TagManager.cpp#L231).
- **IPL.** Capacity includes the generic slot, and the writer starts at slot 1. A capacity of 256 means 255 bytes, not a 256-byte array prefixed by 256. Preserve that distinction even when every flag is false. [IplStore](https://github.com/gta-reversed/gta-reversed/blob/bd648c350ab694fb1989e35af29083f100deebe7/source/game_sa/IplStore.cpp#L799).
- **Shopping.** The item key belongs to a section-specific domain. Four observed overrides could be linked to computed name keys, without establishing that every key is a hash. Purchase flags correlate with the order of the 544 `prices` rows in the examined resource set. [Shopping lookup and I/O](https://github.com/gta-reversed/gta-reversed/blob/bd648c350ab694fb1989e35af29083f100deebe7/source/game_sa/Shopping.cpp#L559).
- **Stunt jumps.** The writer stores in-use records, including discovered/completed flags. Changing the count changes framing, and recomputing a per-jump flag from Stats is unsupported. The last two bytes of each record are padding despite some nonzero samples. [Stunt jump I/O](https://github.com/gta-reversed/gta-reversed/blob/bd648c350ab694fb1989e35af29083f100deebe7/source/game_sa/StuntJumpManager.cpp#L50).

## Gang wars and ENEX

The gang-war territory fraction and difficulty snapshot use different lifecycles. In an earlier 116-file sample, 109 pairs differed. The signed fight countdown is decremented and tested with `JNS` in the PE at `0x446BB9` and `0x446CE1`, despite the unsigned reconstructed save declaration. The sign on the second gang ID and meaning of all state codes should not be inferred from that timer. [Gang wars logic](https://github.com/gta-reversed/gta-reversed/blob/bd648c350ab694fb1989e35af29083f100deebe7/source/game_sa/GangWars.cpp#L569).

ENEX connection flags are contextual. The reviewed transition uses bits 5 and 6 on car and motorcycle paths. It uses bit 11 for the observed on-foot rejection path. At `0x43FA75` bit 10 can cause access hours to be zeroed, and a `0x0202` test establishes a door-task effect without fully identifying bit 9. Other reviewed effects include carrying an NPC group, setting rubbish visibility and loading or removing a reward shop. Bit 7 remains unknown. The terminal source halfword is distinct from an unlinked destination retained inside a record. The format does not guarantee reciprocal links. [Entry-exit I/O](https://github.com/gta-reversed/gta-reversed/blob/bd648c350ab694fb1989e35af29083f100deebe7/source/game_sa/EntryExitManager.cpp#L409) · [Transition code](https://github.com/gta-reversed/gta-reversed/blob/bd648c350ab694fb1989e35af29083f100deebe7/source/game_sa/EntryExit.cpp).

## Writer validation and limits

- Preserve unresolved values, relative references and different state snapshots when the code does not establish a conversion.
- The writer emits disposable values when supplied and zero-fills omitted disposable payloads within the declared layout. Required structural prefixes and terminators still follow the schema.
- All 117 files round-tripped through the engine with both concise and verbose inputs. In the suspect save with the unterminated garage name, the verbose input preserves the adjacent padding. Concise input omits it, so the writer emits zeros there and the native door-state discrepancy described above remains. Corpus checks covered parsed values, block offsets, file size, checksum and zero tail padding. A complete in-game load of a rewritten file and compatibility with different resource sets remain unverified.
