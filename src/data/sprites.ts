import type { Palette, Rows } from '../lib/pixels';

const FUR: Palette = {
  K: 'var(--color-coat)',
  H: 'var(--color-rim)',
  D: 'var(--color-fur)',
  W: 'var(--color-marking)',
  B: 'var(--color-belly)',
  E: '#fff',
  P: '#0d0a10',
  L: 'var(--color-lid)',
  N: 'var(--color-nose)',
  S: 'var(--color-accent)',
  s: '#c94f10',
};

const redraw = (rows: Rows, changes: Readonly<Record<number, string>>): Rows =>
  rows.map((row, y) => changes[y] ?? row);

// 26×13 profile. K fur, D shaded fur, W marking, B belly, E eye, L closed eye, N nose, S scarf, s shaded scarf.
const sleep = [
  '..........................',
  '..........................',
  '..........................',
  '.................K..K.....',
  '...KKK...........KK.KK....',
  '..KKWWK...KKKKK..KWKKKK...',
  '..KW.KKKKKKKKKKKSKKKKKKK..',
  '..KKKKKKKKKKKKKSSKKKKWWWN.',
  '.KKKKKKKKKKKKKKSSKKLLWWWW.',
  '.KKKKKKKKKKKKKSSSSKWWWWW..',
  '.DKKKKKDDKKKKKSSsSSWWWWW..',
  '.DDKKKDDDDKKKDsSDKKKKKKK..',
  '..WWWWWWDDDDDDDDWWWWWWWW..',
];
const awake = [
  '.................K..K.....',
  '.................KK.KK....',
  '.................KWKKK....',
  '...KKK..........KKKKWKK...',
  '..KKWWK.........KKKKEKK...',
  '..KW.K...KKKKKKSSKKKKWWWN.',
  '..KKKKKKKKKKKKKSSSKWWWWW..',
  '..KKKKKKKKKKKKKKSSSSWWWW..',
  '.KKKKKKKKKKKKKKKSsSSS.....',
  '.KKKKKKDKKKKKKKSSWWW......',
  '.DKKKKDDDKKKKDDSsKKK......',
  '.DDKKKDDDDKKDDDDKKKKKKK...',
  '..WWWWWWDDDDDDDWWWWWWWWW..',
];
const belly = [
  '..........................',
  '......WW......WW..........',
  '......KK..WW..KK..WW......',
  '......DKK.KK..DKK.KK......',
  '.......DKKKK...DKKKK......',
  '....KBBBBBBBBBBBBSS.......',
  '..KKBBBBBBBBBBBBBSSS.NWW..',
  '.KKKBBBBBBBBBBBBSSSKWWWWW.',
  'KWKKKBBBBBBBBBBKSSKKKWWWW.',
  'KWWKKKKKKKKKKKKSSsKKLLKKK.',
  '.KKKDKKKKKKKKKDSsKKKKKKK..',
  '...DDDDDDDDDDDD..KKKKKK...',
  '..................KW.KK...',
];
const POSES = {
  sleep,
  // Breathing in lifts the back one row.
  breath: redraw(sleep, { 4: '...KKK....KKKK...KK.KK....', 5: '..KKWWK.KKKKKKKK.KWKKKK...' }),
  awake,
  wag: redraw(awake, {
    2: '.KKK.............KWKKK....',
    3: 'KKWWK...........KKKKWKK...',
    4: 'KW.KK...........KKKKEKK...',
    5: '...KK....KKKKKKSSKKKKWWWN.',
  }),
  blink: redraw(awake, { 4: '..KKWWK.........KKKLLKK...' }),
  // Gallop: stretch, land, gather, push.
  run1: [
    '..................K..K....',
    '..................KK.KK...',
    '..................KWKKK...',
    '..KKK............KKKKWKK..',
    '.KKWWK..SS.......KKKKEKK..',
    '.KW..K.SSSSKKKKKSSKKKKWWWN',
    '.KK.KKKKKKSSSSSSSSKWWWWW..',
    '...KKKKKKKKKKKKKSSSSWWWW..',
    '...KKKKKKKKKKKKKKSsS......',
    '..KKKKKDDDKKKKKKKKKK......',
    '.KKKKD...WWWWW..KKKKKK....',
    'KKK................KKKKW..',
    'WW....................WW..',
  ],
  run2: [
    '..........................',
    '..................K..K....',
    '..................KK.KK...',
    '..KKK.............KWKKK...',
    '.KKWWK...........KKKKWKK..',
    '.KW..K..SS.KKKKK.KKKKEKK..',
    '.KK.KKKSSSSSSKKKSSKKKKWWWN',
    '...KKKKKKKSSSSSSSSKWWWWW..',
    '...KKKKKKKKKKKKKSSSSWWWW..',
    '...KKKKDDKKKKKKKKSsS......',
    '....KKKDDWWWWWKKDKK.......',
    '....DDKK.....DD.KK........',
    '......WW....WW..WW........',
  ],
  run3: [
    '..........................',
    '..................K..K....',
    '...KK.............KK.KK...',
    '..KKWK............KWKKK...',
    '..KW.K....KKKKKK.KKKKWKK..',
    '..KK.K.SSKKKKKKK.KKKKEKK..',
    '....KKSSSSSKKKKKSSKKKKWWWN',
    '....KKKKKSSSSSSSSSKWWWWW..',
    '....KKKKKKKKKKKKSSSSWWWW..',
    '....KKKDDKKKKKKKKSsS......',
    '.....KKKDDDWWKKKDK........',
    '.......KKKKKDDKKD.........',
    '.........WWWWWW...........',
  ],
  run4: [
    '..........................',
    '..................K..K....',
    '..................KK.KK...',
    '..KKK.............KWKKK...',
    '.KKWWK..SSS......KKKKWKK..',
    '.KW..K.SSSSSKKKK.KKKKEKK..',
    '.KK.KKKKKKSSSKKKSSKKKKWWWN',
    '...KKKKKKKKSSSSSSSKWWWWW..',
    '...KKKKKKKKKKKKKSSSSWWWW..',
    '...KKKKDDKKKKKKKKSsS......',
    '...KKKKD.WWWWWKKKKKK......',
    '..KKKDD.........DDKKK.....',
    '..WWWW............WWW.....',
  ],
  belly1: belly,
  belly2: redraw(belly, {
    1: '....WW......WW............',
    2: '....KK....WWKK....WW......',
    3: '.....DKK..KK.DKK..KK......',
    4: '......DKKKKK..DKKKKK......',
    8: '.KKKKBBBBBBBBBBKSSKKKWWWW.',
    9: '.KWWKKKKKKKKKKKSSsKKLLKKK.',
    10: '.KWKDKKKKKKKKKDSsKKKKKKK..',
  }),
} satisfies Record<string, Rows>;

export type Pose = keyof typeof POSES;

/** Doubles the resolution without blur: each corner follows its neighbors. */
function refine(rows: Rows): Rows {
  const at = (x: number, y: number) => rows[y]?.[x] ?? '.';
  const big = rows.flatMap((row, y) => {
    let top = '';
    let bottom = '';
    [...row].forEach((pixel, x) => {
      const up = at(x, y - 1);
      const down = at(x, y + 1);
      const left = at(x - 1, y);
      const right = at(x + 1, y);
      top += left === up && left !== down && up !== right ? up : pixel;
      top += up === right && up !== left && right !== down ? right : pixel;
      bottom += down === left && down !== right && left !== up ? left : pixel;
      bottom += right === down && right !== up && down !== left ? down : pixel;
    });
    return [top, bottom];
  });
  const eye = big.findIndex((row) => row.includes('E'));
  const withEye = big.map((row, y) => {
    if (eye < 0) return row;
    if (y === eye) return row.replace(/E+/, 'EP');
    return y === eye + 1 ? row.replace(/E+/, 'PP') : row;
  });
  return withEye.map((row, y) =>
    [...row]
      .map((pixel, x) => (pixel === 'K' && (withEye[y - 1]?.[x] ?? '.') === '.' ? 'H' : pixel))
      .join(''),
  );
}

export const DOG = Object.entries(POSES).map(([pose, rows]) => ({ pose: pose as Pose, rows: refine(rows) }));
export const DOG_PALETTE = FUR;

export const BALL: Rows = [
  '...OOOO...',
  '.OLLOOOOO.',
  '.OLOOOOOO.',
  'OLOOOOOOOo',
  'OOOOOOOOOo',
  'OOOOOOOOoo',
  'OOOOOOOOoo',
  '.OOOOOooo.',
  '.OOOoooo..',
  '...oooo...',
];
export const BALL_PALETTE: Palette = { O: 'var(--color-accent)', L: '#ffd0aa', o: '#c94f10' };

export const HEART: Rows = ['.XX.XX.', 'XLXXXXX', 'XXXXXXX', '.XXXXX.', '..XXX..', '...X...'];
export const HEART_PALETTE: Palette = { X: '#ff5a5f', L: '#ffc2c0' };
