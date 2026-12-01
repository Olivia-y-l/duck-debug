import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ProjectStore } from '../lib/projects.js';

function temp(t) {
  const dir = mkdtempSync(join(tmpdir(), 'duck-projects-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

test('adds, lists and deduplicates projects by root', (t) => {
  const dir = temp(t);
  const projectDir = join(dir, 'app');
  mkdirSync(projectDir);
  let clock = 1000;
  const store = new ProjectStore({ file: join(dir, 'projects.json'), now: () => (clock += 1) });
  const first = store.add(projectDir);
  assert.equal(first.name, 'app');
  assert.equal(store.list().length, 1);
  const again = store.add(projectDir);
  assert.equal(again.id, first.id);
  assert.equal(store.list().length, 1);
});

test('persists projects and rejects bad roots', (t) => {
  const dir = temp(t);
  const projectDir = join(dir, 'app');
  mkdirSync(projectDir);
  const file = join(dir, 'projects.json');
  const store = new ProjectStore({ file });
  const project = store.add(projectDir);
  const reloaded = new ProjectStore({ file });
  assert.equal(reloaded.get(project.id).root, projectDir);
  assert.throws(() => store.add(join(dir, 'missing')), /invalid_directory/);
});

test('removing a project only removes the registry entry', (t) => {
  const dir = temp(t);
  const projectDir = join(dir, 'app');
  mkdirSync(projectDir);
  writeFileSync(join(projectDir, 'keep.txt'), 'keep');
  const store = new ProjectStore({ file: join(dir, 'projects.json') });
  const project = store.add(projectDir);
  assert.equal(store.remove(project.id), true);
  assert.equal(store.get(project.id), null);
  assert.equal(store.remove('nope'), false);
});
