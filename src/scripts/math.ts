export const clamp = (value: number, min = 0, max = 1) => Math.max(min, Math.min(max, value));
export const lerp = (from: number, to: number, share: number) => from + (to - from) * share;
export const between = (min: number, max: number) => min + Math.random() * (max - min);

export type Filled<T> = readonly [T, ...T[]];
export const pick = <T>(items: Filled<T>, random = Math.random) =>
  items[Math.floor(random() * items.length)] ?? items[0];

/** Seeded generator, so the city is the same on every visit. */
export function seeded(seed: number) {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hash(x: number, y: number) {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

const soften = (t: number) => t * t * (3 - 2 * t);

/** Value noise, from 0 to 1. */
export function noise(x: number, y: number) {
  const i = Math.floor(x);
  const j = Math.floor(y);
  const u = soften(x - i);
  const v = soften(y - j);
  const a = hash(i, j);
  const b = hash(i + 1, j);
  const c = hash(i, j + 1);
  const d = hash(i + 1, j + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
