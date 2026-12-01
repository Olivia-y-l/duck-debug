import test from 'node:test';
import assert from 'node:assert/strict';
import { SYSTEM_PROMPT, buildMessages, DEMO_QUESTIONS, demoReply } from '../js/prompt.js';

test('system prompt keeps the duck Socratic', () => {
  assert.match(SYSTEM_PROMPT, /每次只问一个问题/);
  assert.match(SYSTEM_PROMPT, /不要直接给修复代码/);
  assert.ok(SYSTEM_PROMPT.length > 80);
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

test('demo questions are single questions, not lists', () => {
  assert.ok(DEMO_QUESTIONS.length >= 6);
  for (const question of DEMO_QUESTIONS) {
    assert.ok(question.length > 8);
    assert.ok(!question.includes('\n'));
  }
});

test('demoReply cycles and never throws on odd turns', () => {
  assert.equal(demoReply(0), DEMO_QUESTIONS[0]);
  assert.equal(demoReply(DEMO_QUESTIONS.length), DEMO_QUESTIONS[0]);
  assert.equal(demoReply(-5), DEMO_QUESTIONS[0]);
  assert.equal(demoReply(2), DEMO_QUESTIONS[2]);
});
