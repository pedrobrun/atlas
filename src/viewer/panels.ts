import { isStale } from '../types.ts';
import { D, externals, FLOW, modules, SOURCES } from './data.ts';
import { byId, esc } from './dom.ts';
import { invalidateLabels } from './labels.ts';
import { icon } from './icons.ts';
import { fmt, isKey, L, t } from './i18n.ts';
import { save, state } from './state.ts';
import { ancestors, view } from './tree.ts';
import { applyState, goTo, goUp, showFlow, stepBy } from './nav.ts';
import { buildScene, fitView, frameFocus, zoom } from './scene.ts';
import { captionHtml, detailsHtml } from './cards.ts';
import { repoDot } from './html.ts';
import { describeStatus, ensureDescribed, focusChat, renderChat } from './chat.ts';

const info = byId('info');
const translate = (key: string | undefined) => (key && isKey(key) ? t(key) : '');

function renderBar() {
  document.documentElement.lang = state.lang === 'en' ? 'en' : 'pt-BR';
  for (const el of document.querySelectorAll<HTMLElement>('[data-t]'))
    el.textContent = translate(el.dataset.t);
  for (const el of document.querySelectorAll<HTMLElement>('[data-label]')) {
    const label = translate(el.dataset.label);
    el.setAttribute('aria-label', label);
    if (el instanceof HTMLButtonElement) el.title = label;
  }
  for (const button of document.querySelectorAll<HTMLElement>('#lens button, #lang button')) {
    const setting = button.closest('#lens') ? state.lens : state.lang;
    button.setAttribute('aria-pressed', String(button.dataset.v === setting));
  }
  const flowSel = byId<HTMLSelectElement>('flowSel');
  const options = D.flows.map((f) => `<option value="${esc(f.id)}">${esc(L(f, 'name'))}</option>`);
  const flow = FLOW[state.flow];
  byId('flows').hidden = !options.length && !flow;
  byId('flows').classList.toggle('active', !!flow);
  flowSel.innerHTML = `<option value="">${flow ? t('exitFlow') : t('flows')}</option>` + options.join('');
  flowSel.value = state.flow;
  const focus = view.T[state.focus] || view.root;
  const path = [focus, ...ancestors(focus)].filter((n) => n.kind !== 'group').reverse();
  byId('crumbs').innerHTML = path
    .map((n, i) => {
      const current = i === path.length - 1 ? 'aria-current="location"' : '';
      return `<button data-focus="${esc(n.id)}" ${current} title="${esc(n.name)}">${esc(n.name)}</button>`;
    })
    .join('<span>›</span>');
  const back = byId('up');
  back.title = back.querySelector('span')!.textContent = flow ? t('exitFlow') : t('back');
  back.setAttribute('aria-label', back.title);
  back.hidden = focus === view.root && !state.flow && !state.sel && !state.hl?.length;
  const stale = modules.filter(isStale).length;
  const pill = byId('stalePill');
  pill.hidden = !stale;
  pill.textContent = `${stale} ${t('stale')}`;
  byId('stats').innerHTML = `${icon('cube')}${fmt(modules.length)} ${t('modules')}
    ${icon('edges')}${fmt(D.edges.length)} ${t('deps')}
    ${icon('system')}${fmt(externals.length)} ${t('externals').toLowerCase()}`;
}

export function renderUI() {
  renderBar();
  const subject = state.flow || state.sel || state.focus;
  const changed = info.dataset.subject !== subject;
  info.dataset.subject = subject;
  const active = document.activeElement;
  const stepButton =
    active instanceof HTMLElement ? active.closest<HTMLElement>('[data-step],[data-stepby]') : null;
  info.innerHTML = detailsHtml();
  if (changed) {
    info.scrollTop = 0;
    byId('caption').scrollTop = 0;
  }
  renderPanels();
  if (stepButton && state.flow) {
    const ds = stepButton.dataset;
    const selector = ds.stepby ? `[data-stepby="${ds.stepby}"]` : `[data-step="${state.step}"]`;
    const panel = state.panel === 'details' ? info : byId('caption');
    panel.querySelector<HTMLElement>(selector)?.focus({ preventScroll: true });
  }
  if (!changed && state.flow && state.panel === 'details')
    info.querySelector('.steps .on')?.scrollIntoView({ block: 'nearest' });
  renderChat();
  const selected = view.T[state.sel ?? ''];
  ensureDescribed(selected?.kind === 'file' ? selected.parent : view.T[state.focus]);
}

export function renderCaption() {
  const caption = byId('caption');
  const content = captionHtml(describeStatus);
  if (caption.innerHTML !== content) caption.innerHTML = content;
  caption.hidden = !content || state.panel === 'details';
  document.body.classList.toggle('captioned', !caption.hidden);
}

function renderPanels() {
  byId('card').hidden = state.panel !== 'details';
  byId('chat').hidden = state.panel !== 'ask';
  document.body.classList.toggle('paneled', !!state.panel);
  for (const b of document.querySelectorAll<HTMLElement>('[data-panel]'))
    b.setAttribute('aria-expanded', String(b.dataset.panel === state.panel));
  renderCaption();
  fitView();
}
function togglePanel(panel: 'ask' | 'details') {
  state.panel = state.panel === panel ? null : panel;
  renderPanels();
  save();
  if (state.panel === 'ask') focusChat();
  else if (!state.panel) document.querySelector<HTMLElement>(`[data-panel="${panel}"]`)?.focus();
}

function switchSetting(setting: 'lens' | 'lang', value: string) {
  if (setting === 'lang' && (value === 'en' || value === 'pt') && value !== state.lang) {
    state.lang = value;
    buildScene();
    applyState(true);
  }
  if (setting === 'lens' && (value === 'cap' || value === 'repo') && value !== state.lens) {
    state.lens = value;
    state.focus = 'root';
    state.sel = null;
    buildScene();
    applyState(true);
    frameFocus();
  }
}

function onClick(el: HTMLElement) {
  const ds = el.dataset;
  if (ds.panel === 'ask' || ds.panel === 'details') return togglePanel(ds.panel);
  if (ds.dismiss !== undefined && state.panel) return togglePanel(state.panel);
  if (ds.v) return switchSetting(el.closest('#lens') ? 'lens' : 'lang', ds.v);
  if (el.id === 'up') return goUp();
  if (el.id === 'stalePill') {
    const first = modules.find(isStale);
    return first && goTo(first.id);
  }
  if (ds.focus) return goTo(ds.focus);
  if (ds.flow !== undefined) return showFlow(ds.flow);
  if (ds.go) return goTo(ds.go);
  if (ds.step) {
    state.step = +ds.step;
    return applyState();
  }
  if (ds.stepby) return stepBy(+ds.stepby);
}

export function wirePanels() {
  byId('lens').hidden = !D.caps.length;
  const legend = byId<HTMLDetailsElement>('legend');
  legend.ontoggle = invalidateLabels;
  legend.open = !matchMedia('(max-width: 850px), (max-height: 600px)').matches;
  byId('sources').innerHTML = SOURCES.map(
    (s) =>
      `<button data-go="repo:${esc(s.id)}" title="${esc(s.name)}">${repoDot(s.id)}<span>${esc(s.name)}</span></button>`,
  ).join('');
  byId('fit').onclick = frameFocus;
  byId('zoomIn').onclick = () => zoom(0.8);
  byId('zoomOut').onclick = () => zoom(1.25);
  byId('toggleLabels').onclick = () => {
    const labels = byId('labels');
    labels.hidden = !labels.hidden;
    invalidateLabels();
    byId('toggleLabels').setAttribute('aria-pressed', String(!labels.hidden));
  };
  document.body.addEventListener('click', (e) => {
    const el =
      e.target instanceof Element &&
      e.target.closest<HTMLElement>(
        '[data-panel],[data-dismiss],[data-v],[data-focus],[data-flow],[data-go],[data-step],[data-stepby],#up,#stalePill',
      );
    if (el) onClick(el);
  });
  const flowSel = byId<HTMLSelectElement>('flowSel');
  flowSel.addEventListener('change', () => {
    showFlow(flowSel.value);
    flowSel.blur();
  });
}
