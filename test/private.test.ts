import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';

test('the guard rejects absolute links in the working tree, index and past commits', (t) => {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'guard-'));
  t.after(() => fs.rmSync(cwd, { recursive: true, force: true }));
  const git = (...args: string[]) => execFileSync('git', args, { cwd, stdio: 'ignore' });
  const check = () =>
    spawnSync(path.resolve(import.meta.dirname, '../scripts/check-private.sh'), [], {
      cwd,
      encoding: 'utf8',
    });
  const link = path.join(cwd, 'link');
  git('init', '-q');
  fs.writeFileSync(path.join(cwd, '.private-terms'), 'forbidden-word\n');
  fs.copyFileSync(path.resolve(import.meta.dirname, '../.gitignore'), path.join(cwd, '.gitignore'));
  fs.symlinkSync(cwd, path.join(cwd, 'node_modules'));
  git('check-ignore', 'node_modules');
  const commit = () => git('-c', 'user.name=Test', '-c', 'user.email=', 'commit', '-q', '-m', 'fixture');
  git('add', '.gitignore');
  commit();
  fs.symlinkSync('.gitignore', link);
  assert.equal(check().status, 0);
  fs.unlinkSync(link);
  fs.symlinkSync(cwd, link);
  const blocked = () => {
    const result = check();
    assert.equal(result.status, 1);
    assert.match(result.stderr, /absolute symlink/);
  };
  blocked();
  git('add', 'link');
  fs.unlinkSync(link);
  blocked();
  commit();
  git('add', '-u');
  commit();
  blocked();
});
