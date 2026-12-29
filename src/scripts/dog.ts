import type { Pose } from '../data/sprites';
import type { Ball } from './ball';
import { clock, find, reducedMotion } from './dom';
import { between, clamp } from './math';
import { GRAVITY, type Platform, type Point, type Stage } from './stage';

/** Half the length of the dog, the closest it gets to the sides of the strip. */
const MARGIN = 34;
/** Highest and longest jumps from one platform to the next. */
const MAX_RISE = 125;
const MAX_GAP = 130;
const SPEED = { walk: 66, follow: 135, bring: 170, chase: 220 };
/** Pixels of stroking until the dog enjoys it, and until it rolls over. */
const PET = { enjoy: 40, belly: 260 };

type Mode = 'sleep' | 'idle' | 'walk' | 'watch' | 'chase' | 'bring' | 'pet';

interface Goal {
  id: string;
  x: number;
  speed: number;
}

interface Jump extends Point {
  vx: number;
  vy: number;
  start: number;
  duration: number;
  to: Platform;
}

export interface Step extends Point {
  face: number;
}

export class Dog {
  x = 0;
  y = 0;
  private face = 1;
  private on = 'street';
  private mode: Mode = 'sleep';
  /** When the current mode started. */
  private since = 0;
  /** When an idle dog finds something else to do. */
  private restless = 0;
  private goal: Goal = { id: 'street', x: 0, speed: 0 };
  private jump: Jump | null = null;
  /** Speed of this frame, for the gallop. */
  private speed = 0;
  /** Until when it runs in place, as the street moves under it. */
  private runUntil = 0;
  private nextForecast = 0;
  private nextHop = 0;
  private stroked = 0;
  private lastStroke = -Infinity;
  private lastHeart = 0;
  private lastPaw = 0;
  private pose: Pose = 'sleep';
  private readonly views: Map<string, HTMLElement>;

  constructor(
    private readonly element: HTMLElement,
    private readonly stage: Stage,
    private readonly ball: Ball,
    /** The dog brings the ball here. */
    private readonly pointer: { x: number | null },
  ) {
    this.views = new Map(
      [...element.querySelectorAll<HTMLElement>('[data-pose]')].map((view) => [
        view.dataset['pose'] ?? '',
        view,
      ]),
    );

    element.addEventListener('click', (event) => {
      const byKeyboard = event.detail === 0;
      this.stroke(byKeyboard ? 300 : 110, clock());
    });
    let last: Point | null = null;
    element.addEventListener('pointermove', ({ clientX: x, clientY: y }) => {
      if (last) this.stroke(Math.min(40, Math.hypot(x - last.x, y - last.y)), clock());
      last = { x, y };
    });
    element.addEventListener('pointerleave', () => {
      last = null;
    });
  }

  /** Sleeps in the center while the city grows around it. */
  sleepAtCenter(now: number, awake: boolean) {
    this.land(this.stage.street);
    this.x = this.stage.width / 2;
    this.face = 1;
    if (awake && this.mode === 'sleep') this.enter('idle', now);
  }

  wake(now: number) {
    if (this.mode !== 'pet') this.enter('idle', now);
    this.restless = now + between(6, 10);
  }

  /** The strip changed size. */
  fit() {
    if (!this.stage.find(this.on)) this.on = this.stage.street.id;
    this.x = this.stage.within(this.x, MARGIN);
    if (!this.jump) this.y = this.ground().y;
  }

  /** Without motion, the dog is already beside the ball when it stops. */
  sitBeside(platform: Platform) {
    this.land(platform);
    this.x = this.standable(platform, this.ball.x - MARGIN);
    this.face = 1;
    this.mode = 'idle';
  }

  chase(now: number) {
    if (this.isIn('chase', 'pet')) return;
    this.nextForecast = 0;
    this.enter('chase', now);
  }

  /** The street moved: run in place on it, or go along with the platform. */
  ride(shift: number, now: number) {
    if (this.jump) return;
    if (this.on === this.stage.street.id) {
      if (!this.isIn('idle', 'sleep', 'pet', 'walk')) return;
      this.face = Math.sign(shift);
      this.runUntil = now + 0.12;
      this.wake(now);
      this.mode = 'idle';
      return;
    }
    this.x -= shift;
    const outside = this.x < MARGIN || this.x > this.stage.width - MARGIN;
    if (!outside && this.stage.find(this.on)) return;
    this.x = this.stage.within(this.x, MARGIN);
    this.leap(this.stage.street, this.x, now);
    if (this.mode === 'sleep') this.enter('idle', now);
  }

  think(dt: number, now: number) {
    this.speed = 0;
    if (this.jump) this.fall(this.jump, now);
    else this.y = this.ground().y;

    const grounded = this.jump === null;
    if (grounded && this.ball.heldBy('hand') && !this.isIn('watch', 'pet')) this.enter('watch', now);

    switch (this.mode) {
      case 'chase':
        this.hunt(dt, now, grounded);
        break;
      case 'bring':
        if (grounded && this.travel(dt, now)) {
          this.ball.drop(this.mouth(), this.face);
          this.enter('idle', now);
          this.restless = now + between(9, 14);
        }
        break;
      case 'watch':
        this.follow(dt, now, grounded);
        break;
      case 'pet':
        if (now - this.lastStroke <= 1.5) break;
        this.enter('idle', now);
        this.restless = now + between(6, 10);
        break;
      case 'walk':
        if (grounded && this.travel(dt, now)) {
          this.enter('idle', now);
          this.restless = now + between(8, 14);
        }
        break;
      case 'idle':
        if (now <= this.restless) break;
        if (Math.random() < 0.5) this.enter('sleep', now);
        else this.wander(now);
        break;
      case 'sleep':
        if (now - this.since > 16) this.wander(now);
        break;
    }
  }

  /** Stops the petting of a dog that does not move by itself. */
  calmDown(now: number) {
    if (this.mode === 'pet' && now - this.lastStroke > 1.5) this.mode = 'idle';
  }

  /** The paw print of this frame, if the dog took a step on the street. */
  pawPrint(): Step | null {
    const running = !this.jump && this.on === this.stage.street.id && this.speed >= 50;
    if (!running || Math.abs(this.x - this.lastPaw) < 13) return null;
    this.lastPaw = this.x;
    return { x: this.x, y: this.y, face: this.face };
  }

  draw(now: number) {
    const pose = reducedMotion.matches ? this.stillPose() : this.movingPose(now);
    if (pose !== this.pose) {
      this.views.get(this.pose)?.setAttribute('hidden', '');
      this.views.get(pose)?.removeAttribute('hidden');
      this.pose = pose;
    }
    if (this.ball.heldBy('dog')) {
      const { x, y } = this.mouth();
      this.ball.x = x + this.face * 3;
      this.ball.y = y + 1;
    }
    this.element.style.transform = `translate(${Math.round(this.x)}px,${Math.round(this.y)}px) scaleX(${this.face})`;
  }

  private isIn(...modes: Mode[]) {
    return modes.includes(this.mode);
  }

  private enter(mode: Mode, now: number) {
    this.mode = mode;
    this.since = now;
  }

  private ground() {
    return this.stage.find(this.on) ?? this.stage.street;
  }

  private land(platform: Platform) {
    this.jump = null;
    this.on = platform.id;
    this.y = platform.y;
  }

  private mouth(): Point {
    return { x: this.x + this.face * 23, y: this.y - 10 };
  }

  /** The closest point to `x` where the whole dog fits on the platform. */
  private standable({ left, right }: Platform, x: number) {
    const margin = Math.min(16, (right - left) / 2);
    return clamp(x, left + margin, right - margin);
  }

  private stroke(amount: number, now: number) {
    if (this.jump || this.ball.heldBy('hand') || this.isIn('chase', 'bring')) return;
    if (now - this.lastStroke > 0.9) this.stroked = 0;
    this.stroked += amount;
    this.lastStroke = now;
    if (this.stroked > PET.enjoy && this.mode !== 'pet') this.enter('pet', now);
    if (this.mode === 'pet' && !reducedMotion.matches && now - this.lastHeart > 0.32) {
      this.lastHeart = now;
      this.throwHeart();
    }
  }

  private throwHeart() {
    const heart = find<HTMLTemplateElement>('[data-heart]').content.firstElementChild?.cloneNode(true);
    if (!(heart instanceof HTMLElement)) return;
    this.element.parentElement?.append(heart);
    const x = this.x + between(-14, 20);
    const y = this.y - 30;
    const drift = between(-9, 9);
    const at = (dx: number, dy: number, scale: number) =>
      `translate(${x + dx}px,${y + dy}px) scale(${scale})`;
    const rise = heart.animate(
      [
        { transform: at(0, 0, 0.4), opacity: 0 },
        { transform: at(drift * 0.3, -8, 1), opacity: 1, offset: 0.2 },
        { transform: at(drift, -34, 1), opacity: 0 },
      ],
      { duration: 1100, easing: 'ease-out' },
    );
    rise.onfinish = () => heart.remove();
  }

  private fall(jump: Jump, now: number) {
    const time = Math.min(now - jump.start, jump.duration);
    this.x = this.stage.within(jump.x + jump.vx * time, MARGIN);
    this.y = jump.y + jump.vy * time + (GRAVITY * time * time) / 2;
    if (time < jump.duration) return;
    this.land(jump.to);
    // The platform may have moved away during the jump. The dog then falls to the street.
    const platform = this.stage.find(jump.to.id);
    if (platform && this.x >= platform.left && this.x <= platform.right) return;
    this.leap(this.stage.street, this.x, now);
  }

  private leap(to: Platform, x: number, now: number) {
    const rise = this.y - to.y;
    const height = Math.max(rise, 0) + 18;
    const vy = -Math.sqrt(2 * GRAVITY * height);
    const duration = -vy / GRAVITY + Math.sqrt((2 * (height - rise)) / GRAVITY);
    this.jump = { x: this.x, y: this.y, vx: (x - this.x) / duration, vy, start: now, duration, to };
    if (Math.abs(x - this.x) > 4) this.face = Math.sign(x - this.x);
    this.on = to.id;
  }

  /** The next platform on the way, or the destination itself when no step is within reach. */
  private nextPlatform(from: Platform, to: Platform): Platform {
    const first = new Map<Platform, Platform>();
    const queue = [from];
    for (const here of queue) {
      if (here === to) break;
      for (const there of this.stage.platforms) {
        const gap = Math.max(0, there.left - here.right, here.left - there.right);
        const reachable = here.y - there.y <= MAX_RISE && gap < MAX_GAP;
        if (there === from || first.has(there) || !reachable) continue;
        first.set(there, first.get(here) ?? there);
        queue.push(there);
      }
    }
    return first.get(to) ?? to;
  }

  /** Takes the dog towards the goal. Returns whether it arrived. */
  private travel(dt: number, now: number): boolean {
    const here = this.ground();
    const to = this.stage.find(this.goal.id) ?? this.stage.street;
    let target = this.standable(to, this.goal.x);
    if (here !== to) {
      const next = this.nextPlatform(here, to);
      const landing = this.standable(next, target);
      target = this.standable(here, clamp(this.x, landing - 48, landing + 48));
      if (here === this.stage.street && Math.abs(this.x - landing) < 25) {
        target = this.standable(here, landing + (Math.sign(this.x - landing) || 1) * 25);
      }
      if (Math.abs(target - this.x) < 3) {
        this.leap(next, landing, now);
        return false;
      }
    }
    const distance = target - this.x;
    if (Math.abs(distance) < 3) return true;
    this.face = Math.sign(distance);
    this.x += this.face * Math.min(Math.abs(distance), this.goal.speed * dt);
    this.speed = this.goal.speed;
    return false;
  }

  private wander(now: number) {
    const { platforms, street, width } = this.stage;
    const others = platforms.filter(({ id }) => id !== this.on);
    const chosen = Math.random() < 0.55 ? others[Math.floor(Math.random() * others.length)] : street;
    const { id, left, right } = chosen ?? street;
    this.goal = { id, x: between(Math.max(left, 40), Math.min(right, width - 40)), speed: SPEED.walk };
    this.enter('walk', now);
  }

  private hunt(dt: number, now: number, grounded: boolean) {
    const { ball } = this;
    if (ball.state.kind !== 'held') {
      const mouth = this.mouth();
      const toMouth = Math.hypot(ball.x - mouth.x, ball.y - mouth.y);
      const toBody = Math.hypot(ball.x - this.x, ball.y - this.y + 9);
      if (Math.min(toMouth, toBody) < 17) {
        this.fetch(now);
        return;
      }
    }
    if (!grounded) return;
    if (now > this.nextForecast) {
      const { x, platform } = ball.forecast();
      this.goal = { id: platform.id, x, speed: SPEED.chase };
      this.nextForecast = now + 0.15;
    }
    if (!this.travel(dt, now) || ball.state.kind !== 'resting') return;
    // At the end of a platform the ball can be just out of reach.
    const distance = ball.x - this.x;
    if (Math.abs(distance) > 3) this.face = Math.sign(distance);
    if (Math.abs(distance) < 42) this.fetch(now);
  }

  private fetch(now: number) {
    const { width, street } = this.stage;
    this.ball.state = { kind: 'held', by: 'dog' };
    this.enter('bring', now);
    this.goal = {
      id: street.id,
      x: clamp(this.pointer.x ?? width / 2, width * 0.2, width * 0.8),
      speed: SPEED.bring,
    };
  }

  /** Follows the ball in the visitor's hand and jumps for it. */
  private follow(dt: number, now: number, grounded: boolean) {
    if (!this.ball.heldBy('hand')) {
      this.chase(now);
      return;
    }
    if (!grounded) return;
    const distance = this.ball.x - this.x;
    if (Math.abs(distance) > 6) this.face = Math.sign(distance);
    if (this.on === this.stage.street.id && Math.abs(distance) > 42) {
      this.goal = { id: this.on, x: this.ball.x - Math.sign(distance) * 26, speed: SPEED.follow };
      this.travel(dt, now);
    } else if (Math.abs(distance) < 48 && this.y - this.ball.y < 100 && now > this.nextHop) {
      this.nextHop = now + between(0.7, 1.2);
      this.leap(this.ground(), this.x, now);
    }
  }

  private stillPose(): Pose {
    if (this.mode === 'pet') return 'belly1';
    return this.mode === 'sleep' ? 'sleep' : 'awake';
  }

  private movingPose(now: number): Pose {
    const alternate = (rate: number, a: Pose, b: Pose) => (Math.floor(now * rate) % 2 ? a : b);
    const gallop = (rate: number) =>
      (['run1', 'run2', 'run3', 'run4'] as const)[Math.floor(now * rate) % 4] ?? 'run1';
    if (this.jump) return now - this.jump.start < this.jump.duration * 0.55 ? 'run1' : 'run4';
    if (now < this.runUntil) return gallop(13);
    if (this.speed > 0) return gallop(clamp(this.speed / 14, 7, 14));
    if (this.mode === 'pet') {
      return this.stroked > PET.belly ? alternate(5, 'belly2', 'belly1') : alternate(7, 'wag', 'blink');
    }
    if (this.mode === 'watch') return alternate(7, 'wag', 'awake');
    if (this.mode === 'sleep') return now % 3.6 < 1.5 ? 'breath' : 'sleep';
    if (now - this.since < 2.6) return alternate(6, 'wag', 'awake');
    if (now % 3.1 < 0.14) return 'blink';
    return now % 7 < 1 ? alternate(6, 'wag', 'awake') : 'awake';
  }
}
