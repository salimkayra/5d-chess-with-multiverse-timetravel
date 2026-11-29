/* ============================================================================
 * 8-Bit 5D Chess — Multi-Theme Procedural Piece Sprite Engine
 * Generates crisp sprites for all 8 pieces (P, R, N, B, Q, K, U, D) across:
 *   - '8bit'      : 16x16 pixel-art silhouettes
 *   - 'realistic' : 64x64 shaded Staunton ivory & obsidian pieces
 *   - 'sketch'    : 64x64 hand-drawn cross-hatched ink-on-parchment drawings
 * ============================================================================ */

import { DEFAULT_THEME, THEME_ORDER } from './themes.js';

export const PIECE_TYPES = ['P', 'R', 'N', 'B', 'Q', 'K', 'U', 'D'];

// 16x16 pixel-art silhouettes:
// '.' = transparent, 'O' = outer silhouette, 'F' = primary body, 'S' = trim/shade, 'H' = highlight
export const PIECE_PIXEL_ART = {
  P: [
    '................',
    '......OOOO......',
    '.....OFFFFO.....',
    '....OHFFFFSO....',
    '....OHFFFFSO....',
    '.....OFFFFO.....',
    '......OOOO......',
    '.....OFFFFO.....',
    '....OHFFFFSO....',
    '.....OFFFFO.....',
    '....OFFFFFFO....',
    '...OHFFFFFFSO...',
    '..OSSSSSSSSSSO..',
    '..OFFFFFFFFFFO..',
    '.OSSSSSSSSSSSSO.',
    '.OOOOOOOOOOOOOO.'
  ],
  R: [
    '................',
    '..OOO.OOOO.OOO..',
    '..OFO.OFFO.OFO..',
    '..OFFFFFFFFFFO..',
    '..OSSSSSSSSSSO..',
    '...OOOOOOOOOO...',
    '....OHFFFFSO....',
    '....OHFFFFSO....',
    '....OHFFFFSO....',
    '....OHFFFFSO....',
    '...OFFFFFFFFO...',
    '..OHFFFFFFFFSO..',
    '..OSSSSSSSSSSO..',
    '.OFFFFFFFFFFFFO.',
    '.OSSSSSSSSSSSSO.',
    '.OOOOOOOOOOOOOO.'
  ],
  N: [
    '......OOOO......',
    '....OOFFFFOO....',
    '...OHFFFFFFSO...',
    '..OHFFOFFFFFSO..',
    '.OHFFFFFFFFFFSO.',
    '.OHFFFSOOFFFFSO.',
    '.OOOOO..OHFFFSO.',
    '.......OHFFFFSO.',
    '......OHFFFFFSO.',
    '.....OHFFFFFFSO.',
    '....OHFFFFFFFSO.',
    '...OHFFFFFFFFSO.',
    '..OSSSSSSSSSSSO.',
    '.OFFFFFFFFFFFFO.',
    '.OSSSSSSSSSSSSO.',
    '.OOOOOOOOOOOOOO.'
  ],
  B: [
    '.......OO.......',
    '......OFFO......',
    '......OOOO......',
    '.....OFFFFO.....',
    '....OHFFOFSO....',
    '...OHFFOFFFSO...',
    '...OHFFFFFFSO...',
    '....OHFFFFSO....',
    '.....OFFFFO.....',
    '....OFFFFFFO....',
    '...OHFFFFFFSO...',
    '..OSSSSSSSSSSO..',
    '..OFFFFFFFFFFO..',
    '.OSSSSSSSSSSSSO.',
    '.OOOOOOOOOOOOOO.',
    '................'
  ],
  Q: [
    '..OO...OO...OO..',
    '.OFFO.OFFO.OFFO.',
    '..OO..OFFO..OO..',
    '..OO.OFFFFO.OO..',
    '.OHFOHFFFFSOFSO.',
    '.OHFFFFFFFFFFSO.',
    '..OHFFFFFFFFSO..',
    '..OSSSSSSSSSSO..',
    '...OHFFFFFFSO...',
    '...OHFFFFFFSO...',
    '..OFFFFFFFFFFO..',
    '..OSSSSSSSSSSO..',
    '.OFFFFFFFFFFFFO.',
    '.OSSSSSSSSSSSSO.',
    '.OOOOOOOOOOOOOO.',
    '................'
  ],
  K: [
    '.......OO.......',
    '.....OOOOOO.....',
    '.....OFFFFO.....',
    '.......OO.......',
    '...OOOOOOOOOO...',
    '..OHFFFSSFFFSO..',
    '.OHFFFFOOFFFFSO.',
    '.OHFFFFOOFFFFSO.',
    '..OHFFFFFFFFSO..',
    '...OSSSSSSSSO...',
    '...OHFFFFFFSO...',
    '..OFFFFFFFFFFO..',
    '..OSSSSSSSSSSO..',
    '.OFFFFFFFFFFFFO.',
    '.OSSSSSSSSSSSSO.',
    '.OOOOOOOOOOOOOO.'
  ],
  // 5D Unicorn: equine silhouette crowned with a sharp diagonal spiral horn
  U: [
    '..OO............',
    '...OHO..........',
    '....OHHOOO......',
    '.....OFFFFOO....',
    '....OHFFFFFFO...',
    '...OHFFOFFFFSO..',
    '..OHFFFFFFFFSO..',
    '..OOOOO.OHFFSO..',
    '.......OHFFFSO..',
    '......OHFFFFSO..',
    '.....OHFFFFFSO..',
    '....OHFFFFFFSO..',
    '...OSSSSSSSSSO..',
    '..OFFFFFFFFFFO..',
    '.OSSSSSSSSSSSSO.',
    '.OOOOOOOOOOOOOO.'
  ],
  // 5D Dragon: horned crest & twin flared wings
  D: [
    '..OO........OO..',
    '.OSSO..OO..OSSO.',
    '.OFOO.OFFO.OOFO.',
    '.OHFOOFFFFOOFSO.',
    '.OHFFFFFFFFFFSO.',
    '..OHOFFOOFFOSO..',
    '..OOHFFFFFFSOO..',
    '...OOHFFFFSOO...',
    '....OHFFFFSO....',
    '...OHFFFFFFSO...',
    '..OHFFFFFFFFSO..',
    '..OSSSSSSSSSSO..',
    '..OFFFFFFFFFFO..',
    '.OFFFFFFFFFFFFO.',
    '.OSSSSSSSSSSSSO.',
    '.OOOOOOOOOOOOOO.'
  ]
};

export const SPRITE_PALETTES = {
  w: { O: '#090d16', F: '#fffbeb', S: '#f59e0b', H: '#ffffff' },
  b: { O: '#67e8f9', F: '#171338', S: '#9333ea', H: '#e879f9' }
};

export const THEME_SPRITES = {
  '8bit': {},
  realistic: {},
  sketch: {}
};

// Backwards-compatible default alias pointing at current theme cache
export const SPRITE_CACHE = THEME_SPRITES['8bit'];

function build8BitSprite(color, type) {
  const c = document.createElement('canvas');
  c.width = 16;
  c.height = 16;
  const sCtx = c.getContext('2d');
  const rows = PIECE_PIXEL_ART[type];
  const pal = SPRITE_PALETTES[color];
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const ch = rows[y][x];
      if (ch !== '.' && pal[ch]) {
        sCtx.fillStyle = pal[ch];
        sCtx.fillRect(x, y, 1, 1);
      }
    }
  }
  return c;
}

// Shared vector path builder on a 64x64 canvas for Realistic & Sketch pieces
function tracePieceShape(ctx, type) {
  ctx.beginPath();
  switch (type) {
    case 'P':
      ctx.arc(32, 19, 8.5, 0, Math.PI * 2);
      ctx.moveTo(22, 31);
      ctx.quadraticCurveTo(32, 27, 42, 31);
      ctx.lineTo(39, 36);
      ctx.quadraticCurveTo(39, 44, 46, 51);
      ctx.lineTo(48, 56);
      ctx.lineTo(16, 56);
      ctx.lineTo(18, 51);
      ctx.quadraticCurveTo(25, 44, 25, 36);
      ctx.closePath();
      break;

    case 'R':
      ctx.moveTo(16, 12);
      ctx.lineTo(23, 12);
      ctx.lineTo(23, 18);
      ctx.lineTo(28, 18);
      ctx.lineTo(28, 12);
      ctx.lineTo(36, 12);
      ctx.lineTo(36, 18);
      ctx.lineTo(41, 18);
      ctx.lineTo(41, 12);
      ctx.lineTo(48, 12);
      ctx.lineTo(48, 25);
      ctx.lineTo(42, 28);
      ctx.lineTo(42, 46);
      ctx.lineTo(49, 51);
      ctx.lineTo(50, 56);
      ctx.lineTo(14, 56);
      ctx.lineTo(15, 51);
      ctx.lineTo(22, 46);
      ctx.lineTo(22, 28);
      ctx.lineTo(16, 25);
      ctx.closePath();
      break;

    case 'N':
      ctx.moveTo(16, 56);
      ctx.lineTo(18, 49);
      ctx.quadraticCurveTo(24, 38, 30, 32);
      ctx.lineTo(19, 34);
      ctx.lineTo(15, 29);
      ctx.lineTo(23, 17);
      ctx.lineTo(26, 10);
      ctx.lineTo(32, 14);
      ctx.quadraticCurveTo(44, 15, 47, 29);
      ctx.quadraticCurveTo(49, 41, 45, 49);
      ctx.lineTo(49, 56);
      ctx.closePath();
      break;

    case 'B':
      ctx.moveTo(32, 8);
      ctx.bezierCurveTo(43, 16, 44, 31, 38, 38);
      ctx.lineTo(42, 47);
      ctx.lineTo(49, 52);
      ctx.lineTo(50, 56);
      ctx.lineTo(14, 56);
      ctx.lineTo(15, 52);
      ctx.lineTo(22, 47);
      ctx.lineTo(26, 38);
      ctx.bezierCurveTo(20, 31, 21, 16, 32, 8);
      ctx.closePath();
      break;

    case 'Q':
      ctx.moveTo(12, 18);
      ctx.lineTo(21, 33);
      ctx.lineTo(24, 14);
      ctx.lineTo(32, 30);
      ctx.lineTo(40, 14);
      ctx.lineTo(43, 33);
      ctx.lineTo(52, 18);
      ctx.lineTo(46, 46);
      ctx.lineTo(50, 52);
      ctx.lineTo(50, 56);
      ctx.lineTo(14, 56);
      ctx.lineTo(14, 52);
      ctx.lineTo(18, 46);
      ctx.closePath();
      break;

    case 'K':
      ctx.moveTo(29, 7);
      ctx.lineTo(35, 7);
      ctx.lineTo(35, 12);
      ctx.lineTo(40, 12);
      ctx.lineTo(40, 17);
      ctx.lineTo(35, 17);
      ctx.lineTo(35, 21);
      ctx.bezierCurveTo(47, 20, 51, 32, 43, 44);
      ctx.lineTo(49, 51);
      ctx.lineTo(50, 56);
      ctx.lineTo(14, 56);
      ctx.lineTo(15, 51);
      ctx.lineTo(21, 44);
      ctx.bezierCurveTo(13, 32, 17, 20, 29, 21);
      ctx.lineTo(29, 17);
      ctx.lineTo(24, 17);
      ctx.lineTo(24, 12);
      ctx.lineTo(29, 12);
      ctx.closePath();
      break;

    case 'U':
      // Unicorn head + spiral diagonal horn
      ctx.moveTo(10, 8);
      ctx.lineTo(27, 18);
      ctx.lineTo(31, 13);
      ctx.quadraticCurveTo(45, 16, 47, 30);
      ctx.quadraticCurveTo(49, 41, 45, 49);
      ctx.lineTo(49, 56);
      ctx.lineTo(16, 56);
      ctx.lineTo(19, 49);
      ctx.quadraticCurveTo(25, 39, 31, 33);
      ctx.lineTo(20, 35);
      ctx.lineTo(17, 29);
      ctx.lineTo(22, 22);
      ctx.closePath();
      break;

    case 'D':
      // Winged Dragon crest
      ctx.moveTo(9, 14);
      ctx.lineTo(21, 21);
      ctx.lineTo(26, 10);
      ctx.lineTo(32, 17);
      ctx.lineTo(38, 10);
      ctx.lineTo(43, 21);
      ctx.lineTo(55, 14);
      ctx.lineTo(51, 32);
      ctx.lineTo(42, 37);
      ctx.lineTo(45, 48);
      ctx.lineTo(50, 56);
      ctx.lineTo(14, 56);
      ctx.lineTo(19, 48);
      ctx.lineTo(22, 37);
      ctx.lineTo(13, 32);
      ctx.closePath();
      break;

    default:
      break;
  }
}

function drawPieceDetails(ctx, type, accentColor, eyeColor) {
  ctx.save();
  ctx.strokeStyle = accentColor;
  ctx.fillStyle = accentColor;
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';

  // Pedestal rings
  ctx.beginPath();
  ctx.moveTo(17, 51);
  ctx.lineTo(47, 51);
  ctx.stroke();

  if (type === 'Q') {
    for (const [cx, cy] of [[12, 16], [24, 12], [40, 12], [52, 16]]) {
      ctx.beginPath();
      ctx.arc(cx, cy, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (type === 'B') {
    ctx.beginPath();
    ctx.moveTo(27, 20);
    ctx.lineTo(37, 30);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(32, 8, 2.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (type === 'N' || type === 'U') {
    ctx.fillStyle = eyeColor;
    ctx.beginPath();
    ctx.arc(28, 23, 2.2, 0, Math.PI * 2);
    ctx.fill();
    if (type === 'U') {
      ctx.strokeStyle = accentColor;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(11, 9);
      ctx.lineTo(24, 18);
      ctx.stroke();
    }
  } else if (type === 'D') {
    ctx.fillStyle = eyeColor;
    ctx.beginPath();
    ctx.arc(28, 24, 2, 0, Math.PI * 2);
    ctx.arc(36, 24, 2, 0, Math.PI * 2);
    ctx.fill();
  } else if (type === 'K') {
    ctx.beginPath();
    ctx.moveTo(24, 42);
    ctx.lineTo(40, 42);
    ctx.stroke();
  }
  ctx.restore();
}

function buildRealisticSprite(color, type) {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');

  // Ground shadow
  ctx.save();
  ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
  ctx.beginPath();
  ctx.ellipse(32, 57.5, 19, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Body gradient
  const grad = ctx.createLinearGradient(14, 10, 50, 56);
  if (color === 'w') {
    grad.addColorStop(0, '#fffdf6');
    grad.addColorStop(0.45, '#f4e4c1');
    grad.addColorStop(1, '#ba9962');
  } else {
    grad.addColorStop(0, '#5a6578');
    grad.addColorStop(0.38, '#232836');
    grad.addColorStop(1, '#090b10');
  }

  ctx.save();
  tracePieceShape(ctx, type);
  ctx.fillStyle = grad;
  ctx.fill();

  // Specular highlight clip
  ctx.save();
  ctx.clip();
  const shine = ctx.createLinearGradient(14, 8, 34, 48);
  shine.addColorStop(0, color === 'w' ? 'rgba(255,255,255,0.72)' : 'rgba(255,255,255,0.28)');
  shine.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = shine;
  ctx.fillRect(10, 6, 22, 50);
  ctx.restore();

  ctx.lineWidth = 2.4;
  ctx.strokeStyle = color === 'w' ? '#4a351c' : '#e2b659';
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.restore();

  drawPieceDetails(
    ctx,
    type,
    color === 'w' ? '#8c6633' : '#e2b659',
    color === 'w' ? '#3b2611' : '#fde047'
  );
  return c;
}

function buildSketchSprite(color, type) {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');

  // Pencil shadow underneath
  ctx.save();
  ctx.strokeStyle = 'rgba(41, 37, 36, 0.35)';
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(15 + i * 2, 57 + i * 0.6);
    ctx.lineTo(49 - i * 2, 57 + i * 0.6);
    ctx.stroke();
  }
  ctx.restore();

  // Paper wash + cross-hatching inside clipped silhouette
  ctx.save();
  tracePieceShape(ctx, type);
  ctx.fillStyle = color === 'w' ? '#fffdf7' : '#313745';
  ctx.fill();

  ctx.save();
  ctx.clip();
  if (color === 'w') {
    // Light graphite edge shading on right side
    ctx.strokeStyle = 'rgba(41, 37, 36, 0.25)';
    ctx.lineWidth = 1.3;
    for (let i = -10; i < 70; i += 5) {
      ctx.beginPath();
      ctx.moveTo(34 + i * 0.25, i);
      ctx.lineTo(58, i - 14);
      ctx.stroke();
    }
  } else {
    // Dense ink cross-hatching for Black pieces
    ctx.strokeStyle = 'rgba(248, 244, 232, 0.28)';
    ctx.lineWidth = 1.2;
    for (let i = -30; i < 90; i += 4.5) {
      ctx.beginPath();
      ctx.moveTo(i, 6);
      ctx.lineTo(i - 28, 60);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(15, 18, 24, 0.55)';
    for (let i = -30; i < 90; i += 6.5) {
      ctx.beginPath();
      ctx.moveTo(i, 6);
      ctx.lineTo(i + 24, 60);
      ctx.stroke();
    }
  }
  ctx.restore();

  // Hand-sketched double ink outline
  ctx.strokeStyle = '#18181b';
  ctx.lineWidth = 2.4;
  ctx.lineJoin = 'round';
  ctx.stroke();

  ctx.save();
  ctx.translate(0.9, -0.7);
  tracePieceShape(ctx, type);
  ctx.strokeStyle = 'rgba(24, 24, 27, 0.55)';
  ctx.lineWidth = 1.1;
  ctx.stroke();
  ctx.restore();
  ctx.restore();

  drawPieceDetails(
    ctx,
    type,
    color === 'w' ? '#27272a' : '#f4ecd8',
    color === 'w' ? '#18181b' : '#fef3c7'
  );
  return c;
}

export function getSprite(color, type, themeId = DEFAULT_THEME) {
  const bucket = THEME_SPRITES[themeId] || THEME_SPRITES[DEFAULT_THEME];
  return bucket[color + type] || THEME_SPRITES['8bit'][color + type] || null;
}

export function drawSpriteToCanvas(targetCanvas, color, type, themeId = DEFAULT_THEME) {
  if (!targetCanvas) return;
  const sp = getSprite(color, type, themeId);
  if (!sp) return;
  const ctx = targetCanvas.getContext('2d');
  ctx.clearRect(0, 0, targetCanvas.width, targetCanvas.height);
  ctx.imageSmoothingEnabled = themeId !== '8bit';
  ctx.drawImage(sp, 0, 0, targetCanvas.width, targetCanvas.height);
}

export function buildSprites(logoCanvasId = 'logoSprite', activeTheme = DEFAULT_THEME) {
  for (const themeId of THEME_ORDER) {
    for (const color of ['w', 'b']) {
      for (const type of PIECE_TYPES) {
        if (themeId === '8bit') {
          THEME_SPRITES['8bit'][color + type] = build8BitSprite(color, type);
        } else if (themeId === 'realistic') {
          THEME_SPRITES.realistic[color + type] = buildRealisticSprite(color, type);
        } else {
          THEME_SPRITES.sketch[color + type] = buildSketchSprite(color, type);
        }
      }
    }
  }

  const logoEl = logoCanvasId ? document.getElementById(logoCanvasId) : null;
  if (logoEl) {
    drawSpriteToCanvas(logoEl, 'w', 'N', activeTheme);
  }
}
