import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Header } from './components/Header';
import { SearchBar } from './components/SearchBar';
import { TypeFilter } from './components/TypeFilter';
import { PokemonCard } from './components/PokemonCard';
import { PokemonDetail } from './components/PokemonDetail';
import { TeamBar } from './components/TeamBar';
import { TeamAnalysis } from './components/TeamAnalysis';
import { SORT_OPTIONS, type SortKey, usePokemon } from './hooks/usePokemon';
import { useTeam } from './hooks/useTeam';
import type { Pokemon } from './types/pokemon';

const PAGE_SIZE = 60;

function App() {
  const {
    total,
    filteredPokemon,
    searchQuery,
    setSearchQuery,
    selectedType,
    setSelectedType,
    sortKey,
    setSortKey,
    types,
    pokemonByKey,
  } = usePokemon();

  const { team, isInTeam, isFull, toggle, remove, clear } = useTeam();

  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [selectedKey, setSelectedKey] = useState<number | null>(null);
  const [analysisOpen, setAnalysisOpen] = useState(false);

  // Resolve the stored team keys to full Pokémon (skip any that no longer exist).
  const teamMembers = useMemo(
    () =>
      team
        .map((key) => pokemonByKey.get(key))
        .filter((p): p is Pokemon => p !== undefined),
    [team, pokemonByKey]
  );

  // Reset pagination whenever the filters change. This "adjust state during
  // render" pattern is React's recommended alternative to a setState-in-effect.
  const filterSignature = `${searchQuery}::${selectedType ?? ''}::${sortKey}`;
  const [prevSignature, setPrevSignature] = useState(filterSignature);
  if (prevSignature !== filterSignature) {
    setPrevSignature(filterSignature);
    setVisibleCount(PAGE_SIZE);
  }

  const selectedIndex = selectedKey === null
    ? -1
    : filteredPokemon.findIndex((p) => p.key === selectedKey);
  const selected = selectedIndex >= 0 ? filteredPokemon[selectedIndex] : null;
  const goTo = (i: number) => setSelectedKey(filteredPokemon[i].key);

  const visible = filteredPokemon.slice(0, visibleCount);

  return (
    <div className="min-h-screen w-full text-white">
      <Header />

      <main className={`max-w-6xl mx-auto px-4 ${teamMembers.length > 0 ? 'pb-32' : 'pb-16'}`}>
        {/* Sticky controls */}
        <div className="sticky top-0 z-30 -mx-4 px-4 py-4 mb-6 bg-pokedex-screen/85 backdrop-blur-md border-b border-white/5">
          <div className="flex flex-col items-center gap-4">
            <div className="flex w-full max-w-2xl items-center justify-center gap-3 flex-wrap">
              <SearchBar value={searchQuery} onChange={setSearchQuery} />
              <select
                value={sortKey}
                onChange={(e) => setSortKey(e.target.value as SortKey)}
                className="bg-pokedex-screen-light/80 border-2 border-pokedex-blue/30 rounded-xl text-white text-sm px-3 py-3 focus:outline-none focus:border-pokedex-blue cursor-pointer"
                aria-label="Sort Pokémon"
              >
                {SORT_OPTIONS.map((o) => (
                  <option key={o.key} value={o.key}>
                    Sort: {o.label}
                  </option>
                ))}
              </select>
            </div>
            <TypeFilter
              types={types}
              selectedType={selectedType}
              onSelectType={setSelectedType}
            />
          </div>
        </div>

        {filteredPokemon.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <p className="text-2xl font-bold anime-text mb-2">No Pokémon found</p>
            <p className="text-pokedex-blue-light/70">
              Try a different search or clear the type filter.
            </p>
          </div>
        ) : (
          <>
            <p className="text-sm text-pokedex-blue-light/60 mb-4">
              Showing {visible.length} of {filteredPokemon.length}
              {filteredPokemon.length !== total && ` (filtered from ${total})`}
            </p>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
              {visible.map((pokemon, index) => (
                <PokemonCard
                  key={pokemon.key}
                  pokemon={pokemon}
                  index={index % PAGE_SIZE}
                  onClick={() => setSelectedKey(pokemon.key)}
                  inTeam={isInTeam(pokemon.key)}
                  teamFull={isFull}
                  onToggleTeam={() => toggle(pokemon.key)}
                />
              ))}
            </div>

            {visibleCount < filteredPokemon.length && (
              <div className="flex justify-center mt-10">
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
                  className="px-6 py-3 rounded-xl bg-pokedex-red/80 hover:bg-pokedex-red text-white font-semibold shadow-lg glow-red transition-colors"
                >
                  Load more ({filteredPokemon.length - visibleCount} left)
                </motion.button>
              </div>
            )}
          </>
        )}
      </main>

      <AnimatePresence>
        {selected && (
          <PokemonDetail
            key={selected.key}
            pokemon={selected}
            onBack={() => setSelectedKey(null)}
            onPrev={selectedIndex > 0 ? () => goTo(selectedIndex - 1) : undefined}
            onNext={
              selectedIndex < filteredPokemon.length - 1
                ? () => goTo(selectedIndex + 1)
                : undefined
            }
            inTeam={isInTeam(selected.key)}
            teamFull={isFull}
            onToggleTeam={() => toggle(selected.key)}
          />
        )}
      </AnimatePresence>

      <TeamBar
        members={teamMembers}
        onRemove={remove}
        onOpenMember={(key) => setSelectedKey(key)}
        onAnalyze={() => setAnalysisOpen(true)}
        onClear={clear}
      />

      <AnimatePresence>
        {analysisOpen && teamMembers.length > 0 && (
          <TeamAnalysis members={teamMembers} onClose={() => setAnalysisOpen(false)} />
        )}
      </AnimatePresence>
    </div>
  );
}

export default App;
