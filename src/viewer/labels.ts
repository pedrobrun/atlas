import { byId } from './dom.ts';
import { state } from './state.ts';

function priority(el: HTMLElement) {
  if (el.matches('.now') || el.dataset.node === state.sel) return 5;
  if (el.matches('.ctx,.arc')) return 0;
  if (el.matches('.step,.hl,.big')) return 4;
  if (el.matches('.ext')) return 3;
  return el.matches('.small') ? 1 : 2;
}

// A new projection needs a collision pass while the camera and boxes settle.
// Avoid measuring labels on idle frames.
let layoutUntil = 0;
export function invalidateLabels() {
  layoutUntil = performance.now() + 1200;
}

export function layoutLabels(container: HTMLElement) {
  if (performance.now() > layoutUntil) return;
  const bounds = container.getBoundingClientRect();
  const labels = Array.from(container.children, (el) => el as HTMLElement)
    .filter((el) => el.style.display !== 'none')
    .map((el) => ({
      el,
      rect: el.getBoundingClientRect(),
      priority: priority(el),
    }))
    .sort((a, b) => b.priority - a.priority);
  const occupied = ['tools', 'up', 'controls', 'legend', 'caption']
    .map((id) => byId(id).getBoundingClientRect())
    .filter((r) => r.width);
  // A short horizontal shift can rescue a label while keeping it over its box.
  for (const { el, rect, priority } of labels) {
    rect.x -= parseFloat(el.style.translate) || 0;
    const shift = Math.round(rect.width * 0.42);
    const candidates = priority >= 2 ? [0, -shift, shift] : [0];
    const offset = candidates.find(
      (dx) =>
        rect.left + dx >= bounds.left + 3 &&
        rect.right + dx <= bounds.right - 3 &&
        rect.top >= bounds.top &&
        rect.bottom <= bounds.bottom &&
        !occupied.some(
          (o) =>
            rect.left + dx < o.right + 4 &&
            rect.right + dx > o.left - 4 &&
            rect.top < o.bottom + 3 &&
            rect.bottom > o.top - 3,
        ),
    );
    el.style.visibility = offset === undefined ? 'hidden' : '';
    if (offset !== undefined) {
      el.style.translate = offset + 'px';
      rect.x += offset;
      occupied.push(rect);
    }
  }
}
