import { motion } from 'framer-motion';
import { POKEMON_TYPES, getTypeColor } from '../../types/pokemon';

interface TypeFilterProps {
  types: string[];
  selectedType: string | null;
  onSelectType: (type: string | null) => void;
}

export const TypeFilter = ({ types, selectedType, onSelectType }: TypeFilterProps) => {
  const container = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.03,
      },
    },
  };

  const item = {
    hidden: { opacity: 0, y: 10 },
    show: { opacity: 1, y: 0 },
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.1 }}
      className="w-full"
    >
      <div className="flex items-center gap-2 mb-3">
        <span className="text-sm text-pokedex-yellow/80 font-medium">Filter by Type:</span>
        {selectedType && (
          <motion.button
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => onSelectType(null)}
            className="px-2 py-0.5 text-xs bg-pokedex-red/20 text-pokedex-red rounded-full border border-pokedex-red/30 hover:bg-pokedex-red/30 transition-colors"
          >
            Clear Filter
          </motion.button>
        )}
      </div>

      <motion.div
        variants={container}
        initial="hidden"
        animate="show"
        className="flex flex-wrap gap-2"
      >
        {types.map((type) => {
          const typeInfo = POKEMON_TYPES[type];
          const typeColor = getTypeColor(type);
          const isSelected = selectedType?.toLowerCase() === type.toLowerCase();

          return (
            <motion.button
              key={type}
              variants={item}
              whileHover={{ scale: 1.05, y: -2 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => onSelectType(isSelected ? null : type)}
              className={`
                px-3 py-1.5 rounded-lg text-xs font-medium capitalize
                transition-all duration-300 border-2
                ${isSelected
                  ? 'text-white shadow-lg'
                  : 'text-white/80 hover:text-white hover:shadow-md'
                }
              `}
              style={{
                backgroundColor: isSelected ? typeColor : `${typeColor}40`,
                borderColor: isSelected ? typeColor : `${typeColor}60`,
                boxShadow: isSelected ? `0 4px 15px ${typeColor}50` : undefined,
              }}
            >
              {typeInfo?.name || type}
            </motion.button>
          );
        })}
      </motion.div>
    </motion.div>
  );
};
