/* ============================================================================
 * 5D Chess — Multiverse 2D Grid, History View & Parallel View Layout Engine
 * Pure geometry & exact square hit-testing for Grid, History, and Parallel views
 * ============================================================================ */

import { BOARD_PX, COL_STRIDE, ROW_STRIDE, SQ_PX } from './constants.js';

export const HISTORY_COL_STRIDE = BOARD_PX + 36;
export const PARALLEL_COL_STRIDE = BOARD_PX + 40;
export const PARALLEL_ROW_STRIDE = BOARD_PX + 46;

export function boardOriginGrid2D(l, col) {
  return {
    wx: col * COL_STRIDE,
    wy: -l * ROW_STRIDE - BOARD_PX / 2
  };
}

function visualToLogicalSquare(vx, vy, flipped) {
  return flipped ? { x: 7 - vx, y: 7 - vy } : { x: vx, y: vy };
}

function collectAvailableTimelines(mv) {
  return Array.from(mv.timelines.keys()).sort((a, b) => b - a);
}

function collectAvailableTurns(mv) {
  const turnSet = new Set();
  for (const b of mv.boards.values()) {
    turnSet.add(b.t);
  }
  return Array.from(turnSet).sort((a, b) => a - b);
}

function computeHiddenMoveCounts(selected, posByKey) {
  const counts = {
    total: 0,
    visible: 0,
    offSlice: 0,
    inHistory: 0,
    inParallel: 0,
    inMultiverse: 0
  };
  if (!selected || !Array.isArray(selected.moves)) return counts;

  counts.total = selected.moves.length;
  for (const m of selected.moves) {
    if (posByKey.has(m.to.key)) {
      counts.visible += 1;
    } else {
      counts.offSlice += 1;
      if (m.plane === 'history') counts.inHistory += 1;
      else if (m.plane === 'parallel') counts.inParallel += 1;
      else if (m.plane === 'multiverse') counts.inMultiverse += 1;
    }
  }
  return counts;
}

function computeBounds(entries) {
  if (entries.length === 0) {
    return { minX: -120, maxX: 280, minY: -140, maxY: 140 };
  }
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const e of entries) {
    minX = Math.min(minX, e.wx - 90);
    maxX = Math.max(maxX, e.wx + BOARD_PX + 55);
    minY = Math.min(minY, e.wy - 58);
    maxY = Math.max(maxY, e.wy + BOARD_PX + 55);
  }
  return { minX, maxX, minY, maxY };
}

export function computeViewLayout(mv, viewMode = 'grid2d', opts = {}) {
  const timelines = collectAvailableTimelines(mv);
  const turns = collectAvailableTurns(mv);
  const present = mv.getPresentInfo();
  const selected = opts.selected || null;
  const sliceColor = opts.sliceColor || (selected ? selected.color : mv.activePlayer) || 'w';

  // Pick sensible default focused timeline & turn
  let activeTimeline = opts.historyTimeline;
  if (activeTimeline === null || activeTimeline === undefined || !mv.timelines.has(activeTimeline)) {
    if (selected && mv.timelines.has(selected.l)) {
      activeTimeline = selected.l;
    } else {
      const movable = mv.getMovableBoards(mv.activePlayer);
      activeTimeline = movable.length > 0 ? movable[0].l : (timelines.includes(0) ? 0 : timelines[0] ?? 0);
    }
  }

  let activeTurn = opts.parallelTurn;
  if (activeTurn === null || activeTurn === undefined || !turns.includes(activeTurn)) {
    if (selected && turns.includes(selected.t)) {
      activeTurn = selected.t;
    } else {
      activeTurn = turns.includes(present.t) ? present.t : (turns[turns.length - 1] ?? 1);
    }
  }

  const entries = [];
  const posByKey = new Map();
  let presentBeam = null;

  // Classic Normal Chess: keep the single 8x8 board anchored dead-center at world (0, 0)
  if (mv.variant === 'classic') {
    for (const board of mv.boards.values()) {
      const wx = -BOARD_PX / 2;
      const wy = -BOARD_PX / 2;
      const entry = { board, wx, wy, rowIndex: 0, colIndex: 0 };
      entries.push(entry);
      posByKey.set(board.key, entry);
    }
    return {
      mode: 'grid2d',
      isClassic: true,
      entries,
      posByKey,
      timelines,
      turns,
      activeTimeline: 0,
      activeTurn: present.t,
      sliceColor,
      presentBeam: null,
      hiddenMoveCounts: computeHiddenMoveCounts(selected, posByKey),
      bounds: {
        minX: -BOARD_PX / 2 - 24,
        maxX: BOARD_PX / 2 + 24,
        minY: -BOARD_PX / 2 - 34,
        maxY: BOARD_PX / 2 + 24
      }
    };
  }

  if (viewMode === 'history') {
    const chain = mv.timelines.get(activeTimeline) || [];
    const showOpp = Boolean(opts.historyShowOpponent);
    let visibleBoards = showOpp ? [...chain] : chain.filter((b) => b.color === sliceColor);
    if (visibleBoards.length === 0) visibleBoards = [...chain];
    visibleBoards.sort((a, b) => a.col - b.col);

    visibleBoards.forEach((board, idx) => {
      const wx = idx * HISTORY_COL_STRIDE;
      const wy = -BOARD_PX / 2;
      const entry = { board, wx, wy, rowIndex: 0, colIndex: idx };
      entries.push(entry);
      posByKey.set(board.key, entry);
    });

    const presentEntry = entries.find((e) => e.board.col === present.col);
    if (presentEntry) {
      presentBeam = {
        visible: true,
        x: presentEntry.wx - 12,
        top: presentEntry.wy - 56,
        width: BOARD_PX + 24,
        height: BOARD_PX + 102
      };
    }
  } else if (viewMode === 'parallel') {
    const showAdj = Boolean(opts.parallelShowAdjacent);
    const showOpp = Boolean(opts.parallelShowOpponent);
    const allowedTurns = showAdj
      ? turns.filter((t) => Math.abs(t - activeTurn) <= 1)
      : [activeTurn];

    // Collect distinct columns in chronological order
    const colKeys = [];
    const colKeySet = new Set();
    const matchingBoards = [];

    for (const l of timelines) {
      const chain = mv.timelines.get(l) || [];
      for (const b of chain) {
        if (!allowedTurns.includes(b.t)) continue;
        if (!showOpp && b.color !== sliceColor) continue;
        matchingBoards.push(b);
        const ck = `${b.t},${b.color}`;
        if (!colKeySet.has(ck)) {
          colKeySet.add(ck);
          colKeys.push({ t: b.t, color: b.color, col: b.col, key: ck });
        }
      }
    }

    // Fallback if selected sliceColor has zero boards at activeTurn
    if (matchingBoards.length === 0) {
      for (const l of timelines) {
        const chain = mv.timelines.get(l) || [];
        for (const b of chain) {
          if (!allowedTurns.includes(b.t)) continue;
          matchingBoards.push(b);
          const ck = `${b.t},${b.color}`;
          if (!colKeySet.has(ck)) {
            colKeySet.add(ck);
            colKeys.push({ t: b.t, color: b.color, col: b.col, key: ck });
          }
        }
      }
    }

    colKeys.sort((a, b) => a.col - b.col);
    const colIndexByKey = new Map(colKeys.map((c, idx) => [c.key, idx]));
    const presentTimelines = Array.from(new Set(matchingBoards.map((b) => b.l))).sort((a, b) => b - a);
    const rowIndexByL = new Map(presentTimelines.map((l, idx) => [l, idx]));
    const midRow = (presentTimelines.length - 1) / 2;
    const midCol = (colKeys.length - 1) / 2;

    for (const board of matchingBoards) {
      const ci = colIndexByKey.get(`${board.t},${board.color}`) ?? 0;
      const ri = rowIndexByL.get(board.l) ?? 0;
      const wx = (ci - midCol) * PARALLEL_COL_STRIDE - BOARD_PX / 2;
      const wy = (ri - midRow) * PARALLEL_ROW_STRIDE - BOARD_PX / 2;
      const entry = { board, wx, wy, rowIndex: ri, colIndex: ci };
      entries.push(entry);
      posByKey.set(board.key, entry);
    }

    const presentColObj = colKeys.find((c) => c.col === present.col);
    if (presentColObj && entries.length > 0) {
      const ci = colIndexByKey.get(presentColObj.key);
      const minWy = Math.min(...entries.map((e) => e.wy));
      const maxWy = Math.max(...entries.map((e) => e.wy));
      presentBeam = {
        visible: true,
        x: (ci - midCol) * PARALLEL_COL_STRIDE - BOARD_PX / 2 - 12,
        top: minWy - 56,
        width: BOARD_PX + 24,
        height: maxWy - minWy + BOARD_PX + 102
      };
    }
  } else {
    // Default: Full 2D Multiverse Grid
    for (const board of mv.boards.values()) {
      const { wx, wy } = boardOriginGrid2D(board.l, board.col);
      const entry = { board, wx, wy, rowIndex: -board.l, colIndex: board.col };
      entries.push(entry);
      posByKey.set(board.key, entry);
    }

    const maxL = Math.max(...timelines, 0);
    const minL = Math.min(...timelines, 0);
    presentBeam = {
      visible: true,
      x: present.col * COL_STRIDE - 12,
      top: -maxL * ROW_STRIDE - BOARD_PX / 2 - 58,
      width: BOARD_PX + 24,
      height: (maxL - minL) * ROW_STRIDE + BOARD_PX + 104
    };
  }

  return {
    mode: viewMode === 'history' || viewMode === 'parallel' ? viewMode : 'grid2d',
    entries,
    posByKey,
    timelines,
    turns,
    activeTimeline,
    activeTurn,
    sliceColor,
    presentBeam,
    hiddenMoveCounts: computeHiddenMoveCounts(selected, posByKey),
    bounds: computeBounds(entries)
  };
}

export function findSquareInViewLayout(worldX, worldY, layout, flipped = false) {
  if (!layout || !Array.isArray(layout.entries)) return null;
  for (const entry of layout.entries) {
    if (
      worldX >= entry.wx &&
      worldX < entry.wx + BOARD_PX &&
      worldY >= entry.wy &&
      worldY < entry.wy + BOARD_PX
    ) {
      const vx = Math.floor((worldX - entry.wx) / SQ_PX);
      const vy = Math.floor((worldY - entry.wy) / SQ_PX);
      if (vx >= 0 && vx < 8 && vy >= 0 && vy < 8) {
        const { x, y } = visualToLogicalSquare(vx, vy, flipped);
        return { board: entry.board, x, y };
      }
    }
  }
  return null;
}
