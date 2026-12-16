const paths = {
  search: 'M20 20l-5-5 M17 10.5a6.5 6.5 0 1 1-13 0 6.5 6.5 0 1 1 13 0',
  sidebar: 'M5 4h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V6q0-2 2-2 M15 4v16',
  spark: 'M10 4Q9 12 2 13q7 1 8 9 1-8 8-9-7-1-8-9 M18 2v6m-3-3h6',
  layers: 'M12 3l10 5-10 5L2 8z M2 12l10 5 10-5 M2 16l10 5 10-5',
  repo: 'M6 17h13V3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12v-4 M9 7h6',
  route:
    'M9 5a3 3 0 1 1-6 0 3 3 0 1 1 6 0 M15 19a3 3 0 1 0 6 0 3 3 0 1 0-6 0 M9 5h6a3.5 3.5 0 0 1 0 7H9a3.5 3.5 0 0 0 0 7h6',
  down: 'M6 9l6 6 6-6',
  back: 'M20 12H4m7-7-7 7 7 7',
  close: 'M6 6l12 12M18 6 6 18',
  palette: 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  tag: 'M3 4h9l9 9-8 8-10-10z M8 8.5h.1',
  fit: 'M3 9V4h5m8 0h5v5m0 6v5h-5m-8 0H3v-5',
  plus: 'M5 12h14M12 5v14',
  minus: 'M5 12h14',
  orbit: 'M6 7c-6 2-6 8 4 10l-3-4m3 4-4 3 M18 17c6-2 6-8-4-10l3 4m-3-4 4-3',
  mouse: 'M5 10a7 7 0 0 1 14 0v4a7 7 0 0 1-14 0z M12 7v4',
  pointer: 'M4 3l6 17 3-7 7-3z M14 14l6 6',
  cube: 'M12 2 21 7v10l-9 5-9-5V7z M3 7l9 5 9-5 M12 12v10',
  edges:
    'M7 12a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0 M22 5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0 M22 19a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0 M7 11l10-5M7 13l10 5',
  system: 'M4 6a8 3 0 1 0 16 0 8 3 0 1 0-16 0v12a8 3 0 0 0 16 0V6 M4 12a8 3 0 0 0 16 0',
  file: 'M5 3h9l5 5v13H5z M14 3v6h5 M9 13h6m-6 4h4',
};
export type Icon = keyof typeof paths;
export const icon = (name: Icon) =>
  `<svg aria-hidden="true" class="icon" viewBox="0 0 24 24"><path d="${paths[name]}"/></svg>`;

export function renderIcons() {
  for (const el of document.querySelectorAll<HTMLElement>('[data-icon]'))
    el.outerHTML = icon(el.dataset.icon as Icon);
}
