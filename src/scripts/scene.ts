import { clamp, context2d, ease, find } from './dom';
import { RUNNING, SITTING, type Frame } from './dog';
import { ORANGE, bayer4, hexToRgb, setPixel, type Rgb } from './pixels';
import { isDark } from './theme';

/** Screen pixels per scene pixel. */
const PIXEL = 3;
const MIN_FRAME_SECONDS = 1 / 75;
const STILL_TIME = 6;
const GRAVITY = 230;
const DOG_GRAVITY = 190;
const SHADES: Record<'day' | 'night', readonly Rgb[]> = {
  day: ['#141414', '#4c4c4c', '#858585', '#b9b9b9', '#e3e3e3', '#ffffff'].map(hexToRgb),
  night: ['#0e0e0e', '#2b2b2b', '#565656', '#8d8d8d', '#c6c4c0', '#f3f0ea'].map(hexToRgb),
};
const BIRD_WINGS_UP = [[-2, 1], [-1, 0], [0, 0], [1, 0], [2, 1]] as const;
const BIRD_WINGS_DOWN = [[-2, -1], [-1, 0], [0, 0], [1, 0], [2, -1]] as const;

/** Where the yarn ball is: outside the scene, loose on the ground, or held by the pointer. */
type BallState = 'away' | 'loose' | 'held';

/** Stable noise from 0 to 1. */
const noise = (a: number, b: number) => {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
};

export function createScene() {
  const host = find('[data-scene]');
  const canvas = find<HTMLCanvasElement>('canvas', host);
  const sheet = find('[data-sheet]');
  const context = context2d(canvas);

  let width = 0;
  let height = 0;
  let image = context.createImageData(1, 1);
  /** Brightness per pixel, from 0 to 1, before dithering. */
  let light = new Float32Array();
  /** Pixels painted in flat orange. */
  let orange = new Uint8Array();
  let last = 0;
  let night = isDark() ? 1 : 0;

  const ball = { state: 'away' as BallState, x: 0, y: 0, vx: 0, vy: 0, angle: 0, pawIn: 0, grabIn: 0, seen: false };
  const pointer = { x: 0, y: 0 };
  const dog = { x: Number.NaN, target: 0, facing: 1, height: 0, vy: 0, idle: 3, running: false, hopIn: 0 };

  const resize = () => {
    const nextWidth = Math.ceil(canvas.clientWidth / PIXEL);
    const nextHeight = Math.ceil(canvas.clientHeight / PIXEL);
    if (nextWidth === 0 || nextHeight === 0) return false;
    if (nextWidth !== width || nextHeight !== height) {
      width = nextWidth;
      height = nextHeight;
      canvas.width = width;
      canvas.height = height;
      image = context.createImageData(width, height);
      light = new Float32Array(width * height);
      orange = new Uint8Array(width * height);
    }
    if (Number.isNaN(dog.x)) {
      dog.x = Math.round(width / 2);
      dog.target = dog.x;
    }
    return true;
  };

  const groundAt = (x: number) =>
    Math.round(height * 0.815 - Math.sin(x * 0.021 + 0.6) * height * 0.03 - Math.sin(x * 0.05) * height * 0.008);
  const groundUnder = (x: number) => groundAt(clamp(Math.round(x), 0, width - 1));

  /** Day and night spread from the moon while the theme changes. */
  const isNight = (x: number, y: number) => {
    if (night <= 0 || night >= 1) return night >= 1;
    const distance = Math.min(1, Math.hypot(x - width * 0.66, y - height * 0.3) / width);
    return noise(x >> 1, y >> 1) * 0.35 + distance * 0.65 < night;
  };

  const put = (x: number, y: number, nightLight: number, dayLight: number, isOrange = false) => {
    const px = Math.round(x);
    const py = Math.round(y);
    if (px < 0 || py < 0 || px >= width || py >= height) return;
    const index = py * width + px;
    light[index] = isNight(px, py) ? nightLight : dayLight;
    orange[index] = isOrange ? 1 : 0;
  };

  const paintLandscape = (time: number) => {
    const horizon = Math.round(height * 0.5);
    const moonX = Math.round(width * 0.66);
    const moonY = Math.round(height * 0.3);
    const moonRadius = Math.round(height * 0.135);
    orange.fill(0);

    for (let x = 0; x < width; x++) {
      const ground = groundAt(x);
      const farHills =
        horizon - height * 0.05 - Math.sin(x * 0.03 + 1) * height * 0.045 - Math.sin(x * 0.071) * height * 0.02;
      const nearHills = horizon + height * 0.01 - Math.max(0, Math.sin(x * 0.018 + 4.1)) * height * 0.1;

      for (let y = 0; y < height; y++) {
        const dark = isNight(x, y);
        const sky = dark ? 0 : 1;
        const toMoon = Math.hypot(x - moonX, (y - moonY) * 1.02);
        let value: number;
        if (y === ground) {
          value = dark ? 0.5 : 0.25;
        } else if (y > ground) {
          const depth = (y - ground) / (height - ground);
          const grain = noise(x, y);
          value = dark
            ? 0.34 - depth * 0.3 + (grain > 0.93 ? 0.4 : 0)
            : 0.5 - depth * 0.42 + (grain > 0.94 ? 0.45 : 0);
        } else if (y >= horizon) {
          const wave = Math.sin(x * 0.21 + y * 2.3 + time * 1.3) + Math.sin(x * 0.09 - y * 1.1 - time * 0.9);
          const reach = moonRadius * (0.6 + ((y - horizon) / height) * 2.6);
          const glow = Math.max(0, 1 - Math.abs(x - moonX) / reach);
          value = dark
            ? 0.07 + (wave > 1.1 ? 0.14 : 0) + (wave > 0.1 ? glow * 0.75 : 0)
            : 0.93 - (wave > 0.95 ? 0.2 : 0) - (wave > 0.3 ? glow * 0.5 : 0);
        } else if (toMoon < moonRadius) {
          const shade = (x - moonX + y - moonY) / (moonRadius * 2.6) + 0.5;
          value = dark ? 0.98 - shade * 0.3 : 0.82 - shade * 0.6;
        } else if (y >= nearHills) {
          value = dark ? 0.13 : 0.55;
        } else if (y >= farHills) {
          value = dark ? 0.2 : 0.76;
        } else {
          const halo = Math.min(1, (toMoon - moonRadius) / (height * 0.6));
          const cloud = Math.sin(x * 0.045 + time * 0.05 + y * 0.12) + Math.sin(x * 0.021 - y * 0.45);
          const star = noise(x, y + 900) > 0.9965 ? 0.75 : 0;
          value = dark ? 0.26 * (1 - halo) ** 2 + star : 1 - 0.3 * halo;
          if (cloud > 1.35) value += dark ? 0.13 : -0.14;
        }
        const fadeIn = clamp((y - 1) / (height * 0.3), 0, 1);
        light[y * width + x] = sky + (value - sky) * fadeIn;
      }
    }
  };

  const paintDetails = (time: number) => {
    for (let i = 0; i < 4; i++) {
      const x = ((time * (7 + i) + i * 61) % (width + 40)) - 20;
      const y = height * 0.2 + i * 5 + Math.sin(time + i * 2) * 3;
      if (isNight(clamp(Math.round(x), 0, width - 1), Math.round(y))) continue;
      const wings = Math.floor(time * 5 + i) % 2 ? BIRD_WINGS_DOWN : BIRD_WINGS_UP;
      for (const [dx, dy] of wings) put(x + dx, y + dy, 0.2, 0.2);
    }

    const shootingStar = time % 9;
    if (shootingStar < 0.7 && night > 0.9) {
      for (let i = 0; i < 13; i++) {
        const x = width * 0.12 + shootingStar * width * 0.55 - i;
        put(x, height * 0.16 + shootingStar * height * 0.2 - i * 0.42, 1 - i / 13, 1);
      }
    }

    for (let x = 0; x < width; x += 2) {
      const ground = groundAt(x);
      const blade = 1 + Math.floor(noise(x, 3) * 4);
      const sway = Math.round(Math.sin(time * 1.8 + x * 0.05) * 0.9);
      for (let y = 0; y < blade; y++) put(x + (y > 1 ? sway : 0), ground - y, 0.55, 0.18);
    }
  };

  const dragBall = (dt: number, ground: number) => {
    const follow = ease(dt, 26);
    const dx = (pointer.x - ball.x) * follow;
    const dy = (pointer.y - ball.y) * follow;
    ball.x += dx;
    ball.y += dy;
    ball.angle += dx / 4.5;
    if (dt > 0) {
      ball.vx = ball.vx * 0.7 + (dx / dt) * 0.3;
      ball.vy = clamp(ball.vy * 0.7 + (dy / dt) * 0.3, -170, 60);
    }
    const lift = ground - ball.y;
    const inReach = Math.abs(dog.x - ball.x) < 16 && lift > 7 && lift < 70;
    if (dog.hopIn < 0 && dog.height === 0 && inReach) {
      dog.vy = Math.min(135, 48 + lift * 1.7);
      dog.hopIn = 1 + Math.random() * 0.6;
    }
  };

  const rollBall = (dt: number, ground: number) => {
    ball.vy += GRAVITY * dt;
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    if (ball.y > ground) {
      ball.y = ground;
      ball.vy = ball.vy > 30 ? -ball.vy * 0.5 : 0;
      ball.vx *= Math.exp(-dt * 1.6);
    }
    if (ball.x < 9 || ball.x > width - 9) {
      ball.x = clamp(ball.x, 9, width - 9);
      ball.vx *= -0.8;
    }
    ball.angle += (ball.vx * dt) / 4.5;
    ball.pawIn -= dt;
    if (ball.pawIn < 0 && Math.abs(dog.x - ball.x) < 15 && ball.y > ground - 8) {
      const away = ball.x < width * 0.12 ? 1 : ball.x > width * 0.88 ? -1 : dog.facing;
      ball.vx = away * (55 + Math.random() * 75);
      ball.vy = -35 - Math.random() * 55;
      ball.pawIn = 1 + Math.random() * 1.4;
      if (dog.height === 0) dog.vy = 34;
    }
  };

  const moveBall = (dt: number) => {
    if (ball.state === 'away') return;
    const ground = groundUnder(ball.x) - 4;
    ball.grabIn -= dt;
    dog.hopIn -= dt;
    if (ball.state === 'held') dragBall(dt, ground);
    else rollBall(dt, ground);
    dog.target = ball.x;
    dog.idle = 2;
  };

  const moveDog = (dt: number) => {
    dog.idle -= dt;
    if (dog.idle < 0) {
      dog.target = 14 + Math.random() * (width - 28);
      dog.idle = 5 + Math.random() * 5;
    }
    const distance = clamp(dog.target, 15, width - 15) - dog.x;
    dog.running = Math.abs(distance) > (dog.running ? 1.5 : 7);
    if (dog.running) {
      dog.facing = Math.sign(distance);
      const speed = 46 + Math.min(60, Math.abs(distance) * 0.5);
      dog.x += dog.facing * Math.min(Math.abs(distance), dt * speed);
    }
    if (dog.vy || dog.height > 0) {
      dog.height += dog.vy * dt;
      dog.vy -= DOG_GRAVITY * dt;
      if (dog.height <= 0) {
        dog.height = 0;
        dog.vy = 0;
      }
    }
  };

  const dogFrame = (time: number): { frame: Frame; moving: boolean } => {
    const jumping = dog.height > 0;
    if (jumping || dog.running) {
      const step = jumping ? 0 : [0, 1, 2, 1][Math.floor(time * 11) % 4];
      return { frame: RUNNING[step ?? 0] ?? [], moving: true };
    }
    return { frame: SITTING[Math.floor(time * 5) % 2] ?? [], moving: false };
  };

  const paintDog = (time: number) => {
    const { frame, moving } = dogFrame(time);
    const columns = frame[0]?.length ?? 0;
    const left = Math.round(dog.x - columns / 2);
    const top = groundUnder(dog.x) - frame.length + 1 - Math.round(dog.height);
    const blinking = !moving && time % 4.3 < 0.16;
    const letterAt = (x: number, y: number) => {
      const letter = frame[y]?.[x];
      return letter === '.' ? undefined : letter;
    };

    for (let y = -1; y < frame.length; y++) {
      for (let x = -1; x <= columns; x++) {
        const sceneX = left + (dog.facing < 0 ? columns - 1 - x : x);
        const sceneY = top + y;
        const letter = letterAt(x, y);
        if (!letter) {
          const outlines =
            letterAt(x - 1, y) ?? letterAt(x + 1, y) ?? letterAt(x, y + 1) ?? letterAt(x, y - 1);
          if (outlines && sceneY < groundUnder(sceneX)) put(sceneX, sceneY, 0, 1);
          continue;
        }
        const closedEye = letter === 'E' && blinking && y > 6 && y < 9;
        if (letter === 'E' && !closedEye) put(sceneX, sceneY, 0, 0);
        else if (letter === 'H') put(sceneX, sceneY, 1, 1);
        else if (letter === 'W' || letter === 'P' || closedEye) put(sceneX, sceneY, 0.8, 0.8);
        else put(sceneX, sceneY, 1, 0, letter === 'S');
      }
    }
  };

  const paintBall = () => {
    if (ball.state === 'away') return;
    const angle = Math.round(ball.angle / (Math.PI / 4)) * (Math.PI / 4);
    for (let y = -4; y <= 4; y++) {
      for (let x = -4; x <= 4; x++) {
        const distance = Math.hypot(x, y);
        if (distance > 4.4) continue;
        const across = x * Math.cos(angle) + y * Math.sin(angle);
        const strand = distance < 3.6 && Math.abs(across % 2.6) < 0.75;
        put(ball.x + x, ball.y + y, 0.35, 0.3, !strand);
      }
    }
  };

  const present = () => {
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const index = y * width + x;
        if (orange[index]) {
          setPixel(image, index, ORANGE);
          continue;
        }
        const value = light[index] ?? 0;
        const shade =
          value >= 1 ? 5 : value <= 0 ? 0 : clamp(Math.round(value * 5 + bayer4(x, y) - 0.5), 0, 5);
        const dark = isNight(x, y);
        const color = (dark ? SHADES.night : SHADES.day)[shade] ?? ORANGE;
        setPixel(image, index, color, shade === (dark ? 0 : 5) ? 0 : 255);
      }
    }
    context.putImageData(image, 0, 0);
  };

  const paint = (time: number) => {
    paintLandscape(time);
    paintDetails(time);
    paintDog(time);
    paintBall();
    present();
  };

  const isCovered = () => sheet.getBoundingClientRect().bottom > innerHeight + 20;

  const toScene = (event: PointerEvent) => {
    const { left, top } = canvas.getBoundingClientRect();
    return { x: (event.clientX - left) / PIXEL, y: (event.clientY - top) / PIXEL };
  };

  const callDog = (x: number) => {
    dog.target = x;
    dog.idle = 5;
  };

  host.addEventListener('pointermove', (event) => {
    const { x, y } = toScene(event);
    if (ball.state === 'away') {
      callDog(x);
      return;
    }
    if (event.pointerType !== 'mouse') return;
    pointer.x = x;
    pointer.y = y;
    const touching = Math.hypot(x - ball.x, y - ball.y) < 13;
    if (ball.state === 'loose' && ball.grabIn <= 0 && (!ball.seen || touching)) {
      ball.state = 'held';
      ball.seen = true;
    }
    host.dataset['ball'] = ball.state;
  });

  host.addEventListener('pointerdown', (event) => {
    const { x } = toScene(event);
    switch (ball.state) {
      case 'held':
        ball.state = 'loose';
        ball.grabIn = 0.7;
        ball.vx = clamp(ball.vx * 1.1 + (ball.vx < 0 ? -30 : 30), -200, 200);
        ball.vy = Math.min(-70, ball.vy);
        ball.pawIn = 0.8;
        host.dataset['ball'] = ball.state;
        return;
      case 'loose':
        ball.vx = clamp((x - ball.x) * 1.15, -190, 190);
        ball.vy = -95;
        ball.pawIn = 1.1;
        return;
      case 'away':
        callDog(x);
        if (dog.height === 0) dog.vy = 58;
    }
  });

  host.addEventListener('pointerleave', () => {
    if (ball.state === 'held') ball.state = 'loose';
    ball.seen = false;
  });

  return {
    frame(time: number) {
      const elapsed = time - last;
      if (elapsed < MIN_FRAME_SECONDS || isCovered() || !resize()) return;
      last = time;
      const dt = Math.min(0.1, elapsed);
      const goal = isDark() ? 1 : 0;
      night += Math.sign(goal - night) * Math.min(Math.abs(goal - night), dt * 1.25);
      moveBall(dt);
      moveDog(dt);
      paint(time);
    },
    still() {
      if (!resize()) return;
      night = isDark() ? 1 : 0;
      ball.state = 'away';
      dog.height = 0;
      dog.running = false;
      paint(STILL_TIME);
    },
    /** Takes the ball at a point given in CSS pixels from the top left of the scene. */
    catchBall(x: number, y: number) {
      ball.state = 'loose';
      ball.x = x / PIXEL;
      ball.y = y / PIXEL;
      ball.vx = 26;
      ball.vy = -20;
    },
    releaseBall() {
      ball.state = 'away';
      delete host.dataset['ball'];
    },
  };
}
