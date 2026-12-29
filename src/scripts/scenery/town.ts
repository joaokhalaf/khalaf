import { clamp, noise, pick, seeded, type Filled } from '../math';
import { HORIZON, Layer, puff, type Disc, type Material } from './layer';

type Random = () => number;

const ROOFS: Filled<Material> = ['terra', 'teal', 'slate', 'brown', 'navy', 'slate', 'terra'];
const WALLS: Filled<Material> = ['cream', 'white', 'ochre', 'blue', 'cream', 'wood'];
const BLOCK_WALLS: Filled<Material> = ['white', 'cream', 'blue', 'white'];

const bump = (x: number, center: number, width: number) => Math.exp(-(((x - center) / width) ** 2));

function cottage(layer: Layer, x: number, y: number, scale: number, random: Random) {
  const width = Math.round((10 + random() * 8) * scale);
  const height = Math.round((4 + random() * 4) * scale);
  const slope = Math.round((3 + random() * 2.5) * scale);
  const roof = pick(ROOFS, random);
  const wall = pick(WALLS, random);
  const side = Math.round(width * 0.3);
  const front = width - side;
  const pane = Math.max(1, Math.round(scale));

  layer.box(x, y - 4, front, height + 4, wall, 0.82);
  layer.box(x + front, y - 4, side, height + 4, wall, 0.34);
  layer.box(x, y + height - 1, width, 1, 'ink', 0.4);
  for (let i = x + 2; i < x + width - 2; i += 3 + pane) {
    const sill = y + 1 + (height > 6 ? 1 : 0);
    const shade = i > x + front ? 0.4 : 0.8;
    layer.box(i, sill, 1 + pane, Math.max(2, Math.round(height * 0.42)), 'window', shade, random() * 255);
  }

  if (random() > 0.4) {
    for (let j = 0; j < slope; j++) {
      const inset = Math.round(j * 0.9);
      for (let i = inset - 1; i < width + 1 - inset * 0.5; i++) {
        const shade = j === slope - 1 ? 1 : (i > front ? 0.36 : 0.72) - (i % 3 ? 0 : 0.12);
        layer.dot(x + i, y + height + j, roof, shade);
      }
    }
    return;
  }

  for (let j = 0; j < front / 2; j++) {
    const level = y + height + j * 0.8;
    for (let i = j; i < front - j; i++) layer.dot(x + i, level, wall, 0.8);
    layer.dot(x + j, level, roof, 1);
    layer.dot(x + front - j, level, roof, 0.6);
    for (let i = front - j; i < width + 1 - j * 0.8; i++) layer.dot(x + i, level, roof, 0.42);
  }
}

function block(layer: Layer, x: number, y: number, scale: number, random: Random) {
  const width = Math.round((9 + random() * 7) * scale);
  const height = Math.round((14 + random() * 13) * scale);
  const wall = pick(BLOCK_WALLS, random);
  const side = Math.round(width * 0.32);
  const front = width - side;

  layer.box(x, y - 4, front, height + 4, wall, 0.84);
  layer.box(x + front, y - 4, side, height + 4, wall, 0.36);
  layer.box(x, y + height, width, 1, 'white', 1);
  for (let j = y + 2; j < y + height - 2; j += 4) {
    for (let i = x + 1; i < x + width - 2; i += 3) {
      layer.box(i, j, 2, 2, 'window', i > x + front ? 0.4 : 0.8, random() * 255);
    }
    layer.box(x, j - 1, front, 1, wall, 0.6);
  }
  if (random() > 0.4) {
    layer.box(x + 2, y + height + 1, 3, 3, 'stone', 0.7);
    layer.box(x + width - 3, y + height + 1, 1, 6, 'pole', 0.4);
  }
}

/** The mountain and the islands on the horizon. */
export function drawMountain(width: number, view: number): Layer {
  const layer = new Layer(width);
  const peak = view * 0.73;
  for (let x = 0; x < layer.width; x++) {
    const distance = Math.abs(x - peak);
    const crater = clamp(1 - Math.max(0, 7 - distance) / 60);
    const cone = 92 * Math.exp(-distance / (view * 0.13 + 34)) * crater - 9;
    const ridge = noise(x / 9, 3) * 5 + noise(x / 31, 8) * 12;
    const back = Math.max(cone + noise(x / 5, 1) * 3, 0);
    const rise = 0.6 + bump(x, view * 0.1, view * 0.2) * 1.3 + bump(x, view * 1.05, view * 0.16);
    const front = 5 + ridge * rise;
    const lit = x < peak;
    for (let y = 0; y < Math.max(back, front); y++) {
      if (y < front) {
        layer.dot(x, HORIZON + y, 'hill', 0.3 + (noise(x / 4, y / 3) - 0.5) * 0.3, 255);
        continue;
      }
      const gully = (noise((x + (lit ? y : -y) * 0.55) / 3.4, y / 22) - 0.5) * 0.5;
      const snowcap = clamp((y - 40 + noise(x / 4, 5) * 22) / 40) * 200;
      layer.dot(x, HORIZON + y, 'hill', (lit ? 0.78 : 0.34) + gully, snowcap);
    }
  }
  return layer;
}

/** The town goes down the hills to the bay. The gap in the middle shows the sea. */
export function drawTown(width: number, view: number): Layer {
  const layer = new Layer(width);
  const random = seeded(19);
  const hills = (x: number) =>
    9 +
    88 * bump(x, -view * 0.04, view * 0.25) +
    64 * bump(x, view * 0.98, view * 0.19) +
    74 * bump(x, view * 1.42, view * 0.2) +
    noise(x / 17, 2) * 7;

  for (let x = 0; x < layer.width; x++) {
    for (let y = -6; y < hills(x) - 2; y++) layer.dot(x, y, 'pine', 0.25 + noise(x / 5, y / 4) * 0.5, 255);
  }

  const terraces = 13;
  for (let k = 0; k <= terraces; k++) {
    const depth = k / terraces;
    const scale = 0.62 + depth * 0.85;
    for (let x = -14 + random() * 8; x < layer.width;) {
      const level = hills(x) * (1 - depth);
      const y = level * 0.97 + 1 + (noise(x / 8, k) - 0.5) * 5;
      if (level < 5 && k < terraces - 3) {
        x += 10;
        continue;
      }
      const roll = random();
      if (roll < 0.3) {
        const spread = 5 + random() * 9 * scale;
        const from = x;
        const discs = Array.from({ length: 4 }, (): Disc => [
          from + random() * spread,
          y + random() * 4 * scale,
          (2.6 + random() * 2.6) * scale,
        ]);
        puff(layer, discs, roll < 0.15 ? 'leaf' : 'pine', 0.7, 0.5);
        x += spread * 0.8;
      } else if (roll < 0.39 && k > 2) {
        block(layer, Math.round(x), Math.round(y), scale * 0.9, random);
        x += 13 * scale;
      } else {
        cottage(layer, Math.round(x), Math.round(y), scale, random);
        x += (12 + random() * 6) * scale;
      }
    }
  }
  return layer;
}

/** Summer cumulus: large towers and low banks, side by side. */
export function drawClouds(width: number): Layer {
  const layer = new Layer(width);
  const random = seeded(5);
  for (let x = 0, i = 0; x < width; i++) {
    const tower = i % 2 === 0;
    const spread = tower ? 230 : 110;
    const height = tower ? 128 : 40;
    const center = x + spread / 2;
    const discs: Disc[] = [];
    for (let n = 0; n < spread / 3.2; n++) {
      const u = random() * 2 - 1;
      const cap = height * (1 - Math.abs(u) ** 1.8) * (0.62 + 0.38 * noise(u * 3 + center, 2));
      const y = random() * cap;
      const radius = 6 + random() * 8 * (1 - (y / height) * 0.3) + height * 0.05;
      discs.push([center + ((u * spread) / 2) * (1 - (y / height) * 0.45), HORIZON - 4 + y, radius]);
    }
    puff(layer, discs, 'white', 0.34, 0.32);
    x += spread * 0.9 + 24 + random() * 40;
  }
  return layer;
}
