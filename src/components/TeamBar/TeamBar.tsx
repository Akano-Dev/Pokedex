import { AnimatePresence, motion } from 'framer-motion';
import { type Pokemon, getTypeColor } from '../../types/pokemon';
import { artworkUrl } from '../../lib/sprites';
import { MAX_TEAM } from '../../hooks/useTeam';

interface TeamBarProps {
  members: Pokemon[];
  onRemove: (key: number) => void;
  onOpenMember: (key: number) => void;
  onAnalyze: () => void;
  onClear: () => void;
}

export const TeamBar = ({
  members,
  onRemove,
  onOpenMember,
  onAnalyze,
  onClear,
}: TeamBarProps) => {
  const slots = Array.from({ length: MAX_TEAM }, (_, i) => members[i] ?? null);

  return (
    <AnimatePresence>
      {members.length > 0 && (
        <motion.div
          initial={{ y: 100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 100, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 300, damping: 30 }}
          className="fixed bottom-0 inset-x-0 z-40 border-t border-white/10 bg-pokedex-screen/90 backdrop-blur-md"
        >
          <div className="max-w-6xl mx-auto px-4 py-3 flex items-center gap-3">
            <div className="hidden sm:flex flex-col leading-tight shrink-0">
              <span className="text-xs uppercase tracking-wide text-pokedex-yellow/80 font-semibold">
                My Team
              </span>
              <span className="text-[11px] text-white/40">
                {members.length}/{MAX_TEAM}
              </span>
            </div>

            <div className="flex-1 flex items-center gap-2 overflow-x-auto">
              {slots.map((member, i) =>
                member ? (
                  <motion.button
                    key={member.key}
                    layout
                    initial={{ scale: 0.6, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    onClick={() => onOpenMember(member.key)}
                    title={`${member.name} — click for details`}
                    className="relative group shrink-0 w-12 h-12 rounded-xl flex items-center justify-center"
                    style={{
                      background: `radial-gradient(circle at 50% 35%, ${getTypeColor(
                        member.types[0]
                      )}55, transparent 70%)`,
                    }}
                  >
                    <img
                      src={artworkUrl(member.spriteId)}
                      onError={(e) => {
                        if (member.spriteId !== member.dex)
                          (e.currentTarget as HTMLImageElement).src = artworkUrl(member.dex);
                      }}
                      alt={member.name}
                      className="w-full h-full object-contain drop-shadow"
                    />
                    <span
                      role="button"
                      tabIndex={0}
                      onClick={(e) => {
                        e.stopPropagation();
                        onRemove(member.key);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.stopPropagation();
                          onRemove(member.key);
                        }
                      }}
                      aria-label={`Remove ${member.name} from team`}
                      className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-pokedex-red text-white text-[10px] leading-none flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      ✕
                    </span>
                  </motion.button>
                ) : (
                  <div
                    key={`empty-${i}`}
                    className="shrink-0 w-12 h-12 rounded-xl border-2 border-dashed border-white/10"
                  />
                )
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={onAnalyze}
                className="px-4 py-2 rounded-xl bg-pokedex-blue/80 hover:bg-pokedex-blue text-white text-sm font-semibold shadow-lg glow-blue transition-colors"
              >
                Analyze
              </motion.button>
              <button
                onClick={onClear}
                className="px-2 py-2 rounded-xl text-white/50 hover:text-white text-xs transition-colors"
                aria-label="Clear team"
              >
                Clear
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
