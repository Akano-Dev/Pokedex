import { useMemo, useState } from 'react';
import pokemonData from '../data/pokemon.json';
import { ALL_TYPES, type Pokemon } from '../types/pokemon';

const ALL_POKEMON = pokemonData as Pokemon[];

export type SortKey = 'dex' | 'name' | 'total' | 'attack' | 'defense' | 'hp' | 'speed';

export const SORT_OPTIONS: { key: SortKey; label: string }[] = [
  { key: 'dex', label: 'Number' },
  { key: 'name', label: 'Name (A–Z)' },
  { key: 'total', label: 'Total stats' },
  { key: 'attack', label: 'Attack' },
  { key: 'defense', label: 'Defense' },
  { key: 'hp', label: 'HP' },
  { key: 'speed', label: 'Speed' },
];

export const usePokemon = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedType, setSelectedType] = useState<string | null>(null);
  const [sortKey, setSortKey] = useState<SortKey>('dex');

  const filteredPokemon = useMemo(() => {
    let result = ALL_POKEMON;

    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      result = result.filter(
        (p) =>
          p.name.toLowerCase().includes(query) ||
          p.baseName.toLowerCase().includes(query) ||
          String(p.dex).includes(query)
      );
    }

    if (selectedType) {
      result = result.filter((p) =>
        p.types.some((t) => t.toLowerCase() === selectedType.toLowerCase())
      );
    }

    const sorted = [...result];
    sorted.sort((a, b) => {
      switch (sortKey) {
        case 'name':
          return a.name.localeCompare(b.name);
        case 'total':
          return b.total - a.total;
        case 'attack':
        case 'defense':
        case 'hp':
        case 'speed':
          return b.stats[sortKey] - a.stats[sortKey];
        default:
          return a.key - b.key; // dex order (data is pre-sorted by dex+form)
      }
    });
    return sorted;
  }, [searchQuery, selectedType, sortKey]);

  // Only show type chips that actually occur in the data, in canonical order.
  const types = useMemo(() => {
    const present = new Set<string>();
    ALL_POKEMON.forEach((p) => p.types.forEach((t) => present.add(t)));
    return ALL_TYPES.filter((t) => present.has(t));
  }, []);

  // Stable key -> Pokémon lookup so consumers (e.g. the team) can resolve a
  // member by key even when it's been filtered out of the visible list.
  const pokemonByKey = useMemo(() => {
    const map = new Map<number, Pokemon>();
    ALL_POKEMON.forEach((p) => map.set(p.key, p));
    return map;
  }, []);

  return {
    total: ALL_POKEMON.length,
    filteredPokemon,
    searchQuery,
    setSearchQuery,
    selectedType,
    setSelectedType,
    sortKey,
    setSortKey,
    types,
    pokemonByKey,
  };
};
