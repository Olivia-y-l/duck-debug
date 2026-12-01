import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { dirname, extname, isAbsolute, join, normalize, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { resolveProvider } from './lib/provider.js';

const root = dirname(fileURLToPath(import.meta.url));
const port = Number(process.env.PORT || 4174);

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.json': 'application/json; charset=utf-8',
  '.ico': 'image/x-icon',
};

function sendJson(res, status, data) {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(data));
}

async function readBody(req, limit = 1024 * 1024) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > limit) throw new Error('payload too large');
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString('utf8');
}

function envProvider() {
  return resolveProvider(process.env);
}

async function callChat({ base, key, model }, messages, { maxTokens = 400, temperature = 0.5 } = {}) {
  const headers = { 'content-type': 'application/json' };
  if (key) headers.authorization = `Bearer ${key}`;

  const response = await fetch(`${base}/chat/completions`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ model, messages, temperature, max_tokens: maxTokens }),
    signal: AbortSignal.timeout(120_000),
  });

  const text = await response.text();
  if (!response.ok) {
    const error = new Error('llm_failed');
    error.status = response.status;
    error.detail = text.slice(0, 300);
    throw error;
  }

  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('llm_invalid_json');
  }
  const content = data?.choices?.[0]?.message?.content?.trim();
  if (!content) throw new Error('empty_response');
  return content;
}

async function proxyStream(req, res, provider, messages) {
  const controller = new AbortController();
  res.on('close', () => controller.abort());

  const headers = { 'content-type': 'application/json' };
  if (provider.key) headers.authorization = `Bearer ${provider.key}`;

  const upstream = await fetch(`${provider.base}/chat/completions`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      model: provider.model,
      messages,
      temperature: 0.5,
      max_tokens: 400,
      stream: true,
    }),
    signal: controller.signal,
  });

  if (!upstream.ok) {
    const text = await upstream.text().catch(() => '');
    const error = new Error('llm_failed');
    error.status = upstream.status;
    error.detail = text.slice(0, 300);
    throw error;
  }

  const type = upstream.headers.get('content-type') || '';
  if (!type.includes('text/event-stream')) {
    const text = await upstream.text();
    const data = JSON.parse(text);
    const content = data?.choices?.[0]?.message?.content?.trim();
    if (!content) throw new Error('empty_response');
    sendJson(res, 200, { content, model: provider.model });
    return;
  }

  res.writeHead(200, {
    'content-type': 'text/event-stream; charset=utf-8',
    'cache-control': 'no-cache, no-transform',
    connection: 'keep-alive',
    'x-accel-buffering': 'no',
  });
  res.flushHeaders?.();

  const reader = upstream.body.getReader();
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      if (res.destroyed || res.writableEnded) break;
      res.write(Buffer.from(value));
    }
  } finally {
    if (!res.writableEnded) res.end();
  }
}

async function handleChat(req, res) {
  let payload;
  try {
    payload = JSON.parse(await readBody(req));
  } catch {
    sendJson(res, 400, { error: 'invalid_json' });
    return;
  }

  const provider = resolveProvider(process.env, payload.provider);
  if (provider.error) {
    sendJson(res, 400, { error: provider.error });
    return;
  }
  if (!provider.key && provider.source === 'env') {
    sendJson(res, 503, { error: 'no_api_key', demo: true });
    return;
  }

  const messages = Array.isArray(payload.messages) ? payload.messages : [];
  if (payload.stream) {
    try {
      await proxyStream(req, res, provider, messages);
    } catch (error) {
      if (!res.headersSent) {
        sendJson(res, 502, {
          error: error.message,
          status: error.status,
          detail: error.detail,
        });
      } else if (!res.writableEnded) {
        res.end();
      }
    }
    return;
  }

  try {
    const content = await callChat(provider, messages);
    sendJson(res, 200, { content, model: provider.model });
  } catch (error) {
    sendJson(res, 502, {
      error: error.message,
      status: error.status,
      detail: error.detail,
    });
  }
}

async function handleTest(req, res) {
  let payload;
  try {
    payload = JSON.parse(await readBody(req));
  } catch {
    sendJson(res, 400, { error: 'invalid_json' });
    return;
  }

  const provider = resolveProvider(process.env, payload.provider);
  if (provider.error) {
    sendJson(res, 400, { error: provider.error });
    return;
  }
  if (!provider.key && provider.source === 'env') {
    sendJson(res, 503, { error: 'no_api_key', demo: true });
    return;
  }

  const started = Date.now();
  try {
    await callChat(
      provider,
      [{ role: 'user', content: '只回复 OK，不要解释。' }],
      { maxTokens: 8, temperature: 0 },
    );
    sendJson(res, 200, {
      ok: true,
      model: provider.model,
      base: provider.base,
      latencyMs: Date.now() - started,
    });
  } catch (error) {
    sendJson(res, 502, {
      error: error.message,
      status: error.status,
      detail: error.detail,
    });
  }
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${port}`);

  if (url.pathname === '/api/health') {
    const { key, model, base } = envProvider();
    sendJson(res, 200, { ready: Boolean(key), model, base, demo: !key });
    return;
  }

  if (url.pathname === '/api/chat' && req.method === 'POST') {
    await handleChat(req, res);
    return;
  }

  if (url.pathname === '/api/test' && req.method === 'POST') {
    await handleTest(req, res);
    return;
  }

  let pathname;
  try {
    pathname = decodeURIComponent(url.pathname);
  } catch {
    res.writeHead(400, { 'content-type': 'text/plain; charset=utf-8' }).end('bad request');
    return;
  }
  const file = normalize(join(root, pathname === '/' ? 'index.html' : pathname));
  const relativePath = relative(root, file);
  if (relativePath.startsWith('..') || isAbsolute(relativePath)) {
    res.writeHead(403).end('forbidden');
    return;
  }

  try {
    const body = await readFile(file);
    res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream' });
    res.end(body);
  } catch {
    res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
    res.end('not found');
  }
});

server.listen(port, '127.0.0.1', () => {
  const { ready, model } = envProvider();
  console.log(`duck-debug: http://127.0.0.1:${port}`);
  console.log(ready ? `model: ${model}` : 'no API key — demo mode (or configure in the UI)');
});
