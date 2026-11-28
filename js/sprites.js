// Hand-made pixel sprites. Each sprite is a list of rows; each character is a palette key,
// '.' is transparent. Everything here is original art drawn for this app.

export const PAL = {
  K: '#140c2a', // outline / deepest night
  N: '#1b1740', // night indigo
  n: '#2a2560',
  P: '#6b3aa0', // Advent purple
  p: '#4a2470',
  q: '#9a6ad0',
  R: '#e07aa0', // rose
  r: '#a8456f',
  A: '#ffb347', // candle amber
  a: '#e07b1f',
  G: '#ffd84a', // star gold
  g: '#c99700',
  W: '#fff7d6',
  C: '#f3e6c4', // wax / plaster
  c: '#cbb98f',
  Y: '#a9aec8',
  B: '#8a5a32',
  b: '#5e3a1e',
  L: '#3f9a4a', // evergreen
  l: '#22663a',
  T: '#2f9a8c',
  t: '#1d665d',
  s: '#e0b48a', // skin tones, no facial detail
  m: '#a86f45',
  d: '#6e4426',
};

export const STAR = [
  '......G......',
  '......G......',
  '.....GWG.....',
  '..G..GWG..G..',
  '...G.GWG.G...',
  '....GGWGG....',
  'GGGGWWWWWGGGG',
  '....GGWGG....',
  '...G.GWG.G...',
  '..G..GgG..G..',
  '.....GgG.....',
  '......g......',
  '......g......',
  '......g......',
];
export const STAR_DIM = [
  '.............',
  '......G......',
  '......G......',
  '.....GWG.....',
  '.....GWG.....',
  '....GGWGG....',
  '.GGGWWWWWGGG.',
  '....GGWGG....',
  '.....GWG.....',
  '.....GgG.....',
  '......g......',
  '......g......',
  '......g......',
  '.............',
];
export const STAR_SMALL = [
  '..G..',
  '.GWG.',
  'GWWWG',
  '.GWG.',
  '..G..',
];

// Magi body template. H/h headwear, O/o robe, X/x gift, s skin (swapped per Magus).
const HEAD = {
  crown: ['...G.G.G...', '...GGGGG...', '...GgGgG...'],
  turban: ['....WWW....', '...WWCWW...', '...cWWWc...'],
  tall: ['.....q.....', '....qPq....', '...qPPPq...'],
};
const BODY = [
  '....sss....',
  '...sssss...',
  '...sssss...',
  '..OOOOOOO..',
  '.OOOoOoOOO.',
  '.sOOXXXOOs.',
  '..OOXxXOO..',
  '..OOOOOOO..',
  '..OoOOOoO..',
  '.OOOOOOOOO.',
  '.OoOOOOOoO.',
];
// Walk cycle feet: stride, passing, opposite stride, passing
const FEET = [['..KK...KK..'], ['....KKK....'], ['...KK.KK...'], ['....KKK....']];

function magus(head, robe, robeShade, gift, giftShade, skin, smoke) {
  return [0, 1, 2, 3].map(f => {
    const rows = [...HEAD[head], ...BODY, ...FEET[f]].map(r => r
      .replace(/O/g, robe).replace(/o/g, robeShade)
      .replace(/X/g, gift).replace(/x/g, giftShade).replace(/s/g, skin));
    if (smoke) { // a wisp of incense above the censer, drifting
      rows[7] = rows[7].slice(0, f % 2 ? 6 : 5) + 'Y' + rows[7].slice(f % 2 ? 7 : 6);
    }
    return rows;
  });
}
// gold (crown), frankincense (turban, censer with smoke), myrrh (tall hat, jar)
// MAGI_WALK[i] is a 4-frame walk cycle (stride, passing, stride, passing) for Magus i.
export const MAGI_WALK = [
  magus('crown', 'P', 'p', 'G', 'g', 's'),
  magus('turban', 'R', 'r', 'Y', 'W', 'm', true),
  magus('tall', 'T', 't', 'B', 'A', 'd'),
];
// Two-frame version (stride / opposite stride) used on the title screen.
export const MAGI = MAGI_WALK.map(f => [f[0], f[2]]);

// Tiny Magi for the map (5 x 7), two frames each
function mini(head, robe, gift, skin) {
  return [0, 1].map(f => [
    `.${head}${head}${head}.`,
    `.${skin}${skin}${skin}.`,
    `${robe}${robe}${gift}${robe}${robe}`,
    `.${robe}${robe}${robe}.`,
    `.${robe}${robe}${robe}.`,
    `${robe}${robe}${robe}${robe}${robe}`,
    f ? '.K.K.' : 'K...K',
  ]);
}
export const MINI_MAGI = [mini('G', 'P', 'G', 's'), mini('W', 'R', 'Y', 'm'), mini('q', 'T', 'A', 'd')];

export function candle(lit, wax, waxShade, frame) {
  const flame = lit ? (frame ? ['...a.', '..aA.', '.AGA.', '.AWA.'] : ['..a..', '.aA..', '.AGA.', '.AWA.']) : ['.....', '.....', '.....', '.....'];
  return [...flame, '..K..',
    `.${waxShade}${wax}${wax}.`, `.${waxShade}${wax}${wax}.`, `.${waxShade}${wax}${wax}.`,
    `.${waxShade}${wax}${wax}.`, `.${waxShade}${wax}${wax}.`, `.${waxShade}${wax}${wax}.`,
    `.${waxShade}${wax}${wax}.`];
}

export const CHURCH = [
  '......G......',
  '.....GGG.....',
  '......G......',
  '.....rRr.....',
  '....rRRRr....',
  '...rRRRRRr...',
  '..rRRRRRRRr..',
  '..CCCCCCCCC..',
  '..CcAAcAAcC..',
  '..CcAAcAAcC..',
  '..CCCCCCCCC..',
  '..CCCCKCCCC..',
  '..CCCKKKCCC..',
  '..cccKKKccc..',
];
export const CATHEDRAL = [
  '..G..........',
  '.GGG.........',
  '..G..........',
  '.rRr.........',
  '.rRr...rRr...',
  '.CCC..rRRRr..',
  '.CAC.rRRRRRr.',
  '.CCCrRRRRRRRr',
  '.CACCCCCCCCCC',
  '.CCCcAAcAAcCC',
  '.CACcAAcAAcCC',
  '.CCCCCCKCCCCC',
  '.CCCCCKKKCCCC',
  '.cccccKKKcccc',
];
export const CANA = [
  '..........G..',
  '.........GWG.',
  '..........G..',
  '..........K..',
  '....pPPPp.K..',
  '...pPPPPPpK..',
  '..pPPPPPPPp..',
  '..CCCCCCCCC..',
  '..CAACCCAAC..',
  '..CAACCCAAC..',
  '..CCCCKCCCC..',
  '..CCCKKKCCC..',
  '..cccKKKccc..',
];

// Draw a sprite onto a 2D context at integer pixel coordinates.
export function draw(ctx, sprite, x, y, pal = PAL) {
  for (let r = 0; r < sprite.length; r++) {
    const row = sprite[r];
    for (let c = 0; c < row.length; c++) {
      const k = row[c];
      if (k === '.' || k === ' ') continue;
      ctx.fillStyle = pal[k] || k;
      ctx.fillRect(x + c, y + r, 1, 1);
    }
  }
}

// A small canvas holding one sprite, scaled up crisply with CSS.
export function spriteCanvas(sprite, scale = 4, cls = '') {
  const cv = document.createElement('canvas');
  cv.width = Math.max(...sprite.map(r => r.length));
  cv.height = sprite.length;
  cv.className = 'px ' + cls;
  cv.style.width = cv.width * scale + 'px';
  cv.style.height = cv.height * scale + 'px';
  draw(cv.getContext('2d'), sprite, 0, 0);
  cv.setAttribute('aria-hidden', 'true');
  return cv;
}
