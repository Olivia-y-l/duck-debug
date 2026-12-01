import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  createProjectFile,
  isInside,
  listTree,
  readProjectFile,
  safeProjectPath,
} from '../lib/workspace.js';

function temp(t) {
  const dir = mkdtempSync(join(tmpdir(), 'duck-workspace-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

test('path containment rejects traversal', (t) => {
  const dir = temp(t);
  assert.equal(isInside(dir, join(dir, 'ok.txt')), true);
  assert.equal(isInside(dir, join(dir, '..', 'escape.txt')), false);
  assert.equal(safeProjectPath(dir, '../escape.txt'), null);
  assert.equal(safeProjectPath(dir, 'src/app.js'), join(dir, 'src', 'app.js'));
});

test('lists a tree while hiding heavy and secret directories', (t) => {
  const dir = temp(t);
  mkdirSync(join(dir, 'src'));
  mkdirSync(join(dir, 'node_modules'));
  writeFileSync(join(dir, 'src', 'app.js'), 'console.log(1)');
  writeFileSync(join(dir, 'README.md'), '# hi');
  writeFileSync(join(dir, '.env'), 'SECRET=1');
  const tree = listTree(dir, { depth: 2 });
  const names = tree.map((node) => node.name);
  assert.ok(names.includes('src'));
  assert.ok(names.includes('README.md'));
  assert.ok(!names.includes('node_modules'));
  assert.ok(!names.includes('.env'));
});

test('reads and creates files safely', (t) => {
  const dir = temp(t);
  const created = createProjectFile(dir, 'docs/note.md', '# Note');
  assert.equal(created.path, 'docs/note.md');
  const read = readProjectFile(dir, 'docs/note.md');
  assert.equal(read.content, '# Note');
  assert.throws(() => createProjectFile(dir, 'docs/note.md', 'x'), /file_exists/);
  assert.throws(() => readProjectFile(dir, '../x'), /file_not_found/);
  assert.throws(() => createProjectFile(dir, '../x', 'x'), /invalid_path/);
});
