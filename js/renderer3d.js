/* ============================================================================
 * 5D Chess — Interactive 3D Timeline Stack Renderer
 * Perspective 3D stack of all boards in a timeline (or all timelines side-by-side)
 * with extruded 3D slabs, volumetric lighting, vertical time corridors,
 * smooth orbit/pan/zoom, and exact ray-plane click/hover square picking.
 * ============================================================================ */

import { getMoveAxisStyle } from './constants.js';
import { boardHasKing, formatTimeline } from './engine.js';
import { getSprite } from './sprites.js';
import { getTheme } from './themes.js';

export const STACK_TILE = 34;
export const STACK_BOARD_SIZE = STACK_TILE * 8; // 272 world units
export const STACK_HALF = STACK_BOARD_SIZE / 2; // 136 world units
export const STACK_SLAB_DEPTH = 11;             // Extruded 3D slab thickness
export const STACK_TIMELINE_STRIDE = 370;       // Horizontal separation between 3D columns

// Right-handed 3D camera basis:
// +X = files a->h, +Y = ranks 1->8 (away from White), +Z = vertical stack height UP
export function computeCameraBasis(cam) {
  const yaw = cam.yaw;
  const pitch = Math.max(0.18, Math.min(1.42, cam.pitch));
  const dist = Math.max(220, Math.min(2800, cam.distance));
  const cosP = Math.cos(pitch);
  const sinP = Math.sin(pitch);
  const cosY = Math.cos(yaw);
  const sinY = Math.sin(yaw);

  const pos = {
    x: cam.targetX + dist * cosP * sinY,
    y: cam.targetY - dist * cosP * cosY,
    z: cam.targetZ + dist * sinP
  };
  const forward = {
    x: -cosP * sinY,
    y: cosP * cosY,
    z: -sinP
  };
  const right = {
    x: cosY,
    y: sinY,
    z: 0
  };
  const up = {
    x: -sinP * sinY,
    y: sinP * cosY,
    z: cosP
  };

  return { pos, forward, right, up, yaw, pitch, dist };
}

export function projectPoint3D(pt, basis, width, height, focal) {
  const dx = pt.x - basis.pos.x;
  const dy = pt.y - basis.pos.y;
  const dz = pt.z - basis.pos.z;

  const vx = dx * basis.right.x + dy * basis.right.y + dz * basis.right.z;
  const vy = dx * basis.up.x + dy * basis.up.y + dz * basis.up.z;
  const vz = dx * basis.forward.x + dy * basis.forward.y + dz * basis.forward.z;

  if (vz <= 12) return null;
  const scale = focal / vz;
  return {
    sx: width / 2 + vx * scale,
    sy: height / 2 - vy * scale,
    depth: vz,
    scale
  };
}

// Compute exact world-space 3D center of each visible board in Stack View
export function computeStackLayout(mv, focusedTimeline = 0, showAllTimelines = false, layerSpacing = 76) {
  if (!mv) return [];
  const entries = [];
  const timelineKeys = showAllTimelines
    ? Array.from(mv.timelines.keys()).sort((a, b) => a - b)
    : mv.timelines.has(focusedTimeline)
      ? [focusedTimeline]
      : Array.from(mv.timelines.keys()).slice(0, 1);

  const originL = timelineKeys.includes(focusedTimeline) ? focusedTimeline : (timelineKeys[0] ?? 0);

  for (const l of timelineKeys) {
    const chain = mv.timelines.get(l) || [];
    const baseCol = chain.length > 0 ? chain[0].col : 0;
    const centerX = (l - originL) * STACK_TIMELINE_STRIDE;

    chain.forEach((board, idx) => {
      // In single-timeline view stack cleanly by index; in multi-timeline align vertically by chronological half-turn
      const z = showAllTimelines ? board.col * layerSpacing : idx * layerSpacing;
      entries.push({
        board,
        l,
        indexInChain: idx,
        baseCol,
        centerX,
        centerY: 0,
        z
      });
    });
  }

  return entries;
}

// 3D History View: ALL multiverses & timelines side-by-side along X, Time rising UP along Z!
export function computeHistoryLayout3D(mv, opts = {}) {
  if (!mv) return [];
  const layerSpacing = Number(opts.layerSpacing) || 86;
  const showOpp = Boolean(opts.showOpponentTurns);
  const sliceColor = opts.sliceColor || mv.activePlayer || 'w';
  const timelineKeys = Array.from(mv.timelines.keys()).sort((a, b) => a - b);
  if (timelineKeys.length === 0) return [];

  // Build unified chronological Z index across all timelines so equal turns sit at the exact same Z height
  const visibleBoardsByL = new Map();
  const colSet = new Set();

  for (const l of timelineKeys) {
    const chain = mv.timelines.get(l) || [];
    let filtered = showOpp ? [...chain] : chain.filter((b) => b.color === sliceColor);
    if (filtered.length === 0) filtered = [...chain];
    filtered.sort((a, b) => a.col - b.col);
    visibleBoardsByL.set(l, filtered);
    for (const b of filtered) colSet.add(b.col);
  }

  const sortedCols = Array.from(colSet).sort((a, b) => a - b);
  const zIndexByCol = new Map(sortedCols.map((c, idx) => [c, idx]));
  const midX = (timelineKeys.length - 1) / 2;

  const entries = [];
  timelineKeys.forEach((l, tIdx) => {
    const list = visibleBoardsByL.get(l) || [];
    const centerX = (tIdx - midX) * STACK_TIMELINE_STRIDE;
    list.forEach((board, idx) => {
      const zIdx = zIndexByCol.get(board.col) ?? idx;
      entries.push({
        board,
        l,
        indexInChain: idx,
        columnKey: `L${l}`,
        centerX,
        centerY: 0,
        z: zIdx * layerSpacing,
        viewKind: 'history'
      });
    });
  });

  return entries;
}

// 3D Parallel View: ALL parallel multiverses & timelines stacked vertically along Z, ALL turns along X!
export function computeParallelLayout3D(mv, opts = {}) {
  if (!mv) return [];
  const layerSpacing = Number(opts.layerSpacing) || 88;
  const showOpp = Boolean(opts.showOpponentTurns);
  const sliceColor = opts.sliceColor || mv.activePlayer || 'w';
  const timelineKeys = Array.from(mv.timelines.keys()).sort((a, b) => a - b);
  if (timelineKeys.length === 0) return [];

  let matching = [];
  for (const l of timelineKeys) {
    const chain = mv.timelines.get(l) || [];
    let filtered = showOpp ? [...chain] : chain.filter((b) => b.color === sliceColor);
    // Guarantee every multiverse/timeline remains visible even if it currently only has opponent boards
    if (filtered.length === 0 && chain.length > 0) {
      filtered = [chain[chain.length - 1]];
    }
    matching.push(...filtered);
  }

  const sortedCols = Array.from(new Set(matching.map((b) => b.col))).sort((a, b) => a - b);
  const colIndexByCol = new Map(sortedCols.map((c, idx) => [c, idx]));
  const minL = Math.min(...timelineKeys);
  const midCol = (sortedCols.length - 1) / 2;

  const entries = [];
  for (const board of matching) {
    const ci = colIndexByCol.get(board.col) ?? 0;
    const zIdx = board.l - minL;
    entries.push({
      board,
      l: board.l,
      indexInChain: zIdx,
      columnKey: `T${board.t}-${board.color}`,
      centerX: (ci - midCol) * STACK_TIMELINE_STRIDE,
      centerY: 0,
      z: zIdx * layerSpacing,
      viewKind: 'parallel'
    });
  }

  return entries;
}

export function squareCenter3D(entry, x, y, flipped) {
  const vx = flipped ? 7 - x : x;
  const vy = flipped ? 7 - y : y;
  return {
    x: entry.centerX - STACK_HALF + (vx + 0.5) * STACK_TILE,
    y: (entry.centerY || 0) - STACK_HALF + (7 - vy + 0.5) * STACK_TILE,
    z: entry.z
  };
}

// Exact perspective ray-plane intersection against all stacked boards (nearest hit wins)
export function pickSquareInStack3D(sx, sy, width, height, cam, entries, flipped) {
  const focal = Math.min(width, height) * 1.05;
  const basis = computeCameraBasis(cam);
  const rx = (sx - width / 2) / focal;
  const ry = (height / 2 - sy) / focal;

  const ray = {
    x: basis.forward.x + rx * basis.right.x + ry * basis.up.x,
    y: basis.forward.y + rx * basis.right.y + ry * basis.up.y,
    z: basis.forward.z + rx * basis.right.z + ry * basis.up.z
  };

  if (Math.abs(ray.z) < 1e-6) return null;

  let bestHit = null;
  let bestT = Infinity;

  for (const entry of entries) {
    const t = (entry.z - basis.pos.z) / ray.z;
    if (t <= 15 || t >= bestT) continue;

    const hx = basis.pos.x + t * ray.x;
    const hy = basis.pos.y + t * ray.y;
    const localX = hx - (entry.centerX - STACK_HALF);
    const localY = hy - ((entry.centerY || 0) - STACK_HALF);

    if (localX >= 0 && localX < STACK_BOARD_SIZE && localY >= 0 && localY < STACK_BOARD_SIZE) {
      const vx = Math.floor(localX / STACK_TILE);
      const vy = 7 - Math.floor(localY / STACK_TILE);
      if (vx >= 0 && vx < 8 && vy >= 0 && vy < 8) {
        const x = flipped ? 7 - vx : vx;
        const y = flipped ? 7 - vy : vy;
        bestT = t;
        bestHit = { board: entry.board, x, y, entry, t };
      }
    }
  }

  return bestHit;
}

function getStackPalette(themeId) {
  if (themeId === 'sketch') {
    return {
      bgTop: '#f6efde',
      bgBottom: '#dfd2b5',
      gridStroke: 'rgba(71, 101, 140, 0.14)',
      slabSideA: '#b8a88a',
      slabSideB: '#958468',
      slabRim: '#292524',
      railColor: 'rgba(68, 64, 60, 0.34)',
      lightPlayable: '#fcf9f0',
      darkPlayable: '#d8ccb0',
      lightHistory: 'rgba(247, 241, 224, 0.86)',
      darkHistory: 'rgba(205, 192, 162, 0.86)',
      glassHistoryTint: 'rgba(120, 113, 108, 0.08)',
      plaqueBg: '#fbf7eb',
      plaqueText: '#1c1917',
      pieceTheme: 'sketch'
    };
  }
  if (themeId === 'realistic') {
    return {
      bgTop: '#241b15',
      bgBottom: '#0c0908',
      gridStroke: 'rgba(226, 182, 89, 0.07)',
      slabSideA: '#4e321f',
      slabSideB: '#311e12',
      slabRim: '#d4a84f',
      railColor: 'rgba(226, 182, 89, 0.30)',
      lightPlayable: '#f0e1c8',
      darkPlayable: '#875736',
      lightHistory: 'rgba(218, 202, 176, 0.72)',
      darkHistory: 'rgba(116, 78, 52, 0.72)',
      glassHistoryTint: 'rgba(226, 182, 89, 0.06)',
      plaqueBg: 'rgba(26, 18, 13, 0.90)',
      plaqueText: '#f7efe3',
      pieceTheme: 'realistic'
    };
  }
  // Enhanced rich 3D holographic-arcade palette (not restricted to flat 8-bit)
  return {
    bgTop: '#121b38',
    bgBottom: '#050814',
    gridStroke: 'rgba(56, 189, 248, 0.10)',
    slabSideA: '#22335e',
    slabSideB: '#131d38',
    slabRim: '#38bdf8',
    railColor: 'rgba(56, 189, 248, 0.32)',
    lightPlayable: '#cbd5e1',
    darkPlayable: '#3f5072',
    lightHistory: 'rgba(148, 163, 184, 0.66)',
    darkHistory: 'rgba(46, 61, 92, 0.66)',
    glassHistoryTint: 'rgba(56, 189, 248, 0.08)',
    plaqueBg: 'rgba(12, 20, 42, 0.90)',
    plaqueText: '#f8fafc',
    pieceTheme: 'realistic' // Rich shaded 3D Staunton pieces in 3D Stack View by default!
  };
}

export class StackRenderer3D {
  constructor(canvas, appState, callbacks) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.app = appState;
    this.isHumanTurn = callbacks.isHumanTurn;
    this.canSubmitCurrentTurn = callbacks.canSubmitCurrentTurn;
    this.isBoardFlipped = callbacks.isBoardFlipped;
  }

  getLayout() {
    const stack = this.app.stack3d;
    const sv = this.app.sliceView || {};
    const sliceColor = this.app.selected ? this.app.selected.color : this.app.mv?.activePlayer || 'w';
    if (this.app.viewMode === 'history') {
      return computeHistoryLayout3D(this.app.mv, {
        sliceColor,
        showOpponentTurns: sv.historyShowOpponent,
        layerSpacing: stack.layerSpacing
      });
    }
    if (this.app.viewMode === 'parallel') {
      return computeParallelLayout3D(this.app.mv, {
        sliceColor,
        showOpponentTurns: sv.parallelShowOpponent,
        layerSpacing: stack.layerSpacing
      });
    }
    return computeStackLayout(
      this.app.mv,
      stack.focusedTimeline,
      stack.showAllTimelines,
      stack.layerSpacing
    );
  }

  resetCamera(focusTop = true, immediate = false) {
    const entries = this.getLayout();
    const maxZ = entries.length > 0 ? Math.max(...entries.map((e) => e.z)) : 0;
    const minZ = entries.length > 0 ? Math.min(...entries.map((e) => e.z)) : 0;
    const minX = entries.length > 0 ? Math.min(...entries.map((e) => e.centerX)) : 0;
    const maxX = entries.length > 0 ? Math.max(...entries.map((e) => e.centerX)) : 0;
    const midZ = focusTop && this.app.viewMode !== 'parallel' ? maxZ * 0.58 + minZ * 0.42 : (maxZ + minZ) / 2;
    const midX = (minX + maxX) / 2;
    const spanX = maxX - minX + STACK_BOARD_SIZE;
    const spanZ = maxZ - minZ + STACK_BOARD_SIZE;

    const s = this.app.stack3d;
    if (this.app.viewMode === 'parallel') {
      s.targetYaw = -0.34;
      s.targetPitch = 0.44;
    } else if (this.app.viewMode === 'history') {
      s.targetYaw = -0.46;
      s.targetPitch = 0.48;
    } else {
      s.targetYaw = -0.58;
      s.targetPitch = 0.54;
    }
    s.targetDistance = Math.max(540, Math.min(2350, 420 + Math.max(spanX * 0.85, spanZ * 1.15)));
    s.targetX = midX;
    s.targetY = 0;
    s.targetZ = midZ;

    if (immediate) {
      s.yaw = s.targetYaw;
      s.pitch = s.targetPitch;
      s.distance = s.targetDistance;
      s.camTargetX = s.targetX;
      s.camTargetY = s.targetY;
      s.camTargetZ = s.targetZ;
    }
  }

  focusTimeline3D(l) {
    const entries = this.getLayout().filter((e) => e.l === l);
    if (entries.length === 0) return;
    const avgX = entries.reduce((sum, e) => sum + e.centerX, 0) / entries.length;
    const avgZ = entries.reduce((sum, e) => sum + e.z, 0) / entries.length;
    this.app.stack3d.targetX = avgX;
    this.app.stack3d.targetY = 0;
    this.app.stack3d.targetZ = avgZ;
  }

  focusTurn3D(t) {
    const entries = this.getLayout().filter((e) => e.board.t === t);
    if (entries.length === 0) return;
    const avgX = entries.reduce((sum, e) => sum + e.centerX, 0) / entries.length;
    const avgZ = entries.reduce((sum, e) => sum + e.z, 0) / entries.length;
    this.app.stack3d.targetX = avgX;
    this.app.stack3d.targetY = 0;
    this.app.stack3d.targetZ = avgZ;
  }

  focusBoard(boardKey) {
    if (!this.app.mv) return;
    const board = this.app.mv.boards.get(boardKey);
    if (!board) return;
    if (this.app.viewMode === 'stack3d') {
      this.app.stack3d.focusedTimeline = board.l;
    }
    const entries = this.getLayout();
    const match = entries.find((e) => e.board.key === boardKey);
    if (match) {
      this.app.stack3d.targetX = match.centerX;
      this.app.stack3d.targetY = match.centerY || 0;
      this.app.stack3d.targetZ = match.z;
    }
  }

  findSquareAtScreenPos(clientX, clientY) {
    if (!this.app.mv) return null;
    const rect = this.canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    const entries = this.getLayout();
    const s = this.app.stack3d;
    const liveCam = {
      yaw: s.yaw,
      pitch: s.pitch,
      distance: s.distance,
      targetX: s.camTargetX,
      targetY: s.camTargetY,
      targetZ: s.camTargetZ
    };
    const hit = pickSquareInStack3D(
      sx,
      sy,
      rect.width,
      rect.height,
      liveCam,
      entries,
      this.isBoardFlipped()
    );
    return hit ? { board: hit.board, x: hit.x, y: hit.y } : null;
  }

  _drawQuad(ctx, pts, fill, stroke = null, lineWidth = 1) {
    if (pts.some((p) => !p)) return;
    ctx.beginPath();
    ctx.moveTo(pts[0].sx, pts[0].sy);
    ctx.lineTo(pts[1].sx, pts[1].sy);
    ctx.lineTo(pts[2].sx, pts[2].sy);
    ctx.lineTo(pts[3].sx, pts[3].sy);
    ctx.closePath();
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lineWidth;
      ctx.stroke();
    }
  }

  _drawArrow3D(ctx, p1, p2, basis, W, H, focal, color, width = 3, dashed = false, arcLift = 28) {
    const mid = {
      x: (p1.x + p2.x) / 2,
      y: (p1.y + p2.y) / 2,
      z: Math.max(p1.z, p2.z) + arcLift
    };
    const steps = 16;
    const screenPts = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const omt = 1 - t;
      const pt = {
        x: omt * omt * p1.x + 2 * omt * t * mid.x + t * t * p2.x,
        y: omt * omt * p1.y + 2 * omt * t * mid.y + t * t * p2.y,
        z: omt * omt * p1.z + 2 * omt * t * mid.z + t * t * p2.z
      };
      const proj = projectPoint3D(pt, basis, W, H, focal);
      if (proj) screenPts.push(proj);
    }
    if (screenPts.length < 2) return;

    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    if (dashed) ctx.setLineDash([7, 5]);

    ctx.beginPath();
    ctx.moveTo(screenPts[0].sx, screenPts[0].sy);
    for (let i = 1; i < screenPts.length; i++) {
      ctx.lineTo(screenPts[i].sx, screenPts[i].sy);
    }
    ctx.stroke();
    ctx.setLineDash([]);

    const last = screenPts[screenPts.length - 1];
    const prev = screenPts[screenPts.length - 2];
    const ang = Math.atan2(last.sy - prev.sy, last.sx - prev.sx);
    const head = Math.max(8, width * 3.1);
    ctx.beginPath();
    ctx.moveTo(last.sx, last.sy);
    ctx.lineTo(last.sx - head * Math.cos(ang - 0.45), last.sy - head * Math.sin(ang - 0.45));
    ctx.lineTo(last.sx - head * Math.cos(ang + 0.45), last.sy - head * Math.sin(ang + 0.45));
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  render(timestamp) {
    const ctx = this.ctx;
    const app = this.app;
    const s = app.stack3d;
    const rect = this.canvas.parentElement.getBoundingClientRect();
    const W = rect.width;
    const H = rect.height;
    const focal = Math.min(W, H) * 1.05;

    // Smooth camera interpolation
    if (!app.isDragging) {
      s.yaw += (s.targetYaw - s.yaw) * 0.18;
      s.pitch += (s.targetPitch - s.pitch) * 0.18;
      s.distance += (s.targetDistance - s.distance) * 0.18;
      s.camTargetX += (s.targetX - s.camTargetX) * 0.18;
      s.camTargetY += (s.targetY - s.camTargetY) * 0.18;
      s.camTargetZ += (s.targetZ - s.camTargetZ) * 0.18;
    }

    const themeId = app.theme || '8bit';
    const theme = getTheme(themeId);
    const pal = getStackPalette(themeId);
    const pulse = 0.5 + 0.5 * Math.sin(timestamp * 0.0055);

    // 1. Studio / Atmospheric 3D Gradient Backdrop
    const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
    bgGrad.addColorStop(0, pal.bgTop);
    bgGrad.addColorStop(1, pal.bgBottom);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    if (!app.mv) return;

    const basis = computeCameraBasis({
      yaw: s.yaw,
      pitch: s.pitch,
      distance: s.distance,
      targetX: s.camTargetX,
      targetY: s.camTargetY,
      targetZ: s.camTargetZ
    });

    const entries = this.getLayout();
    const entryByKey = new Map(entries.map((e) => [e.board.key, e]));
    const flipped = this.isBoardFlipped();
    const present = app.mv.getPresentInfo();
    const readyToCommit = this.canSubmitCurrentTurn();
    const humanActive = this.isHumanTurn();

    ctx.save();
    ctx.imageSmoothingEnabled = true;

    // 2. Subtle 3D Floor Reference Grid spanning all visible columns beneath Z = -28
    const floorZ = -28;
    const minEntryX = entries.length > 0 ? Math.min(...entries.map((e) => e.centerX)) : 0;
    const maxEntryX = entries.length > 0 ? Math.max(...entries.map((e) => e.centerX)) : 0;
    const gridMinX = Math.floor((minEntryX - 280) / 64) * 64;
    const gridMaxX = Math.ceil((maxEntryX + 280) / 64) * 64;
    ctx.strokeStyle = pal.gridStroke;
    ctx.lineWidth = 1;
    for (let g = gridMinX; g <= gridMaxX; g += 64) {
      const a = projectPoint3D({ x: g, y: -320, z: floorZ }, basis, W, H, focal);
      const b = projectPoint3D({ x: g, y: 320, z: floorZ }, basis, W, H, focal);
      if (a && b) {
        ctx.beginPath();
        ctx.moveTo(a.sx, a.sy);
        ctx.lineTo(b.sx, b.sy);
        ctx.stroke();
      }
    }
    for (let g = -320; g <= 320; g += 64) {
      const a = projectPoint3D({ x: gridMinX, y: g, z: floorZ }, basis, W, H, focal);
      const b = projectPoint3D({ x: gridMaxX, y: g, z: floorZ }, basis, W, H, focal);
      if (a && b) {
        ctx.beginPath();
        ctx.moveTo(a.sx, a.sy);
        ctx.lineTo(b.sx, b.sy);
        ctx.stroke();
      }
    }

    // 3. Draw Vertical Corner Glass Pillars & Pedestal Plaques per 3D Column
    const isParallel3D = app.viewMode === 'parallel';
    const isHistory3D = app.viewMode === 'history';
    const byColumn = new Map();
    for (const e of entries) {
      const colId = isParallel3D ? (e.columnKey || `T${e.board.t}-${e.board.color}`) : `L${e.l}`;
      if (!byColumn.has(colId)) byColumn.set(colId, []);
      byColumn.get(colId).push(e);
    }

    const pillarStroke = isParallel3D
      ? (themeId === 'sketch' ? 'rgba(2, 132, 199, 0.42)' : 'rgba(0, 212, 255, 0.36)')
      : isHistory3D
        ? (themeId === 'sketch' ? 'rgba(162, 28, 175, 0.40)' : 'rgba(213, 0, 255, 0.34)')
        : pal.railColor;

    for (const [, list] of byColumn.entries()) {
      if (list.length === 0) continue;
      const minZ = Math.min(...list.map((e) => e.z)) - STACK_SLAB_DEPTH;
      const maxZ = Math.max(...list.map((e) => e.z)) + 16;
      const cx = list[0].centerX;
      const pad = STACK_HALF + 8;

      ctx.strokeStyle = pillarStroke;
      ctx.lineWidth = 1.8;
      for (const [ox, oy] of [[-pad, -pad], [pad, -pad], [pad, pad], [-pad, pad]]) {
        const bot = projectPoint3D({ x: cx + ox, y: oy, z: minZ }, basis, W, H, focal);
        const top = projectPoint3D({ x: cx + ox, y: oy, z: maxZ }, basis, W, H, focal);
        if (bot && top) {
          ctx.beginPath();
          ctx.moveTo(bot.sx, bot.sy);
          ctx.lineTo(top.sx, top.sy);
          ctx.stroke();
        }
      }

      // Floating Pedestal Plaque at base of each 3D column
      const labelPos = projectPoint3D({ x: cx, y: -STACK_HALF - 34, z: minZ - 4 }, basis, W, H, focal);
      if (labelPos) {
        if (isParallel3D) {
          const sample = list[0].board;
          ctx.fillStyle = pal.plaqueBg;
          ctx.strokeStyle = sample.col === present.col ? theme.presentReadyStroke : theme.parallelColor;
          ctx.lineWidth = 2;
          ctx.fillRect(labelPos.sx - 60, labelPos.sy - 14, 120, 26);
          ctx.strokeRect(labelPos.sx - 60, labelPos.sy - 14, 120, 26);
          ctx.fillStyle = pal.plaqueText;
          ctx.font = '700 11px "Inter", system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(
            `TURN ${sample.t} • ${sample.color === 'w' ? 'WHITE' : 'BLACK'}`,
            labelPos.sx,
            labelPos.sy + 3
          );
        } else {
          const l = list[0].l;
          const isActiveL = app.mv.isTimelineActive(l);
          ctx.fillStyle = pal.plaqueBg;
          ctx.strokeStyle = isActiveL
            ? (l > 0 ? theme.badgeWhiteBorder : l < 0 ? theme.badgeBlackBorder : theme.badgeOriginBorder)
            : theme.badgeInactiveBorder;
          ctx.lineWidth = 2;
          ctx.fillRect(labelPos.sx - 56, labelPos.sy - 14, 112, 26);
          ctx.strokeRect(labelPos.sx - 56, labelPos.sy - 14, 112, 26);
          ctx.fillStyle = pal.plaqueText;
          ctx.font = '700 11px "Inter", system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(
            `${formatTimeline(l)} • ${isActiveL ? 'ACTIVE' : 'OPTIONAL'}`,
            labelPos.sx,
            labelPos.sy + 3
          );
        }
      }
    }

    // Subtle 3D Multiverse Branch Bridges (Neon Blue) in History/Stack or Horizontal Time Rails (Neon Purple) in Parallel
    if (isParallel3D) {
      const byTimeline = new Map();
      for (const e of entries) {
        if (!byTimeline.has(e.l)) byTimeline.set(e.l, []);
        byTimeline.get(e.l).push(e);
      }
      ctx.save();
      ctx.strokeStyle = themeId === 'sketch' ? 'rgba(162, 28, 175, 0.35)' : 'rgba(213, 0, 255, 0.32)';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 5]);
      for (const list of byTimeline.values()) {
        list.sort((a, b) => a.centerX - b.centerX);
        for (let i = 0; i < list.length - 1; i++) {
          const pA = projectPoint3D({ x: list[i].centerX + STACK_HALF + 8, y: 0, z: list[i].z }, basis, W, H, focal);
          const pB = projectPoint3D({ x: list[i + 1].centerX - STACK_HALF - 8, y: 0, z: list[i + 1].z }, basis, W, H, focal);
          if (pA && pB) {
            ctx.beginPath();
            ctx.moveTo(pA.sx, pA.sy);
            ctx.lineTo(pB.sx, pB.sy);
            ctx.stroke();
          }
        }
      }
      ctx.restore();
    } else if (app.mv.branchLinks.length > 0) {
      ctx.save();
      ctx.strokeStyle = themeId === 'sketch' ? 'rgba(2, 132, 199, 0.42)' : 'rgba(0, 212, 255, 0.36)';
      ctx.lineWidth = 2.2;
      ctx.setLineDash([6, 5]);
      for (const link of app.mv.branchLinks) {
        const pe = entryByKey.get(link.parentKey);
        const ce = entryByKey.get(link.childKey);
        if (!pe || !ce) continue;
        const pA = projectPoint3D({ x: pe.centerX, y: 0, z: pe.z }, basis, W, H, focal);
        const pB = projectPoint3D({ x: ce.centerX, y: 0, z: ce.z }, basis, W, H, focal);
        if (pA && pB) {
          ctx.beginPath();
          ctx.moveTo(pA.sx, pA.sy);
          ctx.lineTo(pB.sx, pB.sy);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    // Group legal destination highlights by board key
    const destByBoard = new Map();
    if (app.selected) {
      for (const m of app.selected.moves) {
        if (!destByBoard.has(m.to.key)) destByBoard.set(m.to.key, []);
        destByBoard.get(m.to.key).push(m);
      }
    }

    // 4. Sort Boards Back-to-Front (furthest column from camera first, lower Z before higher Z in same column)
    const sortedEntries = [...entries].sort((a, b) => {
      const sameCol = Math.abs(a.centerX - b.centerX) < 1;
      if (sameCol) return a.z - b.z;
      const da =
        (a.centerX - basis.pos.x) * basis.forward.x +
        (a.centerY - basis.pos.y) * basis.forward.y +
        (a.z - basis.pos.z) * basis.forward.z;
      const db =
        (b.centerX - basis.pos.x) * basis.forward.x +
        (b.centerY - basis.pos.y) * basis.forward.y +
        (b.z - basis.pos.z) * basis.forward.z;
      return db - da;
    });

    // 5. Render Each Extruded 3D Board Layer + Pieces
    const pieceTheme = pal.pieceTheme;

    for (const entry of sortedEntries) {
      const board = entry.board;
      const cx = entry.centerX;
      const z = entry.z;
      const zBot = z - STACK_SLAB_DEPTH;
      const isFutureLocked = board.isPlayable && board.col > present.col;
      const isNoKingOpt = board.isPlayable && !boardHasKing(board, board.color);
      const isPlayableActor =
        board.isPlayable && !isFutureLocked && board.color === app.mv.activePlayer && !app.gameOver;
      const boardMoves = destByBoard.get(board.key) || [];
      const isPresentLayer = board.col === present.col && app.mv.isTimelineActive(board.l);

      const framePad = STACK_HALF + 7;
      const cornersTop = [
        projectPoint3D({ x: cx - framePad, y: -framePad, z }, basis, W, H, focal), // 0: SW
        projectPoint3D({ x: cx + framePad, y: -framePad, z }, basis, W, H, focal), // 1: SE
        projectPoint3D({ x: cx + framePad, y: framePad, z }, basis, W, H, focal),  // 2: NE
        projectPoint3D({ x: cx - framePad, y: framePad, z }, basis, W, H, focal)   // 3: NW
      ];
      const cornersBot = [
        projectPoint3D({ x: cx - framePad, y: -framePad, z: zBot }, basis, W, H, focal),
        projectPoint3D({ x: cx + framePad, y: -framePad, z: zBot }, basis, W, H, focal),
        projectPoint3D({ x: cx + framePad, y: framePad, z: zBot }, basis, W, H, focal),
        projectPoint3D({ x: cx - framePad, y: framePad, z: zBot }, basis, W, H, focal)
      ];

      // Ambient shadow cast only onto an actual board layer directly below in the same column
      const boardBelow = entries.find(
        (other) =>
          other !== entry &&
          Math.abs(other.centerX - cx) < 1 &&
          Math.abs(other.z - (z - s.layerSpacing)) < 1.5
      );
      if (boardBelow) {
        const shadowZ = boardBelow.z + 1;
        const sh = [
          projectPoint3D({ x: cx - STACK_HALF, y: -STACK_HALF, z: shadowZ }, basis, W, H, focal),
          projectPoint3D({ x: cx + STACK_HALF, y: -STACK_HALF, z: shadowZ }, basis, W, H, focal),
          projectPoint3D({ x: cx + STACK_HALF, y: STACK_HALF, z: shadowZ }, basis, W, H, focal),
          projectPoint3D({ x: cx - STACK_HALF, y: STACK_HALF, z: shadowZ }, basis, W, H, focal)
        ];
        this._drawQuad(ctx, sh, 'rgba(0, 0, 0, 0.16)');
      }

      // Draw camera-facing extruded 3D side faces (thickness)
      const sides = [
        { i0: 0, i1: 1, nx: 0, ny: -1, fill: pal.slabSideA }, // South
        { i0: 1, i1: 2, nx: 1, ny: 0, fill: pal.slabSideB },  // East
        { i0: 2, i1: 3, nx: 0, ny: 1, fill: pal.slabSideA },  // North
        { i0: 3, i1: 0, nx: -1, ny: 0, fill: pal.slabSideB }  // West
      ];
      for (const side of sides) {
        const toCamX = basis.pos.x - cx;
        const toCamY = basis.pos.y;
        if (side.nx * toCamX + side.ny * toCamY > -STACK_HALF) {
          this._drawQuad(
            ctx,
            [cornersTop[side.i0], cornersTop[side.i1], cornersBot[side.i1], cornersBot[side.i0]],
            side.fill,
            'rgba(0, 0, 0, 0.35)',
            1
          );
        }
      }

      // Determine glowing rim border color
      let rimColor = pal.slabRim;
      let rimWidth = 2;
      if (board.isPlayable) {
        rimColor = board.color === 'w'
          ? (isPlayableActor ? theme.boardWhitePlayableBorder : theme.boardWhiteWaitBorder)
          : (isPlayableActor ? theme.boardBlackPlayableBorder : theme.boardBlackWaitBorder);
        rimWidth = isPlayableActor ? 3.2 : 2;
      }
      if (boardMoves.length > 0 && (!app.selected || app.selected.key !== board.key)) {
        const hasMultiverse = boardMoves.some((m) => m.plane === 'parallel' || m.plane === 'multiverse');
        const repMove = hasMultiverse
          ? boardMoves.find((m) => m.plane === 'parallel' || m.plane === 'multiverse')
          : boardMoves[0];
        rimColor = getMoveAxisStyle(repMove, themeId).core;
        rimWidth = 3.8;
      }

      // Board top bezel
      ctx.save();
      if (isFutureLocked || isNoKingOpt) ctx.setLineDash([6, 4]);
      this._drawQuad(ctx, cornersTop, theme.boardFrameBg, rimColor, rimWidth);
      ctx.restore();

      // Present Halo ring around active Present layer
      if (isPresentLayer) {
        const haloPad = framePad + 6;
        const halo = [
          projectPoint3D({ x: cx - haloPad, y: -haloPad, z: z + 0.5 }, basis, W, H, focal),
          projectPoint3D({ x: cx + haloPad, y: -haloPad, z: z + 0.5 }, basis, W, H, focal),
          projectPoint3D({ x: cx + haloPad, y: haloPad, z: z + 0.5 }, basis, W, H, focal),
          projectPoint3D({ x: cx - haloPad, y: haloPad, z: z + 0.5 }, basis, W, H, focal)
        ];
        ctx.save();
        ctx.setLineDash([7, 5]);
        this._drawQuad(
          ctx,
          halo,
          null,
          readyToCommit ? theme.presentReadyStroke : present.color === 'w' ? theme.presentWhiteStroke : theme.presentBlackStroke,
          2.5 + pulse
        );
        ctx.restore();
      }

      // Draw all 64 tilted perspective squares
      const lightSq = board.isPlayable && !isFutureLocked ? pal.lightPlayable : pal.lightHistory;
      const darkSq = board.isPlayable && !isFutureLocked ? pal.darkPlayable : pal.darkHistory;

      for (let vy = 0; vy < 8; vy++) {
        for (let vx = 0; vx < 8; vx++) {
          const lx = flipped ? 7 - vx : vx;
          const ly = flipped ? 7 - vy : vy;
          const isDark = (lx + ly) % 2 === 1;
          const x0 = cx - STACK_HALF + vx * STACK_TILE;
          const x1 = x0 + STACK_TILE;
          const y0 = -STACK_HALF + (7 - vy) * STACK_TILE;
          const y1 = y0 + STACK_TILE;

          const q = [
            projectPoint3D({ x: x0, y: y0, z }, basis, W, H, focal),
            projectPoint3D({ x: x1, y: y0, z }, basis, W, H, focal),
            projectPoint3D({ x: x1, y: y1, z }, basis, W, H, focal),
            projectPoint3D({ x: x0, y: y1, z }, basis, W, H, focal)
          ];
          this._drawQuad(ctx, q, isDark ? darkSq : lightSq);

          // Selected piece highlight OR vertical time-corridor projection on same timeline
          if (app.selected && app.selected.key === board.key && app.selected.x === lx && app.selected.y === ly) {
            this._drawQuad(ctx, q, theme.selectedFill, '#facc15', 2);
          } else if (
            app.selected &&
            app.selected.l === board.l &&
            app.selected.x === lx &&
            app.selected.y === ly &&
            board.t < app.selected.t
          ) {
            // Subtle time-corridor beam glow directly below selected piece!
            this._drawQuad(ctx, q, 'rgba(232, 121, 249, 0.22)', 'rgba(240, 171, 252, 0.65)', 1.2);
          }
        }
      }

      // Draw high-visibility NEON 4-axis legal move markers flat in 3D perspective:
      // Normal (Length/Width) = Neon Green | Time = Neon Purple | Multiverse = Neon Blue
      for (const m of boardMoves) {
        const vx = flipped ? 7 - m.to.x : m.to.x;
        const vy = flipped ? 7 - m.to.y : m.to.y;
        const x0 = cx - STACK_HALF + vx * STACK_TILE;
        const y0 = -STACK_HALF + (7 - vy) * STACK_TILE;
        const axis = getMoveAxisStyle(m, themeId);

        // Bright translucent square wash so moves are immediately easy to spot in 3D
        const sqQuad = [
          projectPoint3D({ x: x0 + 1.5, y: y0 + 1.5, z: z + 0.6 }, basis, W, H, focal),
          projectPoint3D({ x: x0 + STACK_TILE - 1.5, y: y0 + 1.5, z: z + 0.6 }, basis, W, H, focal),
          projectPoint3D({ x: x0 + STACK_TILE - 1.5, y: y0 + STACK_TILE - 1.5, z: z + 0.6 }, basis, W, H, focal),
          projectPoint3D({ x: x0 + 1.5, y: y0 + STACK_TILE - 1.5, z: z + 0.6 }, basis, W, H, focal)
        ];
        this._drawQuad(ctx, sqQuad, axis.fill, m.captured ? axis.core : axis.glow, m.captured ? 2.8 : 1.4);

        const ctr = projectPoint3D(
          { x: x0 + STACK_TILE / 2, y: y0 + STACK_TILE / 2, z: z + 1.0 },
          basis,
          W,
          H,
          focal
        );
        if (ctr) {
          const rad = Math.max(4.0, (m.isSpatial ? 6.2 : 8.0) * ctr.scale);
          const ry = rad * Math.max(0.42, Math.sin(basis.pitch));
          ctx.save();
          ctx.fillStyle = axis.core;
          ctx.globalAlpha = 0.94;
          ctx.beginPath();
          ctx.ellipse(ctr.sx, ctr.sy, rad, ry, 0, 0, Math.PI * 2);
          ctx.fill();

          // Outer neon glow halo ring (extra dual Neon Purple ring if move crosses BOTH Multiverse + Time)
          ctx.strokeStyle = axis.dualColor || axis.glow;
          ctx.lineWidth = axis.dualColor ? 2.6 : 1.8;
          ctx.beginPath();
          ctx.ellipse(ctr.sx, ctr.sy, rad * (1.42 + pulse * 0.16), ry * (1.42 + pulse * 0.16), 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      }

      // Floating 3D Layer Plaque on right rim of board
      const plaqueAnchor = projectPoint3D({ x: cx + framePad + 38, y: 0, z: z + 2 }, basis, W, H, focal);
      if (plaqueAnchor) {
        const tag = board.isPlayable
          ? isFutureLocked
            ? '🔒FUT'
            : isNoKingOpt
              ? 'NO-K'
              : isPlayableActor && humanActive
                ? '★PLAY'
                : 'WAIT'
          : 'HIST';
        const txt = isParallel3D
          ? `${formatTimeline(board.l)} ${tag}`
          : `T${board.t}-${board.color.toUpperCase()} ${tag}`;
        ctx.fillStyle = pal.plaqueBg;
        ctx.strokeStyle = rimColor;
        ctx.lineWidth = 1.6;
        ctx.fillRect(plaqueAnchor.sx - 48, plaqueAnchor.sy - 11, 96, 22);
        ctx.strokeRect(plaqueAnchor.sx - 48, plaqueAnchor.sy - 11, 96, 22);
        ctx.fillStyle = pal.plaqueText;
        ctx.font = '700 10px "Inter", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(txt, plaqueAnchor.sx, plaqueAnchor.sy + 3.5);
      }

      // Draw Pieces on this layer sorted back-to-front by camera depth
      const piecesToDraw = [];
      for (let y = 0; y < 8; y++) {
        for (let x = 0; x < 8; x++) {
          const piece = board.grid[y][x];
          if (!piece) continue;
          const worldPt = squareCenter3D(entry, x, y, flipped);
          const proj = projectPoint3D({ x: worldPt.x, y: worldPt.y, z: z + 1 }, basis, W, H, focal);
          if (!proj) continue;
          piecesToDraw.push({ piece, proj, worldPt });
        }
      }
      piecesToDraw.sort((a, b) => b.proj.depth - a.proj.depth);

      for (const item of piecesToDraw) {
        const { piece, proj } = item;
        const sp = getSprite(piece.color, piece.type, pieceTheme);
        if (!sp) continue;

        const size = Math.max(10, STACK_TILE * 1.12 * proj.scale);
        const alpha = board.isPlayable && !isFutureLocked ? 1.0 : isFutureLocked ? 0.76 : 0.84;

        ctx.save();
        ctx.globalAlpha = alpha;
        // Grounded 3D elliptical shadow on board square
        ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
        ctx.beginPath();
        ctx.ellipse(proj.sx, proj.sy + size * 0.05, size * 0.34, size * 0.16, 0, 0, Math.PI * 2);
        ctx.fill();

        // Upright billboard sprite anchored cleanly on square center
        ctx.drawImage(sp, proj.sx - size / 2, proj.sy - size * 0.84, size, size);
        ctx.restore();
      }
    }

    // 6. All-Axes 3D Neon Move Laser Beams for Selected Piece (Time = Purple, Multiverse = Blue)
    if (app.selected && entryByKey.has(app.selected.key)) {
      const selEntry = entryByKey.get(app.selected.key);
      const originPt = squareCenter3D(selEntry, app.selected.x, app.selected.y, flipped);
      originPt.z += 6;

      // Subtle axis anchor corridor line along same-square stack
      const sameColEntries = entries.filter(
        (e) => Math.abs(e.centerX - selEntry.centerX) < 1 && e.board.key !== selEntry.board.key
      );
      if (sameColEntries.length > 0) {
        const lowE = sameColEntries.reduce((m, e) => (e.z < m.z ? e : m), selEntry);
        const hiE = sameColEntries.reduce((m, e) => (e.z > m.z ? e : m), selEntry);
        const pLow = projectPoint3D(squareCenter3D(lowE, app.selected.x, app.selected.y, flipped), basis, W, H, focal);
        const pHi = projectPoint3D(squareCenter3D(hiE, app.selected.x, app.selected.y, flipped), basis, W, H, focal);
        if (pLow && pHi) {
          ctx.save();
          ctx.strokeStyle = isParallel3D ? 'rgba(0, 212, 255, 0.48)' : 'rgba(213, 0, 255, 0.48)';
          ctx.lineWidth = 2.6;
          ctx.setLineDash([5, 5]);
          ctx.beginPath();
          ctx.moveTo(pLow.sx, pLow.sy);
          ctx.lineTo(pHi.sx, pHi.sy);
          ctx.stroke();
          ctx.restore();
        }
      }

      // Draw vivid Neon Purple (Time) & Neon Blue (Multiverse) 3D rays to EVERY reachable off-board square!
      for (const m of app.selected.moves) {
        if (m.isSpatial) continue;
        const te = entryByKey.get(m.to.key);
        if (!te) continue;
        const destPt = squareCenter3D(te, m.to.x, m.to.y, flipped);
        destPt.z += 6;
        const axis = getMoveAxisStyle(m, themeId);
        const isHovered =
          app.hoveredMove &&
          app.hoveredMove.to.key === m.to.key &&
          app.hoveredMove.to.x === m.to.x &&
          app.hoveredMove.to.y === m.to.y;

        ctx.save();
        ctx.globalAlpha = isHovered ? 1.0 : 0.62;
        this._drawArrow3D(
          ctx,
          originPt,
          destPt,
          basis,
          W,
          H,
          focal,
          axis.core,
          isHovered ? 4.2 : 2.3,
          !isHovered,
          m.plane === 'history' ? 16 : 28
        );
        ctx.restore();
      }
    }

    // 7. 3D Move Arrows & Hovered 4D Step-by-Step Ray Orbs
    if (app.showArrows) {
      for (const arr of app.mv.moveArrows) {
        const fe = entryByKey.get(arr.fromKey);
        const te = entryByKey.get(arr.toKey);
        if (!fe || !te) continue;
        const p1 = squareCenter3D(fe, arr.fromX, arr.fromY, flipped);
        const p2 = squareCenter3D(te, arr.toX, arr.toY, flipped);
        const col =
          arr.kind === 'branch'
            ? theme.branchColor
            : arr.kind === 'parallel'
              ? theme.parallelColor
              : theme.spatialColor;
        if (arr.kind !== 'spatial' || arr.staged) {
          this._drawArrow3D(ctx, p1, p2, basis, W, H, focal, col, arr.staged ? 3.2 : 2.2, false, 24);
        }
      }
    }

    if (app.hoveredMove) {
      const fe = entryByKey.get(app.hoveredMove.from.key);
      const te = entryByKey.get(app.hoveredMove.to.key);
      if (fe && te) {
        const axis = getMoveAxisStyle(app.hoveredMove, themeId);
        const p1 = squareCenter3D(fe, app.hoveredMove.from.x, app.hoveredMove.from.y, flipped);
        const p2 = squareCenter3D(te, app.hoveredMove.to.x, app.hoveredMove.to.y, flipped);
        p1.z += 8;
        p2.z += 8;
        this._drawArrow3D(ctx, p1, p2, basis, W, H, focal, axis.core, 4.2, false, 26);
        // Glowing intermediate rayPath orbs
        for (const stepPt of app.hoveredMove.rayPath || []) {
          const se = entryByKey.get(stepPt.key);
          if (!se) continue;
          const sp3 = squareCenter3D(se, stepPt.x, stepPt.y, flipped);
          sp3.z += 6;
          const proj = projectPoint3D(sp3, basis, W, H, focal);
          if (!proj) continue;
          ctx.save();
          ctx.fillStyle = axis.core;
          ctx.strokeStyle = axis.dualColor || '#ffffff';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(proj.sx, proj.sy, 5.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
      }
    }

    // 8. Pulsing 3D Crimson Check Lasers piercing vertically/diagonally through the stack!
    const activeThreats = app.postViolations.length > 0 ? app.postViolations : app.currentThreats;
    for (const th of activeThreats) {
      const fe = entryByKey.get(th.fromKey);
      const te = entryByKey.get(th.toKey);
      if (!fe || !te) continue;
      const p1 = squareCenter3D(fe, th.fromX, th.fromY, flipped);
      const p2 = squareCenter3D(te, th.toX, th.toY, flipped);
      p1.z += 12;
      p2.z += 12;
      this._drawArrow3D(ctx, p1, p2, basis, W, H, focal, theme.checkArrowColor, 3.8 + pulse, true, 16);
    }

    ctx.restore();
  }
}
