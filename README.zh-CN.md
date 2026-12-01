# 🦆 duck-debug

**一只有意见的橡皮鸭。**

大多数 AI 编程工具在你还没想完的时候就给了答案。这只鸭子不。它戴黑框眼镜，头顶三根呆毛，脚是橙色的，擅长用眼神质疑你的假设。你把 Bug 讲给它听，它只问一个短问题，然后等你。

它不替你写修复代码。这正是重点。

![duck-debug：鸭子和一次真实的调试对话](docs/screenshot.png)

## 这只鸭

角色不是装饰，是一个状态机：

| 表情 | 它会说 | 什么时候出现 |
| --- | --- | --- |
| 怀疑 · skeptical | “你确定？” | 你对一个没验证过的变量过于自信时 |
| 思考 · thinking | “先别改。让我想想。” | 你发来一个新 Bug |
| 有思路 · idea | “哦——你刚刚那句话就是线索。” | 回复里出现了线索 |
| 收工 · solved | “早说嘛。” | 你说“找到了 / 修好了 / works” |
| 别急 · concerned | “别急。先把完整报错贴出来。” | 你听起来很慌 |
| 看日志 · analyzing | “我看看。你觉得哪一行最可疑？” | 出现日志、堆栈、复现步骤 |
| 听着呢 · deadpan | “我听着呢。你继续。” | 鸭子正在等你讲刚才跳过的部分 |
| 摸鱼 · sleepy | “没睡。在编译。” | 安静 45 秒 |

表情会跟着对话自动切换。也可以直接点鸭子，或者点它下面的八个表情胶囊，提前看它的脸色。

<img src="docs/expressions.png" width="720" alt="duck-debug 的八种表情" />

完整表情页在 [`/expressions.html`](expressions.html)。

## 它不一样在哪

- **产品是那个停顿，不是答案。** 每轮只问一个问题。没有五条 bullet 的诊断，没有直接甩代码。
- **有人格，但有边界。** 有点冷幽默、嘴有点毒，但不刻薄。系统提示词要的是坐在你旁边的资深工程师，不是强行卖萌的吉祥物。
- **本地优先。** 静态页面加一个 Node 代理，没有账号、数据库和埋点。消息只去你配置的接口。
- **没 key 也能用。** 自动进入演示模式，用九个经典调试问题让你先感受节奏。
- **整个角色都是矢量代码。** 没有图片资源、没有外部字体；八种表情都在 `js/mascot.js` 的几段 SVG path 里。

## 快速开始

```bash
git clone https://github.com/Olivia-y-l/duck-debug.git
cd duck-debug
npm start
# 打开 http://127.0.0.1:4174
```

不需要 `npm install`，因为项目没有依赖。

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

- `js/persona.js` — 角色设定：八种表情、标签、台词、提示，以及“什么话触发什么脸色”的规则。
- `js/mascot.js` — 全身体和聊天头像的内联 SVG。同一个角色，两种裁切。
- `js/prompt.js` — 苏格拉底式系统提示词，以及九条带表情的演示问题。
- `js/app.js` — 对话界面、表情切换、输入状态、演示兜底、45 秒摸鱼计时。
- `server.js` — 静态文件服务 + API 代理，key 只留在服务端。

系统提示词要求鸭子围绕这些方向追问：能否稳定复现、预期与实际、最近改了什么、完整报错、最小复现，以及“哪一行你只是觉得没问题”。它明确禁止直接给修复代码和罗列问题清单。

## 演示模式

没有 key 时鸭子照样能用：回复在九个调试问题里循环，每个问题带着自己的表情，顶栏显示“演示模式 · 没配 Key”。截图和十秒钟讲清楚这个点子，都靠它。

## 开发

```bash
npm test        # node --test，无开发依赖
npm start
```

17 个测试覆盖提示词约束、文字到表情的映射、八种表情在两种裁切下的 SVG，以及消息组装。

Windows 下截图：

```bash
msedge --headless=new --disable-gpu --hide-scrollbars \
  --force-device-scale-factor=1 --window-size=1440,1200 \
  --virtual-time-budget=5000 --screenshot=docs/screenshot.png \
  http://127.0.0.1:4174
```

## 设计说明

- 暖纸色、淡紫色色块、贴纸感阴影——更像独立杂志，而不是 AI 仪表盘。
- 眉毛承担了大部分表演。镜片上有一小道裂纹，是角色细节，不是渲染 bug。
- `prefers-reduced-motion` 会关掉浮动、气泡弹出和道具摆动。
- 移动端把鸭子放在对话上方，八个表情自动换行，输入框始终够得着。

## License

MIT。
