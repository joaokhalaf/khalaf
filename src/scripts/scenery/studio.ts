import { createPainter, type View } from './painter';
import type { Ledge } from './street';

export type Order = { size: readonly [width: number, height: number] } | { view: View };
export type Report = { ledges: readonly Ledge[] } | { painted: true };

/** Takes orders in the worker, or in the page where the worker cannot paint. Only the last view is painted. */
export function createStudio(canvas: HTMLCanvasElement | OffscreenCanvas, report: (report: Report) => void) {
  let view: View | null = null;
  let waiting = false;
  let started = false;

  const paint = () => {
    waiting = false;
    if (!view) return;
    painter.draw(view);
    if (started) return;
    started = true;
    report({ painted: true });
  };
  const painter = createPainter(canvas, paint);

  return (order: Order) => {
    if ('size' in order) {
      report({ ledges: painter.resize(...order.size) });
      paint();
      return;
    }
    view = order.view;
    if (waiting) return;
    waiting = true;
    requestAnimationFrame(paint);
  };
}
