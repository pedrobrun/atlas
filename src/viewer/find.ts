import { D } from './data.ts';
import { byId, esc } from './dom.ts';
import { icon } from './icons.ts';
import { t } from './i18n.ts';
import { goTo, showFlow } from './nav.ts';
import { mapSearch } from './search.ts';
import type { Match } from './search.ts';
import { state } from './state.ts';

const icons = {
  capability: 'layers',
  repo: 'repo',
  area: 'palette',
  module: 'cube',
  external: 'system',
  file: 'file',
  flowWord: 'route',
} as const;

export function wireSearch() {
  const dialog = byId<HTMLDialogElement>('search');
  const input = byId<HTMLInputElement>('query');
  const list = byId('matches');
  let search: ReturnType<typeof mapSearch>;
  let matches: Match[] = [];
  let active = 0;
  function select(index: number) {
    list.children[active]?.setAttribute('aria-selected', 'false');
    active = index;
    const option = list.children[index];
    if (!option) return input.removeAttribute('aria-activedescendant');
    option.setAttribute('aria-selected', 'true');
    input.setAttribute('aria-activedescendant', option.id);
    option.scrollIntoView({ block: 'nearest' });
  }
  function update() {
    matches = search(input.value);
    list.innerHTML = matches
      .map(
        ({ name, kind, context }, i) => `<div role="option" id="result-${i}" data-index="${i}">
      ${icon(icons[kind])}<div>${esc(name)}${context ? `<small>${esc(context)}</small>` : ''}</div><span>${t(kind)}</span></div>`,
      )
      .join('');
    byId('emptySearch').hidden = !!matches.length;
    select(0);
  }
  function open() {
    search = mapSearch(D, state.lang);
    input.value = '';
    input.placeholder = t('query');
    dialog.showModal();
    update();
  }
  function choose(index: number) {
    const match = matches[index];
    if (!match) return;
    dialog.close();
    if (match.kind === 'flowWord') showFlow(match.id);
    else goTo(match.id);
  }
  byId('find').addEventListener('click', open);
  dialog.querySelector('button')!.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) dialog.close();
  });
  list.addEventListener('click', (e) => {
    const option = e.target instanceof Element && e.target.closest<HTMLElement>('[data-index]');
    if (option) choose(Number(option.dataset.index));
  });
  input.addEventListener('input', update);
  dialog.addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (e.target !== input || e.isComposing) return;
    if (e.key === 'Enter') choose(active);
    if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && matches.length) {
      e.preventDefault();
      select((active + (e.key === 'ArrowDown' ? 1 : -1) + matches.length) % matches.length);
    }
  });
  addEventListener('keydown', (e) => {
    if (e.target instanceof Element && e.target.closest('input,textarea,select')) return;
    if (e.key === '/' || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k')) {
      e.preventDefault();
      open();
    }
  });
}
