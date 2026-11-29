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

export function squareName(x, y) {
  return 'abcdefgh'[x] + (8 - y);
}

export function formatTimeline(l) {
  return l > 0 ? `L+${l}` : `L${l}`;
}

export class Board {
  constructor(l, t, color, grid, isPlayable = true) {
    this.l = l;
    this.t = t;
    this.color = color;
    this.col = halfTurnOf(t, color);
    this.key = `${l},${t},${color}`;
    this.grid = grid;
    this.isPlayable = isPlayable;
  }

  clone() {
    return new Board(this.l, this.t, this.color, cloneGrid(this.grid), this.isPlayable);
  }
}

export class Multiverse {
  constructor() {
    this.boards = new Map();    // key `${l},${t},${color}` -> Board
    this.timelines = new Map(); // l -> Board[] sorted chronologically
    this.branchLinks = [];      // { parentKey, childKey, parentL, childL, createdBy }
    this.moveArrows = [];       // Staged + recent committed move arrows
    this.maxWhiteL = 0;         // White branches: +1, +2... (rendered ABOVE L0)
    this.minBlackL = 0;         // Black branches: -1, -2... (rendered BELOW L0)
    this.activePlayer = 'w';
  }

  static createStandard() {
    const mv = new Multiverse();
    mv.addBoard(new Board(0, 1, 'w', createStandardGrid(), true));
    return mv;
  }

  clone() {
    const copy = new Multiverse();
    copy.maxWhiteL = this.maxWhiteL;
    copy.minBlackL = this.minBlackL;
    copy.activePlayer = this.activePlayer;
    copy.branchLinks = this.branchLinks.map((b) => ({ ...b }));
    copy.moveArrows = this.moveArrows.map((a) => ({ ...a }));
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

  // Minimum halfTurn across the tip boards of all ACTIVE timelines
  getPresentInfo() {
    const { minActiveL, maxActiveL } = this.getActiveBounds();
    let minCol = Infinity;
    for (const [l, chain] of this.timelines.entries()) {
      if (l < minActiveL || l > maxActiveL || chain.length === 0) continue;
      const tip = chain[chain.length - 1];
      if (tip.col < minCol) minCol = tip.col;
    }
    if (minCol === Infinity) minCol = 0;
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
}

/* ============================================================================
 * Symmetric White & Black 4D Move Generation & Execution
 * ============================================================================ */

export function isSquareSpatiallyAttacked(board, tx, ty, byColor) {
  // Pawns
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
  // Knights
  const kSteps = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
  for (const [dx, dy] of kSteps) {
    const nx = tx + dx;
    const ny = ty + dy;
    if (nx >= 0 && nx <= 7 && ny >= 0 && ny <= 7) {
      const p = board.grid[ny][nx];
      if (p && p.color === byColor && p.type === 'N') return true;
    }
  }
  // King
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
  // Orthogonal sliders (R, Q)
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
  // Diagonal sliders (B, Q)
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

export function generatePieceMovesFromBoard(mv, board, x, y, includeCastling = true) {
  const piece = board.grid[y][x];
  if (!piece || piece.color !== board.color) return [];
  const moves = [];
  const color = piece.color;
  const oppColor = color === 'w' ? 'b' : 'w';

  const pushMove = (nl, nt, nx, ny, extra = {}) => {
    const targetBoard = mv.getBoard(nl, nt, color);
    if (!targetBoard) return;
    const isSpatial = nl === board.l && nt === board.t;
    const isBranch = !isSpatial && !targetBoard.isPlayable;
    const isParallel = !isSpatial && targetBoard.isPlayable;
    const captured = targetBoard.grid[ny][nx];
    const needsPromo = piece.type === 'P' && ((color === 'w' && ny === 0) || (color === 'b' && ny === 7));

    moves.push({
      from: { l: board.l, t: board.t, color, x, y, key: board.key },
      to: { l: nl, t: nt, color, x: nx, y: ny, key: targetBoard.key },
      pieceType: piece.type,
      color,
      captured: captured ? captured.type : null,
      isSpatial,
      isParallel,
      isBranch,
      promotion: needsPromo ? (extra.promotion || 'Q') : null,
      needsPromo,
      castling: extra.castling || null
    });
  };

  // 1. Sliding Pieces: Rook [1], Bishop [2], Queen [1, 2, 3, 4]
  const slideAxes =
    piece.type === 'R' ? [1] :
    piece.type === 'B' ? [2] :
    piece.type === 'Q' ? [1, 2, 3, 4] : null;

  if (slideAxes) {
    const maxStep = Math.max(8, board.t + 8, mv.maxWhiteL - mv.minBlackL + 2);
    for (const dir of DIRS_4D) {
      if (!slideAxes.includes(dir.axes)) continue;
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
          pushMove(nl, nt, nx, ny);
        } else {
          if (occ.color !== color) pushMove(nl, nt, nx, ny);
          break;
        }
      }
    }
  }

  // 2. King: 1 step in all 80 4D vectors + Symmetric Spatial Castling
  if (piece.type === 'K') {
    for (const dir of DIRS_4D) {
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
      if (x === 4 && y === homeY && !isSquareSpatiallyAttacked(board, 4, homeY, oppColor)) {
        // Kingside (Rook at x = 7)
        const kr = board.grid[homeY][7];
        if (
          kr && kr.type === 'R' && kr.color === color && !kr.hasMoved &&
          !board.grid[homeY][5] && !board.grid[homeY][6] &&
          !isSquareSpatiallyAttacked(board, 5, homeY, oppColor) &&
          !isSquareSpatiallyAttacked(board, 6, homeY, oppColor)
        ) {
          pushMove(board.l, board.t, 6, homeY, { castling: 'K' });
        }
        // Queenside (Rook at x = 0)
        const qr = board.grid[homeY][0];
        if (
          qr && qr.type === 'R' && qr.color === color && !qr.hasMoved &&
          !board.grid[homeY][1] && !board.grid[homeY][2] && !board.grid[homeY][3] &&
          !isSquareSpatiallyAttacked(board, 3, homeY, oppColor) &&
          !isSquareSpatiallyAttacked(board, 2, homeY, oppColor)
        ) {
          pushMove(board.l, board.t, 2, homeY, { castling: 'Q' });
        }
      }
    }
  }

  // 3. Knight: 48 4D (2, 1) leaps
  if (piece.type === 'N') {
    for (const jmp of KNIGHT_JUMPS_4D) {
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

  // 4. Symmetric White & Black Pawns: Spatial (x, y) + Multiverse (t, l)
  if (piece.type === 'P') {
    const fwdY = color === 'w' ? -1 : 1;
    const startY = color === 'w' ? 6 : 1;
    const fwdL = color === 'w' ? -1 : 1; // White steps dl = -1; Black steps dl = +1

    // Spatial forward 1 & double-step from start rank
    const ny1 = y + fwdY;
    if (ny1 >= 0 && ny1 <= 7 && !board.grid[ny1][x]) {
      pushMove(board.l, board.t, x, ny1);
      const ny2 = y + fwdY * 2;
      if ((!piece.hasMoved || y === startY) && y === startY && !board.grid[ny2][x]) {
        pushMove(board.l, board.t, x, ny2);
      }
    }

    // Spatial diagonal captures (dx = ±1, dy = fwdY)
    for (const dx of [-1, 1]) {
      const nx = x + dx;
      if (nx >= 0 && nx <= 7 && ny1 >= 0 && ny1 <= 7) {
        const occ = board.grid[ny1][nx];
        if (occ && occ.color !== color) {
          pushMove(board.l, board.t, nx, ny1);
        }
      }
    }

    // Cross-timeline forward step (dl = fwdL, double-step dl = 2 * fwdL if unmoved)
    const nl1 = board.l + fwdL;
    const tb1 = mv.getBoard(nl1, board.t, color);
    if (tb1 && !tb1.grid[y][x]) {
      pushMove(nl1, board.t, x, y);
      if (!piece.hasMoved) {
        const nl2 = board.l + fwdL * 2;
        const tb2 = mv.getBoard(nl2, board.t, color);
        if (tb2 && !tb2.grid[y][x]) {
          pushMove(nl2, board.t, x, y);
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

  return moves;
}

// Mutates `mv` cleanly with deep-cloned grids so historical snapshots remain immutable
export function applyMoveToMultiverse(mv, move, stagedTag = true) {
  const originBoard = mv.getBoard(move.from.l, move.from.t, move.color);
  const targetBoard = mv.getBoard(move.to.l, move.to.t, move.color);
  if (!originBoard || !targetBoard || !originBoard.isPlayable) return false;

  const movingPiece = { ...originBoard.grid[move.from.y][move.from.x], hasMoved: true };
  if (move.promotion) movingPiece.type = move.promotion;

  if (move.isSpatial) {
    originBoard.isPlayable = false;
    const nextGrid = cloneGrid(originBoard.grid);
    nextGrid[move.from.y][move.from.x] = null;
    nextGrid[move.to.y][move.to.x] = movingPiece;

    if (move.castling === 'K') {
      nextGrid[move.from.y][5] = { ...nextGrid[move.from.y][7], hasMoved: true };
      nextGrid[move.from.y][7] = null;
    } else if (move.castling === 'Q') {
      nextGrid[move.from.y][3] = { ...nextGrid[move.from.y][0], hasMoved: true };
      nextGrid[move.from.y][0] = null;
    }

    const ns = nextSlot(originBoard.t, move.color);
    const newBoard = new Board(originBoard.l, ns.t, ns.color, nextGrid, true);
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
        const pMoves = generatePieceMovesFromBoard(mv, b, x, y, false);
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

// Simulates passing the turn to detect threats against activePlayer's Kings,
// mapping simulated board keys back to real keys in `mv` so check lasers render cleanly.
export function getCurrentThreats(mv) {
  const oppColor = mv.activePlayer === 'w' ? 'b' : 'w';
  const sim = mv.clone();
  const simKeyToRealKey = new Map();

  for (const b of sim.getPlayableBoards(mv.activePlayer)) {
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

// Bounded recursive moveset solver for both White and Black (including softmate escapes)
export function hasAnyLegalMoveset(mv, nodeBudget = 3200) {
  let nodes = 0;

  function dfs(curMv, depth) {
    if (++nodes > nodeBudget) return true;
    if (depth > 0 && curMv.hasPresentShifted()) {
      return getPostSubmitViolations(curMv).length === 0;
    }

    const present = curMv.getPresentInfo();
    const playable = curMv.getPlayableBoards(curMv.activePlayer);
    if (playable.length === 0) return false;

    const presentBoards = playable.filter((b) => b.col === present.col);
    const targetBoard = presentBoards[0] || playable[0];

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

    // Softmate escape & parallel reinforcement: check if ANY other playable board
    // (same present column or future) can branch backward before present.col OR jump onto targetBoard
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
