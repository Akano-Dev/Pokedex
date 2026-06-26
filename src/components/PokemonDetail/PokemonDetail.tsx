import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import {
  type Pokemon,
  getMatchups,
  getTypeColor,
  POKEMON_TYPES,
} from '../../types/pokemon';
import { artworkUrl } from '../../lib/sprites';
import abilityInfo from '../../data/abilities.json';

const ABILITIES = abilityInfo as Record<string, { name: string; short: string }>;

interface PokemonDetailProps {
  pokemon: Pokemon;
  onBack: () => void;
  onPrev?: () => void;
  onNext?: () => void;
  inTeam?: boolean;
  teamFull?: boolean;
  onToggleTeam?: () => void;
}

const STAT_LABELS: Record<keyof Pokemon['stats'], string> = {
  hp: 'HP',
  attack: 'Attack',
  defense: 'Defense',
  sp_attack: 'Sp. Atk',
  sp_defense: 'Sp. Def',
  speed: 'Speed',
};

const MAX_STAT = 255;

const TypeChip = ({ type, multiplier }: { type: string; multiplier?: number }) => (
  <span
    className="px-3 py-1 rounded-lg text-xs font-semibold text-white capitalize shadow-md flex items-center gap-1.5"
    style={{ backgroundColor: getTypeColor(type) }}
  >
    {POKEMON_TYPES[type]?.name ?? type}
    {multiplier !== undefined && (
      <span className="bg-black/25 rounded px-1 text-[10px]">
        {multiplier % 1 === 0 ? multiplier : multiplier.toFixed(2).replace(/0$/, '')}×
      </span>
    )}
  </span>
);

// SVG hexagon radar chart of the six base stats.
const RADAR_AXES: { key: keyof Pokemon['stats']; label: string }[] = [
  { key: 'hp', label: 'HP' },
  { key: 'attack', label: 'Atk' },
  { key: 'defense', label: 'Def' },
  { key: 'speed', label: 'Spe' },
  { key: 'sp_defense', label: 'SpD' },
  { key: 'sp_attack', label: 'SpA' },
];

const StatRadar = ({ stats, color }: { stats: Pokemon['stats']; color: string }) => {
  const cx = 110, cy = 105, R = 80, MAX = 200;
  const point = (i: number, scale: number): [number, number] => {
    const ang = -Math.PI / 2 + (i * Math.PI) / 3;
    return [cx + Math.cos(ang) * R * scale, cy + Math.sin(ang) * R * scale];
  };
  const poly = (scale: number) =>
    RADAR_AXES.map((_, i) => point(i, scale).join(',')).join(' ');
  const dataPoly = RADAR_AXES
    .map((a, i) => point(i, Math.min(stats[a.key] / MAX, 1)).join(','))
    .join(' ');

  return (
    <svg viewBox="0 0 220 210" className="w-full max-w-[260px] mx-auto">
      {[0.25, 0.5, 0.75, 1].map((s) => (
        <polygon key={s} points={poly(s)} fill="none" stroke="rgba(255,255,255,0.12)" />
      ))}
      {RADAR_AXES.map((a, i) => {
        const [x, y] = point(i, 1);
        const [lx, ly] = point(i, 1.22);
        return (
          <g key={a.key}>
            <line x1={cx} y1={cy} x2={x} y2={y} stroke="rgba(255,255,255,0.12)" />
            <text x={lx} y={ly} fill="rgba(255,255,255,0.55)" fontSize="11"
                  textAnchor="middle" dominantBaseline="middle">{a.label}</text>
          </g>
        );
      })}
      <motion.polygon
        initial={{ opacity: 0, scale: 0.6 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.35, duration: 0.5 }}
        style={{ transformOrigin: `${cx}px ${cy}px` }}
        points={dataPoly}
        fill={`${color}55`}
        stroke={color}
        strokeWidth={2}
      />
    </svg>
  );
};

export const PokemonDetail = ({
  pokemon,
  onBack,
  onPrev,
  onNext,
  inTeam = false,
  teamFull = false,
  onToggleTeam,
}: PokemonDetailProps) => {
  const [src, setSrc] = useState(artworkUrl(pokemon.spriteId));
  const typeColor = getTypeColor(pokemon.types[0]);
  const secondaryColor = pokemon.types[1] ? getTypeColor(pokemon.types[1]) : typeColor;
  const { weaknesses, resistances, immunities } = getMatchups(pokemon.types);

  // Esc to close, arrow keys to navigate between Pokémon.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onBack();
      else if (e.key === 'ArrowLeft') onPrev?.();
      else if (e.key === 'ArrowRight') onNext?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onBack, onPrev, onNext]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      className="fixed inset-0 z-50 overflow-y-auto"
      style={{
        background: `radial-gradient(circle at 50% 0%, ${typeColor}40, #0f0f23 60%)`,
      }}
    >
      <div className="max-w-3xl mx-auto px-4 py-6">
        {/* Top bar: back + prev/next */}
        <div className="flex items-center justify-between mb-2">
          <motion.button
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            whileHover={{ x: -4 }}
            onClick={onBack}
            className="flex items-center gap-2 text-white/80 hover:text-white"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            <span className="text-sm font-medium">Back</span>
            <span className="text-xs text-white/40">(Esc)</span>
          </motion.button>

          {onToggleTeam && (
            <motion.button
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.96 }}
              onClick={onToggleTeam}
              disabled={!inTeam && teamFull}
              className={`px-4 py-2 rounded-xl text-sm font-semibold shadow-lg transition-colors disabled:opacity-40 disabled:cursor-not-allowed
                ${inTeam ? 'bg-pokedex-red/80 hover:bg-pokedex-red text-white' : 'bg-pokedex-blue/80 hover:bg-pokedex-blue text-white'}`}
            >
              {inTeam ? '✓ In team' : teamFull ? 'Team full (6/6)' : '+ Add to team'}
            </motion.button>
          )}

          <div className="flex items-center gap-2">
            <button
              onClick={onPrev}
              disabled={!onPrev}
              className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-white disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
              aria-label="Previous Pokémon"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            <button
              onClick={onNext}
              disabled={!onNext}
              className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-white disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
              aria-label="Next Pokémon"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </div>
        </div>

        {/* Hero */}
        <div className="flex flex-col items-center text-center">
          <span className="font-mono text-white/40 text-lg">
            #{pokemon.dex.toString().padStart(3, '0')}
          </span>

          <motion.div
            layoutId={`sprite-${pokemon.key}`}
            className="relative w-56 h-56 md:w-64 md:h-64"
          >
            <div
              className="absolute inset-0 rounded-full opacity-40 blur-3xl"
              style={{ backgroundColor: typeColor }}
            />
            <img
              src={src}
              onError={() => pokemon.spriteId !== pokemon.dex && setSrc(artworkUrl(pokemon.dex))}
              alt={pokemon.name}
              className="w-full h-full object-contain drop-shadow-2xl relative z-10"
            />
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="text-3xl md:text-4xl font-bold text-white anime-text mt-2"
          >
            {pokemon.name}
          </motion.h1>
          {pokemon.form && (
            <p className="text-sm text-pokedex-yellow/80 mt-1">
              Form of {pokemon.baseName}
            </p>
          )}
          {!pokemon.official && (
            <p className="mt-1 inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full bg-fuchsia-500/15 text-fuchsia-300 border border-fuchsia-400/30">
              ✦ Fan-made mega — not in the official games
            </p>
          )}

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="flex gap-2 mt-3"
          >
            {pokemon.types.map((t) => (
              <TypeChip key={t} type={t} />
            ))}
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.22 }}
            className="flex gap-8 mt-4 text-sm"
          >
            <div className="text-center">
              <p className="text-white/40 text-xs uppercase tracking-wide">Height</p>
              <p className="font-mono text-white">{pokemon.height} m</p>
            </div>
            <div className="text-center">
              <p className="text-white/40 text-xs uppercase tracking-wide">Weight</p>
              <p className="font-mono text-white">{pokemon.weight} kg</p>
            </div>
          </motion.div>
        </div>

        {/* Abilities */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
          className="rounded-2xl bg-white/5 backdrop-blur-sm border border-white/10 p-5 mt-8"
        >
          <h2 className="text-lg font-bold text-white mb-3">Abilities</h2>
          {pokemon.abilities.length ? (
            <div className="grid sm:grid-cols-2 gap-3">
              {pokemon.abilities.map((a) => (
                <div key={a.slug} className="rounded-xl bg-black/20 p-3">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-semibold text-white">{a.name}</span>
                    {a.is_hidden && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-pokedex-yellow/20 text-pokedex-yellow uppercase tracking-wide">
                        Hidden
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-white/60 leading-relaxed">
                    {ABILITIES[a.slug]?.short || 'No description available.'}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-white/40">
              No ability data for this fan-made form.
            </p>
          )}
        </motion.div>

        {/* Cards */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="grid md:grid-cols-2 gap-4 mt-4"
        >
          {/* Base stats */}
          <div className="rounded-2xl bg-white/5 backdrop-blur-sm border border-white/10 p-5">
            <h2 className="text-lg font-bold text-white mb-4">Base Stats</h2>
            <StatRadar stats={pokemon.stats} color={typeColor} />
            <div className="space-y-3 mt-4">
              {(Object.keys(STAT_LABELS) as (keyof Pokemon['stats'])[]).map((stat, i) => {
                const value = pokemon.stats[stat];
                return (
                  <div key={stat} className="flex items-center gap-3">
                    <span className="w-16 text-xs text-white/60 shrink-0">{STAT_LABELS[stat]}</span>
                    <span className="w-9 text-right text-sm font-mono text-white shrink-0">{value}</span>
                    <div className="flex-1 h-2.5 rounded-full bg-black/30 overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${(value / MAX_STAT) * 100}%` }}
                        transition={{ delay: 0.3 + i * 0.06, duration: 0.5, ease: 'easeOut' }}
                        className="h-full rounded-full"
                        style={{ background: `linear-gradient(90deg, ${typeColor}, ${secondaryColor})` }}
                      />
                    </div>
                  </div>
                );
              })}
              <div className="flex items-center gap-3 pt-2 border-t border-white/10">
                <span className="w-16 text-xs text-pokedex-yellow font-semibold shrink-0">Total</span>
                <span className="w-9 text-right text-sm font-mono text-pokedex-yellow shrink-0">{pokemon.total}</span>
                <div className="flex-1" />
              </div>
            </div>
          </div>

          {/* Type matchups */}
          <div className="rounded-2xl bg-white/5 backdrop-blur-sm border border-white/10 p-5">
            <h2 className="text-lg font-bold text-white mb-4">Type Matchups</h2>

            <p className="text-xs uppercase tracking-wide text-pokedex-red mb-2">Weak to</p>
            <div className="flex flex-wrap gap-2 mb-4">
              {weaknesses.length ? (
                weaknesses.map((w) => <TypeChip key={w.type} type={w.type} multiplier={w.multiplier} />)
              ) : (
                <span className="text-xs text-white/40">None</span>
              )}
            </div>

            <p className="text-xs uppercase tracking-wide text-pokedex-blue-light mb-2">Resists</p>
            <div className="flex flex-wrap gap-2 mb-4">
              {resistances.length ? (
                resistances.map((r) => <TypeChip key={r.type} type={r.type} multiplier={r.multiplier} />)
              ) : (
                <span className="text-xs text-white/40">None</span>
              )}
            </div>

            <p className="text-xs uppercase tracking-wide text-white/50 mb-2">Immune to</p>
            <div className="flex flex-wrap gap-2">
              {immunities.length ? (
                immunities.map((t) => <TypeChip key={t} type={t} />)
              ) : (
                <span className="text-xs text-white/40">None</span>
              )}
            </div>
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
};
