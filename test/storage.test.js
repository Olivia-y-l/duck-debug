import test from 'node:test';
import assert from 'node:assert/strict';
import {
  STORAGE_KEY,
  MAX_SESSIONS,
  createSessionId,
  loadSessions,
  saveSession,
  deleteSession,
  latestSession,
} from '../js/storage.js';

function memoryStorage() {
  const map = new Map();
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => map.set(key, value),
  };
}

function session(id, updatedAt, title = id) {
  return { id, title, messages: [], updatedAt };
}

test('saves, lists and updates sessions', () => {
  const storage = memoryStorage();
  saveSession(session('a', 1, '第一个 Bug'), storage);
  saveSession(session('b', 2, '第二个 Bug'), storage);
  assert.deepEqual(loadSessions(storage).map((s) => s.id), ['b', 'a']);

  saveSession({ ...session('a', 3, '第一个 Bug'), solved: true }, storage);
  assert.equal(latestSession(storage).id, 'a');
  assert.equal(loadSessions(storage).length, 2);
  assert.equal(latestSession(storage).solved, true);
});

test('ignores corrupt storage and invalid entries', () => {
  const storage = memoryStorage();
  storage.setItem(STORAGE_KEY, '{not json');
  assert.deepEqual(loadSessions(storage), []);

  storage.setItem(STORAGE_KEY, JSON.stringify([{ nope: true }, session('ok', 1)]));
  assert.deepEqual(loadSessions(storage).map((s) => s.id), ['ok']);
});

test('deletes sessions', () => {
  const storage = memoryStorage();
  saveSession(session('a', 1), storage);
  saveSession(session('b', 2), storage);
  deleteSession('a', storage);
  assert.deepEqual(loadSessions(storage).map((s) => s.id), ['b']);
});

test('caps stored sessions', () => {
  const storage = memoryStorage();
  for (let i = 0; i < MAX_SESSIONS + 4; i += 1) {
    saveSession(session(`s${i}`, i), storage);
  }
  assert.equal(loadSessions(storage).length, MAX_SESSIONS);
  assert.equal(latestSession(storage).id, `s${MAX_SESSIONS + 3}`);
});

test('session ids are unique enough', () => {
  const ids = new Set(Array.from({ length: 50 }, () => createSessionId()));
  assert.equal(ids.size, 50);
});
