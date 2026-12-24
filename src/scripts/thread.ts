import { clamp, ease, find } from './dom';

interface Box {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

/** Path length already drawn when the thread reaches a page height. */
interface Stop {
  y: number;
  length: number;
}

interface Events {
  /** The ball reached the end, at this point of the scene. */
  onLand: (x: number, y: number) => void;
  onLift: () => void;
}

const LOOP = 14;
const LANDING_MARGIN = 3;

/** The dog's scarf unravels down the page as an orange thread, with the yarn ball at its tip. */
export function createThread({ onLand, onLift }: Events) {
  const yarn = find<SVGPathElement>('[data-yarn]');
  const ball = find<SVGGElement>('[data-ball]');
  const spin = find<SVGGElement>('[data-ball-spin]');
  const column = find('[data-column]');
  const dog = find('[data-dog]');
  const intro = find('[data-intro]');
  const title = find('[data-contact-title]');
  const sheet = find('[data-sheet]');
  const scene = find('[data-scene]');
  const projects = [...document.querySelectorAll('[data-project]')];
  const measure = document.createElementNS('http://www.w3.org/2000/svg', 'path');

  let stops: Stop[] = [];
  let total = 0;
  let drawn = 0;
  let landed = false;
  let landing = { x: 0, y: 0 };

  const layout = () => {
    const origin = document.body.getBoundingClientRect();
    const box = (element: Element): Box => {
      const rect = element.getBoundingClientRect();
      return {
        left: rect.left - origin.left,
        right: rect.right - origin.left,
        top: rect.top - origin.top,
        bottom: rect.bottom - origin.top,
      };
    };

    const col = box(column);
    const start = box(dog);
    const cards = projects.map(box);
    const heading = box(title);
    const sceneTop = box(sheet).bottom;
    const wide = origin.width > 760;
    const inset = wide ? 2 : 10;
    const left = col.left + inset;
    const right = col.right - inset;
    const center = (col.left + col.right) / 2;

    let path = `M${start.left + 29} ${start.bottom - 19}`;
    let x = right;
    let y = start.top + 140;
    stops = [{ y: start.bottom - 19, length: 0 }];

    const add = (segment: string, end: number) => {
      path += segment;
      measure.setAttribute('d', path);
      stops.push({ y: end, length: measure.getTotalLength() });
      y = end;
    };

    /** Hangs down one side with a slight sway. */
    const hang = (end: number) => {
      const from = y;
      const count = Math.max(1, Math.round((end - from) / 190));
      const step = (end - from) / count;
      const sway = (wide ? 6 : 3) * clamp((step - 40) / 120, 0, 1);
      for (let i = 0; i < count; i++) {
        const top = from + step * i;
        const bend = x + (i % 2 ? -sway : sway);
        add(
          `C${x} ${top + step * 0.2} ${bend} ${top + step * 0.3} ${bend} ${top + step * 0.5}` +
            `S${x} ${top + step * 0.8} ${x} ${top + step}`,
          top + step,
        );
      }
    };

    /** Crosses to the other side with a loop in the middle. */
    const cross = (toX: number, end: number) => {
      const side = toX > x ? 1 : -1;
      const gap = LOOP * 0.8;
      const base = (y + end) / 2 + LOOP;
      add(
        `C${x} ${base + 4} ${center - side * (gap + LOOP * 5)} ${base + LOOP * 2.1} ${center - side * gap} ${base}` +
          `C${center + side * LOOP * 4.2} ${base - LOOP * 3} ${center - side * LOOP * 4.2} ${base - LOOP * 3} ${center + side * gap} ${base}` +
          `C${center + side * (gap + LOOP * 5)} ${base + LOOP * 2.1} ${toX} ${base - LOOP * 0.4} ${toX} ${end}`,
        end,
      );
      x = toX;
    };

    add(
      `C${start.left + 72} ${start.bottom - 34} ${start.left + 130} ${start.top - 26} ${start.left + 190} ${start.top + 14}` +
        `S${right - 90} ${start.top - 14} ${right - 46} ${start.top + 8}S${right} ${y - 70} ${right} ${y}`,
      y,
    );

    let hangTo = box(intro).bottom - 104;
    let gapToNext = 56;
    for (const card of cards) {
      hang(hangTo);
      cross(x === right ? left : right, card.top - gapToNext);
      hangTo = card.bottom + 12;
      gapToNext = 14;
    }
    hang(hangTo);
    cross(right, Math.max(hangTo + 88, heading.top - 10));
    hang(heading.bottom - 8);

    const underline = heading.bottom + 18;
    add(
      `C${right} ${underline + 22} ${center + 120} ${underline - 12} ${center} ${underline}` +
        `S${col.left + 70} ${underline + 12} ${col.left + 28} ${underline - 2}` +
        `C${col.left} ${underline - 16} ${left} ${underline - 8} ${left} ${underline + 60}`,
      underline + 60,
    );
    x = left;
    hang(sceneTop - 20);

    const tipX = col.left + (col.right - col.left) * 0.3;
    const tipY = sceneTop + scene.offsetHeight * 0.8;
    add(`C${left} ${sceneTop + 70} ${tipX - 30} ${sceneTop + 30} ${tipX} ${tipY}`, tipY);

    landing = { x: tipX, y: tipY - sceneTop };
    yarn.setAttribute('d', path);
    total = measure.getTotalLength();
  };

  const lengthAt = (y: number) => {
    let previous: Stop | undefined;
    for (const stop of stops) {
      if (y < stop.y) {
        if (!previous) return 0;
        const share = (y - previous.y) / (stop.y - previous.y);
        return previous.length + (stop.length - previous.length) * share;
      }
      previous = stop;
    }
    return total;
  };

  const paint = (ballInScene: boolean) => {
    yarn.setAttribute('stroke-dasharray', `${Math.max(0, drawn)} 99999`);
    const tip = yarn.getPointAtLength(drawn);
    const scale = 2 - (0.5 * drawn) / total;
    const turn = Math.round(drawn / 18 / (Math.PI / 4)) * 45;
    ball.setAttribute('transform', `translate(${tip.x.toFixed(1)} ${tip.y.toFixed(1)}) scale(${scale.toFixed(2)})`);
    spin.setAttribute('transform', `rotate(${turn})`);
    ball.style.opacity = ballInScene ? '0' : '1';
  };

  return {
    layout,
    frame(dt: number) {
      const page = document.body.getBoundingClientRect();
      const nearEnd = clamp(1 - (page.bottom - innerHeight) / 300, 0, 1);
      const goal = lengthAt(innerHeight * (0.6 + 0.4 * nearEnd) - page.top);
      const rest = goal - drawn;
      drawn += Math.sign(rest) * Math.min(Math.abs(rest), Math.max(Math.abs(rest) * ease(dt, 4), dt * 60));

      const arrived = drawn > total - LANDING_MARGIN;
      if (arrived !== landed) {
        landed = arrived;
        if (landed) onLand(landing.x, landing.y);
        else onLift();
      }
      paint(landed);
    },
    finish() {
      drawn = total;
      paint(false);
    },
  };
}
