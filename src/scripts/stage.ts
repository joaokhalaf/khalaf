import type { Ledge } from './scenery/street';
import { clamp } from './math';

/** A place to stand: the street or the top of something on it. In pixels of the strip, with `y` downwards. */
export interface Platform {
  id: string;
  left: number;
  right: number;
  y: number;
}

export const GRAVITY = 1250;

const STREET = 'street';
/** Narrower than this, the dog does not fit. */
const MIN_WIDTH = 15;
/** Too close to the top of the strip for the dog to show. */
const HEADROOM = 34;

/** Where the dog and the ball play. Platforms move with the street and disappear when they leave the strip. */
export class Stage {
  width = 0;
  street: Platform = { id: STREET, left: 0, right: 0, y: 0 };
  platforms: readonly Platform[] = [this.street];

  update(width: number, floor: number, ledges: readonly Ledge[], shift: number) {
    this.width = width;
    this.street = { id: STREET, left: 0, right: width, y: floor };
    const tops = ledges.map(([left, right, height], i): Platform => ({
      id: `ledge-${i}`,
      left: Math.max(0, left - shift),
      right: Math.min(width, right - shift),
      y: floor - height,
    }));
    this.platforms = [
      this.street,
      ...tops.filter(({ left, right, y }) => right - left >= MIN_WIDTH && y > HEADROOM),
    ];
  }

  find(id: string): Platform | undefined {
    return this.platforms.find((platform) => platform.id === id);
  }

  /** Keeps `x` inside the strip, `margin` pixels away from its sides. */
  within(x: number, margin: number) {
    return clamp(x, margin, this.width - margin);
  }
}

export interface Point {
  x: number;
  y: number;
}
