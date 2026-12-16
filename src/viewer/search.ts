import type { PageData } from '../types.ts';
import { textOf } from '../types.ts';

export type Match = {
  id: string;
  name: string;
  kind: 'capability' | 'flowWord' | 'repo' | 'area' | 'module' | 'file' | 'external';
  context: string;
};

const normalize = (s: string) => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');

export function mapSearch(data: PageData, lang: 'en' | 'pt') {
  const entries: Match[] = [];
  const title = (item: { name: string; name_en?: string }) =>
    textOf(item, 'name', lang === 'pt' ? 'base' : 'en');
  for (const cap of data.caps)
    entries.push({ kind: 'capability', id: 'cap:' + cap.id, name: title(cap), context: '' });
  for (const flow of data.flows)
    entries.push({ kind: 'flowWord', id: flow.id, name: title(flow), context: '' });
  for (const n of data.nodes) {
    entries.push({
      kind: n.kind,
      id: n.id,
      name: n.name,
      context: n.kind === 'external' ? (n.system ?? '') : n.kind === 'repo' ? '' : n.id,
    });
    for (const file of n.files) {
      entries.push({
        kind: 'file',
        id: n.id + '#' + file.path,
        name: file.path.split('/').pop()!,
        context: file.path,
      });
    }
  }
  const index = entries.map((item) => ({
    item,
    name: normalize(item.name),
    text: normalize(item.name + ' ' + item.context + ' ' + item.id),
  }));
  return (query: string) => {
    const q = normalize(query.trim());
    if (!q) return entries.slice(0, 10);
    const words = q.split(/\s+/);
    const rank = (name: string) => (name === q ? 0 : name.startsWith(q) ? 1 : name.includes(q) ? 2 : 3);
    return index
      .filter((entry) => words.every((w) => entry.text.includes(w)))
      .sort((a, b) => rank(a.name) - rank(b.name))
      .slice(0, 40)
      .map((entry) => entry.item);
  };
}
