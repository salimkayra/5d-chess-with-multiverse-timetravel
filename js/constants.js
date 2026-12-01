/* ============================================================================
 * 8-Bit 5D Chess — Core Constants, Variants & Precomputed 4D Movement Vectors
 * ============================================================================ */

export const PIECE_NAMES = {
  K: 'KING',
  Q: 'QUEEN',
  R: 'ROOK',
  B: 'BISHOP',
  N: 'KNIGHT',
  P: 'PAWN',
  U: 'UNICORN',
  D: 'DRAGON'
};

export const PIECE_MOVEMENT_HINTS = {
  R: '1 axis: straight along File, Rank, Time (History), or Timelines (Parallel).',
  B: '2 equal axes: diagonal in Space (X,Y), History (X/Y,T), Parallel (X/Y,L), or Time+Timeline (T,L).',
  N: 'L-leap (2+1) across any 2 axes (Space, Time, or Timelines). Jumps pieces & void.',
  Q: '1, 2, 3, or 4 equal axes across Space, Time (History), and Parallel Timelines.',
  K: '1 step in any 1–4 axes (Space, History, or Parallel) + spatial castling.',
  P: '1 forward in Rank or Timeline (2 on first move). Captures diagonally in (X,Y) or (T,L).',
  U: '3 equal axes (triagonal): e.g., File + Rank + Time, or File + Time + Timeline.',
  D: 'All 4 axes equally (quadragonal): File + Rank + Time + Timeline at once.'
};

export const PIECE_VALUES = {
  P: 100,
  N: 320,
  B: 340,
  U: 410,
  D: 460,
  R: 520,
  Q: 980,
  K: 20000
};

export const GAME_VARIANTS = {
  standard: {
    id: 'standard',
    name: 'Standard 5D (8x8)',
    shortLabel: 'STANDARD',
    description: 'Classic 8x8 chess pieces across 4D space, turns, and branching timelines.'
  },
  fairy: {
    id: 'fairy',
    name: '5D Fairy (Unicorns & Dragons)',
    shortLabel: '5D FAIRY',
    description: 'Adds authentic 5D Unicorns (3-axis triagonal sliders) and Dragons (4-axis quadragonal sliders).'
  },
  branched: {
    id: 'branched',
    name: 'Timeline Duel (Pre-Branched)',
    shortLabel: 'PRE-BRANCHED',
    description: 'Starts immediately across two active parallel timelines (L0 & L-1) for instant multiverse tactics.'
  }
};

export const AI_TIER_NAMES = [
  'NOVICE',
  'APPRENTICE',
  'TACTICIAN',
  'CHRONOMANCER',
  'OVERLORD'
];

// World-space board & multiverse layout metrics (before zoom)
export const BOARD_PX = 160;   // 8 squares * 20px base world size
export const SQ_PX = 20;       // 20px per square before zoom
export const COL_STRIDE = 210; // Horizontal spacing per half-turn
export const ROW_STRIDE = 218; // Vertical spacing per timeline

// All 80 non-zero unit directions in 4D (dx, dy, dt, dl)
export const DIRS_4D = [];
for (const dx of [-1, 0, 1]) {
  for (const dy of [-1, 0, 1]) {
    for (const dt of [-1, 0, 1]) {
      for (const dl of [-1, 0, 1]) {
        const axes =
          (dx !== 0 ? 1 : 0) +
          (dy !== 0 ? 1 : 0) +
          (dt !== 0 ? 1 : 0) +
          (dl !== 0 ? 1 : 0);
        if (axes > 0) {
          DIRS_4D.push({ dx, dy, dt, dl, axes });
        }
      }
    }
  }
}

// All 48 4D Knight (2, 1) leaps across any pair of axes
export const KNIGHT_JUMPS_4D = [];
for (let a1 = 0; a1 < 4; a1++) {
  for (let a2 = 0; a2 < 4; a2++) {
    if (a1 === a2) continue;
    for (const s1 of [-2, 2]) {
      for (const s2 of [-1, 1]) {
        const v = [0, 0, 0, 0];
        v[a1] = s1;
        v[a2] = s2;
        KNIGHT_JUMPS_4D.push({ dx: v[0], dy: v[1], dt: v[2], dl: v[3] });
      }
    }
  }
}
