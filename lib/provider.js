export const DEFAULT_BASE = 'https://api.openai.com/v1';
export const DEFAULT_MODEL = 'gpt-4o-mini';
export const DEEPSEEK_BASE = 'https://api.deepseek.com';
export const DEEPSEEK_MODEL = 'deepseek-chat';

export function normalizeBaseUrl(value) {
  if (typeof value !== 'string' || value.trim() === '') return null;
  if (value.length > 500) return null;
  let url;
  try {
    url = new URL(value.trim());
  } catch {
    return null;
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
  if (url.username || url.password) return null;
  return url.href.replace(/\/+$/, '');
}

/**
 * Environment config is the default. A request may override base URL, model
 * and key (the browser settings panel does this); overrides live only in that
 * request and are never written to disk by the server.
 */
export function resolveProvider(env = process.env, override = null) {
  const envBase = normalizeBaseUrl(
    env.DUCK_BASE_URL || (env.DEEPSEEK_API_KEY ? DEEPSEEK_BASE : DEFAULT_BASE),
  );
  if (!envBase) return { error: 'invalid_env_base' };

  const isDeepSeek = envBase.includes('deepseek');
  const envKey =
    env.DUCK_API_KEY ||
    (isDeepSeek ? env.DEEPSEEK_API_KEY : env.OPENAI_API_KEY) ||
    env.OPENAI_API_KEY ||
    '';
  const envModel = env.DUCK_MODEL || (isDeepSeek ? DEEPSEEK_MODEL : DEFAULT_MODEL);

  let base = envBase;
  let key = envKey;
  let model = envModel;
  let source = 'env';

  if (override && typeof override === 'object') {
    if (override.baseUrl !== undefined && override.baseUrl !== '') {
      const normalized = normalizeBaseUrl(override.baseUrl);
      if (!normalized) return { error: 'invalid_base_url' };
      base = normalized;
      source = 'custom';
      // Never forward the environment key to a different host. Only inherit it
      // when the override points at the same endpoint the env key belongs to.
      if (override.apiKey === undefined && normalized !== envBase) key = '';
    }
    if (override.model !== undefined && override.model !== '') {
      if (typeof override.model !== 'string' || override.model.length > 200) {
        return { error: 'invalid_model' };
      }
      model = override.model.trim();
      source = 'custom';
    }
    if (override.apiKey !== undefined) {
      if (typeof override.apiKey !== 'string' || override.apiKey.length > 4096) {
        return { error: 'invalid_api_key' };
      }
      key = override.apiKey.trim();
      source = 'custom';
    }
  }

  return { base, key, model, source };
}
