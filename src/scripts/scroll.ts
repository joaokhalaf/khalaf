import { clamp, ease, find, reducedMotion, type Pointer } from './dom';

const LINE_HEIGHT = 18;

export const maxScroll = () => document.documentElement.scrollHeight - innerHeight;

/** Inertia for the mouse wheel and the contact link. Touch and keyboard keep the native scroll. */
export function createScroller(pointer: Pointer) {
  const contact = find('#contato');
  let position = 0;
  let target = 0;
  let gliding = false;

  const glideTo = (y: number) => {
    if (!gliding) {
      position = scrollY;
      gliding = true;
    }
    target = clamp(y, 0, maxScroll());
  };

  const wheelPixels = (event: WheelEvent) => {
    if (event.deltaMode === WheelEvent.DOM_DELTA_LINE) return event.deltaY * LINE_HEIGHT;
    if (event.deltaMode === WheelEvent.DOM_DELTA_PAGE) return event.deltaY * innerHeight;
    return event.deltaY;
  };

  addEventListener(
    'wheel',
    (event) => {
      pointer.by = 'mouse';
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      const sideways = Math.abs(event.deltaX) > Math.abs(event.deltaY);
      if (reducedMotion.matches || event.ctrlKey || sideways) return;
      const delta = wheelPixels(event);
      const from = gliding ? target : scrollY;
      if (!gliding && (delta < 0 ? from <= 0 : from >= maxScroll() - 1)) return;
      event.preventDefault();
      glideTo(from + delta);
    },
    { passive: false },
  );

  document.addEventListener('click', (event) => {
    const link = event.target instanceof Element && event.target.closest('a[href="#contato"]');
    if (!link || reducedMotion.matches) return;
    event.preventDefault();
    glideTo(maxScroll());
    contact.focus({ preventScroll: true });
  });

  const stop = () => {
    gliding = false;
  };
  addEventListener('keydown', stop);
  addEventListener('pointerdown', stop);

  return {
    frame(dt: number) {
      if (!gliding) return;
      target = Math.min(target, maxScroll());
      position += (target - position) * ease(dt, 7.5);
      if (Math.abs(target - position) < 0.4) {
        position = target;
        gliding = false;
      }
      scrollTo({ top: position, behavior: 'instant' });
    },
  };
}
