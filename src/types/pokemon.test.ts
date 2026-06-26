import { describe, expect, it } from 'vitest';
import {
  ALL_TYPES,
  getDefenseProfile,
  getMatchups,
} from './pokemon';

// Small helpers to make assertions read clearly.
const types = (ms: { type: string }[]) => ms.map((m) => m.type).sort();
const multiplierOf = (ms: { type: string; multiplier: number }[], type: string) =>
  ms.find((m) => m.type === type)?.multiplier;

describe('getMatchups — single type', () => {
  const fire = getMatchups(['fire']);

  it('lists Fire as weak to Water, Ground and Rock (all 2×)', () => {
    expect(types(fire.weaknesses)).toEqual(['ground', 'rock', 'water']);
    expect(multiplierOf(fire.weaknesses, 'water')).toBe(2);
  });

  it('lists Fire as resisting Fire, Grass, Ice, Bug, Steel and Fairy (½×)', () => {
    expect(types(fire.resistances)).toEqual(
      ['bug', 'fairy', 'fire', 'grass', 'ice', 'steel']
    );
    expect(multiplierOf(fire.resistances, 'grass')).toBe(0.5);
  });

  it('gives Fire no immunities', () => {
    expect(fire.immunities).toEqual([]);
  });
});

describe('getMatchups — immunities', () => {
  it('makes a Ghost type immune to Normal and Fighting', () => {
    const ghost = getMatchups(['ghost']);
    expect(ghost.immunities.sort()).toEqual(['fighting', 'normal']);
  });

  it('makes a Flying type immune to Ground', () => {
    expect(getMatchups(['flying']).immunities).toContain('ground');
  });
});

describe('getMatchups — dual types stack multiplicatively', () => {
  const rockGround = getMatchups(['rock', 'ground']);

  it('produces 4× weaknesses to Water and Grass', () => {
    expect(multiplierOf(rockGround.weaknesses, 'water')).toBe(4);
    expect(multiplierOf(rockGround.weaknesses, 'grass')).toBe(4);
  });

  it('cancels to immunity when one type zeroes the multiplier (Electric)', () => {
    // Electric does 0× to Ground, so the Rock/Ground product is 0 → immune.
    expect(rockGround.immunities).toContain('electric');
  });

  it('never double-counts a type across buckets', () => {
    const all = [
      ...rockGround.weaknesses.map((m) => m.type),
      ...rockGround.resistances.map((m) => m.type),
      ...rockGround.immunities,
    ];
    expect(new Set(all).size).toBe(all.length);
  });
});

describe('getDefenseProfile', () => {
  it('returns a multiplier for every one of the 18 types', () => {
    const profile = getDefenseProfile(['water']);
    expect(Object.keys(profile).sort()).toEqual([...ALL_TYPES].sort());
  });

  it('matches the known Fire profile', () => {
    const fire = getDefenseProfile(['fire']);
    expect(fire.water).toBe(2);
    expect(fire.grass).toBe(0.5);
    expect(fire.fire).toBe(0.5);
    expect(fire.normal).toBe(1);
  });

  it('agrees with getMatchups bucketing', () => {
    const profile = getDefenseProfile(['rock', 'ground']);
    const { weaknesses, resistances, immunities } = getMatchups(['rock', 'ground']);
    for (const w of weaknesses) expect(profile[w.type]).toBeGreaterThan(1);
    for (const r of resistances) expect(profile[r.type]).toBeLessThan(1);
    for (const t of immunities) expect(profile[t]).toBe(0);
  });
});
