# 🦆 duck-debug

**A rubber duck with opinions.**

Most AI coding tools answer before you finish thinking. This one is a desk duck with black glasses, a three-feather tuft, orange feet, and a talent for squinting at your assumptions. You explain the bug out loud; it asks one short question and waits.

It won't write the fix. That's the point.

![duck-debug: the duck and a real debugging session](docs/screenshot.png)

## The duck

The character is not decoration. It is a state machine:

| Face | Says | Shows up when |
| --- | --- | --- |
| 怀疑 · skeptical | “你确定？” | you sound sure about a variable you haven't checked |
| 思考 · thinking | “先别改。让我想想。” | you send a new bug |
| 有思路 · idea | “哦——你刚刚那句话就是线索。” | the reply smells like a lead |
| 收工 · solved | “早说嘛。” | you say 找到了 / fixed / works |
| 别急 · concerned | “别急。先把完整报错贴出来。” | you sound panicked |
| 看日志 · analyzing | “我看看。你觉得哪一行最可疑？” | logs, stack traces, reproduction steps |
| 听着呢 · deadpan | “我听着呢。你继续。” | the duck is waiting for the part you skipped |
| 摸鱼 · sleepy | “没睡。在编译。” | 45 seconds of silence |

The face changes with the conversation. You can also click the duck, or use the eight mood chips under it, to preview any expression.

<img src="docs/expressions.png" width="720" alt="The eight expressions of duck-debug" />

There is a full expression sheet at [`/expressions.html`](expressions.html).

## Why it feels different

- **The product is the pause, not the answer.** One question per turn. No five-bullet diagnosis, no code dump.
- **Personality with boundaries.** Deadpan, a little sarcastic, never cruel. The system prompt asks for a senior engineer sitting next to you, not a mascot performing enthusiasm.
- **Local-first.** Static page plus one Node proxy. No account, database or telemetry. Messages go only to the API endpoint you configure.
- **Works without a key.** No API key? The duck runs a nine-question demo script so you can feel the rhythm before paying anyone.
- **The entire character is vector code.** No image assets, no external fonts, no generated PNGs in the app. Every expression is a handful of SVG paths in `js/mascot.js`.

## Quick start

```bash
git clone https://github.com/Olivia-y-l/duck-debug.git
cd duck-debug
npm start
# open http://127.0.0.1:4174
```

There is nothing to `npm install` — the project has no dependencies.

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

- `js/persona.js` — the character bible: eight expressions, labels, lines, hints, and the text-to-mood rules.
- `js/mascot.js` — inline SVG for the full-body scene and the chat avatar. Same character, two crops.
- `js/prompt.js` — the Socratic system prompt and the nine demo questions, each tagged with a face.
- `js/app.js` — chat UI, mood switching, typing state, demo fallback, idle “摸鱼” timer.
- `server.js` — static file server plus the API proxy; the key stays server-side.

The system prompt asks the duck to probe reproducibility, expected vs. actual behavior, recent changes, the full error, the minimal reproduction, and the line you only *think* is fine. It explicitly forbids fix dumps and question lists.

## Demo mode

No key? The duck still works. Replies cycle through nine debugging questions (each with its own expression), and the header says “演示模式 · 没配 Key”. The same mode powers the screenshots and makes the idea explainable in ten seconds.

## Development

```bash
npm test        # node --test, no dev dependencies
npm start
```

17 tests cover the prompt invariants, the character mapping, all eight SVG expressions in both crops, and message assembly.

To take screenshots on Windows:

```bash
msedge --headless=new --disable-gpu --hide-scrollbars \
  --force-device-scale-factor=1 --window-size=1440,1200 \
  --virtual-time-budget=5000 --screenshot=docs/screenshot.png \
  http://127.0.0.1:4174
```

## Design notes

- Warm paper, lavender blobs, sticker shadows: closer to an indie zine than an AI dashboard.
- The duck's eyebrows do most of the acting. The glasses lens has a small crack — a character detail, not a rendering bug.
- `prefers-reduced-motion` turns off the bob, the bubble pop and the prop float.
- Mobile stacks the duck above the chat, wraps all eight mood chips, and keeps the composer reachable.

## License

MIT.
