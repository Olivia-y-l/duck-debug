import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { dirname, extname, isAbsolute, join, normalize, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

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

function provider() {
  const base = (
    process.env.DUCK_BASE_URL ||
    (process.env.DEEPSEEK_API_KEY ? 'https://api.deepseek.com' : 'https://api.openai.com/v1')
  ).replace(/\/+$/, '');
  const isDeepSeek = base.includes('deepseek');
  const key =
    process.env.DUCK_API_KEY ||
    (isDeepSeek ? process.env.DEEPSEEK_API_KEY : process.env.OPENAI_API_KEY) ||
    process.env.OPENAI_API_KEY ||
    '';
  const model =
    process.env.DUCK_MODEL || (isDeepSeek ? 'deepseek-chat' : 'gpt-4o-mini');
  return { base, key, model };
}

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

async function handleChat(req, res) {
  const { key, base, model } = provider();
  if (!key) {
    sendJson(res, 503, { error: 'no_api_key', demo: true });
    return;
  }

  let payload;
  try {
    payload = JSON.parse(await readBody(req));
  } catch {
    sendJson(res, 400, { error: 'invalid_json' });
    return;
  }

  const messages = Array.isArray(payload.messages) ? payload.messages : [];
  try {
    const response = await fetch(`${base}/chat/completions`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${key}`,
      },
      body: JSON.stringify({ model, messages, temperature: 0.5, max_tokens: 400 }),
      signal: AbortSignal.timeout(120_000),
    });

    if (!response.ok) {
      const body = await response.text().catch(() => '');
      sendJson(res, 502, { error: 'llm_failed', status: response.status, detail: body.slice(0, 300) });
      return;
    }

    const data = await response.json();
    const content = data?.choices?.[0]?.message?.content?.trim();
    if (!content) {
      sendJson(res, 502, { error: 'empty_response' });
      return;
    }
    sendJson(res, 200, { content, model });
  } catch (error) {
    sendJson(res, 502, { error: 'llm_error', detail: String(error.message || error) });
  }
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${port}`);

  if (url.pathname === '/api/health') {
    const { key, model, base } = provider();
    sendJson(res, 200, { ready: Boolean(key), model, base, demo: !key });
    return;
  }

  if (url.pathname === '/api/chat' && req.method === 'POST') {
    await handleChat(req, res);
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

server.listen(port, () => {
  const { ready, model } = provider();
  console.log(`duck-debug: http://127.0.0.1:${port}`);
  console.log(ready ? `model: ${model}` : 'no API key — demo mode');
});
