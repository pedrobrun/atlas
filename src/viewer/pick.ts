import * as THREE from 'three';
import { modLabel } from './data.ts';
import { byId, esc } from './dom.ts';
import { L, t } from './i18n.ts';
import { state } from './state.ts';
import type { TreeNode } from './tree.ts';
import { descOf, ENTER, view } from './tree.ts';
import { PICKABLE, stepModules } from './roles.ts';
import { applyState, goUp, open, stepBy } from './nav.ts';
import { camera, viewport, setGlow } from './scene.ts';
import { drawArcs } from './arcs.ts';

const ray = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const tip = byId('tip');

function priority(n: TreeNode) {
  let depth = 0;
  for (let p = n.parent; p; p = p.parent) depth++;
  return view.roles[n.id] === 'closed' ? depth + 10 : depth;
}
function pick(ev: MouseEvent): TreeNode | null {
  const label = document.elementFromPoint(ev.clientX, ev.clientY)?.closest<HTMLElement>('[data-node]');
  if (label?.dataset.node) return view.T[label.dataset.node];
  const rect = viewport.getBoundingClientRect();
  pointer.set(
    ((ev.clientX - rect.left) / rect.width) * 2 - 1,
    -((ev.clientY - rect.top) / rect.height) * 2 + 1,
  );
  ray.setFromCamera(pointer, camera);
  const owner = new Map<THREE.Object3D, TreeNode>();
  for (const n of Object.values(view.T)) {
    if (n.gfx && n.kind !== 'group' && PICKABLE.has(view.roles[n.id])) owner.set(n.gfx.mesh, n);
  }
  const hits = ray
    .intersectObjects([...owner.keys()], false)
    .map((hit) => ({ node: owner.get(hit.object)!, distance: hit.distance }));
  hits.sort((a, b) => priority(b.node) - priority(a.node) || a.distance - b.distance);
  return hits[0]?.node ?? null;
}

function hint(n: TreeNode) {
  if (view.roles[n.id] === 'district') return t('clickFocus');
  if (ENTER.has(n.kind)) return t('clickOpen');
  return n.kind === 'file' ? `${n.file.loc} ${t('lines')} · ${n.file.hash}` : '';
}
function showTip(n: TreeNode, ev: MouseEvent) {
  const d = descOf(n);
  const summary = d ? L(d, 'biz') || L(d, 'tech') : '';
  const title = n.kind === 'module' ? modLabel(n.id) : n.name;
  tip.innerHTML = `<b>${esc(title)}</b>${summary ? `<span>${esc(summary)}</span>` : ''}<em>${hint(n)}</em>`;
  tip.hidden = false;
  tip.style.left = Math.min(ev.clientX + 16, innerWidth - tip.offsetWidth - 10) + 'px';
  tip.style.top = Math.max(8, Math.min(ev.clientY + 18, innerHeight - tip.offsetHeight - 10)) + 'px';
}

function hover(n: TreeNode | null, canvas: HTMLElement) {
  if (n === view.hovered) return;
  if (view.hovered) setGlow(view.hovered);
  view.hovered = n;
  if (n) setGlow(n, true);
  canvas.style.cursor = n ? 'pointer' : 'grab';
  drawArcs();
}

function click(n: TreeNode) {
  tip.hidden = true;
  if (state.flow) {
    const step = stepModules().indexOf(n.id);
    if (step >= 0) {
      state.step = step;
      applyState();
      return;
    }
    state.flow = '';
  }
  open(n);
}

export function wirePicking() {
  const canvas = viewport;
  canvas.addEventListener('pointermove', (ev) => {
    if (ev.buttons || ev.pointerType === 'touch') return;
    const n = pick(ev);
    hover(n, canvas);
    if (n) showTip(n, ev);
    else tip.hidden = true;
  });
  const clearHover = () => {
    tip.hidden = true;
    hover(null, canvas);
  };
  canvas.addEventListener('pointerleave', clearHover);
  let down: { x: number; y: number } | null = null;
  canvas.addEventListener('pointerdown', (ev) => {
    clearHover();
    down = ev.isPrimary && ev.button === 0 ? { x: ev.clientX, y: ev.clientY } : null;
  });
  canvas.addEventListener('pointerup', (ev) => {
    if (!down || Math.hypot(ev.clientX - down.x, ev.clientY - down.y) > 5) return;
    const n = pick(ev);
    if (n) click(n);
  });
  canvas.addEventListener('dblclick', (ev) => {
    if (!pick(ev)) goUp();
  });
  addEventListener('keydown', (e) => {
    if (e.target instanceof HTMLElement && e.target.closest('textarea, input, select')) return;
    if (e.key === 'Escape') goUp();
    if (state.flow && (e.key === 'ArrowRight' || e.key === 'ArrowLeft'))
      stepBy(e.key === 'ArrowRight' ? 1 : -1);
  });
}
