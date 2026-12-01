export const STORAGE_KEY = 'duck-debug:sessions:v1';
export const MAX_SESSIONS = 30;

export function createSessionId() {
  return `s_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function isSession(value) {
  return (
    value &&
    typeof value === 'object' &&
    typeof value.id === 'string' &&
    typeof value.title === 'string' &&
    Array.isArray(value.messages)
  );
}

export function loadSessions(storage = globalThis.localStorage) {
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(isSession)
      .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  } catch {
    return [];
  }
}

export function saveSession(session, storage = globalThis.localStorage) {
  const sessions = loadSessions(storage).filter((item) => item.id !== session.id);
  sessions.unshift(session);
  const trimmed = sessions
    .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))
    .slice(0, MAX_SESSIONS);
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
  } catch {
    // Quota or private mode: keep the in-memory session, just skip persistence.
  }
  return trimmed;
}

export function deleteSession(id, storage = globalThis.localStorage) {
  const sessions = loadSessions(storage).filter((session) => session.id !== id);
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(sessions));
  } catch {
    // ignore
  }
  return sessions;
}

export function latestSession(storage = globalThis.localStorage) {
  return loadSessions(storage)[0] || null;
}
