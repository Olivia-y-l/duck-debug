import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeBaseUrl, resolveProvider } from '../lib/provider.js';

test('normalizeBaseUrl only accepts clean http(s) URLs', () => {
  assert.equal(normalizeBaseUrl('https://api.deepseek.com/'), 'https://api.deepseek.com');
  assert.equal(normalizeBaseUrl(' http://127.0.0.1:11434/v1/// '), 'http://127.0.0.1:11434/v1');
  assert.equal(normalizeBaseUrl('file:///etc/passwd'), null);
  assert.equal(normalizeBaseUrl('https://user:pass@example.com'), null);
  assert.equal(normalizeBaseUrl('not a url'), null);
  assert.equal(normalizeBaseUrl(''), null);
});

test('env config picks DeepSeek when its key exists', () => {
  const provider = resolveProvider({ DEEPSEEK_API_KEY: 'sk-deep' });
  assert.equal(provider.base, 'https://api.deepseek.com');
  assert.equal(provider.model, 'deepseek-chat');
  assert.equal(provider.key, 'sk-deep');
  assert.equal(provider.source, 'env');
});

test('env config falls back to OpenAI', () => {
  const provider = resolveProvider({ OPENAI_API_KEY: 'sk-openai' });
  assert.equal(provider.base, 'https://api.openai.com/v1');
  assert.equal(provider.model, 'gpt-4o-mini');
  assert.equal(provider.key, 'sk-openai');
});

test('browser override wins over env and needs no key', () => {
  const provider = resolveProvider(
    { DEEPSEEK_API_KEY: 'sk-deep' },
    { baseUrl: 'http://127.0.0.1:11434/v1/', model: 'qwen2.5-coder:7b', apiKey: '' },
  );
  assert.equal(provider.base, 'http://127.0.0.1:11434/v1');
  assert.equal(provider.model, 'qwen2.5-coder:7b');
  assert.equal(provider.key, '');
  assert.equal(provider.source, 'custom');
});

test('env key is never forwarded to a different host implicitly', () => {
  const provider = resolveProvider(
    { DEEPSEEK_API_KEY: 'sk-deep' },
    { baseUrl: 'https://example.com/v1', model: 'custom-model' },
  );
  assert.equal(provider.base, 'https://example.com/v1');
  assert.equal(provider.key, '');
});

test('same-host override may inherit the env key', () => {
  const provider = resolveProvider(
    { DEEPSEEK_API_KEY: 'sk-deep' },
    { baseUrl: 'https://api.deepseek.com/', model: 'deepseek-reasoner' },
  );
  assert.equal(provider.key, 'sk-deep');
});

test('invalid overrides are rejected instead of silently used', () => {
  assert.equal(resolveProvider({}, { baseUrl: 'file:///tmp/x' }).error, 'invalid_base_url');
  assert.equal(resolveProvider({}, { model: 'x'.repeat(201) }).error, 'invalid_model');
  assert.equal(resolveProvider({}, { apiKey: 123 }).error, 'invalid_api_key');
});

test('overriding only the key keeps the env endpoint', () => {
  const provider = resolveProvider(
    { DEEPSEEK_API_KEY: 'env-key' },
    { apiKey: 'browser-key' },
  );
  assert.equal(provider.base, 'https://api.deepseek.com');
  assert.equal(provider.key, 'browser-key');
  assert.equal(provider.source, 'custom');
});
