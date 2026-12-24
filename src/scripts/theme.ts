import { context2d, find, reducedMotion } from './dom';
import { bayer8 } from './pixels';

const root = document.documentElement;
const BACKGROUND = { light: '#fbfaf7', dark: '#0e0e0e' };
const COVER_SECONDS = 0.42;
const REVEAL_AT = 0.52;
const REVEAL_SECONDS = 0.5;

export const isDark = () => root.classList.contains('dark');

export function setupTheme(onChange: () => void) {
  const button = find('[data-theme-toggle]');
  const canvas = find<HTMLCanvasElement>('[data-wipe]');
  const context = context2d(canvas);
  let wiping = false;

  const describe = () => {
    const label = isDark() ? button.dataset['labelLight'] : button.dataset['labelDark'];
    if (label) button.setAttribute('aria-label', label);
    find<HTMLMetaElement>('meta[name="theme-color"]').content = isDark() ? BACKGROUND.dark : BACKGROUND.light;
  };

  const toggle = () => {
    const dark = root.classList.toggle('dark');
    try {
      localStorage.setItem('theme', dark ? 'dark' : 'light');
    } catch {
      // Storage can be blocked. The choice then lasts until the page closes.
    }
    describe();
    onChange();
  };

  const wipe = () => {
    wiping = true;
    const cell = innerWidth < 700 ? 12 : 18;
    const width = Math.ceil(innerWidth / cell);
    const height = Math.ceil(innerHeight / cell);
    const color = isDark() ? BACKGROUND.light : BACKGROUND.dark;
    const start = performance.now();
    let toggled = false;
    canvas.width = width;
    canvas.height = height;

    const frame = (now: number) => {
      const time = (now - start) / 1000;
      const cover = Math.min(1, time / COVER_SECONDS) * 1.08;
      const reveal = Math.max(0, (time - REVEAL_AT) / REVEAL_SECONDS) * 1.08;
      if (time >= COVER_SECONDS && !toggled) {
        toggled = true;
        toggle();
      }
      context.clearRect(0, 0, width, height);
      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          const threshold =
            bayer8(x, y) * 0.4 + (Math.hypot(x - width * 0.7, y) / Math.hypot(width, height)) * 0.6;
          if (cover <= threshold || reveal > threshold) continue;
          const onEdge =
            (time < COVER_SECONDS && cover - threshold < 0.05) || (reveal > 0 && threshold - reveal < 0.05);
          context.fillStyle = onEdge ? '#ff7020' : color;
          context.fillRect(x, y, 1, 1);
        }
      }
      if (reveal < 1.08) {
        requestAnimationFrame(frame);
      } else {
        context.clearRect(0, 0, width, height);
        wiping = false;
      }
    };
    requestAnimationFrame(frame);
  };

  describe();
  button.addEventListener('click', () => {
    if (reducedMotion.matches) toggle();
    else if (!wiping) wipe();
  });
}
