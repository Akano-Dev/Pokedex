# Pokédex

An animated, fully client-side Pokédex for **1,300+ Pokémon** (every species plus
their Mega / regional / alternate forms) built with React, TypeScript and Vite.
Search, filter, sort, inspect full stats and type match-ups, and **build a team of
six with live defensive-coverage analysis**.

> 🔗 **Live demo:** _add your deploy URL here_ (see [Deployment](#deployment))
>
> 📸 _Add a screenshot or GIF to `docs/` and embed it here — it's the single
> biggest thing a visitor looks at._

---

## Features

- **Browse 1,300+ Pokémon** — official artwork, lazy-loaded, with graceful
  sprite fallbacks for alternate forms.
- **Instant search** by name, base species or Dex number.
- **Filter by type** and **sort** by Dex number, name, total stats, or any
  individual stat (Attack / Defense / HP / Speed).
- **Rich detail view** — base-stat radar chart, animated stat bars, abilities
  with effect descriptions, and a full **type match-up** breakdown
  (weaknesses / resistances / immunities, with 4× and ¼× multipliers).
- **🆕 Team Builder** — add up to six Pokémon to a team (persisted in
  `localStorage`) and open the **Team Analysis** panel to see:
  - **Unresolved threats** — attacking types that hit your team but that _no_
    member resists.
  - **Shared weaknesses** — types half or more of your team is weak to.
  - A full **defensive-coverage table** sorted from most to least dangerous.
- **Keyboard navigation** — `←` / `→` to move between Pokémon, `Esc` to close.
- Fan-made Mega forms are included but clearly **flagged as non-canonical**.

## Tech stack

| Area        | Choice                                              |
| ----------- | --------------------------------------------------- |
| Framework   | React 19 + TypeScript                               |
| Build tool  | Vite                                                |
| Styling     | Tailwind CSS v4                                      |
| Animation   | Framer Motion                                       |
| Data        | Static JSON, pre-built from PokeAPI (no runtime API) |
| ML (side experiment) | Python · scikit-learn · pandas             |

The app ships its data as a bundled JSON file, so there is **no backend and no
runtime API calls for Pokémon data** — it deploys as a static site.

## Getting started

**Prerequisites:** Node.js 18+ and npm.

```bash
# install dependencies
npm install

# start the dev server (http://localhost:5173)
npm run dev

# type-check + production build into dist/
npm run build

# preview the production build locally
npm run preview

# lint
npm run lint
```

## Project structure

```
src/
  components/
    Header/          Animated title bar
    SearchBar/       Name / dex search input
    TypeFilter/      Type chip filters
    PokemonCard/     Grid card
    PokemonDetail/   Full-screen detail modal (stats, abilities, matchups)
    TeamBar/         Persistent bottom dock showing the current team
    TeamAnalysis/    Team defensive-coverage analysis modal
  hooks/
    usePokemon.ts    Filtering, sorting, and a key→Pokémon lookup
    useTeam.ts       Team state, capped at 6, persisted to localStorage
  lib/
    sprites.ts       Shared official-artwork URL helper
  types/
    pokemon.ts       Types, the Gen-6+ type chart, and matchup/coverage helpers
  data/
    pokemon.json     Pre-built dataset (species + forms)
    abilities.json   Ability names + effect text

scripts/             Python data pipeline (rebuilds src/data/*.json from PokeAPI)
ml/                  Stand-alone ML experiment (see below)
dataset/             Source Kaggle CSV used by the ML experiment
```

## Data pipeline

The dataset in `src/data/` is generated, not hand-maintained. `scripts/enrich_pokemon.py`
re-resolves every species and alternate form against PokeAPI to pull correct
stats, types, abilities (with effect text), height and weight, and guarantees all
50 official Mega / Primal forms are present. Regenerate with:

```bash
python scripts/enrich_pokemon.py
```

## ML experiment — "Can you predict a Pokémon's type from its stats?"

`ml/train.py` trains a Random Forest to predict a Pokémon's **primary type** from
its six base stats (HP, Attack, Defense, Sp. Atk, Sp. Def, Speed).

**The honest result: mostly no.** Test accuracy lands around **23%** (vs. a 13%
majority-class baseline) — better than guessing, but far from reliable. That's the
expected, interesting finding: six stat numbers simply don't carry enough signal
to determine type, so the model is a documented **negative result** rather than a
production feature. Metrics live in `ml/model/metrics.json`.

```bash
cd ml
pip install -r requirements.txt
python train.py        # writes metrics + feature importances to ml/model/
```

> The trained `*.joblib` artifact (~34 MB) is git-ignored — regenerate it with the
> command above rather than committing it.

## Deployment

This is a static site — any static host works. Easiest path:

```bash
npm run build          # outputs to dist/
```

Then drag-and-drop `dist/` to Netlify, or connect the repo to
**Vercel / Netlify / Cloudflare Pages** for automatic deploys on push.

## Roadmap

- [ ] Evolution chains in the detail view
- [ ] Moves / learnsets
- [ ] Shiny sprite toggle
- [ ] Generation / region filter
- [ ] Shareable URLs per Pokémon (`/pokemon/6`)
- [ ] Unit tests (Vitest) for `getMatchups` and `getDefenseProfile`

## Disclaimer

This is a non-commercial fan project for educational purposes. Pokémon and all
related names, sprites and data are trademarks of **Nintendo, Game Freak and The
Pokémon Company**. This project is not affiliated with or endorsed by them.
Artwork is served from the community [PokeAPI/sprites](https://github.com/PokeAPI/sprites)
repository.
