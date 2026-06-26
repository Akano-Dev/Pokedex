"""
Build src/data/pokemon.json from the Kaggle CSV.

- Reads dataset/pokemons dataset.csv (Windows-1252).
- Fetches an authoritative name -> National Dex id map from PokeAPI so that
  sprite ids are correct even though the CSV row order drifts once regional /
  alternate forms appear.
- Emits every row (base species + Mega / regional forms) with stats, types and
  the right sprite id.
"""

import json
import re
import unicodedata
import urllib.request
from pathlib import Path

import pandas as pd

ROOT = Path(__file__).resolve().parent.parent
CSV_PATH = ROOT / "dataset" / "pokemons dataset.csv"
OUT_PATH = ROOT / "src" / "data" / "pokemon.json"
POKEAPI = "https://pokeapi.co/api/v2/pokemon?limit=20000"


def slugify(name: str) -> str:
    name = name.replace("♀", "-f").replace("♂", "-m")  # ♀ ♂
    name = unicodedata.normalize("NFKD", name).encode("ascii", "ignore").decode()
    name = name.lower().replace("'", "").replace(".", "")
    name = re.sub(r"[^a-z0-9]+", "-", name).strip("-")
    return name


def fetch_name_to_id() -> tuple[dict, dict]:
    req = urllib.request.Request(POKEAPI, headers={"User-Agent": "Mozilla/5.0"})
    with urllib.request.urlopen(req, timeout=30) as r:
        data = json.load(r)
    exact, prefix = {}, {}
    for entry in data["results"]:
        slug = entry["name"]
        pid = int(entry["url"].rstrip("/").split("/")[-1])
        exact[slug] = pid
        head = slug.split("-")[0]
        prefix.setdefault(head, pid)  # e.g. "deoxys" -> deoxys-normal id
    return exact, prefix


def form_slug(base_slug: str, form: str) -> str | None:
    f = form.lower()
    if "mega" in f:
        if f.endswith(" x"):
            return f"{base_slug}-mega-x"
        if f.endswith(" y"):
            return f"{base_slug}-mega-y"
        return f"{base_slug}-mega"
    if "alolan" in f:
        return f"{base_slug}-alola"
    if "galarian" in f:
        return f"{base_slug}-galar"
    if "hisuian" in f:
        return f"{base_slug}-hisui"
    if "gigantamax" in f:
        return f"{base_slug}-gmax"
    return None


def lookup(slug: str, exact: dict, prefix: dict) -> int | None:
    if slug in exact:
        return exact[slug]
    return prefix.get(slug.split("-")[0])


def main() -> None:
    exact, prefix = fetch_name_to_id()
    print(f"PokeAPI map: {len(exact)} names")

    df = pd.read_csv(CSV_PATH, encoding="cp1252")
    df.columns = [c.strip() for c in df.columns]

    out, unmatched = [], []
    nidoran_seen = 0
    for i, row in df.iterrows():
        base_name = str(row["Name"]).strip()
        form = str(row["Name2"]).strip()
        form = form if form and form.lower() != "nan" else None

        # The CSV has corrupted é / ♀ / ♂ glyphs. Repair the 3 affected names.
        forced_id = None
        if base_name.startswith("Flab"):          # Flabébé
            base_name, forced_id = "Flabébé", 669
        elif base_name.startswith("Nidoran"):     # Nidoran♀ (#29) / Nidoran♂ (#32)
            nidoran_seen += 1
            base_name, forced_id = (
                ("Nidoran♀", 29) if nidoran_seen == 1 else ("Nidoran♂", 32)
            )

        base_slug = slugify(base_name)
        dex = forced_id if forced_id else lookup(base_slug, exact, prefix)
        sprite_id = dex
        if form:
            fs = form_slug(base_slug, form)
            if fs and fs in exact:
                sprite_id = exact[fs]
        if dex is None:
            unmatched.append(base_name)

        sec = str(row["Secondary type"]).strip()
        sec = sec.lower() if sec and sec.lower() != "nan" else None
        types = [str(row["Primary Type"]).strip().lower()] + ([sec] if sec else [])

        out.append({
            "key": int(i),
            "dex": dex,
            "spriteId": sprite_id,
            "name": form or base_name,
            "baseName": base_name,
            "form": form,
            "types": types,
            "stats": {
                "hp": int(row["HP"]),
                "attack": int(row["Attack"]),
                "defense": int(row["Defense"]),
                "sp_attack": int(row["Sp.Attack"]),
                "sp_defense": int(row["Sp.Defense"]),
                "speed": int(row["Speed"]),
            },
            "total": int(row["Total"]),
        })

    OUT_PATH.write_text(json.dumps(out, ensure_ascii=False, indent=0), encoding="utf-8")
    print(f"Wrote {len(out)} pokemon -> {OUT_PATH.relative_to(ROOT)}")
    print(f"Unmatched dex ids: {len(unmatched)}", unmatched[:20])


if __name__ == "__main__":
    main()
