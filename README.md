# 🦆 duck-debug

**A rubber duck with opinions — and a paper trail.**

Most AI coding tools answer before you finish thinking. This one is a desk duck with black glasses, a three-feather tuft, orange feet, and a talent for squinting at your assumptions. It runs a four-phase debugging session, asks one short question at a time, and at the end hands you a shareable **debug receipt**.

![duck-debug: the duck and a real debugging session](docs/screenshot.png)

## What makes it more than a chat box

- **Bring your own model, in the UI.** Click “接入模型”, pick DeepSeek / OpenAI / Ollama / a custom OpenAI-compatible endpoint, paste a key, test the connection. No `.env` editing required. The key stays in the current tab (sessionStorage) or in memory.
- **A session with a shape.** Every conversation moves through 现象 → 假设 → 实验 → 结论 (symptom → hypothesis → experiment → conclusion). The duck answers with questions, not fixes.
- **Something to take away.** When you close the loop, generate a **Debug Receipt**: the bug, the questions the duck asked, the root cause, the time, and the duck's mood trail. Download it as PNG or copy it as text.

<img src="docs/receipt.png" width="720" alt="A generated debug receipt" />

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

## Model connection

Open the page, click **接入模型** (or the demo-mode chip), and fill in:

| Provider | Base URL | Model | Key |
| --- | --- | --- | --- |
| DeepSeek | `https://api.deepseek.com` | `deepseek-chat` | required |
| OpenAI | `https://api.openai.com/v1` | `gpt-4o-mini` | required |
| Ollama | `http://127.0.0.1:11434/v1` | `qwen2.5-coder:7b` | usually empty |
| Custom | any OpenAI-compatible base | any model | as needed |

![Model connection dialog](docs/settings.png)

“测试连接” sends one tiny request through the local proxy and reports the model and latency. Keys are never written to disk by the server; if you tick the remember box they live in this tab's `sessionStorage` and disappear when the tab closes. The server binds to `127.0.0.1` only.

Environment variables still work and are useful for scripts or Docker. A key configured in the UI overrides the environment for that tab.

| Variable | Default | Meaning |
| --- | --- | --- |
| `DEEPSEEK_API_KEY` | – | used when present, with `https://api.deepseek.com` |
| `OPENAI_API_KEY` | – | fallback key, with `https://api.openai.com/v1` |
| `DUCK_BASE_URL` | auto | override the API base URL |
| `DUCK_API_KEY` | auto | override the key |
| `DUCK_MODEL` | `deepseek-chat` / `gpt-4o-mini` | override the model |
| `PORT` | `4174` | local port |

## The four phases

| Phase | What it means | What moves it forward |
| --- | --- | --- |
| 现象 · symptom | describe what is actually happening | your first message |
| 假设 · hypothesis | narrow down where the lie lives | the duck asks a question |
| 实验 · experiment | run one check and report back | “试了 / 日志 / 输出 / 还是不行” |
| 结论 · conclusion | say the cause in one sentence | “找到了 / fixed / works” |

The phase bar is heuristic, not a cage. It advances automatically, but you can click any phase to correct it manually. It exists to make progress visible and to keep the “one question at a time” rhythm from feeling like a dead end.

## Quick start

```bash
git clone https://github.com/Olivia-y-l/duck-debug.git
cd duck-debug
npm start
# open http://127.0.0.1:4174
```

There is nothing to `npm install` — the project has no dependencies.

No key and no Ollama? The duck still works: it cycles through nine canned debugging questions, each with its own expression, so you can evaluate the interaction before connecting anything.

## How it works

```
browser ──POST /api/chat──▶ server.js ──▶ your OpenAI-compatible endpoint
   ▲                            │
   └──── { content } ◀──────────┘
```

- `js/persona.js` — character bible: eight expressions, labels, lines, and text-to-mood rules.
- `js/mascot.js` — inline SVG for the full-body scene and the chat avatar. Same character, two crops.
- `js/session.js` — the four-phase state machine and duration formatting.
- `js/receipt.js` — the 900×1200 SVG receipt (escaped text, wrapped lines, mood trail).
- `js/png.js` — SVG → PNG via canvas, no image libraries.
- `js/prompt.js` — the Socratic system prompt and nine demo questions.
- `js/app.js` — chat UI, model settings, mood switching, phase tracking, receipt generation.
- `lib/provider.js` — provider resolution and URL validation, used by the server.
- `server.js` — static files, API proxy, connection test; binds to localhost.

The system prompt asks the duck to probe reproducibility, expected vs. actual behavior, recent changes, the full error, the minimal reproduction, and the line you only *think* is fine. It forbids fix dumps and question lists.

## Demo mode

No key? The header says “演示模式 · 点这里接入模型”. Clicking it opens the same connection dialog. Demo replies follow a fixed script, but expressions, phases, and the receipt still work end-to-end — useful for screenshots and for showing the idea in ten seconds.

## Development

```bash
npm test        # node --test, no dev dependencies
npm start
```

36 tests cover prompt invariants, character mapping, all eight SVG expressions in both crops, provider resolution, phase transitions, receipt escaping/layout rules, and message assembly.

## Design notes

- Warm paper, lavender blobs, sticker shadows: closer to an indie zine than an AI dashboard.
- The duck's eyebrows do most of the acting. The glasses lens has a small crack — a character detail, not a rendering bug.
- Everything is vector and inline; no image assets or external fonts in the app.
- `prefers-reduced-motion` turns off the bob, bubble pop and prop float.
- Mobile stacks the duck above the chat, wraps all eight moods in a 4×2 grid, and keeps the composer reachable.

## License

MIT.
