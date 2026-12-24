import { setupCopyEmail, setupDog } from './contact';
import { reducedMotion, type Pointer } from './dom';
import { createFollowers } from './followers';
import { createPrints } from './prints';
import { createScene } from './scene';
import { createScroller } from './scroll';
import { setupTheme } from './theme';
import { createThread } from './thread';

const MAX_STEP_SECONDS = 0.05;

const pointer: Pointer = { by: matchMedia('(hover: none)').matches ? 'touch' : 'mouse', x: -1, y: -1 };
const scroller = createScroller(pointer);
const scene = createScene();
const thread = createThread({ onLand: scene.catchBall, onLift: scene.releaseBall });
const prints = createPrints(pointer);
const followers = createFollowers(pointer);
let request = 0;
let last = 0;

const settle = () => {
  thread.finish();
  prints.finish();
  followers.hide();
  scene.still();
};

const frame = (now: number) => {
  request = requestAnimationFrame(frame);
  const time = now / 1000;
  const dt = Math.min(MAX_STEP_SECONDS, time - last);
  last = time;
  scroller.frame(dt);
  thread.frame(dt);
  prints.frame(dt);
  followers.frame(dt, prints.hovered());
  scene.frame(time);
};

const restart = () => {
  cancelAnimationFrame(request);
  thread.layout();
  if (reducedMotion.matches) settle();
  else request = requestAnimationFrame(frame);
};

addEventListener('pointermove', (event) => {
  if (event.pointerType !== 'mouse') {
    pointer.by = 'touch';
    return;
  }
  pointer.by = 'mouse';
  pointer.x = event.clientX;
  pointer.y = event.clientY;
  if (!reducedMotion.matches) prints.tilt(event);
});
addEventListener('pointerdown', (event) => {
  if (event.pointerType === 'touch') pointer.by = 'touch';
});
addEventListener('keydown', (event) => {
  if (event.key === 'Tab') pointer.by = 'keyboard';
});
document.documentElement.addEventListener('pointerleave', () => {
  pointer.x = -1;
  pointer.y = -1;
});

setupTheme(() => {
  if (reducedMotion.matches) scene.still();
});
setupCopyEmail();
setupDog();

reducedMotion.addEventListener('change', restart);
new ResizeObserver(() => {
  thread.layout();
  if (reducedMotion.matches) settle();
}).observe(document.body);
restart();
