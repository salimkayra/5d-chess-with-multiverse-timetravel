/* ============================================================================
 * 8-Bit 5D Chess — Application Controller, Input & HUD Orchestration
 * ============================================================================ */

import { AI_TIER_NAMES, BOARD_PX, PIECE_NAMES } from './constants.js';
import { computeAIMoveset } from './ai.js';
import { SFX } from './audio.js';
import {
  Multiverse,
  applyMoveToMultiverse,
  formatTimeline,
  generatePieceMovesFromBoard,
  getCurrentThreats,
  getPostSubmitViolations,
  hasAnyLegalMoveset,
  squareName
} from './engine.js';
import { MultiverseRenderer } from './renderer.js';
import { GUIDED_LESSONS, PUZZLES, TUTORIAL_PAGES } from './scenarios.js';
import { SPRITE_CACHE, buildSprites } from './sprites.js';

const APP = {
  mode: '2p', // '2p' | 'ai' | 'puzzle' | 'lesson'
  aiLevel: 2,
  aiColor: 'b',
  puzzleIndex: 0,
  lessonIndex: 0,
  aiBusy: false,
  gameOver: false,

  // Pass-and-Play & UX Toggles
  autoSubmit: true,
  flipForBlack: false,
  showArrows: true,

  // Multiverse & Dual Undo Stacks
  turnHistory: [],
  turnStartMv: null,
  stagedHistory: [],
  mv: null,

  // Active Selection & Threats
  selected: null,
  hoveredMove: null,
  pendingPromoMove: null,
  currentThreats: [],
  postViolations: [],

  // Managed timers
  timers: [],
  autoSubmitScheduled: false,

  // Smooth Camera State
  camX: 80,
  camY: 0,
  zoom: 1.25,
  targetCamX: 80,
  targetCamY: 0,
  targetZoom: 1.25,
  isDragging: false,
  dragMoved: false,
  dragStartX: 0,
  dragStartY: 0,
  camStartX: 0,
  camStartY: 0,
  pinchDist: null,

  stars: []
};

for (let i = 0; i < 120; i++) {
  APP.stars.push({
    x: (Math.random() - 0.2) * 3400,
    y: (Math.random() - 0.5) * 2600,
    size: Math.random() > 0.8 ? 3 : 2,
    color: ['#1e293b', '#334155', '#38bdf8', '#818cf8', '#f472b6'][i % 5]
  });
}

let renderer = null;

function scheduleTimer(fn, delayMs) {
  const id = setTimeout(() => {
    APP.timers = APP.timers.filter((t) => t !== id);
    fn();
  }, delayMs);
  APP.timers.push(id);
  return id;
}

function clearAllTimers() {
  for (const id of APP.timers) clearTimeout(id);
  APP.timers = [];
  APP.autoSubmitScheduled = false;
  APP.aiBusy = false;
  document.getElementById('aiThinkingOverlay').classList.add('hidden');
}

function isHumanTurn() {
  if (!APP.mv || APP.gameOver || APP.pendingPromoMove || APP.autoSubmitScheduled) return false;
  if (APP.mode === '2p') return true;
  if (APP.mode === 'ai') return APP.mv.activePlayer !== APP.aiColor && !APP.aiBusy;
  if (APP.mode === 'puzzle' || APP.mode === 'lesson') return APP.mv.activePlayer === 'w';
  return true;
}

function isBoardFlipped() {
  return APP.flipForBlack && APP.mode === '2p' && Boolean(APP.mv) && APP.mv.activePlayer === 'b';
}

function canSubmitCurrentTurn() {
  if (!APP.mv || APP.gameOver) return false;
  if (APP.stagedHistory.length === 0) return false;
  if (!APP.mv.hasPresentShifted()) return false;
  return getPostSubmitViolations(APP.mv).length === 0;
}

function showTurnHandoffToast(nextColor, present) {
  const toast = document.getElementById('turnHandoffToast');
  const kCanvas = document.getElementById('toastKingSprite');
  const kCtx = kCanvas.getContext('2d');
  kCtx.clearRect(0, 0, 16, 16);
  kCtx.imageSmoothingEnabled = false;
  kCtx.drawImage(SPRITE_CACHE[nextColor + 'K'], 0, 0);

  const titleEl = document.getElementById('toastTitle');
  const subEl = document.getElementById('toastSubtitle');

  if (APP.mode === '2p') {
    titleEl.textContent = nextColor === 'w' ? "P1: WHITE'S TURN" : "P2: BLACK'S TURN";
  } else {
    titleEl.textContent = nextColor === 'w' ? "WHITE'S TURN" : "BLACK'S TURN";
  }
  titleEl.className =
    nextColor === 'w'
      ? 'font-pixel text-[10px] sm:text-xs text-amber-300'
      : 'font-pixel text-[10px] sm:text-xs text-cyan-300';
  toast.className = `pointer-events-none absolute top-4 left-1/2 -translate-x-1/2 z-30 retro-panel px-4 py-2 border-2 handoff-toast-anim ${
    nextColor === 'w' ? 'border-amber-400' : 'border-cyan-400'
  }`;
  subEl.textContent = `Present at T${present.t}-${present.color.toUpperCase()}`;

  toast.classList.remove('hidden');
  void toast.offsetWidth;
  toast.classList.add('handoff-toast-anim');
}

function refreshThreatAndHUDState() {
  if (!APP.mv) return;
  APP.postViolations = APP.stagedHistory.length > 0 ? getPostSubmitViolations(APP.mv) : [];
  APP.currentThreats = getCurrentThreats(APP.mv);

  const present = APP.mv.getPresentInfo();
  const { minActiveL, maxActiveL } = APP.mv.getActiveBounds();
  const remainingPlayable = APP.mv.getPlayableBoards(APP.mv.activePlayer).length;
  const isWhite = APP.mv.activePlayer === 'w';

  const modeBadge = document.getElementById('hudModeBadge');
  if (APP.mode === '2p') {
    modeBadge.textContent = '2P PASS & PLAY';
    modeBadge.className = 'px-1.5 py-0.5 rounded bg-emerald-900/90 border border-emerald-400 text-emerald-200 font-bold';
  } else if (APP.mode === 'ai') {
    modeBadge.textContent = `VS AI LV.${APP.aiLevel}`;
    modeBadge.className = 'px-1.5 py-0.5 rounded bg-indigo-900/90 border border-indigo-400 text-indigo-200 font-bold';
  } else if (APP.mode === 'lesson') {
    modeBadge.textContent = `LESSON ${APP.lessonIndex + 1}/${GUIDED_LESSONS.length}`;
    modeBadge.className = 'px-1.5 py-0.5 rounded bg-amber-900/90 border border-amber-400 text-amber-200 font-bold';
  } else {
    modeBadge.textContent = `PUZZLE #${APP.puzzleIndex + 1}`;
    modeBadge.className = 'px-1.5 py-0.5 rounded bg-fuchsia-900/90 border border-fuchsia-400 text-fuchsia-200 font-bold';
  }

  document.getElementById('hudBoundsText').textContent =
    `ACTIVE: [${formatTimeline(minActiveL)}..${formatTimeline(maxActiveL)}]`;
  document.getElementById('hudPlayableCount').textContent = `PLAYABLE: ${remainingPlayable}`;

  const bannerBox = document.getElementById('turnBannerBox');
  const swatch = document.getElementById('turnSwatch');
  const bannerText = document.getElementById('hudTurnBannerText');

  if (isWhite) {
    bannerBox.className =
      'flex items-center gap-2 sm:gap-3 px-3 py-1.5 rounded-lg border-2 bg-amber-950/75 border-amber-400 transition-colors duration-200';
    swatch.className = 'w-3.5 h-3.5 rounded-sm bg-amber-100 border-2 border-amber-500 inline-block shrink-0';
    bannerText.className = 'font-pixel text-[9px] sm:text-[11px] text-amber-200 tracking-wide';
    bannerText.textContent = APP.mode === '2p' ? 'P1: WHITE TO MOVE' : "WHITE'S TURN";
  } else {
    bannerBox.className =
      'flex items-center gap-2 sm:gap-3 px-3 py-1.5 rounded-lg border-2 bg-cyan-950/80 border-cyan-400 transition-colors duration-200';
    swatch.className = 'w-3.5 h-3.5 rounded-sm bg-indigo-950 border-2 border-cyan-400 inline-block shrink-0';
    bannerText.className = 'font-pixel text-[9px] sm:text-[11px] text-cyan-200 tracking-wide';
    bannerText.textContent =
      APP.mode === '2p'
        ? 'P2: BLACK TO MOVE'
        : APP.mode === 'ai' && APP.aiColor === 'b'
          ? 'AI: BLACK THINKING'
          : "BLACK'S TURN";
  }

  document.getElementById('hudPresentText').textContent = `T${present.t}-${present.color.toUpperCase()}`;

  const stagedCount = APP.stagedHistory.length;
  document.getElementById('stagedCountBadge').textContent = `STAGED: ${stagedCount}`;
  document.getElementById('btnUndoStaged').disabled = stagedCount === 0 || APP.aiBusy || APP.autoSubmitScheduled;
  document.getElementById('btnResetStaged').disabled = stagedCount === 0 || APP.aiBusy || APP.autoSubmitScheduled;
  document.getElementById('btnUndoTurn').disabled = APP.turnHistory.length === 0;

  const legalSubmit = canSubmitCurrentTurn();
  const submitBtn = document.getElementById('btnSubmitTurn');
  const statusBadge = document.getElementById('statusBadge');
  const statusMsg = document.getElementById('statusMessage');

  submitBtn.classList.remove('btn-submit-ready');

  if (APP.gameOver) {
    submitBtn.disabled = true;
    return;
  }

  const actorLabel = APP.mode === '2p' ? (isWhite ? 'P1 White' : 'P2 Black') : isWhite ? 'White' : 'Black';

  if (APP.postViolations.length > 0) {
    submitBtn.disabled = true;
    statusBadge.className =
      'px-2 py-0.5 rounded font-pixel text-[8px] sm:text-[9px] bg-rose-950 text-rose-300 border border-rose-400 shrink-0';
    statusBadge.textContent = 'ILLEGAL CHECK!';
    const past = APP.postViolations.some((v) => v.isPastKing);
    statusMsg.textContent = past
      ? `Blocked: ${actorLabel}'s PAST KING is capturable across time (see crimson laser)! Click UNDO STAGED [Z].`
      : `Blocked: ${actorLabel}'s King is left in check (see crimson laser)! Click UNDO STAGED [Z].`;
  } else if (legalSubmit) {
    submitBtn.disabled = APP.aiBusy || APP.autoSubmitScheduled;
    submitBtn.classList.add('btn-submit-ready');
    statusBadge.className =
      'px-2 py-0.5 rounded font-pixel text-[8px] sm:text-[9px] bg-emerald-950 text-emerald-300 border border-emerald-400 shrink-0';
    statusBadge.textContent = 'READY TO SUBMIT';
    statusMsg.textContent =
      remainingPlayable > 0
        ? `Present shifted! Press SUBMIT TURN [Space]—or play optional moves on ${remainingPlayable} remaining board(s).`
        : 'Present shifted! Press SUBMIT TURN [Space] to hand off the turn.';
  } else if (APP.currentThreats.length > 0) {
    submitBtn.disabled = true;
    statusBadge.className =
      'px-2 py-0.5 rounded font-pixel text-[8px] sm:text-[9px] bg-rose-950 text-rose-300 border border-rose-400 shrink-0';
    statusBadge.textContent = 'IN CHECK!';
    const past = APP.currentThreats.some((v) => v.isPastKing);
    statusMsg.textContent = past
      ? `${actorLabel}'s Past King is under 4D attack! Capture attacker, block ray, or rewind The Present!`
      : `${actorLabel} is in check! Protect your King and shift The Present from T${present.t}-${present.color.toUpperCase()}.`;
  } else {
    submitBtn.disabled = true;
    statusBadge.className = isWhite
      ? 'px-2 py-0.5 rounded font-pixel text-[8px] sm:text-[9px] bg-amber-950 text-amber-300 border border-amber-400 shrink-0'
      : 'px-2 py-0.5 rounded font-pixel text-[8px] sm:text-[9px] bg-cyan-950 text-cyan-300 border border-cyan-400 shrink-0';
    statusBadge.textContent = isWhite ? 'WHITE MOVE' : 'BLACK MOVE';
    statusMsg.textContent = `${actorLabel}: Select a piece on a playable board at T${present.t}-${present.color.toUpperCase()} (${remainingPlayable} playable).`;
  }
}

function updateSelectionOverlay() {
  const card = document.getElementById('selectionCard');
  const jumpWrap = document.getElementById('jumpTargetsContainer');
  const jumpList = document.getElementById('jumpTargetsList');

  if (!APP.selected || !APP.mv) {
    card.classList.add('hidden');
    APP.hoveredMove = null;
    return;
  }

  const b = APP.mv.boards.get(APP.selected.key);
  const p = b ? b.grid[APP.selected.y][APP.selected.x] : null;
  if (!b || !p) {
    APP.selected = null;
    card.classList.add('hidden');
    return;
  }

  card.classList.remove('hidden');
  const spCanvas = document.getElementById('selectedSpriteCanvas');
  const sCtx = spCanvas.getContext('2d');
  sCtx.clearRect(0, 0, 16, 16);
  sCtx.imageSmoothingEnabled = false;
  sCtx.drawImage(SPRITE_CACHE[p.color + p.type], 0, 0);

  const pTitle = document.getElementById('selectedPieceTitle');
  pTitle.textContent = `${p.color === 'w' ? 'WHITE' : 'BLACK'} ${PIECE_NAMES[p.type]}`;
  pTitle.className = p.color === 'w' ? 'font-pixel text-[9px] text-amber-300' : 'font-pixel text-[9px] text-cyan-300';

  document.getElementById('selectedPieceCoords').textContent =
    `${formatTimeline(b.l)} • T${b.t}-${b.color.toUpperCase()} • ${squareName(APP.selected.x, APP.selected.y)}`;

  const spatialCnt = APP.selected.moves.filter((m) => m.isSpatial).length;
  const parallelCnt = APP.selected.moves.filter((m) => m.isParallel).length;
  const branchCnt = APP.selected.moves.filter((m) => m.isBranch).length;
  document.getElementById('selectedMoveSummary').textContent =
    `Spatial: ${spatialCnt} | Parallel: ${parallelCnt} | Time: ${branchCnt}`;

  const jumpMoves = APP.selected.moves.filter((m) => !m.isSpatial);
  jumpList.innerHTML = '';
  if (jumpMoves.length > 0) {
    jumpWrap.classList.remove('hidden');
    jumpMoves.forEach((jm) => {
      const btn = document.createElement('button');
      const tag = jm.isBranch ? 'BRANCH' : 'PARALLEL';
      const cap = jm.captured ? `x${jm.captured}` : '';
      btn.className = jm.isBranch
        ? 'px-1.5 py-0.5 rounded text-xs bg-fuchsia-950 hover:bg-fuchsia-800 text-fuchsia-200 border border-fuchsia-500 cursor-pointer'
        : 'px-1.5 py-0.5 rounded text-xs bg-cyan-950 hover:bg-cyan-800 text-cyan-200 border border-cyan-500 cursor-pointer';
      btn.textContent = `${formatTimeline(jm.to.l)} T${jm.to.t}-${jm.to.color.toUpperCase()} ${squareName(jm.to.x, jm.to.y)}${cap} [${tag}]`;
      btn.onmouseenter = () => {
        APP.hoveredMove = jm;
      };
      btn.onmouseleave = () => {
        APP.hoveredMove = null;
      };
      btn.onclick = () => {
        if (!isHumanTurn()) return;
        APP.hoveredMove = null;
        handleMoveChoice(jm);
      };
      jumpList.appendChild(btn);
    });
  } else {
    jumpWrap.classList.add('hidden');
  }
}

function selectSquareOnBoard(board, x, y) {
  if (!isHumanTurn()) return;

  if (APP.selected) {
    const chosen = APP.selected.moves.find((m) => m.to.key === board.key && m.to.x === x && m.to.y === y);
    if (chosen) {
      handleMoveChoice(chosen);
      return;
    }
  }

  if (board.isPlayable && board.color === APP.mv.activePlayer) {
    const p = board.grid[y][x];
    if (p && p.color === APP.mv.activePlayer) {
      if (APP.selected && APP.selected.key === board.key && APP.selected.x === x && APP.selected.y === y) {
        APP.selected = null;
      } else {
        const moves = generatePieceMovesFromBoard(APP.mv, board, x, y);
        APP.selected = {
          l: board.l,
          t: board.t,
          color: board.color,
          x,
          y,
          key: board.key,
          moves
        };
        SFX.play('select');
      }
      updateSelectionOverlay();
      return;
    }
  }

  APP.selected = null;
  updateSelectionOverlay();
}

function openPromotionPicker(move) {
  APP.pendingPromoMove = move;
  const modal = document.getElementById('promotionModal');
  const header = document.getElementById('promotionHeader');
  header.textContent = `PROMOTE ${move.color === 'w' ? 'WHITE' : 'BLACK'} PAWN`;
  header.className = move.color === 'w' ? 'font-pixel text-xs text-amber-300 mb-3' : 'font-pixel text-xs text-cyan-300 mb-3';

  const choices = document.getElementById('promotionChoices');
  choices.innerHTML = '';
  ['Q', 'R', 'B', 'N'].forEach((type) => {
    const btn = document.createElement('button');
    btn.className = 'retro-btn bg-slate-800 hover:bg-indigo-900 border-amber-400 p-2 flex flex-col items-center gap-1';
    const c = document.createElement('canvas');
    c.width = 16;
    c.height = 16;
    c.className = 'w-10 h-10 pixelated';
    const cCtx = c.getContext('2d');
    cCtx.imageSmoothingEnabled = false;
    cCtx.drawImage(SPRITE_CACHE[move.color + type], 0, 0);
    const lbl = document.createElement('span');
    lbl.className = 'font-pixel text-[8px] text-slate-200';
    lbl.textContent = PIECE_NAMES[type];
    btn.appendChild(c);
    btn.appendChild(lbl);
    btn.onclick = () => {
      modal.classList.add('hidden');
      const finalized = { ...APP.pendingPromoMove, promotion: type, needsPromo: false };
      APP.pendingPromoMove = null;
      executeStagedMove(finalized);
    };
    choices.appendChild(btn);
  });
  modal.classList.remove('hidden');
}

function handleMoveChoice(move) {
  if (move.needsPromo) {
    openPromotionPicker(move);
    return;
  }
  executeStagedMove(move);
}

function executeStagedMove(move) {
  APP.stagedHistory.push(APP.mv.clone());
  applyMoveToMultiverse(APP.mv, move, true);
  APP.selected = null;
  APP.hoveredMove = null;
  updateSelectionOverlay();

  if (move.isBranch) SFX.play('branch');
  else if (move.isParallel) SFX.play('jump');
  else if (move.captured) SFX.play('capture');
  else SFX.play('move');

  refreshThreatAndHUDState();

  if (APP.postViolations.length > 0) {
    SFX.play('check');
    return;
  }

  const remainingPlayable = APP.mv.getPlayableBoards(APP.mv.activePlayer).length;
  if (APP.autoSubmit && canSubmitCurrentTurn() && remainingPlayable === 0) {
    APP.autoSubmitScheduled = true;
    refreshThreatAndHUDState();
    scheduleTimer(() => {
      APP.autoSubmitScheduled = false;
      commitSubmitTurn();
    }, 160);
  }
}

function undoStagedMove() {
  if (APP.stagedHistory.length === 0) return;
  clearAllTimers();
  APP.mv = APP.stagedHistory.pop();
  APP.selected = null;
  APP.hoveredMove = null;
  updateSelectionOverlay();
  SFX.play('undo');
  refreshThreatAndHUDState();
}

function resetTurnStaging() {
  if (APP.stagedHistory.length === 0) return;
  clearAllTimers();
  APP.mv = APP.turnStartMv.clone();
  APP.stagedHistory = [];
  APP.selected = null;
  APP.hoveredMove = null;
  updateSelectionOverlay();
  SFX.play('undo');
  refreshThreatAndHUDState();
}

function undoPreviousCommittedTurn() {
  if (APP.turnHistory.length === 0) return;
  clearAllTimers();
  APP.gameOver = false;
  document.getElementById('gameOverModal').classList.add('hidden');

  if (APP.mode === 'ai') {
    const humanColor = APP.aiColor === 'w' ? 'b' : 'w';
    let restored = APP.turnHistory.pop();
    while (restored && restored.activePlayer !== humanColor && APP.turnHistory.length > 0) {
      restored = APP.turnHistory.pop();
    }
    if (restored) {
      APP.mv = restored.clone();
      APP.turnStartMv = restored.clone();
    }
  } else {
    const restored = APP.turnHistory.pop();
    APP.mv = restored.clone();
    APP.turnStartMv = restored.clone();
  }

  APP.stagedHistory = [];
  APP.selected = null;
  APP.hoveredMove = null;
  updateSelectionOverlay();
  SFX.play('undo');
  refreshThreatAndHUDState();
  renderer.focusCameraOnPresent(false, false);
}

function showGameOver(badgeText, titleText, descText, hasNextScenario = false) {
  APP.gameOver = true;
  document.getElementById('gameOverBadge').textContent = badgeText;
  document.getElementById('gameOverTitle').textContent = titleText;
  document.getElementById('gameOverDesc').textContent = descText;
  const nextBtn = document.getElementById('btnNextScenario');
  if (hasNextScenario) nextBtn.classList.remove('hidden');
  else nextBtn.classList.add('hidden');
  document.getElementById('gameOverModal').classList.remove('hidden');
  refreshThreatAndHUDState();
}

function commitSubmitTurn() {
  if (!canSubmitCurrentTurn()) {
    SFX.play('error');
    refreshThreatAndHUDState();
    return;
  }

  const preCommitSnapshot = APP.turnStartMv.clone();
  APP.turnHistory.push(preCommitSnapshot);
  if (APP.turnHistory.length > 60) APP.turnHistory.shift();

  APP.mv.moveArrows.forEach((a) => {
    a.staged = false;
  });
  if (APP.mv.moveArrows.length > 10) {
    APP.mv.moveArrows = APP.mv.moveArrows.slice(-10);
  }

  APP.mv.activePlayer = APP.mv.activePlayer === 'w' ? 'b' : 'w';
  APP.turnStartMv = APP.mv.clone();
  APP.stagedHistory = [];
  APP.selected = null;
  APP.hoveredMove = null;
  updateSelectionOverlay();
  SFX.play('submit');

  if (APP.mode === 'lesson') {
    const lesson = GUIDED_LESSONS[APP.lessonIndex];
    if (lesson && lesson.checkSuccess(preCommitSnapshot, APP.mv)) {
      SFX.play('win');
      const hasNext = APP.lessonIndex < GUIDED_LESSONS.length - 1;
      showGameOver(
        `LESSON ${APP.lessonIndex + 1} COMPLETE!`,
        hasNext ? 'GREAT 4D MOVE!' : 'TUTORIAL GRADUATED!',
        hasNext
          ? 'You nailed this multiverse mechanic! Ready for the next guided lesson?'
          : 'You mastered spatial moves, timeline branching, and past-King chrono snipes! Ready for 2P Pass & Play or Puzzles!',
        hasNext
      );
      return;
    }
    APP.turnHistory.pop();
    APP.mv = preCommitSnapshot.clone();
    APP.turnStartMv = APP.mv.clone();
    refreshThreatAndHUDState();
    document.getElementById('statusBadge').textContent = 'TRY LESSON GOAL';
    document.getElementById('statusMessage').textContent =
      'Legal move, but try completing the specific lesson objective above (or click SHOW HINT)!';
    return;
  }

  refreshThreatAndHUDState();

  const hasLegal = hasAnyLegalMoveset(APP.mv);
  if (!hasLegal) {
    const inCheck = APP.currentThreats.length > 0;
    const winnerColor = APP.mv.activePlayer === 'w' ? 'b' : 'w';
    const winnerLabel =
      APP.mode === '2p'
        ? winnerColor === 'w'
          ? 'P1 WHITE'
          : 'P2 BLACK'
        : winnerColor === 'w'
          ? 'WHITE'
          : 'BLACK';
    SFX.play('win');

    if (APP.mode === 'puzzle') {
      showGameOver(
        'PUZZLE SOLVED!',
        '5D CHECKMATE DELIVERED!',
        'Spot-on 4D calculation! Black has zero legal movesets across the entire multiverse.',
        APP.puzzleIndex < PUZZLES.length - 1
      );
    } else if (inCheck) {
      showGameOver(
        '5D MULTIVERSE CHECKMATE',
        `${winnerLabel} WINS!`,
        `${APP.mv.activePlayer === 'w' ? 'White' : 'Black'} has zero legal movesets that protect all past and present Kings.`
      );
    } else {
      showGameOver(
        'MULTIVERSE STALEMATE',
        'DRAW BY STALEMATE',
        'Zero legal movesets remain, and no past or present Kings are currently threatened.'
      );
    }
    return;
  }

  if (APP.mode === 'puzzle' && APP.mv.activePlayer === 'b') {
    SFX.play('error');
    APP.turnHistory.pop();
    APP.mv = preCommitSnapshot.clone();
    APP.turnStartMv = APP.mv.clone();
    refreshThreatAndHUDState();
    const statusBadge = document.getElementById('statusBadge');
    statusBadge.className =
      'px-2 py-0.5 rounded font-pixel text-[8px] sm:text-[9px] bg-amber-950 text-amber-300 border border-amber-400 shrink-0';
    statusBadge.textContent = 'NOT MATE YET!';
    document.getElementById('statusMessage').textContent =
      'Black survived with a legal defense! Try a sharper 4D vector (or click SHOW HINT).';
    return;
  }

  if (APP.currentThreats.length > 0) {
    SFX.play('check');
  }

  const present = APP.mv.getPresentInfo();
  showTurnHandoffToast(APP.mv.activePlayer, present);
  renderer.focusCameraOnPresent(false, false);

  if (APP.mode === 'ai' && APP.mv.activePlayer === APP.aiColor) {
    runAITurn();
  }
}

function runAITurn() {
  if (APP.mode !== 'ai' || APP.mv.activePlayer !== APP.aiColor || APP.gameOver) return;
  APP.aiBusy = true;
  refreshThreatAndHUDState();

  const overlay = document.getElementById('aiThinkingOverlay');
  document.getElementById('aiThinkingLabel').textContent =
    `LV.${APP.aiLevel} ${AI_TIER_NAMES[APP.aiLevel - 1]} COMPUTING...`;
  overlay.classList.remove('hidden');

  scheduleTimer(() => {
    if (APP.mode !== 'ai' || APP.gameOver) return;
    const aiMoves = computeAIMoveset(APP.mv, APP.aiLevel);
    if (!aiMoves || aiMoves.length === 0) {
      overlay.classList.add('hidden');
      APP.aiBusy = false;
      SFX.play('win');
      const humanWinner = APP.aiColor === 'w' ? 'BLACK' : 'WHITE';
      showGameOver(
        '5D MULTIVERSE CHECKMATE',
        `${humanWinner} DEFEATS THE AI!`,
        `Chrono-AI Lv.${APP.aiLevel} has zero legal movesets across the multiverse!`
      );
      return;
    }

    let idx = 0;
    function playNextAIMove() {
      if (APP.mode !== 'ai' || APP.gameOver) return;
      if (idx < aiMoves.length) {
        const m = aiMoves[idx++];
        APP.stagedHistory.push(APP.mv.clone());
        applyMoveToMultiverse(APP.mv, m, true);
        if (m.isBranch) SFX.play('branch');
        else if (m.isParallel) SFX.play('jump');
        else if (m.captured) SFX.play('capture');
        else SFX.play('move');
        refreshThreatAndHUDState();
        scheduleTimer(playNextAIMove, 340);
      } else {
        overlay.classList.add('hidden');
        APP.aiBusy = false;
        commitSubmitTurn();
      }
    }
    playNextAIMove();
  }, 260);
}

/* ============================================================================
 * Game Initializers (2P Default, vs AI, Guided Lessons, Puzzles)
 * ============================================================================ */

function resetMatchState() {
  clearAllTimers();
  APP.gameOver = false;
  APP.selected = null;
  APP.hoveredMove = null;
  APP.pendingPromoMove = null;
  APP.turnHistory = [];
  APP.stagedHistory = [];
}

function hideModals() {
  document.getElementById('menuModal').classList.add('hidden');
  document.getElementById('tutorialModal').classList.add('hidden');
  document.getElementById('promotionModal').classList.add('hidden');
  document.getElementById('gameOverModal').classList.add('hidden');
}

function start2PMatch(playSound = true) {
  resetMatchState();
  APP.mode = '2p';
  APP.mv = Multiverse.createStandard();
  APP.turnStartMv = APP.mv.clone();

  document.getElementById('scenarioBanner').classList.add('hidden');
  hideModals();

  updateSelectionOverlay();
  refreshThreatAndHUDState();
  renderer.setCameraImmediate(BOARD_PX / 2, 0, 1.28);
  if (playSound) SFX.play('submit');
}

function startAIMatch(aiLevel = 2) {
  resetMatchState();
  APP.mode = 'ai';
  APP.aiLevel = aiLevel;
  APP.mv = Multiverse.createStandard();
  APP.turnStartMv = APP.mv.clone();

  document.getElementById('scenarioBanner').classList.add('hidden');
  hideModals();

  updateSelectionOverlay();
  refreshThreatAndHUDState();
  renderer.setCameraImmediate(BOARD_PX / 2, 0, 1.28);
  SFX.play('submit');

  if (APP.mv.activePlayer === APP.aiColor) {
    runAITurn();
  }
}

function startPuzzle(index) {
  resetMatchState();
  APP.mode = 'puzzle';
  APP.puzzleIndex = index;

  const puz = PUZZLES[index];
  APP.mv = puz.build();
  APP.turnStartMv = APP.mv.clone();

  document.getElementById('scenarioTitle').textContent = puz.title;
  document.getElementById('scenarioGoal').textContent = puz.goal;
  const hintEl = document.getElementById('scenarioHintText');
  hintEl.textContent = `HINT: ${puz.hint}`;
  hintEl.classList.add('hidden');
  document.getElementById('scenarioBanner').classList.remove('hidden');
  hideModals();

  updateSelectionOverlay();
  refreshThreatAndHUDState();
  renderer.fitEntireMultiverse(true);
}

function startGuidedLesson(index) {
  resetMatchState();
  APP.mode = 'lesson';
  APP.lessonIndex = index;

  const les = GUIDED_LESSONS[index];
  APP.mv = les.build();
  APP.turnStartMv = APP.mv.clone();

  document.getElementById('scenarioTitle').textContent = les.title;
  document.getElementById('scenarioGoal').textContent = les.goal;
  const hintEl = document.getElementById('scenarioHintText');
  hintEl.textContent = `HINT: ${les.hint}`;
  hintEl.classList.add('hidden');
  document.getElementById('scenarioBanner').classList.remove('hidden');
  hideModals();

  updateSelectionOverlay();
  refreshThreatAndHUDState();
  renderer.fitEntireMultiverse(true);
}

function setTutorialTab(idx) {
  document.getElementById('tutorialContent').innerHTML = TUTORIAL_PAGES[idx];
  document.querySelectorAll('.tut-tab-btn').forEach((b, i) => {
    b.className =
      i === idx
        ? 'tut-tab-btn font-pixel text-[8px] px-2.5 py-2 rounded-t bg-amber-500 text-slate-950'
        : 'tut-tab-btn font-pixel text-[8px] px-2.5 py-2 rounded-t bg-slate-800 text-slate-300 hover:bg-slate-700';
  });
}

/* ============================================================================
 * Input Binding & Boot Sequence
 * ============================================================================ */

function bindCanvasEvents(canvas) {
  canvas.addEventListener('mousedown', (e) => {
    if (e.button !== 0) return;
    APP.isDragging = true;
    APP.dragMoved = false;
    APP.dragStartX = e.clientX;
    APP.dragStartY = e.clientY;
    APP.camStartX = APP.camX;
    APP.camStartY = APP.camY;
  });

  window.addEventListener('mousemove', (e) => {
    if (APP.isDragging) {
      const dx = e.clientX - APP.dragStartX;
      const dy = e.clientY - APP.dragStartY;
      if (Math.hypot(dx, dy) > 5) APP.dragMoved = true;
      APP.camX = APP.targetCamX = APP.camStartX - dx / APP.zoom;
      APP.camY = APP.targetCamY = APP.camStartY - dy / APP.zoom;
      return;
    }

    if (APP.selected && e.target === canvas) {
      const hit = renderer.findSquareAtScreenPos(e.clientX, e.clientY);
      if (hit) {
        APP.hoveredMove =
          APP.selected.moves.find((m) => m.to.key === hit.board.key && m.to.x === hit.x && m.to.y === hit.y) || null;
      } else {
        APP.hoveredMove = null;
      }
    }
  });

  window.addEventListener('mouseup', (e) => {
    if (!APP.isDragging) return;
    const wasClick = !APP.dragMoved && e.target === canvas;
    APP.isDragging = false;
    if (wasClick && e.button === 0) {
      const hit = renderer.findSquareAtScreenPos(e.clientX, e.clientY);
      if (hit) {
        selectSquareOnBoard(hit.board, hit.x, hit.y);
      } else {
        APP.selected = null;
        updateSelectionOverlay();
      }
    }
  });

  canvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      const rect = canvas.getBoundingClientRect();
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;
      const before = renderer.screenToWorld(sx, sy);
      const factor = e.deltaY < 0 ? 1.12 : 0.89;
      APP.zoom = APP.targetZoom = Math.max(0.32, Math.min(2.4, APP.zoom * factor));
      const after = renderer.screenToWorld(sx, sy);
      APP.camX = APP.targetCamX = APP.camX + (before.wx - after.wx);
      APP.camY = APP.targetCamY = APP.camY + (before.wy - after.wy);
    },
    { passive: false }
  );

  canvas.addEventListener(
    'touchstart',
    (e) => {
      if (e.touches.length === 1) {
        APP.isDragging = true;
        APP.dragMoved = false;
        APP.dragStartX = e.touches[0].clientX;
        APP.dragStartY = e.touches[0].clientY;
        APP.camStartX = APP.camX;
        APP.camStartY = APP.camY;
      } else if (e.touches.length === 2) {
        APP.isDragging = false;
        APP.pinchDist = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
      }
    },
    { passive: true }
  );

  canvas.addEventListener(
    'touchmove',
    (e) => {
      if (e.touches.length === 1 && APP.isDragging) {
        const dx = e.touches[0].clientX - APP.dragStartX;
        const dy = e.touches[0].clientY - APP.dragStartY;
        if (Math.hypot(dx, dy) > 7) APP.dragMoved = true;
        APP.camX = APP.targetCamX = APP.camStartX - dx / APP.zoom;
        APP.camY = APP.targetCamY = APP.camStartY - dy / APP.zoom;
      } else if (e.touches.length === 2 && APP.pinchDist) {
        const newDist = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
        const ratio = newDist / APP.pinchDist;
        APP.zoom = APP.targetZoom = Math.max(0.32, Math.min(2.4, APP.zoom * ratio));
        APP.pinchDist = newDist;
      }
    },
    { passive: true }
  );

  canvas.addEventListener('touchend', (e) => {
    if (APP.isDragging && !APP.dragMoved && e.changedTouches.length === 1) {
      const t = e.changedTouches[0];
      const hit = renderer.findSquareAtScreenPos(t.clientX, t.clientY);
      if (hit) selectSquareOnBoard(hit.board, hit.x, hit.y);
      else {
        APP.selected = null;
        updateSelectionOverlay();
      }
    }
    APP.isDragging = false;
    APP.pinchDist = null;
  });
}

function bindUIControls() {
  document.getElementById('btnAutoSubmit').onclick = function () {
    APP.autoSubmit = !APP.autoSubmit;
    this.textContent = APP.autoSubmit ? 'AUTO:ON' : 'AUTO:OFF';
    this.className = APP.autoSubmit
      ? 'retro-btn bg-emerald-900 text-emerald-200 border-emerald-500 px-2 py-1.5 text-[8px]'
      : 'retro-btn bg-slate-800 text-slate-300 border-slate-500 px-2 py-1.5 text-[8px]';
    SFX.play('select');
  };

  document.getElementById('btnFlipBlack').onclick = function () {
    APP.flipForBlack = !APP.flipForBlack;
    this.textContent = APP.flipForBlack ? 'FLIP B:ON' : 'FLIP B:OFF';
    this.className = APP.flipForBlack
      ? 'retro-btn bg-cyan-900 text-cyan-200 border-cyan-400 px-2 py-1.5 text-[8px]'
      : 'retro-btn bg-slate-800 text-slate-200 border-slate-500 px-2 py-1.5 text-[8px]';
    SFX.play('select');
  };

  document.getElementById('btnSound').onclick = function () {
    SFX.enabled = !SFX.enabled;
    this.textContent = SFX.enabled ? 'SFX:ON' : 'SFX:OFF';
    if (SFX.enabled) SFX.play('select');
  };

  document.getElementById('btnMenu').onclick = () => {
    document.getElementById('menuModal').classList.remove('hidden');
    SFX.play('select');
  };
  document.getElementById('btnCloseMenu').onclick = () => {
    document.getElementById('menuModal').classList.add('hidden');
  };

  document.getElementById('btnStart2P').onclick = () => start2PMatch(true);
  document.getElementById('btnQuickRematch2P').onclick = () => start2PMatch(true);

  document.getElementById('btnToggleHumanSide').onclick = function () {
    APP.aiColor = APP.aiColor === 'b' ? 'w' : 'b';
    this.textContent = APP.aiColor === 'b' ? 'PLAY AS: WHITE (P1)' : 'PLAY AS: BLACK (P2)';
    SFX.play('select');
  };

  document.querySelectorAll('.ai-level-btn').forEach((btn) => {
    btn.onclick = () => startAIMatch(parseInt(btn.dataset.aiLevel, 10));
  });

  document.querySelectorAll('.puzzle-start-btn').forEach((btn) => {
    btn.onclick = () => {
      SFX.play('jump');
      startPuzzle(parseInt(btn.dataset.puzzleIdx, 10));
    };
  });

  document.getElementById('btnScenarioHint').onclick = () => {
    document.getElementById('scenarioHintText').classList.toggle('hidden');
    SFX.play('select');
  };
  document.getElementById('btnExitScenario').onclick = () => start2PMatch(true);

  document.querySelectorAll('.tut-tab-btn').forEach((btn) => {
    btn.onclick = () => {
      SFX.play('select');
      setTutorialTab(parseInt(btn.dataset.tutTab, 10));
    };
  });
  document.getElementById('btnTutorial').onclick = () => {
    setTutorialTab(0);
    document.getElementById('tutorialModal').classList.remove('hidden');
    SFX.play('select');
  };
  document.getElementById('btnOpenGuideFromMenu').onclick = () => {
    document.getElementById('menuModal').classList.add('hidden');
    setTutorialTab(0);
    document.getElementById('tutorialModal').classList.remove('hidden');
    SFX.play('select');
  };
  document.getElementById('btnCloseTutorial').onclick = () => {
    document.getElementById('tutorialModal').classList.add('hidden');
  };
  document.getElementById('btnStartInteractiveTutorial').onclick = () => {
    SFX.play('jump');
    startGuidedLesson(0);
  };
  document.getElementById('btnStartGuidedFromModal').onclick = () => {
    SFX.play('jump');
    startGuidedLesson(0);
  };

  document.getElementById('btnCancelPromo').onclick = () => {
    APP.pendingPromoMove = null;
    document.getElementById('promotionModal').classList.add('hidden');
    SFX.play('undo');
  };

  document.getElementById('btnZoomIn').onclick = () => {
    APP.targetZoom = Math.min(2.4, APP.targetZoom * 1.22);
  };
  document.getElementById('btnZoomOut').onclick = () => {
    APP.targetZoom = Math.max(0.32, APP.targetZoom / 1.22);
  };
  document.getElementById('btnFitAll').onclick = () => renderer.fitEntireMultiverse(false);
  document.getElementById('btnFocusPresent').onclick = () => renderer.focusCameraOnPresent(false, true);
  document.getElementById('btnToggleArrows').onclick = function () {
    APP.showArrows = !APP.showArrows;
    this.textContent = APP.showArrows ? 'ARROWS:ON' : 'ARROWS:OFF';
  };
  document.getElementById('btnClearSel').onclick = () => {
    APP.selected = null;
    updateSelectionOverlay();
  };

  document.getElementById('btnUndoTurn').onclick = undoPreviousCommittedTurn;
  document.getElementById('btnUndoStaged').onclick = undoStagedMove;
  document.getElementById('btnResetStaged').onclick = resetTurnStaging;
  document.getElementById('btnSubmitTurn').onclick = () => {
    if (canSubmitCurrentTurn() && !APP.autoSubmitScheduled && !APP.aiBusy) {
      commitSubmitTurn();
    }
  };

  document.getElementById('btnGameOverInspect').onclick = () => {
    document.getElementById('gameOverModal').classList.add('hidden');
  };
  document.getElementById('btnGameOverMenu').onclick = () => {
    document.getElementById('gameOverModal').classList.add('hidden');
    document.getElementById('menuModal').classList.remove('hidden');
  };
  document.getElementById('btnNextScenario').onclick = () => {
    SFX.play('jump');
    if (APP.mode === 'lesson' && APP.lessonIndex < GUIDED_LESSONS.length - 1) {
      startGuidedLesson(APP.lessonIndex + 1);
    } else if (APP.mode === 'puzzle' && APP.puzzleIndex < PUZZLES.length - 1) {
      startPuzzle(APP.puzzleIndex + 1);
    }
  };

  window.addEventListener('keydown', (e) => {
    const anyModalOpen =
      !document.getElementById('menuModal').classList.contains('hidden') ||
      !document.getElementById('tutorialModal').classList.contains('hidden') ||
      !document.getElementById('promotionModal').classList.contains('hidden') ||
      !document.getElementById('gameOverModal').classList.contains('hidden');

    if (e.key === 'Escape') {
      if (APP.pendingPromoMove) {
        APP.pendingPromoMove = null;
        document.getElementById('promotionModal').classList.add('hidden');
        return;
      }
      document.getElementById('menuModal').classList.add('hidden');
      document.getElementById('tutorialModal').classList.add('hidden');
      APP.selected = null;
      updateSelectionOverlay();
      return;
    }

    if (anyModalOpen) return;

    const step = 54 / APP.zoom;
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
      APP.camX = APP.targetCamX -= step;
    } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
      APP.camX = APP.targetCamX += step;
    } else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
      APP.camY = APP.targetCamY -= step;
    } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
      APP.camY = APP.targetCamY += step;
    } else if (e.code === 'Space') {
      e.preventDefault();
      if (canSubmitCurrentTurn() && !APP.autoSubmitScheduled && !APP.aiBusy) {
        commitSubmitTurn();
      }
    } else if (e.key === 'z' || e.key === 'Z') {
      if (APP.stagedHistory.length > 0 && !APP.aiBusy && !APP.autoSubmitScheduled) {
        undoStagedMove();
      }
    }
  });
}

function boot() {
  const canvas = document.getElementById('multiverseCanvas');
  renderer = new MultiverseRenderer(canvas, APP, {
    isHumanTurn,
    canSubmitCurrentTurn,
    isBoardFlipped
  });

  buildSprites();
  renderer.resize();
  window.addEventListener('resize', () => renderer.resize());

  bindCanvasEvents(canvas);
  bindUIControls();

  setTutorialTab(0);
  start2PMatch(false);
  renderer.startLoop();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}
