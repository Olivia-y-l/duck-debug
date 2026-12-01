import test from 'node:test';
import assert from 'node:assert/strict';
import { MAX_HINTS, hintPrompt, demoHint } from '../js/hints.js';

test('hint prompts climb without giving code', () => {
  assert.equal(MAX_HINTS, 3);
  for (let level = 1; level <= MAX_HINTS; level += 1) {
    const prompt = hintPrompt(level);
    assert.ok(prompt.length > 15);
    assert.match(prompt, /不要(直接)?给修复代码/);
  }
  assert.notEqual(hintPrompt(1), hintPrompt(2));
  assert.notEqual(hintPrompt(2), hintPrompt(3));
});

test('hint levels are clamped', () => {
  assert.equal(hintPrompt(0), hintPrompt(1));
  assert.equal(hintPrompt(99), hintPrompt(3));
  assert.equal(demoHint(-1).text, demoHint(1).text);
  assert.equal(demoHint(99).expression, 'analyzing');
});
