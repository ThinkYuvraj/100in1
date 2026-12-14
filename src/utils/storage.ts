export interface PlayerStats {
  bestScores: Record<string, number>;
  playCounts: Record<string, number>;
  favorites: string[];
  recentIds: string[];
}

const STORAGE_KEY = 'centurion100_stats_v1';

const DEFAULT_STATS: PlayerStats = {
  bestScores: {},
  playCounts: {},
  favorites: [],
  recentIds: [],
};

export function loadPlayerStats(): PlayerStats {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_STATS };
    const parsed = JSON.parse(raw) as Partial<PlayerStats>;
    return {
      bestScores: parsed.bestScores ?? {},
      playCounts: parsed.playCounts ?? {},
      favorites: Array.isArray(parsed.favorites) ? parsed.favorites : [],
      recentIds: Array.isArray(parsed.recentIds) ? parsed.recentIds : [],
    };
  } catch {
    return { ...DEFAULT_STATS };
  }
}

export function savePlayerStats(stats: PlayerStats): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(stats));
  } catch {
    // ignore storage quota errors
  }
}

export function recordGamePlay(stats: PlayerStats, gameId: string): PlayerStats {
  const nextCounts = {
    ...stats.playCounts,
    [gameId]: (stats.playCounts[gameId] ?? 0) + 1,
  };
  const nextRecent = [gameId, ...stats.recentIds.filter((id) => id !== gameId)].slice(0, 12);
  const next: PlayerStats = {
    ...stats,
    playCounts: nextCounts,
    recentIds: nextRecent,
  };
  savePlayerStats(next);
  return next;
}

export function recordBestScore(
  stats: PlayerStats,
  gameId: string,
  score: number,
  lowerIsBetter = false
): { stats: PlayerStats; isNewBest: boolean } {
  const prev = stats.bestScores[gameId];
  const isNewBest =
    prev === undefined
      ? true
      : lowerIsBetter
      ? score < prev && score > 0
      : score > prev;

  if (!isNewBest) {
    return { stats, isNewBest: false };
  }

  const next: PlayerStats = {
    ...stats,
    bestScores: {
      ...stats.bestScores,
      [gameId]: score,
    },
  };
  savePlayerStats(next);
  return { stats: next, isNewBest: true };
}

export function toggleFavoriteGame(stats: PlayerStats, gameId: string): PlayerStats {
  const exists = stats.favorites.includes(gameId);
  const next: PlayerStats = {
    ...stats,
    favorites: exists
      ? stats.favorites.filter((id) => id !== gameId)
      : [...stats.favorites, gameId],
  };
  savePlayerStats(next);
  return next;
}
