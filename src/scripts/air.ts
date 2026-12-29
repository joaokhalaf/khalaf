import { css, type Rgb } from './color';
import { context2d } from './dom';
import { between, clamp, pick, type Filled } from './math';

const PINK: Filled<string> = ['#f7a9bd', '#ffd3dc', '#e8849f', '#fbc0cd'];
const RED: Filled<string> = ['#e8622e', '#f6a03c', '#b93a33', '#ffc355'];
const SPRING_FLOWERS: Filled<string> = ['#ff7020', ...PINK];
const SUMMER_FLOWERS: Filled<string> = ['#ffe08a', '#fff', '#ff7020', '#8fc7ff'];
const FIREWORKS: Filled<string> = ['#ff9a5a', '#ffd97a', '#ff8fb0', '#8fd8ff', '#c9a4ff'];

type Dots = readonly (readonly [x: number, y: number])[];
/** Dots of each turn of a falling petal or leaf. */
const PETAL: readonly Dots[] = [
  [
    [0, 0],
    [1, 0],
  ],
  [
    [0, 0],
    [0, 1],
  ],
  [
    [0, 0],
    [1, 1],
    [1, 0],
  ],
  [[0, 0]],
];
const LEAF: readonly Dots[] = [
  [
    [1, 0],
    [0, 1],
    [1, 1],
    [2, 1],
    [1, 2],
  ],
  [
    [0, 0],
    [1, 0],
    [1, 1],
    [2, 1],
  ],
  [
    [1, 0],
    [1, 1],
    [0, 1],
    [2, 2],
  ],
  [
    [0, 1],
    [1, 1],
    [2, 1],
  ],
];
const CROSS: Dots = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
];

/** Extra canvas on both sides, so nothing is born or dies in sight. */
const MARGIN = 56;
/** How far the air falls below the strip. */
const BELOW = 90;
const MAX_MARKS = 90;
const GOLDEN_ANGLE = 2.39996;

type Kind = 'petal' | 'mote' | 'leaf' | 'snow';

const FALL: Record<Kind, number> = { petal: 13, leaf: 15, snow: 15, mote: 0 };

interface Bit {
  kind: Kind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Closeness: near bits are larger and faster. */
  z: number;
  age: number;
  color: string;
  shown: boolean;
  /** Kicked up by the dog: it falls once and is not born again. */
  once: boolean;
}

type Mark = { x: number; y: number; born: number; life: number } & (
  { kind: 'paw' | 'puff' } | { kind: 'flower'; color: string; turn: number }
);

interface Firework {
  x: number;
  from: number;
  to: number;
  color: string;
  count: number;
  speed: number;
  /** Seconds since launch, then since the burst. */
  age: number;
  burst: boolean;
}

export interface Weather {
  /** From 0, spring, to 3, winter. */
  season: number;
  dark: boolean;
  snow: Rgb;
}

const kindFor = (season: number): Kind => {
  if (season < 0.5 + Math.random() * 0.3) return 'petal';
  if (season < 1.5 + Math.random() * 0.2) return 'mote';
  return season < 2.45 + Math.random() * 0.3 ? 'leaf' : 'snow';
};

const isMoteSeason = (season: number) => season > 0.6 && season < 1.6;

/** Petals, fireflies, leaves and snow, the wind of the pointer and the marks left on the grass. */
export function createAir(canvas: HTMLCanvasElement) {
  const context = context2d(canvas);
  const wind = { x: 0, y: 0, px: 0, py: 0 };
  let width = 0;
  let height = 0;
  let floor = 0;
  let bits: Bit[] = [];
  let marks: Mark[] = [];
  let fireworks: Firework[] = [];
  let nextFirework = 0;

  const dot = (x: number, y: number, w = 1, h = w) => context.fillRect(x, y, w, h);

  const born = (season: number, anywhere: boolean): Bit => {
    const kind = kindFor(season);
    const falls = kind === 'petal' || kind === 'leaf';
    let y = anywhere ? Math.random() * height : -between(4, 24);
    if (kind === 'mote') y = floor - 6 - Math.random() * floor * 0.3;
    return {
      kind,
      x: between(-MARGIN, width + MARGIN),
      y,
      vx: 0,
      vy: 0,
      z: between(0.5, 1.2),
      age: between(0, 9),
      color: kind === 'petal' ? pick(PINK) : pick(RED),
      shown: !falls || Math.random() < 0.8,
      once: false,
    };
  };

  const drawMark = (mark: Mark, now: number, { dark, snow }: Weather) => {
    const age = now - mark.born;
    const left = mark.life - age;
    if (left <= 0) return;
    const x = Math.round(mark.x);
    if (mark.kind === 'flower') {
      context.fillStyle = mark.color;
      CROSS.forEach(([dx, dy], i) => {
        const order = (i + mark.turn) % CROSS.length;
        if (age > order * 0.05 && left > (3 - order) * 0.18) dot(x + dx, mark.y + dy);
      });
      context.fillStyle = mark.color === '#fff' ? '#ffc355' : '#fff4d8';
      dot(x, mark.y);
      if (age > 0.12) {
        context.fillStyle = '#4f8a52';
        dot(x, mark.y + 2, 1, 2);
      }
      return;
    }
    if (mark.kind === 'paw') {
      context.globalAlpha = Math.min(1, left / 2) * 0.55;
      context.fillStyle = dark ? '#1c264c' : '#7f8cb6';
      dot(x, mark.y, 2, 1);
    } else {
      context.globalAlpha = left;
      context.fillStyle = css(snow);
      for (let i = 0; i < 4; i++) {
        dot(x + Math.round((i - 1.5) * (1 + age * 5)), mark.y - Math.round(age * 9 * ((i % 2) + 0.5)));
      }
    }
    context.globalAlpha = 1;
  };

  const move = (bit: Bit, dt: number, now: number, shift: number) => {
    const gust = Math.sin(now * 0.31) * 4 + Math.sin(now * 0.13 + 1) * 5;
    const drift: Record<Kind, number> = {
      petal: gust - 9,
      leaf: gust * 1.3 - 7,
      snow: gust * 0.7 - 3,
      mote: 0,
    };
    const near = Math.exp(-((bit.x - wind.px) ** 2 + (bit.y - wind.py) ** 2) / 3600);
    const follow = 1 - Math.exp(-dt * 2.4);
    bit.age += dt;
    if (bit.kind === 'mote') {
      bit.vx += (Math.sin(bit.age * 0.9 + bit.z * 30) * 7 - bit.vx) * follow;
      bit.vy += (Math.cos(bit.age * 0.7 + bit.z * 50) * 5 - bit.vy) * follow;
    } else {
      bit.vx += (drift[bit.kind] + Math.sin(bit.age * 2.1 + bit.z * 9) * 7 - bit.vx) * follow;
      bit.vy += (FALL[bit.kind] * bit.z + Math.cos(bit.age * 2.6) * 4 - bit.vy) * follow;
    }
    bit.vx += wind.x * near * dt * 16;
    bit.vy += wind.y * near * dt * 16;
    bit.x += bit.vx * dt - shift * bit.z * 0.9;
    bit.y += bit.vy * dt;
    if (bit.x < -MARGIN) bit.x += width + MARGIN * 2;
    else if (bit.x > width + MARGIN) bit.x -= width + MARGIN * 2;
  };

  const drawBit = (bit: Bit, { dark, snow }: Weather) => {
    if (!bit.shown) return;
    const x = Math.round(bit.x);
    const y = Math.round(bit.y);
    const big = bit.z > 0.95;
    const fade = clamp(Math.min((height - y) / 70, (Math.min(x, width - x) + MARGIN) / 60, (y + 6) / 34));
    context.globalAlpha = fade;
    if (bit.kind === 'mote') {
      const glow = Math.max(0, Math.sin(bit.age * (dark ? 1.4 : 0.8) + bit.z * 40));
      if (glow < 0.15) return;
      if (!dark) {
        context.fillStyle = '#fffbe0';
        context.globalAlpha = fade * glow * 0.8;
        dot(x, y);
        return;
      }
      context.fillStyle = '#d8ff7a';
      context.globalAlpha = fade * glow * 0.22;
      dot(x - 2, y - 1, 5, 3);
      dot(x - 1, y - 2, 3, 5);
      context.globalAlpha = glow;
      dot(x, y, big ? 2 : 1, 1);
    } else if (bit.kind === 'snow') {
      context.fillStyle = css(snow);
      dot(x, y, big ? 2 : 1);
    } else {
      context.fillStyle = bit.color;
      const turns = bit.kind === 'petal' ? PETAL : LEAF;
      for (const [dx, dy] of turns[Math.floor(bit.age * 3 * bit.z) % turns.length] ?? []) {
        if (big || bit.kind === 'petal' || (dx < 2 && dy < 2)) dot(x + dx, y + dy);
      }
    }
  };

  /** What takes the place of a bit after it moved: itself, a new one or nothing. */
  const renew = (bit: Bit, dt: number, season: number, crowded: boolean): Bit | null => {
    if (bit.once) return bit.y > floor + 9 ? null : bit;
    if (bit.y > height || (bit.kind === 'snow' && bit.y > floor + 40 * bit.z)) {
      return crowded ? null : born(season, false);
    }
    if ((bit.kind === 'mote') !== isMoteSeason(season)) {
      return Math.random() < dt * 3 ? born(season, true) : bit;
    }
    const fallsHere = bit.kind === 'petal' || bit.kind === 'leaf';
    return fallsHere && kindFor(season) !== bit.kind && Math.random() < dt * 4 ? born(season, false) : bit;
  };

  const launch = (now: number) => {
    nextFirework = now + between(1.5, 3.7);
    fireworks.push({
      x: width * between(0.2, 0.8),
      from: floor * 0.8,
      to: floor * between(0.42, 0.58),
      color: pick(FIREWORKS),
      count: Math.floor(between(46, 76)),
      speed: between(34, 56),
      age: 0,
      burst: false,
    });
  };

  const drawFirework = (firework: Firework, dt: number) => {
    firework.age += dt;
    const { x, from, to, color, count, speed, age, burst } = firework;
    if (!burst) {
      const climb = Math.min(1, age / 0.8);
      context.fillStyle = '#ffe9b0';
      dot(Math.round(x), Math.round(from + (to - from) * (1 - (1 - climb) ** 2)), 1, 3);
      if (climb === 1) Object.assign(firework, { burst: true, age: 0 });
      return;
    }
    const life = 1 - age / 1.9;
    const reach = speed * 0.8 * (1 - Math.exp(-age * 2.6));
    for (let i = 0; i < count; i++) {
      if (Math.random() > life * 1.6) continue;
      const angle = i * GOLDEN_ANGLE;
      const radius = Math.sqrt((i + 0.5) / count);
      const sx = x + Math.cos(angle) * radius * reach;
      const sy = to + Math.sin(angle) * radius * reach + age * age * 7;
      context.globalAlpha = Math.min(1, life * 2);
      context.fillStyle = radius > 0.8 ? '#fff3cf' : color;
      dot(Math.round(sx), Math.round(sy), radius > 0.55 && age < 1.1 ? 2 : 1);
      if (age < 1.1) {
        context.globalAlpha *= 0.4;
        dot(Math.round(sx - Math.cos(angle) * 2), Math.round(sy - Math.sin(angle) * 2));
      }
    }
    context.globalAlpha = 1;
  };

  return {
    resize(nextWidth: number, strip: number, ground: number) {
      width = nextWidth;
      height = strip + BELOW;
      floor = strip - ground;
      canvas.width = width + MARGIN * 2;
      canvas.height = height;
      canvas.style.left = `${-MARGIN}px`;
      context.setTransform(1, 0, 0, 1, MARGIN, 0);
      bits = [];
    },
    isGrass: (y: number) => y > floor + 4 && y < floor + 32,
    blow(x: number, y: number, dx: number, dy: number) {
      wind.px = x;
      wind.py = y;
      wind.x = clamp(wind.x + dx * 0.5, -34, 34);
      wind.y = clamp(wind.y + dy * 0.4, -20, 20);
    },
    /** Leaves a flower, a kicked leaf, a puff of snow or a paw print, depending on the season. */
    plant(atX: number, atY: number, now: number, season: number, paw = false) {
      const x = Math.round(atX);
      const y = Math.round(atY);
      if (marks.length > MAX_MARKS) marks.shift();
      if (season > 2.55) {
        if (paw) marks.push({ kind: 'paw', x, y: floor + (marks.length % 2), born: now, life: 7 });
        else marks.push({ kind: 'puff', x, y, born: now, life: 0.8 });
      } else if (season > 1.5) {
        for (let i = 0; i < 2; i++) {
          bits.push({
            kind: 'leaf',
            x,
            y,
            vx: between(-15, 15),
            vy: -between(18, 38),
            z: 1,
            age: between(0, 9),
            color: pick(RED),
            shown: true,
            once: true,
          });
        }
      } else {
        const color = pick(season < 0.6 ? SPRING_FLOWERS : SUMMER_FLOWERS);
        marks.push({ kind: 'flower', x, y, born: now, life: 3, color, turn: Math.floor(Math.random() * 4) });
      }
    },
    /** `shift` is how far the street moved since the last frame. */
    draw(dt: number, now: number, shift: number, weather: Weather) {
      const { season, dark } = weather;
      context.clearRect(-MARGIN, 0, width + MARGIN * 2, height);

      for (const mark of marks) {
        mark.x -= shift;
        drawMark(mark, now, weather);
      }
      marks = marks.filter(({ born: since, life }) => now - since < life);

      const density = season > 2.6 ? 0.3 : season > 0.6 && season < 1.5 ? 0.08 : 0.15;
      const wanted = Math.round(width * density);
      while (bits.length < wanted) bits.push(born(season, true));
      const calmer = Math.exp(-dt * 2.2);
      wind.x *= calmer;
      wind.y *= calmer;
      const crowded = bits.length > wanted + 8;
      bits = bits.flatMap((bit) => {
        move(bit, dt, now, shift);
        const next = renew(bit, dt, season, crowded);
        if (!next) return [];
        drawBit(next, weather);
        return [next];
      });
      context.globalAlpha = 1;

      if (dark && season > 0.8 && season < 1.2 && now > nextFirework) launch(now);
      for (const firework of fireworks) {
        firework.x -= shift * 0.1;
        drawFirework(firework, dt);
      }
      fireworks = fireworks.filter(({ burst, age }) => !burst || age < 1.9);
    },
  };
}
