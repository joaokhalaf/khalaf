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

export const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

/** Share of the remaining distance to cover in `dt` seconds, equal at any refresh rate. */
export const ease = (dt: number, speed: number) => 1 - Math.exp(-dt * speed);

export const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

/** What the visitor is using now. It decides which project plays. */
export interface Pointer {
  by: 'mouse' | 'touch' | 'keyboard';
  x: number;
  y: number;
}
