import { clamp, hash, noise, seeded } from '../math';
import { DEEP, Layer, puff, type Disc, type Material } from './layer';

/** Somewhere the dog and the ball can stand, in dots from the edge of the street. */
export type Ledge = readonly [left: number, right: number, height: number];
export type Lamp = readonly [x: number, y: number, radius: number];

export class Street {
  readonly layer: Layer;
  /** Apart from the trunks, so they can fall in winter. */
  readonly leaves: Layer;
  readonly ledges: Ledge[] = [];
  readonly lamps: Lamp[] = [];

  constructor(width: number) {
    this.layer = new Layer(width);
    this.leaves = new Layer(width);
  }
}

/** Half the width of a circle at `offset` from its center, in dots. */
const halfWidth = (squaredRadius: number, offset: number) =>
  Math.round(Math.sqrt(squaredRadius - offset * offset));

function tree({ layer, leaves }: Street, x: number, random: () => number, size: number, lean: number) {
  const tips: [number, number][] = [];
  const grow = (
    fromX: number,
    fromY: number,
    heading: number,
    length: number,
    thickness: number,
    depth: number,
  ) => {
    let angle = heading;
    let px = fromX;
    let py = fromY;
    const steps = Math.ceil(length);
    for (let i = 0; i < steps; i++) {
      angle += (random() - 0.5) * 0.16;
      px += Math.cos(angle);
      py += Math.sin(angle);
      const half = Math.max(0.5, thickness * (1 - (i / steps) * 0.4));
      for (let q = -half; q <= half; q++) {
        const shade = 0.85 - ((q + half) / (2 * half + 0.1)) * 0.7 + (hash(px * 3, py) - 0.5) * 0.2;
        for (let v = -half * 0.5; v <= half * 0.5; v++) layer.dot(px + q, py + v, 'trunk', shade);
      }
    }
    if (depth < 2) tips.push([px, py]);
    if (depth === 0) return;
    const branches = depth > 2 ? 3 : 2;
    for (let i = 0; i < branches; i++) {
      const turn = (i - (branches - 1) / 2) * (0.6 + random() * 0.22);
      grow(px, py, angle + turn, length * (0.66 + random() * 0.16), thickness * 0.58, depth - 1);
    }
  };

  for (const root of [-5, -3, 3, 5]) {
    layer.line(x + root * size * 1.3, -1, x + root * 0.3, 7 * size, 'trunk', root < 0 ? 0.7 : 0.25);
  }
  grow(x, -1, Math.PI / 2 + lean, 33 * size, 4 * size, 3);
  const crown = tips.map(([a, b]): Disc => [
    a + (random() - 0.5) * 6,
    b + random() * 4,
    (9.5 + random() * 7) * size,
  ]);
  puff(leaves, crown, 'leaf', 0.95, 0.62);
}

function torii({ layer, lamps, ledges }: Street, x: number) {
  for (const post of [7, 45]) {
    layer.box(x + post, 0, 5, 43, 'red', 0.8);
    layer.box(x + post + 3, 0, 2, 43, 'red', 0.35);
    layer.box(x + post - 1, 0, 7, 4, 'ink', 0.6);
  }
  layer.box(x + 2, 34, 53, 4, 'red', 0.75);
  layer.box(x + 2, 34, 53, 1, 'red', 0.3);
  layer.box(x + 26, 38, 5, 6, 'ink', 0.7);
  layer.box(x + 27, 39, 3, 4, 'ochre', 0.9);
  for (let i = -3; i < 60; i++) {
    const curve = Math.round((Math.abs(i - 28.5) / 31) ** 3 * 4);
    layer.box(x + i, 43 + curve, 1, 3, 'red', 0.8);
    layer.box(x + i, 46 + curve, 1, 3, 'ink', 0.7);
  }
  for (const lantern of [-15, 64]) {
    const left = x + lantern;
    layer.box(left, 0, 9, 3, 'stone', 0.7);
    layer.box(left + 3, 3, 3, 8, 'stone', 0.6);
    layer.box(left, 11, 9, 2, 'stone', 0.85);
    layer.box(left + 1, 13, 7, 5, 'stone', 0.55);
    layer.box(left + 3, 14, 3, 3, 'lamp', 1);
    layer.box(left - 1, 18, 11, 2, 'stone', 0.9);
    layer.box(left + 2, 20, 5, 2, 'stone', 0.75);
    lamps.push([left + 4, 15, 20]);
  }
  ledges.push([x - 1, x + 58, 49]);
  return 80;
}

function busStop({ layer, lamps, ledges }: Street, x: number) {
  for (const post of [3, 27, 51]) layer.box(x + post, 0, 2, 31, 'wood', 0.4);
  layer.box(x + 5, 6, 46, 18, 'wood', 0.62);
  for (let i = 5; i < 51; i += 5) layer.box(x + i, 6, 1, 18, 'wood', 0.36);
  layer.box(x + 5, 14, 46, 5, 'window', 0.8, 90);
  layer.box(x + 5, 13, 46, 1, 'wood', 0.9);
  layer.box(x + 9, 6, 34, 2, 'ochre', 0.95);
  for (const leg of [11, 39]) layer.box(x + leg, 0, 2, 6, 'wood', 0.4);
  for (let j = 0; j < 7; j++) {
    const shade = j === 6 ? 1 : j ? 0.72 - (j % 2) * 0.14 : 0.15;
    layer.box(x - 2 + j, 30 + j, 61 - j * 2, 1, 'teal', shade);
  }
  layer.box(x + 65, 0, 1, 27, 'pole', 0.7);
  for (let j = -4; j <= 4; j++) {
    const half = halfWidth(17, j);
    layer.box(x + 65 - half, 30 + j, half * 2 + 1, 1, Math.abs(j) < 2 ? 'white' : 'orange', 0.9);
  }
  lamps.push([x + 28, 26, 22]);
  layer.box(x + 25, 27, 7, 2, 'lamp', 1);
  ledges.push([x + 3, x + 53, 37]);
  return 72;
}

const CANS = ['red', 'teal', 'orange', 'ochre', 'navy'] as const;

function vendingMachines({ layer, lamps, ledges }: Street, x: number) {
  (['red', 'blue'] as const).forEach((color, k) => {
    const left = x + k * 17;
    layer.box(left, 1, 15, 29, color, 0.85);
    layer.box(left + 12, 1, 3, 29, color, 0.4);
    layer.box(left + 2, 14, 9, 13, 'lamp', 1);
    for (let j = 0; j < 3; j++) {
      for (let i = 0; i < 4; i++) {
        const can = CANS[(i + j * 2 + k) % CANS.length] ?? 'red';
        layer.box(left + 2 + i * 2 + (i > 1 ? 1 : 0), 15 + j * 4, 1, 3, can, 0.8);
      }
    }
    layer.box(left + 2, 5, 9, 3, 'ink', 0.7);
    layer.box(left, 0, 15, 1, 'ink', 0.4);
    layer.box(left, 30, 15, 1, 'white', 1);
  });
  lamps.push([x + 16, 19, 30]);
  ledges.push([x, x + 32, 31]);

  layer.box(x + 42, 8, 27, 2, 'wood', 0.95);
  layer.box(x + 42, 13, 27, 3, 'wood', 0.7);
  for (const leg of [44, 65]) {
    layer.box(x + leg, 0, 2, 8, 'ink', 0.6);
    layer.box(x + leg, 8, 1, 6, 'ink', 0.6);
  }
  return 72;
}

function teaHouse({ layer, lamps, ledges }: Street, x: number) {
  layer.box(x + 6, 0, 84, 27, 'cream', 0.82);
  layer.box(x + 72, 0, 18, 27, 'cream', 0.42);
  for (const beam of [6, 27, 50, 71, 89]) layer.box(x + beam, 0, 2, 27, 'trunk', 0.6);
  layer.box(x + 6, 0, 84, 4, 'wood', 0.4);
  for (const [left, width, random] of [
    [9, 17, 20],
    [53, 17, 60],
    [75, 13, 130],
  ] as const) {
    layer.box(x + left, 6, width, 14, 'window', 0.85, random);
    for (let q = 4; q < width; q += 5) layer.box(x + left + q, 6, 1, 14, 'trunk', 0.6);
    layer.box(x + left, 13, width, 1, 'trunk', 0.6);
  }
  layer.box(x + 30, 0, 19, 21, 'window', 0.6, 30);
  for (let i = 0; i < 4; i++) layer.box(x + 30 + i * 5, 12, 4, 9, 'orange', 0.85 - (i % 2) * 0.12);
  layer.box(x + 34, 15, 11, 2, 'cream', 1);
  for (let j = 0; j < 9; j++) {
    layer.box(x + j * 1.3, 26 + j, 96 - j * 2.6, 1, 'slate', j ? 0.74 - (j % 3 === 0 ? 0.2 : 0) : 0.1);
  }

  layer.box(x + 24, 35, 48, 13, 'cream', 0.8);
  layer.box(x + 60, 35, 12, 13, 'cream', 0.4);
  for (const left of [29, 44]) {
    layer.box(x + left, 38, 11, 7, 'window', 0.85, left * 2);
    layer.box(x + left + 5, 38, 1, 7, 'trunk', 0.6);
  }
  for (let j = 0; j < 12; j++) {
    for (let i = Math.round(j * 1.4); i < 60 - j * 1.4; i++) {
      const shade = j === 11 ? 1 : j ? (i > 42 ? 0.4 : 0.78) - (i % 4 ? 0 : 0.16) : 0.1;
      layer.dot(x + 18 + i, 47 + j, 'slate', shade);
    }
  }
  for (const lantern of [3, 92]) {
    layer.box(x + lantern, 17, 5, 8, 'lamp', 1);
    layer.box(x + lantern, 25, 5, 1, 'ink', 0.5);
    layer.box(x + lantern, 16, 5, 1, 'ink', 0.5);
    lamps.push([x + lantern + 2, 21, 24]);
  }
  ledges.push([x + 2, x + 22, 35], [x + 34, x + 62, 59]);
  return 100;
}

function truck({ layer, ledges }: Street, x: number) {
  layer.box(x + 2, 4, 58, 4, 'ink', 0.5);
  layer.box(x, 8, 38, 9, 'white', 0.82);
  layer.box(x, 8, 38, 2, 'white', 0.5);
  layer.box(x + 38, 7, 21, 13, 'white', 0.92);
  for (let j = 0; j < 9; j++) layer.box(x + 39, 20 + j, 19 - Math.round(j * 0.7), 1, 'white', 0.95);
  layer.box(x + 42, 19, 12, 7, 'window', 0.8, 255);
  layer.box(x + 57, 10, 2, 3, 'lamp', 1);
  layer.box(x + 38, 7, 1, 21, 'pole', 0.4);
  const load = Array.from({ length: 6 }, (_, i): Disc => [x + 5 + i * 5.4, 18 + (i % 2) * 2, 4.4]);
  puff(layer, load, 'pine', 0.8, 0.6);
  for (const wheel of [11, 47]) {
    for (let j = -5; j <= 5; j++) {
      const half = halfWidth(28, j);
      layer.box(x + wheel - half, 5 + j, half * 2 + 1, 1, 'ink', 0.5);
      if (Math.abs(j) < 3) layer.box(x + wheel - 1, 5 + j, 3, 1, 'stone', 0.9);
    }
  }
  ledges.push([x + 34, x + 60, 29]);
  return 66;
}

/** What stands on the street, from left to right. `at` counts in screens, and each prop returns its width. */
const PLAN: readonly (
  | { at: number; draw: (street: Street, x: number) => number }
  | { at: number; tree: { size: number; lean: number } }
)[] = [
  { at: 0.1, tree: { size: 1.34, lean: 0.1 } },
  { at: 0.6, draw: vendingMachines },
  { at: 0.97, tree: { size: 1.12, lean: -0.08 } },
  { at: 1.03, draw: busStop },
  { at: 1.32, draw: torii },
  { at: 1.52, tree: { size: 1.2, lean: 0.1 } },
  { at: 1.6, draw: teaHouse },
  { at: 1.84, draw: truck },
  { at: 2.0, tree: { size: 1.3, lean: -0.1 } },
];

/** Height of each wire on the poles, its side and how far it sags. */
const WIRES = [
  [-9, 121, 20],
  [9, 121, 26],
  [-6, 111, 17],
  [6, 111, 24],
  [0, 92, 30],
] as const;

function drawPoles({ layer, lamps }: Street, width: number, view: number, scale: number) {
  const gap = 268 * Math.max(0.8, scale);
  const poles: number[] = [];
  for (let x = (view * 0.37) % gap; x < width + 260; x += gap) poles.push(Math.round(x));

  let previous = Math.round((poles[0] ?? 0) - gap);
  for (const x of poles) {
    const length = x - previous;
    for (const [side, height, sag] of WIRES) {
      for (let q = 0; q <= length; q++) {
        const u = q / length;
        layer.dot(previous + side + q, height - 4 * u * (1 - u) * sag, 'wire', 0.5);
      }
    }
    previous = x;
  }

  for (const x of poles) {
    layer.box(x - 1, 0, 3, 127, 'pole', 0.8);
    layer.box(x + 1, 0, 1, 127, 'pole', 0.35);
    layer.box(x - 12, 119, 25, 2, 'pole', 0.55);
    layer.box(x - 9, 109, 19, 2, 'pole', 0.55);
    for (const side of [-9, 9]) layer.box(x + side - 1, 121, 2, 2, 'white', 1);
    for (const side of [-6, 6]) layer.box(x + side - 1, 111, 2, 2, 'white', 1);
    layer.box(x + 4, 94, 7, 11, 'stone', 0.75);
    layer.box(x + 9, 94, 2, 11, 'stone', 0.35);
    layer.box(x + 2, 99, 2, 1, 'ink', 0.5);
    layer.box(x - 12, 77, 11, 1, 'pole', 0.6);
    layer.box(x - 15, 75, 6, 2, 'lamp', 1);
    lamps.push([x - 12, 73, 34]);
    layer.box(x - 2, 12, 5, 9, 'orange', 0.85);
    layer.box(x - 2, 15, 5, 2, 'white', 0.9);
  }
}

function drawRail(layer: Layer, from: number, to: number) {
  for (let x = from; x < to; x++) {
    layer.dot(x, 13, 'white', 1);
    layer.dot(x, 12, 'white', 0.6);
    layer.dot(x, 8, 'white', 0.9);
    if ((x - from) % 21 === 0) layer.box(x, 4, 2, 10, 'white', 0.75);
  }
}

/** Material of the ground below the edge of the street, or null where the grass gives way to the page. */
function ground(x: number, y: number): { material: Material; shade: number; random?: number } | null {
  if (y > -8) {
    const shade = 0.84 + (noise(x / 9, y / 2) - 0.5) * 0.22 - (hash(x, y) > 0.985 ? 0.3 : 0);
    return { material: 'road', shade: y > -2 ? 0.5 : shade };
  }
  if (y > -10) return { material: 'stone', shade: y > -9 ? 0.9 : 0.66 };
  const t = (-y - 10) / (DEEP - 10);
  const wave = noise(x / 38, 4) * 0.42 - 0.16 + noise(x / 9, 6) * 0.16;
  const thinning = (1 - t) ** 1.7 * 1.12 + wave * (1 - t);
  if (hash(x, y) * 0.55 + noise(x / 2.2, y / 1.4) * 0.45 > thinning) return null;
  return {
    material: 'grass',
    shade: noise(x / 5, y / 2) * 0.75 + hash(y, x) * 0.35 - t * 0.1,
    random: hash(x + 5, y) * 255,
  };
}

function drawGround(layer: Layer, width: number) {
  for (let x = 0; x < width; x++) {
    for (let y = -DEEP; y < 0; y++) {
      const dot = ground(x, y);
      if (dot) layer.dot(x, y, dot.material, dot.shade, dot.random);
    }
  }
  for (let x = 0; x < width; x++) {
    if (noise(x / 6, 9) <= 0.52) continue;
    const height = 1 + Math.floor(hash(x, 2) * 4);
    const base = hash(x, 5) > 0.5 ? -10 : -9;
    for (let j = 0; j < height; j++) layer.dot(x, base + j, 'grass', 0.45 + j * 0.12, 40);
  }
}

export function drawStreet(width: number, view: number): Street {
  const street = new Street(width);
  const { layer } = street;
  const random = seeded(7);
  const scale = clamp(view / 720, 0.5, 1.35);

  drawPoles(street, width, view, scale);
  for (let x = 0; x < width; x++) {
    layer.box(x, 0, 1, 3, 'stone', x % 14 === 0 ? 0.37 : 0.62);
    layer.dot(x, 3, 'stone', 0.95);
  }

  let end = 0;
  for (const item of PLAN) {
    if ('tree' in item) {
      const left = item.at > 0.5 ? end + 26 : 0;
      const x = Math.max(Math.round(Math.max(item.at * view, 0)), left);
      tree(street, x, random, item.tree.size * clamp(scale, 0.74, 1), item.tree.lean);
      end = Math.max(end, x + 12);
      continue;
    }
    const x = Math.round(Math.max(item.at * view, end + 8));
    if (x > end + 20) drawRail(layer, end, x - 8);
    end = x + item.draw(street, x);
  }
  drawRail(layer, end + 8, width);
  drawGround(layer, width);
  layer.expose();
  return street;
}
