import { reducedMotion } from './dom';
import { between, clamp } from './math';
import { GRAVITY, type Platform, type Point, type Stage } from './stage';

export const RADIUS = 5;
const STEP = 1 / 60;
/** Enough steps for any throw to stop. */
const MAX_STEPS = 1500;
/** Milliseconds of the drag that count for the speed of the throw. */
const TRAIL_MS = 90;

interface Motion extends Point {
  vx: number;
  vy: number;
}

type State = { kind: 'flying' } | { kind: 'resting'; on: string } | { kind: 'held'; by: 'hand' | 'dog' };

export class Ball implements Motion {
  x = 0;
  y = -40;
  vx = -50;
  vy = 0;
  state: State = { kind: 'flying' };
  private spin = 0;

  constructor(
    private readonly element: HTMLElement,
    private readonly stage: Stage,
    onThrow: () => void,
  ) {
    let trail: (Point & { time: number })[] = [];

    element.addEventListener('pointerdown', (event) => {
      if (event.button) return;
      event.preventDefault();
      element.setPointerCapture(event.pointerId);
      this.state = { kind: 'held', by: 'hand' };
      this.x = event.clientX;
      this.y = event.clientY;
      trail = [{ x: event.clientX, y: event.clientY, time: event.timeStamp }];
    });

    element.addEventListener('pointermove', (event) => {
      if (!this.heldBy('hand')) return;
      this.x = stage.within(event.clientX, RADIUS);
      this.y = clamp(event.clientY, RADIUS, stage.street.y - RADIUS);
      trail = trail.filter(({ time }) => event.timeStamp - time < TRAIL_MS);
      trail.push({ x: event.clientX, y: event.clientY, time: event.timeStamp });
    });

    const release = (event: PointerEvent) => {
      if (!this.heldBy('hand')) return;
      const recent = trail.filter(({ time }) => event.timeStamp - time < TRAIL_MS);
      const from = recent[0];
      const to = recent.at(-1);
      const seconds = from && to ? Math.max(0.016, (to.time - from.time) / 1000) : 1;
      this.throw(from && to ? (to.x - from.x) / seconds : 0, from && to ? (to.y - from.y) / seconds : 0);
      onThrow();
    };
    element.addEventListener('pointerup', release);
    element.addEventListener('pointercancel', release);

    element.addEventListener('click', (event) => {
      const byKeyboard = event.detail === 0;
      if (!byKeyboard) return;
      this.throw(between(200, 520) * (Math.random() < 0.5 ? -1 : 1), -480);
      onThrow();
    });
  }

  heldBy(holder: 'hand' | 'dog') {
    return this.state.kind === 'held' && this.state.by === holder;
  }

  /** Fast enough to wake the dog up. */
  get tempting() {
    return this.state.kind === 'flying' && (Math.abs(this.vx) > 45 || Math.abs(this.vy) > 210);
  }

  throw(vx: number, vy: number) {
    this.vx = clamp(vx, -1100, 1100);
    this.vy = clamp(vy, -560, 560);
    this.state = { kind: 'flying' };
  }

  drop(from: Point, direction: number) {
    this.x = this.stage.within(from.x, RADIUS);
    this.y = from.y;
    this.throw(direction * 20, -34);
  }

  fly(dt: number) {
    for (let i = 0; i < 2 && this.state.kind === 'flying'; i++) {
      const landed = this.advance(this, dt / 2);
      if (landed) this.state = { kind: 'resting', on: landed.id };
    }
    this.spin += this.vx * dt * 9;
  }

  /** Where the ball will stop. */
  forecast(): { x: number; platform: Platform } {
    const ghost: Motion = { x: this.x, y: this.y, vx: this.vx, vy: this.vy };
    for (let i = 0; i < MAX_STEPS; i++) {
      const platform = this.advance(ghost, STEP);
      if (platform) return { x: ghost.x, platform };
    }
    return { x: ghost.x, platform: this.stage.street };
  }

  /** Skips to the end of the throw. */
  settle(): Platform {
    const { x, platform } = this.forecast();
    Object.assign(this, { x, y: platform.y - RADIUS, vx: 0, vy: 0 });
    this.state = { kind: 'resting', on: platform.id };
    return platform;
  }

  /** The street moved: roll in place on it, or go along with the platform. */
  ride(shift: number) {
    if (this.state.kind !== 'resting') return;
    if (this.state.on === this.stage.street.id) {
      this.spin += shift * 9;
      return;
    }
    this.x -= shift;
    const outside = this.x < RADIUS || this.x > this.stage.width - RADIUS;
    if (outside || !this.stage.find(this.state.on)) this.fit();
  }

  /** The strip changed: bring the ball back inside and let it fall. */
  fit() {
    this.x = this.stage.within(this.x, RADIUS);
    if (this.state.kind === 'resting') this.state = { kind: 'flying' };
  }

  draw() {
    const turn = reducedMotion.matches ? 0 : Math.round(this.spin / 90) * 90;
    this.element.style.transform = `translate(${Math.round(this.x)}px,${Math.round(this.y)}px) rotate(${turn}deg)`;
  }

  /** Moves `motion` and returns the platform it stopped on, if any. */
  private advance(motion: Motion, dt: number): Platform | null {
    const before = motion.y;
    motion.vy += GRAVITY * dt;
    motion.x += motion.vx * dt;
    motion.y += motion.vy * dt;
    if (motion.x < RADIUS) {
      motion.x = RADIUS;
      motion.vx = Math.abs(motion.vx) * 0.7;
    } else if (motion.x > this.stage.width - RADIUS) {
      motion.x = this.stage.width - RADIUS;
      motion.vx = -Math.abs(motion.vx) * 0.7;
    }
    if (motion.y < RADIUS && motion.vy < 0) {
      motion.y = RADIUS;
      motion.vy *= -0.5;
    }
    if (motion.vy <= 0) return null;

    const platform = this.stage.platforms.find(({ left, right, y }) => {
      const top = y - RADIUS;
      return motion.x >= left && motion.x <= right && before <= top + 0.5 && motion.y >= top;
    });
    if (!platform) return null;
    motion.y = platform.y - RADIUS;
    motion.vx *= 0.82;
    if (motion.vy >= 80) {
      motion.vy *= -0.62;
      return null;
    }
    motion.vy = 0;
    motion.vx *= 0.9;
    if (Math.abs(motion.vx) >= 9) return null;
    motion.vx = 0;
    return platform;
  }
}
