import { createClip, type Clip } from './clip';
import { hexToRgb, type Rgb } from './color';
import { context2d, find, reducedMotion } from './dom';
import { clamp, lerp } from './math';

/** Pixels of the page for each dot of a backdrop. */
const DOT = 1.5;
const REPAINT_SECONDS = 0.09;
const FOLLOW = 0.07;

const BAYER = Array.from({ length: 64 }, (_, i) => {
  let value = 0;
  for (let bit = 0; bit < 3; bit++) {
    const x = (i >> bit) & 1;
    const y = (i >> (bit + 3)) & 1;
    value += ((x ^ y) * 2 + y) * (16 >> (bit * 2));
  }
  return (value + 0.5) / 64;
});

const MASK_STEPS = 20;
const MASK_GRID = 24;
const MASK_CELL = 4;

interface Backdrop {
  frame: HTMLElement;
  context: CanvasRenderingContext2D;
  clip: Clip;
  inks: readonly Rgb[];
  seed: number;
  /** Mask it wears now, to touch the page only when it changes. */
  step: number;
  /** Resized while out of sight. The paint waits until the section comes near. */
  stale: boolean;
}

function paint({ context, inks, seed }: Backdrop, time: number) {
  const { width, height } = context.canvas;
  const image = context.createImageData(width, height);
  const bands = inks.length - 1;
  for (let y = 0, i = 0; y < height; y++) {
    for (let x = 0; x < width; x++, i += 4) {
      const u = x / height;
      const v = y / height;
      const wave =
        Math.sin(u * 2.1 + seed + time * 0.23) * 0.16 +
        Math.sin(u * 4.7 - v * 2.6 + seed * 2 - time * 0.31) * 0.1 +
        Math.sin(v * 5.2 + u * 1.4 + time * 0.19) * 0.09;
      const level = clamp((v * 0.92 + wave + 0.06) * bands, 0, bands - 0.001);
      const step = Math.floor(level * 4 + (BAYER[(y & 7) * 8 + (x & 7)] ?? 0)) / 4;
      const band = Math.min(bands - 1, Math.floor(step));
      const from = inks[band];
      const to = inks[band + 1];
      if (!from || !to) continue;
      image.data[i] = lerp(from[0], to[0], step - band) * 255;
      image.data[i + 1] = lerp(from[1], to[1], step - band) * 255;
      image.data[i + 2] = lerp(from[2], to[2], step - band) * 255;
      image.data[i + 3] = 255;
    }
  }
  context.putImageData(image, 0, 0);
}

/** Each mask fills more dots than the one before, always in the same shuffled order. */
function buildMasks(): string[] {
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const cells = Array.from({ length: MASK_GRID * MASK_GRID }, (_, i) => ({ i, order: random() }))
    .sort((a, b) => a.order - b.order)
    .map(({ i }) => i);
  const canvas = document.createElement('canvas');
  const context = context2d(canvas);
  canvas.width = canvas.height = MASK_GRID * MASK_CELL;
  return Array.from({ length: MASK_STEPS }, (_, step) => {
    const filled = (share: number) => Math.floor((cells.length * share) / MASK_STEPS);
    for (const cell of cells.slice(filled(step - 1), filled(step))) {
      context.fillRect(
        (cell % MASK_GRID) * MASK_CELL,
        Math.floor(cell / MASK_GRID) * MASK_CELL,
        MASK_CELL,
        MASK_CELL,
      );
    }
    return `url(${canvas.toDataURL()})`;
  });
}

/** Project screens: they dissolve into dots with the scroll, over a painted backdrop that keeps moving. */
export function createScreens() {
  const rail = find('main');
  const masks = buildMasks();
  const tilt = { x: 0, y: 0, toX: 0, toY: 0 };
  let painted = 0;
  let playing: readonly Backdrop[] = [];

  const backdrops = new Map<HTMLElement, Backdrop[]>();
  for (const board of rail.querySelectorAll<HTMLElement>('[data-backdrop]')) {
    const inks = (board.dataset['backdrop'] ?? '').split(' ').map(hexToRgb);
    const frames = [...board.querySelectorAll<HTMLElement>('[data-frame]')].map((frame, i): Backdrop => ({
      frame,
      inks,
      seed: i * 1.7,
      step: MASK_STEPS,
      stale: false,
      context: context2d(find('canvas', frame)),
      clip: createClip(find<HTMLVideoElement>('video', frame)),
    }));
    const section = board.closest('section');
    if (section) backdrops.set(section, frames);
  }

  /** Only the section on screen moves, and only the frames that the viewport shows. */
  const play = (next: readonly Backdrop[]) => {
    for (const backdrop of playing) if (!next.includes(backdrop)) backdrop.clip.pause();
    for (const backdrop of next) if (!playing.includes(backdrop)) backdrop.clip.play();
    playing = next;
  };
  const visible = (frames: readonly Backdrop[]) => frames.filter(({ frame }) => frame.offsetWidth > 0);
  reducedMotion.addEventListener('change', () => play([]));

  addEventListener(
    'pointermove',
    (event) => {
      if (event.pointerType !== 'mouse') return;
      tilt.toX = (event.clientX / innerWidth) * 2 - 1;
      tilt.toY = (event.clientY / innerHeight) * 2 - 1;
    },
    { passive: true },
  );

  return {
    layout() {
      for (const backdrop of [...backdrops.values()].flat()) {
        const { frame, context } = backdrop;
        const width = Math.ceil(frame.offsetWidth / DOT);
        const height = Math.ceil(frame.offsetHeight / DOT);
        // Narrow viewports hide some frames, and their images are never needed.
        if (width === 0) continue;
        find<HTMLImageElement>('img', frame).loading = 'eager';
        if (width === context.canvas.width && height === context.canvas.height) continue;
        context.canvas.width = width;
        context.canvas.height = height;
        backdrop.stale = true;
      }
    },
    /** `offset` is how far the section is from the center, from -1 to 1. The side it leaves by goes first. */
    dissolve(section: HTMLElement, offset: number) {
      const frames = backdrops.get(section);
      if (!frames) return;
      if (Math.abs(offset) < 1) {
        for (const backdrop of frames.filter(({ stale }) => stale)) {
          backdrop.stale = false;
          paint(backdrop, 0);
        }
      }
      if (reducedMotion.matches) return;
      frames.forEach((backdrop, i) => {
        const order = i / Math.max(1, frames.length - 1);
        const delay = 0.04 + 0.2 * (offset > 0 ? order : 1 - order);
        const step = Math.round(clamp(1 - (Math.abs(offset) - delay) / 0.5) * MASK_STEPS);
        if (step === backdrop.step) return;
        backdrop.step = step;
        backdrop.frame.style.maskImage = masks[step] ?? '';
      });
    },
    frame(now: number) {
      tilt.x += (tilt.toX - tilt.x) * FOLLOW;
      tilt.y += (tilt.toY - tilt.y) * FOLLOW;
      const shown = rail.children[Math.round(rail.scrollTop / rail.clientHeight)];
      const frames = visible((shown instanceof HTMLElement && backdrops.get(shown)) || []);
      if (frames.length !== playing.length || frames.some((frame, i) => frame !== playing[i])) play(frames);
      if (frames.length === 0) return;
      rail.style.setProperty('--px', tilt.x.toFixed(3));
      rail.style.setProperty('--py', tilt.y.toFixed(3));
      if (now - painted < REPAINT_SECONDS) return;
      painted = now;
      for (const backdrop of frames) paint(backdrop, now);
    },
  };
}
