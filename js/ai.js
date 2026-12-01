/* ============================================================================
 * 8-Bit 5D Chess — 5-Tier Chrono-AI Engine (Novice -> Multiverse Overlord)
 * ============================================================================ */

import { PIECE_VALUES } from './constants.js';
import {
  applyMoveToMultiverse,
  generatePieceMovesFromBoard,
  getCurrentThreats,
  getPostSubmitViolations,
  halfTurnOf,
  hasAnyLegalMoveset
} from './engine.js';

export function evaluateBoardPosition(board, aiColor) {
  let score = 0;
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      const p = board.grid[y][x];
      if (!p) continue;
      const base = PIECE_VALUES[p.type] || 0;
      const centerBonus = (3.5 - Math.abs(3.5 - x)) * 4 + (3.5 - Math.abs(3.5 - y)) * 4;
      const pawnAdvance = p.type === 'P' ? (p.color === 'w' ? (6 - y) * 8 : (y - 1) * 8) : 0;
      const val = base + centerBonus + pawnAdvance;
      score += p.color === aiColor ? val : -val;
    }
  }
  return score;
}

export function evaluateMultiverseForAI(mv, aiColor, level) {
  let total = 0;
  for (const chain of mv.timelines.values()) {
    if (chain.length === 0) continue;
    const tip = chain[chain.length - 1];
    const weight = mv.isTimelineActive(tip.l) ? 1.0 : 0.45;
    total += evaluateBoardPosition(tip, aiColor) * weight;
  }

  if (level >= 3) {
    const myBranches = aiColor === 'w' ? mv.maxWhiteL : Math.abs(mv.minBlackL);
    const oppBranches = aiColor === 'w' ? Math.abs(mv.minBlackL) : mv.maxWhiteL;
    if (myBranches > oppBranches + 1) {
      total -= (myBranches - (oppBranches + 1)) * 185;
    }
    const threatsDelivered = getCurrentThreats(mv);
    total += threatsDelivered.length * (level >= 4 ? 155 : 80);
  }
  return total;
}

export function scoreSingleAIMove(mv, move, aiColor, level) {
  if (level === 1) {
    return (move.isSpatial ? 35 : 0) + (move.captured ? 45 : 0) + Math.random() * 95;
  }

  let s = Math.random() * (level === 2 ? 42 : 12);
  if (move.captured) {
    s += (PIECE_VALUES[move.captured] || 100) * 1.18 - (PIECE_VALUES[move.pieceType] || 100) * 0.12;
  }
  if (move.promotion) s += 750;
  s += (3.5 - Math.abs(3.5 - move.to.x)) * 5 + (3.5 - Math.abs(3.5 - move.to.y)) * 5;

  if (move.isParallel) s += level >= 3 ? 38 : 20;
  if (move.isBranch) {
    const myBranches = aiColor === 'w' ? mv.maxWhiteL : Math.abs(mv.minBlackL);
    const oppBranches = aiColor === 'w' ? Math.abs(mv.minBlackL) : mv.maxWhiteL;
    if (move.captured && PIECE_VALUES[move.captured] >= 320) s += 145;
    else if (myBranches <= oppBranches) s += level >= 4 ? 28 : -10;
    else s -= 170;
  }

  if (level >= 4) {
    const sim = mv.clone();
    applyMoveToMultiverse(sim, move, true);
    if (getPostSubmitViolations(sim).length > 0) return -999999;

    const oppColor = aiColor === 'w' ? 'b' : 'w';
    const simCheck = sim.clone();
    simCheck.activePlayer = oppColor;
    const checks = getCurrentThreats(simCheck);
    if (checks.length > 0) {
      s += checks.some((c) => c.isPastKing) ? 310 : 135;
      if (level === 5 && sim.hasPresentShifted() && !hasAnyLegalMoveset(simCheck, 360)) {
        s += 120000;
      }
    }
  }

  return s;
}

export function computeAIMoveset(startMv, level) {
  const aiColor = startMv.activePlayer;
  const beamWidth = [2, 3, 4, 6, 9][level - 1] || 4;
  let candidates = [{ mv: startMv.clone(), moves: [] }];

  for (let step = 0; step < 8; step++) {
    const completed = [];
    const nextBeam = [];

    for (const cand of candidates) {
      if (cand.moves.length > 0 && cand.mv.hasPresentShifted()) {
        if (getPostSubmitViolations(cand.mv).length === 0) completed.push(cand);
        continue;
      }

      const present = cand.mv.getPresentInfo();
      const playable = cand.mv.getMovableBoards(aiColor);
      const requiredAtPresent = cand.mv
        .getRequiredMovableBoards(aiColor)
        .filter((b) => b.col === present.col);
      const presentBoards = playable.filter((b) => b.col === present.col);
      const targetBoard = requiredAtPresent[0] || presentBoards[0] || playable[0];
      if (!targetBoard) continue;

      const allMoves = [];
      for (let y = 0; y < 8; y++) {
        for (let x = 0; x < 8; x++) {
          const p = targetBoard.grid[y][x];
          if (p && p.color === aiColor) {
            allMoves.push(...generatePieceMovesFromBoard(cand.mv, targetBoard, x, y));
          }
        }
      }

      if (level >= 3) {
        for (const ob of playable.filter((b) => b !== targetBoard)) {
          for (let y = 0; y < 8; y++) {
            for (let x = 0; x < 8; x++) {
              const p = ob.grid[y][x];
              if (p && p.color === aiColor) {
                const oMoves = generatePieceMovesFromBoard(cand.mv, ob, x, y).filter(
                  (m) =>
                    (m.isBranch && halfTurnOf(m.to.t, m.to.color) < present.col) ||
                    (m.isParallel && m.to.key === targetBoard.key)
                );
                allMoves.push(...oMoves);
              }
            }
          }
        }
      }

      const scored = [];
      for (const m of allMoves) {
        const sim = cand.mv.clone();
        applyMoveToMultiverse(sim, m, true);
        if (getPostSubmitViolations(sim).length > 0) continue;
        scored.push({
          mv: sim,
          moves: [...cand.moves, m],
          heuristic: scoreSingleAIMove(cand.mv, m, aiColor, level)
        });
      }

      scored.sort((a, b) => b.heuristic - a.heuristic);
      nextBeam.push(...scored.slice(0, beamWidth));
    }

    if (completed.length > 0 && nextBeam.length === 0) {
      candidates = completed;
      break;
    }
    nextBeam.sort((a, b) => b.heuristic - a.heuristic);
    candidates = [...completed, ...nextBeam.slice(0, beamWidth)];
    if (candidates.length > 0 && candidates.every((c) => c.moves.length > 0 && c.mv.hasPresentShifted())) {
      break;
    }
  }

  const validFinished = candidates.filter(
    (c) => c.moves.length > 0 && c.mv.hasPresentShifted() && getPostSubmitViolations(c.mv).length === 0
  );
  if (validFinished.length === 0) return null;

  let best = validFinished[0];
  let bestEval = -Infinity;
  for (const fin of validFinished) {
    const evalMv = fin.mv.clone();
    evalMv.activePlayer = aiColor === 'w' ? 'b' : 'w';
    const v =
      (level === 1 ? Math.random() * 100 : evaluateMultiverseForAI(evalMv, aiColor, level)) +
      (fin.heuristic || 0) * 0.35;
    if (v > bestEval) {
      bestEval = v;
      best = fin;
    }
  }
  return best.moves;
}
