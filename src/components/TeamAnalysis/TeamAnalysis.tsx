import { useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  ALL_TYPES,
  POKEMON_TYPES,
  type Pokemon,
  getDefenseProfile,
  getTypeColor,
} from '../../types/pokemon';

interface TeamAnalysisProps {
  members: Pokemon[];
  onClose: () => void;
}

interface TypeCoverage {
  type: string;
  weak: number; // members taking >1x from this attacking type
  resist: number; // members taking <1x (includes immunities)
  immune: number; // members taking 0x
  net: number; // weak - resist  (higher = more dangerous to the team)
}

export const TeamAnalysis = ({ members, onClose }: TeamAnalysisProps) => {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const coverage = useMemo<TypeCoverage[]>(() => {
    const profiles = members.map((m) => getDefenseProfile(m.types));
    return ALL_TYPES.map((type) => {
      let weak = 0;
      let resist = 0;
      let immune = 0;
      for (const profile of profiles) {
        const m = profile[type];
        if (m === 0) {
          immune += 1;
          resist += 1;
        } else if (m > 1) weak += 1;
        else if (m < 1) resist += 1;
      }
      return { type, weak, resist, immune, net: weak - resist };
    }).sort((a, b) => b.net - a.net || b.weak - a.weak);
  }, [members]);

  // Threats with no answer on the team: hit ≥1 member super-effectively and
  // nobody resists them. These are the holes a competitive player must patch.
  const uncovered = coverage.filter((c) => c.weak > 0 && c.resist === 0);
  // Weaknesses shared by half or more of the team.
  const shared = coverage.filter((c) => c.weak >= Math.max(2, Math.ceil(members.length / 2)));

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[60] overflow-y-auto bg-black/70 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Team type analysis"
    >
      <motion.div
        initial={{ scale: 0.95, y: 20 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.95, y: 20 }}
        onClick={(e) => e.stopPropagation()}
        className="max-w-3xl mx-auto my-8 rounded-2xl bg-pokedex-screen border border-white/10 shadow-2xl p-6"
      >
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="text-xl font-bold text-white anime-text">Team Type Analysis</h2>
            <p className="text-xs text-white/50 mt-1">
              Defensive coverage across {members.length} Pokémon
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-white/70 hover:text-white transition-colors"
            aria-label="Close analysis"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Callouts */}
        <div className="grid sm:grid-cols-2 gap-3 mb-6">
          <div className="rounded-xl bg-pokedex-red/10 border border-pokedex-red/30 p-4">
            <p className="text-xs uppercase tracking-wide text-pokedex-red font-semibold mb-2">
              Unresolved threats
            </p>
            {uncovered.length ? (
              <div className="flex flex-wrap gap-1.5">
                {uncovered.map((c) => (
                  <Chip key={c.type} type={c.type} note={`${c.weak} hit`} />
                ))}
              </div>
            ) : (
              <p className="text-sm text-white/60">
                None — every type is resisted by at least one member. 🎉
              </p>
            )}
            <p className="text-[11px] text-white/40 mt-2">
              No team member resists these — bring coverage or a switch-in.
            </p>
          </div>

          <div className="rounded-xl bg-pokedex-yellow/10 border border-pokedex-yellow/30 p-4">
            <p className="text-xs uppercase tracking-wide text-pokedex-yellow font-semibold mb-2">
              Shared weaknesses
            </p>
            {shared.length ? (
              <div className="flex flex-wrap gap-1.5">
                {shared.map((c) => (
                  <Chip key={c.type} type={c.type} note={`${c.weak}×`} />
                ))}
              </div>
            ) : (
              <p className="text-sm text-white/60">
                Well balanced — no weakness is shared by half the team.
              </p>
            )}
            <p className="text-[11px] text-white/40 mt-2">
              A single Pokémon of these types could threaten much of the team.
            </p>
          </div>
        </div>

        {/* Full coverage table */}
        <p className="text-xs uppercase tracking-wide text-white/50 mb-3">
          Full defensive coverage (sorted most → least dangerous)
        </p>
        <div className="space-y-1.5">
          {coverage.map((c) => (
            <div key={c.type} className="flex items-center gap-3">
              <span
                className="w-20 shrink-0 text-center px-2 py-1 rounded-md text-[11px] font-semibold text-white capitalize shadow"
                style={{ backgroundColor: getTypeColor(c.type) }}
              >
                {POKEMON_TYPES[c.type]?.name ?? c.type}
              </span>

              {/* Diverging bar: weak (red) to the right, resist (blue) to the left */}
              <div className="flex-1 flex items-center">
                <div className="flex-1 flex justify-end">
                  <div className="flex gap-0.5">
                    {Array.from({ length: c.resist }).map((_, i) => (
                      <span
                        key={`r-${i}`}
                        className="w-2.5 h-4 rounded-sm bg-pokedex-blue-light/80"
                        title="resists / immune"
                      />
                    ))}
                  </div>
                </div>
                <div className="w-px h-5 bg-white/15 mx-1.5" />
                <div className="flex-1 flex gap-0.5">
                  {Array.from({ length: c.weak }).map((_, i) => (
                    <span
                      key={`w-${i}`}
                      className="w-2.5 h-4 rounded-sm bg-pokedex-red/80"
                      title="weak to"
                    />
                  ))}
                </div>
              </div>

              <span className="w-24 shrink-0 text-right text-[11px] font-mono text-white/50">
                <span className="text-pokedex-blue-light">{c.resist}</span>
                {' / '}
                <span className="text-pokedex-red">{c.weak}</span>
              </span>
            </div>
          ))}
        </div>

        <p className="text-[11px] text-white/40 mt-4 text-center">
          Left (blue) = members that resist · right (red) = members weak to that attacking type.
        </p>
      </motion.div>
    </motion.div>
  );
};

const Chip = ({ type, note }: { type: string; note?: string }) => (
  <span
    className="px-2 py-0.5 rounded-md text-[11px] font-semibold text-white capitalize shadow flex items-center gap-1"
    style={{ backgroundColor: getTypeColor(type) }}
  >
    {POKEMON_TYPES[type]?.name ?? type}
    {note && <span className="bg-black/25 rounded px-1 text-[10px]">{note}</span>}
  </span>
);
