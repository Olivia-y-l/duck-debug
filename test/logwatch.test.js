import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { LogWatcher } from '../lib/logwatch.js';

test('emits new error lines and ignores noise', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'duck-log-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const file = join(dir, 'debug.log');
  writeFileSync(file, 'all good\nTypeError: cannot read token\n');
  const events = [];
  const watcher = new LogWatcher({
    file,
    fromStart: true,
    onEvent: (event) => events.push(event),
  });
  watcher.start();
  watcher.stop();
  assert.equal(events.length, 1);
  assert.match(events[0].message, /TypeError/);
  assert.equal(events[0].type, 'error');
});

test('does not replay old content when starting at the end', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'duck-log-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const file = join(dir, 'debug.log');
  writeFileSync(file, 'Error: old\n');
  const events = [];
  const watcher = new LogWatcher({ file, onEvent: (event) => events.push(event) });
  watcher.start();
  watcher.stop();
  assert.equal(events.length, 0);
});
