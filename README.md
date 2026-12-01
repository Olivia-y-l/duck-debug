# 🦆 duck-debug

[![CI](https://github.com/Olivia-y-l/duck-debug/actions/workflows/ci.yml/badge.svg)](https://github.com/Olivia-y-l/duck-debug/actions/workflows/ci.yml)

**A rubber duck with opinions — and a paper trail.**

Most AI coding tools answer before you finish thinking. This one is a desk duck with black glasses, a three-feather tuft, orange feet, and a talent for squinting at your assumptions. It runs a four-phase debugging session, asks one short question at a time, and at the end hands you a shareable **debug receipt**.

![duck-debug: the duck and a real debugging session](docs/screenshot.png)

## What makes it more than a chat box

- **Bring your own model, in the UI.** Click “接入模型”, pick DeepSeek / OpenAI / Ollama / a custom OpenAI-compatible endpoint, paste a key, test the connection. No `.env` editing required. The key stays in the current tab (sessionStorage) or in memory.
- **A session with a shape.** Every conversation moves through 现象 → 假设 → 实验 → 结论 (symptom → hypothesis → experiment → conclusion). The duck answers with questions, not fixes.
- **It remembers.** Sessions are stored locally (up to 30) and the latest one is restored on reload. The history panel reopens or deletes earlier sessions.
- **Evidence, not vibes.** Record logs, command output or observations. They join the model context and are counted in the receipt.
- **A three-step hint ladder.** Ask for a hint when stuck: direction → suspect area → one concrete check. None of them writes the fix.
- **Streaming with a stop button.** Replies stream in; press 停止 to keep the partial answer.
- **Redaction before sending.** Common API keys, bearer tokens and `password=`-style secrets are masked in the outbound copy. The local transcript keeps the original.
- **Something to take away.** Close the loop and generate a **Debug Receipt** with the bug, questions, evidence count, root cause, time and mood trail. Download PNG, copy text, or copy issue-ready Markdown.

<img src="docs/receipt.png" width="720" alt="A generated debug receipt" />

<img src="docs/history.png" width="560" alt="Local debugging history" />

## Desktop preview (v0.6)

The desktop app is a project-aware debug companion, not a coding agent. It opens a local folder, keeps per-project conversations, reads a file tree, watches a log file and Git, and runs an always-on-top pet whose crash meter rises with errors and falls when you commit or solve.

![duck-debug desktop workspace](docs/desktop.png)

<img src="docs/pet.png" width="260" alt="The always-on-top pet window" />

```bash
cd desktop
npm install
npm start
```

Build a Windows installer and portable exe:

```bash
npm run dist
```

Outputs land in `dist/`: `duck-debug-setup-<version>.exe`, `duck-debug-portable-<version>.exe`, and `win-unpacked/`. The build is unsigned, so SmartScreen may warn. On Windows, `build-windows.bat` does the install and build in one step. Upload the two exe files to a GitHub Release manually; the cloud packaging workflow was removed because the GitHub runner's Electron/NSIS download hung and produced red Xs.

What works: native folder picker, project list, per-project sessions, read-only file tree, file preview, “引用到对话”, create file, log watcher, user-triggered test runner with PASS/FAIL effects, Git mood, crash decay, debug diary, achievements, model settings, tray, and the pet window.

What it does not do yet: watch the IDE/terminal automatically, edit code, or provide an installer. The test command runs only when you press Run. See [desktop/README.md](desktop/README.md).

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

The phase bar is heuristic, not a cage. It advances automatically, but you can click any phase to correct it manually. The current phase is also injected into the system prompt: in **实验** the duck asks for a concrete check and waits for the result; in **结论** it asks you to summarize the cause instead of inventing one.

## Where things are

- **History:** the `历史` button in the top bar, or in the chat header. Opens locally saved sessions (up to 30).
- **Evidence:** the `证据` button under the messages. Paste logs, command output or observations.
- **Hints:** the `提示 n/3` button next to evidence.
- **Model:** the `接入模型` button in the top bar, or the demo-mode chip.
- **Receipt:** the yellow `结案卡` button in the chat header once a session has replies.

## Evidence and root cause

“实验” is not just a label. Open **证据**, paste a log or a command output, and it becomes part of the model context. Evidence is stored with the session, shown in the evidence drawer, and counted in the receipt.

When the session is solved, the first click on **结案卡** asks you to confirm the root cause in one sentence. That sentence — not the last thing you happened to type — becomes the conclusion on the receipt. Copy the receipt as Markdown to paste into a GitHub issue or a postmortem.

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
- `js/storage.js` — local session history (localStorage, capped at 30).
- `js/redact.js` — strips common credentials from the outbound copy.
- `js/hints.js` — the three-level hint ladder.
- `js/stream.js` — SSE reader for streaming completions.
- `js/receipt.js` — the 900×1200 SVG receipt, plain text and Markdown exports.
- `js/png.js` — SVG → PNG via canvas, no image libraries.
- `js/prompt.js` — the Socratic system prompt, evidence context and demo questions.
- `js/app.js` — chat UI, model settings, history, evidence, hints, phases, receipt.
- `lib/provider.js` — provider resolution and URL validation, used by the server.
- `server.js` — static files, streaming and non-streaming proxies, connection test; binds to localhost.

The system prompt asks the duck to probe reproducibility, expected vs. actual behavior, recent changes, the full error, the minimal reproduction, and the line you only *think* is fine. It forbids fix dumps and question lists.

## Demo mode

No key? The header says “演示模式 · 点这里接入模型”. Clicking it opens the same connection dialog. Demo replies follow a fixed script, but history, evidence, hints, phases and the receipt still work — useful for screenshots and for showing the idea in ten seconds.

## Local data

- Sessions: `localStorage['duck-debug:sessions:v1']`, capped at 30.
- Model settings: `sessionStorage['duck-debug:provider']` if you tick remember; otherwise memory only.
- The server never writes keys or transcripts to disk.
- Secrets in outgoing messages/evidence are masked; the local transcript and history keep the original text.

## Development

```bash
npm test        # node --test, no dev dependencies
npm start
```

63 tests cover prompt invariants, character mapping, all eight SVG expressions in both crops, provider resolution and URL safety, phase transitions and phase instructions, receipt escaping/Markdown/layout rules, localStorage sessions, redaction, hint levels, message assembly, project registry, workspace path safety/tree/file creation, log tailing, and command execution.

## Roadmap

Shipped: browser companion (v0.4) and the packaged Windows desktop release (v0.6).

Planned, not built yet:

- IDE / terminal auto-capture (logs, test commands and Git are explicit today).
- Optional read-only AI review; no automatic code edits.
- Code signing and auto-update.
- CLI / MCP companion.
- More pet states and crash-decay tuning.

The product boundary stays “a read-only, project-aware rubber duck”, not a full coding agent. Issues and counterarguments are welcome.

## Design notes

- Warm paper, lavender blobs, sticker shadows: closer to an indie zine than an AI dashboard.
- The duck's eyebrows do most of the acting. The glasses lens has a small crack — a character detail, not a rendering bug.
- Everything is vector and inline; no image assets or external fonts in the app.
- `prefers-reduced-motion` turns off the bob, bubble pop and prop float.
- Mobile stacks the duck above the chat, wraps all eight moods in a 4×2 grid, and keeps the composer reachable.

## License

MIT.
