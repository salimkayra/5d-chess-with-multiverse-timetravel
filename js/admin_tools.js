/* ============================================================================
 * 5D Chess — Admin Game Sandbox & Multiverse Chaos Powers
 * Pure multiverse transformations (undo-safe when caller snapshots before call)
 * ============================================================================ */

import { Board, cloneGrid, nextSlot } from './engine.js';

const VALID_PIECE_TYPES = new Set(['P', 'R', 'N', 'B', 'Q', 'K', 'U', 'D']);

// Place or erase a piece directly on any board square
export function paintSquareOnBoard(mv, boardKey, x, y, brush) {
  if (!mv || !mv.boards.has(boardKey)) return false;
  if (x < 0 || x > 7 || y < 0 || y > 7) return false;
  const board = mv.boards.get(boardKey);
  const existing = board.grid[y][x];

  if (!brush || brush.type === 'ERASE') {
    // Protect Kings from accidental erasure unless explicitly allowed
    if (existing && existing.type === 'K' && !brush?.allowEraseKing) return false;
    board.grid[y][x] = null;
    return true;
  }

  if (!VALID_PIECE_TYPES.has(brush.type)) return false;
  if (existing && existing.type === 'K' && brush.type !== 'K' && !brush.allowEraseKing) {
    return false;
  }
  const color = brush.color === 'b' ? 'b' : 'w';
  board.grid[y][x] = { type: brush.type, color, hasMoved: true };
  return true;
}

// Spawn a brand-new parallel timeline cloned from the newest playable board
export function spawnChaosTimeline(mv, forColor = null) {
  if (!mv) return null;
  const color = forColor === 'w' || forColor === 'b' ? forColor : mv.activePlayer;
  const playable = mv.getMovableBoards(mv.activePlayer);
  const source = playable[0] || mv.getPlayableBoards(mv.activePlayer)[0] || Array.from(mv.boards.values()).pop();
  if (!source) return null;

  const newL = color === 'w' ? ++mv.maxWhiteL : --mv.minBlackL;
  const slot =
    source.color === mv.activePlayer
      ? { t: source.t, color: source.color }
      : nextSlot(source.t, source.color);
  const cloned = new Board(newL, slot.t, slot.color, cloneGrid(source.grid), true);
  mv.addBoard(cloned);
  mv.branchLinks.push({
    parentKey: source.key,
    childKey: cloned.key,
    parentL: source.l,
    childL: newL,
    createdBy: color
  });
  return cloned;
}

// Promote every Pawn on all playable boards (for 'w', 'b', or 'both') to targetType ('Q', 'D', 'U', etc.)
export function promoteAllPawns(mv, side = 'both', targetType = 'Q') {
  if (!mv || !VALID_PIECE_TYPES.has(targetType) || targetType === 'K') return 0;
  let changed = 0;
  for (const board of mv.boards.values()) {
    if (!board.isPlayable) continue;
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 8; x++) {
        const cell = board.grid[y][x];
        if (!cell || cell.type !== 'P') continue;
        if (side !== 'both' && cell.color !== side) continue;
        cell.type = targetType;
        cell.hasMoved = true;
        changed += 1;
      }
    }
  }
  return changed;
}

// Transform non-King back-rank & minor/major pieces on playable boards into 5D Unicorns & Dragons
export function summonFairyArmy(mv) {
  if (!mv) return 0;
  let changed = 0;
  for (const board of mv.boards.values()) {
    if (!board.isPlayable) continue;
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 8; x++) {
        const cell = board.grid[y][x];
        if (!cell || cell.type === 'K') continue;
        cell.type = (x + y) % 2 === 0 ? 'U' : 'D';
        cell.hasMoved = true;
        changed += 1;
      }
    }
  }
  mv.variant = 'fairy';
  return changed;
}

// Thanos Snap: vaporizes 50% of all non-King pieces across all playable boards (Kings always spared!)
export function thanosSnap(mv, rng = Math.random) {
  if (!mv) return 0;
  const victims = [];
  for (const board of mv.boards.values()) {
    if (!board.isPlayable) continue;
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 8; x++) {
        const cell = board.grid[y][x];
        if (cell && cell.type !== 'K') {
          victims.push({ board, x, y });
        }
      }
    }
  }

  // Fisher-Yates shuffle
  for (let i = victims.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [victims[i], victims[j]] = [victims[j], victims[i]];
  }

  const snapCount = Math.floor(victims.length / 2);
  for (let i = 0; i < snapCount; i++) {
    const { board, x, y } = victims[i];
    board.grid[y][x] = null;
  }
  return snapCount;
}

// Mirror Universe: horizontally reverses every row (files a <-> h) on all playable boards
export function mirrorPlayableBoards(mv) {
  if (!mv) return 0;
  let mirroredBoards = 0;
  for (const board of mv.boards.values()) {
    if (!board.isPlayable) continue;
    for (let y = 0; y < 8; y++) {
      board.grid[y].reverse();
    }
    board.enPassantTarget = null;
    mirroredBoards += 1;
  }
  return mirroredBoards;
}

// Chaos Shuffle: randomly repositions all non-King pieces on each playable board while keeping Kings safe
export function shufflePlayableBoards(mv, rng = Math.random) {
  if (!mv) return 0;
  let shuffledBoards = 0;
  for (const board of mv.boards.values()) {
    if (!board.isPlayable) continue;
    const pieces = [];
    const openSquares = [];
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 8; x++) {
        const cell = board.grid[y][x];
        if (cell && cell.type === 'K') continue;
        if (cell) pieces.push({ ...cell, hasMoved: true });
        board.grid[y][x] = null;
        openSquares.push({ x, y });
      }
    }
    for (let i = openSquares.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [openSquares[i], openSquares[j]] = [openSquares[j], openSquares[i]];
    }
    for (let i = 0; i < pieces.length && i < openSquares.length; i++) {
      const sq = openSquares[i];
      board.grid[sq.y][sq.x] = pieces[i];
    }
    board.enPassantTarget = null;
    shuffledBoards += 1;
  }
  return shuffledBoards;
}

// Force Flip Turn: switches activePlayer immediately and updates all playable tip boards to match
export function forceFlipTurn(mv) {
  if (!mv) return null;
  const nextColor = mv.activePlayer === 'w' ? 'b' : 'w';
  mv.activePlayer = nextColor;
  for (const chain of mv.timelines.values()) {
    if (chain.length === 0) continue;
    const tip = chain[chain.length - 1];
    if (tip.isPlayable && tip.color !== nextColor) {
      tip.isPlayable = false;
      const nextT = tip.color === 'w' ? tip.t : tip.t + 1;
      const nextBoard = new Board(tip.l, nextT, nextColor, cloneGrid(tip.grid), true);
      mv.addBoard(nextBoard);
    }
  }
  return nextColor;
}
