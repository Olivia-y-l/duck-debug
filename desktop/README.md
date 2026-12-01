# duck-debug desktop

A local-first, project-aware debug companion. The duck reads your project metadata (read-only), watches a log file and Git, and changes its mood as the project gets worse.

This is the v0.5 desktop preview; it is not an IDE and it does not edit your code automatically.

## Run

```bash
cd desktop
npm install
npm start
```

Requirements: Node 20+ and a desktop OS with Electron support. The app starts its own local server on `127.0.0.1:4175` by default — the stable origin is what keeps project conversations and model settings across launches. Override with `DUCK_DESKTOP_PORT` if needed. Project metadata lives under Electron's userData directory.

## What works

- Native folder picker → project list.
- Per-project conversations with persistent local history.
- Read-only file tree and file preview.
- Create a new file inside the project.
- “引用到对话”: pin one file and send its content as context.
- Model connection (DeepSeek / OpenAI / Ollama / custom OpenAI-compatible).
- Log watcher: choose a `.log` / `.txt` file inside the project; new error lines appear in the diary and raise the crash meter.
- Git mood: polls branch/status/commit; a new commit lowers the crash meter and stamps the diary.
- Always-on-top pet window with crash meter and face changes.
- Debug Diary: errors, dirty worktree, commits, created files.
- Achievements: first error, first fix, first commit, first file, late-night debugging.
- Demo “模拟报错” button for showing the state changes without a live log.

## What it does not do yet

- It does not watch your IDE or terminal automatically. Log watching is explicit: choose a file.
- It does not run tests or shell commands.
- It does not edit code; “AI Repair” is intentionally not implemented.
- It has no installer/packaging yet. Run from source.
- It only reads the project root the user selected; path traversal, `.env` and heavy directories are filtered.

## Architecture

```
Electron main
  ├─ spawns ../server.js with DUCK_DATA_DIR
  ├─ main window  → /desktop.html
  └─ pet window   → /pet.html
server.js
  ├─ /api/projects       project registry
  ├─ /api/projects/:id/tree|file|git
  ├─ /api/projects/:id/watch|events
  └─ /api/chat|test      model proxy
```

The browser demo (`npm start` at the repository root) remains the full web version with receipts, hints and evidence.
