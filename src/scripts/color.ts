import { lerp } from './math';

/** Channels from 0 to 1. */
export type Rgb = readonly [number, number, number];

const channel = (hex: string, at: number) => parseInt(hex.slice(at, at + 2), 16) / 255;
export const hexToRgb = (hex: string): Rgb => [channel(hex, 1), channel(hex, 3), channel(hex, 5)];

export const mix = (a: Rgb, b: Rgb, share: number): Rgb => [
  lerp(a[0], b[0], share),
  lerp(a[1], b[1], share),
  lerp(a[2], b[2], share),
];

export const css = (color: Rgb, alpha = 1) =>
  `rgb(${color.map((v) => Math.round(v * 255)).join(' ')} / ${alpha})`;
