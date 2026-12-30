import { createAir } from './air';
import { Ball } from './ball';
import { setupCopyEmail } from './contact';
import { Dog } from './dog';
import { clock, find, isDark, reducedMotion } from './dom';
import { dress } from './dress';
import { setupLanguage } from './language';
import { light } from './light';
import { between } from './math';
import { createPager } from './pager';
import { createPainting, FLOOR } from './painting';
import { createScreens } from './screens';
import { Stage } from './stage';
import { setupTheme } from './theme';

const MAX_STEP_SECONDS = 0.034;
/** Seconds the city takes to grow around the dog. */
const OPENING_SECONDS = 4.2;
const FIRST_BALL_SECONDS = 0.6;

const root = document.documentElement;
const world = find('[data-world]');
const pointer: { x: number | null; y: number } = { x: null, y: 0 };

const painting = createPainting(find<HTMLCanvasElement>('[data-painting]'), () => {
  measure();
  if (reducedMotion.matches && !ball.heldBy('hand')) dog.sitBeside(ball.settle());
});
const air = createAir(find<HTMLCanvasElement>('[data-air]'));
const screens = createScreens();
const pager = createPager(screens.dissolve);
const stage = new Stage();
const ball = new Ball(find('[data-ball]'), stage, () => {
  if (reducedMotion.matches) dog.sitBeside(ball.settle());
  else dog.chase(clock());
});
const dog = new Dog(find('[data-dog]'), stage, ball, pointer);

/** The opening plays once per visit. A click, the wheel or a key skips it. */
const opening = {
  playing: root.classList.contains('wait'),
  start: 0,
  share: 0,
};
let mood = light(0, isDark());
let worn = '';
let shift = 0;
let ballFallsAt = 0;
let last = clock();

const progress = () => (reducedMotion.matches ? 0 : pager.progress());

const wear = () => {
  const key = `${pager.season().toFixed(3)} ${isDark()}`;
  if (key === worn) return;
  worn = key;
  mood = light(pager.season(), isDark());
  dress(mood, isDark());
};

const paint = (now: number) => {
  wear();
  const time = reducedMotion.matches ? 0 : now;
  painting.draw({
    progress: progress(),
    mood,
    dark: isDark(),
    time,
    open: opening.playing ? opening.share : 1,
  });
};

/** Moves the platforms with the scroll and returns how far the street went. */
const measure = () => {
  const next = painting.shift(progress());
  const moved = next - shift;
  shift = next;
  stage.update(world.clientWidth, world.clientHeight - FLOOR, painting.ledges(), shift);
  return moved;
};

const layout = () => {
  if (painting.resize(world.clientWidth, world.clientHeight)) {
    air.resize(world.clientWidth, world.clientHeight, FLOOR);
  }
  // The pager paints the backdrops near the screen, so they need their size first.
  screens.layout();
  pager.layout();
  measure();
  dog.fit();
  ball.fit();
  if (reducedMotion.matches && !ball.heldBy('hand')) dog.sitBeside(ball.settle());
  paint(clock());
};

const endOpening = (now: number) => {
  opening.playing = false;
  ballFallsAt = now + FIRST_BALL_SECONDS;
  dog.wake(now);
};

const playOpening = (now: number) => {
  if (!opening.start) return;
  const share = Math.min(1, (now - opening.start) / OPENING_SECONDS);
  opening.share = (1 - Math.cos(Math.PI * share)) / 2;
  dog.sleepAtCenter(now, share > 0.55);
  if (share === 1) endOpening(now);
};

const play = (dt: number, now: number) => {
  const moved = measure();
  if (moved) {
    ball.ride(moved);
    dog.ride(moved, now);
  }
  air.draw(dt, now, moved, { season: pager.season(), dark: isDark(), snow: mood.inks.cloudHi });
  if (ball.state.kind === 'flying' && now > ballFallsAt) {
    ball.fly(dt);
    if (ball.tempting && now > ballFallsAt + FIRST_BALL_SECONDS) dog.chase(now);
  }
  dog.think(dt, now);
  const paw = dog.pawPrint();
  if (paw) air.plant(paw.x - paw.face * between(10, 20), paw.y + between(6, 18), now, pager.season(), true);
};

const frame = () => {
  const now = clock();
  const dt = Math.min(MAX_STEP_SECONDS, now - last);
  last = now;
  if (opening.playing) playOpening(now);
  else if (reducedMotion.matches) dog.calmDown(now);
  else play(dt, now);
  if (!reducedMotion.matches) screens.frame(now);
  dog.draw(now);
  ball.draw();
  paint(now);
  requestAnimationFrame(frame);
};

const startOpening = () => {
  if (opening.start) return;
  opening.start = clock();
  root.classList.replace('wait', 'enter');
  setTimeout(() => root.classList.remove('enter'), 5600);
  try {
    sessionStorage.setItem('entered', '1');
  } catch {
    // Storage can be blocked. The opening then plays on every page.
  }
  const skip = () => {
    if (!opening.playing) return;
    root.classList.remove('enter');
    endOpening(clock());
  };
  for (const type of ['pointerdown', 'wheel', 'keydown'])
    addEventListener(type, skip, { passive: true, once: true });
};

let planted = { x: 0, y: 0 };
addEventListener(
  'pointermove',
  ({ pointerType, clientX: x, clientY: y }) => {
    if (pointerType !== 'mouse') return;
    if (!reducedMotion.matches && pointer.x !== null) air.blow(x, y, x - pointer.x, y - pointer.y);
    pointer.x = x;
    pointer.y = y;
    const still = reducedMotion.matches || opening.playing;
    if (still || !air.isGrass(y) || Math.hypot(x - planted.x, y - planted.y) < 11) return;
    planted = { x, y };
    air.plant(x + between(-8, 8), y + between(-4, 4), clock(), pager.season());
  },
  { passive: true },
);

const time = find('[data-clock] time');
const brasilia = new Intl.DateTimeFormat('pt-BR', {
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'America/Sao_Paulo',
});
const tellTime = () => {
  const hour = brasilia.format();
  if (time.textContent !== hour) time.textContent = hour;
};
tellTime();
setInterval(tellTime, 5000);
find('[data-clock]').hidden = false;

const theme = setupTheme(() => paint(clock()));
setupLanguage(() => {
  theme.describe();
  layout();
});
setupCopyEmail();
dog.x = world.clientWidth * (world.clientWidth < 640 ? 0.24 : 0.3);
ball.x = world.clientWidth * 0.74;
layout();
new ResizeObserver(layout).observe(find('main'));
if (opening.playing) {
  Promise.all([document.fonts.ready, painting.started]).then(startOpening);
  setTimeout(startOpening, 3000);
}
requestAnimationFrame(frame);
