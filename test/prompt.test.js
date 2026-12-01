import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SYSTEM_PROMPT,
  DEMO_QUESTIONS,
  buildMessages,
  demoReply,
  expressionForApiReply,
} from '../js/prompt.js';
import { EXPRESSIONS } from '../js/persona.js';

test('system prompt keeps the duck Socratic and opinionated', () => {
  assert.match(SYSTEM_PROMPT, /黑框眼镜/);
  assert.match(SYSTEM_PROMPT, /每次只问一个问题/);
  assert.match(SYSTEM_PROMPT, /不要直接给修复代码/);
  assert.match(SYSTEM_PROMPT, /嘴有一点毒/);
  assert.ok(SYSTEM_PROMPT.length > 120);
});

test('buildMessages prepends the system prompt and keeps order', () => {
  const history = [
    { role: 'user', content: '我的循环死掉了' },
    { role: 'assistant', content: '能稳定复现吗？' },
    { role: 'user', content: '能' },
  ];
  const messages = buildMessages(history);
  assert.equal(messages.length, 4);
  assert.deepEqual(messages[0], { role: 'system', content: SYSTEM_PROMPT });
  assert.deepEqual(messages.slice(1), history);
  assert.notEqual(messages, history);
});

test('buildMessages does not mutate the input', () => {
  const history = [{ role: 'user', content: 'x' }];
  buildMessages(history);
  assert.equal(history.length, 1);
});

test('buildMessages injects recorded evidence as context', () => {
  const messages = buildMessages(
    [{ role: 'user', content: '看看这个' }],
    { evidence: [{ type: '日志', text: 'TypeError at line 3' }] },
  );
  assert.equal(messages.length, 3);
  assert.equal(messages[0].role, 'system');
  assert.match(messages[1].content, /TypeError at line 3/);
  assert.equal(messages[2].content, '看看这个');
});

test('buildMessages injects the current phase instruction', () => {
  const messages = buildMessages([{ role: 'user', content: '试试' }], { phase: 'experiment' });
  assert.equal(messages.length, 3);
  assert.match(messages[1].content, /当前调试阶段：实验/);
  assert.match(messages[1].content, /等待结果/);
  assert.equal(messages[2].content, '试试');
});

test('demo questions are single questions with a valid expression', () => {
  assert.equal(DEMO_QUESTIONS.length, 9);
  for (const question of DEMO_QUESTIONS) {
    assert.ok(question.text.length > 10);
    assert.ok(!question.text.includes('\n'));
    assert.ok(EXPRESSIONS[question.expression], `unknown expression ${question.expression}`);
  }
});

test('demoReply cycles and never throws on odd turns', () => {
  assert.equal(demoReply(0), DEMO_QUESTIONS[0]);
  assert.equal(demoReply(DEMO_QUESTIONS.length), DEMO_QUESTIONS[0]);
  assert.equal(demoReply(-5), DEMO_QUESTIONS[0]);
  assert.equal(demoReply(2), DEMO_QUESTIONS[2]);
});

test('API replies map to a matching face', () => {
  assert.equal(expressionForApiReply('找到了？用一句话说说为什么。'), 'solved');
  assert.equal(expressionForApiReply('把完整日志贴出来。'), 'analyzing');
  assert.equal(expressionForApiReply('你确定这个变量真的是你以为的值吗？'), 'skeptical');
  assert.equal(expressionForApiReply('别急，先看看环境。'), 'concerned');
  assert.equal(expressionForApiReply('继续说。'), 'thinking');
});
