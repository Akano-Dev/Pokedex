import { motion } from 'framer-motion';

export const Header = () => {
  return (
    <motion.header
      initial={{ y: -50, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.5, ease: 'easeOut' }}
      className="relative py-4 px-6"
    >
      <div className="flex items-center justify-center gap-4">
        {/* Pokéball decoration */}
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 20, repeat: Infinity, ease: 'linear' }}
          className="w-10 h-10 rounded-full bg-gradient-to-b from-pokedex-red to-pokedex-red-dark border-4 border-gray-800 relative overflow-hidden shadow-lg"
        >
          <div className="absolute inset-x-0 top-1/2 h-1 bg-gray-800 -translate-y-1/2" />
          <div className="absolute left-1/2 top-1/2 w-4 h-4 bg-white rounded-full -translate-x-1/2 -translate-y-1/2 border-3 border-gray-800" />
        </motion.div>

        {/* Title */}
        <div className="text-center">
          <motion.h1
            initial={{ scale: 0.8 }}
            animate={{ scale: 1 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="text-3xl md:text-4xl font-bold text-white anime-text tracking-wide"
          >
            <span className="text-pokedex-yellow">Poké</span>
            <span className="text-pokedex-blue-light">dex</span>
          </motion.h1>
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.4 }}
            className="text-xs text-pokedex-blue-light opacity-70 mt-1"
          >
            トレーナーのための図鑑
          </motion.p>
        </div>

        {/* Pokéball decoration */}
        <motion.div
          animate={{ rotate: -360 }}
          transition={{ duration: 20, repeat: Infinity, ease: 'linear' }}
          className="w-10 h-10 rounded-full bg-gradient-to-b from-pokedex-red to-pokedex-red-dark border-4 border-gray-800 relative overflow-hidden shadow-lg"
        >
          <div className="absolute inset-x-0 top-1/2 h-1 bg-gray-800 -translate-y-1/2" />
          <div className="absolute left-1/2 top-1/2 w-4 h-4 bg-white rounded-full -translate-x-1/2 -translate-y-1/2 border-3 border-gray-800" />
        </motion.div>
      </div>
    </motion.header>
  );
};
