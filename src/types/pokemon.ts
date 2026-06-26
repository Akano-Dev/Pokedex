export interface PokemonStats {
  hp: number;
  attack: number;
  defense: number;
  sp_attack: number;
  sp_defense: number;
  speed: number;
}

export interface PokemonAbility {
  slug: string;
  name: string;
  is_hidden: boolean;
}

export interface Pokemon {
  key: number;          // unique per row (handles Mega / regional forms)
  dex: number;          // National Dex number (for #001 + sprite fallback)
  spriteId: number;     // PokeAPI artwork id (form-specific when available)
  name: string;         // display name (form name if a form, else species)
  baseName: string;     // species name
  form: string | null;  // e.g. "Mega Venusaur", "Alolan Rattata"
  types: string[];      // lowercased [primary, secondary?]
  stats: PokemonStats;
  total: number;
  height: number;       // metres
  weight: number;       // kilograms
  abilities: PokemonAbility[];
  official: boolean;    // false = fan-made mega (not in the games)
}

export interface PokemonType {
  name: string;
  color: string;
}

export const POKEMON_TYPES: Record<string, PokemonType> = {
  normal: { name: 'Normal', color: '#A8A878' },
  fire: { name: 'Fire', color: '#F08030' },
  water: { name: 'Water', color: '#6890F0' },
  electric: { name: 'Electric', color: '#F8D030' },
  grass: { name: 'Grass', color: '#78C850' },
  ice: { name: 'Ice', color: '#98D8D8' },
  fighting: { name: 'Fighting', color: '#C03028' },
  poison: { name: 'Poison', color: '#A040A0' },
  ground: { name: 'Ground', color: '#E0C068' },
  flying: { name: 'Flying', color: '#A890F0' },
  psychic: { name: 'Psychic', color: '#F85888' },
  bug: { name: 'Bug', color: '#A8B820' },
  rock: { name: 'Rock', color: '#B8A038' },
  ghost: { name: 'Ghost', color: '#705898' },
  dragon: { name: 'Dragon', color: '#7038F8' },
  dark: { name: 'Dark', color: '#705848' },
  steel: { name: 'Steel', color: '#B8B8D0' },
  fairy: { name: 'Fairy', color: '#EE99AC' },
};

export const ALL_TYPES = Object.keys(POKEMON_TYPES);

export const getTypeColor = (type: string): string =>
  POKEMON_TYPES[type.toLowerCase()]?.color || '#68A090';

/**
 * Type effectiveness chart (Gen 6+). Maps attacking type -> defending type ->
 * damage multiplier. Only non-1.0 values are listed.
 */
const TYPE_CHART: Record<string, Record<string, number>> = {
  normal: { rock: 0.5, ghost: 0, steel: 0.5 },
  fire: { fire: 0.5, water: 0.5, grass: 2, ice: 2, bug: 2, rock: 0.5, dragon: 0.5, steel: 2 },
  water: { fire: 2, water: 0.5, grass: 0.5, ground: 2, rock: 2, dragon: 0.5 },
  electric: { water: 2, electric: 0.5, grass: 0.5, ground: 0, flying: 2, dragon: 0.5 },
  grass: { fire: 0.5, water: 2, grass: 0.5, poison: 0.5, ground: 2, flying: 0.5, bug: 0.5, rock: 2, dragon: 0.5, steel: 0.5 },
  ice: { fire: 0.5, water: 0.5, grass: 2, ice: 0.5, ground: 2, flying: 2, dragon: 2, steel: 0.5 },
  fighting: { normal: 2, ice: 2, poison: 0.5, flying: 0.5, psychic: 0.5, bug: 0.5, rock: 2, ghost: 0, dark: 2, steel: 2, fairy: 0.5 },
  poison: { grass: 2, poison: 0.5, ground: 0.5, rock: 0.5, ghost: 0.5, steel: 0, fairy: 2 },
  ground: { fire: 2, electric: 2, grass: 0.5, poison: 2, flying: 0, bug: 0.5, rock: 2, steel: 2 },
  flying: { electric: 0.5, grass: 2, fighting: 2, bug: 2, rock: 0.5, steel: 0.5 },
  psychic: { fighting: 2, poison: 2, psychic: 0.5, dark: 0, steel: 0.5 },
  bug: { fire: 0.5, grass: 2, fighting: 0.5, poison: 0.5, flying: 0.5, psychic: 2, ghost: 0.5, dark: 2, steel: 0.5, fairy: 0.5 },
  rock: { fire: 2, ice: 2, fighting: 0.5, ground: 0.5, flying: 2, bug: 2, steel: 0.5 },
  ghost: { normal: 0, psychic: 2, ghost: 2, dark: 0.5 },
  dragon: { dragon: 2, steel: 0.5, fairy: 0 },
  dark: { fighting: 0.5, psychic: 2, ghost: 2, dark: 0.5, fairy: 0.5 },
  steel: { fire: 0.5, water: 0.5, electric: 0.5, ice: 2, rock: 2, steel: 0.5, fairy: 2 },
  fairy: { fire: 0.5, fighting: 2, poison: 0.5, dragon: 2, dark: 2, steel: 0.5 },
};

export interface Matchup {
  type: string;
  multiplier: number;
}

export interface Matchups {
  weaknesses: Matchup[]; // multiplier > 1 (2x or 4x)
  resistances: Matchup[]; // 0 < multiplier < 1
  immunities: string[]; // multiplier === 0
}

/**
 * Given a Pokémon's defending type(s), compute how every attacking type fares
 * against it (product of each defending type's multiplier).
 */
export const getMatchups = (defendingTypes: string[]): Matchups => {
  const weaknesses: Matchup[] = [];
  const resistances: Matchup[] = [];
  const immunities: string[] = [];

  for (const attacking of ALL_TYPES) {
    let multiplier = 1;
    for (const def of defendingTypes) {
      multiplier *= TYPE_CHART[attacking]?.[def.toLowerCase()] ?? 1;
    }
    if (multiplier === 0) immunities.push(attacking);
    else if (multiplier > 1) weaknesses.push({ type: attacking, multiplier });
    else if (multiplier < 1) resistances.push({ type: attacking, multiplier });
  }

  weaknesses.sort((a, b) => b.multiplier - a.multiplier);
  resistances.sort((a, b) => a.multiplier - b.multiplier);
  return { weaknesses, resistances, immunities };
};

/**
 * Full defensive profile: the damage multiplier this Pokémon takes from EACH of
 * the 18 attacking types. Used by the team analyser to aggregate coverage.
 */
export const getDefenseProfile = (
  defendingTypes: string[]
): Record<string, number> => {
  const profile: Record<string, number> = {};
  for (const attacking of ALL_TYPES) {
    let multiplier = 1;
    for (const def of defendingTypes) {
      multiplier *= TYPE_CHART[attacking]?.[def.toLowerCase()] ?? 1;
    }
    profile[attacking] = multiplier;
  }
  return profile;
};
