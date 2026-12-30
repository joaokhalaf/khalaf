import { find, isDark, reducedMotion } from './dom';

const root = document.documentElement;
const BROWSER_BAR = { light: '#fcfbfa', dark: '#0c0d16' };

/** `onChange` runs before the browser captures the new theme, so it has to repaint at once. */
export function setupTheme(onChange: () => void) {
  const button = find('[data-theme-toggle]');
  const bar = find<HTMLMetaElement>('meta[name="theme-color"]');

  const describe = () => {
    const label = isDark() ? button.dataset['labelLight'] : button.dataset['labelDark'];
    if (label) button.setAttribute('aria-label', label);
    bar.content = isDark() ? BROWSER_BAR.dark : BROWSER_BAR.light;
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

  describe();
  button.addEventListener('click', () => {
    if (reducedMotion.matches || !('startViewTransition' in document)) {
      toggle();
      return;
    }
    const { x, y, width, height } = button.getBoundingClientRect();
    root.style.setProperty('--tx', `${x + width / 2}px`);
    root.style.setProperty('--ty', `${y + height / 2}px`);
    document.startViewTransition(toggle);
  });

  return { describe };
}
