import { find, reducedMotion } from './dom';
import { clamp, lerp } from './math';

const STEPS: Readonly<Record<string, number>> = {
  ArrowDown: 1,
  ArrowRight: 1,
  PageDown: 1,
  ArrowUp: -1,
  ArrowLeft: -1,
  PageUp: -1,
};
/** Seconds a wheel gesture holds the page, so one gesture moves one section. */
const WHEEL_LOCK = 0.65;
const WHEEL_GESTURE_GAP = 0.14;
const WHEEL_INNER_GAP = 0.45;
const KEY_SCROLL = 160;

interface Stop {
  section: HTMLElement;
  link: HTMLAnchorElement;
  season: number;
}

/** The strip and the menu stay still while the middle scrolls, one section per screen. */
export function createPager(onSlide: (section: HTMLElement, offset: number) => void) {
  const rail = find('main');
  const thread = find('[data-thread]');
  const fan = find('[data-fan]');
  const language = find<HTMLAnchorElement>('[data-language]');
  const stops = [...rail.querySelectorAll<HTMLElement>('section')].map((section): Stop => ({
    section,
    link: find<HTMLAnchorElement>(`[data-tab-link="${section.dataset['tab'] ?? ''}"]`),
    season: Number(section.dataset['season']),
  }));
  const [first] = stops;
  if (!first) throw new Error('The page has no sections');
  const stop = (i: number) => stops[clamp(i, 0, stops.length - 1)] ?? first;
  const indexOf = (hash: string) => stops.findIndex(({ section }) => `#${section.id}` === hash);

  let active = Math.max(0, indexOf(location.hash));
  let season = 0;

  /** Scroll position counted in sections: 1.5 is halfway between the second and the third. */
  const position = () => {
    const y = rail.scrollTop;
    const i = Math.max(
      0,
      stops.findLastIndex(({ section }) => section.offsetTop <= y + 1),
    );
    const top = stop(i).section.offsetTop;
    const gap = stop(i + 1).section.offsetTop - top;
    return gap > 0 ? i + clamp((y - top) / gap) : i;
  };

  /** Place of the thread in the menu: the whole tab, or the part of it that belongs to a project. */
  const spot = ({ section, link }: Stop) => {
    const siblings = stops.filter((other) => other.link === link);
    const width = link.offsetWidth / siblings.length;
    return { x: link.offsetLeft + width * siblings.findIndex((other) => other.section === section), width };
  };

  const mark = () => {
    const current = stop(active);
    for (const { link } of stops) {
      if (link === current.link) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    }
    language.hash = active === 0 ? '' : current.section.id;
  };

  const slide = () => {
    const at = position();
    const from = stop(Math.floor(at));
    const to = stop(Math.floor(at) + 1);
    const share = at % 1;
    const a = spot(from);
    const b = spot(to);
    season = lerp(from.season, to.season, share);
    thread.style.transform = `translateX(${lerp(a.x, b.x, share)}px) scaleX(${lerp(a.width, b.width, share)})`;
    stops.forEach(({ section }, i) => onSlide(section, clamp(at - i, -1, 1)));
  };

  const behavior = () => (reducedMotion.matches ? 'instant' : 'smooth');
  const go = (i: number) => rail.scrollTo({ top: stop(i).section.offsetTop, behavior: behavior() });

  /** What is still out of sight in the current section. It only passes zero on short screens. */
  const remaining = (way: number) => {
    const { section } = stop(active);
    const y = rail.scrollTop - section.offsetTop;
    return way > 0 ? section.offsetHeight - rail.clientHeight - y : y;
  };

  rail.addEventListener(
    'scroll',
    () => {
      const next = Math.round(position());
      if (next !== active) {
        active = next;
        mark();
      }
      slide();
    },
    { passive: true },
  );

  document.addEventListener('click', (event) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || !(event.target instanceof Element)) return;
    const link = event.target.closest<HTMLAnchorElement>('a[href^="#"]');
    if (!link) return;
    event.preventDefault();
    history.replaceState(null, '', link.hash);
    go(indexOf(link.hash));
  });

  addEventListener('hashchange', () => {
    const i = indexOf(location.hash);
    if (i >= 0) go(i);
  });

  addEventListener('keydown', (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      go(event.key === 'Home' ? 0 : stops.length - 1);
      return;
    }
    const pressing = event.target instanceof Element && event.target.closest('a, button');
    const space = event.key === ' ' && !pressing ? (event.shiftKey ? -1 : 1) : 0;
    const way = STEPS[event.key] ?? space;
    if (way === 0) return;
    event.preventDefault();
    const hidden = remaining(way);
    if (hidden > 2) rail.scrollBy({ top: way * Math.min(hidden, KEY_SCROLL), behavior: behavior() });
    else go(active + way);
  });

  let lockedUntil = 0;
  let lastWheel = 0;
  let scrollingInside = false;
  addEventListener(
    'wheel',
    (event) => {
      if (event.ctrlKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
      event.preventDefault();
      const way = Math.sign(event.deltaY);
      const now = event.timeStamp / 1000;
      const pause = now - lastWheel;
      lastWheel = now;
      const hidden = remaining(way);
      if (now >= lockedUntil && hidden > 2) {
        scrollingInside = true;
        rail.scrollBy({ top: way * Math.min(hidden, Math.abs(event.deltaY)), behavior: 'instant' });
        return;
      }
      if (scrollingInside && pause < WHEEL_INNER_GAP) return;
      scrollingInside = false;
      const sameGesture = pause < WHEEL_GESTURE_GAP && now < lockedUntil + 0.4;
      if (now < lockedUntil || sameGesture) return;
      lockedUntil = now + WHEEL_LOCK;
      go(active + way);
    },
    { passive: false },
  );

  const layout = () => {
    rail.scrollTo({ top: stop(active).section.offsetTop, behavior: 'instant' });
    mark();
    slide();
    const projects = find('[data-tab-link="projetos"]');
    fan.style.setProperty('--tab', `${projects.offsetLeft + (projects.offsetWidth - fan.offsetWidth) / 2}px`);
  };
  document.fonts.ready.then(layout);

  return {
    layout,
    season: () => season,
    progress: () => clamp(rail.scrollTop / Math.max(1, rail.scrollHeight - rail.clientHeight)),
  };
}

export type Pager = ReturnType<typeof createPager>;
