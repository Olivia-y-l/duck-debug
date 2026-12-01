import test from 'node:test';
import assert from 'node:assert/strict';
import {
  EXPRESSIONS,
  EXPRESSION_IDS,
  MOOD_ORDER,
  IDLE_LINES,
  isExpression,
  expressionForReply,
  expressionForUserText,
} from '../js/persona.js';

test('every expression has the full character sheet', () => {
  assert.equal(EXPRESSION_IDS.length, 8);
  for (const id of EXPRESSION_IDS) {
    const meta = EXPRESSIONS[id];
    assert.ok(meta.label.length > 0);
    assert.match(meta.tag, /^[A-Z ?!]+$/);
    assert.ok(meta.line.length > 2);
    assert.ok(meta.hint.length > 5);
  }
});

test('mood order covers all expressions exactly once', () => {
  assert.deepEqual([...MOOD_ORDER].sort(), [...EXPRESSION_IDS].sort());
  assert.equal(new Set(MOOD_ORDER).size, MOOD_ORDER.length);
});

test('isExpression only accepts known ids', () => {
  assert.equal(isExpression('skeptical'), true);
  assert.equal(isExpression('sarcastic'), false);
  assert.equal(isExpression(''), false);
});

test('reply text picks the right face', () => {
  assert.equal(expressionForReply('找到原因了，是缓存。'), 'solved');
  assert.equal(expressionForReply('先加一行日志看看。'), 'analyzing');
  assert.equal(expressionForReply('你确定吗？'), 'skeptical');
  assert.equal(expressionForReply('别急，环境不一样。'), 'concerned');
  assert.equal(expressionForReply('哦——原来如此。'), 'idea');
  assert.equal(expressionForReply('继续说。'), 'thinking');
});

test('the user can set the mood before the reply lands', () => {
  assert.equal(expressionForUserText('找到了，是缓存没清'), 'solved');
  assert.equal(expressionForUserText('又崩了，急死我了'), 'concerned');
  assert.equal(expressionForUserText('完全没头绪'), 'thinking');
  assert.equal(expressionForUserText('今天天气不错'), null);
});

test('idle lines exist for the tap easter egg', () => {
  assert.ok(IDLE_LINES.length >= 3);
  for (const line of IDLE_LINES) assert.ok(line.length > 3);
});
