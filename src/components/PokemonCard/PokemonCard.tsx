import { motion } from 'framer-motion';
import { useState } from 'react';
import { type Pokemon, getTypeColor } from '../../types/pokemon';
import { artworkUrl } from '../../lib/sprites';

interface PokemonCardProps {
  pokemon: Pokemon;
  index: number;
  onClick?: () => void;
  inTeam?: boolean;
  teamFull?: boolean;
  onToggleTeam?: () => void;
}

export const PokemonCard = ({
  pokemon,
  index,
  onClick,
  inTeam = false,
  teamFull = false,
  onToggleTeam,
}: PokemonCardProps) => {
  const [src, setSrc] = useState(artworkUrl(pokemon.spriteId));
  const primaryType = pokemon.types[0];
  const typeColor = getTypeColor(primaryType);
  const secondaryType = pokemon.types[1];
  const secondaryColor = secondaryType ? getTypeColor(secondaryType) : null;

  const pokemonNumber = `#${pokemon.dex.toString().padStart(3, '0')}`;

  // Fall back to the base-species artwork if a form sprite is missing.
  const handleError = () => {
    if (pokemon.spriteId !== pokemon.dex) setSrc(artworkUrl(pokemon.dex));
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: Math.min(index * 0.025, 0.35) }}
      whileHover={{ scale: 1.04, y: -5 }}
      whileTap={{ scale: 0.97 }}
      onClick={onClick}
      className="relative group cursor-pointer"
    >
      <div
        className="relative overflow-hidden rounded-2xl p-4 h-full"
        style={{
          background: `linear-gradient(135deg, ${typeColor}20 0%, ${secondaryColor ? `${secondaryColor}15` : `${typeColor}10`} 100%)`,
        }}
      >
        <div
          className="absolute inset-0 rounded-2xl border-2 transition-colors duration-300"
          style={{ borderColor: `${typeColor}50` }}
        />
        <div
          className="absolute inset-0 rounded-2xl border-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
          style={{
            borderColor: typeColor,
            boxShadow: `inset 0 0 20px ${typeColor}30, 0 0 20px ${typeColor}20`,
          }}
        />

        <div className="relative z-10 flex flex-col items-center">
          <div className="absolute top-0 left-0 text-xs font-mono text-white/40">
            {pokemonNumber}
          </div>
          {!pokemon.official ? (
            <div
              title="Fan-made mega (not in the official games)"
              className="absolute top-0 right-0 text-[9px] font-semibold text-fuchsia-300/90 uppercase tracking-wide"
            >
              ✦ Fan
            </div>
          ) : pokemon.form ? (
            <div className="absolute top-0 right-0 text-[9px] font-semibold text-pokedex-yellow/80 uppercase tracking-wide">
              Form
            </div>
          ) : null}

          <motion.div layoutId={`sprite-${pokemon.key}`} className="relative w-24 h-24 md:w-28 md:h-28 mb-2">
            <div
              className="absolute inset-0 rounded-full opacity-30 blur-xl group-hover:opacity-50 transition-opacity"
              style={{ backgroundColor: typeColor }}
            />
            <img
              src={src}
              onError={handleError}
              alt={pokemon.name}
              className="w-full h-full object-contain drop-shadow-lg relative z-10"
              loading="lazy"
            />
          </motion.div>

          <h3 className="text-sm md:text-base font-bold text-white text-center mb-1 anime-text leading-tight">
            {pokemon.name}
          </h3>

          <div className="flex gap-1.5 flex-wrap justify-center">
            {pokemon.types.map((type) => (
              <span
                key={type}
                className="px-2.5 py-0.5 rounded-full text-[10px] font-medium text-white capitalize shadow-sm"
                style={{ backgroundColor: getTypeColor(type) }}
              >
                {type}
              </span>
            ))}
          </div>
        </div>

        {onToggleTeam && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onToggleTeam();
            }}
            disabled={!inTeam && teamFull}
            title={
              inTeam
                ? 'Remove from team'
                : teamFull
                  ? 'Team is full (6/6)'
                  : 'Add to team'
            }
            aria-label={inTeam ? 'Remove from team' : 'Add to team'}
            className={`absolute bottom-2 right-2 z-20 w-7 h-7 rounded-full flex items-center justify-center text-sm font-bold shadow-md transition-all
              ${
                inTeam
                  ? 'bg-pokedex-red text-white opacity-100'
                  : teamFull
                    ? 'bg-white/10 text-white/30 opacity-0 group-hover:opacity-100 cursor-not-allowed'
                    : 'bg-white/15 text-white opacity-0 group-hover:opacity-100 hover:bg-pokedex-blue'
              }`}
          >
            {inTeam ? '✓' : '+'}
          </button>
        )}

        <div className="absolute top-2 right-2 w-3 h-3 border-t-2 border-r-2 border-white/10 rounded-tr-lg" />
        <div className="absolute bottom-2 left-2 w-3 h-3 border-b-2 border-l-2 border-white/10 rounded-bl-lg" />
      </div>
    </motion.div>
  );
};
