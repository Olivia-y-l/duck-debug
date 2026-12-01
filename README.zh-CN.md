# 🦆 duck-debug · 小黄鸭调试伙伴

**一只不会替你修 bug 的橡皮鸭。它只问问题，帮你自己找到答案。**

小黄鸭调试法之所以有效，是因为“把问题讲一遍”本身就会逼你发现对不上的地方。但大多数 AI 助手在第一句就把答案甩给你，这个循环就断了。`duck-debug` 把鸭子放回桌上：一次只问一个短问题，让你自己走到答案面前。

零依赖，一个 Node 进程；消息只发往你自己配置的接口。

![界面截图](docs/screenshot.png)

## 它不一样在哪

- **一次只问一个问题**，不是五条 bullet 的压迫感。
- **不直接给修复代码**。你追问答案，它也只给一个可以动手验证的步骤。
- **本地优先**。静态页面 + 一个一百多行的代理，没有账号、没有数据库、没有埋点。
- **没 key 也能用**。自动进入演示模式，用八句经典的调试提问让你先感受节奏。

## 快速开始

```bash
git clone https://github.com/Olivia-y-l/duck-debug.git
cd duck-debug
npm start
# 打开 http://127.0.0.1:4174
```

不需要 `npm install`，因为没有依赖。

### 接上模型

服务端走 OpenAI 兼容的 `POST /chat/completions` 协议。

DeepSeek：

```bash
# macOS / Linux
DEEPSEEK_API_KEY=sk-... npm start

# Windows PowerShell
$env:DEEPSEEK_API_KEY="sk-..."; npm start
```

OpenAI：

```bash
OPENAI_API_KEY=sk-... npm start
```

其他兼容网关（Ollama、vLLM、OpenRouter、公司内网代理）：

```bash
DUCK_BASE_URL=http://127.0.0.1:11434/v1 \
DUCK_API_KEY=ollama \
DUCK_MODEL=qwen2.5-coder:7b \
npm start
```

| 变量 | 默认值 | 说明 |
| --- | --- | --- |
| `DEEPSEEK_API_KEY` | – | 存在时优先使用，接口为 `https://api.deepseek.com` |
| `OPENAI_API_KEY` | – | 兜底 key，接口为 `https://api.openai.com/v1` |
| `DUCK_BASE_URL` | 自动 | 覆盖接口地址 |
| `DUCK_API_KEY` | 自动 | 覆盖 key |
| `DUCK_MODEL` | `deepseek-chat` / `gpt-4o-mini` | 覆盖模型 |
| `PORT` | `4174` | 本地端口 |

key 每次请求时从环境变量读取，不落盘，也不会下发到浏览器。

## 工作原理

```
浏览器 ──POST /api/chat──▶ server.js ──▶ 你配置的 OpenAI 兼容接口
   ▲                            │
   └──── { content } ◀──────────┘
```

- `js/prompt.js` — 苏格拉底式系统提示词和演示问题（仓库里唯一的“智能”）。
- `server.js` — 静态文件服务 + 代理，key 只留在服务端。
- `js/app.js` — 对话界面、输入状态、演示兜底。

系统提示词要求鸭子围绕这些方向追问：能否稳定复现、预期与实际、最近改了什么、完整报错、最小复现，以及“哪一行你只是觉得没问题”。

## 演示模式

没有 key 时鸭子照样能用：回复在八个经典调试问题里循环，顶栏会显示“演示模式”。截图、给别人十秒钟讲清楚这个点子，都很方便。

## 开发

```bash
npm test        # node --test，无开发依赖
npm start
```

测试覆盖提示词约束、消息组装和演示轮换。Windows 下截图：

```bash
msedge --headless=new --disable-gpu --hide-scrollbars \
  --force-device-scale-factor=1 --window-size=1280,900 \
  --virtual-time-budget=4000 --screenshot=docs/screenshot.png \
  http://127.0.0.1:4174
```

## 设计说明

- 暖纸色而不是常见的深色 IDE 风——这是个桌面玩具，不是仪表盘。
- 鸭子会轻微浮动，新问题出现时气泡弹一下；`prefers-reduced-motion` 下全部关闭。
- 移动端把鸭子放在对话上方，并隐藏说明卡片，保证首屏就是对话。

## License

MIT。鸭子是纯 SVG 画的，没有图片资源。
