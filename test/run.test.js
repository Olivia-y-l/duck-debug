import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { runProjectCommand } from '../lib/run.js';

test('captures stdout and exit code', async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'duck-run-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const result = await runProjectCommand(dir, 'node -e "console.log(42)"');
  assert.equal(result.code, 0);
  assert.equal(result.failed, false);
  assert.match(result.output, /42/);
  assert.ok(result.durationMs >= 0);
});

test('marks non-zero commands as failed and keeps stderr', async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'duck-run-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const result = await runProjectCommand(dir, 'node -e "console.error(\'boom\'); process.exit(2)"');
  assert.equal(result.code, 2);
  assert.equal(result.failed, true);
  assert.match(result.output, /boom/);
});

test('rejects an empty command without spawning', async () => {
  const result = await runProjectCommand(process.cwd(), '   ');
  assert.equal(result.failed, true);
});
