import type { Mood } from './light';
import { DEEP } from './scenery/layer';
import type { View } from './scenery/painter';
import type { Ledge } from './scenery/street';
import type { Order, Report } from './scenery/studio';
import StudioWorker from './scenery/studio.worker?worker';
import { travel } from './scenery/travel';

const FRAMES_PER_SECOND = 14;
/** Pixels between the bottom of the strip and the ground the dog walks on. */
export const FLOOR = DEEP - 5;

interface Scene {
  /** Share of the page already scrolled. */
  progress: number;
  mood: Mood;
  dark: boolean;
  time: number;
  open: number;
}

/** Paints the city in a worker, so the page answers while it is drawn. */
export function createPainting(canvas: HTMLCanvasElement, onLedges: () => void) {
  let send: ((order: Order) => void) | null = null;
  let size: readonly [width: number, height: number] = [0, 0];
  let view: View | null = null;
  let ledges: readonly Ledge[] = [];
  let sent = '';
  let begin: () => void;
  const started = new Promise<void>((resolve) => (begin = resolve));

  const receive = (report: Report) => {
    if ('painted' in report) {
      begin();
      return;
    }
    ledges = report.ledges;
    onLedges();
  };
  const open = (studio: (order: Order) => void) => {
    send = studio;
    if (size[0] > 0) send({ size });
    if (view) send({ view });
  };
  const paintHere = async () => {
    const { createStudio } = await import('./scenery/studio');
    open(createStudio(canvas, receive));
  };

  if ('transferControlToOffscreen' in canvas) {
    const worker = new StudioWorker();
    worker.addEventListener('message', ({ data }: MessageEvent<Report | { able: boolean }>) => {
      if (!('able' in data)) {
        receive(data);
        return;
      }
      if (!data.able) {
        worker.terminate();
        void paintHere();
        return;
      }
      const offscreen = canvas.transferControlToOffscreen();
      worker.postMessage({ canvas: offscreen }, [offscreen]);
      open((order) => worker.postMessage(order));
    });
  } else {
    void paintHere();
  }

  const shift = (progress: number) => Math.round(progress * travel(size[0]));

  return {
    /** Settles when the first picture is on the strip. */
    started,
    /** Fits the canvas to the strip. Returns whether the size changed. */
    resize(width: number, height: number) {
      if (width === size[0] && height === size[1]) return false;
      size = [width, height];
      send?.({ size });
      return true;
    },
    shift,
    ledges: () => ledges,
    draw({ progress, mood, dark, time, open: share }: Scene) {
      const tick = Math.floor(time * FRAMES_PER_SECOND) / FRAMES_PER_SECOND;
      const key = [progress.toFixed(4), mood.inks.skyTop[0].toFixed(4), dark, tick, share.toFixed(4)].join();
      if (key === sent) return;
      sent = key;
      view = { shift: shift(progress), mood, dark, time: tick, open: share };
      send?.({ view });
    },
  };
}
