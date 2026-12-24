import { context2d, ease, find, type Pointer } from './dom';
import { ORANGE, bayer8, hexToRgb, setPixel, type Rgb } from './pixels';

const CELL = 6;
const HOLD_SECONDS = 5;
const HOVER_DELAY_SECONDS = 0.18;
const SWITCH_SPEED = 1.7;

/**
 * `covering` hides the current screen behind pixels, `revealing` shows the next one.
 */
type Phase =
  | { name: 'holding'; seconds: number }
  | { name: 'covering' | 'revealing'; progress: number };

interface Print {
  card: HTMLElement;
  stack: HTMLElement;
  link: HTMLElement;
  frame: HTMLElement;
  window: HTMLElement;
  screens: HTMLElement;
  canvas: HTMLCanvasElement;
  context: CanvasRenderingContext2D;
  image: ImageData | null;
  progressBars: HTMLElement[];
  tint: Rgb;
  /** How much of the print has formed, from 0 to 1, as it scrolls into view. */
  formed: number;
  painted: number;
  screen: number;
  phase: Phase;
  playing: boolean;
}

export interface HoveredProject {
  name: string;
  line: string;
}

const pageBackground = (): Rgb => (document.documentElement.classList.contains('dark') ? [14, 14, 14] : [251, 250, 247]);

export function createPrints(pointer: Pointer) {
  const prints = [...document.querySelectorAll<HTMLElement>('[data-project]')].map((card): Print => {
    const link = find('[data-print]', card);
    const canvas = find<HTMLCanvasElement>('[data-dissolve]', card);
    if (!link.parentElement) throw new Error('A print needs a perspective wrapper');
    return {
      card,
      stack: find('[data-stack]', card),
      link,
      frame: link.parentElement,
      window: find('[data-window]', card),
      screens: find('[data-screens]', card),
      canvas,
      context: context2d(canvas),
      image: null,
      progressBars: [...card.querySelectorAll<HTMLElement>('[data-progress]')],
      tint: hexToRgb(card.dataset['tint'] ?? '#ffffff'),
      formed: 0,
      painted: -1,
      screen: 0,
      phase: { name: 'holding', seconds: 0 },
      playing: false,
    };
  });
  const candidate: { print: Print | undefined; seconds: number } = { print: undefined, seconds: 0 };

  const paint = (print: Print, progress: number) => {
    if (progress === 1 && print.painted === 1) return;
    print.painted = progress;
    const { canvas, context } = print;
    const width = Math.ceil(print.window.clientWidth / CELL);
    const height = Math.ceil(print.window.clientHeight / CELL);
    if (!print.image || canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
      print.image = context.createImageData(width, height);
    }
    const cover = print.formed === 1 ? print.tint : pageBackground();
    const speck: Rgb = cover[0] < 99 ? [70, 70, 70] : [205, 205, 202];
    const front = progress * 1.7;
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const gone = front - (bayer8(x, y) * 0.34 + (y / height) * 0.9 + 0.02);
        const index = y * width + x;
        if (gone < 0) setPixel(print.image, index, cover);
        else if (gone < 0.05) setPixel(print.image, index, ORANGE);
        else if (gone < 0.3 && bayer8(x + 3, y + 5) > gone * 3.2) setPixel(print.image, index, speck);
        else setPixel(print.image, index, cover, 0);
      }
    }
    context.putImageData(print.image, 0, 0);
    canvas.dataset['painted'] = '';
  };

  const advance = (print: Print, dt: number) => {
    const { phase } = print;
    const count = print.progressBars.length;
    switch (phase.name) {
      case 'holding':
        if (!print.playing || print.formed < 1) return;
        phase.seconds += dt;
        if (phase.seconds > HOLD_SECONDS) print.phase = { name: 'covering', progress: 0 };
        return;
      case 'covering':
        phase.progress += dt * SWITCH_SPEED;
        if (phase.progress >= 1) {
          print.screen = (print.screen + 1) % count;
          print.phase = { name: 'revealing', progress: 0 };
        }
        return;
      case 'revealing':
        phase.progress += dt * SWITCH_SPEED;
        if (phase.progress >= 1) print.phase = { name: 'holding', seconds: 0 };
    }
  };

  const showScreen = (print: Print) => {
    const { phase, screen, progressBars } = print;
    const travel = print.screens.offsetHeight - print.window.clientHeight;
    const offset = (travel * screen) / Math.max(1, progressBars.length - 1);
    print.screens.style.transform = `translateY(${(-offset).toFixed(1)}px)`;
    const held =
      phase.name === 'holding' ? Math.min(1, phase.seconds / HOLD_SECONDS) : phase.name === 'covering' ? 1 : 0;
    progressBars.forEach((bar, i) => {
      const share = i < screen ? 1 : i > screen ? 0 : held;
      bar.style.transform = `scaleX(${share.toFixed(3)})`;
    });
  };

  const visibility = ({ phase }: Print) => {
    if (phase.name === 'holding') return 1;
    return phase.name === 'covering' ? Math.max(0, 1 - phase.progress) : phase.progress;
  };

  const update = (print: Print, dt: number) => {
    const { top, bottom } = print.frame.getBoundingClientRect();
    if (top > innerHeight + 60) {
      print.formed = 0;
      return;
    }
    if (bottom < -60) return;
    const scrolledIn = (innerHeight * 0.97 - top) / Math.min(innerHeight * 0.5, 430);
    const goal = print.playing ? 1 : Math.max(0, Math.min(1, scrolledIn));
    print.formed += (goal - print.formed) * ease(dt, 9);
    if (goal === 1 && print.formed > 0.995) print.formed = 1;
    advance(print, dt);
    showScreen(print);
    paint(print, Math.min(print.formed, visibility(print)));
  };

  const underPointer = ({ stack }: Print) => {
    const { left, right, top, bottom } = stack.getBoundingClientRect();
    return pointer.x >= left && pointer.x <= right && pointer.y >= top && pointer.y <= bottom;
  };

  const distanceToCenter = ({ stack }: Print) => {
    const { top, bottom } = stack.getBoundingClientRect();
    return Math.abs((top + bottom) / 2 - innerHeight / 2);
  };

  const wanted = (): Print | undefined => {
    switch (pointer.by) {
      case 'mouse':
        return prints.find(underPointer);
      case 'keyboard':
        return prints.find(({ card }) => card.contains(document.activeElement));
      case 'touch':
        return prints
          .filter((print) => print.formed === 1 && distanceToCenter(print) < innerHeight * 0.38)
          .sort((a, b) => distanceToCenter(a) - distanceToCenter(b))[0];
    }
  };

  const tilt = (event: PointerEvent) => {
    const over = event.target instanceof Element ? event.target.closest('[data-print]') : null;
    for (const { link, frame } of prints) {
      if (link !== over) {
        link.style.removeProperty('--tilt-x');
        link.style.removeProperty('--tilt-y');
        continue;
      }
      const { left, top, width, height } = frame.getBoundingClientRect();
      link.style.setProperty('--tilt-y', `${(((event.clientX - left) / width - 0.5) * 9).toFixed(2)}deg`);
      link.style.setProperty('--tilt-x', `${((0.5 - (event.clientY - top) / height) * 9).toFixed(2)}deg`);
    }
  };

  return {
    tilt,
    hovered(): HoveredProject | null {
      const print = pointer.by === 'mouse' ? prints.find(underPointer) : undefined;
      if (!print) return null;
      return {
        name: find('[data-name]', print.card).textContent,
        line: find('[data-line]', print.card).textContent,
      };
    },
    frame(dt: number) {
      const next = wanted();
      if (next === candidate.print) candidate.seconds += dt;
      else {
        candidate.print = next;
        candidate.seconds = 0;
      }
      const active = next && (next.playing || candidate.seconds >= HOVER_DELAY_SECONDS) ? next : undefined;

      for (const print of prints) {
        const playing = print === active;
        if (playing !== print.playing) {
          print.playing = playing;
          if (print.phase.name === 'holding') print.phase.seconds = 0;
          print.stack.classList.toggle('play', playing);
        }
        print.card.classList.toggle('away', active !== undefined && !playing && pointer.by === 'mouse');
        update(print, dt);
      }
    },
    finish() {
      for (const print of prints) {
        print.formed = 1;
        print.playing = false;
        print.phase = { name: 'holding', seconds: 0 };
        print.stack.classList.remove('play');
        print.card.classList.remove('away');
        print.painted = -1;
        showScreen(print);
        paint(print, 1);
      }
    },
  };
}
