/* ============================================================================
 * 5D Chess — Elo Rating Math, 8-Tier Multiverse Rank Ladder & Benchmarks
 * ============================================================================ */

export const STARTING_RATING = 1200;
export const MIN_RATING = 400;

export const RANK_TIERS = [
  { id: 'novice-pawn', name: 'Novice Pawn', short: 'PAWN', icon: '♟', min: 0, max: 999, color: '#cd7f32', badgeClass: 'bg-amber-950 text-amber-300 border-amber-600' },
  { id: 'time-apprentice', name: 'Time Apprentice', short: 'APPRENTICE', icon: '⌛', min: 1000, max: 1149, color: '#94a3b8', badgeClass: 'bg-slate-800 text-slate-200 border-slate-400' },
  { id: 'chrono-knight', name: 'Chrono Knight', short: 'KNIGHT', icon: '♞', min: 1150, max: 1299, color: '#4ade80', badgeClass: 'bg-emerald-950 text-emerald-300 border-emerald-400' },
  { id: 'paradox-bishop', name: 'Paradox Bishop', short: 'BISHOP', icon: '♝', min: 1300, max: 1449, color: '#22d3ee', badgeClass: 'bg-cyan-950 text-cyan-200 border-cyan-400' },
  { id: 'timeline-rook', name: 'Timeline Rook', short: 'ROOK', icon: '♜', min: 1450, max: 1599, color: '#38bdf8', badgeClass: 'bg-sky-950 text-sky-200 border-sky-400' },
  { id: 'multiverse-unicorn', name: 'Multiverse Unicorn', short: 'UNICORN', icon: '🦄', min: 1600, max: 1799, color: '#e879f9', badgeClass: 'bg-fuchsia-950 text-fuchsia-200 border-fuchsia-400' },
  { id: 'quantum-dragon', name: 'Quantum Dragon', short: 'DRAGON', icon: '♛', min: 1800, max: 1999, color: '#facc15', badgeClass: 'bg-amber-900 text-amber-200 border-amber-300' },
  { id: '5d-grandmaster', name: '5D Grandmaster', short: 'GM 5D', icon: '♚', min: 2000, max: Infinity, color: '#fb7185', badgeClass: 'bg-rose-950 text-rose-200 border-rose-400' }
];

export const AI_RATINGS = {
  1: 850,
  2: 1150,
  3: 1400,
  4: 1680,
  5: 1980
};

export const AI_BENCHMARK_ENTRIES = [
  { username: 'ai-lv5', displayName: 'Chrono-AI Lv.5 Overlord', rating: AI_RATINGS[5], wins: 48, losses: 4, draws: 3, isAI: true },
  { username: 'ai-lv4', displayName: 'Chrono-AI Lv.4 Chronomancer', rating: AI_RATINGS[4], wins: 36, losses: 9, draws: 4, isAI: true },
  { username: 'ai-lv3', displayName: 'Chrono-AI Lv.3 Tactician', rating: AI_RATINGS[3], wins: 28, losses: 14, draws: 5, isAI: true },
  { username: 'ai-lv2', displayName: 'Chrono-AI Lv.2 Apprentice', rating: AI_RATINGS[2], wins: 19, losses: 19, draws: 4, isAI: true },
  { username: 'ai-lv1', displayName: 'Chrono-AI Lv.1 Novice', rating: AI_RATINGS[1], wins: 8, losses: 24, draws: 3, isAI: true }
];

export function getRankTier(rating) {
  const r = Math.max(0, Math.round(Number(rating) || STARTING_RATING));
  for (let i = RANK_TIERS.length - 1; i >= 0; i--) {
    if (r >= RANK_TIERS[i].min) return RANK_TIERS[i];
  }
  return RANK_TIERS[0];
}

export function getRankProgress(rating) {
  const r = Math.max(0, Math.round(Number(rating) || STARTING_RATING));
  const tierIdx = RANK_TIERS.findIndex((t) => r >= t.min && r <= t.max);
  const idx = tierIdx === -1 ? RANK_TIERS.length - 1 : tierIdx;
  const current = RANK_TIERS[idx];
  const next = idx < RANK_TIERS.length - 1 ? RANK_TIERS[idx + 1] : null;

  if (!next) {
    return {
      current,
      next: null,
      percent: 100,
      pointsToNext: 0
    };
  }

  const span = Math.max(1, next.min - current.min);
  const progress = Math.max(0, Math.min(100, Math.round(((r - current.min) / span) * 100)));
  return {
    current,
    next,
    percent: progress,
    pointsToNext: Math.max(0, next.min - r)
  };
}

export function getKFactor(gamesPlayed = 0) {
  if (gamesPlayed < 10) return 40;
  if (gamesPlayed < 30) return 24;
  return 16;
}

export function calculateEloDelta(playerRating, opponentRating, outcome, gamesPlayed = 0) {
  const rA = Number(playerRating) || STARTING_RATING;
  const rB = Number(opponentRating) || STARTING_RATING;
  const score = outcome === 'win' ? 1 : outcome === 'draw' ? 0.5 : 0;
  const expected = 1 / (1 + Math.pow(10, (rB - rA) / 400));
  const k = getKFactor(gamesPlayed);
  const rawDelta = Math.round(k * (score - expected));
  const newRating = Math.max(MIN_RATING, rA + rawDelta);
  const delta = newRating - rA;

  const oldTier = getRankTier(rA);
  const newTier = getRankTier(newRating);
  const tierChange =
    newTier.min > oldTier.min ? 'promoted' : newTier.min < oldTier.min ? 'demoted' : 'same';

  return {
    oldRating: rA,
    newRating,
    delta,
    expected: Number(expected.toFixed(3)),
    oldTier,
    newTier,
    tierChange
  };
}

export function buildRankedLeaderboard(accounts = [], includeAI = true) {
  const rows = [];
  for (const acc of accounts) {
    const rating = Math.round(Number(acc.rating) || STARTING_RATING);
    const wins = Number(acc.wins || 0);
    const losses = Number(acc.losses || 0);
    const draws = Number(acc.draws || 0);
    const total = wins + losses + draws;
    rows.push({
      username: acc.username,
      displayName: acc.displayName || acc.username,
      friendCode: acc.friendCode || '',
      avatarPiece: acc.avatarPiece || 'N',
      rating,
      peakRating: Math.round(Number(acc.peakRating || rating)),
      wins,
      losses,
      draws,
      winRate: total > 0 ? Math.round((wins / total) * 100) : 0,
      tier: getRankTier(rating),
      isAI: Boolean(acc.isAI)
    });
  }

  if (includeAI) {
    for (const bot of AI_BENCHMARK_ENTRIES) {
      const total = bot.wins + bot.losses + bot.draws;
      rows.push({
        ...bot,
        friendCode: 'CHRONO-AI',
        avatarPiece: 'Q',
        peakRating: bot.rating,
        winRate: total > 0 ? Math.round((bot.wins / total) * 100) : 0,
        tier: getRankTier(bot.rating)
      });
    }
  }

  rows.sort((a, b) => b.rating - a.rating || b.wins - a.wins || a.displayName.localeCompare(b.displayName));
  return rows.map((row, idx) => ({ ...row, rank: idx + 1 }));
}
