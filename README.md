# 🦆 duck-debug

**A rubber duck that asks you the right questions — not one that writes the fix for you.**

Rubber duck debugging works because explaining a problem out loud forces your brain to notice the part that doesn't add up. LLMs usually break that loop by handing you an answer in the first reply. `duck-debug` puts the duck back: it asks one short, concrete question at a time, and lets you arrive at the answer yourself.

Zero dependencies. One Node process. Your messages go only to the API endpoint you configure.

![duck-debug screenshot](docs/screenshot.png)

## Why it feels different

- **One question per turn.** No intimidating wall of five bullet points.
- **No fix dumps.** The system prompt forbids pasting a solution; when you ask for the answer, it gives you one experiment instead.
- **Local-first.** Static page + a 150-line proxy server. No account, no database, no telemetry.
- **Works without a key.** If no API key is configured, it runs a demo mode with canned Socratic questions so you can feel the interaction before paying anyone.

## Quick start

```bash
git clone https://github.com/Olivia-y-l/duck-debug.git
cd duck-debug
npm start
# open http://127.0.0.1:4174
```

That's it — there is nothing to `npm install`.

### Connect a model

The server speaks the OpenAI-compatible `POST /chat/completions` protocol.

DeepSeek:

```bash
# macOS / Linux
DEEPSEEK_API_KEY=sk-... npm start

# Windows PowerShell
$env:DEEPSEEK_API_KEY="sk-..."; npm start
```

OpenAI:

```bash
OPENAI_API_KEY=sk-... npm start
```

Any other compatible gateway (Ollama, vLLM, OpenRouter, a company proxy):

```bash
DUCK_BASE_URL=http://127.0.0.1:11434/v1 \
DUCK_API_KEY=ollama \
DUCK_MODEL=qwen2.5-coder:7b \
npm start
```

| Variable | Default | Meaning |
| --- | --- | --- |
| `DEEPSEEK_API_KEY` | – | used when present, with `https://api.deepseek.com` |
| `OPENAI_API_KEY` | – | fallback key, with `https://api.openai.com/v1` |
| `DUCK_BASE_URL` | auto | override the API base URL |
| `DUCK_API_KEY` | auto | override the key |
| `DUCK_MODEL` | `deepseek-chat` / `gpt-4o-mini` | override the model |
| `PORT` | `4174` | local port |

The key is read from the environment on every request and never written to disk or sent to the browser.

## How it works

```
browser ──POST /api/chat──▶ server.js ──▶ your OpenAI-compatible endpoint
   ▲                            │
   └──── { content } ◀──────────┘
```

- `js/prompt.js` — the Socratic system prompt and demo questions (the only “intelligence” in the repo).
- `server.js` — static file server plus the proxy; holds the key server-side.
- `js/app.js` — chat UI, typing state, demo fallback.

The system prompt asks the duck to probe: reproducibility, expected vs. actual, what changed recently, the full error, the minimal reproduction, and which line you only *think* is fine.

## Demo mode

No key? The duck still works. Replies cycle through eight classic debugging questions, and the header chip says so. This is also handy for screenshots and for explaining the idea to someone in ten seconds.

## Development

```bash
npm test        # node --test, no dev dependencies
npm start
```

Tests cover prompt invariants, message assembly, and demo cycling. To take UI screenshots on Windows:

```bash
msedge --headless=new --disable-gpu --hide-scrollbars \
  --force-device-scale-factor=1 --window-size=1280,900 \
  --virtual-time-budget=4000 --screenshot=docs/screenshot.png \
  http://127.0.0.1:4174
```

## Design notes

- Warm paper palette instead of the usual dark IDE look — this is a desk toy, not a dashboard.
- The duck bobs, the speech bubble pops once per new question, and `prefers-reduced-motion` turns it all off.
- Mobile layout stacks the stage above the chat; the stage note is hidden to keep the conversation above the fold.

## License

MIT. The duck is drawn in SVG, no image assets required.
