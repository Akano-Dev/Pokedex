import { useCallback, useEffect, useState } from 'react';

export const MAX_TEAM = 6;
const STORAGE_KEY = 'pokedex.team.v1';

const loadInitial = (): number[] => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    // Keep only numbers, de-dupe, and cap at the team size.
    return [...new Set(parsed.filter((k): k is number => typeof k === 'number'))].slice(
      0,
      MAX_TEAM
    );
  } catch {
    return [];
  }
};

/**
 * Manages the user's team of up to six Pokémon (stored by their unique `key`),
 * persisted to localStorage so it survives a refresh.
 */
export const useTeam = () => {
  const [team, setTeam] = useState<number[]>(loadInitial);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(team));
    } catch {
      // Ignore quota / privacy-mode write failures — the team just won't persist.
    }
  }, [team]);

  const isInTeam = useCallback((key: number) => team.includes(key), [team]);

  const isFull = team.length >= MAX_TEAM;

  const toggle = useCallback((key: number) => {
    setTeam((current) => {
      if (current.includes(key)) return current.filter((k) => k !== key);
      if (current.length >= MAX_TEAM) return current; // full — ignore the add
      return [...current, key];
    });
  }, []);

  const remove = useCallback((key: number) => {
    setTeam((current) => current.filter((k) => k !== key));
  }, []);

  const clear = useCallback(() => setTeam([]), []);

  return { team, isInTeam, isFull, toggle, remove, clear };
};
