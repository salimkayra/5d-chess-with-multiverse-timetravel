/* ============================================================================
 * 8-Bit 5D Chess — Theme-Aware HTML5 Canvas Multiverse Renderer & Camera
 * Supports '8bit', 'realistic', and 'sketch' styles + Ghost Branch Preview
 * ============================================================================ */

import { BOARD_PX, COL_STRIDE, ROW_STRIDE, SQ_PX, getMoveAxisStyle } from './constants.js';
import { boardHasKing, formatTimeline, halfTurnOf, nextSlot } from './engine.js';
import { getSprite } from './sprites.js';
import { getTheme } from './themes.js';
import { computeViewLayout, findSquareInViewLayout } from './view_layouts.js';

// +L (White branches) rendered ABOVE L0 (-l * ROW_STRIDE); -L (Black branches) BELOW L0
export function boardOriginWorld(l, col) {
  return {
    wx: col * COL_STRIDE,
    wy: -l * ROW_STRIDE - BOARD_PX / 2
  };
}

export function logicalToVisualSquare(x, y, flipped) {
  return flipped ? { vx: 7 - x, vy: 7 - y } : { vx: x, vy: y };
}

export function visualToLogicalSquare(vx, vy, flipped) {
  return flipped ? { x: 7 - vx, y: 7 - vy } : { x: vx, y: vy };
}

export function squareCenterWorld(board, x, y, flipped) {
  const { wx, wy } = boardOriginWorld(board.l, board.col);
  const { vx, vy } = logicalToVisualSquare(x, y, flipped);
  return {
    cx: wx + (vx + 0.5) * SQ_PX,
    cy: wy + (vy + 0.5) * SQ_PX
  };
}

export class MultiverseRenderer {
  constructor(canvas, appState, callbacks) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.app = appState;
    this.isHumanTurn = callbacks.isHumanTurn;
    this.canSubmitCurrentTurn = callbacks.canSubmitCurrentTurn;
    this.isBoardFlipped = callbacks.isBoardFlipped;
    this._boundRender = (ts) => this.render(ts);
  }

  resize() {
    const rect = this.canvas.parentElement.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    this.canvas.width = Math.max(1, Math.floor(rect.width * dpr));
    this.canvas.height = Math.max(1, Math.floor(rect.height * dpr));
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  screenToWorld(sx, sy) {
    const rect = this.canvas.parentElement.getBoundingClientRect();
    return {
      wx: (sx - rect.width / 2) / this.app.zoom + this.app.camX,
      wy: (sy - rect.height / 2) / this.app.zoom + this.app.camY
    };
  }

  getActiveLayout() {
    const sv = this.app.sliceView || {};
    const mode =
      this.app.viewMode === 'history' || this.app.viewMode === 'parallel'
        ? this.app.viewMode
        : 'grid2d';
    return computeViewLayout(this.app.mv, mode, {
      selected: this.app.selected,
      historyTimeline: sv.historyTimeline,
      historyShowOpponent: sv.historyShowOpponent,
      parallelTurn: sv.parallelTurn,
      parallelShowAdjacent: sv.parallelShowAdjacent,
      parallelShowOpponent: sv.parallelShowOpponent
    });
  }

  squareCenterInLayout(layout, boardKey, x, y, flipped) {
    const entry = layout.posByKey.get(boardKey);
    if (!entry) return null;
    const { vx, vy } = logicalToVisualSquare(x, y, flipped);
    return {
      cx: entry.wx + (vx + 0.5) * SQ_PX,
      cy: entry.wy + (vy + 0.5) * SQ_PX
    };
  }

  findSquareAtScreenPos(clientX, clientY) {
    if (!this.app.mv) return null;
    const rect = this.canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    const { wx, wy } = this.screenToWorld(sx, sy);
    const flipped = this.isBoardFlipped();
    const layout = this.getActiveLayout();
    return findSquareInViewLayout(wx, wy, layout, flipped);
  }

  setCameraImmediate(x, y, z = this.app.zoom) {
    this.app.camX = this.app.targetCamX = x;
    this.app.camY = this.app.targetCamY = y;
    this.app.zoom = this.app.targetZoom = z;
  }

  focusBoard(boardKey) {
    if (!this.app.mv) return;
    const layout = this.getActiveLayout();
    const entry = layout.posByKey.get(boardKey);
    if (!entry) return;
    this.app.targetCamX = entry.wx + BOARD_PX / 2;
    this.app.targetCamY = entry.wy + BOARD_PX / 2;
    this.app.targetZoom = Math.max(0.95, Math.min(1.4, this.app.targetZoom));
  }

  isClassicActive() {
    const mv = this.app.mv;
    if (!mv) return false;
    return typeof mv.isClassicMode === 'function' ? mv.isClassicMode() : mv.variant === 'classic';
  }

  focusCameraOnPresent(immediate = false, adjustZoom = false) {
    if (!this.app.mv) return;
    const layout = this.getActiveLayout();

    if (layout.isClassic || this.isClassicActive()) {
      const rect = this.canvas.parentElement.getBoundingClientRect();
      const tz = adjustZoom || immediate
        ? Math.max(0.95, Math.min(2.8, Math.min(rect.width, rect.height) / (BOARD_PX + 76)))
        : this.app.targetZoom;
      if (immediate) {
        this.setCameraImmediate(0, 0, tz);
      } else {
        this.app.targetCamX = 0;
        this.app.targetCamY = 0;
        this.app.targetZoom = tz;
      }
      return;
    }

    if (layout.mode === 'history' || layout.mode === 'parallel') {
      this.fitEntireMultiverse(immediate);
      return;
    }

    const present = this.app.mv.getPresentInfo();
    const playableAtPresent = this.app.mv
      .getMovableBoards(this.app.mv.activePlayer)
      .filter((b) => b.col === present.col);

    let focusL = 0;
    if (playableAtPresent.length > 0) {
      focusL = playableAtPresent.reduce((sum, b) => sum + b.l, 0) / playableAtPresent.length;
    } else {
      const { minActiveL, maxActiveL } = this.app.mv.getActiveBounds();
      focusL = (minActiveL + maxActiveL) / 2;
    }

    const tx = present.col * COL_STRIDE + BOARD_PX / 2;
    const ty = -focusL * ROW_STRIDE;
    let tz = this.app.targetZoom;

    if (adjustZoom) {
      const { minActiveL, maxActiveL } = this.app.mv.getActiveBounds();
      const rect = this.canvas.parentElement.getBoundingClientRect();
      const activeRows = Math.max(1, maxActiveL - minActiveL + 1);
      tz = Math.max(0.55, Math.min(1.38, (rect.height * 0.8) / (activeRows * ROW_STRIDE + 80)));
    }

    if (immediate) {
      this.setCameraImmediate(tx, ty, tz);
    } else {
      this.app.targetCamX = tx;
      this.app.targetCamY = ty;
      this.app.targetZoom = tz;
    }
  }

  fitEntireMultiverse(immediate = false) {
    if (!this.app.mv || this.app.mv.boards.size === 0) return;
    const layout = this.getActiveLayout();
    if (layout.isClassic || this.isClassicActive()) {
      this.focusCameraOnPresent(immediate, true);
      return;
    }
    const { minX, maxX, minY, maxY } = layout.bounds;

    const rect = this.canvas.parentElement.getBoundingClientRect();
    const spanW = Math.max(260, maxX - minX);
    const spanH = Math.max(260, maxY - minY);
    const tz = Math.max(0.32, Math.min(1.45, Math.min(rect.width / spanW, rect.height / spanH) * 0.86));
    const tx = (minX + maxX) / 2;
    const ty = (minY + maxY) / 2;

    if (immediate) {
      this.setCameraImmediate(tx, ty, tz);
    } else {
      this.app.targetCamX = tx;
      this.app.targetCamY = ty;
      this.app.targetZoom = tz;
    }
  }

  drawBackdrop(W, H, theme) {
    const ctx = this.ctx;
    ctx.fillStyle = theme.backdrop;
    ctx.fillRect(0, 0, W, H);

    if (theme.backdropMode === 'studio') {
      const grad = ctx.createRadialGradient(W / 2, H / 2, 40, W / 2, H / 2, Math.max(W, H) * 0.72);
      grad.addColorStop(0, 'rgba(92, 66, 44, 0.24)');
      grad.addColorStop(0.55, 'rgba(34, 24, 18, 0.10)');
      grad.addColorStop(1, 'rgba(0, 0, 0, 0.58)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);
    }
  }

  drawWorldBackdrop(W, H, theme) {
    const ctx = this.ctx;
    if (theme.backdropMode === 'stars') {
      for (const st of this.app.stars) {
        ctx.fillStyle = st.color;
        ctx.fillRect(st.x, st.y, st.size, st.size);
      }
      return;
    }

    if (theme.backdropMode === 'paper') {
      // Architectural graph-paper drafting lines in world coordinates
      const halfW = W / (2 * this.app.zoom) + 80;
      const halfH = H / (2 * this.app.zoom) + 80;
      const step = 28;
      const startX = Math.floor((this.app.camX - halfW) / step) * step;
      const endX = Math.ceil((this.app.camX + halfW) / step) * step;
      const startY = Math.floor((this.app.camY - halfH) / step) * step;
      const endY = Math.ceil((this.app.camY + halfH) / step) * step;

      ctx.save();
      ctx.strokeStyle = 'rgba(71, 101, 140, 0.13)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let gx = startX; gx <= endX; gx += step) {
        ctx.moveTo(gx, startY);
        ctx.lineTo(gx, endY);
      }
      for (let gy = startY; gy <= endY; gy += step) {
        ctx.moveTo(startX, gy);
        ctx.lineTo(endX, gy);
      }
      ctx.stroke();
      ctx.restore();
    }
  }

  drawPixelArrow(x1, y1, x2, y2, color, width = 3, dashed = false, curved = true) {
    const ctx = this.ctx;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    if (dashed) ctx.setLineDash([7, 5]);

    let endAngle;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    if (curved && (Math.abs(x2 - x1) > 10 || Math.abs(y2 - y1) > 10)) {
      const mx = (x1 + x2) / 2;
      const my = (y1 + y2) / 2;
      const dist = Math.hypot(x2 - x1, y2 - y1);
      const offset = Math.min(56, dist * 0.22);
      const nx = -(y2 - y1) / (dist || 1);
      const ny = (x2 - x1) / (dist || 1);
      const cx = mx + nx * offset;
      const cy = my + ny * offset;
      ctx.quadraticCurveTo(cx, cy, x2, y2);
      endAngle = Math.atan2(y2 - cy, x2 - cx);
    } else {
      ctx.lineTo(x2, y2);
      endAngle = Math.atan2(y2 - y1, x2 - x1);
    }
    ctx.stroke();
    ctx.setLineDash([]);

    const headLen = Math.max(7, width * 3.1);
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - headLen * Math.cos(endAngle - 0.45), y2 - headLen * Math.sin(endAngle - 0.45));
    ctx.lineTo(x2 - headLen * Math.cos(endAngle + 0.45), y2 - headLen * Math.sin(endAngle + 0.45));
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  drawGhostBranchPreview(move, theme, pulse) {
    const mv = this.app.mv;
    const targetBoard = mv.boards.get(move.to.key);
    if (!targetBoard) return;

    const ctx = this.ctx;
    const newL = move.color === 'w' ? mv.maxWhiteL + 1 : mv.minBlackL - 1;
    const ns = nextSlot(targetBoard.t, move.color);
    const ghostCol = halfTurnOf(ns.t, ns.color);
    const ghostOrig = boardOriginWorld(newL, ghostCol);
    const parentOrig = boardOriginWorld(targetBoard.l, targetBoard.col);

    // Connector pipe from historical target board to future ghost branch
    const startX = parentOrig.wx + BOARD_PX / 2;
    const startY = newL > targetBoard.l ? parentOrig.wy : parentOrig.wy + BOARD_PX;
    const endX = ghostOrig.wx;
    const endY = ghostOrig.wy + BOARD_PX / 2;

    ctx.save();
    ctx.strokeStyle = theme.branchColor;
    ctx.lineWidth = 3;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.lineTo(startX, endY);
    ctx.lineTo(endX, endY);
    ctx.stroke();

    // Ghost board outline
    ctx.fillStyle = theme.id === 'sketch' ? 'rgba(147, 51, 234, 0.12)' : 'rgba(232, 121, 249, 0.14)';
    ctx.fillRect(ghostOrig.wx, ghostOrig.wy, BOARD_PX, BOARD_PX);
    ctx.strokeStyle = theme.branchGlow;
    ctx.lineWidth = 2.5 + pulse;
    ctx.strokeRect(ghostOrig.wx - 2, ghostOrig.wy - 2, BOARD_PX + 4, BOARD_PX + 4);
    ctx.setLineDash([]);

    ctx.fillStyle = theme.branchColor;
    ctx.font = theme.fontPresent;
    ctx.textAlign = 'center';
    ctx.fillText(
      `NEW ${formatTimeline(newL)} • T${ns.t}-${ns.color.toUpperCase()}`,
      ghostOrig.wx + BOARD_PX / 2,
      ghostOrig.wy + BOARD_PX / 2 + 4
    );
    ctx.restore();
  }

  startLoop() {
    requestAnimationFrame(this._boundRender);
  }

  render(timestamp) {
    this.renderFrame(timestamp);
    requestAnimationFrame(this._boundRender);
  }

  renderFrame(timestamp) {
    const ctx = this.ctx;
    const app = this.app;
    const themeId = app.theme || '8bit';
    const theme = getTheme(themeId);
    const rect = this.canvas.parentElement.getBoundingClientRect();
    const W = rect.width;
    const H = rect.height;

    if (!app.isDragging) {
      app.camX += (app.targetCamX - app.camX) * 0.22;
      app.camY += (app.targetCamY - app.camY) * 0.22;
      app.zoom += (app.targetZoom - app.zoom) * 0.22;
    }

    this.drawBackdrop(W, H, theme);

    if (!app.mv) {
      return;
    }

    const pulse = 0.5 + 0.5 * Math.sin(timestamp * 0.0055);
    const flipped = this.isBoardFlipped();
    const layout = this.getActiveLayout();

    ctx.save();
    ctx.translate(W / 2, H / 2);
    ctx.scale(app.zoom, app.zoom);
    ctx.translate(-app.camX, -app.camY);
    ctx.imageSmoothingEnabled = !theme.pixelated;

    // 1. Theme Backdrop Pattern (Stars / Paper Drafting Grid)
    this.drawWorldBackdrop(W, H, theme);

    const isClassic = Boolean(layout.isClassic || this.isClassicActive());

    // 2. Timeline Horizontal Tracks & Left Badges (5D Multiverse views only)
    if (!isClassic) {
      const rowsByL = new Map();
      for (const entry of layout.entries) {
        if (!rowsByL.has(entry.board.l)) rowsByL.set(entry.board.l, []);
        rowsByL.get(entry.board.l).push(entry);
      }
      const visibleTimelines = Array.from(rowsByL.keys()).sort((a, b) => b - a);
      for (const l of visibleTimelines) {
        const rowEntries = rowsByL.get(l).sort((a, b) => a.wx - b.wx);
        if (rowEntries.length === 0) continue;
        const firstE = rowEntries[0];
        const lastE = rowEntries[rowEntries.length - 1];
        const isActive = app.mv.isTimelineActive(l);
        const rowCenterY = firstE.wy + BOARD_PX / 2;

        ctx.fillStyle = isActive ? theme.trackActiveFill : theme.trackInactiveFill;
        ctx.fillRect(firstE.wx - 24, firstE.wy - 14, lastE.wx - firstE.wx + BOARD_PX + 48, BOARD_PX + 28);

        ctx.strokeStyle = isActive ? theme.trackActiveStroke : theme.trackInactiveStroke;
        ctx.lineWidth = theme.sketchWobble ? 3 : 6;
        ctx.beginPath();
        ctx.moveTo(firstE.wx, rowCenterY);
        ctx.lineTo(lastE.wx + BOARD_PX, rowCenterY);
        ctx.stroke();

        // Timeline Badge
        ctx.fillStyle = isActive ? theme.badgeActiveBg : theme.badgeInactiveBg;
        ctx.strokeStyle = l > 0 ? theme.badgeWhiteBorder : l < 0 ? theme.badgeBlackBorder : theme.badgeOriginBorder;
        if (!isActive) ctx.strokeStyle = theme.badgeInactiveBorder;
        ctx.lineWidth = 2.5;
        ctx.fillRect(firstE.wx - 84, rowCenterY - 22, 70, 44);
        ctx.strokeRect(firstE.wx - 84, rowCenterY - 22, 70, 44);

        ctx.fillStyle = isActive ? theme.badgeActiveText : theme.badgeInactiveText;
        ctx.font = theme.fontTitle;
        ctx.textAlign = 'center';
        ctx.fillText(formatTimeline(l), firstE.wx - 49, rowCenterY - 2);

        ctx.font = theme.fontSub;
        ctx.fillStyle = isActive ? theme.badgeStatusActive : theme.badgeStatusOptional;
        ctx.fillText(isActive ? 'ACTIVE' : 'OPTIONAL', firstE.wx - 49, rowCenterY + 14);
      }
    }

    // Parallel View vertical timeline-stack rails & turn column headers
    if (layout.mode === 'parallel' && layout.entries.length > 0) {
      const colsByX = new Map();
      for (const e of layout.entries) {
        const key = `${e.board.t},${e.board.color}`;
        if (!colsByX.has(key)) colsByX.set(key, []);
        colsByX.get(key).push(e);
      }
      for (const colEntries of colsByX.values()) {
        colEntries.sort((a, b) => a.wy - b.wy);
        const topE = colEntries[0];
        const botE = colEntries[colEntries.length - 1];
        const cx = topE.wx + BOARD_PX / 2;

        ctx.save();
        ctx.strokeStyle = theme.parallelColor;
        ctx.globalAlpha = 0.35;
        ctx.lineWidth = 3;
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.moveTo(cx, topE.wy);
        ctx.lineTo(cx, botE.wy + BOARD_PX);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();

        // Turn Column Header Pill
        const isFocalTurn = topE.board.t === layout.activeTurn;
        ctx.fillStyle = isFocalTurn ? theme.presentHeaderBg : theme.badgeInactiveBg;
        ctx.strokeStyle = isFocalTurn ? theme.parallelColor : theme.badgeInactiveBorder;
        ctx.lineWidth = 2;
        ctx.fillRect(topE.wx + 12, topE.wy - 48, BOARD_PX - 24, 20);
        ctx.strokeRect(topE.wx + 12, topE.wy - 48, BOARD_PX - 24, 20);
        ctx.fillStyle = isFocalTurn ? theme.presentHeaderText : theme.badgeInactiveText;
        ctx.font = theme.fontPresent;
        ctx.textAlign = 'center';
        ctx.fillText(
          `TURN ${topE.board.t} • ${topE.board.color === 'w' ? 'WHITE' : 'BLACK'}`,
          cx,
          topE.wy - 34
        );
      }
    }

    // 3. "THE PRESENT" Vertical Beam
    const present = app.mv.getPresentInfo();
    const readyToCommit = this.canSubmitCurrentTurn();
    if (layout.presentBeam && layout.presentBeam.visible) {
      const { x: presentX, top: beamTop, width: beamWidth, height: beamHeight } = layout.presentBeam;
      ctx.fillStyle = readyToCommit
        ? theme.presentReadyFill
        : present.color === 'w'
          ? theme.presentWhiteFill
          : theme.presentBlackFill;
      ctx.fillRect(presentX, beamTop, beamWidth, beamHeight);

      ctx.strokeStyle = readyToCommit
        ? theme.presentReadyStroke
        : present.color === 'w'
          ? theme.presentWhiteStroke
          : theme.presentBlackStroke;
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 6]);
      ctx.strokeRect(presentX, beamTop, beamWidth, beamHeight);
      ctx.setLineDash([]);

      ctx.fillStyle = readyToCommit ? theme.presentHeaderReadyBg : theme.presentHeaderBg;
      ctx.strokeStyle = readyToCommit
        ? theme.presentReadyStroke
        : present.color === 'w'
          ? theme.presentWhiteStroke
          : theme.presentBlackStroke;
      ctx.lineWidth = 2;
      ctx.fillRect(presentX + 12, beamTop - 26, BOARD_PX, 22);
      ctx.strokeRect(presentX + 12, beamTop - 26, BOARD_PX, 22);
      ctx.fillStyle = readyToCommit ? theme.presentHeaderReadyText : theme.presentHeaderText;
      ctx.font = theme.fontPresent;
      ctx.textAlign = 'center';
      ctx.fillText(`PRESENT T${present.t}-${present.color.toUpperCase()}`, presentX + 12 + BOARD_PX / 2, beamTop - 11);
    }

    // 4. Timeline Branching Pipes (only when both parent and child are visible in layout)
    for (const link of app.mv.branchLinks) {
      const pEntry = layout.posByKey.get(link.parentKey);
      const cEntry = layout.posByKey.get(link.childKey);
      if (!pEntry || !cEntry) continue;
      const startX = pEntry.wx + BOARD_PX / 2;
      const startY = link.childL > link.parentL ? pEntry.wy : pEntry.wy + BOARD_PX;
      const endX = cEntry.wx;
      const endY = cEntry.wy + BOARD_PX / 2;

      ctx.strokeStyle = link.createdBy === 'w' ? theme.branchWhite : theme.branchBlack;
      ctx.lineWidth = theme.sketchWobble ? 3 : 4;
      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.lineTo(startX, endY);
      ctx.lineTo(endX, endY);
      ctx.stroke();

      ctx.fillStyle = theme.branchNode;
      ctx.fillRect(startX - 4, startY - 4, 8, 8);
    }

    // Group legal destination highlights by board
    const destByBoard = new Map();
    if (app.selected) {
      for (const m of app.selected.moves) {
        if (!destByBoard.has(m.to.key)) destByBoard.set(m.to.key, []);
        destByBoard.get(m.to.key).push(m);
      }
    }

    // 5. Render All Visible 8x8 Chessboards
    const humanActive = this.isHumanTurn();
    for (const entry of layout.entries) {
      const board = entry.board;
      const { wx, wy } = entry;
      const isActiveL = app.mv.isTimelineActive(board.l);
      const isFutureLocked = board.isPlayable && board.col > present.col;
      const isNoKingOpt = board.isPlayable && !boardHasKing(board, board.color);
      const isCurrentActorPlayable =
        board.isPlayable && !isFutureLocked && board.color === app.mv.activePlayer && !app.gameOver;
      const boardMoves = destByBoard.get(board.key) || [];

      ctx.fillStyle = theme.boardShadow;
      ctx.fillRect(wx - 4, wy - 4, BOARD_PX + 12, BOARD_PX + 12);

      let borderColor = theme.boardHistoryBorder;
      let borderWidth = 3;
      if (board.isPlayable) {
        if (board.color === 'w') {
          borderColor = isCurrentActorPlayable ? theme.boardWhitePlayableBorder : theme.boardWhiteWaitBorder;
        } else {
          borderColor = isCurrentActorPlayable ? theme.boardBlackPlayableBorder : theme.boardBlackWaitBorder;
        }
        borderWidth = isCurrentActorPlayable ? 5 : 3;
      }
      if (boardMoves.length > 0 && (!app.selected || app.selected.key !== board.key)) {
        const hasMultiverse = boardMoves.some((m) => m.plane === 'parallel' || m.plane === 'multiverse');
        const repMove = hasMultiverse
          ? boardMoves.find((m) => m.plane === 'parallel' || m.plane === 'multiverse')
          : boardMoves[0];
        borderColor = getMoveAxisStyle(repMove, themeId).core;
        borderWidth = 5;
      }

      ctx.fillStyle = theme.boardFrameBg;
      ctx.fillRect(wx - 5, wy - 5, BOARD_PX + 10, BOARD_PX + 10);
      ctx.strokeStyle = borderColor;
      ctx.lineWidth = borderWidth;
      if (board.isPlayable && (!isActiveL || isFutureLocked || isNoKingOpt)) ctx.setLineDash([6, 4]);
      ctx.strokeRect(wx - 4, wy - 4, BOARD_PX + 8, BOARD_PX + 8);
      if (theme.sketchWobble) {
        ctx.lineWidth = 1.2;
        ctx.strokeRect(wx - 6.5, wy - 2.5, BOARD_PX + 12, BOARD_PX + 6);
      }
      ctx.setLineDash([]);

      // Board Top Header
      ctx.font = theme.fontSub;
      if (isClassic) {
        const inCheck = app.currentThreats && app.currentThreats.length > 0;
        ctx.textAlign = 'center';
        ctx.fillStyle = inCheck
          ? theme.checkBoxColor
          : board.color === 'w'
            ? theme.boardHeaderWhite
            : theme.boardHeaderBlack;
        const sideLbl = board.color === 'w' ? 'WHITE' : 'BLACK';
        ctx.fillText(
          inCheck ? `CHECK! • TURN ${board.t} • ${sideLbl}` : `NORMAL CHESS • TURN ${board.t} • ${sideLbl} TO MOVE`,
          wx + BOARD_PX / 2,
          wy - 10
        );
      } else {
        ctx.textAlign = 'left';
        ctx.fillStyle =
          board.isPlayable && !isFutureLocked
            ? board.color === 'w'
              ? theme.boardHeaderWhite
              : theme.boardHeaderBlack
            : theme.boardHeaderHistory;
        const stateTag = board.isPlayable
          ? isFutureLocked
            ? '🔒 FUTURE'
            : isNoKingOpt
              ? 'NO KING OPT'
              : isCurrentActorPlayable && humanActive
                ? '★ PLAY'
                : 'WAIT'
          : 'HISTORY';
        ctx.fillText(`T${board.t}-${board.color.toUpperCase()} [${stateTag}]`, wx, wy - 9);
      }

      // Neon Axis Target Beacon Badge on distant reachable boards (Purple = TIME, Blue = MULTIVERSE)
      if (boardMoves.length > 0 && (!app.selected || app.selected.key !== board.key)) {
        const hasMultiverse = boardMoves.some((m) => m.plane === 'parallel' || m.plane === 'multiverse');
        const repMove = hasMultiverse
          ? boardMoves.find((m) => m.plane === 'parallel' || m.plane === 'multiverse')
          : boardMoves[0];
        const axis = getMoveAxisStyle(repMove, themeId);
        ctx.fillStyle = hasMultiverse
          ? (themeId === 'sketch' ? '#e0f2fe' : '#082f49')
          : (themeId === 'sketch' ? '#f3e8ff' : '#4a044e');
        ctx.strokeStyle = axis.core;
        ctx.lineWidth = 2;
        ctx.fillRect(wx + BOARD_PX - 76, wy - 21, 76, 15);
        ctx.strokeRect(wx + BOARD_PX - 76, wy - 21, 76, 15);
        ctx.fillStyle = themeId === 'sketch' ? '#1c1917' : '#ffffff';
        ctx.font = '11px "VT323", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(
          hasMultiverse ? `MULTI (${boardMoves.length})` : `TIME (${boardMoves.length})`,
          wx + BOARD_PX - 38,
          wy - 10
        );
      }

      const lightSq = board.isPlayable && !isFutureLocked ? theme.lightPlayable : theme.lightHistory;
      const darkSq = board.isPlayable && !isFutureLocked ? theme.darkPlayable : theme.darkHistory;

      for (let y = 0; y < 8; y++) {
        for (let x = 0; x < 8; x++) {
          const { vx, vy } = logicalToVisualSquare(x, y, flipped);
          const sx = wx + vx * SQ_PX;
          const sy = wy + vy * SQ_PX;
          const isDark = (x + y) % 2 === 1;
          ctx.fillStyle = isDark ? darkSq : lightSq;
          ctx.fillRect(sx, sy, SQ_PX, SQ_PX);

          // Sketch cross-hatching texture on dark squares
          if (theme.crossHatchDark && isDark) {
            ctx.strokeStyle = 'rgba(41, 37, 36, 0.16)';
            ctx.lineWidth = 0.8;
            ctx.beginPath();
            ctx.moveTo(sx + 2, sy + SQ_PX - 2);
            ctx.lineTo(sx + SQ_PX - 2, sy + 2);
            ctx.moveTo(sx + 2, sy + 10);
            ctx.lineTo(sx + 10, sy + 2);
            ctx.moveTo(sx + 10, sy + SQ_PX - 2);
            ctx.lineTo(sx + SQ_PX - 2, sy + 10);
            ctx.stroke();
          }

          if (app.selected && app.selected.key === board.key && app.selected.x === x && app.selected.y === y) {
            ctx.fillStyle = theme.selectedFill;
            ctx.fillRect(sx, sy, SQ_PX, SQ_PX);
          }

          const piece = board.grid[y][x];
          if (piece) {
            const sp = getSprite(piece.color, piece.type, themeId);
            if (sp) {
              ctx.save();
              if (isFutureLocked) ctx.globalAlpha = 0.72;
              if (theme.pixelated) {
                ctx.fillStyle = 'rgba(2, 6, 23, 0.45)';
                ctx.fillRect(sx + 3, sy + 16, SQ_PX - 6, 2);
              }
              ctx.drawImage(sp, sx + 1.5, sy + 1.5, SQ_PX - 3, SQ_PX - 3);
              ctx.restore();
            }
          }
        }
      }

      // Subtle Future-Lock veil on boards waiting for The Present bar to catch up
      if (isFutureLocked && boardMoves.length === 0) {
        ctx.fillStyle = themeId === 'sketch' ? 'rgba(245, 238, 220, 0.24)' : 'rgba(15, 23, 42, 0.24)';
        ctx.fillRect(wx, wy, BOARD_PX, BOARD_PX);
      }

      // High-Visibility NEON 4-Axis Legal Move Highlights:
      // Normal (Length/Width) = Neon Green | Time = Neon Purple | Multiverse = Neon Blue
      for (const m of boardMoves) {
        const { vx, vy } = logicalToVisualSquare(m.to.x, m.to.y, flipped);
        const sx = wx + vx * SQ_PX;
        const sy = wy + vy * SQ_PX;
        const axis = getMoveAxisStyle(m, themeId);

        // Bright translucent square wash for easy readability
        ctx.fillStyle = axis.fill;
        ctx.fillRect(sx, sy, SQ_PX, SQ_PX);

        if (m.captured) {
          ctx.strokeStyle = axis.core;
          ctx.lineWidth = 2.6;
          if (theme.pixelated) {
            ctx.strokeRect(sx + 1.5, sy + 1.5, SQ_PX - 3, SQ_PX - 3);
          } else {
            ctx.beginPath();
            ctx.arc(sx + SQ_PX / 2, sy + SQ_PX / 2, SQ_PX * 0.42, 0, Math.PI * 2);
            ctx.stroke();
          }
          if (axis.dualColor) {
            ctx.strokeStyle = axis.dualColor;
            ctx.lineWidth = 1.4;
            ctx.strokeRect(sx + 3.5, sy + 3.5, SQ_PX - 7, SQ_PX - 7);
          }
        } else if (!m.isSpatial) {
          const pad = 4.2 - pulse * 1.1;
          ctx.strokeStyle = axis.dualColor || axis.glow;
          ctx.lineWidth = 2.2;
          if (theme.pixelated) {
            ctx.strokeRect(sx + pad, sy + pad, SQ_PX - pad * 2, SQ_PX - pad * 2);
            ctx.fillStyle = axis.core;
            ctx.fillRect(sx + 7, sy + 7, 6, 6);
          } else {
            ctx.beginPath();
            ctx.arc(sx + SQ_PX / 2, sy + SQ_PX / 2, 5.8 + pulse * 1.0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.fillStyle = axis.core;
            ctx.beginPath();
            ctx.arc(sx + SQ_PX / 2, sy + SQ_PX / 2, 3.2, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (theme.pixelated) {
          const pip = 7 + pulse * 1.4;
          ctx.fillStyle = axis.core;
          ctx.fillRect(sx + (SQ_PX - pip) / 2, sy + (SQ_PX - pip) / 2, pip, pip);
          ctx.strokeStyle = '#020617';
          ctx.lineWidth = 1.2;
          ctx.strokeRect(sx + (SQ_PX - pip) / 2, sy + (SQ_PX - pip) / 2, pip, pip);
        } else {
          ctx.fillStyle = axis.core;
          ctx.globalAlpha = 0.92;
          ctx.beginPath();
          ctx.arc(sx + SQ_PX / 2, sy + SQ_PX / 2, 4.2 + pulse * 0.7, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = axis.glow;
          ctx.lineWidth = 1.2;
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
      }

      // File & Rank Labels
      if (app.zoom >= 0.82) {
        ctx.font = theme.fontCoord;
        ctx.fillStyle = theme.coordColor;
        ctx.textAlign = 'left';
        for (let vy = 0; vy < 8; vy++) {
          const ly = flipped ? 7 - vy : vy;
          ctx.fillText(String(8 - ly), wx + 1.5, wy + vy * SQ_PX + 7);
        }
        ctx.textAlign = 'right';
        for (let vx = 0; vx < 8; vx++) {
          const lx = flipped ? 7 - vx : vx;
          ctx.fillText('abcdefgh'[lx], wx + (vx + 1) * SQ_PX - 1.5, wy + BOARD_PX - 1.5);
        }
      }
    }

    // 5b. All-Axes Neon Move Beams (Time = Neon Purple, Multiverse = Neon Blue) for Selected Piece
    if (app.selected && layout.posByKey.has(app.selected.key)) {
      const originCenter = this.squareCenterInLayout(
        layout,
        app.selected.key,
        app.selected.x,
        app.selected.y,
        flipped
      );
      if (originCenter) {
        for (const m of app.selected.moves) {
          if (m.isSpatial) continue;
          const destCenter = this.squareCenterInLayout(layout, m.to.key, m.to.x, m.to.y, flipped);
          if (!destCenter) continue;
          const axis = getMoveAxisStyle(m, themeId);
          ctx.save();
          ctx.globalAlpha = 0.56;
          this.drawPixelArrow(
            originCenter.cx,
            originCenter.cy,
            destCenter.cx,
            destCenter.cy,
            axis.core,
            2.4,
            true,
            true
          );
          ctx.restore();
        }
      }
    }

    // 6. Staged & Committed Move Arrows
    if (app.showArrows) {
      for (const arr of app.mv.moveArrows) {
        const p1 = this.squareCenterInLayout(layout, arr.fromKey, arr.fromX, arr.fromY, flipped);
        const p2 = this.squareCenterInLayout(layout, arr.toKey, arr.toX, arr.toY, flipped);
        if (!p1 || !p2) continue;
        const col =
          arr.kind === 'branch'
            ? arr.staged
              ? theme.branchGlow
              : theme.branchColor
            : arr.kind === 'parallel'
              ? theme.parallelColor
              : theme.spatialColor;
        if (isClassic || arr.kind !== 'spatial' || arr.staged) {
          ctx.save();
          ctx.globalAlpha = arr.staged ? 0.95 : 0.48;
          this.drawPixelArrow(
            p1.cx,
            p1.cy,
            p2.cx,
            p2.cy,
            col,
            arr.staged ? 3.2 : 2.5,
            false,
            arr.kind !== 'spatial'
          );
          ctx.restore();
        }
      }
    }

    // 7. Live Hovered 4D Move Ray Trajectory + Ghost Branch Board
    if (app.hoveredMove && !app.hoveredMove.isSpatial) {
      const p1 = this.squareCenterInLayout(
        layout,
        app.hoveredMove.from.key,
        app.hoveredMove.from.x,
        app.hoveredMove.from.y,
        flipped
      );
      const p2 = this.squareCenterInLayout(
        layout,
        app.hoveredMove.to.key,
        app.hoveredMove.to.x,
        app.hoveredMove.to.y,
        flipped
      );
      const rayColor = getMoveAxisStyle(app.hoveredMove, themeId).core;

      if (p1 && p2) {
        const visibleRayPts = (app.hoveredMove.rayPath || [])
          .map((pt) => this.squareCenterInLayout(layout, pt.key, pt.x, pt.y, flipped))
          .filter(Boolean);

        if (visibleRayPts.length > 0) {
          ctx.save();
          ctx.strokeStyle = rayColor;
          ctx.lineWidth = 3.2;
          ctx.setLineDash([6, 4]);
          ctx.beginPath();
          ctx.moveTo(p1.cx, p1.cy);
          for (const rp of visibleRayPts) {
            ctx.lineTo(rp.cx, rp.cy);
          }
          ctx.lineTo(p2.cx, p2.cy);
          ctx.stroke();
          ctx.setLineDash([]);

          for (const rp of visibleRayPts) {
            ctx.fillStyle = rayColor;
            ctx.beginPath();
            ctx.arc(rp.cx, rp.cy, 4.2, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 1.2;
            ctx.stroke();
          }
          ctx.restore();
          const lastPt = visibleRayPts[visibleRayPts.length - 1];
          this.drawPixelArrow(lastPt.cx, lastPt.cy, p2.cx, p2.cy, rayColor, 3.6, false, false);
        } else {
          this.drawPixelArrow(p1.cx, p1.cy, p2.cx, p2.cy, rayColor, 3.6, true, true);
        }
      }
      if (app.hoveredMove.isBranch && layout.mode === 'grid2d') {
        this.drawGhostBranchPreview(app.hoveredMove, theme, pulse);
      }
    }

    // 8. Pulsing Crimson Check & Past-King Threat Lasers
    const activeThreats = app.postViolations.length > 0 ? app.postViolations : app.currentThreats;
    for (const th of activeThreats) {
      const p1 = this.squareCenterInLayout(layout, th.fromKey, th.fromX, th.fromY, flipped);
      const p2 = this.squareCenterInLayout(layout, th.toKey, th.toX, th.toY, flipped);
      const tEntry = layout.posByKey.get(th.toKey);
      if (!tEntry) continue;
      const { vx, vy } = logicalToVisualSquare(th.toX, th.toY, flipped);
      ctx.strokeStyle = theme.checkBoxColor;
      ctx.lineWidth = 3 + pulse * 2;
      ctx.strokeRect(tEntry.wx + vx * SQ_PX, tEntry.wy + vy * SQ_PX, SQ_PX, SQ_PX);

      if (p1 && p2) {
        this.drawPixelArrow(p1.cx, p1.cy, p2.cx, p2.cy, theme.checkArrowColor, 3.5 + pulse, true, true);
      }
    }

    ctx.restore();
  }
}
