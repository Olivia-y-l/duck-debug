import test from 'node:test';
import assert from 'node:assert/strict';
import { redactSecrets, redactMany } from '../js/redact.js';

test('redacts common API keys', () => {
  const result = redactSecrets('key sk-abcdefghijklmnopqrstuvwxyz123456 end');
  assert.equal(result.count, 1);
  assert.equal(result.text, 'key [REDACTED] end');
});

test('redacts bearer tokens and named secrets', () => {
  const result = redactSecrets(
    'Authorization: Bearer abcdefghijklmnopqrstuvwxyz\napi_key=super-secret-value\npassword: hunter2hunter2',
  );
  assert.ok(result.count >= 3);
  assert.ok(!result.text.includes('abcdefghijklmnopqrstuvwxyz'));
  assert.ok(!result.text.includes('super-secret-value'));
  assert.ok(!result.text.includes('hunter2hunter2'));
});

test('redacts credentials inside connection strings', () => {
  const result = redactSecrets('postgres://user:supersecret@db.example.com:5432/app');
  assert.equal(result.count, 1);
  assert.equal(result.text, 'postgres://user:[REDACTED]@db.example.com:5432/app');
});

test('leaves ordinary text alone', () => {
  const result = redactSecrets('const answer = 42; console.log(answer)');
  assert.equal(result.count, 0);
  assert.equal(result.text, 'const answer = 42; console.log(answer)');
});

test('redactMany keeps roles and counts', () => {
  const result = redactMany([
    { role: 'user', content: 'token=abcdefgh12345678' },
    { role: 'assistant', content: '检查这一行' },
  ]);
  assert.equal(result.count, 1);
  assert.equal(result.items[0].role, 'user');
  assert.equal(result.items[1].content, '检查这一行');
});
