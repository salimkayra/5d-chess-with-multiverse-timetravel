/* ============================================================================
 * 8-Bit 5D Chess — Application Controller, Themes, Social, Multiplayer & HUD
 * ============================================================================ */

import {
  AI_TIER_NAMES,
  BOARD_PX,
  CLASSIC_MOVEMENT_HINTS,
  GAME_VARIANTS,
  PIECE_MOVEMENT_HINTS,
  PIECE_NAMES
} from './constants.js';
import { AccountManager } from './accounts.js';
import {
  forceFlipTurn,
  mirrorPlayableBoards,
  paintSquareOnBoard,
  promoteAllPawns,
  shufflePlayableBoards,
  spawnChaosTimeline,
  summonFairyArmy,
  thanosSnap
} from './admin_tools.js';
import { computeAIMoveset } from './ai.js';
import { SFX } from './audio.js';
import { AI_RATINGS, RANK_TIERS, getRankProgress } from './ranking.js';
import {
  Multiverse,
  applyMoveToMultiverse,
  deserializeMultiverse,
  formatMoveNotation,
  formatTimeline,
  generatePieceMovesFromBoard,
  getCurrentThreats,
  getPostSubmitViolations,
  hasAnyLegalMoveset,
  serializeMultiverse,
  squareName
} from './engine.js';
import {
  MultiplayerClient,
  buildTurnShareUrl,
  decodeTurnToken,
  parseTurnFromHash
} from './multiplayer.js';
import {
  ALL_OPENINGS,
  CHESS_OPENINGS,
  OPENING_CATEGORIES,
  OPENING_CHEATSHEET_RULES,
  SECRET_CATEGORY,
  SECRET_OPENINGS,
  SECRET_UNLOCK_CODE,
  SECRET_UNLOCK_STORAGE_KEY,
  buildMovesPositionAtPly,
  buildOpeningPositionAtPly,
  detectOpeningFromUciSequence,
  extractUciHistoryFromMoveLog,
  filterOpenings,
  findOpeningById,
  formatOpeningLine,
  getCounterForOpening,
  getVisibleOpenings
} from './openings.js';
import { MultiverseRenderer } from './renderer.js';
import { StackRenderer3D } from './renderer3d.js';
import { GUIDED_LESSONS, PUZZLES, TUTORIAL_PAGES } from './scenarios.js';
import {
  SocialManager,
  buildChallengeShareUrl,
  parseChallengeFromHash
} from './social.js';
import { buildSprites, drawSpriteToCanvas, getSprite } from './sprites.js';
import { DEFAULT_THEME, THEME_ORDER, getTheme } from './themes.js';

const THEME_STORAGE_KEY = '5d_chess_theme_v1';
const COUNTERS_ENABLED_STORAGE_KEY = '5d_chess_counters_enabled_v1';

const APP = {
  mode: '2p', // '2p' | 'ai' | 'mp' | 'puzzle' | 'lesson'
  variant: 'standard', // 'classic' | 'standard' | 'fairy' | 'branched'
  last5DVariant: 'standard',
  theme: DEFAULT_THEME, // '8bit' | 'realistic' | 'sketch'
  viewMode: 'grid2d', // 'grid2d' | 'history' | 'parallel' | 'stack3d'
  aiLevel: 2,
  aiColor: 'b',
  puzzleIndex: 0,
  lessonIndex: 0,
  aiBusy: false,
  gameOver: false,

  // Player names & friend opponent tracking
  playerNames: { w: 'P1 White', b: 'P2 Black' },
  opponentFriendCode: null,

  // Pass-and-Play & UX Toggles
  autoSubmit: true,
  flipForBlack: false,
  privacyCurtain: false,
  rated2P: false,
  showArrows: true,

  // Admin Game Sandbox ("God Panel") state
  adminSandbox: {
    godMode: false,
    paintMode: false,
    paintColor: 'w',
    paintPiece: 'D',
    aiVsAi: false,
    aiVsAiLevel: 3,
    chaosUsedThisMatch: false
  },

  // Optional Match Clocks (in seconds)
  clockMinutes: 0,
  clockSec: { w: 0, b: 0 },
  clockIntervalId: null,

  // Multiverse & Dual Undo Stacks
  turnHistory: [],
  turnStartMv: null,
  stagedHistory: [],
  stagedNotations: [],
  mv: null,

  // Active Selection & Threats
  selected: null,
  hoveredMove: null,
  pendingPromoMove: null,
  pendingIncomingChallenge: null,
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

  // History View & Parallel View Slice State
  sliceView: {
    historyTimeline: null,
    historyShowOpponent: false,
    parallelTurn: null,
    parallelShowAdjacent: false,
    parallelShowOpponent: false
  },

  // 3D Timeline Stack Camera & Layer State
  stack3d: {
    focusedTimeline: 0,
    showAllTimelines: false,
    layerSpacing: 78,
    yaw: -0.58,
    pitch: 0.54,
    distance: 640,
    camTargetX: 0,
    camTargetY: 0,
    camTargetZ: 0,
    targetYaw: -0.58,
    targetPitch: 0.54,
    targetDistance: 640,
    targetX: 0,
    targetY: 0,
    targetZ: 0,
    dragMode: 'orbit',
    dragStartYaw: -0.58,
    dragStartPitch: 0.54,
    dragStartTargetX: 0,
    dragStartTargetZ: 0
  },

  // Openings Guide, Interactive Mini-Board, Live Book Detector & Secret Vault state
  openings: {
    tab: 'explorer', // 'explorer' | 'cheatsheet'
    category: 'all',
    side: 'all',
    difficulty: 'all',
    query: '',
    selectedId: CHESS_OPENINGS[0].id,
    ply: CHESS_OPENINGS[0].moves.length,
    flipped: false,
    liveBookEnabled: true,
    lastDetectedId: null,
    lastDetectedPly: 0,
    secretsUnlocked: false,
    countersEnabled: true,
    secretKeyBuffer: ''
  },
  secretCounter: {
    query: '',
    category: 'all',
    selectedOpeningId: CHESS_OPENINGS[0].id,
    ply: 0,
    flipped: false
  },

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
let renderer3d = null;
const social = new SocialManager();
const accounts = new AccountManager();
let mp = null;

function getPlayerProfileForRoom() {
  const active = accounts.getActivePlayer();
  const soc = social.getProfile();
  return {
    name: active.isGuest ? soc.name : active.displayName,
    code: active.isGuest ? soc.code : active.friendCode,
    rating: active.rating
  };
}

function syncSocialWithAccount() {
  const active = accounts.getActivePlayer();
  if (!active.isGuest) {
    social.updateProfile({ name: active.displayName, avatarPiece: active.avatarPiece });
    const p1El = document.getElementById('inputP1Name');
    if (p1El && (!p1El.value || p1El.value === 'P1 White')) {
      p1El.value = active.displayName;
    }
  }
}

/* ============================================================================
 * Utilities, Timers & Graphic Style Theme Management
 * ============================================================================ */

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

async function copyText(text) {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }
  const ta = document.createElement('textarea');
  ta.value = text;
  document.body.appendChild(ta);
  ta.select();
  const ok = document.execCommand('copy');
  document.body.removeChild(ta);
  return ok;
}

function formatClock(sec) {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${String(rem).padStart(2, '0')}`;
}

function stopClock() {
  if (APP.clockIntervalId) {
    clearInterval(APP.clockIntervalId);
    APP.clockIntervalId = null;
  }
}

function initClock(minutes) {
  stopClock();
  APP.clockMinutes = Number(minutes || 0);
  const wrap = document.getElementById('hudClockWrap');
  if (APP.clockMinutes <= 0) {
    wrap.classList.add('hidden');
    wrap.classList.remove('flex');
    return;
  }
  APP.clockSec = { w: APP.clockMinutes * 60, b: APP.clockMinutes * 60 };
  wrap.classList.remove('hidden');
  wrap.classList.add('flex');
  renderClocks();

  APP.clockIntervalId = setInterval(() => {
    if (!APP.mv || APP.gameOver || APP.mode === 'puzzle' || APP.mode === 'lesson') return;
    if (!document.getElementById('privacyOverlay').classList.contains('hidden')) return;
    const active = APP.mv.activePlayer;
    APP.clockSec[active] = Math.max(0, APP.clockSec[active] - 1);
    renderClocks();
    if (APP.clockSec[active] <= 0) {
      stopClock();
      const winnerColor = active === 'w' ? 'b' : 'w';
      const winnerName = APP.playerNames[winnerColor] || (winnerColor === 'w' ? 'WHITE' : 'BLACK');
      SFX.play('win');
      recordOutcomeIfApplicable(winnerColor);
      showGameOver(
        'TIME EXPIRED',
        `${winnerName.toUpperCase()} WINS ON TIME!`,
        `${APP.playerNames[active]} ran out of time on the multiverse clock.`
      );
    }
  }, 1000);
}

function renderClocks() {
  document.getElementById('hudClockW').textContent = formatClock(APP.clockSec.w);
  document.getElementById('hudClockB').textContent = formatClock(APP.clockSec.b);
}

function applyTheme(themeId, persist = true) {
  const theme = getTheme(themeId);
  APP.theme = theme.id;
  document.body.dataset.theme = theme.id;
  document.getElementById('btnThemeCycle').textContent = `STYLE:${theme.label}`;

  document.querySelectorAll('.theme-pick-btn').forEach((btn) => {
    const active = btn.dataset.themeId === theme.id;
    btn.classList.toggle('ring-2', active);
    btn.classList.toggle('ring-white', active);
  });

  drawSpriteToCanvas(document.getElementById('logoSprite'), 'w', 'N', APP.theme);
  drawSpriteToCanvas(
    document.getElementById('profileAvatarCanvas'),
    'w',
    social.getProfile().avatarPiece,
    APP.theme
  );
  drawSpriteToCanvas(
    document.getElementById('accAvatarCanvas'),
    'w',
    accounts.getActivePlayer().avatarPiece,
    APP.theme
  );
  updateSelectionOverlay();
  renderGodPanelBrushPreview();
  const opModal = document.getElementById('openingsModal');
  if (opModal && !opModal.classList.contains('hidden')) {
    renderOpeningDetail();
  }
  const scModal = document.getElementById('secretCounterModal');
  if (scModal && !scModal.classList.contains('hidden')) {
    renderSecretCounterDetail();
  }

  if (persist) {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme.id);
    } catch {
      // ignore
    }
  }
}

function isClassicGame(mv = APP.mv) {
  if (!mv) return APP.variant === 'classic';
  return typeof mv.isClassicMode === 'function' ? mv.isClassicMode() : mv.variant === 'classic';
}

function setSelectedVariant(variantId) {
  APP.variant = GAME_VARIANTS[variantId] ? variantId : 'standard';
  if (APP.variant !== 'classic') {
    APP.last5DVariant = APP.variant;
  }
  document.querySelectorAll('.variant-pick-btn').forEach((btn) => {
    const active = btn.dataset.variant === APP.variant;
    btn.className = active
      ? 'variant-pick-btn px-2.5 py-1 rounded bg-emerald-800 text-white border border-emerald-400 text-xs sm:text-sm font-bold'
      : 'variant-pick-btn px-2.5 py-1 rounded bg-slate-800 text-slate-200 border border-slate-600 text-xs sm:text-sm hover:bg-slate-700';
  });
}

function switchChessRulesMode(targetMode, opts = {}) {
  const keepModalOpen = Boolean(opts.keepModalOpen);
  if (targetMode === 'classic') {
    if (!isClassicGame()) {
      const cur5D = APP.mv?.variant && APP.mv.variant !== 'classic'
        ? APP.mv.variant
        : APP.variant !== 'classic'
          ? APP.variant
          : 'standard';
      APP.last5DVariant = cur5D;
    }
    setSelectedVariant('classic');
    setViewMode('grid2d', false);
    if (APP.mode === 'ai') {
      startAIMatch(APP.aiLevel, { keepModalOpen });
    } else {
      start2PMatch(true, { variant: 'classic', keepModalOpen });
    }
    return;
  }

  const target5D =
    opts.variant && opts.variant !== 'classic'
      ? opts.variant
      : APP.last5DVariant && APP.last5DVariant !== 'classic'
        ? APP.last5DVariant
        : 'standard';
  setSelectedVariant(target5D);
  if (APP.mode === 'ai') {
    startAIMatch(APP.aiLevel, { keepModalOpen });
  } else {
    start2PMatch(true, { variant: target5D, keepModalOpen });
  }
}

function toggleNormalAnd5DChess() {
  switchChessRulesMode(isClassicGame() ? '5d' : 'classic');
}

function renderStackTimelineTabs() {
  const container = document.getElementById('stackTimelineTabs');
  if (!container || !APP.mv) return;
  const keys = Array.from(APP.mv.timelines.keys()).sort((a, b) => b - a);
  if (keys.length > 0 && !APP.mv.timelines.has(APP.stack3d.focusedTimeline)) {
    APP.stack3d.focusedTimeline = keys.includes(0) ? 0 : keys[0];
  }

  container.innerHTML = '';
  keys.forEach((l) => {
    const chain = APP.mv.timelines.get(l) || [];
    const isSelected = l === APP.stack3d.focusedTimeline;
    const isActive = APP.mv.isTimelineActive(l);
    const btn = document.createElement('button');
    btn.className = isSelected
      ? 'px-2 py-0.5 rounded bg-cyan-600 text-slate-950 border border-cyan-200 text-xs font-bold cursor-pointer'
      : `px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 border ${isActive ? 'border-emerald-500 text-emerald-200' : 'border-slate-600 text-slate-300'} text-xs cursor-pointer`;
    btn.textContent = `${formatTimeline(l)} (${chain.length})`;
    btn.onclick = () => {
      APP.stack3d.focusedTimeline = l;
      renderStackTimelineTabs();
      if (renderer3d) renderer3d.resetCamera(true);
      SFX.play('select');
    };
    container.appendChild(btn);
  });
}

function is3DViewMode() {
  return APP.viewMode === 'stack3d' || APP.viewMode === 'history' || APP.viewMode === 'parallel';
}

function renderSliceViewBar() {
  const bar = document.getElementById('sliceViewBar');
  if (!bar) return;
  const isSlice = APP.viewMode === 'history' || APP.viewMode === 'parallel';
  bar.classList.toggle('hidden', !isSlice);
  if (!isSlice || !APP.mv) return;

  const isHistory = APP.viewMode === 'history';
  const sv = APP.sliceView;
  const timelines = Array.from(APP.mv.timelines.keys()).sort((a, b) => b - a);
  const turns = Array.from(new Set(Array.from(APP.mv.boards.values()).map((b) => b.t))).sort((a, b) => a - b);

  bar.className = isHistory
    ? 'absolute top-3 left-1/2 -translate-x-1/2 z-20 retro-panel px-3 py-2 border-fuchsia-400 flex flex-wrap items-center justify-center gap-2 max-w-[95vw] pointer-events-auto'
    : 'absolute top-3 left-1/2 -translate-x-1/2 z-20 retro-panel px-3 py-2 border-cyan-400 flex flex-wrap items-center justify-center gap-2 max-w-[95vw] pointer-events-auto';

  const titleEl = document.getElementById('sliceViewTitle');
  titleEl.textContent = isHistory ? '3D HISTORY (ALL TIMELINES):' : '3D PARALLEL (ALL MULTIVERSES):';
  titleEl.className = isHistory
    ? 'font-pixel text-[8px] text-fuchsia-300 shrink-0'
    : 'font-pixel text-[8px] text-cyan-300 shrink-0';

  const tabsEl = document.getElementById('sliceViewTabs');
  tabsEl.innerHTML = '';

  if (isHistory) {
    timelines.forEach((l) => {
      const btn = document.createElement('button');
      const active = l === sv.historyTimeline;
      btn.className = active
        ? 'px-2 py-0.5 rounded bg-fuchsia-700 text-white border border-fuchsia-300 text-xs font-bold'
        : 'px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-600 text-xs';
      btn.textContent = formatTimeline(l);
      btn.title = `Focus 3D camera on ${formatTimeline(l)} (all timelines stay visible)`;
      btn.onclick = () => {
        sv.historyTimeline = l;
        renderSliceViewBar();
        if (renderer3d) renderer3d.focusTimeline3D(l);
        SFX.play('select');
      };
      tabsEl.appendChild(btn);
    });
  } else {
    turns.forEach((t) => {
      const btn = document.createElement('button');
      const active = t === sv.parallelTurn;
      btn.className = active
        ? 'px-2 py-0.5 rounded bg-cyan-700 text-white border border-cyan-300 text-xs font-bold'
        : 'px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-600 text-xs';
      btn.textContent = `T${t}`;
      btn.title = `Focus 3D camera on Turn ${t} (all multiverses & turns stay visible)`;
      btn.onclick = () => {
        sv.parallelTurn = t;
        renderSliceViewBar();
        if (renderer3d) renderer3d.focusTurn3D(t);
        SFX.play('select');
      };
      tabsEl.appendChild(btn);
    });
  }

  const gapEl = document.getElementById('rangeSliceGap');
  if (gapEl) gapEl.value = String(APP.stack3d.layerSpacing || 86);

  const showOpp = isHistory ? sv.historyShowOpponent : sv.parallelShowOpponent;
  const oppBtn = document.getElementById('btnSliceShowOpp');
  oppBtn.textContent = showOpp ? 'OPP TURNS:ON' : 'OPP TURNS:OFF';
  oppBtn.className = showOpp
    ? 'px-2 py-0.5 rounded bg-amber-800 hover:bg-amber-700 border border-amber-400 text-xs text-white font-bold'
    : 'px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-500 text-xs text-slate-200';

  const peerBtn = document.getElementById('btnSliceSwitchPeer');
  peerBtn.textContent = isHistory ? '3D PARALLEL [P]' : '3D HISTORY [H]';
  peerBtn.className = isHistory
    ? 'px-2 py-0.5 rounded bg-cyan-950 hover:bg-cyan-900 border border-cyan-400 text-xs text-cyan-200'
    : 'px-2 py-0.5 rounded bg-fuchsia-950 hover:bg-fuchsia-900 border border-fuchsia-400 text-xs text-fuchsia-200';
}

function setViewMode(mode, playSound = false) {
  const validModes = ['grid2d', 'history', 'parallel', 'stack3d'];
  let targetMode = validModes.includes(mode) ? mode : 'grid2d';
  if (isClassicGame() && targetMode !== 'grid2d') {
    targetMode = 'grid2d';
  }
  APP.viewMode = targetMode;

  const isStack3d = APP.viewMode === 'stack3d';
  const isHistory = APP.viewMode === 'history';
  const isParallel = APP.viewMode === 'parallel';

  if (isHistory && APP.selected) {
    APP.sliceView.historyTimeline = APP.selected.l;
  } else if (isHistory && APP.mv && APP.sliceView.historyTimeline === null) {
    const movable = APP.mv.getMovableBoards(APP.mv.activePlayer);
    APP.sliceView.historyTimeline = movable.length > 0 ? movable[0].l : 0;
  }

  if (isParallel && APP.selected) {
    APP.sliceView.parallelTurn = APP.selected.t;
  } else if (isParallel && APP.mv && APP.sliceView.parallelTurn === null) {
    APP.sliceView.parallelTurn = APP.mv.getPresentInfo().t;
  }

  const btn = document.getElementById('btnViewMode');
  const histBtn = document.getElementById('btnHistoryView');
  const parBtn = document.getElementById('btnParallelView');
  const stackBar = document.getElementById('stackControlsBar');

  btn.textContent = isStack3d ? 'VIEW:3D STACK' : 'VIEW:2D GRID';
  btn.className = isStack3d
    ? 'retro-btn bg-emerald-700 text-white border-emerald-300 px-2 py-1.5 text-[8px]'
    : APP.viewMode === 'grid2d'
      ? 'retro-btn bg-cyan-800 text-cyan-100 border-cyan-300 px-2 py-1.5 text-[8px]'
      : 'retro-btn bg-slate-800 text-slate-200 border-slate-500 px-2 py-1.5 text-[8px]';

  histBtn.className = isHistory
    ? 'retro-btn bg-fuchsia-700 text-white border-fuchsia-300 px-2 py-1.5 text-[8px]'
    : 'retro-btn bg-slate-800 text-fuchsia-200 border-fuchsia-500 px-2 py-1.5 text-[8px]';

  parBtn.className = isParallel
    ? 'retro-btn bg-cyan-600 text-slate-950 border-cyan-200 px-2 py-1.5 text-[8px] font-bold'
    : 'retro-btn bg-slate-800 text-cyan-200 border-cyan-500 px-2 py-1.5 text-[8px]';

  if (isStack3d) {
    stackBar.classList.remove('hidden');
    renderStackTimelineTabs();
  } else {
    stackBar.classList.add('hidden');
  }

  renderSliceViewBar();
  if (is3DViewMode() && renderer3d) {
    renderer3d.resetCamera(true, true);
  } else if (APP.viewMode === 'grid2d' && renderer) {
    renderer.focusCameraOnPresent(false, false);
  }

  updateSelectionOverlay();
  renderLiveOpeningDetector();
  if (playSound) SFX.play('jump');
}

function focusActiveBoard(boardKey) {
  if (is3DViewMode() && renderer3d) {
    renderer3d.focusBoard(boardKey);
    if (APP.viewMode === 'stack3d') renderStackTimelineTabs();
  } else if (renderer) {
    renderer.focusBoard(boardKey);
  }
}

function focusActiveViewOnPresent(immediate = false, adjustZoom = false) {
  if (is3DViewMode() && renderer3d) {
    if (APP.mv && APP.viewMode === 'stack3d') {
      const present = APP.mv.getPresentInfo();
      const playable = APP.mv.getMovableBoards(APP.mv.activePlayer).filter((b) => b.col === present.col);
      if (playable.length > 0 && !APP.stack3d.showAllTimelines) {
        APP.stack3d.focusedTimeline = playable[0].l;
        renderStackTimelineTabs();
      }
    }
    renderer3d.resetCamera(true);
  } else if (renderer) {
    renderer.focusCameraOnPresent(immediate, adjustZoom);
  }
}

function fitActiveView(immediate = false) {
  if (is3DViewMode() && renderer3d) {
    renderer3d.resetCamera(false);
  } else if (renderer) {
    renderer.fitEntireMultiverse(immediate);
  }
}

function isHumanTurn() {
  if (!APP.mv || APP.gameOver || APP.pendingPromoMove || APP.autoSubmitScheduled) return false;
  if (!document.getElementById('privacyOverlay').classList.contains('hidden')) return false;
  if (accounts.isAdmin() && APP.adminSandbox.aiVsAi) return false;
  if (accounts.isAdmin() && APP.adminSandbox.godMode) return !APP.aiBusy;
  if (APP.mode === '2p') return true;
  if (APP.mode === 'ai') return APP.mv.activePlayer !== APP.aiColor && !APP.aiBusy;
  if (APP.mode === 'mp') return mp && mp.localSide === APP.mv.activePlayer;
  if (APP.mode === 'puzzle' || APP.mode === 'lesson') return APP.mv.activePlayer === 'w';
  return true;
}

function isBoardFlipped() {
  if (APP.mode === 'mp' && mp && mp.localSide === 'b') return true;
  return APP.flipForBlack && APP.mode === '2p' && Boolean(APP.mv) && APP.mv.activePlayer === 'b';
}

function canSubmitCurrentTurn() {
  if (!APP.mv || APP.gameOver) return false;
  if (APP.stagedHistory.length === 0) return false;
  if (!APP.mv.hasPresentShifted()) return false;
  return getPostSubmitViolations(APP.mv).length === 0;
}

/* ============================================================================
 * HUD, 5D Move Log, Threat Inspector & Selection Overlays
 * ============================================================================ */

function showTurnHandoffToast(nextColor, present) {
  const toast = document.getElementById('turnHandoffToast');
  drawSpriteToCanvas(document.getElementById('toastKingSprite'), nextColor, 'K', APP.theme);

  const titleEl = document.getElementById('toastTitle');
  const subEl = document.getElementById('toastSubtitle');
  const nextName = APP.playerNames[nextColor] || (nextColor === 'w' ? 'WHITE' : 'BLACK');

  titleEl.textContent = `${nextName.toUpperCase()}'S TURN`;
  titleEl.className =
    nextColor === 'w'
      ? 'font-pixel text-[10px] sm:text-xs text-amber-300'
      : 'font-pixel text-[10px] sm:text-xs text-cyan-300';
  toast.className = `pointer-events-none absolute top-4 left-1/2 -translate-x-1/2 z-30 retro-panel px-4 py-2 border-2 handoff-toast-anim ${
    nextColor === 'w' ? 'border-amber-400' : 'border-cyan-400'
  }`;
  subEl.textContent =
    isClassicGame()
      ? `Normal Chess • Turn ${present.t}`
      : `Present at T${present.t}-${present.color.toUpperCase()}`;

  toast.classList.remove('hidden');
  void toast.offsetWidth;
  toast.classList.add('handoff-toast-anim');
}

function renderMoveLogAndThreats() {
  if (!APP.mv) return;
  const listEl = document.getElementById('moveLogList');
  const entries = APP.mv.moveLog || [];

  if (entries.length === 0 && APP.stagedNotations.length === 0) {
    listEl.innerHTML = '<div class="text-slate-400 italic">No committed turns yet.</div>';
  } else {
    listEl.innerHTML = '';
    entries.forEach((entry, idx) => {
      const row = document.createElement('div');
      row.className =
        'p-1.5 rounded bg-slate-900/70 border border-slate-700/80 flex flex-col gap-0.5';
      const head = document.createElement('div');
      head.className = entry.color === 'w' ? 'text-amber-300 font-bold text-xs' : 'text-cyan-300 font-bold text-xs';
      head.textContent = `#${idx + 1} ${entry.color === 'w' ? 'WHITE' : 'BLACK'}`;
      const body = document.createElement('div');
      body.className = 'text-slate-200 text-xs break-words';
      body.textContent = entry.moves.join(' , ');
      row.appendChild(head);
      row.appendChild(body);
      listEl.appendChild(row);
    });

    if (APP.stagedNotations.length > 0) {
      const stagedRow = document.createElement('div');
      stagedRow.className = 'p-1.5 rounded bg-emerald-950/50 border border-emerald-500/70 text-xs text-emerald-200';
      stagedRow.textContent = `STAGED: ${APP.stagedNotations.join(' , ')}`;
      listEl.appendChild(stagedRow);
    }
    listEl.scrollTop = listEl.scrollHeight;
  }

  // Click-to-focus Threat Inspector
  const threats = APP.postViolations.length > 0 ? APP.postViolations : APP.currentThreats;
  const box = document.getElementById('threatInspectorBox');
  const tList = document.getElementById('threatInspectorList');
  if (threats.length === 0) {
    box.classList.add('hidden');
  } else {
    box.classList.remove('hidden');
    tList.innerHTML = '';
    threats.slice(0, 6).forEach((th) => {
      const btn = document.createElement('button');
      const [tl, tt, tc] = th.toKey.split(',');
      btn.className =
        'w-full text-left px-2 py-1 rounded bg-rose-900/80 hover:bg-rose-800 border border-rose-400 text-xs text-rose-100 cursor-pointer';
      btn.textContent = `⚠ ${th.isPastKing ? 'PAST KING' : 'KING'} at ${formatTimeline(Number(tl))} T${tt}-${tc.toUpperCase()} ${squareName(th.toX, th.toY)} (by ${PIECE_NAMES[th.attackerType]})`;
      btn.onclick = () => focusActiveBoard(th.toKey);
      tList.appendChild(btn);
    });
  }
}

function refreshThreatAndHUDState() {
  if (!APP.mv) return;
  APP.postViolations = APP.stagedHistory.length > 0 ? getPostSubmitViolations(APP.mv) : [];
  APP.currentThreats = getCurrentThreats(APP.mv);
  if (APP.viewMode === 'stack3d') {
    renderStackTimelineTabs();
  } else if (APP.viewMode === 'history' || APP.viewMode === 'parallel') {
    renderSliceViewBar();
  }

  const present = APP.mv.getPresentInfo();
  const { minActiveL, maxActiveL } = APP.mv.getActiveBounds();
  const remainingPlayable = APP.mv.getMovableBoards(APP.mv.activePlayer).length;
  const kinglessOptCount = APP.mv.getKinglessMovableBoards(APP.mv.activePlayer).length;
  const futureLockedCount = APP.mv.getFutureLockedBoards(APP.mv.activePlayer).length;
  const isWhite = APP.mv.activePlayer === 'w';

  const modeBadge = document.getElementById('hudModeBadge');
  if (APP.mode === '2p') {
    modeBadge.textContent = '2P PASS & PLAY';
    modeBadge.className = 'px-1.5 py-0.5 rounded bg-emerald-900/90 border border-emerald-400 text-emerald-200 font-bold';
  } else if (APP.mode === 'ai') {
    modeBadge.textContent = `VS AI LV.${APP.aiLevel}`;
    modeBadge.className = 'px-1.5 py-0.5 rounded bg-indigo-900/90 border border-indigo-400 text-indigo-200 font-bold';
  } else if (APP.mode === 'mp') {
    modeBadge.textContent = `LIVE ${mp?.roomCode || 'MP'}`;
    modeBadge.className = 'px-1.5 py-0.5 rounded bg-violet-900/90 border border-violet-400 text-violet-200 font-bold';
  } else if (APP.mode === 'lesson') {
    modeBadge.textContent = `LESSON ${APP.lessonIndex + 1}/${GUIDED_LESSONS.length}`;
    modeBadge.className = 'px-1.5 py-0.5 rounded bg-amber-900/90 border border-amber-400 text-amber-200 font-bold';
  } else {
    modeBadge.textContent = `PUZZLE #${APP.puzzleIndex + 1}`;
    modeBadge.className = 'px-1.5 py-0.5 rounded bg-fuchsia-900/90 border border-fuchsia-400 text-fuchsia-200 font-bold';
  }

  const isClassic = isClassicGame();
  const varInfo = GAME_VARIANTS[APP.mv.variant || APP.variant] || GAME_VARIANTS.standard;
  document.getElementById('hudBrandTitle').textContent = isClassic ? 'NORMAL CHESS (2D)' : '5D CHESS MULTIVERSE';
  document.getElementById('hudVariantBadge').textContent = varInfo.shortLabel;
  document.getElementById('hudBoundsText').textContent =
    `ACTIVE: [${formatTimeline(minActiveL)}..${formatTimeline(maxActiveL)}]`;
  const hudParts = [`PLAYABLE: ${remainingPlayable}`];
  if (kinglessOptCount > 0) hudParts.push(`${kinglessOptCount} NO-KING OPT`);
  if (futureLockedCount > 0) hudParts.push(`${futureLockedCount} FUTURE`);
  document.getElementById('hudPlayableCount').textContent = hudParts.join(' • ');

  // Sync [ 5D CHESS | 2D CHESS ] segmented switcher & hide 5D-only chrome during Normal Chess
  const btnMode5D = document.getElementById('btnMode5D');
  const btnMode2D = document.getElementById('btnMode2D');
  const modeWrap = document.getElementById('rulesModeSwitch');
  if (btnMode5D && btnMode2D) {
    btnMode5D.className = !isClassic
      ? 'px-2 py-1 rounded text-[8px] font-pixel font-bold bg-indigo-600 text-white cursor-pointer transition-colors'
      : 'px-2 py-1 rounded text-[8px] font-pixel text-slate-400 hover:text-white cursor-pointer transition-colors';
    btnMode2D.className = isClassic
      ? 'px-2 py-1 rounded text-[8px] font-pixel font-bold bg-amber-500 text-slate-950 cursor-pointer transition-colors'
      : 'px-2 py-1 rounded text-[8px] font-pixel text-slate-400 hover:text-white cursor-pointer transition-colors';
    btnMode5D.setAttribute('aria-pressed', String(!isClassic));
    btnMode2D.setAttribute('aria-pressed', String(isClassic));
  }
  if (modeWrap) {
    modeWrap.className = isClassic
      ? 'inline-flex items-center rounded-md border-2 border-amber-400 bg-slate-950 p-0.5 shrink-0'
      : 'inline-flex items-center rounded-md border-2 border-cyan-400 bg-slate-950 p-0.5 shrink-0';
  }

  document.getElementById('btnViewMode').classList.toggle('hidden', isClassic);
  document.getElementById('btnHistoryView').classList.toggle('hidden', isClassic);
  document.getElementById('btnParallelView').classList.toggle('hidden', isClassic);
  document.getElementById('hudBoundsText').classList.toggle('xl:inline', !isClassic);
  document.getElementById('hudPlayableCount').classList.toggle('hidden', isClassic);
  document.getElementById('hudPresentDivider').classList.toggle('sm:block', !isClassic);
  document.getElementById('hudPresentWrap').classList.toggle('sm:flex', !isClassic);
  const legend5D = document.getElementById('legend5DAxes');
  legend5D.classList.toggle('hidden', isClassic);
  legend5D.classList.toggle('flex', !isClassic);
  document.getElementById('btnFocusPresent').textContent = isClassic ? 'CENTER BOARD' : 'FOCUS PRESENT';

  const bannerBox = document.getElementById('turnBannerBox');
  const swatch = document.getElementById('turnSwatch');
  const bannerText = document.getElementById('hudTurnBannerText');
  const actorName = APP.playerNames[APP.mv.activePlayer] || (isWhite ? 'White' : 'Black');

  if (isWhite) {
    bannerBox.className =
      'flex items-center gap-2 sm:gap-3 px-3 py-1.5 rounded-lg border-2 bg-amber-950/75 border-amber-400 transition-colors duration-200';
    swatch.className = 'w-3.5 h-3.5 rounded-sm bg-amber-100 border-2 border-amber-500 inline-block shrink-0';
    bannerText.className = 'font-pixel text-[9px] sm:text-[10px] text-amber-200 tracking-wide';
    bannerText.textContent = `${actorName.toUpperCase()} TO MOVE`;
  } else {
    bannerBox.className =
      'flex items-center gap-2 sm:gap-3 px-3 py-1.5 rounded-lg border-2 bg-cyan-950/80 border-cyan-400 transition-colors duration-200';
    swatch.className = 'w-3.5 h-3.5 rounded-sm bg-indigo-950 border-2 border-cyan-400 inline-block shrink-0';
    bannerText.className = 'font-pixel text-[9px] sm:text-[10px] text-cyan-200 tracking-wide';
    bannerText.textContent =
      APP.mode === 'ai' && APP.aiColor === 'b'
        ? 'AI: BLACK THINKING'
        : `${actorName.toUpperCase()} TO MOVE`;
  }

  document.getElementById('hudPresentText').textContent = `T${present.t}-${present.color.toUpperCase()}`;

  const stagedCount = APP.stagedHistory.length;
  document.getElementById('stagedCountBadge').textContent = `STAGED: ${stagedCount}`;
  document.getElementById('btnUndoStaged').disabled = stagedCount === 0 || APP.aiBusy || APP.autoSubmitScheduled;
  document.getElementById('btnResetStaged').disabled = stagedCount === 0 || APP.aiBusy || APP.autoSubmitScheduled;
  document.getElementById('btnUndoTurn').disabled = APP.turnHistory.length === 0 || APP.mode === 'mp';

  const legalSubmit = canSubmitCurrentTurn();
  const submitBtn = document.getElementById('btnSubmitTurn');
  const statusBadge = document.getElementById('statusBadge');
  const statusMsg = document.getElementById('statusMessage');

  submitBtn.classList.remove('btn-submit-ready');
  renderMoveLogAndThreats();
  renderLiveOpeningDetector();

  if (APP.gameOver) {
    submitBtn.disabled = true;
    return;
  }

  if (APP.mode === 'mp' && mp && mp.localSide !== APP.mv.activePlayer) {
    submitBtn.disabled = true;
    statusBadge.className =
      'px-2 py-0.5 rounded font-pixel text-[8px] sm:text-[9px] bg-violet-950 text-violet-200 border border-violet-400 shrink-0';
    statusBadge.textContent = 'WAITING OPP';
    statusMsg.textContent = `Waiting for ${actorName} to commit their turn in room ${mp.roomCode}...`;
    return;
  }

  if (APP.postViolations.length > 0) {
    submitBtn.disabled = true;
    statusBadge.className =
      'px-2 py-0.5 rounded font-pixel text-[8px] sm:text-[9px] bg-rose-950 text-rose-300 border border-rose-400 shrink-0';
    statusBadge.textContent = 'ILLEGAL CHECK!';
    const past = APP.postViolations.some((v) => v.isPastKing);
    statusMsg.textContent = past
      ? `Blocked: ${actorName}'s PAST KING is capturable across time (see crimson laser)! Click UNDO STAGED [Z].`
      : `Blocked: ${actorName}'s King is left in check (see crimson laser)! Click UNDO STAGED [Z].`;
  } else if (legalSubmit) {
    submitBtn.disabled = APP.aiBusy || APP.autoSubmitScheduled;
    submitBtn.classList.add('btn-submit-ready');
    statusBadge.className =
      'px-2 py-0.5 rounded font-pixel text-[8px] sm:text-[9px] bg-emerald-950 text-emerald-300 border border-emerald-400 shrink-0';
    statusBadge.textContent = 'READY TO SUBMIT';
    statusMsg.textContent = isClassic
      ? 'Move staged! Press SUBMIT TURN [Space] to finish your turn.'
      : remainingPlayable > 0
        ? `Present shifted! Press SUBMIT TURN [Space]—or play optional moves on ${remainingPlayable} unlocked board(s).`
        : futureLockedCount > 0
          ? `Present shifted! Press SUBMIT TURN [Space] (${futureLockedCount} future board(s) locked until The Present catches up).`
          : 'Present shifted! Press SUBMIT TURN [Space] to hand off the turn.';
  } else if (APP.currentThreats.length > 0) {
    submitBtn.disabled = true;
    statusBadge.className =
      'px-2 py-0.5 rounded font-pixel text-[8px] sm:text-[9px] bg-rose-950 text-rose-300 border border-rose-400 shrink-0';
    statusBadge.textContent = 'IN CHECK!';
    const past = APP.currentThreats.some((v) => v.isPastKing);
    statusMsg.textContent = isClassic
      ? `${actorName} is in CHECK! Move your King, block, or capture the attacking piece.`
      : past
        ? `${actorName}'s Past King is under 4D attack! Capture attacker, block ray, or rewind The Present!`
        : `${actorName} is in check! Protect your King and shift The Present from T${present.t}-${present.color.toUpperCase()}.`;
  } else {
    submitBtn.disabled = true;
    statusBadge.className = isWhite
      ? 'px-2 py-0.5 rounded font-pixel text-[8px] sm:text-[9px] bg-amber-950 text-amber-300 border border-amber-400 shrink-0'
      : 'px-2 py-0.5 rounded font-pixel text-[8px] sm:text-[9px] bg-cyan-950 text-cyan-300 border border-cyan-400 shrink-0';
    statusBadge.textContent = isWhite ? 'WHITE MOVE' : 'BLACK MOVE';
    statusMsg.textContent = isClassic
      ? `${actorName}: Select any ${isWhite ? 'White' : 'Black'} piece to make a classic chess move (Turn ${present.t}).`
      : futureLockedCount > 0
        ? `${actorName}: Play at T${present.t}-${present.color.toUpperCase()} (${remainingPlayable} playable • ${futureLockedCount} locked in future).`
        : `${actorName}: Select a piece on a playable board at T${present.t}-${present.color.toUpperCase()} (${remainingPlayable} playable).`;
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
  drawSpriteToCanvas(document.getElementById('selectedSpriteCanvas'), p.color, p.type, APP.theme);

  const pTitle = document.getElementById('selectedPieceTitle');
  pTitle.textContent = `${p.color === 'w' ? 'WHITE' : 'BLACK'} ${PIECE_NAMES[p.type]}`;
  pTitle.className = p.color === 'w' ? 'font-pixel text-[9px] text-amber-300' : 'font-pixel text-[9px] text-cyan-300';

  const isClassic = isClassicGame();
  document.getElementById('selectedPieceCoords').textContent = isClassic
    ? `Normal Chess • Turn ${b.t} • ${squareName(APP.selected.x, APP.selected.y)}`
    : `${formatTimeline(b.l)} • T${b.t}-${b.color.toUpperCase()} • ${squareName(APP.selected.x, APP.selected.y)}`;

  const ruleEl = document.getElementById('selectedPieceRule');
  if (ruleEl) {
    ruleEl.textContent = (isClassic ? CLASSIC_MOVEMENT_HINTS[p.type] : PIECE_MOVEMENT_HINTS[p.type]) || '';
  }

  const spatialCnt = APP.selected.moves.filter((m) => m.plane === 'spatial').length;
  const historyCnt = APP.selected.moves.filter((m) => m.plane === 'history').length;
  const parallelCnt = APP.selected.moves.filter((m) => m.plane === 'parallel').length;
  const multiCnt = APP.selected.moves.filter((m) => m.plane === 'multiverse').length;
  document.getElementById('selectedMoveSummary').textContent = isClassic
    ? `Legal Moves: ${spatialCnt}`
    : multiCnt > 0
      ? `Space: ${spatialCnt} | Hist: ${historyCnt} | Par: ${parallelCnt} | 4D: ${multiCnt}`
      : `Space: ${spatialCnt} | History: ${historyCnt} | Parallel: ${parallelCnt}`;

  const selViewRow = document.getElementById('selViewButtonsRow');
  if (selViewRow) {
    selViewRow.classList.toggle('hidden', isClassic);
    selViewRow.classList.toggle('grid', !isClassic);
  }

  const selHistBtn = document.getElementById('btnSelHistoryView');
  const selParBtn = document.getElementById('btnSelParallelView');
  const selGridBtn = document.getElementById('btnSelGridView');
  if (selHistBtn && selParBtn && selGridBtn) {
    selHistBtn.className =
      APP.viewMode === 'history'
        ? 'px-1.5 py-1 rounded bg-fuchsia-600 text-white border border-fuchsia-200 text-[11px] font-bold'
        : 'px-1.5 py-1 rounded bg-fuchsia-950 hover:bg-fuchsia-900 border border-fuchsia-400 text-[11px] text-fuchsia-200 font-bold';
    selParBtn.className =
      APP.viewMode === 'parallel'
        ? 'px-1.5 py-1 rounded bg-cyan-500 text-slate-950 border border-cyan-200 text-[11px] font-bold'
        : 'px-1.5 py-1 rounded bg-cyan-950 hover:bg-cyan-900 border border-cyan-400 text-[11px] text-cyan-200 font-bold';
    selGridBtn.className =
      APP.viewMode === 'grid2d'
        ? 'px-1.5 py-1 rounded bg-slate-600 text-white border border-slate-300 text-[11px] font-bold'
        : 'px-1.5 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-500 text-[11px] text-slate-200';
  }
  renderSliceViewBar();

  const jumpMoves = APP.selected.moves.filter((m) => !m.isSpatial);
  jumpList.innerHTML = '';
  if (jumpMoves.length > 0) {
    jumpWrap.classList.remove('hidden');
    jumpMoves.forEach((jm) => {
      const btn = document.createElement('button');
      const isTimeOnly = jm.plane === 'history';
      const tag = isTimeOnly ? 'TIME' : jm.plane === 'parallel' ? 'MULTIVERSE' : 'MULTI+TIME';
      const cap = jm.captured ? `x${jm.captured}` : '';
      btn.className = isTimeOnly
        ? 'px-1.5 py-0.5 rounded text-xs bg-fuchsia-950 hover:bg-fuchsia-800 text-fuchsia-200 border border-fuchsia-400 cursor-pointer font-bold'
        : 'px-1.5 py-0.5 rounded text-xs bg-sky-950 hover:bg-sky-800 text-cyan-200 border border-cyan-400 cursor-pointer font-bold';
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

/* ============================================================================
 * Move Execution, Staging, Dual Undo & Turn Commit
 * ============================================================================ */

function selectSquareOnBoard(board, x, y) {
  if (
    accounts.isAdmin() &&
    APP.adminSandbox.paintMode &&
    APP.mv &&
    !APP.gameOver &&
    !APP.pendingPromoMove &&
    !APP.aiBusy
  ) {
    const snapshot = APP.mv.clone();
    const brush = {
      color: APP.adminSandbox.paintColor,
      type: APP.adminSandbox.paintPiece
    };
    const ok = paintSquareOnBoard(APP.mv, board.key, x, y, brush);
    if (!ok) {
      SFX.play('error');
      setGodPanelStatus('Blocked: Kings are protected from accidental deletion!');
      return;
    }
    APP.turnHistory.push(snapshot);
    if (APP.turnHistory.length > 60) APP.turnHistory.shift();
    APP.turnStartMv = APP.mv.clone();
    APP.stagedHistory = [];
    APP.stagedNotations = [];
    APP.selected = null;
    APP.hoveredMove = null;
    APP.adminSandbox.chaosUsedThisMatch = true;
    updateSelectionOverlay();
    refreshThreatAndHUDState();
    renderStackTimelineTabs();
    SFX.play(brush.type === 'ERASE' ? 'undo' : 'branch');
    const sq = squareName(x, y);
    const loc = `${formatTimeline(board.l)} T${board.t}-${board.color.toUpperCase()} ${sq}`;
    setGodPanelStatus(
      brush.type === 'ERASE'
        ? `Erased square ${loc}`
        : `Painted ${brush.color === 'w' ? 'White' : 'Black'} ${PIECE_NAMES[brush.type] || brush.type} at ${loc}`
    );
    return;
  }

  if (!isHumanTurn()) return;

  if (APP.selected) {
    const chosen = APP.selected.moves.find((m) => m.to.key === board.key && m.to.x === x && m.to.y === y);
    if (chosen) {
      handleMoveChoice(chosen);
      return;
    }
  }

  if (board.isPlayable && board.color === APP.mv.activePlayer) {
    if (APP.mv.isBoardInFuture(board)) {
      const present = APP.mv.getPresentInfo();
      APP.selected = null;
      updateSelectionOverlay();
      SFX.play('error');
      const statusBadge = document.getElementById('statusBadge');
      statusBadge.className =
        'px-2 py-0.5 rounded font-pixel text-[8px] sm:text-[9px] bg-slate-800 text-amber-300 border border-amber-400 shrink-0';
      statusBadge.textContent = 'FUTURE LOCKED';
      document.getElementById('statusMessage').textContent =
        `Cannot move from ${formatTimeline(board.l)} • T${board.t}-${board.color.toUpperCase()} yet—wait until The Present bar (T${present.t}-${present.color.toUpperCase()}) catches up!`;
      return;
    }

    const p = board.grid[y][x];
    if (p && p.color === APP.mv.activePlayer) {
      if (APP.selected && APP.selected.key === board.key && APP.selected.x === x && APP.selected.y === y) {
        APP.selected = null;
      } else {
        const moves = generatePieceMovesFromBoard(APP.mv, board, x, y, true, {
          filterChecks: isClassicGame()
        });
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

  const promoTypes = APP.mv.variant === 'fairy' ? ['Q', 'R', 'U', 'D', 'B', 'N'] : ['Q', 'R', 'B', 'N'];
  const choices = document.getElementById('promotionChoices');
  choices.className = promoTypes.length > 4 ? 'grid grid-cols-3 gap-2' : 'grid grid-cols-4 gap-2';
  choices.innerHTML = '';

  promoTypes.forEach((type) => {
    const btn = document.createElement('button');
    btn.className = 'retro-btn bg-slate-800 hover:bg-indigo-900 border-amber-400 p-2 flex flex-col items-center gap-1';
    const c = document.createElement('canvas');
    c.width = 48;
    c.height = 48;
    c.className = 'w-10 h-10 pixelated';
    drawSpriteToCanvas(c, move.color, type, APP.theme);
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
  APP.stagedNotations.push(formatMoveNotation(move, isClassicGame()));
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

  const remainingRequired = APP.mv.getRequiredMovableBoards(APP.mv.activePlayer).length;
  const remainingWithKing = APP.mv
    .getMovableBoards(APP.mv.activePlayer)
    .filter((b) => !APP.mv.isBoardOptionalNoKing(b, APP.mv.activePlayer)).length;
  if (APP.autoSubmit && canSubmitCurrentTurn() && remainingRequired === 0 && remainingWithKing === 0) {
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
  APP.stagedNotations.pop();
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
  APP.stagedNotations = [];
  APP.selected = null;
  APP.hoveredMove = null;
  updateSelectionOverlay();
  SFX.play('undo');
  refreshThreatAndHUDState();
}

function undoPreviousCommittedTurn() {
  if (APP.turnHistory.length === 0 || APP.mode === 'mp') return;
  clearAllTimers();
  APP.adminSandbox.aiVsAi = false;
  APP.gameOver = false;
  document.getElementById('gameOverModal').classList.add('hidden');

  if (APP.mode === 'ai' && !(accounts.isAdmin() && APP.adminSandbox.godMode)) {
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
  APP.stagedNotations = [];
  APP.selected = null;
  APP.hoveredMove = null;
  updateSelectionOverlay();
  SFX.play('undo');
  refreshThreatAndHUDState();
  renderStackTimelineTabs();
  renderGodPanelUI();
  focusActiveViewOnPresent(false, false);
}

function showGameOver(badgeText, titleText, descText, hasNextScenario = false) {
  APP.gameOver = true;
  stopClock();
  document.getElementById('gameOverBadge').textContent = badgeText;
  document.getElementById('gameOverTitle').textContent = titleText;
  document.getElementById('gameOverDesc').textContent = descText;
  document.getElementById('gameOverEloBox').classList.add('hidden');
  const nextBtn = document.getElementById('btnNextScenario');
  if (hasNextScenario) nextBtn.classList.remove('hidden');
  else nextBtn.classList.add('hidden');
  document.getElementById('gameOverModal').classList.remove('hidden');
  refreshThreatAndHUDState();
}

function showGameOverEloBanner(ratingChange) {
  if (!ratingChange) return;
  const box = document.getElementById('gameOverEloBox');
  const deltaEl = document.getElementById('gameOverEloDelta');
  const noteEl = document.getElementById('gameOverRankNote');
  const sign = ratingChange.delta >= 0 ? '+' : '';
  deltaEl.textContent = `ELO: ${ratingChange.oldRating} → ${ratingChange.newRating} (${sign}${ratingChange.delta})`;
  deltaEl.className =
    ratingChange.delta > 0
      ? 'font-pixel text-[10px] text-emerald-300'
      : ratingChange.delta < 0
        ? 'font-pixel text-[10px] text-rose-300'
        : 'font-pixel text-[10px] text-amber-300';

  if (ratingChange.tierChange === 'promoted') {
    noteEl.textContent = `★ PROMOTED TO ${ratingChange.newTier.icon} ${ratingChange.newTier.name.toUpperCase()}!`;
    noteEl.className = 'text-xs sm:text-sm text-amber-300 font-bold';
  } else if (ratingChange.tierChange === 'demoted') {
    noteEl.textContent = `Rank adjusted to ${ratingChange.newTier.icon} ${ratingChange.newTier.name}`;
    noteEl.className = 'text-xs sm:text-sm text-rose-300';
  } else {
    noteEl.textContent = `Rank: ${ratingChange.newTier.icon} ${ratingChange.newTier.name}`;
    noteEl.className = 'text-xs sm:text-sm text-cyan-200';
  }
  box.classList.remove('hidden');
}

async function recordOutcomeIfApplicable(winnerColor) {
  if (APP.mode === 'puzzle' || APP.mode === 'lesson') return;
  if (APP.adminSandbox.chaosUsedThisMatch) return;
  let outcome = null;
  let opponentName = 'Opponent';
  let opponentRating = 1200;

  if (APP.mode === 'mp' && mp && (mp.localSide === 'w' || mp.localSide === 'b')) {
    outcome = winnerColor === null ? 'draw' : winnerColor === mp.localSide ? 'win' : 'loss';
    const oppSide = mp.localSide === 'w' ? 'b' : 'w';
    const oppSeat = mp.players[oppSide];
    opponentName = oppSeat?.name || (oppSide === 'w' ? 'White' : 'Black');
    opponentRating = oppSeat?.rating || 1200;
    social.recordMatchOutcome(APP.opponentFriendCode, outcome);
  } else if (APP.mode === 'ai') {
    const humanColor = APP.aiColor === 'w' ? 'b' : 'w';
    outcome = winnerColor === null ? 'draw' : winnerColor === humanColor ? 'win' : 'loss';
    opponentName = `Chrono-AI Lv.${APP.aiLevel} ${AI_TIER_NAMES[APP.aiLevel - 1]}`;
    opponentRating = AI_RATINGS[APP.aiLevel] || 1200;
    social.recordMatchOutcome(null, outcome);
  } else if (APP.mode === '2p') {
    const p1Outcome = winnerColor === null ? 'draw' : winnerColor === 'w' ? 'win' : 'loss';
    if (APP.opponentFriendCode) {
      social.recordMatchOutcome(APP.opponentFriendCode, p1Outcome);
    }
    if (APP.rated2P) {
      outcome = p1Outcome;
      opponentName = APP.playerNames.b || 'P2 Black';
      opponentRating = 1200;
    }
  }

  if (outcome) {
    try {
      const res = await accounts.recordRatedMatch({
        opponentName,
        opponentRating,
        mode: APP.mode,
        variant: APP.mv?.variant || APP.variant || 'standard',
        outcome
      });
      if (res && res.ratingChange) {
        showGameOverEloBanner(res.ratingChange);
      }
    } catch {
      // Ignore rating error if offline/disconnected
    }
  }
}

async function commitSubmitTurn() {
  if (!canSubmitCurrentTurn()) {
    SFX.play('error');
    refreshThreatAndHUDState();
    return;
  }

  const preCommitSnapshot = APP.turnStartMv.clone();
  const committedColor = APP.mv.activePlayer;
  const committedNotations = [...APP.stagedNotations];

  APP.turnHistory.push(preCommitSnapshot);
  if (APP.turnHistory.length > 60) APP.turnHistory.shift();

  APP.mv.moveLog.push({
    turnNumber: APP.mv.moveLog.length + 1,
    color: committedColor,
    moves: committedNotations
  });

  APP.mv.moveArrows.forEach((a) => {
    a.staged = false;
  });
  if (APP.mv.moveArrows.length > 10) {
    APP.mv.moveArrows = APP.mv.moveArrows.slice(-10);
  }

  APP.mv.activePlayer = APP.mv.activePlayer === 'w' ? 'b' : 'w';
  APP.turnStartMv = APP.mv.clone();
  APP.stagedHistory = [];
  APP.stagedNotations = [];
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
          : 'You mastered spatial moves, branching, parallel jumps, past-King snipes, and 3-axis Unicorns!',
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

  // Push live turn update to multiplayer room if connected
  if (APP.mode === 'mp' && mp && mp.transport !== 'none') {
    try {
      await mp.pushTurn(
        serializeMultiverse(APP.mv),
        committedNotations.join(', '),
        social.getProfile().name
      );
    } catch (err) {
      document.getElementById('statusMessage').textContent = `Multiplayer sync note: ${err.message}`;
    }
  }

  refreshThreatAndHUDState();

  const hasLegal = hasAnyLegalMoveset(APP.mv);
  if (!hasLegal) {
    const inCheck = APP.currentThreats.length > 0;
    const winnerColor = APP.mv.activePlayer === 'w' ? 'b' : 'w';
    const winnerLabel = APP.playerNames[winnerColor] || (winnerColor === 'w' ? 'WHITE' : 'BLACK');
    SFX.play('win');

    const isClassicMode = isClassicGame();
    if (APP.mode === 'puzzle') {
      showGameOver(
        'PUZZLE SOLVED!',
        '5D CHECKMATE DELIVERED!',
        'Spot-on 4D calculation! Black has zero legal movesets across the entire multiverse.',
        APP.puzzleIndex < PUZZLES.length - 1
      );
    } else if (inCheck) {
      recordOutcomeIfApplicable(winnerColor);
      showGameOver(
        isClassicMode ? 'CHECKMATE' : '5D MULTIVERSE CHECKMATE',
        `${winnerLabel.toUpperCase()} WINS!`,
        isClassicMode
          ? `${APP.mv.activePlayer === 'w' ? 'White' : 'Black'} has no legal moves to escape check.`
          : `${APP.mv.activePlayer === 'w' ? 'White' : 'Black'} has zero legal movesets that protect all past and present Kings.`
      );
    } else {
      recordOutcomeIfApplicable(null);
      showGameOver(
        isClassicMode ? 'STALEMATE' : 'MULTIVERSE STALEMATE',
        'DRAW BY STALEMATE',
        isClassicMode
          ? 'Zero legal moves remain and the King is not in check.'
          : 'Zero legal movesets remain, and no past or present Kings are currently threatened.'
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
  if (APP.mode === '2p' && APP.privacyCurtain) {
    const nextName = APP.playerNames[APP.mv.activePlayer];
    document.getElementById('privacyTurnTitle').textContent = `PASS DEVICE TO ${nextName.toUpperCase()}`;
    document.getElementById('privacyTurnSub').textContent = isClassicGame()
      ? `Normal Chess • Turn ${present.t}. Click when ready!`
      : `Present is now at T${present.t}-${present.color.toUpperCase()}. Click when ready!`;
    document.getElementById('privacyOverlay').classList.remove('hidden');
  } else {
    showTurnHandoffToast(APP.mv.activePlayer, present);
  }
  focusActiveViewOnPresent(false, false);

  if (accounts.isAdmin() && APP.adminSandbox.aiVsAi && !APP.gameOver) {
    scheduleTimer(() => runAdminAiVsAiStep(), 380);
  } else if (
    APP.mode === 'ai' &&
    APP.mv.activePlayer === APP.aiColor &&
    !(accounts.isAdmin() && APP.adminSandbox.godMode)
  ) {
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
      const humanColor = APP.aiColor === 'w' ? 'b' : 'w';
      recordOutcomeIfApplicable(humanColor);
      const isClassicMode = isClassicGame();
      showGameOver(
        isClassicMode ? 'CHECKMATE' : '5D MULTIVERSE CHECKMATE',
        `${(APP.playerNames[humanColor] || 'PLAYER').toUpperCase()} DEFEATS THE AI!`,
        isClassicMode
          ? `Chrono-AI Lv.${APP.aiLevel} has zero legal moves left on the board!`
          : `Chrono-AI Lv.${APP.aiLevel} has zero legal movesets across the multiverse!`
      );
      return;
    }

    let idx = 0;
    function playNextAIMove() {
      if (APP.mode !== 'ai' || APP.gameOver) return;
      if (idx < aiMoves.length) {
        const m = aiMoves[idx++];
        APP.stagedHistory.push(APP.mv.clone());
        APP.stagedNotations.push(formatMoveNotation(m, isClassicGame()));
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
 * Game Initializers (2P Pass & Play, vs AI, Live Multiplayer, Lessons, Puzzles)
 * ============================================================================ */

function resetMatchState() {
  clearAllTimers();
  stopClock();
  APP.adminSandbox.aiVsAi = false;
  APP.adminSandbox.chaosUsedThisMatch = false;
  APP.sliceView.historyTimeline = null;
  APP.sliceView.parallelTurn = null;
  APP.gameOver = false;
  APP.selected = null;
  APP.hoveredMove = null;
  APP.pendingPromoMove = null;
  APP.turnHistory = [];
  APP.stagedHistory = [];
  APP.stagedNotations = [];
  document.getElementById('privacyOverlay').classList.add('hidden');
  renderGodPanelUI();
}

function hideAllModals() {
  [
    'menuModal',
    'tutorialModal',
    'openingsModal',
    'secretCounterModal',
    'friendsModal',
    'multiplayerModal',
    'incomingChallengeModal',
    'promotionModal',
    'gameOverModal',
    'accountModal'
  ].forEach((id) => document.getElementById(id).classList.add('hidden'));
}

function start2PMatch(playSound = true, options = {}) {
  if (mp && mp.transport !== 'none') mp.disconnect();
  resetMatchState();
  APP.mode = '2p';
  const variant = options.variant || APP.variant || 'standard';
  setSelectedVariant(variant);
  APP.opponentFriendCode = options.friendCode || null;
  APP.playerNames = {
    w: (options.whiteName || document.getElementById('inputP1Name').value || 'P1 White').trim(),
    b: (options.blackName || document.getElementById('inputP2Name').value || 'P2 Black').trim()
  };

  APP.mv = options.multiverse || Multiverse.createVariant(variant);
  APP.turnStartMv = APP.mv.clone();
  initClock(options.clockMinutes ?? Number(document.getElementById('selectClockMinutes').value || 0));

  document.getElementById('scenarioBanner').classList.add('hidden');
  document.getElementById('mpRoomPanel').classList.add('hidden');
  if (!options.keepModalOpen) hideAllModals();

  if (isClassicGame() && APP.viewMode !== 'grid2d') {
    setViewMode('grid2d', false);
  }
  updateSelectionOverlay();
  refreshThreatAndHUDState();
  if (isClassicGame()) renderer.focusCameraOnPresent(true, true);
  else if (is3DViewMode() && renderer3d) renderer3d.resetCamera(true, true);
  else if (variant === 'branched') renderer.fitEntireMultiverse(true);
  else renderer.setCameraImmediate(BOARD_PX / 2, 0, 1.28);
  if (playSound) SFX.play('submit');
}

function startAIMatch(aiLevel = 2, options = {}) {
  if (mp && mp.transport !== 'none') mp.disconnect();
  resetMatchState();
  APP.mode = 'ai';
  APP.aiLevel = aiLevel;
  APP.opponentFriendCode = null;
  const profileName = social.getProfile().name || 'Player';
  const aiLabel = `AI Lv.${aiLevel}`;
  APP.playerNames =
    APP.aiColor === 'b'
      ? { w: profileName, b: aiLabel }
      : { w: aiLabel, b: profileName };

  APP.mv = Multiverse.createVariant(APP.variant);
  APP.turnStartMv = APP.mv.clone();
  initClock(Number(document.getElementById('selectClockMinutes').value || 0));

  document.getElementById('scenarioBanner').classList.add('hidden');
  document.getElementById('mpRoomPanel').classList.add('hidden');
  if (!options.keepModalOpen) hideAllModals();

  if (isClassicGame() && APP.viewMode !== 'grid2d') {
    setViewMode('grid2d', false);
  }
  updateSelectionOverlay();
  refreshThreatAndHUDState();
  if (isClassicGame()) renderer.focusCameraOnPresent(true, true);
  else if (is3DViewMode() && renderer3d) renderer3d.resetCamera(true, true);
  else if (APP.variant === 'branched') renderer.fitEntireMultiverse(true);
  else renderer.setCameraImmediate(BOARD_PX / 2, 0, 1.28);
  SFX.play('submit');

  if (APP.mv.activePlayer === APP.aiColor) {
    runAITurn();
  }
}

function enterMultiplayerMatch(initialMv, variant) {
  resetMatchState();
  APP.mode = 'mp';
  setSelectedVariant(variant || initialMv.variant || 'standard');
  APP.mv = initialMv;
  APP.turnStartMv = APP.mv.clone();
  syncMultiplayerNamesFromClient();

  document.getElementById('scenarioBanner').classList.add('hidden');
  document.getElementById('mpRoomPanel').classList.remove('hidden');
  document.getElementById('moveLogDrawer').classList.remove('hidden');
  hideAllModals();

  if (isClassicGame() && APP.viewMode !== 'grid2d') {
    setViewMode('grid2d', false);
  }
  updateSelectionOverlay();
  refreshThreatAndHUDState();
  fitActiveView(true);
  SFX.play('submit');
}

function syncMultiplayerNamesFromClient() {
  if (!mp) return;
  const status = mp.getStatus();
  APP.playerNames = {
    w: status.players.w?.name || 'White (Waiting)',
    b: status.players.b?.name || 'Black (Waiting)'
  };
  document.getElementById('mpRoomHeader').textContent = `ROOM: ${status.roomCode || '---'} (${(status.localSide || '?').toUpperCase()})`;
  document.getElementById('mpRoomPlayers').textContent = `W: ${APP.playerNames.w}  |  B: ${APP.playerNames.b}`;
}

function startPuzzle(index) {
  if (mp && mp.transport !== 'none') mp.disconnect();
  resetMatchState();
  APP.mode = 'puzzle';
  APP.puzzleIndex = index;
  APP.playerNames = { w: 'White (You)', b: 'Black (Puzzle)' };

  const puz = PUZZLES[index];
  APP.mv = puz.build();
  APP.turnStartMv = APP.mv.clone();

  document.getElementById('scenarioTitle').textContent = puz.title;
  document.getElementById('scenarioGoal').textContent = puz.goal;
  const hintEl = document.getElementById('scenarioHintText');
  hintEl.textContent = `HINT: ${puz.hint}`;
  hintEl.classList.add('hidden');
  document.getElementById('scenarioBanner').classList.remove('hidden');
  document.getElementById('mpRoomPanel').classList.add('hidden');
  hideAllModals();

  updateSelectionOverlay();
  refreshThreatAndHUDState();
  fitActiveView(true);
}

function startGuidedLesson(index) {
  if (mp && mp.transport !== 'none') mp.disconnect();
  resetMatchState();
  APP.mode = 'lesson';
  APP.lessonIndex = index;
  APP.playerNames = { w: 'Student (White)', b: 'Guide (Black)' };

  const les = GUIDED_LESSONS[index];
  APP.mv = les.build();
  APP.turnStartMv = APP.mv.clone();

  document.getElementById('scenarioTitle').textContent = les.title;
  document.getElementById('scenarioGoal').textContent = les.goal;
  const hintEl = document.getElementById('scenarioHintText');
  hintEl.textContent = `HINT: ${les.hint}`;
  hintEl.classList.add('hidden');
  document.getElementById('scenarioBanner').classList.remove('hidden');
  document.getElementById('mpRoomPanel').classList.add('hidden');
  hideAllModals();

  updateSelectionOverlay();
  refreshThreatAndHUDState();
  fitActiveView(true);
}

/* ============================================================================
 * Friends, Challenges & Multiplayer Lobby UI Rendering
 * ============================================================================ */

function renderFriendsAndChallengesUI() {
  const profile = social.getProfile();
  document.getElementById('inputProfileName').value = profile.name;
  document.getElementById('selectProfileAvatar').value = profile.avatarPiece;
  document.getElementById('profileFriendCode').textContent = profile.code;
  document.getElementById('profileRecordText').textContent =
    `RECORD: ${profile.wins}W - ${profile.losses}L - ${profile.draws}D`;
  drawSpriteToCanvas(document.getElementById('profileAvatarCanvas'), 'w', profile.avatarPiece, APP.theme);

  const query = document.getElementById('inputSearchFriends').value || '';
  const friends = social.getFriends(query);
  const fList = document.getElementById('friendsList');
  fList.innerHTML = '';

  if (friends.length === 0) {
    fList.innerHTML = '<div class="text-xs text-slate-400 italic">No friends match your search yet.</div>';
  } else {
    friends.forEach((fr) => {
      const card = document.createElement('div');
      card.className = 'p-2 rounded bg-slate-900/80 border border-slate-700 flex items-center justify-between gap-2';
      const left = document.createElement('div');
      left.className = 'min-w-0';
      left.innerHTML = `
        <div class="font-bold text-slate-100 truncate">${fr.name}</div>
        <div class="text-xs text-cyan-300">${fr.code} &bull; ${fr.wins}W-${fr.losses}L-${fr.draws}D</div>
        ${fr.note ? `<div class="text-xs text-slate-400 truncate">${fr.note}</div>` : ''}
      `;
      const actions = document.createElement('div');
      actions.className = 'flex items-center gap-1 shrink-0';

      const chBtn = document.createElement('button');
      chBtn.className = 'px-2 py-1 rounded bg-amber-700 hover:bg-amber-600 text-xs text-white border border-amber-400';
      chBtn.textContent = 'CHALLENGE';
      chBtn.onclick = () => {
        document.getElementById('inputChallengeTargetName').value = fr.name;
        document.getElementById('inputChallengeTargetCode').value = fr.code;
        document.getElementById('inputChallengeNote').focus();
        SFX.play('select');
      };

      const p2Btn = document.createElement('button');
      p2Btn.className = 'px-2 py-1 rounded bg-emerald-800 hover:bg-emerald-700 text-xs text-emerald-100 border border-emerald-400';
      p2Btn.textContent = '2P';
      p2Btn.title = `Start 2P Pass & Play against ${fr.name}`;
      p2Btn.onclick = () => {
        start2PMatch(true, {
          whiteName: profile.name,
          blackName: fr.name,
          friendCode: fr.code
        });
      };

      const rmBtn = document.createElement('button');
      rmBtn.className = 'px-1.5 py-1 rounded bg-slate-800 hover:bg-rose-900 text-xs text-slate-300 border border-slate-600';
      rmBtn.textContent = '×';
      rmBtn.title = 'Remove friend';
      rmBtn.onclick = () => social.removeFriend(fr.code);

      actions.append(chBtn, p2Btn, rmBtn);
      card.append(left, actions);
      fList.appendChild(card);
    });
  }

  // Challenges Inbox & Sent
  const challenges = social.getChallenges();
  const pendingIncoming = challenges.filter((c) => c.incoming && c.status === 'pending').length;
  document.getElementById('btnFriends').textContent = pendingIncoming > 0 ? `FRIENDS (${pendingIncoming})` : 'FRIENDS';

  const cList = document.getElementById('challengesList');
  cList.innerHTML = '';
  if (challenges.length === 0) {
    cList.innerHTML = '<div class="text-xs text-slate-400 italic">No active challenges. Send one to a friend!</div>';
  } else {
    challenges.forEach((ch) => {
      const card = document.createElement('div');
      card.className = 'p-2 rounded bg-slate-900/80 border border-slate-700 space-y-1.5';
      const dirLabel = ch.incoming ? `FROM ${ch.fromName}` : `TO ${ch.toName}`;
      const statusBadge =
        ch.status === 'accepted'
          ? 'text-emerald-300'
          : ch.status === 'declined'
            ? 'text-rose-300'
            : 'text-amber-300';
      const header = document.createElement('div');
      header.className = 'flex items-center justify-between text-xs';
      header.innerHTML = `<span class="font-bold text-slate-100">${dirLabel} • ${(ch.variant || 'standard').toUpperCase()}</span><span class="${statusBadge} font-bold uppercase">${ch.status}</span>`;
      card.appendChild(header);

      if (ch.note) {
        const noteEl = document.createElement('div');
        noteEl.className = 'text-xs italic text-slate-300';
        noteEl.textContent = `"${ch.note}"`;
        card.appendChild(noteEl);
      }

      const row = document.createElement('div');
      row.className = 'flex flex-wrap gap-1.5';

      const copyBtn = document.createElement('button');
      copyBtn.className = 'px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs text-cyan-300';
      copyBtn.textContent = 'COPY LINK';
      copyBtn.onclick = async () => {
        const url = buildChallengeShareUrl(ch);
        await copyText(url);
        document.getElementById('challengeShareFeedback').textContent = `Copied invite link for ${ch.toName}!`;
        SFX.play('select');
      };
      row.appendChild(copyBtn);

      if (ch.status === 'pending') {
        const acceptBtn = document.createElement('button');
        acceptBtn.className = 'px-2 py-0.5 rounded bg-emerald-700 hover:bg-emerald-600 border border-emerald-400 text-xs text-white';
        acceptBtn.textContent = ch.roomCode ? `JOIN ${ch.roomCode}` : 'PLAY NOW';
        acceptBtn.onclick = () => acceptChallenge(ch, false);
        row.appendChild(acceptBtn);

        if (ch.incoming) {
          const decBtn = document.createElement('button');
          decBtn.className = 'px-2 py-0.5 rounded bg-rose-900 hover:bg-rose-800 border border-rose-500 text-xs text-rose-100';
          decBtn.textContent = 'DECLINE';
          decBtn.onclick = () => social.respondChallenge(ch.id, 'declined');
          row.appendChild(decBtn);
        }
      }
      card.appendChild(row);
      cList.appendChild(card);
    });
  }
}

async function acceptChallenge(challenge, force2P = false) {
  social.respondChallenge(challenge.id, 'accepted');
  const profile = social.getProfile();

  if (!force2P && challenge.roomCode && mp && mp.lanAvailable) {
    try {
      const joined = await mp.joinLanRoom({ code: challenge.roomCode, profile });
      const mv = joined.room.state
        ? deserializeMultiverse(joined.room.state)
        : Multiverse.createVariant(challenge.variant);
      APP.opponentFriendCode = challenge.fromCode || null;
      enterMultiplayerMatch(mv, challenge.variant);
      return;
    } catch {
      // Fall through to local 2P hotseat if room closed
    }
  }

  const whiteName = challenge.challengerSide === 'w' ? challenge.fromName : profile.name;
  const blackName = challenge.challengerSide === 'w' ? profile.name : challenge.fromName;
  start2PMatch(true, {
    variant: challenge.variant || 'standard',
    whiteName,
    blackName,
    clockMinutes: challenge.clockMinutes || 0,
    friendCode: challenge.fromCode || null
  });
}

function showIncomingChallengeModal(challenge) {
  APP.pendingIncomingChallenge = challenge;
  document.getElementById('incomingChTitle').textContent = `${challenge.fromName.toUpperCase()} CHALLENGES YOU!`;
  const varName = (GAME_VARIANTS[challenge.variant] || GAME_VARIANTS.standard).name;
  const roomTxt = challenge.roomCode ? ` • Live Room: ${challenge.roomCode}` : '';
  document.getElementById('incomingChDetails').textContent =
    `Variant: ${varName} • Challenger plays ${challenge.challengerSide === 'w' ? 'White' : 'Black'}${roomTxt}`;
  document.getElementById('incomingChNote').textContent = challenge.note ? `"${challenge.note}"` : '';
  document.getElementById('incomingChallengeModal').classList.remove('hidden');
}

async function refreshLanRoomsUI() {
  const badge = document.getElementById('mpServerStatusBadge');
  const listEl = document.getElementById('lanRoomsList');
  if (!mp) return;

  const available = await mp.detectLanServer();
  if (available) {
    badge.textContent = 'LAN SERVER READY (LOCALHOST:8000)';
    badge.className = 'px-2 py-0.5 rounded text-xs bg-emerald-950 border border-emerald-400 text-emerald-300 font-bold';
    const rooms = await mp.listLanRooms();
    listEl.innerHTML = '';
    if (rooms.length === 0) {
      listEl.innerHTML = '<div class="text-slate-400 italic">No active LAN rooms yet — click HOST LIVE ROOM to start one!</div>';
    } else {
      rooms.forEach((r) => {
        const row = document.createElement('div');
        row.className = 'flex items-center justify-between gap-2 p-2 rounded bg-slate-950/70 border border-slate-700';
        const wName = r.players.w?.name || 'Open';
        const bName = r.players.b?.name || 'Open';
        row.innerHTML = `<span><strong class="text-cyan-300">${r.code}</strong> • ${r.variant.toUpperCase()} • W: ${wName} vs B: ${bName}</span>`;
        const btn = document.createElement('button');
        btn.className = 'px-2 py-0.5 rounded bg-violet-700 hover:bg-violet-600 text-white border border-violet-400';
        btn.textContent = r.status === 'waiting' ? 'JOIN' : 'WATCH/REJOIN';
        btn.onclick = () => joinLanRoomByCode(r.code);
        row.appendChild(btn);
        listEl.appendChild(row);
      });
    }
  } else {
    badge.textContent = 'STATIC MODE — P2P, TAB-SYNC & TURN LINKS READY';
    badge.className = 'px-2 py-0.5 rounded text-xs bg-amber-950 border border-amber-400 text-amber-300';
    listEl.innerHTML =
      '<div class="text-slate-400">Running on static hosting (GitHub Pages). Use <strong>TAB-SYNC</strong>, <strong>DIRECT P2P WEBRTC</strong>, or <strong>SHAREABLE TURN LINKS</strong> below — or run <code>python scripts/serve.py</code> on localhost:8000 for LAN rooms!</div>';
  }
}

async function joinLanRoomByCode(code) {
  const feedback = document.getElementById('mpActionFeedback');
  try {
    const data = await mp.joinLanRoom({ code, profile: getPlayerProfileForRoom() });
    const mv = data.room.state
      ? deserializeMultiverse(data.room.state)
      : Multiverse.createVariant(data.room.variant);
    enterMultiplayerMatch(mv, data.room.variant);
  } catch (err) {
    feedback.textContent = err.message;
    SFX.play('error');
  }
}

function renderRoomChat(chatLog) {
  const box = document.getElementById('mpChatList');
  box.innerHTML = '';
  chatLog.forEach((msg) => {
    const line = document.createElement('div');
    const isSys = msg.sender === 'SYSTEM';
    line.className = isSys ? 'text-amber-300 italic' : 'text-slate-200';
    line.textContent = isSys ? msg.text : `${msg.sender}: ${msg.text}`;
    box.appendChild(line);
  });
  box.scrollTop = box.scrollHeight;
}

function setTutorialTab(idx) {
  document.getElementById('tutorialContent').innerHTML = TUTORIAL_PAGES[idx] || TUTORIAL_PAGES[0];
  document.querySelectorAll('.tut-tab-btn').forEach((b, i) => {
    b.className =
      i === idx
        ? 'tut-tab-btn font-pixel text-[8px] px-2.5 py-2 rounded-t bg-amber-500 text-slate-950'
        : 'tut-tab-btn font-pixel text-[8px] px-2.5 py-2 rounded-t bg-slate-800 text-slate-300 hover:bg-slate-700';
  });
}

/* ============================================================================
 * Account System, 8-Tier Rank Ladder, Leaderboard & Match History UI
 * ============================================================================ */

function setAccountTab(idx) {
  const safeIdx = idx === 3 && !accounts.isAdmin() ? 0 : idx;
  const tabs = ['accTabProfile', 'accTabLeaderboard', 'accTabHistory', 'accTabAdmin'];
  tabs.forEach((id, i) => {
    document.getElementById(id).classList.toggle('hidden', i !== safeIdx);
  });
  document.querySelectorAll('.acc-tab-btn').forEach((b, i) => {
    const isAdminTab = i === 3;
    const hideAdmin = isAdminTab && !accounts.isAdmin();
    b.className = `${hideAdmin ? 'hidden ' : ''}acc-tab-btn font-pixel text-[8px] px-3 py-2 rounded-t ${
      i === safeIdx
        ? isAdminTab
          ? 'bg-rose-500 text-slate-950'
          : 'bg-emerald-500 text-slate-950'
        : isAdminTab
          ? 'bg-rose-950 text-rose-200 hover:bg-rose-900'
          : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
    }`;
  });
  if (safeIdx === 1) renderLeaderboardUI();
  if (safeIdx === 3) renderAdminPanelUI();
}

function renderAccountAndRankUI() {
  const player = accounts.getActivePlayer();
  const prog = getRankProgress(player.rating);
  const tier = prog.current;

  // Top HUD Account & Rank Pill
  const hudBtn = document.getElementById('btnAccount');
  const shortName = (player.isGuest ? 'GUEST' : player.displayName).slice(0, 10).toUpperCase();
  const adminPrefix = accounts.isAdmin() ? '★ ' : '';
  hudBtn.textContent = `${adminPrefix}${tier.icon} ${player.rating} • ${shortName}`;
  hudBtn.className = `retro-btn px-2 py-1.5 text-[8px] ${tier.badgeClass}`;
  document.getElementById('btnAccAdminTab').classList.toggle('hidden', !accounts.isAdmin());
  document.getElementById('accAdminBadge').classList.toggle('hidden', !accounts.isAdmin());
  renderGodPanelUI();

  // Backend Mode Badge
  const backendBadge = document.getElementById('accountBackendBadge');
  if (accounts.getBackendMode() === 'server') {
    backendBadge.textContent = 'SQLITE SERVER (LOCALHOST:8000)';
    backendBadge.className = 'px-2 py-0.5 rounded text-xs bg-emerald-950 border border-emerald-400 text-emerald-300 font-bold';
  } else {
    backendBadge.textContent = 'BROWSER VAULT (GITHUB PAGES)';
    backendBadge.className = 'px-2 py-0.5 rounded text-xs bg-slate-800 border border-cyan-400 text-cyan-300';
  }

  // Guest vs Signed-In View
  const guestView = document.getElementById('accGuestAuthView');
  const signedView = document.getElementById('accSignedInView');
  document
    .getElementById('btnResetLocalVault')
    .classList.toggle('hidden', accounts.getBackendMode() === 'server');
  if (player.isGuest) {
    guestView.classList.remove('hidden');
    signedView.classList.add('hidden');
    document.getElementById('accGuestSummary').textContent =
      `Session Rating: ${player.rating} Elo (${tier.icon} ${tier.name}) • ${player.wins}W-${player.losses}L-${player.draws}D. Create a free account to persist your rank!`;
  } else {
    guestView.classList.add('hidden');
    signedView.classList.remove('hidden');
    drawSpriteToCanvas(document.getElementById('accAvatarCanvas'), 'w', player.avatarPiece || 'N', APP.theme);
    document.getElementById('accDisplayTitle').textContent = player.displayName;
    document.getElementById('accUserSub').textContent = `@${player.username} • ${player.friendCode}`;

    const badge = document.getElementById('accRankBadge');
    badge.textContent = `${tier.icon} ${tier.name.toUpperCase()}`;
    badge.className = `px-2.5 py-1 rounded border font-pixel text-[9px] ${tier.badgeClass}`;

    document.getElementById('accEloValue').textContent = String(player.rating);
    document.getElementById('accPeakEloValue').textContent = String(player.peakRating || player.rating);
    document.getElementById('accRecordValue').textContent = `${player.wins} - ${player.losses} - ${player.draws}`;
    document.getElementById('accStreakValue').textContent = `${player.streak || 0} (Best: ${player.bestStreak || 0})`;

    document.getElementById('accProgressLabel').textContent = prog.next
      ? `${prog.pointsToNext} Elo to ${prog.next.icon} ${prog.next.name} (${prog.next.min})`
      : 'MAX TIER ACHIEVED — 5D GRANDMASTER!';
    document.getElementById('accProgressPct').textContent = `${prog.percent}%`;
    document.getElementById('accProgressFill').style.width = `${prog.percent}%`;

    document.getElementById('inputAccEditName').value = player.displayName;
    document.getElementById('selectAccEditAvatar').value = player.avatarPiece || 'N';
  }

  // 8-Tier Rank Ladder Cards
  const tiersGrid = document.getElementById('rankTiersGrid');
  tiersGrid.innerHTML = '';
  RANK_TIERS.forEach((t) => {
    const isCurrent = t.id === tier.id;
    const card = document.createElement('div');
    card.className = `p-2 rounded border ${isCurrent ? 'ring-2 ring-white bg-slate-800 border-emerald-400' : 'bg-slate-900/70 border-slate-700'}`;
    const rangeTxt = t.max === Infinity ? `${t.min}+` : `${t.min}–${t.max}`;
    card.innerHTML = `
      <div class="font-bold text-slate-100">${t.icon} ${t.name}</div>
      <div class="text-[11px] text-slate-400 mt-0.5">${rangeTxt} Elo${isCurrent ? ' • YOU' : ''}</div>
    `;
    tiersGrid.appendChild(card);
  });

  // Recent Rated Match History
  const histEl = document.getElementById('matchHistoryList');
  const history = player.matchHistory || [];
  if (history.length === 0) {
    histEl.innerHTML =
      '<div class="text-xs text-slate-400 italic">No rated matches played yet. Challenge Chrono-AI or play a Multiplayer match to earn Elo!</div>';
  } else {
    histEl.innerHTML = '';
    history.forEach((m) => {
      const row = document.createElement('div');
      row.className = 'p-2 rounded bg-slate-900/80 border border-slate-700 flex items-center justify-between gap-2 text-xs';
      const outcomeCls =
        m.outcome === 'win'
          ? 'text-emerald-300 font-bold'
          : m.outcome === 'loss'
            ? 'text-rose-300 font-bold'
            : 'text-amber-300 font-bold';
      const deltaSign = m.ratingDelta >= 0 ? '+' : '';
      const deltaCls = m.ratingDelta >= 0 ? 'text-emerald-300 font-bold' : 'text-rose-300 font-bold';
      row.innerHTML = `
        <div>
          <span class="${outcomeCls}">${m.outcome.toUpperCase()}</span>
          <span class="text-slate-200"> vs ${m.opponentName} (${m.opponentRating})</span>
          <div class="text-[11px] text-slate-400">${(m.mode || 'ai').toUpperCase()} &bull; ${(m.variant || 'standard').toUpperCase()}</div>
        </div>
        <div class="text-right shrink-0">
          <div class="${deltaCls}">${deltaSign}${m.ratingDelta} Elo</div>
          <div class="text-[11px] text-slate-400">${m.ratingBefore} &rarr; ${m.ratingAfter}</div>
        </div>
      `;
      histEl.appendChild(row);
    });
  }
}

async function renderLeaderboardUI() {
  const includeAI = document.getElementById('chkLeaderboardAI').checked;
  const tbody = document.getElementById('leaderboardTableBody');
  const rows = await accounts.fetchLeaderboard(includeAI);
  const active = accounts.getActivePlayer();

  tbody.innerHTML = '';
  if (rows.length === 0) {
    tbody.innerHTML = '<tr><td colspan="6" class="px-3 py-4 text-center text-slate-400 italic">No ranked players yet. Create an account to claim #1!</td></tr>';
    return;
  }

  rows.forEach((r) => {
    const isMe = !active.isGuest && !r.isAI && r.username.toLowerCase() === active.username.toLowerCase();
    const tr = document.createElement('tr');
    tr.className = isMe ? 'bg-emerald-950/50 text-emerald-200 font-bold' : 'text-slate-200';
    tr.innerHTML = `
      <td class="px-2.5 py-1.5 font-bold">#${r.rank}</td>
      <td class="px-2.5 py-1.5">${r.displayName}${r.isAI ? ' <span class="text-[10px] px-1 rounded bg-indigo-900 text-indigo-200">AI</span>' : ''}${isMe ? ' <span class="text-[10px] px-1 rounded bg-emerald-800 text-emerald-100">YOU</span>' : ''}</td>
      <td class="px-2.5 py-1.5">${r.tier.icon} ${r.tier.name}</td>
      <td class="px-2.5 py-1.5 font-bold text-amber-300">${r.rating}</td>
      <td class="px-2.5 py-1.5">${r.wins}-${r.losses}-${r.draws}</td>
      <td class="px-2.5 py-1.5">${r.winRate}%</td>
    `;
    tbody.appendChild(tr);
  });
}

async function renderAdminPanelUI() {
  const listEl = document.getElementById('adminAccountsList');
  const fb = document.getElementById('adminFeedback');
  if (!accounts.isAdmin()) {
    listEl.innerHTML = '';
    return;
  }
  try {
    const all = await accounts.adminListAccounts();
    const me = accounts.getActivePlayer();
    listEl.innerHTML = '';
    if (all.length === 0) {
      listEl.innerHTML = '<div class="text-xs text-slate-400 italic">No registered accounts found.</div>';
      return;
    }
    all.forEach((acc) => {
      const isSelf = acc.username.toLowerCase() === me.username.toLowerCase();
      const row = document.createElement('div');
      row.className = 'p-2.5 rounded bg-slate-900/85 border border-slate-700 flex flex-wrap items-center justify-between gap-2 text-xs';

      const info = document.createElement('div');
      info.innerHTML = `
        <div class="font-bold text-slate-100">${acc.displayName} <span class="text-slate-400">@${acc.username}</span> ${acc.role === 'admin' ? '<span class="px-1 py-0.5 rounded bg-rose-900 text-rose-100 text-[10px]">ADMIN</span>' : ''}</div>
        <div class="text-slate-400">${acc.wins}W-${acc.losses}L-${acc.draws}D &bull; Code: ${acc.friendCode}</div>
      `;

      const controls = document.createElement('div');
      controls.className = 'flex flex-wrap items-center gap-1.5';

      const eloInput = document.createElement('input');
      eloInput.type = 'number';
      eloInput.min = '400';
      eloInput.max = '4000';
      eloInput.value = String(acc.rating);
      eloInput.className = 'w-20 px-1.5 py-1 rounded bg-slate-800 border border-slate-600 text-amber-300 font-bold';

      const roleSelect = document.createElement('select');
      roleSelect.className = 'px-1.5 py-1 rounded bg-slate-800 border border-slate-600 text-slate-100';
      roleSelect.innerHTML = '<option value="user">user</option><option value="admin">admin</option>';
      roleSelect.value = acc.role || 'user';
      roleSelect.disabled = isSelf;

      const saveBtn = document.createElement('button');
      saveBtn.className = 'px-2 py-1 rounded bg-emerald-700 hover:bg-emerald-600 text-white border border-emerald-400';
      saveBtn.textContent = 'SAVE';
      saveBtn.onclick = async () => {
        try {
          await accounts.adminUpdateAccount({
            username: acc.username,
            rating: Number(eloInput.value),
            role: roleSelect.value
          });
          fb.textContent = `Updated @${acc.username} (Elo ${eloInput.value}, role ${roleSelect.value}).`;
          renderAccountAndRankUI();
          renderAdminPanelUI();
          SFX.play('submit');
        } catch (err) {
          fb.textContent = err.message;
          SFX.play('error');
        }
      };

      const resetBtn = document.createElement('button');
      resetBtn.className = 'px-2 py-1 rounded bg-amber-800 hover:bg-amber-700 text-amber-100 border border-amber-500';
      resetBtn.textContent = 'RESET';
      resetBtn.onclick = async () => {
        try {
          await accounts.adminUpdateAccount({
            username: acc.username,
            rating: 1200,
            role: roleSelect.value,
            resetStats: true
          });
          fb.textContent = `Reset stats for @${acc.username} to 1200 Elo.`;
          renderAccountAndRankUI();
          renderAdminPanelUI();
          SFX.play('undo');
        } catch (err) {
          fb.textContent = err.message;
          SFX.play('error');
        }
      };

      controls.append(eloInput, roleSelect, saveBtn, resetBtn);

      if (!isSelf) {
        const delBtn = document.createElement('button');
        delBtn.className = 'px-2 py-1 rounded bg-rose-900 hover:bg-rose-800 text-rose-100 border border-rose-500';
        delBtn.textContent = 'DEL';
        delBtn.onclick = async () => {
          try {
            await accounts.adminDeleteAccount(acc.username);
            fb.textContent = `Deleted account @${acc.username}.`;
            renderAdminPanelUI();
            SFX.play('capture');
          } catch (err) {
            fb.textContent = err.message;
            SFX.play('error');
          }
        };
        controls.appendChild(delBtn);
      }

      row.append(info, controls);
      listEl.appendChild(row);
    });
  } catch (err) {
    fb.textContent = err.message;
  }
}

/* ============================================================================
 * Admin Game Sandbox ("God Panel") — Piece Painter, Chaos Powers & AI-vs-AI
 * ============================================================================ */

function setGodPanelStatus(msg) {
  const el = document.getElementById('godPanelStatus');
  if (el) el.textContent = msg;
}

function renderGodPanelBrushPreview() {
  const canvas = document.getElementById('paintBrushPreview');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  if (APP.adminSandbox.paintPiece === 'ERASE') {
    ctx.strokeStyle = '#fb7185';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(7, 7);
    ctx.lineTo(25, 25);
    ctx.moveTo(25, 7);
    ctx.lineTo(7, 25);
    ctx.stroke();
    return;
  }
  drawSpriteToCanvas(canvas, APP.adminSandbox.paintColor, APP.adminSandbox.paintPiece, APP.theme);
}

function renderGodPanelUI() {
  const isAdmin = accounts.isAdmin();
  const hudBtn = document.getElementById('btnGodPanel');
  const drawer = document.getElementById('adminGameDrawer');
  const canvas = document.getElementById('multiverseCanvas');

  if (hudBtn) hudBtn.classList.toggle('hidden', !isAdmin);

  if (!isAdmin) {
    if (drawer) drawer.classList.add('hidden');
    if (APP.adminSandbox.aiVsAi) {
      APP.adminSandbox.aiVsAi = false;
      clearAllTimers();
    }
    APP.adminSandbox.godMode = false;
    APP.adminSandbox.paintMode = false;
    if (canvas) {
      canvas.classList.remove('cursor-crosshair');
    }
    return;
  }

  const godBtn = document.getElementById('btnGodModeToggle');
  if (godBtn) {
    godBtn.textContent = APP.adminSandbox.godMode ? 'GOD MODE:ON' : 'GOD MODE:OFF';
    godBtn.className = APP.adminSandbox.godMode
      ? 'retro-btn bg-amber-600 text-slate-950 border-amber-300 px-2 py-1.5 text-[8px] font-bold'
      : 'retro-btn bg-slate-800 text-slate-200 border-slate-500 px-2 py-1.5 text-[8px]';
  }

  const aiBtn = document.getElementById('btnAiVsAiToggle');
  if (aiBtn) {
    aiBtn.textContent = APP.adminSandbox.aiVsAi ? 'AI VS AI:ON' : 'AI VS AI:OFF';
    aiBtn.className = APP.adminSandbox.aiVsAi
      ? 'retro-btn bg-cyan-500 text-slate-950 border-cyan-200 px-2 py-1.5 text-[8px] font-bold'
      : 'retro-btn bg-slate-800 text-cyan-200 border-cyan-500 px-2 py-1.5 text-[8px]';
  }

  const paintBtn = document.getElementById('btnPaintModeToggle');
  if (paintBtn) {
    paintBtn.textContent = APP.adminSandbox.paintMode ? 'PAINT:ON' : 'PAINT:OFF';
    paintBtn.className = APP.adminSandbox.paintMode
      ? 'retro-btn bg-emerald-500 text-slate-950 border-emerald-200 px-2 py-1 text-[8px] font-bold'
      : 'retro-btn bg-slate-800 text-slate-200 border-slate-500 px-2 py-1 text-[8px]';
  }

  if (canvas) {
    canvas.classList.toggle('cursor-crosshair', APP.adminSandbox.paintMode);
  }

  renderGodPanelBrushPreview();
}

function runAdminChaosAction(label, mutatorFn, sfxName = 'branch') {
  if (!accounts.isAdmin() || !APP.mv) return;
  const wasAiVsAi = APP.adminSandbox.aiVsAi;
  if (APP.aiBusy) {
    clearAllTimers();
    APP.adminSandbox.aiVsAi = false;
  }

  const snapshot = APP.mv.clone();
  const detail = mutatorFn(APP.mv);
  if (detail === false) {
    SFX.play('error');
    setGodPanelStatus(`${label}: nothing to change right now.`);
    return;
  }

  APP.gameOver = false;
  document.getElementById('gameOverModal').classList.add('hidden');
  APP.turnHistory.push(snapshot);
  if (APP.turnHistory.length > 60) APP.turnHistory.shift();
  APP.turnStartMv = APP.mv.clone();
  APP.stagedHistory = [];
  APP.stagedNotations = [];
  APP.selected = null;
  APP.hoveredMove = null;
  APP.adminSandbox.chaosUsedThisMatch = true;

  updateSelectionOverlay();
  refreshThreatAndHUDState();
  renderStackTimelineTabs();
  renderGodPanelUI();
  SFX.play(sfxName);
  setGodPanelStatus(typeof detail === 'string' ? detail : `${label} activated!`);

  if (wasAiVsAi && APP.adminSandbox.aiVsAi && !APP.gameOver) {
    scheduleTimer(() => runAdminAiVsAiStep(), 420);
  }
}

function runAdminAiVsAiStep() {
  if (!accounts.isAdmin() || !APP.adminSandbox.aiVsAi || !APP.mv || APP.gameOver) {
    APP.adminSandbox.aiVsAi = false;
    renderGodPanelUI();
    return;
  }
  if (APP.aiBusy) return;

  APP.aiBusy = true;
  APP.adminSandbox.chaosUsedThisMatch = true;
  const sideLabel = APP.mv.activePlayer === 'w' ? 'WHITE' : 'BLACK';
  const lvl = APP.adminSandbox.aiVsAiLevel || 3;
  const overlay = document.getElementById('aiThinkingOverlay');
  document.getElementById('aiThinkingLabel').textContent =
    `AI-VS-AI: ${sideLabel} (LV.${lvl} ${AI_TIER_NAMES[lvl - 1]})`;
  overlay.classList.remove('hidden');
  refreshThreatAndHUDState();

  scheduleTimer(() => {
    if (!accounts.isAdmin() || !APP.adminSandbox.aiVsAi || APP.gameOver) {
      overlay.classList.add('hidden');
      APP.aiBusy = false;
      renderGodPanelUI();
      return;
    }

    const aiMoves = computeAIMoveset(APP.mv, lvl);
    if (!aiMoves || aiMoves.length === 0) {
      overlay.classList.add('hidden');
      APP.aiBusy = false;
      APP.adminSandbox.aiVsAi = false;
      renderGodPanelUI();
      const winnerColor = APP.mv.activePlayer === 'w' ? 'b' : 'w';
      const inCheck = APP.currentThreats.length > 0;
      SFX.play('win');
      showGameOver(
        inCheck ? 'AI-VS-AI CHECKMATE' : 'AI-VS-AI STALEMATE',
        inCheck ? `${winnerColor === 'w' ? 'WHITE' : 'BLACK'} AI WINS!` : 'CHRONO-AI DRAW!',
        `Spectator battle ended at Lv.${lvl} (${AI_TIER_NAMES[lvl - 1]}).`
      );
      return;
    }

    let idx = 0;
    function playNextSpectatorMove() {
      if (!accounts.isAdmin() || !APP.adminSandbox.aiVsAi || APP.gameOver) {
        overlay.classList.add('hidden');
        APP.aiBusy = false;
        renderGodPanelUI();
        return;
      }
      if (idx < aiMoves.length) {
        const m = aiMoves[idx++];
        APP.stagedHistory.push(APP.mv.clone());
        APP.stagedNotations.push(formatMoveNotation(m, isClassicGame()));
        applyMoveToMultiverse(APP.mv, m, true);
        if (m.isBranch) SFX.play('branch');
        else if (m.isParallel) SFX.play('jump');
        else if (m.captured) SFX.play('capture');
        else SFX.play('move');
        refreshThreatAndHUDState();
        renderStackTimelineTabs();
        scheduleTimer(playNextSpectatorMove, 280);
      } else {
        overlay.classList.add('hidden');
        APP.aiBusy = false;
        commitSubmitTurn();
      }
    }
    playNextSpectatorMove();
  }, 220);
}

/* ============================================================================
 * Input Binding & Boot Sequence
 * ============================================================================ */

function findSquareInActiveView(clientX, clientY) {
  if (is3DViewMode() && renderer3d) {
    return renderer3d.findSquareAtScreenPos(clientX, clientY);
  }
  return renderer.findSquareAtScreenPos(clientX, clientY);
}

function bindCanvasEvents(canvas) {
  canvas.addEventListener('contextmenu', (e) => {
    if (is3DViewMode()) e.preventDefault();
  });

  canvas.addEventListener('mousedown', (e) => {
    if (e.button !== 0 && !(is3DViewMode() && (e.button === 1 || e.button === 2))) return;
    APP.isDragging = true;
    APP.dragMoved = false;
    APP.dragStartX = e.clientX;
    APP.dragStartY = e.clientY;
    APP.camStartX = APP.camX;
    APP.camStartY = APP.camY;

    if (is3DViewMode()) {
      const s = APP.stack3d;
      s.dragMode = e.shiftKey || e.button === 2 || e.button === 1 ? 'pan' : 'orbit';
      s.dragStartYaw = s.yaw;
      s.dragStartPitch = s.pitch;
      s.dragStartTargetX = s.camTargetX;
      s.dragStartTargetZ = s.camTargetZ;
    }
  });

  window.addEventListener('mousemove', (e) => {
    if (APP.isDragging) {
      const dx = e.clientX - APP.dragStartX;
      const dy = e.clientY - APP.dragStartY;
      if (Math.hypot(dx, dy) > 5) APP.dragMoved = true;

      if (is3DViewMode()) {
        const s = APP.stack3d;
        if (s.dragMode === 'pan') {
          s.camTargetX = s.targetX = s.dragStartTargetX - dx * 0.85;
          s.camTargetZ = s.targetZ = s.dragStartTargetZ + dy * 0.85;
        } else {
          s.yaw = s.targetYaw = s.dragStartYaw - dx * 0.0085;
          s.pitch = s.targetPitch = Math.max(0.18, Math.min(1.42, s.dragStartPitch + dy * 0.0075));
        }
      } else {
        APP.camX = APP.targetCamX = APP.camStartX - dx / APP.zoom;
        APP.camY = APP.targetCamY = APP.camStartY - dy / APP.zoom;
      }
      return;
    }

    if (APP.selected && e.target === canvas) {
      const hit = findSquareInActiveView(e.clientX, e.clientY);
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
      const hit = findSquareInActiveView(e.clientX, e.clientY);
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
      if (is3DViewMode()) {
        const s = APP.stack3d;
        const factor = e.deltaY < 0 ? 0.9 : 1.11;
        s.distance = s.targetDistance = Math.max(240, Math.min(2650, s.distance * factor));
        return;
      }
      const rect = canvas.getBoundingClientRect();
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;
      const before = renderer.screenToWorld(sx, sy);
      const factor = e.deltaY < 0 ? 1.12 : 0.89;
      APP.zoom = APP.targetZoom = Math.max(0.32, Math.min(3.0, APP.zoom * factor));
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
        if (is3DViewMode()) {
          APP.stack3d.dragMode = 'orbit';
          APP.stack3d.dragStartYaw = APP.stack3d.yaw;
          APP.stack3d.dragStartPitch = APP.stack3d.pitch;
        }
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
        if (is3DViewMode()) {
          const s = APP.stack3d;
          s.yaw = s.targetYaw = s.dragStartYaw - dx * 0.0085;
          s.pitch = s.targetPitch = Math.max(0.18, Math.min(1.42, s.dragStartPitch + dy * 0.0075));
        } else {
          APP.camX = APP.targetCamX = APP.camStartX - dx / APP.zoom;
          APP.camY = APP.targetCamY = APP.camStartY - dy / APP.zoom;
        }
      } else if (e.touches.length === 2 && APP.pinchDist) {
        const newDist = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
        const ratio = newDist / APP.pinchDist;
        if (is3DViewMode()) {
          const s = APP.stack3d;
          s.distance = s.targetDistance = Math.max(240, Math.min(2650, s.distance / ratio));
        } else {
          APP.zoom = APP.targetZoom = Math.max(0.32, Math.min(3.0, APP.zoom * ratio));
        }
        APP.pinchDist = newDist;
      }
    },
    { passive: true }
  );

  canvas.addEventListener('touchend', (e) => {
    if (APP.isDragging && !APP.dragMoved && e.changedTouches.length === 1) {
      const t = e.changedTouches[0];
      const hit = findSquareInActiveView(t.clientX, t.clientY);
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

/* ============================================================================
 * Interactive Chess Openings Guide, Mini-Board Stepper & Live Book Detector
 * ============================================================================ */

function drawOpeningMiniBoard(
  board,
  lastMove,
  flipped = false,
  canvasId = 'openingPreviewCanvas',
  arrowColor = '#39ff14'
) {
  const canvas = document.getElementById(canvasId);
  if (!canvas || !board) return;
  const ctx = canvas.getContext('2d');
  const size = canvas.width || 240;
  const sq = size / 8;
  const themeId = APP.theme || '8bit';
  const theme = getTheme(themeId);

  ctx.clearRect(0, 0, size, size);
  ctx.imageSmoothingEnabled = !theme.pixelated;

  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      const vx = flipped ? 7 - x : x;
      const vy = flipped ? 7 - y : y;
      const sx = vx * sq;
      const sy = vy * sq;
      const isDark = (x + y) % 2 === 1;
      ctx.fillStyle = isDark ? theme.darkPlayable : theme.lightPlayable;
      ctx.fillRect(sx, sy, sq, sq);

      if (
        lastMove &&
        ((lastMove.from.x === x && lastMove.from.y === y) ||
          (lastMove.to.x === x && lastMove.to.y === y))
      ) {
        ctx.fillStyle = arrowColor === '#39ff14' ? 'rgba(57, 255, 20, 0.28)' : 'rgba(232, 121, 249, 0.32)';
        ctx.fillRect(sx, sy, sq, sq);
      }

      const piece = board.grid[y][x];
      if (piece) {
        const sp = getSprite(piece.color, piece.type, themeId);
        if (sp) {
          ctx.drawImage(sp, sx + 2, sy + 2, sq - 4, sq - 4);
        }
      }
    }
  }

  // Coordinates along bottom & left edges
  ctx.font = 'bold 9px monospace';
  ctx.fillStyle = theme.coordColor || 'rgba(255,255,255,0.65)';
  ctx.textAlign = 'left';
  for (let vy = 0; vy < 8; vy++) {
    const ly = flipped ? 7 - vy : vy;
    ctx.fillText(String(8 - ly), 2, vy * sq + 9);
  }
  ctx.textAlign = 'right';
  for (let vx = 0; vx < 8; vx++) {
    const lx = flipped ? 7 - vx : vx;
    ctx.fillText('abcdefgh'[lx], (vx + 1) * sq - 2, size - 2);
  }

  // Neon move arrow for current ply
  if (lastMove) {
    const fx = ((flipped ? 7 - lastMove.from.x : lastMove.from.x) + 0.5) * sq;
    const fy = ((flipped ? 7 - lastMove.from.y : lastMove.from.y) + 0.5) * sq;
    const tx = ((flipped ? 7 - lastMove.to.x : lastMove.to.x) + 0.5) * sq;
    const ty = ((flipped ? 7 - lastMove.to.y : lastMove.to.y) + 0.5) * sq;
    const angle = Math.atan2(ty - fy, tx - fx);
    const head = 8;

    ctx.save();
    ctx.strokeStyle = arrowColor;
    ctx.fillStyle = arrowColor;
    ctx.globalAlpha = 0.88;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(fx, fy);
    ctx.lineTo(tx - Math.cos(angle) * 5, ty - Math.sin(angle) * 5);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.lineTo(tx - head * Math.cos(angle - 0.45), ty - head * Math.sin(angle - 0.45));
    ctx.lineTo(tx - head * Math.cos(angle + 0.45), ty - head * Math.sin(angle + 0.45));
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

function syncSecretOpeningsBadges() {
  const unlocked = Boolean(APP.openings.secretsUnlocked);
  const countersOn = unlocked && Boolean(APP.openings.countersEnabled);
  const visible = getVisibleOpenings(unlocked);
  const badge = document.getElementById('openingsTotalBadge');
  if (badge) {
    badge.textContent = unlocked
      ? `${visible.length} OPENINGS (16 SECRET UNLOCKED)`
      : `${visible.length} OPENINGS`;
  }
  const lockedHint = document.getElementById('secretLockedHint');
  if (lockedHint) lockedHint.classList.toggle('hidden', unlocked);

  const vaultBtn = document.getElementById('btnOpenSecretVault');
  if (vaultBtn) vaultBtn.classList.toggle('hidden', !unlocked);

  const opCounterBtn = document.getElementById('btnOpViewCounter');
  if (opCounterBtn) opCounterBtn.classList.toggle('hidden', !countersOn);

  const toggleOpeningsBtn = document.getElementById('btnToggleCountersInOpenings');
  if (toggleOpeningsBtn) {
    toggleOpeningsBtn.classList.toggle('hidden', !unlocked);
    toggleOpeningsBtn.textContent = countersOn ? 'COUNTERS:ON' : 'COUNTERS:OFF';
    toggleOpeningsBtn.className = `${unlocked ? '' : 'hidden '}px-2.5 py-1.5 rounded border text-xs font-bold cursor-pointer ${
      countersOn
        ? 'bg-fuchsia-900 hover:bg-fuchsia-800 border-fuchsia-400 text-amber-200'
        : 'bg-slate-800 hover:bg-slate-700 border-slate-500 text-slate-300'
    }`;
  }

  const toggleVaultBtn = document.getElementById('btnToggleCountersInVault');
  if (toggleVaultBtn) {
    toggleVaultBtn.textContent = countersOn ? 'COUNTERS:ON' : 'COUNTERS:OFF';
    toggleVaultBtn.className = countersOn
      ? 'px-2.5 py-1 rounded bg-fuchsia-700 hover:bg-fuchsia-600 text-white border border-amber-300 font-pixel text-[8px] font-bold cursor-pointer'
      : 'px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-500 font-pixel text-[8px] font-bold cursor-pointer';
  }

  const liveToggleBtn = document.getElementById('btnLiveToggleCounters');
  if (liveToggleBtn) {
    liveToggleBtn.classList.toggle('hidden', !unlocked);
    liveToggleBtn.textContent = countersOn ? '⚡ON' : '⚡OFF';
    liveToggleBtn.className = `${unlocked ? '' : 'hidden '}px-1.5 py-0.5 rounded border text-[10px] font-bold cursor-pointer ${
      countersOn
        ? 'bg-fuchsia-800 hover:bg-fuchsia-700 border-fuchsia-300 text-white'
        : 'bg-slate-800 hover:bg-slate-700 border-slate-600 text-slate-400'
    }`;
  }

  const banner = document.getElementById('secretUnlockBanner');
  if (banner && unlocked) {
    banner.innerHTML = countersOn
      ? '<span>⚡ Live Counters are <strong class="text-emerald-300">ON</strong> — counter hints appear on your live game board and in the Openings Guide. Click <strong>COUNTERS:ON</strong> to turn them off anytime.</span>'
      : '<span>🔇 Live Counters are <strong class="text-slate-300">OFF</strong> — hidden from the live game board and Openings Guide. Click <strong>COUNTERS:OFF</strong> above to re-enable live counter hints anytime!</span>';
  }

  const tableTitle = document.getElementById('opMasterTableTitle');
  if (tableTitle) {
    tableTitle.textContent = unlocked
      ? `COMPLETE MASTER CHEATSHEET — ALL ${visible.length} OPENINGS (INCLUDING 16 SECRET TRAPS)`
      : `COMPLETE MASTER CHEATSHEET — ALL ${visible.length} OPENINGS (CLICK ANY ROW TO VIEW BOARD)`;
  }
}

function toggleCountersEnabled() {
  if (!APP.openings.secretsUnlocked) return;
  APP.openings.countersEnabled = !APP.openings.countersEnabled;
  try {
    localStorage.setItem(COUNTERS_ENABLED_STORAGE_KEY, APP.openings.countersEnabled ? '1' : '0');
  } catch {
    // ignore storage errors
  }
  syncSecretOpeningsBadges();
  renderLiveOpeningDetector();
  SFX.play('select');
}

function renderOpeningsSideAndDifficultyFilters() {
  const unlocked = Boolean(APP.openings.secretsUnlocked);

  const sideWrap = document.getElementById('openingSideFilterPills');
  if (sideWrap) {
    sideWrap.innerHTML = '';
    const sideOptions = [
      { id: 'all', label: 'ALL SIDES', activeCls: 'bg-teal-600 text-slate-950 border-teal-200', idleCls: 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-600' },
      { id: 'w', label: 'WHITE OPENINGS', activeCls: 'bg-amber-500 text-slate-950 border-amber-200', idleCls: 'bg-amber-950/60 hover:bg-amber-900/70 text-amber-200 border-amber-500/60' },
      { id: 'b', label: 'BLACK OPENINGS', activeCls: 'bg-cyan-500 text-slate-950 border-cyan-200', idleCls: 'bg-cyan-950/60 hover:bg-cyan-900/70 text-cyan-200 border-cyan-500/60' }
    ];
    sideOptions.forEach((opt) => {
      const count = filterOpenings({
        query: APP.openings.query,
        category: APP.openings.category,
        side: opt.id,
        difficulty: APP.openings.difficulty,
        includeSecrets: unlocked
      }).length;
      const active = APP.openings.side === opt.id;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.dataset.filterSide = opt.id;
      btn.className = `px-2 py-0.5 rounded border text-xs cursor-pointer transition-colors ${active ? `${opt.activeCls} font-bold` : opt.idleCls}`;
      btn.textContent = `${opt.label} (${count})`;
      btn.onclick = () => {
        APP.openings.side = opt.id;
        renderOpeningsCategoryTabs();
        renderOpeningsSideAndDifficultyFilters();
        renderOpeningsList();
        SFX.play('select');
      };
      sideWrap.appendChild(btn);
    });
  }

  const diffWrap = document.getElementById('openingDifficultyFilterPills');
  if (diffWrap) {
    diffWrap.innerHTML = '';
    const diffOptions = [
      { id: 'all', label: 'ALL LEVELS', activeCls: 'bg-teal-600 text-slate-950 border-teal-200', idleCls: 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-600' },
      { id: 'Beginner', label: 'BEGINNER', activeCls: 'bg-emerald-500 text-slate-950 border-emerald-200', idleCls: 'bg-emerald-950/60 hover:bg-emerald-900/70 text-emerald-200 border-emerald-500/60' },
      { id: 'Intermediate', label: 'INTERMEDIATE', activeCls: 'bg-sky-500 text-slate-950 border-sky-200', idleCls: 'bg-sky-950/60 hover:bg-sky-900/70 text-sky-200 border-sky-500/60' },
      { id: 'Advanced', label: 'ADVANCED', activeCls: 'bg-rose-500 text-white border-rose-200', idleCls: 'bg-rose-950/60 hover:bg-rose-900/70 text-rose-200 border-rose-500/60' }
    ];
    diffOptions.forEach((opt) => {
      const count = filterOpenings({
        query: APP.openings.query,
        category: APP.openings.category,
        side: APP.openings.side,
        difficulty: opt.id,
        includeSecrets: unlocked
      }).length;
      const active = APP.openings.difficulty === opt.id;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.dataset.filterDifficulty = opt.id;
      btn.className = `px-2 py-0.5 rounded border text-xs cursor-pointer transition-colors ${active ? `${opt.activeCls} font-bold` : opt.idleCls}`;
      btn.textContent = `${opt.label} (${count})`;
      btn.onclick = () => {
        APP.openings.difficulty = opt.id;
        renderOpeningsCategoryTabs();
        renderOpeningsSideAndDifficultyFilters();
        renderOpeningsList();
        SFX.play('select');
      };
      diffWrap.appendChild(btn);
    });
  }

  const resetBtn = document.getElementById('btnResetOpeningFilters');
  if (resetBtn) {
    const anyFilter =
      APP.openings.category !== 'all' ||
      APP.openings.side !== 'all' ||
      APP.openings.difficulty !== 'all' ||
      Boolean(APP.openings.query);
    resetBtn.classList.toggle('hidden', !anyFilter);
  }
}

function renderOpeningsCategoryTabs() {
  const wrap = document.getElementById('openingCategoryTabs');
  if (!wrap) return;
  wrap.innerHTML = '';

  const unlocked = Boolean(APP.openings.secretsUnlocked);
  const cats = unlocked ? [...OPENING_CATEGORIES, SECRET_CATEGORY] : OPENING_CATEGORIES;

  cats.forEach((cat) => {
    const count = filterOpenings({
      query: APP.openings.query,
      category: cat.id,
      side: APP.openings.side,
      difficulty: APP.openings.difficulty,
      includeSecrets: unlocked
    }).length;
    const active = APP.openings.category === cat.id;
    const isSecretTab = cat.id === 'secret';
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = isSecretTab
      ? active
        ? 'px-2.5 py-1 rounded bg-fuchsia-600 text-white border border-amber-300 text-xs font-bold cursor-pointer'
        : 'px-2.5 py-1 rounded bg-fuchsia-950 hover:bg-fuchsia-900 text-amber-200 border border-fuchsia-400 text-xs font-bold cursor-pointer'
      : active
        ? 'px-2.5 py-1 rounded bg-teal-600 text-slate-950 border border-teal-200 text-xs font-bold cursor-pointer'
        : 'px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-600 text-xs cursor-pointer';
    btn.textContent = `${cat.label} (${count})`;
    btn.onclick = () => {
      APP.openings.category = cat.id;
      renderOpeningsCategoryTabs();
      renderOpeningsSideAndDifficultyFilters();
      renderOpeningsList();
      SFX.play('select');
    };
    wrap.appendChild(btn);
  });
}

function renderOpeningsList() {
  const listEl = document.getElementById('openingsList');
  const countEl = document.getElementById('openingMatchCount');
  if (!listEl) return;

  const unlocked = Boolean(APP.openings.secretsUnlocked);
  const visiblePool = getVisibleOpenings(unlocked);
  const filtered = filterOpenings({
    query: APP.openings.query,
    category: APP.openings.category,
    side: APP.openings.side,
    difficulty: APP.openings.difficulty,
    includeSecrets: unlocked
  });

  if (countEl) {
    countEl.textContent = `${filtered.length} / ${visiblePool.length} shown`;
  }

  listEl.innerHTML = '';
  if (filtered.length === 0) {
    listEl.innerHTML =
      '<div class="p-4 text-center text-sm text-slate-400 italic">No openings match these filters. Try clicking RESET FILTERS or switching level/side.</div>';
    return;
  }

  if (!filtered.some((o) => o.id === APP.openings.selectedId)) {
    APP.openings.selectedId = filtered[0].id;
    APP.openings.ply = filtered[0].moves.length;
  }

  filtered.forEach((op) => {
    const active = op.id === APP.openings.selectedId;
    const isSec = Boolean(op.isSecret);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = isSec
      ? active
        ? 'w-full text-left p-2.5 rounded-lg bg-fuchsia-950/90 border-2 border-amber-400 cursor-pointer transition-colors'
        : 'w-full text-left p-2.5 rounded-lg bg-[#1d0e2b] hover:bg-fuchsia-950/70 border border-fuchsia-500/70 cursor-pointer transition-colors'
      : active
        ? 'w-full text-left p-2.5 rounded-lg bg-teal-950/85 border-2 border-teal-400 cursor-pointer transition-colors'
        : 'w-full text-left p-2.5 rounded-lg bg-slate-900/75 hover:bg-slate-800/90 border border-slate-700 cursor-pointer transition-colors';

    const secretTag = isSec
      ? `<span class="px-1.5 py-0.5 rounded bg-amber-500 text-slate-950 text-[10px] font-bold shrink-0">★ #${op.secretIndex}</span>`
      : '';
    const sideBadge =
      op.side === 'w'
        ? '<span class="px-1.5 py-0.5 rounded bg-amber-950 border border-amber-400/70 text-amber-200 text-[10px]">WHITE</span>'
        : op.side === 'b'
          ? '<span class="px-1.5 py-0.5 rounded bg-cyan-950 border border-cyan-400/70 text-cyan-200 text-[10px]">BLACK</span>'
          : '<span class="px-1.5 py-0.5 rounded bg-indigo-950 border border-indigo-400/70 text-indigo-200 text-[10px]">BOTH</span>';
    const diffBadgeCls =
      op.difficulty === 'Beginner'
        ? 'text-emerald-300'
        : op.difficulty === 'Intermediate'
          ? 'text-sky-300'
          : 'text-rose-300';

    btn.innerHTML = `
      <div class="flex items-center justify-between gap-1.5">
        <div class="flex items-center gap-1.5 min-w-0">
          ${secretTag}
          <span class="px-1.5 py-0.5 rounded bg-slate-800 border ${isSec ? 'border-fuchsia-400 text-fuchsia-200' : 'border-teal-500/70 text-teal-300'} font-mono text-[11px] font-bold shrink-0">${op.eco}</span>
          <span class="font-bold text-sm text-slate-100 truncate">${op.name}</span>
        </div>
        ${sideBadge}
      </div>
      <div class="font-mono text-xs ${isSec ? 'text-amber-200/95' : 'text-teal-200/90'} mt-1 truncate">${formatOpeningLine(op.moves)}</div>
      <div class="text-[11px] text-slate-400 mt-0.5 flex items-center justify-between gap-2">
        <span>${op.style}</span>
        <span class="${diffBadgeCls} font-bold">${op.difficulty}</span>
      </div>
    `;
    btn.onclick = () => {
      APP.openings.selectedId = op.id;
      APP.openings.ply = op.moves.length;
      APP.openings.flipped = op.side === 'b';
      renderOpeningsList();
      renderOpeningDetail();
      SFX.play('select');
    };
    listEl.appendChild(btn);
  });

  renderOpeningDetail();
}

function renderOpeningDetail() {
  const op = findOpeningById(APP.openings.selectedId);
  if (!op) return;

  const maxPly = op.moves.length;
  APP.openings.ply = Math.max(0, Math.min(maxPly, APP.openings.ply));

  const titleEl = document.getElementById('opDetailTitle');
  const badgesEl = document.getElementById('opDetailBadges');
  const plyEl = document.getElementById('opPlyIndicator');
  const chipsEl = document.getElementById('opMoveChips');
  const noteEl = document.getElementById('opCurrentMoveNote');

  if (titleEl) titleEl.textContent = op.name;
  if (badgesEl) {
    const sideLabel = op.side === 'w' ? 'White Weapon' : op.side === 'b' ? 'Black Defense' : 'Both Sides';
    badgesEl.innerHTML = `
      <span class="px-2 py-0.5 rounded bg-teal-950 border border-teal-400 text-teal-200 font-mono font-bold">${op.eco}</span>
      <span class="px-2 py-0.5 rounded bg-slate-800 border border-slate-600 text-slate-200">${op.style}</span>
      <span class="px-2 py-0.5 rounded bg-indigo-950 border border-indigo-400/80 text-indigo-200">${op.difficulty}</span>
      <span class="px-2 py-0.5 rounded bg-amber-950/70 border border-amber-400/70 text-amber-200">${sideLabel}</span>
    `;
  }
  if (plyEl) plyEl.textContent = `Ply ${APP.openings.ply}/${maxPly}`;

  const built = buildOpeningPositionAtPly(op, APP.openings.ply, 'classic');
  if (built.board) {
    drawOpeningMiniBoard(built.board, built.lastMove, APP.openings.flipped);
  }

  if (chipsEl) {
    chipsEl.innerHTML = '';
    op.moves.forEach((step, idx) => {
      const targetPly = idx + 1;
      const isCurrent = targetPly === APP.openings.ply;
      const isPlayed = targetPly <= APP.openings.ply;
      const moveNum = Math.floor(idx / 2) + 1;
      const prefix = idx % 2 === 0 ? `${moveNum}. ` : `${moveNum}...`;
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = isCurrent
        ? 'px-2 py-0.5 rounded bg-teal-500 text-slate-950 border border-teal-200 font-mono text-xs font-bold cursor-pointer'
        : isPlayed
          ? 'px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-teal-200 border border-teal-500/60 font-mono text-xs cursor-pointer'
          : 'px-2 py-0.5 rounded bg-slate-900 hover:bg-slate-800 text-slate-400 border border-slate-700 font-mono text-xs cursor-pointer';
      chip.textContent = `${prefix}${step.san}`;
      chip.onclick = () => {
        APP.openings.ply = targetPly;
        renderOpeningDetail();
        SFX.play('select');
      };
      chipsEl.appendChild(chip);
    });
  }

  if (noteEl) {
    if (APP.openings.ply === 0) {
      noteEl.textContent = 'Starting position — click ">" or any move chip above to walk through each move of this opening!';
    } else {
      const curStep = op.moves[APP.openings.ply - 1];
      const moveNum = Math.floor((APP.openings.ply - 1) / 2) + 1;
      const who = (APP.openings.ply - 1) % 2 === 0 ? `Move ${moveNum}. ${curStep.san} (White)` : `Move ${moveNum}...${curStep.san} (Black)`;
      noteEl.textContent = `${who}: ${curStep.note}`;
    }
  }

  document.getElementById('opSummary').textContent = op.summary;
  document.getElementById('opWhitePlan').textContent = op.whitePlan;
  document.getElementById('opBlackPlan').textContent = op.blackPlan;
  document.getElementById('opTrapTip').textContent = op.trapOrTip;
}

function renderOpeningsCheatsheetTab() {
  const rulesList = document.getElementById('opGoldenRulesList');
  if (rulesList && rulesList.children.length === 0) {
    OPENING_CHEATSHEET_RULES.classicGoldenRules.forEach((rule) => {
      const li = document.createElement('li');
      li.textContent = rule;
      rulesList.appendChild(li);
    });
  }

  const respBody = document.getElementById('opQuickResponseBody');
  if (respBody && respBody.children.length === 0) {
    OPENING_CHEATSHEET_RULES.quickResponses.forEach((row) => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td class="px-2.5 py-2 font-bold text-amber-200 whitespace-nowrap">${row.opponent}</td>
        <td class="px-2.5 py-2 text-emerald-200">${row.solid}</td>
        <td class="px-2.5 py-2 text-cyan-200">${row.sharp}</td>
        <td class="px-2.5 py-2 text-slate-300">${row.goal}</td>
      `;
      respBody.appendChild(tr);
    });
  }

  const visiblePool = getVisibleOpenings(Boolean(APP.openings.secretsUnlocked));
  const masterBody = document.getElementById('opMasterTableBody');
  if (masterBody && Number(masterBody.dataset.builtCount || 0) !== visiblePool.length) {
    masterBody.innerHTML = '';
    masterBody.dataset.builtCount = String(visiblePool.length);
    visiblePool.forEach((op) => {
      const tr = document.createElement('tr');
      tr.className = op.isSecret
        ? 'hover:bg-fuchsia-950/70 bg-fuchsia-950/25 cursor-pointer transition-colors'
        : 'hover:bg-teal-950/60 cursor-pointer transition-colors';
      tr.title = `Click to inspect ${op.name} on the interactive board`;
      const namePrefix = op.isSecret
        ? `<span class="px-1 py-0.5 mr-1 rounded bg-amber-500 text-slate-950 text-[10px] font-bold">★ #${op.secretIndex}</span>`
        : '';
      tr.innerHTML = `
        <td class="px-2 py-1.5 font-mono ${op.isSecret ? 'text-fuchsia-300' : 'text-teal-300'} font-bold whitespace-nowrap">${op.eco}</td>
        <td class="px-2 py-1.5 font-bold text-slate-100 whitespace-nowrap">${namePrefix}${op.name}</td>
        <td class="px-2 py-1.5 font-mono text-xs text-amber-200">${formatOpeningLine(op.moves)}</td>
        <td class="px-2 py-1.5 text-xs text-cyan-200 whitespace-nowrap">${op.style}</td>
        <td class="px-2 py-1.5 text-xs text-slate-300">${op.trapOrTip}</td>
      `;
      tr.onclick = () => {
        APP.openings.selectedId = op.id;
        APP.openings.ply = op.moves.length;
        APP.openings.flipped = op.side === 'b';
        APP.openings.category = 'all';
        APP.openings.side = 'all';
        APP.openings.difficulty = 'all';
        APP.openings.query = '';
        const searchEl = document.getElementById('inputOpeningSearch');
        if (searchEl) searchEl.value = '';
        setOpeningsTab('explorer');
        renderOpeningsCategoryTabs();
        renderOpeningsSideAndDifficultyFilters();
        renderOpeningsList();
        SFX.play('select');
      };
      masterBody.appendChild(tr);
    });
  }
}

function setOpeningsTab(tab) {
  APP.openings.tab = tab === 'cheatsheet' ? 'cheatsheet' : 'explorer';
  const isExplorer = APP.openings.tab === 'explorer';
  const expEl = document.getElementById('openingsTabExplorer');
  const chEl = document.getElementById('openingsTabCheatsheet');
  const btnExp = document.getElementById('btnOpTabExplorer');
  const btnCh = document.getElementById('btnOpTabCheatsheet');

  if (expEl) {
    expEl.classList.toggle('hidden', !isExplorer);
    expEl.classList.toggle('flex', isExplorer);
  }
  if (chEl) {
    chEl.classList.toggle('hidden', isExplorer);
  }
  if (btnExp && btnCh) {
    btnExp.className = isExplorer
      ? 'px-2.5 py-1 rounded bg-teal-600 text-slate-950 border border-teal-200 font-pixel text-[8px] font-bold cursor-pointer'
      : 'px-2.5 py-1 rounded bg-slate-800 text-slate-200 border border-slate-600 font-pixel text-[8px] cursor-pointer';
    btnCh.className = !isExplorer
      ? 'px-2.5 py-1 rounded bg-teal-600 text-slate-950 border border-teal-200 font-pixel text-[8px] font-bold cursor-pointer'
      : 'px-2.5 py-1 rounded bg-slate-800 text-slate-200 border border-slate-600 font-pixel text-[8px] cursor-pointer';
  }
  if (!isExplorer) {
    renderOpeningsCheatsheetTab();
  } else {
    renderOpeningsCategoryTabs();
    renderOpeningsSideAndDifficultyFilters();
    renderOpeningsList();
  }
}

function openOpeningsModal(openingId = null, ply = null, forceCategory = null) {
  hideAllModals();
  APP.openings.secretKeyBuffer = '';
  if (forceCategory) {
    APP.openings.category = forceCategory;
    APP.openings.side = 'all';
    APP.openings.difficulty = 'all';
    APP.openings.query = '';
    const searchEl = document.getElementById('inputOpeningSearch');
    if (searchEl) searchEl.value = '';
  }
  if (openingId) {
    const op = findOpeningById(openingId, Boolean(APP.openings.secretsUnlocked));
    APP.openings.selectedId = op.id;
    APP.openings.ply = ply !== null ? Math.min(op.moves.length, Math.max(0, ply)) : op.moves.length;
    APP.openings.flipped = op.side === 'b';
    if (!forceCategory) APP.openings.category = 'all';
    APP.openings.side = 'all';
    APP.openings.difficulty = 'all';
    APP.openings.query = '';
    const searchEl = document.getElementById('inputOpeningSearch');
    if (searchEl) searchEl.value = '';
  }
  syncSecretOpeningsBadges();
  const toggleBtn = document.getElementById('btnToggleLiveOpeningInModal');
  if (toggleBtn) toggleBtn.textContent = APP.openings.liveBookEnabled ? 'LIVE BOOK:ON' : 'LIVE BOOK:OFF';

  document.getElementById('openingsModal').classList.remove('hidden');
  setOpeningsTab(APP.openings.tab || 'explorer');
  SFX.play('select');
}

function loadMovesSequenceIntoLiveMatch(label, eco, moves, ply, targetVariant = 'classic') {
  const variant = targetVariant === 'classic' ? 'classic' : 'standard';
  const playPly = ply > 0 ? ply : moves.length;
  const built = buildMovesPositionAtPly(moves, playPly, variant);
  if (built.error || !built.mv) {
    SFX.play('error');
    return;
  }

  const preserveAI = APP.mode === 'ai';
  if (mp && mp.transport !== 'none') mp.disconnect();
  resetMatchState();
  setSelectedVariant(variant);
  APP.mode = preserveAI ? 'ai' : '2p';
  if (preserveAI) {
    const profileName = social.getProfile().name || 'Player';
    const aiLabel = `AI Lv.${APP.aiLevel}`;
    APP.playerNames =
      APP.aiColor === 'b' ? { w: profileName, b: aiLabel } : { w: aiLabel, b: profileName };
  } else {
    APP.playerNames = {
      w: (document.getElementById('inputP1Name').value || 'P1 White').trim(),
      b: (document.getElementById('inputP2Name').value || 'P2 Black').trim()
    };
  }

  APP.mv = built.mv;
  APP.turnStartMv = APP.mv.clone();
  APP.turnHistory = built.turnHistory.slice(-60);
  initClock(Number(document.getElementById('selectClockMinutes').value || 0));

  document.getElementById('scenarioBanner').classList.add('hidden');
  document.getElementById('mpRoomPanel').classList.add('hidden');
  hideAllModals();

  if (variant === 'classic' && APP.viewMode !== 'grid2d') {
    setViewMode('grid2d', false);
  }
  updateSelectionOverlay();
  refreshThreatAndHUDState();
  if (variant === 'classic') {
    renderer.focusCameraOnPresent(true, true);
  } else if (is3DViewMode() && renderer3d) {
    renderer3d.resetCamera(true, true);
  } else {
    renderer.focusCameraOnPresent(true, true);
  }

  document.getElementById('statusMessage').textContent =
    `Loaded ${label} (${eco}) at ply ${playPly}! Play on or click UNDO TURN anytime.`;
  SFX.play('branch');

  if (APP.mode === 'ai' && APP.mv.activePlayer === APP.aiColor && !(accounts.isAdmin() && APP.adminSandbox.godMode)) {
    runAITurn();
  }
}

function loadOpeningIntoLiveMatch(opening, ply, targetVariant = 'classic') {
  loadMovesSequenceIntoLiveMatch(opening.name, opening.eco, opening.moves, ply, targetVariant);
}

/* ============================================================================
 * Secret WWSSAADD Unlock & Counter-Every-Opening Vault Controller
 * ============================================================================ */

function unlockSecretsAndOpenCounterMenu(targetOpeningId = null) {
  APP.openings.secretsUnlocked = true;
  APP.openings.countersEnabled = true;
  APP.openings.secretKeyBuffer = '';
  try {
    localStorage.setItem(SECRET_UNLOCK_STORAGE_KEY, '1');
    localStorage.setItem(COUNTERS_ENABLED_STORAGE_KEY, '1');
  } catch {
    // ignore storage limits
  }
  syncSecretOpeningsBadges();
  renderLiveOpeningDetector();

  SFX.play('win');
  SFX.play('branch');

  const initialTarget =
    targetOpeningId || APP.openings.lastDetectedId || APP.openings.selectedId || CHESS_OPENINGS[0].id;
  openSecretCounterModal(initialTarget);
}

function relockSecrets() {
  APP.openings.secretsUnlocked = false;
  APP.openings.secretKeyBuffer = '';
  if (APP.openings.category === 'secret') {
    APP.openings.category = 'all';
  }
  try {
    localStorage.removeItem(SECRET_UNLOCK_STORAGE_KEY);
  } catch {
    // ignore
  }
  document.getElementById('secretCounterModal').classList.add('hidden');
  syncSecretOpeningsBadges();
  renderLiveOpeningDetector();
  SFX.play('undo');
}

function openSecretCounterModal(targetOpeningId = null) {
  hideAllModals();
  if (targetOpeningId) {
    const op = findOpeningById(targetOpeningId, true);
    const counter = getCounterForOpening(op);
    APP.secretCounter.selectedOpeningId = op.id;
    APP.secretCounter.ply = counter ? counter.moves.length : 0;
    APP.secretCounter.flipped = counter ? counter.counterSide === 'b' : false;
    APP.secretCounter.category = 'all';
    APP.secretCounter.query = '';
    const sEl = document.getElementById('inputSecretCounterSearch');
    const cEl = document.getElementById('selectSecretCounterCategory');
    if (sEl) sEl.value = '';
    if (cEl) cEl.value = 'all';
  } else {
    const op = findOpeningById(APP.secretCounter.selectedOpeningId, true);
    const counter = getCounterForOpening(op);
    if (counter && APP.secretCounter.ply === 0) {
      APP.secretCounter.ply = counter.moves.length;
      APP.secretCounter.flipped = counter.counterSide === 'b';
    }
  }
  const badge = document.getElementById('secretVaultBadge');
  if (badge) {
    badge.textContent = `${ALL_OPENINGS.length} COUNTERS • ${SECRET_OPENINGS.length} SECRET TRAPS`;
  }
  syncSecretOpeningsBadges();
  document.getElementById('secretCounterModal').classList.remove('hidden');
  renderSecretCounterList();
  SFX.play('select');
}

function renderSecretCounterList() {
  const listEl = document.getElementById('secretCounterList');
  const countEl = document.getElementById('secretCounterMatchCount');
  if (!listEl) return;

  const q = String(APP.secretCounter.query || '').trim().toLowerCase();
  const cat = APP.secretCounter.category || 'all';

  const matches = ALL_OPENINGS.filter((op) => {
    if (cat !== 'all' && op.category !== cat) return false;
    if (!q) return true;
    const c = getCounterForOpening(op);
    const cText = c ? `${c.counterName} ${c.whyItCrushes} ${c.blunderToAvoid}` : '';
    return (
      op.name.toLowerCase().includes(q) ||
      op.eco.toLowerCase().includes(q) ||
      op.style.toLowerCase().includes(q) ||
      cText.toLowerCase().includes(q)
    );
  });

  if (countEl) {
    countEl.textContent = `${matches.length} / ${ALL_OPENINGS.length} counters`;
  }

  listEl.innerHTML = '';
  if (matches.length === 0) {
    listEl.innerHTML =
      '<div class="p-4 text-center text-sm text-slate-400 italic">No counter matches that query. Try "Fried Liver", "London", "Sicilian", "Alien", or "Englund".</div>';
    return;
  }

  if (!matches.some((o) => o.id === APP.secretCounter.selectedOpeningId)) {
    const first = matches[0];
    const c = getCounterForOpening(first);
    APP.secretCounter.selectedOpeningId = first.id;
    APP.secretCounter.ply = c ? c.moves.length : 0;
    APP.secretCounter.flipped = c ? c.counterSide === 'b' : false;
  }

  matches.forEach((op) => {
    const c = getCounterForOpening(op);
    const active = op.id === APP.secretCounter.selectedOpeningId;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = active
      ? 'w-full text-left p-2.5 rounded-lg bg-fuchsia-950/90 border-2 border-amber-400 cursor-pointer transition-colors'
      : 'w-full text-left p-2.5 rounded-lg bg-slate-900/80 hover:bg-fuchsia-950/50 border border-slate-700 cursor-pointer transition-colors';

    const secretPill = op.isSecret
      ? `<span class="px-1.5 py-0.5 rounded bg-amber-500 text-slate-950 text-[10px] font-bold shrink-0">★ SECRET #${op.secretIndex}</span>`
      : '';
    const sidePill =
      c && c.counterSide === 'w'
        ? '<span class="px-1.5 py-0.5 rounded bg-amber-950 border border-amber-400/70 text-amber-200 text-[10px] shrink-0">AS WHITE</span>'
        : '<span class="px-1.5 py-0.5 rounded bg-cyan-950 border border-cyan-400/70 text-cyan-200 text-[10px] shrink-0">AS BLACK</span>';

    btn.innerHTML = `
      <div class="flex items-center justify-between gap-1.5">
        <div class="flex items-center gap-1.5 min-w-0">
          ${secretPill}
          <span class="font-mono text-[11px] text-rose-300 font-bold shrink-0">${op.eco}</span>
          <span class="font-bold text-xs sm:text-sm text-slate-100 truncate">vs ${op.name}</span>
        </div>
        ${sidePill}
      </div>
      <div class="text-xs text-emerald-300 font-bold mt-1 truncate">⚡ ${c ? c.counterName : 'Counter Line'}</div>
      <div class="font-mono text-[11px] text-fuchsia-200/85 mt-0.5 truncate">${c ? formatOpeningLine(c.moves) : ''}</div>
    `;
    btn.onclick = () => {
      APP.secretCounter.selectedOpeningId = op.id;
      APP.secretCounter.ply = c ? c.moves.length : 0;
      APP.secretCounter.flipped = c ? c.counterSide === 'b' : false;
      renderSecretCounterList();
      renderSecretCounterDetail();
      SFX.play('select');
    };
    listEl.appendChild(btn);
  });

  renderSecretCounterDetail();
}

function renderSecretCounterDetail() {
  const op = findOpeningById(APP.secretCounter.selectedOpeningId, true);
  const counter = getCounterForOpening(op);
  if (!op || !counter) return;

  const maxPly = counter.moves.length;
  APP.secretCounter.ply = Math.max(0, Math.min(maxPly, APP.secretCounter.ply));

  document.getElementById('scTargetOpening').textContent =
    `VS OPPONENT: ${op.isSecret ? `★ SECRET TRAP #${op.secretIndex} — ` : ''}${op.name} (${op.eco})`;
  document.getElementById('scCounterTitle').textContent = counter.counterName;

  const badgeWrap = document.getElementById('scCounterSideBadge');
  if (badgeWrap) {
    badgeWrap.innerHTML = `
      <span class="px-2 py-0.5 rounded ${counter.counterSide === 'w' ? 'bg-amber-950 border-amber-400 text-amber-200' : 'bg-cyan-950 border-cyan-400 text-cyan-200'} border font-bold">
        COUNTER AS ${counter.counterSide === 'w' ? 'WHITE' : 'BLACK'}
      </span>
      <span class="px-2 py-0.5 rounded bg-fuchsia-950 border border-fuchsia-400 text-fuchsia-200">${op.style}</span>
      ${op.isSecret ? `<span class="px-2 py-0.5 rounded bg-amber-500 text-slate-950 font-bold">★ SECRET TRAP #${op.secretIndex}</span>` : ''}
    `;
  }

  document.getElementById('scPlyIndicator').textContent = `Ply ${APP.secretCounter.ply}/${maxPly}`;

  const built = buildMovesPositionAtPly(counter.moves, APP.secretCounter.ply, 'classic');
  if (built.board) {
    drawOpeningMiniBoard(built.board, built.lastMove, APP.secretCounter.flipped, 'secretCounterCanvas', '#e879f9');
  }

  const chipsEl = document.getElementById('scMoveChips');
  if (chipsEl) {
    chipsEl.innerHTML = '';
    counter.moves.forEach((step, idx) => {
      const targetPly = idx + 1;
      const isCurrent = targetPly === APP.secretCounter.ply;
      const isPlayed = targetPly <= APP.secretCounter.ply;
      const moveNum = Math.floor(idx / 2) + 1;
      const prefix = idx % 2 === 0 ? `${moveNum}. ` : `${moveNum}...`;
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = isCurrent
        ? 'px-2 py-0.5 rounded bg-fuchsia-500 text-white border border-amber-300 font-mono text-xs font-bold cursor-pointer'
        : isPlayed
          ? 'px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-fuchsia-200 border border-fuchsia-500/60 font-mono text-xs cursor-pointer'
          : 'px-2 py-0.5 rounded bg-slate-900 hover:bg-slate-800 text-slate-400 border border-slate-700 font-mono text-xs cursor-pointer';
      chip.textContent = `${prefix}${step.san}`;
      chip.onclick = () => {
        APP.secretCounter.ply = targetPly;
        renderSecretCounterDetail();
        SFX.play('select');
      };
      chipsEl.appendChild(chip);
    });
  }

  const noteEl = document.getElementById('scCurrentMoveNote');
  if (noteEl) {
    if (APP.secretCounter.ply === 0) {
      noteEl.textContent = 'Starting position — click ">" or any counter move chip above to step through the refutation!';
    } else {
      const curStep = counter.moves[APP.secretCounter.ply - 1];
      const moveNum = Math.floor((APP.secretCounter.ply - 1) / 2) + 1;
      const who = (APP.secretCounter.ply - 1) % 2 === 0 ? `Move ${moveNum}. ${curStep.san} (White)` : `Move ${moveNum}...${curStep.san} (Black)`;
      noteEl.textContent = `${who}: ${curStep.note}`;
    }
  }

  document.getElementById('scWhyCrushes').textContent = counter.whyItCrushes;
  document.getElementById('scBlunderAvoid').textContent = counter.blunderToAvoid;
}

function renderLiveOpeningDetector() {
  const chip = document.getElementById('liveOpeningChip');
  if (!chip || !APP.mv) return;

  const shouldShow =
    APP.openings.liveBookEnabled &&
    APP.mode !== 'puzzle' &&
    APP.mode !== 'lesson' &&
    !is3DViewMode();

  chip.classList.toggle('hidden', !shouldShow);
  chip.classList.toggle('flex', shouldShow);
  if (!shouldShow) return;

  const unlocked = Boolean(APP.openings.secretsUnlocked);
  const countersOn = unlocked && Boolean(APP.openings.countersEnabled);
  const visibleCount = getVisibleOpenings(unlocked).length;
  const ucis = extractUciHistoryFromMoveLog(APP.mv.moveLog);
  const det = detectOpeningFromUciSequence(ucis, unlocked);
  const nameEl = document.getElementById('liveOpeningName');
  const nextEl = document.getElementById('liveOpeningNext');
  const liveCounterBtn = document.getElementById('btnLiveCounterOpen');

  syncSecretOpeningsBadges();

  if (det.matched) {
    APP.openings.lastDetectedId = det.matched.id;
    APP.openings.lastDetectedPly = Math.min(det.matched.moves.length, det.matchedPlies);
    if (nameEl) {
      const secretPrefix = det.matched.isSecret ? '★ ' : '';
      nameEl.textContent = `${secretPrefix}${det.matched.name} (${det.matched.eco})`;
    }
    if (nextEl) {
      if (det.continuations.length > 0) {
        const moveNum = Math.floor(ucis.length / 2) + 1;
        const sep = ucis.length % 2 === 0 ? '. ' : '...';
        const hints = det.continuations
          .slice(0, 3)
          .map((c) => `${moveNum}${sep}${c.san}`)
          .join(' • ');
        nextEl.textContent = `Book replies: ${hints} — click for cheatsheet`;
      } else {
        nextEl.textContent = `${det.matched.style} — click for plans & traps`;
      }
    }
    if (liveCounterBtn) {
      const counter = countersOn ? getCounterForOpening(det.matched) : null;
      if (counter) {
        liveCounterBtn.classList.remove('hidden');
        liveCounterBtn.textContent = `⚡ COUNTER (${counter.counterSide === 'w' ? 'W' : 'B'}): ${counter.counterName}`;
      } else {
        liveCounterBtn.classList.add('hidden');
      }
    }
  } else {
    APP.openings.lastDetectedId = null;
    APP.openings.lastDetectedPly = 0;
    if (nameEl) {
      nameEl.textContent =
        ucis.length === 0
          ? `Opening Book Ready (${visibleCount} Lines)`
          : 'Custom / Out-of-Book Position';
    }
    if (nextEl) {
      if (det.continuations.length > 0) {
        nextEl.textContent = `Try: ${det.continuations.slice(0, 4).map((c) => `1. ${c.san}`).join(' • ')} (click [O])`;
      } else {
        nextEl.textContent = `Click to browse all ${visibleCount} opening guides & cheatsheets [O]`;
      }
    }
    if (liveCounterBtn) {
      liveCounterBtn.classList.add('hidden');
    }
  }
}

function bindUIControls() {
  // Explicit 2-Pill Segmented Switcher: 5D Multiverse Chess <-> Normal Classic 2D Chess
  document.getElementById('btnMode5D').onclick = () => {
    switchChessRulesMode('5d');
  };
  document.getElementById('btnMode2D').onclick = () => {
    switchChessRulesMode('classic');
  };

  // 2D Grid <-> History View <-> Parallel View <-> 3D Timeline Stack Switchers
  document.getElementById('btnViewMode').onclick = () => {
    setViewMode(APP.viewMode === 'stack3d' ? 'grid2d' : 'stack3d', true);
  };
  document.getElementById('btnHistoryView').onclick = () => {
    setViewMode(APP.viewMode === 'history' ? 'grid2d' : 'history', true);
  };
  document.getElementById('btnParallelView').onclick = () => {
    setViewMode(APP.viewMode === 'parallel' ? 'grid2d' : 'parallel', true);
  };
  document.getElementById('btnSelHistoryView').onclick = () => {
    setViewMode(APP.viewMode === 'history' ? 'grid2d' : 'history', true);
  };
  document.getElementById('btnSelParallelView').onclick = () => {
    setViewMode(APP.viewMode === 'parallel' ? 'grid2d' : 'parallel', true);
  };
  document.getElementById('btnSelGridView').onclick = () => {
    setViewMode('grid2d', true);
  };
  document.getElementById('rangeSliceGap').oninput = function () {
    APP.stack3d.layerSpacing = Number(this.value) || 86;
    const stackSlider = document.getElementById('rangeStackSpacing');
    if (stackSlider) stackSlider.value = String(APP.stack3d.layerSpacing);
  };
  document.getElementById('btnSliceReset3D').onclick = () => {
    if (renderer3d) renderer3d.resetCamera(true);
    SFX.play('select');
  };
  document.getElementById('btnSliceShowOpp').onclick = () => {
    if (APP.viewMode === 'history') {
      APP.sliceView.historyShowOpponent = !APP.sliceView.historyShowOpponent;
    } else {
      APP.sliceView.parallelShowOpponent = !APP.sliceView.parallelShowOpponent;
    }
    renderSliceViewBar();
    if (renderer3d) renderer3d.resetCamera(true);
    SFX.play('select');
  };
  document.getElementById('btnSliceSwitchPeer').onclick = () => {
    setViewMode(APP.viewMode === 'history' ? 'parallel' : 'history', true);
  };
  document.getElementById('btnSliceExitToGrid').onclick = () => {
    setViewMode('grid2d', true);
  };
  document.getElementById('btnStackAllTimelines').onclick = function () {
    APP.stack3d.showAllTimelines = !APP.stack3d.showAllTimelines;
    this.textContent = APP.stack3d.showAllTimelines ? 'ALL STACKS:ON' : 'ALL STACKS:OFF';
    this.className = APP.stack3d.showAllTimelines
      ? 'px-2 py-0.5 rounded bg-emerald-800 hover:bg-emerald-700 border border-emerald-400 text-xs text-white font-bold'
      : 'px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-500 text-xs text-slate-200';
    if (renderer3d) renderer3d.resetCamera(false);
    SFX.play('select');
  };
  document.getElementById('rangeStackSpacing').oninput = function () {
    APP.stack3d.layerSpacing = Number(this.value) || 78;
  };
  document.getElementById('btnStackResetView').onclick = () => {
    if (renderer3d) renderer3d.resetCamera(true);
    SFX.play('select');
  };

  // Graphic Style Switcher
  document.getElementById('btnThemeCycle').onclick = () => {
    const idx = THEME_ORDER.indexOf(APP.theme);
    const next = THEME_ORDER[(idx + 1) % THEME_ORDER.length];
    applyTheme(next, true);
    SFX.play('select');
  };
  document.querySelectorAll('.theme-pick-btn').forEach((btn) => {
    btn.onclick = () => {
      applyTheme(btn.dataset.themeId, true);
      SFX.play('select');
    };
  });

  // Variant Picker — immediately switches active board mode live (keeping modal open for optional AI/clock selection)
  document.querySelectorAll('.variant-pick-btn').forEach((btn) => {
    btn.onclick = () => {
      const v = btn.dataset.variant;
      if (v === 'classic') {
        switchChessRulesMode('classic', { keepModalOpen: true });
      } else {
        switchChessRulesMode('5d', { variant: v, keepModalOpen: true });
      }
    };
  });

  // Pass & Play Privacy Curtain & Rated 2P Toggles
  document.getElementById('btnTogglePrivacyCurtain').onclick = function () {
    APP.privacyCurtain = !APP.privacyCurtain;
    this.textContent = APP.privacyCurtain ? 'PASS CURTAIN: ON' : 'PASS CURTAIN: OFF';
    SFX.play('select');
  };
  document.getElementById('btnToggleRated2P').onclick = function () {
    APP.rated2P = !APP.rated2P;
    this.textContent = APP.rated2P ? 'RATED 2P: ON' : 'RATED 2P: OFF';
    this.className = APP.rated2P
      ? 'px-2.5 py-1 rounded bg-emerald-800 hover:bg-emerald-700 border border-emerald-400 text-xs text-white font-bold'
      : 'px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-500 text-xs text-slate-200';
    SFX.play('select');
  };
  document.getElementById('btnPrivacyReady').onclick = () => {
    document.getElementById('privacyOverlay').classList.add('hidden');
    SFX.play('select');
  };

  // HUD Ergonomics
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

  document.getElementById('btnToggleLog').onclick = () => {
    document.getElementById('moveLogDrawer').classList.toggle('hidden');
    renderMoveLogAndThreats();
    SFX.play('select');
  };
  document.getElementById('btnCloseLogDrawer').onclick = () => {
    document.getElementById('moveLogDrawer').classList.add('hidden');
  };

  // Admin Game Sandbox ("God Panel") Controls
  document.getElementById('btnGodPanel').onclick = () => {
    if (!accounts.isAdmin()) return;
    document.getElementById('adminGameDrawer').classList.toggle('hidden');
    renderGodPanelUI();
    SFX.play('select');
  };
  document.getElementById('btnCloseGodPanel').onclick = () => {
    document.getElementById('adminGameDrawer').classList.add('hidden');
  };
  document.getElementById('btnGodModeToggle').onclick = () => {
    if (!accounts.isAdmin()) return;
    APP.adminSandbox.godMode = !APP.adminSandbox.godMode;
    if (APP.adminSandbox.godMode) APP.adminSandbox.chaosUsedThisMatch = true;
    renderGodPanelUI();
    setGodPanelStatus(
      APP.adminSandbox.godMode
        ? 'GOD MODE ON: You now control both White & Black turns!'
        : 'GOD MODE OFF: Standard turn ownership restored.'
    );
    SFX.play('select');
  };
  document.getElementById('btnAiVsAiToggle').onclick = () => {
    if (!accounts.isAdmin() || !APP.mv) return;
    if (APP.adminSandbox.aiVsAi) {
      APP.adminSandbox.aiVsAi = false;
      clearAllTimers();
      renderGodPanelUI();
      setGodPanelStatus('AI-vs-AI battle paused. You can resume or intervene anytime!');
      SFX.play('undo');
      return;
    }
    if (APP.mode === 'puzzle' || APP.mode === 'lesson') {
      APP.mode = '2p';
      document.getElementById('scenarioBanner').classList.add('hidden');
    }
    APP.gameOver = false;
    document.getElementById('gameOverModal').classList.add('hidden');
    APP.adminSandbox.paintMode = false;
    APP.adminSandbox.aiVsAi = true;
    APP.adminSandbox.chaosUsedThisMatch = true;
    renderGodPanelUI();
    setGodPanelStatus(
      `AI-vs-AI Spectator Battle started at Lv.${APP.adminSandbox.aiVsAiLevel}!`
    );
    SFX.play('branch');
    runAdminAiVsAiStep();
  };
  document.getElementById('selectAiVsAiLevel').onchange = function () {
    APP.adminSandbox.aiVsAiLevel = Math.max(1, Math.min(5, Number(this.value) || 3));
    setGodPanelStatus(`AI-vs-AI tier set to Lv.${APP.adminSandbox.aiVsAiLevel} ${AI_TIER_NAMES[APP.adminSandbox.aiVsAiLevel - 1]}.`);
  };
  document.getElementById('btnPaintModeToggle').onclick = () => {
    if (!accounts.isAdmin()) return;
    APP.adminSandbox.paintMode = !APP.adminSandbox.paintMode;
    if (APP.adminSandbox.paintMode) {
      APP.selected = null;
      updateSelectionOverlay();
    }
    renderGodPanelUI();
    setGodPanelStatus(
      APP.adminSandbox.paintMode
        ? 'PAINT MODE ON: Click any square in 2D Grid or 3D Stack to paint/erase!'
        : 'PAINT MODE OFF: Clicking boards selects pieces normally.'
    );
    SFX.play('select');
  };
  document.getElementById('selectPaintColor').onchange = function () {
    APP.adminSandbox.paintColor = this.value === 'b' ? 'b' : 'w';
    renderGodPanelBrushPreview();
  };
  document.getElementById('selectPaintPiece').onchange = function () {
    APP.adminSandbox.paintPiece = this.value;
    renderGodPanelBrushPreview();
  };

  document.getElementById('btnChaosSpawnWhite').onclick = () => {
    runAdminChaosAction('Spawn White Timeline', (mv) => {
      const b = spawnChaosTimeline(mv, 'w');
      return b ? `Spawned parallel White timeline ${formatTimeline(b.l)} at T${b.t}!` : false;
    });
  };
  document.getElementById('btnChaosSpawnBlack').onclick = () => {
    runAdminChaosAction('Spawn Black Timeline', (mv) => {
      const b = spawnChaosTimeline(mv, 'b');
      return b ? `Spawned parallel Black timeline ${formatTimeline(b.l)} at T${b.t}!` : false;
    });
  };
  document.getElementById('btnChaosPromoteQueens').onclick = () => {
    runAdminChaosAction('Queen Ascension', (mv) => {
      const count = promoteAllPawns(mv, 'both', 'Q');
      return count > 0 ? `Promoted ${count} Pawns into Queens across playable boards!` : false;
    }, 'win');
  };
  document.getElementById('btnChaosPromoteDragons').onclick = () => {
    runAdminChaosAction('Dragon Ascension', (mv) => {
      const count = promoteAllPawns(mv, 'both', 'D');
      return count > 0 ? `Transformed ${count} Pawns into 4D Dragons!` : false;
    }, 'win');
  };
  document.getElementById('btnChaosFairyArmy').onclick = () => {
    runAdminChaosAction('Fairy Army', (mv) => {
      const count = summonFairyArmy(mv);
      return count > 0 ? `Summoned ${count} Unicorns & Dragons across the multiverse!` : false;
    }, 'win');
  };
  document.getElementById('btnChaosThanosSnap').onclick = () => {
    runAdminChaosAction('Thanos Snap', (mv) => {
      const snapped = thanosSnap(mv);
      return snapped > 0 ? `SNAP! Vaporized ${snapped} non-King pieces (50% wiped)!` : false;
    }, 'capture');
  };
  document.getElementById('btnChaosMirror').onclick = () => {
    runAdminChaosAction('Mirror Universe', (mv) => {
      const n = mirrorPlayableBoards(mv);
      return n > 0 ? `Mirrored files a↔h across ${n} playable board(s)!` : false;
    }, 'jump');
  };
  document.getElementById('btnChaosShuffle').onclick = () => {
    runAdminChaosAction('Chaos Shuffle', (mv) => {
      const n = shufflePlayableBoards(mv);
      return n > 0 ? `Scrambled all non-King pieces across ${n} playable board(s)!` : false;
    }, 'jump');
  };
  document.getElementById('btnChaosFlipTurn').onclick = () => {
    runAdminChaosAction('Force Flip Turn', (mv) => {
      const next = forceFlipTurn(mv);
      return next ? `Turn forced immediately to ${next === 'w' ? 'WHITE' : 'BLACK'}!` : false;
    }, 'submit');
  };
  document.getElementById('btnChaosBoostClocks').onclick = () => {
    if (!accounts.isAdmin()) return;
    APP.adminSandbox.chaosUsedThisMatch = true;
    if (APP.clockMinutes <= 0) {
      initClock(5);
      setGodPanelStatus('Activated 5:00 multiverse match clocks for both players!');
    } else {
      APP.clockSec.w += 300;
      APP.clockSec.b += 300;
      renderClocks();
      setGodPanelStatus('Boosted both clocks by +5:00!');
    }
    SFX.play('select');
  };
  document.getElementById('btnChaosCrownWhite').onclick = () => {
    if (!accounts.isAdmin() || !APP.mv) return;
    APP.adminSandbox.aiVsAi = false;
    APP.adminSandbox.chaosUsedThisMatch = true;
    clearAllTimers();
    renderGodPanelUI();
    SFX.play('win');
    setGodPanelStatus('Admin Decree: White crowned victorious!');
    showGameOver(
      'ADMIN DECREE',
      `${(APP.playerNames.w || 'WHITE').toUpperCase()} CROWNED WINNER!`,
      'Victory declared instantaneously via the Admin God Panel (unrated sandbox match).'
    );
  };
  document.getElementById('btnChaosCrownBlack').onclick = () => {
    if (!accounts.isAdmin() || !APP.mv) return;
    APP.adminSandbox.aiVsAi = false;
    APP.adminSandbox.chaosUsedThisMatch = true;
    clearAllTimers();
    renderGodPanelUI();
    SFX.play('win');
    setGodPanelStatus('Admin Decree: Black crowned victorious!');
    showGameOver(
      'ADMIN DECREE',
      `${(APP.playerNames.b || 'BLACK').toUpperCase()} CROWNED WINNER!`,
      'Victory declared instantaneously via the Admin God Panel (unrated sandbox match).'
    );
  };
  document.getElementById('btnQuickCopyTurnCode').onclick = async () => {
    if (!APP.mv) return;
    const url = buildTurnShareUrl(serializeMultiverse(APP.mv), {
      whiteName: APP.playerNames.w,
      blackName: APP.playerNames.b,
      variant: APP.mv.variant
    });
    await copyText(url);
    document.getElementById('statusMessage').textContent = 'Copied shareable 5D Turn Link to clipboard!';
    SFX.play('select');
  };

  // Modals Open/Close
  document.getElementById('btnMenu').onclick = () => {
    document.getElementById('menuModal').classList.remove('hidden');
    SFX.play('select');
  };
  document.getElementById('btnCloseMenu').onclick = () => {
    document.getElementById('menuModal').classList.add('hidden');
  };

  const openAccount = async (tabIdx = 0) => {
    hideAllModals();
    document.getElementById('accountModal').classList.remove('hidden');
    if (mp) {
      await mp.detectLanServer();
      await accounts.syncWithServer(mp.lanAvailable);
    }
    renderAccountAndRankUI();
    setAccountTab(tabIdx);
    SFX.play('select');
  };
  document.getElementById('btnAccount').onclick = () => openAccount(0);
  document.getElementById('btnOpenAccountFromMenu').onclick = () => openAccount(0);
  document.getElementById('btnCloseAccount').onclick = () => {
    document.getElementById('accountModal').classList.add('hidden');
  };
  document.getElementById('btnResetLocalVault').onclick = () => {
    accounts.resetLocalVault();
    renderAccountAndRankUI();
    document.getElementById('accAuthFeedback').textContent =
      'Cleared all browser accounts! Your next newly created account will automatically become ★ ADMIN.';
    SFX.play('undo');
  };
  document.querySelectorAll('.acc-tab-btn').forEach((btn) => {
    btn.onclick = () => {
      SFX.play('select');
      setAccountTab(parseInt(btn.dataset.accTab, 10));
    };
  });
  document.getElementById('chkLeaderboardAI').onchange = () => renderLeaderboardUI();
  document.getElementById('btnRefreshLeaderboard').onclick = () => {
    renderLeaderboardUI();
    SFX.play('select');
  };

  document.getElementById('btnLoginSubmit').onclick = async () => {
    const fb = document.getElementById('accAuthFeedback');
    try {
      await accounts.login({
        username: document.getElementById('inputLoginUser').value,
        password: document.getElementById('inputLoginPass').value
      });
      document.getElementById('inputLoginPass').value = '';
      fb.textContent = '';
      syncSocialWithAccount();
      renderAccountAndRankUI();
      SFX.play('submit');
    } catch (err) {
      fb.textContent = err.message;
      SFX.play('error');
    }
  };

  document.getElementById('btnRegSubmit').onclick = async () => {
    const fb = document.getElementById('accAuthFeedback');
    try {
      await accounts.register({
        username: document.getElementById('inputRegUser').value,
        displayName: document.getElementById('inputRegDisplay').value,
        password: document.getElementById('inputRegPass').value,
        avatarPiece: document.getElementById('selectRegAvatar').value,
        friendCode: social.getProfile().code
      });
      document.getElementById('inputRegPass').value = '';
      fb.textContent = '';
      syncSocialWithAccount();
      renderAccountAndRankUI();
      SFX.play('win');
    } catch (err) {
      fb.textContent = err.message;
      SFX.play('error');
    }
  };

  document.getElementById('btnLogoutAccount').onclick = async () => {
    await accounts.logout();
    setAccountTab(0);
    renderAccountAndRankUI();
    SFX.play('undo');
  };

  document.getElementById('btnDeleteOwnAccount').onclick = async () => {
    const passInput = document.getElementById('inputDeleteAccPass');
    const fb = document.getElementById('accDeleteFeedback');
    fb.textContent = '';
    try {
      const res = await accounts.deleteOwnAccount(passInput.value);
      passInput.value = '';
      setAccountTab(0);
      renderAccountAndRankUI();
      document.getElementById('accAuthFeedback').textContent =
        `Account '@${res.deleted}' has been permanently deleted.`;
      SFX.play('capture');
    } catch (err) {
      fb.textContent = err.message;
      SFX.play('error');
    }
  };

  document.getElementById('btnAdminRefreshAccounts').onclick = () => {
    renderAdminPanelUI();
    SFX.play('select');
  };
  document.getElementById('btnAdminClearRooms').onclick = async () => {
    const fb = document.getElementById('adminFeedback');
    try {
      const res = await accounts.adminClearLanRooms();
      fb.textContent = `Cleared ${res.cleared || 0} active LAN room(s).`;
      SFX.play('submit');
    } catch (err) {
      fb.textContent = err.message;
      SFX.play('error');
    }
  };

  document.getElementById('btnAccSaveProfile').onclick = async () => {
    const fb = document.getElementById('accProfileFeedback');
    try {
      await accounts.updateProfile({
        displayName: document.getElementById('inputAccEditName').value,
        avatarPiece: document.getElementById('selectAccEditAvatar').value
      });
      syncSocialWithAccount();
      fb.textContent = 'Profile updated!';
      SFX.play('select');
    } catch (err) {
      fb.textContent = err.message;
      SFX.play('error');
    }
  };

  const openFriends = () => {
    hideAllModals();
    renderFriendsAndChallengesUI();
    social.syncChallengesWithLanServer();
    document.getElementById('friendsModal').classList.remove('hidden');
    SFX.play('select');
  };
  document.getElementById('btnFriends').onclick = openFriends;
  document.getElementById('btnOpenFriendsFromMenu').onclick = openFriends;
  document.getElementById('btnCloseFriends').onclick = () => {
    document.getElementById('friendsModal').classList.add('hidden');
  };

  const openMultiplayer = () => {
    hideAllModals();
    document.getElementById('multiplayerModal').classList.remove('hidden');
    refreshLanRoomsUI();
    SFX.play('select');
  };
  document.getElementById('btnMultiplayer').onclick = openMultiplayer;
  document.getElementById('btnOpenMpFromMenu').onclick = openMultiplayer;
  document.getElementById('btnCloseMultiplayer').onclick = () => {
    document.getElementById('multiplayerModal').classList.add('hidden');
  };

  // Profile, Friends & Challenge Handlers
  document.getElementById('btnSaveProfile').onclick = () => {
    social.updateProfile({
      name: document.getElementById('inputProfileName').value,
      avatarPiece: document.getElementById('selectProfileAvatar').value
    });
    document.getElementById('friendFeedback').textContent = 'Profile saved!';
    SFX.play('select');
  };
  document.getElementById('btnCopyFriendCode').onclick = async () => {
    await copyText(social.getProfile().code);
    document.getElementById('friendFeedback').textContent = 'Friend Code copied!';
    SFX.play('select');
  };
  document.getElementById('btnRegenFriendCode').onclick = () => {
    social.regenerateFriendCode();
    document.getElementById('friendFeedback').textContent = 'Generated new Friend Code!';
    SFX.play('select');
  };
  document.getElementById('btnAddFriend').onclick = () => {
    const fb = document.getElementById('friendFeedback');
    try {
      const added = social.addFriend({
        name: document.getElementById('inputAddFriendName').value,
        code: document.getElementById('inputAddFriendCode').value,
        note: document.getElementById('inputAddFriendNote').value
      });
      document.getElementById('inputAddFriendName').value = '';
      document.getElementById('inputAddFriendCode').value = '';
      document.getElementById('inputAddFriendNote').value = '';
      fb.textContent = `Added ${added.name} (${added.code})!`;
      SFX.play('submit');
    } catch (err) {
      fb.textContent = err.message;
      SFX.play('error');
    }
  };
  document.getElementById('inputSearchFriends').oninput = () => renderFriendsAndChallengesUI();

  document.getElementById('btnSendChallenge').onclick = async () => {
    const toName = document.getElementById('inputChallengeTargetName').value.trim() || 'Friend';
    const toCode = document.getElementById('inputChallengeTargetCode').value.trim().toUpperCase();
    const variant = document.getElementById('selectChallengeVariant').value;
    const challengerSide = document.getElementById('selectChallengeSide').value;
    const note = document.getElementById('inputChallengeNote').value.trim();

    let roomCode = '';
    if (mp && mp.lanAvailable) {
      try {
        const freshMv = Multiverse.createVariant(variant);
        const hosted = await mp.hostLanRoom({
          variant,
          hostSide: challengerSide,
          initialState: serializeMultiverse(freshMv),
          profile: social.getProfile()
        });
        roomCode = hosted.room.code;
        enterMultiplayerMatch(freshMv, variant);
      } catch {
        roomCode = '';
      }
    }

    const ch = social.createChallenge({
      toName,
      toCode,
      variant,
      challengerSide,
      note,
      roomCode
    });
    if (mp && mp.lanAvailable) {
      await social.publishChallengeToLanServer(ch);
    }
    const shareUrl = buildChallengeShareUrl(ch);
    await copyText(shareUrl);
    document.getElementById('challengeShareFeedback').textContent =
      roomCode
        ? `Live Room ${roomCode} created & Challenge Link copied! Send link to ${toName}.`
        : `Challenge Link copied! Send to ${toName} to launch the match.`;
    document.getElementById('inputChallengeNote').value = '';
    SFX.play('branch');
  };

  // Incoming Challenge Modal Buttons
  document.getElementById('btnAcceptChallengeLive').onclick = () => {
    if (APP.pendingIncomingChallenge) {
      acceptChallenge(APP.pendingIncomingChallenge, false);
      APP.pendingIncomingChallenge = null;
    }
  };
  document.getElementById('btnAcceptChallenge2P').onclick = () => {
    if (APP.pendingIncomingChallenge) {
      acceptChallenge(APP.pendingIncomingChallenge, true);
      APP.pendingIncomingChallenge = null;
    }
  };
  document.getElementById('btnDeclineChallenge').onclick = () => {
    if (APP.pendingIncomingChallenge) {
      social.respondChallenge(APP.pendingIncomingChallenge.id, 'declined');
      APP.pendingIncomingChallenge = null;
    }
    document.getElementById('incomingChallengeModal').classList.add('hidden');
  };

  // Multiplayer Lobby Buttons
  document.getElementById('btnRefreshLanRooms').onclick = () => refreshLanRoomsUI();

  document.getElementById('btnHostLanRoom').onclick = async () => {
    const fb = document.getElementById('mpActionFeedback');
    const variant = document.getElementById('selectMpVariant').value;
    const hostSide = document.getElementById('selectMpHostSide').value;
    const freshMv = Multiverse.createVariant(variant);
    if (!mp.lanAvailable) {
      fb.textContent = 'No localhost:8000 server detected. Click TAB-SYNC or use WebRTC P2P below!';
      SFX.play('error');
      return;
    }
    try {
      const res = await mp.hostLanRoom({
        variant,
        hostSide,
        initialState: serializeMultiverse(freshMv),
        profile: getPlayerProfileForRoom()
      });
      const inviteUrl = `${window.location.origin}${window.location.pathname}?room=${res.room.code}`;
      await copyText(inviteUrl);
      enterMultiplayerMatch(freshMv, variant);
      document.getElementById('statusMessage').textContent =
        `Hosted Room ${res.room.code}! Invite link copied (${inviteUrl}).`;
    } catch (err) {
      fb.textContent = err.message;
      SFX.play('error');
    }
  };

  document.getElementById('btnOpenTabRoom').onclick = () => {
    const variant = document.getElementById('selectMpVariant').value;
    const rawCode = document.getElementById('inputJoinRoomCode').value.trim().toUpperCase() || 'TAB5D';
    const sideChoice = document.getElementById('selectMpHostSide').value;
    const side = sideChoice === 'b' ? 'b' : 'w';
    const freshMv = Multiverse.createVariant(variant);
    mp.openLocalTabRoom({
      code: rawCode,
      side,
      profile: social.getProfile(),
      initialState: serializeMultiverse(freshMv)
    });
    enterMultiplayerMatch(freshMv, variant);
    document.getElementById('statusMessage').textContent =
      `Tab-Sync Room ${rawCode} active as ${side === 'w' ? 'White' : 'Black'}! Open a 2nd tab with the opposite side & same code.`;
  };

  document.getElementById('btnJoinLanRoom').onclick = () => {
    const code = document.getElementById('inputJoinRoomCode').value;
    joinLanRoomByCode(code);
  };

  // WebRTC P2P Buttons
  document.getElementById('btnRtcCreateOffer').onclick = async () => {
    const variant = document.getElementById('selectMpVariant').value;
    const hostSide = document.getElementById('selectMpHostSide').value === 'b' ? 'b' : 'w';
    const freshMv = Multiverse.createVariant(variant);
    try {
      const offer = await mp.createWebRTCOffer({
        variant,
        hostSide,
        initialState: serializeMultiverse(freshMv),
        profile: social.getProfile()
      });
      document.getElementById('txtRtcOffer').value = offer;
      await copyText(offer);
      APP.mv = freshMv;
      APP.turnStartMv = freshMv.clone();
      APP.mode = 'mp';
      document.getElementById('mpActionFeedback').textContent = 'P2P Offer copied! Send it to your friend.';
      SFX.play('jump');
    } catch (err) {
      document.getElementById('mpActionFeedback').textContent = err.message;
      SFX.play('error');
    }
  };

  document.getElementById('btnRtcAcceptOffer').onclick = async () => {
    const offerCode = document.getElementById('txtRtcOffer').value;
    try {
      const res = await mp.acceptWebRTCOffer(offerCode, social.getProfile());
      document.getElementById('txtRtcAnswer').value = res.answerCode;
      await copyText(res.answerCode);
      const mv = res.initialState ? deserializeMultiverse(res.initialState) : Multiverse.createVariant(res.variant);
      enterMultiplayerMatch(mv, res.variant);
      document.getElementById('statusMessage').textContent = 'P2P Answer copied! Send back to Host to finalize connection.';
    } catch (err) {
      document.getElementById('mpActionFeedback').textContent = err.message;
      SFX.play('error');
    }
  };

  document.getElementById('btnRtcApplyAnswer').onclick = async () => {
    const answerCode = document.getElementById('txtRtcAnswer').value;
    try {
      await mp.applyWebRTCAnswer(answerCode);
      enterMultiplayerMatch(APP.mv || Multiverse.createVariant(APP.variant), APP.variant);
      document.getElementById('statusMessage').textContent = 'WebRTC P2P connected! Live 5D match active.';
    } catch (err) {
      document.getElementById('mpActionFeedback').textContent = err.message;
      SFX.play('error');
    }
  };

  // Async Turn-Share Export/Import
  document.getElementById('btnExportTurnUrl').onclick = async () => {
    if (!APP.mv) return;
    const url = buildTurnShareUrl(serializeMultiverse(APP.mv), {
      whiteName: APP.playerNames.w,
      blackName: APP.playerNames.b,
      variant: APP.mv.variant
    });
    await copyText(url);
    document.getElementById('turnShareFeedback').textContent = 'Copied Shareable Turn Link! Send it to your opponent.';
    SFX.play('select');
  };

  document.getElementById('btnImportTurnCode').onclick = () => {
    const fb = document.getElementById('turnShareFeedback');
    try {
      const decoded = decodeTurnToken(document.getElementById('inputImportTurnCode').value);
      const restored = deserializeMultiverse(decoded.state);
      start2PMatch(true, {
        variant: decoded.meta.variant || restored.variant,
        whiteName: decoded.meta.whiteName || 'White',
        blackName: decoded.meta.blackName || 'Black',
        multiverse: restored
      });
      fb.textContent = 'Loaded 5D Turn successfully!';
    } catch (err) {
      fb.textContent = err.message;
      SFX.play('error');
    }
  };

  // In-Drawer Multiplayer Room Chat & Invite
  document.getElementById('btnMpCopyInvite').onclick = async () => {
    if (!mp || !mp.roomCode) return;
    const url = `${window.location.origin}${window.location.pathname}?room=${mp.roomCode}`;
    await copyText(url);
    document.getElementById('statusMessage').textContent = `Copied room invite link: ${url}`;
    SFX.play('select');
  };
  document.getElementById('btnMpDisconnect').onclick = () => {
    if (mp) mp.disconnect();
    start2PMatch(true);
  };
  const sendChatNow = () => {
    const input = document.getElementById('mpChatInput');
    if (!mp || !input.value.trim()) return;
    mp.sendChat(social.getProfile().name, input.value.trim());
    input.value = '';
  };
  document.getElementById('btnMpSendChat').onclick = sendChatNow;
  document.getElementById('mpChatInput').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') sendChatNow();
  });

  // Match Start Buttons
  document.getElementById('btnStart2P').onclick = () => start2PMatch(true);
  document.getElementById('btnQuickRematch2P').onclick = async () => {
    if (APP.mode === 'mp' && mp && mp.transport !== 'none') {
      const freshMv = Multiverse.createVariant(APP.variant);
      await mp.requestRematch(serializeMultiverse(freshMv));
      enterMultiplayerMatch(freshMv, APP.variant);
    } else if (APP.mode === 'ai') {
      startAIMatch(APP.aiLevel);
    } else {
      start2PMatch(true);
    }
  };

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
  // Openings Guide, Interactive Mini-Board & Live Cheatsheet Controls
  document.getElementById('btnOpenings').onclick = () => {
    openOpeningsModal(APP.openings.lastDetectedId, APP.openings.lastDetectedId ? APP.openings.lastDetectedPly : null);
  };
  document.getElementById('btnOpenOpeningsFromMenu').onclick = () => {
    openOpeningsModal(APP.openings.lastDetectedId, APP.openings.lastDetectedId ? APP.openings.lastDetectedPly : null);
  };
  document.getElementById('btnLiveOpeningOpen').onclick = () => {
    openOpeningsModal(APP.openings.lastDetectedId, APP.openings.lastDetectedId ? APP.openings.lastDetectedPly : null);
  };
  document.getElementById('btnLiveCounterOpen').onclick = () => {
    if (!APP.openings.secretsUnlocked) return;
    openSecretCounterModal(APP.openings.lastDetectedId || APP.openings.selectedId);
  };
  document.getElementById('btnLiveToggleCounters').onclick = () => {
    toggleCountersEnabled();
  };
  document.getElementById('btnToggleCountersInOpenings').onclick = () => {
    toggleCountersEnabled();
  };
  document.getElementById('btnToggleCountersInVault').onclick = () => {
    toggleCountersEnabled();
  };
  document.getElementById('btnOpViewCounter').onclick = () => {
    if (!APP.openings.secretsUnlocked || !APP.openings.countersEnabled) return;
    openSecretCounterModal(APP.openings.selectedId);
  };
  document.getElementById('btnHideLiveOpening').onclick = () => {
    APP.openings.liveBookEnabled = false;
    renderLiveOpeningDetector();
    SFX.play('select');
  };
  document.getElementById('btnToggleLiveOpeningInModal').onclick = function () {
    APP.openings.liveBookEnabled = !APP.openings.liveBookEnabled;
    this.textContent = APP.openings.liveBookEnabled ? 'LIVE BOOK:ON' : 'LIVE BOOK:OFF';
    renderLiveOpeningDetector();
    SFX.play('select');
  };
  document.getElementById('btnCloseOpenings').onclick = () => {
    document.getElementById('openingsModal').classList.add('hidden');
  };
  document.getElementById('btnOpTabExplorer').onclick = () => {
    setOpeningsTab('explorer');
    SFX.play('select');
  };
  document.getElementById('btnOpTabCheatsheet').onclick = () => {
    setOpeningsTab('cheatsheet');
    SFX.play('select');
  };
  document.getElementById('btnOpenSecretVault').onclick = () => {
    openSecretCounterModal(APP.openings.lastDetectedId || APP.openings.selectedId);
  };
  document.getElementById('inputOpeningSearch').oninput = function () {
    const raw = String(this.value || '');
    if (raw.toLowerCase().includes(SECRET_UNLOCK_CODE)) {
      this.value = '';
      APP.openings.query = '';
      unlockSecretsAndOpenCounterMenu(APP.openings.lastDetectedId || APP.openings.selectedId);
      return;
    }
    APP.openings.query = raw;
    renderOpeningsCategoryTabs();
    renderOpeningsSideAndDifficultyFilters();
    renderOpeningsList();
  };
  document.getElementById('btnResetOpeningFilters').onclick = () => {
    APP.openings.category = 'all';
    APP.openings.side = 'all';
    APP.openings.difficulty = 'all';
    APP.openings.query = '';
    const searchEl = document.getElementById('inputOpeningSearch');
    if (searchEl) searchEl.value = '';
    renderOpeningsCategoryTabs();
    renderOpeningsSideAndDifficultyFilters();
    renderOpeningsList();
    SFX.play('undo');
  };
  document.getElementById('btnOpFirst').onclick = () => {
    APP.openings.ply = 0;
    renderOpeningDetail();
    SFX.play('select');
  };
  document.getElementById('btnOpPrev').onclick = () => {
    APP.openings.ply = Math.max(0, APP.openings.ply - 1);
    renderOpeningDetail();
    SFX.play('select');
  };
  document.getElementById('btnOpNext').onclick = () => {
    const op = findOpeningById(APP.openings.selectedId);
    APP.openings.ply = Math.min(op.moves.length, APP.openings.ply + 1);
    renderOpeningDetail();
    SFX.play('move');
  };
  document.getElementById('btnOpLast').onclick = () => {
    const op = findOpeningById(APP.openings.selectedId);
    APP.openings.ply = op.moves.length;
    renderOpeningDetail();
    SFX.play('select');
  };
  document.getElementById('btnOpFlip').onclick = () => {
    APP.openings.flipped = !APP.openings.flipped;
    renderOpeningDetail();
    SFX.play('select');
  };
  document.getElementById('btnOpPractice2D').onclick = () => {
    const op = findOpeningById(APP.openings.selectedId);
    loadOpeningIntoLiveMatch(op, APP.openings.ply, 'classic');
  };
  document.getElementById('btnOpPractice5D').onclick = () => {
    const op = findOpeningById(APP.openings.selectedId);
    loadOpeningIntoLiveMatch(op, APP.openings.ply, 'standard');
  };

  // Secret Counter-Every-Opening Vault Controls
  document.getElementById('btnCloseSecretCounter').onclick = () => {
    document.getElementById('secretCounterModal').classList.add('hidden');
  };
  document.getElementById('btnSecretCounterCurrent').onclick = () => {
    const ucis = APP.mv ? extractUciHistoryFromMoveLog(APP.mv.moveLog) : [];
    const det = detectOpeningFromUciSequence(ucis, true);
    if (det.matched) {
      openSecretCounterModal(det.matched.id);
    } else {
      APP.secretCounter.query = '';
      APP.secretCounter.category = 'all';
      document.getElementById('inputSecretCounterSearch').value = '';
      document.getElementById('selectSecretCounterCategory').value = 'all';
      renderSecretCounterList();
      document.getElementById('secretUnlockBanner').textContent =
        'No active opening played on the board yet — browse or search any of the 79 counters below!';
      SFX.play('select');
    }
  };
  document.getElementById('btnSecretJumpTraps').onclick = () => {
    openOpeningsModal(SECRET_OPENINGS[0].id, SECRET_OPENINGS[0].moves.length, 'secret');
  };
  document.getElementById('btnSecretRelock').onclick = () => {
    relockSecrets();
  };
  document.getElementById('inputSecretCounterSearch').oninput = function () {
    APP.secretCounter.query = this.value || '';
    renderSecretCounterList();
  };
  document.getElementById('selectSecretCounterCategory').onchange = function () {
    APP.secretCounter.category = this.value || 'all';
    renderSecretCounterList();
    SFX.play('select');
  };
  document.getElementById('btnScFirst').onclick = () => {
    APP.secretCounter.ply = 0;
    renderSecretCounterDetail();
    SFX.play('select');
  };
  document.getElementById('btnScPrev').onclick = () => {
    APP.secretCounter.ply = Math.max(0, APP.secretCounter.ply - 1);
    renderSecretCounterDetail();
    SFX.play('select');
  };
  document.getElementById('btnScNext').onclick = () => {
    const op = findOpeningById(APP.secretCounter.selectedOpeningId, true);
    const c = getCounterForOpening(op);
    if (!c) return;
    APP.secretCounter.ply = Math.min(c.moves.length, APP.secretCounter.ply + 1);
    renderSecretCounterDetail();
    SFX.play('move');
  };
  document.getElementById('btnScLast').onclick = () => {
    const op = findOpeningById(APP.secretCounter.selectedOpeningId, true);
    const c = getCounterForOpening(op);
    if (!c) return;
    APP.secretCounter.ply = c.moves.length;
    renderSecretCounterDetail();
    SFX.play('select');
  };
  document.getElementById('btnScFlip').onclick = () => {
    APP.secretCounter.flipped = !APP.secretCounter.flipped;
    renderSecretCounterDetail();
    SFX.play('select');
  };
  document.getElementById('btnScPractice2D').onclick = () => {
    const op = findOpeningById(APP.secretCounter.selectedOpeningId, true);
    const c = getCounterForOpening(op);
    if (!op || !c) return;
    loadMovesSequenceIntoLiveMatch(`Counter vs ${op.name}: ${c.counterName}`, op.eco, c.moves, APP.secretCounter.ply, 'classic');
  };
  document.getElementById('btnScPractice5D').onclick = () => {
    const op = findOpeningById(APP.secretCounter.selectedOpeningId, true);
    const c = getCounterForOpening(op);
    if (!op || !c) return;
    loadMovesSequenceIntoLiveMatch(`Counter vs ${op.name}: ${c.counterName}`, op.eco, c.moves, APP.secretCounter.ply, 'standard');
  };
  document.getElementById('btnScInspectOriginal').onclick = () => {
    const op = findOpeningById(APP.secretCounter.selectedOpeningId, true);
    openOpeningsModal(op.id, op.moves.length, op.isSecret ? 'secret' : 'all');
  };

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

  // Camera & Piece Inspector Buttons
  document.getElementById('btnZoomIn').onclick = () => {
    if (is3DViewMode()) {
      APP.stack3d.targetDistance = Math.max(240, APP.stack3d.targetDistance * 0.82);
    } else {
      APP.targetZoom = Math.min(3.0, APP.targetZoom * 1.22);
    }
  };
  document.getElementById('btnZoomOut').onclick = () => {
    if (is3DViewMode()) {
      APP.stack3d.targetDistance = Math.min(2650, APP.stack3d.targetDistance * 1.22);
    } else {
      APP.targetZoom = Math.max(0.32, APP.targetZoom / 1.22);
    }
  };
  document.getElementById('btnFitAll').onclick = () => fitActiveView(false);
  document.getElementById('btnFocusPresent').onclick = () => focusActiveViewOnPresent(false, true);
  document.getElementById('btnToggleArrows').onclick = function () {
    APP.showArrows = !APP.showArrows;
    this.textContent = APP.showArrows ? 'ARROWS:ON' : 'ARROWS:OFF';
  };
  document.getElementById('btnClearSel').onclick = () => {
    APP.selected = null;
    updateSelectionOverlay();
  };

  // Bottom Bar Turn Controls
  document.getElementById('btnUndoTurn').onclick = undoPreviousCommittedTurn;
  document.getElementById('btnUndoStaged').onclick = undoStagedMove;
  document.getElementById('btnResetStaged').onclick = resetTurnStaging;
  document.getElementById('btnSubmitTurn').onclick = () => {
    if (canSubmitCurrentTurn() && !APP.autoSubmitScheduled && !APP.aiBusy) {
      commitSubmitTurn();
    }
  };

  // Game Over Modal Controls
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
    const tag = (e.target && e.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

    const anyModalOpen = [
      'menuModal',
      'tutorialModal',
      'openingsModal',
      'secretCounterModal',
      'friendsModal',
      'multiplayerModal',
      'incomingChallengeModal',
      'promotionModal',
      'gameOverModal',
      'accountModal'
    ].some((id) => !document.getElementById(id).classList.contains('hidden'));

    // Secret Cheat Code (`wwssaadd`) while browsing the Openings Dictionary!
    if (!document.getElementById('openingsModal').classList.contains('hidden')) {
      if (e.key && e.key.length === 1 && /^[a-zA-Z]$/.test(e.key)) {
        APP.openings.secretKeyBuffer = (APP.openings.secretKeyBuffer + e.key.toLowerCase()).slice(-SECRET_UNLOCK_CODE.length);
        if (APP.openings.secretKeyBuffer === SECRET_UNLOCK_CODE) {
          e.preventDefault();
          unlockSecretsAndOpenCounterMenu(APP.openings.lastDetectedId || APP.openings.selectedId);
          return;
        }
      }
      if (APP.openings.tab === 'explorer') {
        if (e.key === 'ArrowLeft') {
          e.preventDefault();
          APP.openings.ply = Math.max(0, APP.openings.ply - 1);
          renderOpeningDetail();
          return;
        }
        if (e.key === 'ArrowRight') {
          e.preventDefault();
          const op = findOpeningById(APP.openings.selectedId, Boolean(APP.openings.secretsUnlocked));
          APP.openings.ply = Math.min(op.moves.length, APP.openings.ply + 1);
          renderOpeningDetail();
          return;
        }
      }
    }

    // Arrow-key move stepping inside the Secret Counter Vault
    if (!document.getElementById('secretCounterModal').classList.contains('hidden')) {
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        APP.secretCounter.ply = Math.max(0, APP.secretCounter.ply - 1);
        renderSecretCounterDetail();
        return;
      }
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        const op = findOpeningById(APP.secretCounter.selectedOpeningId, true);
        const c = getCounterForOpening(op);
        if (c) {
          APP.secretCounter.ply = Math.min(c.moves.length, APP.secretCounter.ply + 1);
          renderSecretCounterDetail();
        }
        return;
      }
    }

    if (e.key === 'Escape') {
      if (APP.pendingPromoMove) {
        APP.pendingPromoMove = null;
        document.getElementById('promotionModal').classList.add('hidden');
        return;
      }
      hideAllModals();
      APP.selected = null;
      updateSelectionOverlay();
      return;
    }

    if (anyModalOpen) return;

    if (e.key === 'o' || e.key === 'O') {
      openOpeningsModal(APP.openings.lastDetectedId, APP.openings.lastDetectedId ? APP.openings.lastDetectedPly : null);
      return;
    }

    if (e.key === 'm' || e.key === 'M') {
      toggleNormalAnd5DChess();
      return;
    }

    if (e.key === 'v' || e.key === 'V') {
      setViewMode(APP.viewMode === 'stack3d' ? 'grid2d' : 'stack3d', true);
      return;
    }

    if (e.key === 'h' || e.key === 'H') {
      setViewMode(APP.viewMode === 'history' ? 'grid2d' : 'history', true);
      return;
    }

    if (e.key === 'p' || e.key === 'P') {
      setViewMode(APP.viewMode === 'parallel' ? 'grid2d' : 'parallel', true);
      return;
    }

    if ((e.key === 'g' || e.key === 'G') && accounts.isAdmin()) {
      document.getElementById('adminGameDrawer').classList.toggle('hidden');
      renderGodPanelUI();
      SFX.play('select');
      return;
    }

    if (is3DViewMode()) {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        APP.stack3d.targetYaw -= 0.14;
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        APP.stack3d.targetYaw += 0.14;
      } else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        APP.stack3d.targetZ += 40;
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        APP.stack3d.targetZ -= 40;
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
      return;
    }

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

async function handleIncomingUrlLinks() {
  const params = new URLSearchParams(window.location.search);
  const roomParam = params.get('room');
  const hash = window.location.hash || '';

  const incomingChallenge = parseChallengeFromHash(hash);
  if (incomingChallenge) {
    social.receiveChallenge(incomingChallenge, true);
    showIncomingChallengeModal(incomingChallenge);
    return;
  }

  const incomingTurn = parseTurnFromHash(hash);
  if (incomingTurn) {
    try {
      const restored = deserializeMultiverse(incomingTurn.state);
      start2PMatch(false, {
        variant: incomingTurn.meta.variant || restored.variant,
        whiteName: incomingTurn.meta.whiteName || 'White',
        blackName: incomingTurn.meta.blackName || 'Black',
        multiverse: restored
      });
      return;
    } catch {
      // Ignore malformed hash
    }
  }

  if (roomParam && mp.lanAvailable) {
    await joinLanRoomByCode(roomParam);
  }
}

async function boot() {
  try {
    const canvas = document.getElementById('multiverseCanvas');
    const viewCallbacks = {
      isHumanTurn,
      canSubmitCurrentTurn,
      isBoardFlipped
    };
    renderer = new MultiverseRenderer(canvas, APP, viewCallbacks);
    renderer3d = new StackRenderer3D(canvas, APP, viewCallbacks);

    mp = new MultiplayerClient({
      onRemoteState: (serialized) => {
        try {
          APP.mv = deserializeMultiverse(serialized);
          APP.turnStartMv = APP.mv.clone();
          APP.stagedHistory = [];
          APP.stagedNotations = [];
          APP.selected = null;
          syncMultiplayerNamesFromClient();
          updateSelectionOverlay();
          refreshThreatAndHUDState();
          focusActiveViewOnPresent(false, false);
          SFX.play('move');
        } catch {
          // Ignore invalid remote payload
        }
      },
      onStatusChange: () => {
        if (APP.mode === 'mp') {
          syncMultiplayerNamesFromClient();
          refreshThreatAndHUDState();
        }
      },
      onChat: (chatLog) => renderRoomChat(chatLog)
    });

    social.subscribe(() => renderFriendsAndChallengesUI());
    accounts.subscribe(() => renderAccountAndRankUI());

    let savedTheme = DEFAULT_THEME;
    try {
      const stored = localStorage.getItem(THEME_STORAGE_KEY);
      if (stored && THEME_ORDER.includes(stored)) savedTheme = stored;
      if (localStorage.getItem(SECRET_UNLOCK_STORAGE_KEY) === '1') {
        APP.openings.secretsUnlocked = true;
      }
      const storedCounters = localStorage.getItem(COUNTERS_ENABLED_STORAGE_KEY);
      if (storedCounters === '0') {
        APP.openings.countersEnabled = false;
      } else if (storedCounters === '1') {
        APP.openings.countersEnabled = true;
      }
    } catch {
      // ignore
    }

    buildSprites('logoSprite', savedTheme);
    applyTheme(savedTheme, false);
    renderer.resize();
    window.addEventListener('resize', () => renderer.resize());

    bindCanvasEvents(canvas);
    bindUIControls();

    setTutorialTab(0);
    renderFriendsAndChallengesUI();
    renderAccountAndRankUI();
    start2PMatch(false);

    function renderLoop(timestamp) {
      try {
        if (is3DViewMode()) {
          renderer3d.render(timestamp);
        } else {
          renderer.renderFrame(timestamp);
        }
      } catch (renderErr) {
        console.error('[5D Chess Render Error]', renderErr);
      }
      requestAnimationFrame(renderLoop);
    }
    requestAnimationFrame(renderLoop);
    window.__CHESS_APP_BOOTED__ = true;

    await mp.detectLanServer();
    await accounts.syncWithServer(mp.lanAvailable);
    syncSocialWithAccount();
    renderAccountAndRankUI();
    if (mp.lanAvailable) {
      social.syncChallengesWithLanServer();
    }
    await handleIncomingUrlLinks();
  } catch (err) {
    console.error('[5D Chess Boot Error]', err);
    if (typeof window !== 'undefined' && typeof window.__showBootError === 'function') {
      window.__showBootError(err);
    }
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}
