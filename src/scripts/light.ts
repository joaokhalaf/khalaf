import { hexToRgb, mix, type Rgb } from './color';
import { clamp, lerp } from './math';

export const INKS = [
  'skyTop',
  'skyMid',
  'skyLow',
  'sun',
  'amb',
  'key',
  'fog',
  'cloudHi',
  'cloudLo',
  'seaLo',
  'seaHi',
  'leafHi',
  'leafMid',
  'leafLo',
  'grassHi',
  'grassLo',
  'pine',
  'hill',
  'lamp',
] as const;
export const DIALS = [
  'sunX',
  'sunY',
  'sunR',
  'leaf',
  'snow',
  'cumulus',
  'cirrus',
  'lit',
  'stars',
  'haze',
] as const;
const PAGE = ['bg', 'ink', 'text', 'mid'] as const;

/** Light of a moment of the year. The painting and the page read the same one. */
export interface Mood {
  inks: Record<(typeof INKS)[number], Rgb>;
  dials: Record<(typeof DIALS)[number], number>;
  page: Record<(typeof PAGE)[number], Rgb>;
}

type Seasons = readonly [spring: Mood, summer: Mood, autumn: Mood, winter: Mood];

function record<K extends string, V>(keys: readonly K[], values: readonly V[]): Record<K, V> {
  if (keys.length !== values.length) throw new Error(`Expected ${keys.length} values, got ${values.length}`);
  return Object.fromEntries(keys.map((key, i) => [key, values[i]])) as Record<K, V>;
}

const colors = <K extends string>(keys: readonly K[], list: string) =>
  record(keys, list.split(' ').map(hexToRgb));

const season = (inks: string, dials: readonly number[], page: string): Mood => ({
  inks: colors(INKS, inks),
  dials: record(DIALS, dials),
  page: colors(PAGE, page),
});

const DAY: Seasons = [
  season(
    '#86bfdc #c6e2e8 #fde0d2 #fff6df #9c97b4 #8f7a62 #f2d8d8 #ffffff #dccfe2 #7db3c8 #e9f1ee #ffe9ea #f6aebf #cb6d8c #b5c56a #5d8c5f #5f8f6d #a9b5d3 #ffd98a',
    [0.5, 66, 11, 1, 0, 0.25, 0.5, 0.05, 0, 0.5],
    '#f8f5f2 #1c1a1c #57525a #6d6770',
  ),
  season(
    '#1f78c8 #4fa8e2 #c4ecf3 #fffbe6 #94a8c8 #a09870 #b4dcea #ffffff #9cc2e6 #1f7bb2 #86dfe4 #bfdd5c #5da04a #286650 #93c750 #2d7f52 #357f58 #7fa6d2 #ffd98a',
    [0.4, 124, 10, 1, 0, 1, 0.15, 0.05, 0, 0.38],
    '#f3f7f4 #14201f #4a5656 #5f6c6c',
  ),
  season(
    '#5f70aa #ee9a7c #ffd382 #ff7236 #9a7288 #c08048 #f4ab84 #ffd3a0 #b26c8c #84648f #ffc67e #ffbe4c #e9632d #9c2e33 #dfa943 #8d5b3e #6f7550 #a5779a #ffcf74',
    [0.2, 19, 19, 0.96, 0, 0.3, 0.9, 0.38, 0, 0.55],
    '#faf4ea #211713 #5f5148 #75655a',
  ),
  season(
    '#3d5188 #8698c6 #f2cdc8 #fff4e6 #8f9cc6 #57546a #bcc4de #eef0f8 #93a0c6 #4c6697 #c8d2e6 #c99a72 #94644e #5f4247 #c4c0b4 #858494 #5d7480 #9aa8cc #ffc766',
    [0.62, 82, 9, 0.07, 1, 0.2, 0.75, 0.9, 0.12, 0.6],
    '#f1f4f9 #171b26 #4e5567 #626a7e',
  ),
];
const NIGHT: Seasons = [
  season(
    '#0e1430 #232c5c #6a5486 #fff3df #56608f #3a3350 #433f70 #8d86b4 #3a3a68 #1b2450 #8c84b4 #f7c5d4 #b0708f #5d3c63 #5f7f62 #24403f #24454a #39406e #ffc46a',
    [0.5, 88, 12, 1, 0, 0.2, 0.4, 0.85, 0.9, 0.5],
    '#0c0d16 #efedf4 #aeabbb #8f8c9e',
  ),
  season(
    '#07162f #0f3457 #2c6f86 #fff8e2 #4a6c92 #2c3a48 #1f4a66 #6fa0bc #1d4666 #0b2c4c #62b4c0 #8fbf62 #3c7550 #173f3c #4f8c54 #163b38 #17403f #234e74 #ffcf74',
    [0.34, 108, 11, 1, 0, 0.55, 0.2, 0.9, 1, 0.4],
    '#091014 #ecf2f1 #a5b1b2 #869496',
  ),
  season(
    '#170f2b #4a2748 #b0584c #ffd9a0 #7a5470 #583430 #63365a #c2706a #4b2a52 #2e1c40 #d98a5e #ffa648 #c24a2c #63202f #9a6a38 #3c2630 #3a3a3c #503664 #ffbe5e',
    [0.2, 44, 17, 0.96, 0, 0.3, 0.8, 0.95, 0.6, 0.55],
    '#120d11 #f5eeea #b9aca9 #9b8d8b',
  ),
  season(
    '#0a1029 #1e2c58 #56689c #f6f6ff #6a7cb4 #2c3048 #3a4878 #8494c2 #2c3866 #16224a #8a9cc8 #9a7a6a #664a4c #382a38 #6e7896 #3a4468 #2c3e58 #465688 #ffc766',
    [0.62, 92, 13, 0.07, 1, 0.2, 0.5, 1, 1, 0.55],
    '#0a0c14 #eef1f8 #a7afc2 #8891a6',
  ),
];

const blend = <K extends string, V>(a: Record<K, V>, b: Record<K, V>, how: (from: V, to: V) => V) =>
  Object.fromEntries((Object.keys(a) as K[]).map((key) => [key, how(a[key], b[key])])) as Record<K, V>;

/** `time` goes from 0, spring, to 3, winter. */
export function light(time: number, dark: boolean): Mood {
  const [spring, summer, autumn, winter] = dark ? NIGHT : DAY;
  const [from, to, start] =
    time < 1 ? [spring, summer, 0] : time < 2 ? [summer, autumn, 1] : [autumn, winter, 2];
  const share = clamp(time - start);
  const color = (a: Rgb, b: Rgb) => mix(a, b, share);
  return {
    inks: blend(from.inks, to.inks, color),
    dials: blend(from.dials, to.dials, (a, b) => lerp(a, b, share)),
    page: blend(from.page, to.page, color),
  };
}
