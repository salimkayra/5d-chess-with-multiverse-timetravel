/* ============================================================================
 * 8-Bit 5D Chess — 16x16 Pixel-Art Sprite Engine & Cache
 * ============================================================================ */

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
  ]
};

export const SPRITE_PALETTES = {
  w: { O: '#090d16', F: '#fffbeb', S: '#f59e0b', H: '#ffffff' },
  b: { O: '#67e8f9', F: '#171338', S: '#9333ea', H: '#e879f9' }
};

export const SPRITE_CACHE = {};

export function buildSprites(logoCanvasId = 'logoSprite') {
  for (const color of ['w', 'b']) {
    for (const type of Object.keys(PIECE_PIXEL_ART)) {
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
      SPRITE_CACHE[color + type] = c;
    }
  }

  const logoEl = logoCanvasId ? document.getElementById(logoCanvasId) : null;
  if (logoEl) {
    const logoCtx = logoEl.getContext('2d');
    logoCtx.imageSmoothingEnabled = false;
    logoCtx.drawImage(SPRITE_CACHE.wN, 0, 0);
  }
}
