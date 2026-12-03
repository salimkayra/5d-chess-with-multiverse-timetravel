/* ============================================================================
 * 8-Bit 5D Chess — Multiverse Data Structures, 4D Move Gen & Checkmate Solver
 * ============================================================================ */

import { DIRS_4D, KNIGHT_JUMPS_4D } from './constants.js';

export function halfTurnOf(t, color) {
  return (t - 1) * 2 + (color === 'b' ? 1 : 0);
}

export function nextSlot(t, color) {
  return color === 'w' ? { t, color: 'b' } : { t: t + 1, color: 'w' };
}

export function cloneGrid(grid) {
  return grid.map((row) => row.map((cell) => (cell ? { ...cell } : null)));
}

export function emptyGrid() {
  return Array.from({ length: 8 }, () => Array(8).fill(null));
}

export function putPiece(grid, sq, color, type, hasMoved = true) {
  const x = 'abcdefgh'.indexOf(sq[0]);
  const y = 8 - parseInt(sq[1], 10);
  grid[y][x] = { type, color, hasMoved };
}

export function boardHasKing(board, color = null) {
  if (!board || !board.grid) return false;
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      const cell = board.grid[y][x];
      if (cell && cell.type === 'K' && (!color || cell.color === color)) {
        return true;
      }
    }
  }
  return false;
}

export function createStandardGrid() {
  const g = emptyGrid();
  const back = ['R', 'N', 'B', 'Q', 'K', 'B', 'N', 'R'];
  for (let x = 0; x < 8; x++) {
    g[0][x] = { type: back[x], color: 'b', hasMoved: false };
    g[1][x] = { type: 'P', color: 'b', hasMoved: false };
    g[6][x] = { type: 'P', color: 'w', hasMoved: false };
    g[7][x] = { type: back[x], color: 'w', hasMoved: false };
  }
  return g;
}

// Authentic 5D Fairy setup: replaces c/f Bishops with a 3-axis Unicorn (U) and 4-axis Dragon (D)
export function createFairyGrid() {
  const g = emptyGrid();
  const back = ['R', 'N', 'U', 'Q', 'K', 'D', 'N', 'R'];
  for (let x = 0; x < 8; x++) {
    g[0][x] = { type: back[x], color: 'b', hasMoved: false };
    g[1][x] = { type: 'P', color: 'b', hasMoved: false };
    g[6][x] = { type: 'P', color: 'w', hasMoved: false };
    g[7][x] = { type: back[x], color: 'w', hasMoved: false };
  }
  return g;
}

export function squareName(x, y) {
  return 'abcdefgh'[x] + (8 - y);
}

export function formatTimeline(l) {
  return l > 0 ? `L+${l}` : `L${l}`;
}

// Authentic 5D Chess algebraic notation:
// Spatial:  (L0 T1) Pe2→e4  /  (L0 T1) O-O
// Parallel: (L0 T2) Rh7>(L-1 T2)h7
// Branch:   (L0 T3) Ne7>>(L0 T1)f7
export function formatMoveNotation(move, isClassic = false) {
  const originPrefix = isClassic ? '' : `(${formatTimeline(move.from.l)} T${move.from.t}) `;
  if (move.castling === 'K') return `${originPrefix}O-O`;
  if (move.castling === 'Q') return `${originPrefix}O-O-O`;

  const pieceSym = move.pieceType === 'P' ? '' : move.pieceType;
  const fromSq = squareName(move.from.x, move.from.y);
  const toSq = squareName(move.to.x, move.to.y);
  const cap = move.captured ? 'x' : '';
  const promo = move.promotion ? `=${move.promotion}` : '';
  const ep = move.enPassant ? ' e.p.' : '';

  if (move.isSpatial) {
    return `${originPrefix}${pieceSym}${fromSq}${cap || '→'}${toSq}${promo}${ep}`;
  }

  const op = move.isBranch ? '>>' : '>';
  const destPrefix = `(${formatTimeline(move.to.l)} T${move.to.t})`;
  return `${originPrefix}${pieceSym}${fromSq}${op}${destPrefix}${cap}${toSq}${promo}`;
}

export class Board {
  constructor(l, t, color, grid, isPlayable = true, enPassantTarget = null) {
    this.l = l;
    this.t = t;
    this.color = color;
    this.col = halfTurnOf(t, color);
    this.key = `${l},${t},${color}`;
    this.grid = grid;
    this.isPlayable = isPlayable;
    this.enPassantTarget = enPassantTarget ? { ...enPassantTarget } : null;
  }

  clone() {
    return new Board(
      this.l,
      this.t,
      this.color,
      cloneGrid(this.grid),
      this.isPlayable,
      this.enPassantTarget
    );
  }
}

export class Multiverse {
  constructor(variant = 'standard') {
    this.variant = variant;
    this.boards = new Map();    // key `${l},${t},${color}` -> Board
    this.timelines = new Map(); // l -> Board[] sorted chronologically
    this.branchLinks = [];      // { parentKey, childKey, parentL, childL, createdBy }
    this.moveArrows = [];       // Staged + recent committed move arrows
    this.moveLog = [];          // { turnNumber, color, moves: string[] }
    this.maxWhiteL = 0;         // White branches: +1, +2... (rendered ABOVE L0)
    this.minBlackL = 0;         // Black branches: -1, -2... (rendered BELOW L0)
    this.activePlayer = 'w';
  }

  static createStandard() {
    const mv = new Multiverse('standard');
    mv.addBoard(new Board(0, 1, 'w', createStandardGrid(), true));
    return mv;
  }

  static createVariant(variant = 'standard') {
    if (variant === 'classic') {
      const mv = new Multiverse('classic');
      mv.addBoard(new Board(0, 1, 'w', createStandardGrid(), true));
      return mv;
    }

    if (variant === 'fairy') {
      const mv = new Multiverse('fairy');
      mv.addBoard(new Board(0, 1, 'w', createFairyGrid(), true));
      return mv;
    }

    if (variant === 'branched') {
      const mv = new Multiverse('branched');
      mv.minBlackL = -1;
      const g1w = createStandardGrid();
      mv.addBoard(new Board(0, 1, 'w', g1w, false));

      const g1b = cloneGrid(g1w);
      // Opening 1. e4 on L0 to establish history, then branched parallel timeline L-1
      g1b[4][4] = { ...g1b[6][4], hasMoved: true };
      g1b[6][4] = null;
      mv.addBoard(new Board(0, 1, 'b', g1b, false));

      const g2w = cloneGrid(g1b);
      g2w[3][4] = { ...g2w[1][4], hasMoved: true };
      g2w[1][4] = null;
      mv.addBoard(new Board(0, 2, 'w', g2w, true));

      const gm1 = cloneGrid(g1b);
      gm1[2][2] = { ...gm1[0][1], hasMoved: true };
      gm1[0][1] = null;
      mv.addBoard(new Board(-1, 2, 'w', gm1, true));

      mv.branchLinks.push({
        parentKey: '0,1,b',
        childKey: '-1,2,w',
        parentL: 0,
        childL: -1,
        createdBy: 'b'
      });
      mv.activePlayer = 'w';
      return mv;
    }

    return Multiverse.createStandard();
  }

  clone() {
    const copy = new Multiverse(this.variant);
    copy.maxWhiteL = this.maxWhiteL;
    copy.minBlackL = this.minBlackL;
    copy.activePlayer = this.activePlayer;
    copy.branchLinks = this.branchLinks.map((b) => ({ ...b }));
    copy.moveArrows = this.moveArrows.map((a) => ({ ...a }));
    copy.moveLog = this.moveLog.map((entry) => ({
      ...entry,
      moves: [...entry.moves]
    }));
    for (const [l, chain] of this.timelines.entries()) {
      const clonedChain = chain.map((b) => b.clone());
      copy.timelines.set(l, clonedChain);
      for (const b of clonedChain) {
        copy.boards.set(b.key, b);
      }
    }
    return copy;
  }

  addBoard(board) {
    this.boards.set(board.key, board);
    if (!this.timelines.has(board.l)) this.timelines.set(board.l, []);
    this.timelines.get(board.l).push(board);
  }

  getBoard(l, t, color) {
    return this.boards.get(`${l},${t},${color}`) || null;
  }

  isClassicMode() {
    return this.variant === 'classic';
  }

  // +1 Active Timeline Rule: active l in [-min(B, W + 1), +min(W, B + 1)]
  getActiveBounds() {
    const W = this.maxWhiteL;
    const B = Math.abs(this.minBlackL);
    return {
      minActiveL: -Math.min(B, W + 1) || 0,
      maxActiveL: Math.min(W, B + 1)
    };
  }

  isTimelineActive(l) {
    const { minActiveL, maxActiveL } = this.getActiveBounds();
    return l >= minActiveL && l <= maxActiveL;
  }

  // Minimum halfTurn across playable ACTIVE tips that still have a King for their turn color
  // (boards with no King for the moving side are optional and do not hold back The Present!)
  getPresentInfo() {
    const { minActiveL, maxActiveL } = this.getActiveBounds();
    let minRequiredCol = Infinity;
    let minPlayableCol = Infinity;
    let fallbackMinCol = Infinity;
    for (const [l, chain] of this.timelines.entries()) {
      if (l < minActiveL || l > maxActiveL || chain.length === 0) continue;
      const tip = chain[chain.length - 1];
      if (tip.col < fallbackMinCol) fallbackMinCol = tip.col;
      if (tip.isPlayable) {
        if (tip.col < minPlayableCol) minPlayableCol = tip.col;
        if (boardHasKing(tip, tip.color) && tip.col < minRequiredCol) {
          minRequiredCol = tip.col;
        }
      }
    }
    const minCol =
      minRequiredCol !== Infinity
        ? minRequiredCol
        : minPlayableCol !== Infinity
          ? minPlayableCol
          : fallbackMinCol !== Infinity
            ? fallbackMinCol
            : 0;
    return {
      col: minCol,
      color: minCol % 2 === 0 ? 'w' : 'b',
      t: Math.floor(minCol / 2) + 1
    };
  }

  hasPresentShifted() {
    return this.getPresentInfo().color !== this.activePlayer;
  }

  getPlayableBoards(color = this.activePlayer) {
    const list = [];
    for (const chain of this.timelines.values()) {
      if (chain.length === 0) continue;
      const tip = chain[chain.length - 1];
      if (tip.isPlayable && tip.color === color) list.push(tip);
    }
    return list;
  }

  // A board is in the future if its half-turn column lies strictly ahead of The Present bar
  isBoardInFuture(board) {
    if (!board) return false;
    return board.col > this.getPresentInfo().col;
  }

  // A board can only have pieces moved from it once The Present bar catches up (col <= present.col)
  isBoardMovableNow(board, color = this.activePlayer) {
    if (!board || !board.isPlayable || board.color !== color) return false;
    return !this.isBoardInFuture(board);
  }

  // A board is OPTIONAL if the moving side has no King on it (you don't have to move there!)
  isBoardOptionalNoKing(board, color = null) {
    if (!board || !board.isPlayable) return false;
    const checkColor = color || board.color;
    return !boardHasKing(board, checkColor);
  }

  getMovableBoards(color = this.activePlayer) {
    const presentCol = this.getPresentInfo().col;
    return this.getPlayableBoards(color).filter((tip) => tip.col <= presentCol);
  }

  getRequiredMovableBoards(color = this.activePlayer) {
    const activeMovable = this.getMovableBoards(color).filter((tip) => this.isTimelineActive(tip.l));
    const withKing = activeMovable.filter((tip) => boardHasKing(tip, color));
    if (withKing.length > 0) return withKing;
    if (this.hasPresentShifted()) return [];
    let anyActiveKing = false;
    for (const [l, chain] of this.timelines.entries()) {
      if (!this.isTimelineActive(l) || chain.length === 0) continue;
      const tip = chain[chain.length - 1];
      if (tip.isPlayable && boardHasKing(tip, color)) {
        anyActiveKing = true;
        break;
      }
    }
    return anyActiveKing ? [] : activeMovable;
  }

  getKinglessMovableBoards(color = this.activePlayer) {
    return this.getMovableBoards(color).filter((tip) => !boardHasKing(tip, color));
  }

  getFutureLockedBoards(color = this.activePlayer) {
    const presentCol = this.getPresentInfo().col;
    return this.getPlayableBoards(color).filter((tip) => tip.col > presentCol);
  }
}

/* ============================================================================
 * Compact Multiverse Serialization (for Multiplayer & Turn-Code Sharing)
 * ============================================================================ */

function encodeGridCompact(grid) {
  return grid.map((row) =>
    row.map((cell) => (cell ? `${cell.color}${cell.type}${cell.hasMoved ? '1' : '0'}` : ''))
  );
}

function decodeGridCompact(rows) {
  return rows.map((row) =>
    row.map((token) =>
      token
        ? { color: token[0], type: token[1], hasMoved: token[2] === '1' }
        : null
    )
  );
}

export function serializeMultiverse(mv) {
  const timelines = [];
  for (const [l, chain] of mv.timelines.entries()) {
    timelines.push({
      l,
      boards: chain.map((b) => ({
        l: b.l,
        t: b.t,
        color: b.color,
        isPlayable: b.isPlayable,
        ep: b.enPassantTarget,
        grid: encodeGridCompact(b.grid)
      }))
    });
  }

  return {
    v: 1,
    variant: mv.variant || 'standard',
    maxWhiteL: mv.maxWhiteL,
    minBlackL: mv.minBlackL,
    activePlayer: mv.activePlayer,
    branchLinks: mv.branchLinks.map((b) => ({ ...b })),
    moveArrows: mv.moveArrows.map((a) => ({ ...a })),
    moveLog: mv.moveLog.map((e) => ({ ...e, moves: [...e.moves] })),
    timelines
  };
}

export function deserializeMultiverse(data) {
  if (!data || !Array.isArray(data.timelines)) {
    throw new Error('Invalid serialized multiverse payload');
  }
  const mv = new Multiverse(data.variant || 'standard');
  mv.maxWhiteL = Number(data.maxWhiteL || 0);
  mv.minBlackL = Number(data.minBlackL || 0);
  mv.activePlayer = data.activePlayer === 'b' ? 'b' : 'w';
  mv.branchLinks = Array.isArray(data.branchLinks) ? data.branchLinks.map((b) => ({ ...b })) : [];
  mv.moveArrows = Array.isArray(data.moveArrows) ? data.moveArrows.map((a) => ({ ...a })) : [];
  mv.moveLog = Array.isArray(data.moveLog)
    ? data.moveLog.map((e) => ({ ...e, moves: Array.isArray(e.moves) ? [...e.moves] : [] }))
    : [];

  for (const tl of data.timelines) {
    for (const bd of tl.boards) {
      const board = new Board(
        bd.l,
        bd.t,
        bd.color,
        decodeGridCompact(bd.grid),
        Boolean(bd.isPlayable),
        bd.ep || null
      );
      mv.addBoard(board);
    }
  }
  return mv;
}

/* ============================================================================
 * Symmetric White & Black 4D Move Generation & Execution
 * ============================================================================ */

export function isSquareSpatiallyAttacked(board, tx, ty, byColor) {
  const pawnHomeDir = byColor === 'w' ? 1 : -1;
  const py = ty + pawnHomeDir;
  if (py >= 0 && py <= 7) {
    for (const dx of [-1, 1]) {
      const px = tx + dx;
      if (px >= 0 && px <= 7) {
        const p = board.grid[py][px];
        if (p && p.color === byColor && p.type === 'P') return true;
      }
    }
  }
  const kSteps = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
  for (const [dx, dy] of kSteps) {
    const nx = tx + dx;
    const ny = ty + dy;
    if (nx >= 0 && nx <= 7 && ny >= 0 && ny <= 7) {
      const p = board.grid[ny][nx];
      if (p && p.color === byColor && p.type === 'N') return true;
    }
  }
  for (let dx = -1; dx <= 1; dx++) {
    for (let dy = -1; dy <= 1; dy++) {
      if (dx === 0 && dy === 0) continue;
      const nx = tx + dx;
      const ny = ty + dy;
      if (nx >= 0 && nx <= 7 && ny >= 0 && ny <= 7) {
        const p = board.grid[ny][nx];
        if (p && p.color === byColor && p.type === 'K') return true;
      }
    }
  }
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    for (let s = 1; s < 8; s++) {
      const nx = tx + dx * s;
      const ny = ty + dy * s;
      if (nx < 0 || nx > 7 || ny < 0 || ny > 7) break;
      const p = board.grid[ny][nx];
      if (p) {
        if (p.color === byColor && (p.type === 'R' || p.type === 'Q')) return true;
        break;
      }
    }
  }
  for (const [dx, dy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    for (let s = 1; s < 8; s++) {
      const nx = tx + dx * s;
      const ny = ty + dy * s;
      if (nx < 0 || nx > 7 || ny < 0 || ny > 7) break;
      const p = board.grid[ny][nx];
      if (p) {
        if (p.color === byColor && (p.type === 'B' || p.type === 'Q')) return true;
        break;
      }
    }
  }
  return false;
}

export function isCastlingSquareAttacked4D(mv, board, tx, ty, byColor) {
  if (isSquareSpatiallyAttacked(board, tx, ty, byColor)) return true;
  if (mv.variant === 'classic') return false;

  // Fast-path: if opponent has no playable boards on other timelines/turns, no 4D transit attack exists
  const existingOppBoards = mv.getPlayableBoards(byColor);
  if (existingOppBoards.length === 0) return false;

  // Check if any opponent playable board on another timeline/turn attacks (board.l, nextT, tx, ty)
  const ns = nextSlot(board.t, board.color);
  const sim = mv.clone();
  const simOrigin = sim.getBoard(board.l, board.t, board.color);
  if (!simOrigin) return false;
  simOrigin.isPlayable = false;
  const probeGrid = cloneGrid(simOrigin.grid);
  // Temporarily clear the target transit square so enemy attackers can land on it
  if (!probeGrid[ty][tx] || probeGrid[ty][tx].color === board.color) {
    probeGrid[ty][tx] = { type: 'P', color: board.color, hasMoved: true };
  }
  const probeBoard = new Board(board.l, ns.t, ns.color, probeGrid, true);
  sim.addBoard(probeBoard);

  for (const oppBoard of sim.getPlayableBoards(byColor)) {
    if (oppBoard.key === probeBoard.key) continue;
    for (let oy = 0; oy < 8; oy++) {
      for (let ox = 0; ox < 8; ox++) {
        const p = oppBoard.grid[oy][ox];
        if (!p || p.color !== byColor) continue;
        const oppMoves = generatePieceMovesFromBoard(sim, oppBoard, ox, oy, false, {
          ignorePresentLock: true
        });
        if (oppMoves.some((m) => m.to.key === probeBoard.key && m.to.x === tx && m.to.y === ty)) {
          return true;
        }
      }
    }
  }
  return false;
}

export function generatePieceMovesFromBoard(mv, board, x, y, includeCastling = true, options = {}) {
  const piece = board.grid[y][x];
  if (!piece || piece.color !== board.color) return [];
  if (!options.ignorePresentLock && board.isPlayable && mv.isBoardInFuture(board)) return [];
  const moves = [];
  const color = piece.color;
  const oppColor = color === 'w' ? 'b' : 'w';

  const pushMove = (nl, nt, nx, ny, extra = {}) => {
    const targetBoard = mv.getBoard(nl, nt, color);
    if (!targetBoard) return;
    const dx = nx - x;
    const dy = ny - y;
    const dt = nt - board.t;
    const dl = nl - board.l;
    const axes =
      (dx !== 0 ? 1 : 0) +
      (dy !== 0 ? 1 : 0) +
      (dt !== 0 ? 1 : 0) +
      (dl !== 0 ? 1 : 0);
    const isSpatial = dl === 0 && dt === 0;
    const isBranch = !isSpatial && !targetBoard.isPlayable;
    const isParallel = !isSpatial && targetBoard.isPlayable;
    const plane = isSpatial
      ? 'spatial'
      : dl === 0
        ? 'history'
        : dt === 0
          ? 'parallel'
          : 'multiverse';
    const capturedCell = extra.enPassant ? { type: 'P' } : targetBoard.grid[ny][nx];
    const needsPromo = piece.type === 'P' && ((color === 'w' && ny === 0) || (color === 'b' && ny === 7));

    moves.push({
      from: { l: board.l, t: board.t, color, x, y, key: board.key },
      to: { l: nl, t: nt, color, x: nx, y: ny, key: targetBoard.key },
      delta: { dx, dy, dt, dl },
      axes,
      plane,
      rayPath: extra.rayPath ? extra.rayPath.map((pt) => ({ ...pt })) : [],
      pieceType: piece.type,
      color,
      captured: capturedCell ? capturedCell.type : null,
      isSpatial,
      isParallel,
      isBranch,
      promotion: needsPromo ? (extra.promotion || 'Q') : null,
      needsPromo,
      castling: extra.castling || null,
      enPassant: Boolean(extra.enPassant)
    });
  };

  // 1. Sliding Pieces:
  // Rook [1], Bishop [2], Unicorn [3] (triagonal), Dragon [4] (quadragonal), Queen [1, 2, 3, 4]
  const isClassic = mv.variant === 'classic';
  const slideAxes =
    piece.type === 'R' ? [1] :
    piece.type === 'B' ? [2] :
    piece.type === 'U' ? (isClassic ? [2] : [3]) :
    piece.type === 'D' ? (isClassic ? [2] : [4]) :
    piece.type === 'Q' ? [1, 2, 3, 4] : null;

  if (slideAxes) {
    const maxStep = isClassic ? 7 : Math.max(8, board.t + 8, mv.maxWhiteL - mv.minBlackL + 2);
    for (const dir of DIRS_4D) {
      if (isClassic && (dir.dt !== 0 || dir.dl !== 0)) continue;
      if (!slideAxes.includes(dir.axes)) continue;
      const rayPath = [];
      for (let step = 1; step <= maxStep; step++) {
        const nx = x + dir.dx * step;
        const ny = y + dir.dy * step;
        const nt = board.t + dir.dt * step;
        const nl = board.l + dir.dl * step;
        if (nx < 0 || nx > 7 || ny < 0 || ny > 7 || nt < 1) break;
        const tb = mv.getBoard(nl, nt, color);
        if (!tb) break;
        const occ = tb.grid[ny][nx];
        if (!occ) {
          pushMove(nl, nt, nx, ny, { rayPath });
          rayPath.push({ l: nl, t: nt, x: nx, y: ny, key: tb.key });
        } else {
          if (occ.color !== color) pushMove(nl, nt, nx, ny, { rayPath });
          break;
        }
      }
    }
  }

  // 2. King: 1 step in all 80 4D vectors (or 8 spatial in Classic) + Symmetric Castling
  if (piece.type === 'K') {
    for (const dir of DIRS_4D) {
      if (isClassic && (dir.dt !== 0 || dir.dl !== 0)) continue;
      const nx = x + dir.dx;
      const ny = y + dir.dy;
      const nt = board.t + dir.dt;
      const nl = board.l + dir.dl;
      if (nx < 0 || nx > 7 || ny < 0 || ny > 7 || nt < 1) continue;
      const tb = mv.getBoard(nl, nt, color);
      if (!tb) continue;
      const occ = tb.grid[ny][nx];
      if (!occ || occ.color !== color) {
        pushMove(nl, nt, nx, ny);
      }
    }

    if (includeCastling && !piece.hasMoved) {
      const homeY = color === 'w' ? 7 : 0;
      if (x === 4 && y === homeY && !isCastlingSquareAttacked4D(mv, board, 4, homeY, oppColor)) {
        const kr = board.grid[homeY][7];
        if (
          kr && kr.type === 'R' && kr.color === color && !kr.hasMoved &&
          !board.grid[homeY][5] && !board.grid[homeY][6] &&
          !isCastlingSquareAttacked4D(mv, board, 5, homeY, oppColor) &&
          !isCastlingSquareAttacked4D(mv, board, 6, homeY, oppColor)
        ) {
          pushMove(board.l, board.t, 6, homeY, { castling: 'K' });
        }
        const qr = board.grid[homeY][0];
        if (
          qr && qr.type === 'R' && qr.color === color && !qr.hasMoved &&
          !board.grid[homeY][1] && !board.grid[homeY][2] && !board.grid[homeY][3] &&
          !isCastlingSquareAttacked4D(mv, board, 3, homeY, oppColor) &&
          !isCastlingSquareAttacked4D(mv, board, 2, homeY, oppColor)
        ) {
          pushMove(board.l, board.t, 2, homeY, { castling: 'Q' });
        }
      }
    }
  }

  // 3. Knight: 48 4D (2, 1) leaps (or 8 classic 2D L-leaps in Normal Chess)
  if (piece.type === 'N') {
    for (const jmp of KNIGHT_JUMPS_4D) {
      if (isClassic && (jmp.dt !== 0 || jmp.dl !== 0)) continue;
      const nx = x + jmp.dx;
      const ny = y + jmp.dy;
      const nt = board.t + jmp.dt;
      const nl = board.l + jmp.dl;
      if (nx < 0 || nx > 7 || ny < 0 || ny > 7 || nt < 1) continue;
      const tb = mv.getBoard(nl, nt, color);
      if (!tb) continue;
      const occ = tb.grid[ny][nx];
      if (!occ || occ.color !== color) {
        pushMove(nl, nt, nx, ny);
      }
    }
  }

  // 4. Symmetric White & Black Pawns: Spatial (x, y) + En Passant (+ Multiverse in 5D Chess)
  if (piece.type === 'P') {
    const fwdY = color === 'w' ? -1 : 1;
    const startY = color === 'w' ? 6 : 1;
    const fwdL = color === 'w' ? -1 : 1;

    // Spatial forward 1 & strict first-move double-step from start rank
    const ny1 = y + fwdY;
    if (ny1 >= 0 && ny1 <= 7 && !board.grid[ny1][x]) {
      pushMove(board.l, board.t, x, ny1);
      const ny2 = y + fwdY * 2;
      if (!piece.hasMoved && y === startY && !board.grid[ny2][x]) {
        pushMove(board.l, board.t, x, ny2, {
          rayPath: [{ l: board.l, t: board.t, x, y: ny1, key: board.key }]
        });
      }
    }

    // Spatial diagonal captures & spatial En Passant
    for (const dx of [-1, 1]) {
      const nx = x + dx;
      if (nx >= 0 && nx <= 7 && ny1 >= 0 && ny1 <= 7) {
        const occ = board.grid[ny1][nx];
        if (occ && occ.color !== color) {
          pushMove(board.l, board.t, nx, ny1);
        } else if (
          board.enPassantTarget &&
          board.enPassantTarget.x === nx &&
          board.enPassantTarget.y === ny1 &&
          board.grid[y][nx] &&
          board.grid[y][nx].type === 'P' &&
          board.grid[y][nx].color !== color
        ) {
          pushMove(board.l, board.t, nx, ny1, { enPassant: true });
        }
      }
    }

    // Cross-timeline forward step & multiverse captures (5D Chess only)
    if (!isClassic) {
      const nl1 = board.l + fwdL;
      const tb1 = mv.getBoard(nl1, board.t, color);
      if (tb1 && !tb1.grid[y][x]) {
        pushMove(nl1, board.t, x, y);
        if (!piece.hasMoved) {
          const nl2 = board.l + fwdL * 2;
          const tb2 = mv.getBoard(nl2, board.t, color);
          if (tb2 && !tb2.grid[y][x]) {
            pushMove(nl2, board.t, x, y, {
              rayPath: [{ l: nl1, t: board.t, x, y, key: tb1.key }]
            });
          }
        }
      }

      // Multiverse diagonal capture (dt = ±1, dl = fwdL) on existing same-color boards
      for (const dt of [-1, 1]) {
        const ntCap = board.t + dt;
        if (ntCap >= 1) {
          const tbCap = mv.getBoard(nl1, ntCap, color);
          if (tbCap) {
            const occ = tbCap.grid[y][x];
            if (occ && occ.color !== color) {
              pushMove(nl1, ntCap, x, y);
            }
          }
        }
      }
    }
  }

  if (options.filterChecks && isClassic) {
    return moves.filter((m) => {
      const sim = mv.clone();
      applyMoveToMultiverse(sim, m, false);
      return getPostSubmitViolations(sim).length === 0;
    });
  }

  return moves;
}

// Mutates `mv` cleanly with deep-cloned grids so historical snapshots remain immutable
export function applyMoveToMultiverse(mv, move, stagedTag = true) {
  const originBoard = mv.getBoard(move.from.l, move.from.t, move.color);
  const targetBoard = mv.getBoard(move.to.l, move.to.t, move.color);
  if (!originBoard || !targetBoard || !originBoard.isPlayable) return false;
  if (mv.isBoardInFuture(originBoard)) return false;

  const movingPiece = { ...originBoard.grid[move.from.y][move.from.x], hasMoved: true };
  if (move.promotion) movingPiece.type = move.promotion;

  if (move.isSpatial) {
    originBoard.isPlayable = false;
    const nextGrid = cloneGrid(originBoard.grid);
    nextGrid[move.from.y][move.from.x] = null;
    nextGrid[move.to.y][move.to.x] = movingPiece;

    if (move.enPassant) {
      nextGrid[move.from.y][move.to.x] = null;
    } else if (move.castling === 'K') {
      nextGrid[move.from.y][5] = { ...nextGrid[move.from.y][7], hasMoved: true };
      nextGrid[move.from.y][7] = null;
    } else if (move.castling === 'Q') {
      nextGrid[move.from.y][3] = { ...nextGrid[move.from.y][0], hasMoved: true };
      nextGrid[move.from.y][0] = null;
    }

    let nextEp = null;
    if (move.pieceType === 'P' && Math.abs(move.to.y - move.from.y) === 2) {
      nextEp = { x: move.from.x, y: (move.from.y + move.to.y) / 2 };
    }

    const ns = nextSlot(originBoard.t, move.color);
    const newBoard = new Board(originBoard.l, ns.t, ns.color, nextGrid, true, nextEp);

    if (mv.variant === 'classic') {
      // Classic Normal Chess keeps a single live 8x8 board (full undo preserved via turnHistory snapshots)
      mv.boards.clear();
      mv.timelines.clear();
      mv.branchLinks = [];
      mv.addBoard(newBoard);
      mv.moveArrows = [
        {
          fromKey: newBoard.key,
          fromX: move.from.x,
          fromY: move.from.y,
          toKey: newBoard.key,
          toX: move.to.x,
          toY: move.to.y,
          kind: 'spatial',
          staged: stagedTag
        }
      ];
    } else {
      mv.addBoard(newBoard);
      mv.moveArrows.push({
        fromKey: originBoard.key,
        fromX: move.from.x,
        fromY: move.from.y,
        toKey: newBoard.key,
        toX: move.to.x,
        toY: move.to.y,
        kind: 'spatial',
        staged: stagedTag
      });
    }
  } else if (targetBoard.isPlayable) {
    // Non-branching cross-timeline jump: advances BOTH origin and destination timelines
    originBoard.isPlayable = false;
    targetBoard.isPlayable = false;

    const originNextGrid = cloneGrid(originBoard.grid);
    originNextGrid[move.from.y][move.from.x] = null;
    const nsOrigin = nextSlot(originBoard.t, move.color);
    mv.addBoard(new Board(originBoard.l, nsOrigin.t, nsOrigin.color, originNextGrid, true));

    const targetNextGrid = cloneGrid(targetBoard.grid);
    targetNextGrid[move.to.y][move.to.x] = movingPiece;
    const nsTarget = nextSlot(targetBoard.t, move.color);
    const destNewBoard = new Board(targetBoard.l, nsTarget.t, nsTarget.color, targetNextGrid, true);
    mv.addBoard(destNewBoard);

    mv.moveArrows.push({
      fromKey: originBoard.key,
      fromX: move.from.x,
      fromY: move.from.y,
      toKey: targetBoard.key,
      toX: move.to.x,
      toY: move.to.y,
      spawnKey: destNewBoard.key,
      kind: 'parallel',
      staged: stagedTag
    });
  } else {
    // Time-travel jump to historical board: advances origin timeline & spawns a new parallel timeline
    originBoard.isPlayable = false;
    const originNextGrid = cloneGrid(originBoard.grid);
    originNextGrid[move.from.y][move.from.x] = null;
    const nsOrigin = nextSlot(originBoard.t, move.color);
    mv.addBoard(new Board(originBoard.l, nsOrigin.t, nsOrigin.color, originNextGrid, true));

    // White branches at ++maxWhiteL (+1, +2... above L0); Black branches at --minBlackL (-1, -2... below L0)
    const newL = move.color === 'w' ? ++mv.maxWhiteL : --mv.minBlackL;
    const branchGrid = cloneGrid(targetBoard.grid);
    branchGrid[move.to.y][move.to.x] = movingPiece;
    const nsBranch = nextSlot(targetBoard.t, move.color);
    const branchedBoard = new Board(newL, nsBranch.t, nsBranch.color, branchGrid, true);
    mv.addBoard(branchedBoard);

    mv.branchLinks.push({
      parentKey: targetBoard.key,
      childKey: branchedBoard.key,
      parentL: targetBoard.l,
      childL: newL,
      createdBy: move.color
    });

    mv.moveArrows.push({
      fromKey: originBoard.key,
      fromX: move.from.x,
      fromY: move.from.y,
      toKey: targetBoard.key,
      toX: move.to.x,
      toY: move.to.y,
      spawnKey: branchedBoard.key,
      kind: 'branch',
      staged: stagedTag
    });
  }

  return true;
}

/* ============================================================================
 * Multiverse Past & Present King Check Validator + Checkmate Solver
 * ============================================================================ */

export function findKingCapturesByColor(mv, attackerColor) {
  const defenderColor = attackerColor === 'w' ? 'b' : 'w';
  const threats = [];
  const playableAttackerBoards = mv.getPlayableBoards(attackerColor);

  for (const b of playableAttackerBoards) {
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 8; x++) {
        const p = b.grid[y][x];
        if (!p || p.color !== attackerColor) continue;
        const pMoves = generatePieceMovesFromBoard(mv, b, x, y, false, { ignorePresentLock: true });
        for (const m of pMoves) {
          const tb = mv.getBoard(m.to.l, m.to.t, attackerColor);
          if (!tb) continue;
          const victim = tb.grid[m.to.y][m.to.x];
          if (victim && victim.type === 'K' && victim.color === defenderColor) {
            threats.push({
              fromKey: b.key,
              fromX: x,
              fromY: y,
              toKey: tb.key,
              toX: m.to.x,
              toY: m.to.y,
              attackerType: p.type,
              isPastKing: !tb.isPlayable || tb.l !== b.l || tb.t !== b.t
            });
          }
        }
      }
    }
  }
  return threats;
}

export function getPostSubmitViolations(mv) {
  const oppColor = mv.activePlayer === 'w' ? 'b' : 'w';
  return findKingCapturesByColor(mv, oppColor);
}

export function getCurrentThreats(mv) {
  const oppColor = mv.activePlayer === 'w' ? 'b' : 'w';
  const sim = mv.clone();
  const simKeyToRealKey = new Map();

  for (const b of sim.getMovableBoards(mv.activePlayer)) {
    b.isPlayable = false;
    const ns = nextSlot(b.t, b.color);
    const simulatedBoard = new Board(b.l, ns.t, ns.color, cloneGrid(b.grid), true);
    sim.addBoard(simulatedBoard);
    simKeyToRealKey.set(simulatedBoard.key, b.key);
  }

  return findKingCapturesByColor(sim, oppColor).map((th) => {
    const realFromKey = simKeyToRealKey.get(th.fromKey) || th.fromKey;
    const realToKey = simKeyToRealKey.get(th.toKey) || th.toKey;
    const realFrom = mv.boards.get(realFromKey);
    const realTo = mv.boards.get(realToKey);
    const isPastKing = realFrom && realTo
      ? (!realTo.isPlayable || realTo.l !== realFrom.l || realTo.t !== realFrom.t)
      : th.isPastKing;

    return {
      ...th,
      fromKey: realFromKey,
      toKey: realToKey,
      isPastKing
    };
  });
}

export function hasAnyLegalMoveset(mv, nodeBudget = 3200) {
  let nodes = 0;

  function dfs(curMv, depth) {
    if (++nodes > nodeBudget) return true;
    if (depth > 0 && curMv.hasPresentShifted()) {
      return getPostSubmitViolations(curMv).length === 0;
    }

    const present = curMv.getPresentInfo();
    const playable = curMv.getMovableBoards(curMv.activePlayer);
    if (playable.length === 0) return false;

    const requiredAtPresent = curMv
      .getRequiredMovableBoards(curMv.activePlayer)
      .filter((b) => b.col === present.col);
    const presentBoards = playable.filter((b) => b.col === present.col);
    const targetBoard = requiredAtPresent[0] || presentBoards[0] || playable[0];

    const boardMoves = [];
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 8; x++) {
        const p = targetBoard.grid[y][x];
        if (p && p.color === curMv.activePlayer) {
          boardMoves.push(...generatePieceMovesFromBoard(curMv, targetBoard, x, y));
        }
      }
    }

    boardMoves.sort((a, b) => {
      const sa = (a.pieceType === 'K' ? 50 : 0) + (a.captured ? 35 : 0) + (a.isBranch ? 20 : 0);
      const sb = (b.pieceType === 'K' ? 50 : 0) + (b.captured ? 35 : 0) + (b.isBranch ? 20 : 0);
      return sb - sa;
    });

    for (const m of boardMoves) {
      const nextMv = curMv.clone();
      applyMoveToMultiverse(nextMv, m, true);
      if (getPostSubmitViolations(nextMv).length > 0) continue;
      if (dfs(nextMv, depth + 1)) return true;
    }

    const otherBoards = playable.filter((b) => b !== targetBoard);
    for (const ob of otherBoards) {
      for (let y = 0; y < 8; y++) {
        for (let x = 0; x < 8; x++) {
          const p = ob.grid[y][x];
          if (!p || p.color !== curMv.activePlayer) continue;
          const oMoves = generatePieceMovesFromBoard(curMv, ob, x, y);
          for (const om of oMoves) {
            const rewindsPresent = om.isBranch && halfTurnOf(om.to.t, om.to.color) < present.col;
            const reinforcesTarget = om.isParallel && om.to.key === targetBoard.key;
            if (!rewindsPresent && !reinforcesTarget) continue;
            const nextMv = curMv.clone();
            applyMoveToMultiverse(nextMv, om, true);
            if (getPostSubmitViolations(nextMv).length > 0) continue;
            if (dfs(nextMv, depth + 1)) return true;
          }
        }
      }
    }

    return false;
  }

  return dfs(mv.clone(), 0);
}
