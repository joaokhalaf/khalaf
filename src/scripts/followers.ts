import { clamp, ease, find, type Pointer } from './dom';
import type { HoveredProject } from './prints';

interface Follower {
  x: number;
  y: number;
  toX: number;
  toY: number;
  shown: number;
  visible: boolean;
}

const HIDDEN = 0.05;
const PREVIEW_WIDTH = 232;

const follower = (): Follower => ({ x: 0, y: 0, toX: 0, toY: 0, shown: 0, visible: false });

function approach(item: Follower, dt: number, fadeSpeed: number) {
  item.x += (item.toX - item.x) * ease(dt, 12);
  item.y += (item.toY - item.y) * ease(dt, 12);
  item.shown += (Number(item.visible) - item.shown) * ease(dt, fadeSpeed);
}

/** The project label next to the pointer and the company card under its link. */
export function createFollowers(pointer: Pointer) {
  const pill = find('[data-pill]');
  const pillName = find('b', pill);
  const pillLine = find('span', pill);
  const card = find('[data-preview-card]');
  const link = find('[data-preview]');
  const label = follower();
  const preview = follower();

  const showPreview = (clientX: number) => {
    const origin = document.body.getBoundingClientRect();
    const lastLine = [...link.getClientRects()].at(-1);
    if (!lastLine) return;
    preview.toX = clamp(clientX - origin.left - 110, 12, origin.width - PREVIEW_WIDTH);
    preview.toY = lastLine.bottom - origin.top + 12;
    if (!preview.visible && preview.shown < HIDDEN) {
      preview.x = preview.toX;
      preview.y = preview.toY + 14;
    }
    preview.visible = true;
  };

  const hidePreview = () => {
    preview.visible = false;
  };

  link.addEventListener('pointermove', (event) => {
    if (event.pointerType === 'mouse') showPreview(event.clientX);
  });
  link.addEventListener('pointerleave', hidePreview);
  link.addEventListener('focus', () => {
    if (!link.matches(':focus-visible')) return;
    const { left, right } = link.getBoundingClientRect();
    showPreview((left + right) / 2);
  });
  link.addEventListener('blur', hidePreview);

  return {
    frame(dt: number, project: HoveredProject | null) {
      const origin = document.body.getBoundingClientRect();
      label.visible = project !== null;
      if (project) {
        label.toX = pointer.x - origin.left;
        label.toY = pointer.y - origin.top;
        if (label.shown < HIDDEN) {
          label.x = label.toX;
          label.y = label.toY;
        }
        pillName.textContent = project.name;
        pillLine.textContent = project.line;
      }
      approach(label, dt, 14);
      approach(preview, dt, 12);

      const x = clamp(label.x - 22, 8, origin.width - pill.offsetWidth - 8);
      pill.style.transform = `translate(${x.toFixed(1)}px, ${(label.y - 17).toFixed(1)}px) scale(${(0.7 + 0.3 * label.shown).toFixed(3)})`;
      pill.style.opacity = label.shown.toFixed(2);

      const lean = (preview.toX - preview.x) * 0.06;
      card.style.transform = `translate(${preview.x.toFixed(1)}px, ${preview.y.toFixed(1)}px) rotate(${lean.toFixed(2)}deg) scale(${(0.86 + 0.14 * preview.shown).toFixed(3)})`;
      card.style.opacity = preview.shown.toFixed(2);
    },
    hide() {
      label.visible = false;
      label.shown = 0;
      preview.visible = false;
      preview.shown = 0;
      pill.style.opacity = '0';
      card.style.opacity = '0';
    },
  };
}
