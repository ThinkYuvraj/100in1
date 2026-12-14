import React, { useMemo, useRef, useState } from 'react';
import { Heart, Play, Search, Shuffle, Volume2, VolumeX } from 'lucide-react';
import { CATEGORIES, GameCategory, GameDef, GAMES_CATALOG } from './data/gamesCatalog';
import { GameRouter } from './games/GameRouter';
import { GameShell } from './games/GameShell';
import { isSoundMuted, playSound, setSoundMuted } from './utils/sound';
import {
  loadPlayerStats,
  PlayerStats,
  recordBestScore,
  recordGamePlay,
  toggleFavoriteGame,
} from './utils/storage';

type ViewMode = 'all' | 'featured' | 'favorites' | 'scores';

const HERO_IMG = '/src/assets/images/arcade_hero_tabletop_1797242091489.jpg';
const COLLECTION_CARDS: {
  title: string;
  subtitle: string;
  category: GameCategory;
  image: string;
  count: number;
}[] = [
  {
    title: 'Cards & Dice',
    subtitle: 'Blackjack, Klondike, FreeCell, Yahtzee, Farkle & Baccarat',
    category: 'Cards & Dice',
    image: '/src/assets/images/featured_card_felt_1797242101932.jpg',
    count: GAMES_CATALOG.filter((g) => g.category === 'Cards & Dice').length,
  },
  {
    title: 'Board & Strategy',
    subtitle: 'Chess, Checkers, Reversi, Mancala, Hex & Outpost Defense',
    category: 'Board',
    image: '/src/assets/images/featured_board_chess_1797242091926.jpg',
    count: GAMES_CATALOG.filter((g) => g.category === 'Board').length,
  },
  {
    title: 'Puzzle & Logic',
    subtitle: 'Sudoku, 2048, Minesweeper, Picross, Sokoban & Sliding Trays',
    category: 'Puzzle',
    image: '/src/assets/images/featured_puzzle_tiles_1797242093702.jpg',
    count: GAMES_CATALOG.filter((g) => g.category === 'Puzzle').length,
  },
];

export default function App() {
  const [stats, setStats] = useState<PlayerStats>(() => loadPlayerStats());
  const [muted, setMuted] = useState<boolean>(() => isSoundMuted());
  const [activeGameId, setActiveGameId] = useState<string | null>(null);
  const [restartKey, setRestartKey] = useState(0);
  const [liveScore, setLiveScore] = useState<number | undefined>(undefined);

  const [view, setView] = useState<ViewMode>('all');
  const [selectedCategory, setSelectedCategory] = useState<'All' | GameCategory>('All');
  const [query, setQuery] = useState('');
  const [imgErrors, setImgErrors] = useState<Record<string, boolean>>({});
  const catalogRef = useRef<HTMLElement | null>(null);

  const activeGame = useMemo(
    () => GAMES_CATALOG.find((g) => g.id === activeGameId) ?? null,
    [activeGameId]
  );

  const launchGame = (game: GameDef) => {
    setStats((prev) => recordGamePlay(prev, game.id));
    setActiveGameId(game.id);
    setLiveScore(undefined);
    setRestartKey((k) => k + 1);
    playSound('click');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const launchRandom = () => {
    const pick = GAMES_CATALOG[Math.floor(Math.random() * GAMES_CATALOG.length)];
    launchGame(pick);
  };

  const handleToggleFavorite = (gameId: string) => {
    setStats((prev) => toggleFavoriteGame(prev, gameId));
    playSound('click');
  };

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    setSoundMuted(next);
  };

  const handleScore = (score: number, lowerIsBetter?: boolean) => {
    setLiveScore(score);
    if (!activeGame) return;
    setStats((prev) => {
      const { stats: updated } = recordBestScore(
        prev,
        activeGame.id,
        score,
        lowerIsBetter ?? activeGame.lowerIsBetter
      );
      return updated;
    });
  };

  const filteredGames = useMemo(() => {
    const q = query.trim().toLowerCase();
    return GAMES_CATALOG.filter((g) => {
      if (view === 'featured' && !g.featured) return false;
      if (view === 'favorites' && !stats.favorites.includes(g.id)) return false;
      if (selectedCategory !== 'All' && g.category !== selectedCategory) return false;
      if (
        q &&
        !g.title.toLowerCase().includes(q) &&
        !g.summary.toLowerCase().includes(q) &&
        !g.category.toLowerCase().includes(q) &&
        !String(g.number).padStart(3, '0').includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [query, selectedCategory, stats.favorites, view]);

  const playedGames = useMemo(
    () =>
      GAMES_CATALOG.filter(
        (g) => (stats.playCounts[g.id] ?? 0) > 0 || stats.bestScores[g.id] !== undefined
      ).sort((a, b) => (stats.playCounts[b.id] ?? 0) - (stats.playCounts[a.id] ?? 0)),
    [stats]
  );

  const jumpToCategory = (cat: GameCategory) => {
    setView('all');
    setSelectedCategory(cat);
    catalogRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  if (activeGame) {
    return (
      <GameShell
        game={activeGame}
        bestScore={stats.bestScores[activeGame.id]}
        currentScore={liveScore}
        isFavorite={stats.favorites.includes(activeGame.id)}
        isMuted={muted}
        onToggleFavorite={() => handleToggleFavorite(activeGame.id)}
        onToggleMute={handleToggleMute}
        onRestart={() => {
          setLiveScore(undefined);
          setRestartKey((k) => k + 1);
          playSound('click');
        }}
        onBack={() => setActiveGameId(null)}
      >
        <GameRouter
          key={`${activeGame.id}-${restartKey}`}
          game={activeGame}
          bestScore={stats.bestScores[activeGame.id]}
          onScore={handleScore}
        />
      </GameShell>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-20 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setView('all');
              setSelectedCategory('All');
              setQuery('');
            }}
            className="text-xl font-bold tracking-tight text-slate-900 font-display whitespace-nowrap shrink-0"
          >
            Centurion 100
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <button
              type="button"
              onClick={() => setView('all')}
              className={`whitespace-nowrap shrink-0 cursor-pointer pb-0.5 transition-colors ${
                view === 'all' ? 'text-slate-950 border-b-2 border-slate-900' : 'hover:text-slate-900'
              }`}
            >
              All 100 Games
            </button>
            <button
              type="button"
              onClick={() => setView('featured')}
              className={`whitespace-nowrap shrink-0 cursor-pointer pb-0.5 transition-colors ${
                view === 'featured' ? 'text-slate-950 border-b-2 border-slate-900' : 'hover:text-slate-900'
              }`}
            >
              Featured
            </button>
            <button
              type="button"
              onClick={() => setView('favorites')}
              className={`whitespace-nowrap shrink-0 cursor-pointer pb-0.5 transition-colors ${
                view === 'favorites' ? 'text-slate-950 border-b-2 border-slate-900' : 'hover:text-slate-900'
              }`}
            >
              Favorites ({stats.favorites.length})
            </button>
            <button
              type="button"
              onClick={() => setView('scores')}
              className={`whitespace-nowrap shrink-0 cursor-pointer pb-0.5 transition-colors ${
                view === 'scores' ? 'text-slate-950 border-b-2 border-slate-900' : 'hover:text-slate-900'
              }`}
            >
              High Scores
            </button>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={launchRandom}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Shuffle className="w-4 h-4" />
              <span>Random Game</span>
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-8 flex flex-col gap-10">
        {view === 'scores' ? (
          <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 flex flex-col gap-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl sm:text-3xl font-bold font-display text-slate-900">
                  Personal Score Ledger
                </h1>
                <p className="text-sm text-slate-600 mt-1">
                  Best records and session counts saved locally across all 100 games.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setView('all')}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg text-sm font-medium cursor-pointer"
              >
                Back to Library
              </button>
            </div>

            {playedGames.length === 0 ? (
              <div className="py-12 text-center text-slate-500 text-sm">
                No games completed yet. Launch any title from the 100-game library to record your first score.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs text-slate-500">
                      <th className="py-3 pr-4 font-medium">No.</th>
                      <th className="py-3 pr-4 font-medium">Title</th>
                      <th className="py-3 pr-4 font-medium">Category</th>
                      <th className="py-3 pr-4 font-medium text-right">Plays</th>
                      <th className="py-3 pr-4 font-medium text-right">Best Record</th>
                      <th className="py-3 font-medium text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {playedGames.map((g) => (
                      <tr key={g.id} className="border-b border-slate-100 hover:bg-slate-50">
                        <td className="py-3 pr-4 font-mono tabular-nums text-slate-500">
                          {String(g.number).padStart(3, '0')}
                        </td>
                        <td className="py-3 pr-4 font-semibold text-slate-900">{g.title}</td>
                        <td className="py-3 pr-4 text-slate-600">{g.category}</td>
                        <td className="py-3 pr-4 font-mono tabular-nums text-right text-slate-700">
                          {stats.playCounts[g.id] ?? 0}
                        </td>
                        <td className="py-3 pr-4 font-mono tabular-nums text-right font-semibold text-emerald-700">
                          {stats.bestScores[g.id] !== undefined
                            ? `${stats.bestScores[g.id]} (${g.scoreLabel})`
                            : '—'}
                        </td>
                        <td className="py-3 text-right">
                          <button
                            type="button"
                            onClick={() => launchGame(g)}
                            className="px-3 py-1.5 bg-slate-900 text-white text-xs font-medium rounded-lg hover:bg-slate-800 cursor-pointer"
                          >
                            Play
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        ) : (
          <>
            {/* Hero Section (Shown on default All / Featured views when no search filter is active) */}
            {(view === 'all' || view === 'featured') && !query && selectedCategory === 'All' && (
              <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 flex flex-col justify-between gap-6">
                  <div>
                    <p className="text-xs font-medium text-slate-500 mb-3">
                      100 Complete Games · Instant Browser Play · Zero Downloads
                    </p>
                    <h1
                      className="text-3xl sm:text-4xl font-bold text-slate-900 font-display tracking-tight leading-[1.12]"
                      style={{ textWrap: 'balance' }}
                    >
                      One hundred classic games, ready to play instantly.
                    </h1>
                    <p className="text-slate-600 text-base leading-relaxed mt-4 max-w-md">
                      From fast arcade cabinets and tactical chess boards to green-felt card tables,
                      large-print word searches, and timed reflex drills.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => launchGame(GAMES_CATALOG[0])}
                      className="inline-flex items-center gap-2 px-5 py-3 bg-slate-900 hover:bg-slate-800 text-white font-semibold text-sm rounded-xl transition-colors cursor-pointer"
                    >
                      <Play className="w-4 h-4 fill-current" />
                      <span>Play #001 Classic Snake</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => catalogRef.current?.scrollIntoView({ behavior: 'smooth' })}
                      className="px-4 py-3 text-sm font-medium text-slate-700 hover:text-slate-950 underline underline-offset-4 cursor-pointer"
                    >
                      Browse All 100
                    </button>
                  </div>
                </div>

                <div className="lg:col-span-7 rounded-2xl overflow-hidden border border-slate-200 bg-slate-900 min-h-[260px]">
                  {!imgErrors.hero ? (
                    <img
                      src={HERO_IMG}
                      alt="Classic chess knight, playing cards, ivory dice, brass puzzle cube, and handheld console"
                      referrerPolicy="no-referrer"
                      onError={() => setImgErrors((e) => ({ ...e, hero: true }))}
                      className="w-full h-full object-cover block"
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-slate-800 to-slate-950 flex items-center justify-center p-8 text-white font-display text-2xl font-bold">
                      Centurion 100 Tabletop &amp; Arcade
                    </div>
                  )}
                </div>
              </section>
            )}

            {/* 3-Card Curated Collection Strip */}
            {view === 'all' && !query && selectedCategory === 'All' && (
              <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {COLLECTION_CARDS.map((col) => (
                  <button
                    key={col.title}
                    type="button"
                    onClick={() => jumpToCategory(col.category)}
                    className="group relative h-52 rounded-2xl overflow-hidden border border-slate-200 text-left cursor-pointer bg-slate-900"
                  >
                    {!imgErrors[col.title] ? (
                      <img
                        src={col.image}
                        alt={col.title}
                        referrerPolicy="no-referrer"
                        onError={() => setImgErrors((e) => ({ ...e, [col.title]: true }))}
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-slate-800 to-slate-950" />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent p-5 flex flex-col justify-end text-white">
                      <div className="text-xs text-amber-300 font-mono tabular-nums mb-1">
                        {col.count} Games
                      </div>
                      <h2 className="text-lg font-bold font-display">{col.title}</h2>
                      <p className="text-xs text-slate-200 line-clamp-1 mt-0.5">{col.subtitle}</p>
                    </div>
                  </button>
                ))}
              </section>
            )}

            {/* Mobile Nav Tabs */}
            <div className="flex md:hidden items-center gap-1 p-1 bg-slate-200/70 rounded-xl overflow-x-auto">
              {([
                ['all', 'All 100'],
                ['featured', 'Featured'],
                ['favorites', `Favorites (${stats.favorites.length})`],
                ['scores', 'Scores'],
              ] as const).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setView(id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 cursor-pointer ${
                    view === id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* Catalog Filter Toolbar */}
            <section ref={catalogRef} className="flex flex-col gap-5">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white border border-slate-200 rounded-2xl p-4">
                <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl overflow-x-auto">
                  {(['All', ...CATEGORIES] as const).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setSelectedCategory(cat)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                        selectedCategory === cat
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <div className="relative flex-1 sm:w-64">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="search"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="Search 100 games..."
                      aria-label="Search games"
                      className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleToggleMute}
                    aria-label={muted ? 'Unmute audio' : 'Mute audio'}
                    className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-600 hover:text-slate-900 cursor-pointer"
                  >
                    {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs text-slate-500 px-1">
                <span>
                  Showing <strong className="font-mono tabular-nums text-slate-900">{filteredGames.length}</strong> of 100 games
                </span>
                <span>
                  Total Plays: <strong className="font-mono tabular-nums text-slate-900">
                    {Object.values(stats.playCounts).reduce((a, b) => a + b, 0)}
                  </strong>
                </span>
              </div>

              {/* 100-Game Grid (Zero-Pill Metadata) */}
              {filteredGames.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center text-slate-500 text-sm">
                  {view === 'favorites'
                    ? 'No favorite games saved yet. Click the heart icon on any game card to pin it here.'
                    : 'No games match that search filter.'}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                  {filteredGames.map((g) => {
                    const best = stats.bestScores[g.id];
                    const fav = stats.favorites.includes(g.id);
                    return (
                      <article
                        key={g.id}
                        className="bg-white border border-slate-200 hover:border-slate-400 rounded-2xl p-5 flex flex-col justify-between gap-4 transition-colors"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2 text-xs text-slate-500 mb-2">
                            <div className="flex items-center gap-1.5 truncate">
                              <span className="font-mono tabular-nums font-medium text-slate-700">
                                #{String(g.number).padStart(3, '0')}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span>{g.category}</span>
                              {best !== undefined && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="font-mono tabular-nums text-emerald-700 font-medium">
                                    Best {best}
                                  </span>
                                </>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() => handleToggleFavorite(g.id)}
                              aria-label={fav ? `Remove ${g.title} from favorites` : `Favorite ${g.title}`}
                              className={`p-1 rounded-md cursor-pointer transition-colors ${
                                fav ? 'text-rose-600' : 'text-slate-300 hover:text-slate-600'
                              }`}
                            >
                              <Heart className={`w-4 h-4 ${fav ? 'fill-current' : ''}`} />
                            </button>
                          </div>

                          <h3 className="text-base font-bold text-slate-900 font-display leading-snug">
                            {g.title}
                          </h3>
                          <p className="text-xs text-slate-600 leading-relaxed mt-1.5 line-clamp-2">
                            {g.summary}
                          </p>
                        </div>

                        <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                          <span className="text-[11px] text-slate-500 truncate pr-2">
                            {g.controls}
                          </span>
                          <button
                            type="button"
                            onClick={() => launchGame(g)}
                            className="px-3.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            Play
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          </>
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
          <span>Centurion 100 — 100-in-1 Browser Game Collection</span>
          <span>Progress &amp; high scores stored locally in your browser.</span>
        </div>
      </footer>
    </div>
  );
}
