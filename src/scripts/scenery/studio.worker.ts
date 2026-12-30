import { createStudio, type Order, type Report } from './studio';

/** Safari 16 has the canvas for workers but not its WebGL. The page keeps its canvas until this is known. */
const able = new OffscreenCanvas(1, 1).getContext('webgl2') !== null;

let studio: ReturnType<typeof createStudio> | null = null;

addEventListener('message', ({ data }: MessageEvent<Order | { canvas: OffscreenCanvas }>) => {
  if ('canvas' in data) studio = createStudio(data.canvas, (report: Report) => postMessage(report));
  else studio?.(data);
});
postMessage({ able });
