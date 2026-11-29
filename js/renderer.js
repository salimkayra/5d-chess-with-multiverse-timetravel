/* ============================================================================
 * 8-Bit 5D Chess — HTML5 Canvas Multiverse Renderer & Camera Controller
 * ============================================================================ */

import { BOARD_PX, COL_STRIDE, ROW_STRIDE, SQ_PX } from './constants.js';
import { formatTimeline } from './engine.js';
import { SPRITE_CACHE } from './sprites.js';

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

  findSquareAtScreenPos(clientX, clientY) {
    if (!this.app.mv) return null;
    const rect = this.canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    const { wx, wy } = this.screenToWorld(sx, sy);
    const flipped = this.isBoardFlipped();

    for (const board of this.app.mv.boards.values()) {
      const orig = boardOriginWorld(board.l, board.col);
      if (wx >= orig.wx && wx < orig.wx + BOARD_PX && wy >= orig.wy && wy < orig.wy + BOARD_PX) {
        const vx = Math.floor((wx - orig.wx) / SQ_PX);
        const vy = Math.floor((wy - orig.wy) / SQ_PX);
        const { x, y } = visualToLogicalSquare(vx, vy, flipped);
        return { board, x, y };
      }
    }
    return null;
  }

  setCameraImmediate(x, y, z = this.app.zoom) {
    this.app.camX = this.app.targetCamX = x;
    this.app.camY = this.app.targetCamY = y;
    this.app.zoom = this.app.targetZoom = z;
  }

  focusCameraOnPresent(immediate = false, adjustZoom = false) {
    if (!this.app.mv) return;
    const present = this.app.mv.getPresentInfo();
    const playableAtPresent = this.app.mv
      .getPlayableBoards(this.app.mv.activePlayer)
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
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;

    for (const b of this.app.mv.boards.values()) {
      const { wx, wy } = boardOriginWorld(b.l, b.col);
      minX = Math.min(minX, wx - 90);
      maxX = Math.max(maxX, wx + BOARD_PX + 55);
      minY = Math.min(minY, wy - 55);
      maxY = Math.max(maxY, wy + BOARD_PX + 55);
    }

    const rect = this.canvas.parentElement.getBoundingClientRect();
    const spanW = Math.max(260, maxX - minX);
    const spanH = Math.max(260, maxY - minY);
    const tz = Math.max(0.32, Math.min(1.45, Math.min(rect.width / spanW, rect.height / spanH) * 0.88));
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

  drawPixelArrow(x1, y1, x2, y2, color, width = 3, dashed = false, curved = true) {
    const ctx = this.ctx;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = width;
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

  startLoop() {
    requestAnimationFrame(this._boundRender);
  }

  render(timestamp) {
    const ctx = this.ctx;
    const app = this.app;
    const rect = this.canvas.parentElement.getBoundingClientRect();
    const W = rect.width;
    const H = rect.height;

    if (!app.isDragging) {
      app.camX += (app.targetCamX - app.camX) * 0.22;
      app.camY += (app.targetCamY - app.camY) * 0.22;
      app.zoom += (app.targetZoom - app.zoom) * 0.22;
    }

    ctx.fillStyle = '#060812';
    ctx.fillRect(0, 0, W, H);

    if (!app.mv) {
      requestAnimationFrame(this._boundRender);
      return;
    }

    const pulse = 0.5 + 0.5 * Math.sin(timestamp * 0.0055);
    const flipped = this.isBoardFlipped();

    ctx.save();
    ctx.translate(W / 2, H / 2);
    ctx.scale(app.zoom, app.zoom);
    ctx.translate(-app.camX, -app.camY);
    ctx.imageSmoothingEnabled = false;

    // 1. 8-Bit Starfield
    for (const st of app.stars) {
      ctx.fillStyle = st.color;
      ctx.fillRect(st.x, st.y, st.size, st.size);
    }

    // 2. Timeline Horizontal Tracks & Left Badges (+L above L0, -L below L0)
    const sortedL = Array.from(app.mv.timelines.keys()).sort((a, b) => b - a);
    for (const l of sortedL) {
      const chain = app.mv.timelines.get(l);
      if (!chain || chain.length === 0) continue;
      const firstB = chain[0];
      const lastB = chain[chain.length - 1];
      const isActive = app.mv.isTimelineActive(l);
      const startPos = boardOriginWorld(l, firstB.col);
      const endPos = boardOriginWorld(l, lastB.col);
      const rowCenterY = -l * ROW_STRIDE;

      ctx.fillStyle = isActive ? 'rgba(30, 41, 78, 0.36)' : 'rgba(15, 23, 42, 0.20)';
      ctx.fillRect(startPos.wx - 24, startPos.wy - 14, endPos.wx - startPos.wx + BOARD_PX + 48, BOARD_PX + 28);

      ctx.strokeStyle = isActive ? '#334168' : '#1e293b';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(startPos.wx, rowCenterY);
      ctx.lineTo(endPos.wx + BOARD_PX, rowCenterY);
      ctx.stroke();

      // Timeline Badge
      ctx.fillStyle = isActive ? '#172554' : '#1e293b';
      ctx.strokeStyle = l > 0 ? '#facc15' : l < 0 ? '#22d3ee' : '#60a5fa';
      if (!isActive) ctx.strokeStyle = '#475569';
      ctx.lineWidth = 2.5;
      ctx.fillRect(startPos.wx - 84, rowCenterY - 22, 70, 44);
      ctx.strokeRect(startPos.wx - 84, rowCenterY - 22, 70, 44);

      ctx.fillStyle = isActive ? '#f8fafc' : '#94a3b8';
      ctx.font = 'bold 11px "Press Start 2P", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(formatTimeline(l), startPos.wx - 49, rowCenterY - 2);

      ctx.font = '13px "VT323", monospace';
      ctx.fillStyle = isActive ? '#4ade80' : '#f59e0b';
      ctx.fillText(isActive ? 'ACTIVE' : 'OPTIONAL', startPos.wx - 49, rowCenterY + 14);
    }

    // 3. "THE PRESENT" Vertical Beam
    const present = app.mv.getPresentInfo();
    const maxL = Math.max(...sortedL, 0);
    const minL = Math.min(...sortedL, 0);
    const presentX = present.col * COL_STRIDE - 12;
    const beamTop = -maxL * ROW_STRIDE - BOARD_PX / 2 - 58;
    const beamHeight = (maxL - minL) * ROW_STRIDE + BOARD_PX + 104;
    const readyToCommit = this.canSubmitCurrentTurn();

    ctx.fillStyle = readyToCommit
      ? 'rgba(74, 222, 128, 0.11)'
      : present.color === 'w'
        ? 'rgba(250, 204, 21, 0.09)'
        : 'rgba(34, 211, 238, 0.09)';
    ctx.fillRect(presentX, beamTop, BOARD_PX + 24, beamHeight);

    ctx.strokeStyle = readyToCommit ? '#4ade80' : present.color === 'w' ? '#facc15' : '#22d3ee';
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 6]);
    ctx.strokeRect(presentX, beamTop, BOARD_PX + 24, beamHeight);
    ctx.setLineDash([]);

    ctx.fillStyle = readyToCommit ? '#064e3b' : '#172554';
    ctx.strokeStyle = readyToCommit ? '#4ade80' : present.color === 'w' ? '#facc15' : '#22d3ee';
    ctx.lineWidth = 2;
    ctx.fillRect(presentX + 12, beamTop - 26, BOARD_PX, 22);
    ctx.strokeRect(presentX + 12, beamTop - 26, BOARD_PX, 22);
    ctx.fillStyle = readyToCommit ? '#86efac' : '#f8fafc';
    ctx.font = '9px "Press Start 2P", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`PRESENT T${present.t}-${present.color.toUpperCase()}`, presentX + 12 + BOARD_PX / 2, beamTop - 11);

    // 4. Timeline Branching Pipes
    for (const link of app.mv.branchLinks) {
      const pBoard = app.mv.boards.get(link.parentKey);
      const cBoard = app.mv.boards.get(link.childKey);
      if (!pBoard || !cBoard) continue;
      const pOrig = boardOriginWorld(pBoard.l, pBoard.col);
      const cOrig = boardOriginWorld(cBoard.l, cBoard.col);
      const startX = pOrig.wx + BOARD_PX / 2;
      const startY = link.childL > link.parentL ? pOrig.wy : pOrig.wy + BOARD_PX;
      const endX = cOrig.wx;
      const endY = cOrig.wy + BOARD_PX / 2;

      ctx.strokeStyle = link.createdBy === 'w' ? '#facc15' : '#e879f9';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.lineTo(startX, endY);
      ctx.lineTo(endX, endY);
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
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

    // 5. Render All 8x8 Chessboards
    const humanActive = this.isHumanTurn();
    for (const board of app.mv.boards.values()) {
      const { wx, wy } = boardOriginWorld(board.l, board.col);
      const isActiveL = app.mv.isTimelineActive(board.l);
      const isCurrentActorPlayable = board.isPlayable && board.color === app.mv.activePlayer && !app.gameOver;
      const boardMoves = destByBoard.get(board.key) || [];

      ctx.fillStyle = 'rgba(0, 0, 0, 0.58)';
      ctx.fillRect(wx - 4, wy - 4, BOARD_PX + 12, BOARD_PX + 12);

      let borderColor = '#334155';
      let borderWidth = 3;
      if (board.isPlayable) {
        if (board.color === 'w') {
          borderColor = isCurrentActorPlayable ? '#fde047' : '#94a3b8';
        } else {
          borderColor = isCurrentActorPlayable ? '#22d3ee' : '#6b21a8';
        }
        borderWidth = isCurrentActorPlayable ? 5 : 3;
      }
      if (boardMoves.length > 0 && (!app.selected || app.selected.key !== board.key)) {
        const hasBranch = boardMoves.some((m) => m.isBranch);
        borderColor = hasBranch ? '#e879f9' : '#22d3ee';
        borderWidth = 5;
      }

      ctx.fillStyle = '#0b1120';
      ctx.fillRect(wx - 5, wy - 5, BOARD_PX + 10, BOARD_PX + 10);
      ctx.strokeStyle = borderColor;
      ctx.lineWidth = borderWidth;
      if (board.isPlayable && !isActiveL) ctx.setLineDash([6, 4]);
      ctx.strokeRect(wx - 4, wy - 4, BOARD_PX + 8, BOARD_PX + 8);
      ctx.setLineDash([]);

      // Board Top Header
      ctx.font = '13px "VT323", monospace';
      ctx.textAlign = 'left';
      ctx.fillStyle = board.isPlayable ? (board.color === 'w' ? '#fde047' : '#67e8f9') : '#64748b';
      const stateTag = board.isPlayable ? (isCurrentActorPlayable && humanActive ? '★ PLAY' : 'WAIT') : 'HISTORY';
      ctx.fillText(`T${board.t}-${board.color.toUpperCase()} [${stateTag}]`, wx, wy - 9);

      // Warp Portal / Parallel Beacon Badge on distant target boards
      if (boardMoves.length > 0 && (!app.selected || app.selected.key !== board.key)) {
        const hasBranch = boardMoves.some((m) => m.isBranch);
        ctx.fillStyle = hasBranch ? '#701a75' : '#083344';
        ctx.strokeStyle = hasBranch ? '#f0abfc' : '#67e8f9';
        ctx.lineWidth = 1.5;
        ctx.fillRect(wx + BOARD_PX - 70, wy - 21, 70, 15);
        ctx.strokeRect(wx + BOARD_PX - 70, wy - 21, 70, 15);
        ctx.fillStyle = '#ffffff';
        ctx.font = '11px "VT323", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(hasBranch ? `WARP (${boardMoves.length})` : `JUMP (${boardMoves.length})`, wx + BOARD_PX - 35, wy - 10);
      }

      const lightSq = board.isPlayable ? '#94a3b8' : '#516076';
      const darkSq = board.isPlayable ? '#3b4963' : '#263246';

      for (let y = 0; y < 8; y++) {
        for (let x = 0; x < 8; x++) {
          const { vx, vy } = logicalToVisualSquare(x, y, flipped);
          const sx = wx + vx * SQ_PX;
          const sy = wy + vy * SQ_PX;
          ctx.fillStyle = (x + y) % 2 === 0 ? lightSq : darkSq;
          ctx.fillRect(sx, sy, SQ_PX, SQ_PX);

          if (app.selected && app.selected.key === board.key && app.selected.x === x && app.selected.y === y) {
            ctx.fillStyle = 'rgba(250, 204, 21, 0.70)';
            ctx.fillRect(sx, sy, SQ_PX, SQ_PX);
          }

          const piece = board.grid[y][x];
          if (piece) {
            const sp = SPRITE_CACHE[piece.color + piece.type];
            if (sp) {
              ctx.fillStyle = 'rgba(2, 6, 23, 0.45)';
              ctx.fillRect(sx + 3, sy + 16, SQ_PX - 6, 2);
              ctx.drawImage(sp, sx + 2, sy + 2, SQ_PX - 4, SQ_PX - 4);
            }
          }
        }
      }

      // Color-Coded Legal Move Highlights
      for (const m of boardMoves) {
        const { vx, vy } = logicalToVisualSquare(m.to.x, m.to.y, flipped);
        const sx = wx + vx * SQ_PX;
        const sy = wy + vy * SQ_PX;
        const highlightColor = m.isSpatial ? '#4ade80' : m.isBranch ? '#e879f9' : '#22d3ee';

        if (m.captured) {
          ctx.fillStyle = m.isSpatial
            ? 'rgba(74, 222, 128, 0.30)'
            : m.isBranch
              ? 'rgba(232, 121, 249, 0.38)'
              : 'rgba(34, 211, 238, 0.35)';
          ctx.fillRect(sx, sy, SQ_PX, SQ_PX);
          ctx.strokeStyle = highlightColor;
          ctx.lineWidth = 2.5;
          ctx.strokeRect(sx + 1.5, sy + 1.5, SQ_PX - 3, SQ_PX - 3);
        } else if (m.isBranch) {
          const pad = 4.5 - pulse * 1.2;
          ctx.strokeStyle = '#f0abfc';
          ctx.lineWidth = 2;
          ctx.strokeRect(sx + pad, sy + pad, SQ_PX - pad * 2, SQ_PX - pad * 2);
          ctx.fillStyle = '#e879f9';
          ctx.fillRect(sx + 8, sy + 8, 4, 4);
        } else {
          const pip = 6 + pulse * 1.4;
          ctx.fillStyle = highlightColor;
          ctx.fillRect(sx + (SQ_PX - pip) / 2, sy + (SQ_PX - pip) / 2, pip, pip);
          ctx.strokeStyle = '#020617';
          ctx.lineWidth = 1;
          ctx.strokeRect(sx + (SQ_PX - pip) / 2, sy + (SQ_PX - pip) / 2, pip, pip);
        }
      }

      // File & Rank Labels
      if (app.zoom >= 0.82) {
        ctx.font = '9px "VT323", monospace';
        ctx.fillStyle = '#090d16';
        ctx.textAlign = 'left';
        for (let vy = 0; vy < 8; vy++) {
          const ly = flipped ? 7 - vy : vy;
          ctx.fillText(String(8 - ly), wx + 1, wy + vy * SQ_PX + 7);
        }
        ctx.textAlign = 'right';
        for (let vx = 0; vx < 8; vx++) {
          const lx = flipped ? 7 - vx : vx;
          ctx.fillText('abcdefgh'[lx], wx + (vx + 1) * SQ_PX - 1, wy + BOARD_PX - 1);
        }
      }
    }

    // 6. Staged & Committed Move Arrows
    if (app.showArrows) {
      for (const arr of app.mv.moveArrows) {
        const fb = app.mv.boards.get(arr.fromKey);
        const tb = app.mv.boards.get(arr.toKey);
        if (!fb || !tb) continue;
        const p1 = squareCenterWorld(fb, arr.fromX, arr.fromY, flipped);
        const p2 = squareCenterWorld(tb, arr.toX, arr.toY, flipped);
        const col =
          arr.kind === 'branch'
            ? arr.staged
              ? '#f0abfc'
              : 'rgba(232, 121, 249, 0.55)'
            : arr.kind === 'parallel'
              ? arr.staged
                ? '#67e8f9'
                : 'rgba(34, 211, 238, 0.55)'
              : arr.staged
                ? '#4ade80'
                : 'rgba(74, 222, 128, 0.36)';
        if (arr.kind !== 'spatial' || arr.staged) {
          this.drawPixelArrow(p1.cx, p1.cy, p2.cx, p2.cy, col, arr.staged ? 3.2 : 2.2, false, arr.kind !== 'spatial');
        }
      }
    }

    // 7. Live Hovered 4D Move Preview Bezier Arrow
    if (app.hoveredMove && !app.hoveredMove.isSpatial) {
      const fb = app.mv.boards.get(app.hoveredMove.from.key);
      const tb = app.mv.boards.get(app.hoveredMove.to.key);
      if (fb && tb) {
        const p1 = squareCenterWorld(fb, app.hoveredMove.from.x, app.hoveredMove.from.y, flipped);
        const p2 = squareCenterWorld(tb, app.hoveredMove.to.x, app.hoveredMove.to.y, flipped);
        this.drawPixelArrow(
          p1.cx,
          p1.cy,
          p2.cx,
          p2.cy,
          app.hoveredMove.isBranch ? '#f0abfc' : '#67e8f9',
          3.6,
          true,
          true
        );
      }
    }

    // 8. Pulsing Crimson 8-Bit Check & Past-King Threat Lasers
    const activeThreats = app.postViolations.length > 0 ? app.postViolations : app.currentThreats;
    for (const th of activeThreats) {
      const fb = app.mv.boards.get(th.fromKey);
      const tb = app.mv.boards.get(th.toKey);
      if (!fb || !tb) continue;
      const p1 = squareCenterWorld(fb, th.fromX, th.fromY, flipped);
      const p2 = squareCenterWorld(tb, th.toX, th.toY, flipped);

      const { wx, wy } = boardOriginWorld(tb.l, tb.col);
      const { vx, vy } = logicalToVisualSquare(th.toX, th.toY, flipped);
      ctx.strokeStyle = '#ff1e56';
      ctx.lineWidth = 3 + pulse * 2;
      ctx.strokeRect(wx + vx * SQ_PX, wy + vy * SQ_PX, SQ_PX, SQ_PX);

      this.drawPixelArrow(p1.cx, p1.cy, p2.cx, p2.cy, '#fb7185', 3.5 + pulse, true, true);
    }

    ctx.restore();
    requestAnimationFrame(this._boundRender);
  }
}
