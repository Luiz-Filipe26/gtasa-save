"""Regenerate the bundled semantic catalog from the classic PC reference assets."""
from argparse import ArgumentParser
from functools import lru_cache
from hashlib import sha256
import json
from pathlib import Path
import re
from struct import iter_unpack, pack, unpack_from
from subprocess import run
from zlib import crc32


# Ordered model IDs and binary32 XYZ for the 100 corroborated classic PC slots.
CLASSIC_PC_TAG_ORDER = "61a4cc26cf1a73a1d22ee4020f322241921577bc2833f8b269cc3cd7340c7d49"
ENGLISH_GXT_SHA256 = "d6e2566d7b85d1b6f913938bf672c0915dfc5db08d6ec826eecffda2ba21589f"


def extract(root, english_gxt):
    sources = {}

    @lru_cache(None)
    def asset(relative):
        path = root
        for part in relative.replace("\\", "/").split("/"):
            matches = [entry for entry in path.iterdir() if entry.name.casefold() == part.casefold()]
            if len(matches) != 1:
                raise ValueError(f"Could not identify {relative} at {path}")
            path = matches[0]
        with path.open("rb") as stream:
            sources[relative] = sha256_stream(stream)
        return path

    def lines(relative):
        for line in asset(relative).read_text(encoding="latin-1").splitlines():
            value = line.split("#", 1)[0].strip()
            if value and not value.startswith(";"):
                yield value

    def sections(relative):
        section = None
        for line in lines(relative):
            if line.lower() == "end":
                section = None
            elif section is None:
                section = line.lower()
            else:
                yield section, [value.strip() for value in line.split(",")]

    manifests = [line.split(None, 1) for name in ("data/default.dat", "data/gta.dat")
                 for line in lines(name) if line.split()[0] in {"IDE", "IPL"}]
    models = {}
    vehicle_text_keys = {}
    tag_models = set()
    for kind, name in manifests:
        if kind != "IDE":
            continue
        for section, row in sections(name):
            if section not in {"objs", "tobj", "anim", "weap", "peds", "cars", "hier"}:
                continue
            if section == "cars":
                # The native loader accepts whitespace as a separator, including for model 586.
                row = " ".join(row).split()
            index = int(row[0])
            if index in models:
                raise ValueError(f"Duplicate model ID {index} in {name}")
            models[index] = [index, row[1], section]
            if section == "cars":
                vehicle_text_keys[index] = row[5].replace("_", " ").upper()
            if section == "objs" and int(row[-1]) & 0x100000:
                tag_models.add(index)

    tags = []
    zone_keys = {"SAN_AND", "THEMAP"}  # Also created directly by CTheZones::Init.
    for kind, name in manifests:
        if kind != "IPL":
            continue
        for section, row in sections(name):
            if section == "inst" and int(row[0]) in tag_models:
                tags.append([int(row[0]), *map(float, row[3:6])])
            elif section == "zone":
                zone_keys.add(row[-1].upper())
    for name in ("data/info.zon", "data/map.zon"):
        zone_keys.update(row[-1].upper() for section, row in sections(name) if section == "zone")
    for name in ("models/gta3.img", "models/gta_int.img"):
        with asset(name).open("rb") as stream:
            for sector, streaming_size, size, entry in image_directory(stream):
                if not entry.lower().endswith(".ipl"):
                    continue
                stream.seek(sector * 2048)
                data = stream.read(max(streaming_size, size) * 2048)
                if data[:4] != b"bnry":
                    raise ValueError(f"Unexpected IPL layout in {entry}")
                count = unpack_from("<I", data, 4)[0]
                start = unpack_from("<I", data, 28)[0]
                for offset in range(start, start + count * 40, 40):
                    if unpack_from("<i", data, offset + 28)[0] in tag_models:
                        raise ValueError(f"Streamed tags in {entry} require evidence of registration order")
    if len(tags) != 100:
        raise ValueError(f"Expected 100 text IPL tag candidates, found {len(tags)}")

    tag_signature = sha256(b"".join(pack("<Ifff", *tag) for tag in tags)).hexdigest()
    if tag_signature != CLASSIC_PC_TAG_ORDER:
        raise ValueError("Tag order differs from the verified classic PC order")

    colors = []
    for section, row in sections("data/carcols.dat"):
        if section != "col":
            continue
        if row == ["77.93", "96"] and len(colors) == 98:
            # The inspected PC loop reuses the output words across RGB rows.
            colors.append([77, *colors[-1][1:]])
        else:
            rgb = list(map(int, row))
            if len(rgb) != 3 or not all(0 <= val <= 255 for val in rgb):
                raise ValueError(f"Invalid palette row {row}")
            colors.append(rgb)

    purchases = []
    stack = []
    for line in lines("data/shopping.dat"):
        if line.startswith("section "):
            stack.append(line.split()[1])
        elif line == "end":
            stack.pop()
        elif len(stack) == 2 and stack[0] == "prices":
            name, key, *_ = line.split()
            purchases.append([stack[-1], name, key])
    if len(purchases) != 544:
        raise ValueError(f"Expected 544 purchase rows, found {len(purchases)}")

    with asset("models/player.img").open("rb") as stream:
        clothing = sorted({entry.lower() for _, _, _, entry in image_directory(stream)
                           if entry.lower().endswith((".dff", ".txd"))})
    upgrades = set()
    for section, row in sections("data/carmods.dat"):
        if section == "mods":
            upgrades.update(" ".join(row).split()[1:])
        elif section == "link":
            upgrades.update(" ".join(row).split())
        elif section == "wheel":
            upgrades.update(" ".join(row).split()[1:])
    upgrades.update(name for section, name, _ in purchases if section == "CarMods")
    upgrade_names = {upgrade.casefold() for upgrade in upgrades}
    upgrade_ids = sorted(index for index, name, _ in models.values() if name.casefold() in upgrade_names)
    weapons = set()
    for line in lines("data/weapon.dat"):
        fields = line.split()
        if fields[0] in {"£", "$"} and len(fields) >= 8:
            name, model, slot = fields[1], int(fields[5]), int(fields[7])
            if model >= 0:
                weapons.add((model, name, slot))

    scm = asset("data/script/main.scm").read_bytes()
    offset = 0
    while True:
        opcode, following, chunk = unpack_from("<3sIB", scm, offset)
        if opcode != b"\x02\x00\x01":
            raise ValueError("SCM mission-offset chunk not found")
        if chunk == 1:
            break
        if following <= offset:
            raise ValueError("Invalid SCM chunk order")
        offset = following
    count = unpack_from("<H", scm, offset + 16)[0]
    offsets = unpack_from(f"<{count}I", scm, offset + 24)
    missions = []
    for index, start in enumerate(offsets[:100]):
        end = offsets[index + 1] if index + 1 < len(offsets) else len(scm)
        # A nearby opcode signature provides candidates, not a disassembled mission name.
        names = {name.decode("ascii") for name in
                 re.findall(rb"\xA4\x03\x09([A-Za-z0-9_]{1,8})(?=\x00|$)", scm[start:min(end, start + 512)])}
        missions.append([start, next(iter(names)) if len(names) == 1 else None])

    groups = {
        "missions": mission_text_keys(scm),
        "zones": zone_keys,
        "vehicles": set(vehicle_text_keys.values()),
        "items": {key.upper() for _, _, key in purchases},
    }
    gxt = (english_gxt or asset("text/american.gxt")).read_bytes()
    sources["text/american.gxt"] = sha256(gxt).hexdigest()
    if sources["text/american.gxt"] != ENGLISH_GXT_SHA256:
        raise ValueError("Use the verified classic PC English GXT. See the catalog provenance.")
    texts = extract_labels(gxt, set().union(*groups.values()))
    missing = {name: sorted(keys - texts.keys()) for name, keys in groups.items()}
    if (len(texts), sum(map(len, missing.values()))) != (1036, 14):
        raise ValueError("GXT selection differs from the approved reference coverage")

    data = dict(models=sorted(models.values()), vehicleTextKeys=sorted(vehicle_text_keys.items()),
                colors=colors, upgrades=upgrade_ids, weapons=sorted(weapons), clothing=clothing,
                purchases=purchases, tags=tags, missions=missions, labels=sorted(texts.items()))
    provenance = {
        "profile": "classicPc",
        "sourceSha256": sources,
        "tagOrderSha256": tag_signature,
        "paletteIndex98": "unpatched reader",
        "gxt": {
            "language": "English",
            "table": "MAIN",
            "requestedKeys": {name: len(keys) for name, keys in groups.items()},
            "labelCount": len(texts),
            "missingKeys": missing,
        },
    }
    return {"data": data, "provenance": provenance}


def mission_text_keys(scm):
    # REGISTER_MISSION_PASSED with a static short string. Padding past the NUL
    # can be nonzero in this SCM, so match the key only through the terminator.
    literal = set(re.findall(rb"\x18\x03\x09([A-Z0-9_]{1,7})\0", scm))
    # The indirect race calls all use the same local short-string array.
    # Its 25 entries are assigned at two-local-word intervals starting at 85.
    race = {unpack_from("<H", local)[0]: key for local, key in
            re.findall(rb"\xaa\x05\x0b(..)\x09(RACE[0-9]{2})\0", scm, re.S)}
    expected = {85 + 2 * index: f"RACE{index:02}".encode("ascii") for index in range(25)}
    if len(literal) != 102 or race != expected or scm.count(bytes.fromhex("18030d550080051e82")) != 25:
        raise ValueError("Mission text producers differ from the inspected SCM")
    return {key.decode("ascii") for key in literal.union(race.values())}


def extract_labels(data, keys):
    if data[:8] != b"\x04\0\x08\0TABL":
        raise ValueError("Unexpected English GXT header")
    size = unpack_from("<I", data, 8)[0]
    tables = dict(iter_unpack("<8sI", data[12:12 + size]))
    start = tables[b"MAIN\0\0\0\0"]
    end = start + 8 + unpack_from("<I", data, start + 4)[0]
    if data[start:start + 4] != b"TKEY" or data[end:end + 4] != b"TDAT":
        raise ValueError("Unexpected GXT MAIN table")
    keys_by_hash = {crc32(key.encode("ascii")) ^ 0xffffffff: key for key in keys}
    if len(keys_by_hash) != len(keys):
        raise ValueError("GXT key hash collision in the selected labels")
    limit = end + 8 + unpack_from("<I", data, end + 4)[0]
    labels = {}
    for relative, digest in iter_unpack("<II", data[start + 8:end]):
        key = keys_by_hash.get(digest)
        if key is None:
            continue
        if key in labels:
            raise ValueError(f"Duplicate GXT entry for {key}")
        string_start = end + 8 + relative
        string_end = data.index(0, string_start, limit)
        labels[key] = data[string_start:string_end].hex()
    return labels


def sha256_stream(stream):
    digest = sha256()
    for chunk in iter(lambda: stream.read(1024 * 1024), b""):
        digest.update(chunk)
    return digest.hexdigest()


def image_directory(stream):
    header = stream.read(8)
    if header[:4] != b"VER2":
        raise ValueError("Expected a VER2 IMG archive")
    count = unpack_from("<I", header, 4)[0]
    return [(sector, streaming_size, size, name.split(b"\0", 1)[0].decode("ascii"))
            for sector, streaming_size, size, name in iter_unpack("<IHH24s", stream.read(count * 32))]


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("installation", type=Path)
    parser.add_argument("--english-gxt", type=Path, help="verified English reference file if separate from the installation")
    parser.add_argument("--check", action="store_true", help="verify the generated files without writing")
    args = parser.parse_args()
    result = extract(args.installation.resolve(), args.english_gxt)
    renderer = Path(__file__).resolve().with_name("render.mjs")
    command = ["node", "--import", "tsx", str(renderer)]
    if args.check:
        command.append("--check")
    run(command, cwd=renderer.parents[2], input=json.dumps(result, allow_nan=False), text=True, check=True)
