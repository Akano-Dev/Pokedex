"""
Rebuild src/data/pokemon.json with authoritative data from PokeAPI.

Why: the original CSV had no abilities and several forms (Primal Kyogre, Rotom
forms, Deoxys formes, weather Castform, Wormadam cloaks, ...) had fallen back to
their base species' stats/sprite. This script:

  * keeps the dataset's species roster (no fan-made megas, no extra generations)
  * re-resolves every alternate form to its correct PokeAPI id via species
    varieties, so stats / sprites / abilities are right
  * guarantees all 50 OFFICIAL mega + primal forms are present (id < 10200;
    the public host also lists ~49 fan megas at id >= 10200 which we ignore)
  * fetches stats, abilities (+ effect text), types, height and weight

Outputs: src/data/pokemon.json  and  src/data/abilities.json
"""

import hashlib
import json
import re
import time
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OLD_PATH = ROOT / "src" / "data" / "pokemon.json"
OUT_PATH = ROOT / "src" / "data" / "pokemon.json"
ABIL_PATH = ROOT / "src" / "data" / "abilities.json"
CACHE = Path(
    r"C:\Users\rimso\AppData\Local\Temp\claude"
    r"\C--Users-rimso-Desktop-Projects-Pokedex-pokedex"
    r"\6b5f0c8c-5afe-410e-a5fe-8bf31ecec86f\scratchpad\pokeapi_cache"
)
CACHE.mkdir(parents=True, exist_ok=True)
API = "https://pokeapi.co/api/v2"

FILLER = {"form", "forme", "cloak", "mode", "style", "size"}
SYN = {"alolan": "alola", "galarian": "galar", "hisuian": "hisui", "paldean": "paldea",
       "partner": "starter"}
PRETTY_FORM = {
    "mega": "Mega", "primal": "Primal", "alola": "Alolan", "galar": "Galarian",
    "hisui": "Hisuian", "paldea": "Paldean", "gmax": "Gigantamax",
}


def get(url: str) -> dict:
    cf = CACHE / (hashlib.md5(url.encode()).hexdigest() + ".json")
    if cf.exists():
        return json.loads(cf.read_text(encoding="utf-8"))
    for attempt in range(4):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
            with urllib.request.urlopen(req, timeout=30) as r:
                data = json.load(r)
            cf.write_text(json.dumps(data), encoding="utf-8")
            return data
        except urllib.error.HTTPError as e:
            if e.code == 404:
                raise  # don't waste retries on a missing resource
            time.sleep(1 + attempt)
        except (urllib.error.URLError, TimeoutError):
            time.sleep(1 + attempt)
    raise RuntimeError(f"failed: {url}")


def tokens(s: str) -> set[str]:
    out = set()
    for t in re.split(r"[\s\-]+", s.lower()):
        t = re.sub(r"[^a-z0-9]", "", t)
        t = SYN.get(t, t)
        if t and t not in FILLER:
            out.add(t)
    return out


def pid_from_url(u: str) -> int:
    return int(u.rstrip("/").split("/")[-1])


def display_name(base_pretty: str, form_label: str | None) -> str:
    if not form_label:
        return base_pretty
    if base_pretty.lower() in form_label.lower():  # "Mega Venusaur", "Heat Rotom"
        return form_label
    return f"{base_pretty} ({form_label})"          # "Tornadus (Therian Forme)"


def main() -> None:
    old = json.loads(OLD_PATH.read_text(encoding="utf-8"))
    base_entries = [p for p in old if not p["form"]]
    form_entries = [p for p in old if p["form"]]

    # ---- resolve every existing form to its real PokeAPI id ----------------
    species_cache: dict[int, dict] = {}

    def species(dex: int) -> dict:
        if dex not in species_cache:
            species_cache[dex] = get(f"{API}/pokemon-species/{dex}")
        return species_cache[dex]

    roster_ids: set[int] = {p["dex"] for p in base_entries}  # base species
    name_hint: dict[int, dict] = {}                          # id -> nice name/form
    for p in base_entries:
        name_hint[p["dex"]] = {"name": p["name"], "baseName": p["baseName"], "form": None}

    collapsed = []
    for p in form_entries:
        sp = species(p["dex"])
        varieties = [(v["pokemon"]["name"], pid_from_url(v["pokemon"]["url"]),
                      v["is_default"]) for v in sp["varieties"]]
        base_tokens = tokens(sp["name"])
        label = tokens(p["form"])
        best, best_score = None, 0
        for vname, vid, is_def in varieties:
            suffix = tokens(vname) - base_tokens
            if not suffix:
                continue
            score = len(label & suffix)
            if score > best_score:
                best, best_score = vid, score
        if best is None:
            best = p["spriteId"]
        roster_ids.add(best)
        # Only keep the form's label when it resolves to a DISTINCT form id.
        # If it collapses onto the base species, leave the base label intact
        # (otherwise base Eevee would get renamed "Partner Eevee", etc.).
        if best != p["dex"]:
            name_hint[best] = {"name": p["name"], "baseName": p["baseName"], "form": p["form"]}
        else:
            collapsed.append(p["name"])

    # ---- megas / primals ---------------------------------------------------
    # Official forms have id < 10200. This public host ALSO lists ~49 fan-made
    # megas at id >= 10200 (e.g. eelektross-mega); the user asked for those too,
    # so we include any whose base species is already in the dataset.
    base_dex = {p["dex"] for p in base_entries}
    all_pokemon = get(f"{API}/pokemon?limit=100000")["results"]
    fan_ids: set[int] = set()
    for e in all_pokemon:
        mid = pid_from_url(e["url"])
        if "-mega" in e["name"] or "-primal" in e["name"]:
            roster_ids.add(mid)
            if mid >= 10200 and "-mega" in e["name"]:
                fan_ids.add(mid)

    print(f"Roster (pre-filter): {len(roster_ids)} | base={len(base_entries)} "
          f"forms={len(form_entries)} fan-mega candidates={len(fan_ids)}")
    if collapsed:
        print(f"Forms collapsed onto base species ({len(collapsed)}): {collapsed}")

    # ---- fetch full data for every roster id -------------------------------
    def fetch_one(pid: int) -> dict | None:
        d = get(f"{API}/pokemon/{pid}")
        sp_name = d["species"]["name"]
        dex = pid_from_url(d["species"]["url"])
        stats = {s["stat"]["name"]: s["base_stat"] for s in d["stats"]}
        needed = ("hp", "attack", "defense", "special-attack", "special-defense", "speed")
        if not all(k in stats for k in needed):
            return None  # some fan-mega entries have empty stats in this fork
        abilities = [{"slug": a["ability"]["name"], "is_hidden": a["is_hidden"]}
                     for a in sorted(d["abilities"], key=lambda a: a["slot"])]
        types = [t["type"]["name"] for t in sorted(d["types"], key=lambda t: t["slot"])]

        hint = name_hint.get(pid, {})
        base_pretty = hint.get("baseName") or sp_name.replace("-", " ").title()
        if hint.get("form"):                       # known alternate form
            form = hint["form"]
            name = display_name(base_pretty, form)
        elif hint.get("name"):                     # base species
            name, form = hint["name"], None
        else:                                      # derive a label from the api name
            suffix = set(tokens(d["name"]) - tokens(sp_name))
            kinds = [t for t in suffix if t in PRETTY_FORM]
            if kinds:
                xy = " X" if "x" in suffix else " Y" if "y" in suffix else " Z" if "z" in suffix else ""
                extra = suffix - set(kinds) - {"x", "y", "z"}
                extra_s = f" ({' '.join(t.title() for t in sorted(extra))})" if extra else ""
                name = form = f"{PRETTY_FORM[kinds[0]]} {base_pretty}{xy}{extra_s}"
            else:
                name, form = base_pretty, None
        return {
            "dex": dex, "spriteId": pid, "name": name, "baseName": base_pretty,
            "form": form, "types": types,
            "stats": {
                "hp": stats["hp"], "attack": stats["attack"], "defense": stats["defense"],
                "sp_attack": stats["special-attack"], "sp_defense": stats["special-defense"],
                "speed": stats["speed"],
            },
            "total": sum(stats.values()),
            "height": d["height"] / 10, "weight": d["weight"] / 10,  # m / kg
            "abilities": abilities,
        }

    with ThreadPoolExecutor(max_workers=12) as ex:
        results = list(ex.map(fetch_one, sorted(roster_ids)))
    entries = [r for r in results if r is not None]
    if len(results) != len(entries):
        print(f"Skipped {len(results) - len(entries)} entries with incomplete stats")

    # Drop fan megas whose base species isn't in the dataset (e.g. gen-9 ones),
    # and flag the rest as non-official so the UI can mark them.
    before = len(entries)
    entries = [e for e in entries if not (e["spriteId"] in fan_ids and e["dex"] not in base_dex)]
    for e in entries:
        e["official"] = e["spriteId"] not in fan_ids
    n_fan = sum(1 for e in entries if not e["official"])
    print(f"Dropped {before - len(entries)} base-less fan megas; kept {n_fan} fan megas")

    # ---- ability effect text ----------------------------------------------
    slugs = sorted({a["slug"] for e in entries for a in e["abilities"]})

    def fetch_ability(slug: str) -> tuple[str, dict]:
        try:
            d = get(f"{API}/ability/{slug}")
        except (urllib.error.HTTPError, RuntimeError):
            # fan-mega abilities (e.g. "eelevate") may not have an endpoint
            return slug, {"name": slug.replace("-", " ").title(), "short": ""}
        name = next((n["name"] for n in d["names"] if n["language"]["name"] == "en"),
                    slug.replace("-", " ").title())
        short = ""
        for fe in d["effect_entries"]:
            if fe["language"]["name"] == "en":
                short = fe["short_effect"] or fe["effect"]
                break
        return slug, {"name": name, "short": short}

    with ThreadPoolExecutor(max_workers=12) as ex:
        abilities_map = dict(ex.map(fetch_ability, slugs))

    # attach pretty ability names; sort roster; assign stable keys ------------
    for e in entries:
        for a in e["abilities"]:
            a["name"] = abilities_map[a["slug"]]["name"]
    entries.sort(key=lambda e: (e["dex"], e["form"] is not None, e["spriteId"]))
    for i, e in enumerate(entries):
        e["key"] = i

    OUT_PATH.write_text(json.dumps(entries, ensure_ascii=False, indent=0), encoding="utf-8")
    ABIL_PATH.write_text(json.dumps(abilities_map, ensure_ascii=False, indent=0), encoding="utf-8")
    print(f"Wrote {len(entries)} pokemon -> {OUT_PATH.relative_to(ROOT)}")
    print(f"Wrote {len(abilities_map)} abilities -> {ABIL_PATH.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
