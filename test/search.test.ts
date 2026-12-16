import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { PageData } from '../src/types.ts';
import { mapSearch } from '../src/viewer/search.ts';

const data: PageData = {
  config: { name: 'Acme', lang: 'en', sources: [], suggestions: {} },
  system: {},
  legacy: {},
  edges: [],
  caps: [{ id: 'buy', name: 'Aquisição', name_en: 'Purchasing' }],
  flows: [
    {
      id: 'checkout',
      name: 'Finalizar pedido',
      name_en: 'Place an order',
      confidence: 'verified',
      steps: [],
    },
  ],
  nodes: [
    { kind: 'repo', id: 'repo:web', name: 'web', files: [], loc: 1, hash: 'a' },
    {
      kind: 'module',
      id: 'web/api/orders',
      name: 'orders',
      files: [{ path: 'web/src/new.ts', loc: 1, hash: 'b' }],
      loc: 1,
      hash: 'b',
    },
    {
      kind: 'external',
      id: 'ext:orders',
      name: 'Orders service',
      system: 'queue',
      files: [],
      loc: 0,
      hash: 'c',
    },
  ],
};

test('search uses translated names, ignores accents and keeps navigation ids', () => {
  const search = mapSearch(data, 'pt');
  assert.equal(search('  AQUISICAO ')[0].id, 'cap:buy');
  assert.equal(search('pedido finalizar')[0].id, 'checkout');
  assert.equal(mapSearch(data, 'en')('place')[0].name, 'Place an order');
  assert.deepEqual(search('unmatched'), []);
});

test('search ranks names before paths and finds files by module and filename', () => {
  const search = mapSearch(data, 'en');
  assert.deepEqual(
    search('orders').map((item) => item.kind),
    ['module', 'external', 'file'],
  );
  assert.equal(search('new.ts orders')[0].id, 'web/api/orders#web/src/new.ts');
  assert.equal(search('queue')[0].id, 'ext:orders');
  assert.equal(search('web')[0].id, 'repo:web');
});
