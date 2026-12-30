import { hexToRgb, type Rgb } from '../color';
import { clamp, hash, noise } from '../math';

/** Rows below the edge of the street, for the road and the grass. */
export const DEEP = 54;
export const ROWS = DEEP + 178;
export const HORIZON = 47;

// The shader gives window, leaf, grass, pine, hill and lamp a color of their own.
const MATERIALS = {
  window: '#8fa3b8',
  leaf: '#8fa3b8',
  grass: '#8fa3b8',
  pine: '#8fa3b8',
  hill: '#8fa3b8',
  lamp: '#8fa3b8',
  cream: '#f7ead2',
  white: '#f4f1ea',
  wood: '#a9795a',
  blue: '#b7ccd0',
  ochre: '#e2b27a',
  terra: '#c8603f',
  teal: '#3f7480',
  slate: '#62647f',
  brown: '#7c5348',
  navy: '#3f4c78',
  trunk: '#5b4048',
  stone: '#aaa3a0',
  road: '#dcccb9',
  pole: '#8b7d80',
  red: '#ec5a2c',
  ink: '#352a40',
  orange: '#ff7020',
  wire: '#4b3d55',
} as const;

export type Material = keyof typeof MATERIALS;

/** Zero is empty, so materials count from one. */
export const MATERIAL_ID = Object.fromEntries(
  Object.keys(MATERIALS).map((name, i) => [name, i + 1]),
) as Record<Material, number>;
export const ALBEDO: readonly Rgb[] = [[0, 0, 0], ...Object.values(MATERIALS).map(hexToRgb)];

/**
 * One plane of the landscape, as an RGBA8UI texture: material, shade, a random byte and exposure to snow.
 * It holds no color. The shader lights it, so one drawing serves every season and hour.
 */
export class Layer {
  readonly width: number;
  readonly data: Uint8Array;

  constructor(width: number) {
    this.width = Math.ceil(width);
    this.data = new Uint8Array(this.width * ROWS * 4);
  }

  /** `y` grows upwards from the edge of the street. */
  dot(x: number, y: number, material: Material, shade = 0.7, random = 128) {
    const column = Math.round(x);
    const row = Math.round(y) + DEEP;
    if (column < 0 || column >= this.width || row < 0 || row >= ROWS) return;
    const i = (row * this.width + column) * 4;
    this.data[i] = MATERIAL_ID[material];
    this.data[i + 1] = clamp(shade) * 255;
    this.data[i + 2] = random;
    this.data[i + 3] = 0;
  }

  box(
    x: number,
    y: number,
    width: number,
    height: number,
    material: Material,
    shade?: number,
    random?: number,
  ) {
    for (let j = 0; j < height; j++) {
      for (let i = 0; i < width; i++) this.dot(x + i, y + j, material, shade, random);
    }
  }

  line(x0: number, y0: number, x1: number, y1: number, material: Material, shade: number) {
    const steps = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))) || 1;
    for (let i = 0; i <= steps; i++) {
      this.dot(x0 + ((x1 - x0) * i) / steps, y0 + ((y1 - y0) * i) / steps, material, shade);
    }
  }

  /** Marks the three top dots of whatever is under the open sky, where snow settles. */
  expose() {
    for (let x = 0; x < this.width; x++) {
      let open = 3;
      for (let y = ROWS - 1; y >= 0; y--) {
        const i = (y * this.width + x) * 4;
        if (!this.data[i]) {
          open = 3;
        } else if (open > 0 && this.data[i] !== MATERIAL_ID.wire) {
          this.data[i + 3] = open * 85;
          open--;
        }
      }
    }
  }
}

/** Center and radius. */
export type Disc = readonly [x: number, y: number, radius: number];

/** A mass of leaves or cloud: discs lit from the upper left. */
export function puff(
  layer: Layer,
  discs: readonly Disc[],
  material: Material,
  roughness: number,
  grain: number,
) {
  const x0 = Math.min(...discs.map(([x, , r]) => x - r * 1.3));
  const x1 = Math.max(...discs.map(([x, , r]) => x + r * 1.3));
  const y0 = Math.min(...discs.map(([, y, r]) => y - r * 1.3));
  const y1 = Math.max(...discs.map(([, y, r]) => y + r * 1.3));

  const left = Math.floor(x0);
  const bottom = Math.floor(y0);
  const width = Math.floor(x1) - left + 1;
  const height = Math.floor(y1) - bottom + 1;
  const edges = new Float64Array(width * height);
  const lights = new Float64Array(width * height).fill(-Infinity);
  const reach = Math.sqrt(1 + roughness * 0.75);

  // Disc by disc, because most dots of a large cloud are far from most of its discs.
  for (const [cx, cy, r] of discs) {
    const lastRow = Math.min(height - 1, Math.floor(cy + r * reach) - bottom);
    const lastColumn = Math.min(width - 1, Math.floor(cx + r * reach) - left);
    for (let row = Math.max(0, Math.ceil(cy - r * reach) - bottom); row <= lastRow; row++) {
      const y = row + bottom;
      const dy = (y - cy) / r;
      for (let column = Math.max(0, Math.ceil(cx - r * reach) - left); column <= lastColumn; column++) {
        const x = column + left;
        const dx = (x - cx) / r;
        const distance = dx * dx + dy * dy;
        if (distance >= reach * reach) continue;
        const i = row * width + column;
        // Zero is a dot not measured yet: the edge of a disc is never that close to its center.
        const edge = (edges[i] ||=
          1 + (noise(x / 3.1, y / 3.1) - 0.5) * roughness + (hash(x, y) - 0.5) * roughness * 0.5);
        if (distance < edge) lights[i] = Math.max(lights[i] ?? -Infinity, dy * 0.62 - dx * 0.34 - distance * 0.12);
      }
    }
  }

  lights.forEach((light, i) => {
    if (light === -Infinity) return;
    const x = (i % width) + left;
    const y = Math.floor(i / width) + bottom;
    const clump = noise(x / 4.3 + 40, y / 4.3);
    const shade = 0.5 + light * 0.55 + (clump - 0.5) * grain + (hash(x + 7, y) - 0.5) * grain * 0.5;
    layer.dot(x, y, material, shade, clamp(noise(x / 6 + 9, y / 6) * 0.75 + hash(y, x) * 0.25) * 255);
  });
}
