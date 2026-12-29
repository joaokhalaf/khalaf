export function find<T extends Element = HTMLElement>(selector: string, root: ParentNode = document): T {
  const element = root.querySelector<T>(selector);
  if (!element) throw new Error(`Missing element: ${selector}`);
  return element;
}

export function context2d(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas 2D is not available');
  return context;
}

export const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

export const isDark = () => document.documentElement.classList.contains('dark');

/** Seconds, the unit of every animation here. */
export const clock = () => performance.now() / 1000;
