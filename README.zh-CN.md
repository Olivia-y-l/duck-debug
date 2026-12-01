# 🦆 duck-debug

[![CI](https://github.com/Olivia-y-l/duck-debug/actions/workflows/ci.yml/badge.svg)](https://github.com/Olivia-y-l/duck-debug/actions/workflows/ci.yml)

**一只有意见的橡皮鸭，还会给你留一张结案卡。**

大多数 AI 编程工具在你还没想完的时候就给了答案。这只鸭子不。它戴黑框眼镜，头顶三根呆毛，脚是橙色的，擅长用眼神质疑你的假设。它把一次调试拆成四个阶段，一次只问一个短问题，最后交给你一张可以发出去的 **调试结案卡**。

![duck-debug：鸭子和一次真实的调试对话](docs/screenshot.png)

## 它不只会在聊天框里回话

- **在页面里接模型。** 点“接入模型”，选 DeepSeek / OpenAI / Ollama / 任意 OpenAI 兼容网关，粘贴 Key，点“测试连接”。不用改 `.env`。Key 只存在当前标签页（sessionStorage）或内存里。
- **一次有形状的会话。** 每段对话都沿着 现象 → 假设 → 实验 → 结论 走。鸭子用问题推着你往前，但不替你写修复代码。
- **它记得住。** 会话存在本机（最多 30 次），刷新后自动恢复最近一次；历史面板可以重新打开或删除以前的调试。
- **证据，不是感觉。** 日志、命令输出、观察都能记进证据面板；它们会进入模型上下文，并出现在结案卡里。
- **三级提示阶梯。** 卡住时可以要提示：先给方向，再缩小可疑范围，最后给一个具体验证动作。都不会直接给修复代码。
- **流式输出 + 停止。** 回复边生成边显示，随时可以按“停止”保留半截回答。
- **发送前脱敏。** 常见的 API Key、Bearer token、`password=` 会在发给模型前被遮盖；本地记录保留原文。
- **一个能带走的结果。** 结案后生成 **Debug Receipt / 调试结案卡**：Bug 现象、问题、证据数、根因、用时、表情轨迹。可下载 PNG、复制文字，或复制成可直接贴进 GitHub Issue 的 Markdown。

<img src="docs/receipt.png" width="720" alt="自动生成的调试结案卡" />

<img src="docs/history.png" width="560" alt="本地调试历史" />

## 桌面预览（v0.6）

桌面版是一个项目感知的调试搭子，不是 coding agent：打开本地文件夹、按项目保存对话、只读文件树、监听一个日志文件、盯 Git，还有一个置顶的鸭子窗。报错越多崩溃值越高，提交或修好后下降。

![duck-debug 桌面工作区](docs/desktop.png)

<img src="docs/pet.png" width="260" alt="置顶宠物窗" />

```bash
cd desktop
npm install
npm start
```

打 Windows 安装器和便携版：

```bash
npm run dist
```

产物在 `dist/`：`duck-debug-setup-<version>.exe`、`duck-debug-portable-<version>.exe` 和 `win-unpacked/`。构建未签名，Windows SmartScreen 可能提示。Windows 上双击 `build-windows.bat` 就会自动安装依赖并打包。两个 exe 需要手动上传到 GitHub Release；云端打包 workflow 已移除，因为 GitHub runner 下载 Electron/NSIS 会卡住并产生红叉。

已经能用：原生选文件夹、项目列表、项目内多会话、只读文件树、文件预览、“引用到对话”、新建文件、日志监听、手动运行的测试命令（PASS/FAIL 宠物效果）、Git 情绪、崩溃值衰减、调试日记、成就、模型设置、托盘、宠物窗。

还没做：自动监听 IDE/终端、改代码、安装包。测试命令只有你点“运行”才会执行。详见 [desktop/README.md](desktop/README.md)。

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

## 接入模型

打开页面，点 **接入模型**（演示模式的状态胶囊也可以点），然后填：

| 服务 | Base URL | 模型 | Key |
| --- | --- | --- | --- |
| DeepSeek | `https://api.deepseek.com` | `deepseek-chat` | 必填 |
| OpenAI | `https://api.openai.com/v1` | `gpt-4o-mini` | 必填 |
| Ollama | `http://127.0.0.1:11434/v1` | `qwen2.5-coder:7b` | 通常留空 |
| 自定义 | 任意 OpenAI 兼容地址 | 任意模型 | 视服务而定 |

![模型连接弹窗](docs/settings.png)

“测试连接”会通过本地代理发一个很小的请求，返回模型名和延迟。服务端不会把 Key 写盘；勾选“记住到本次标签页”时，Key 存在 `sessionStorage` 里，关掉标签页就没了。服务只监听 `127.0.0.1`。

环境变量仍然可用，适合脚本和 Docker 场景。页面里配置的模型会覆盖当前标签页的环境变量。

| 变量 | 默认值 | 说明 |
| --- | --- | --- |
| `DEEPSEEK_API_KEY` | – | 存在时优先使用，接口为 `https://api.deepseek.com` |
| `OPENAI_API_KEY` | – | 兜底 key，接口为 `https://api.openai.com/v1` |
| `DUCK_BASE_URL` | 自动 | 覆盖接口地址 |
| `DUCK_API_KEY` | 自动 | 覆盖 key |
| `DUCK_MODEL` | `deepseek-chat` / `gpt-4o-mini` | 覆盖模型 |
| `PORT` | `4174` | 本地端口 |

## 四个阶段

| 阶段 | 含义 | 什么时候前进 |
| --- | --- | --- |
| 现象 · symptom | 先说真正发生了什么 | 你的第一条消息 |
| 假设 · hypothesis | 缩小“哪一块在撒谎” | 鸭子问出第一个问题 |
| 实验 · experiment | 跑一次验证再回来说 | “试了 / 日志 / 输出 / 还是不行” |
| 结论 · conclusion | 用一句话说出根因 | “找到了 / 修好了 / works” |

阶段条是启发式的，不是牢笼：它会自动推进，也可以点任意阶段手动校正。当前阶段还会写进系统提示词：在 **实验** 阶段，鸭子会要求你跑一个具体验证并等结果；在 **结论** 阶段，它会让你自己总结根因，而不是替你编一个。

## 入口在哪

- **历史：** 顶栏“历史”，或者聊天窗口头部“历史”。打开本机保存的会话（最多 30 次）。
- **证据：** 消息区下方“证据”。粘贴日志、命令输出或观察。
- **提示：** 证据旁边的“提示 n/3”。
- **模型：** 顶栏“接入模型”，或者演示模式的状态胶囊。
- **结案卡：** 有回复后，聊天头部的黄色“结案卡”按钮。

## 证据与根因

“实验”不只是一个标签。打开 **证据**，粘贴日志或命令输出，它会成为模型上下文的一部分；证据会跟着会话保存，在结案卡里计数。

结案后第一次点 **结案卡**，鸭子会先让你用一句话确认根因。写进卡片的“结论”是这句确认过的话，不是你最后随手打的那句。复制 Markdown，就能直接贴进 GitHub Issue 或复盘文档。

## 快速开始

```bash
git clone https://github.com/Olivia-y-l/duck-debug.git
cd duck-debug
npm start
# 打开 http://127.0.0.1:4174
```

不需要 `npm install`，项目没有依赖。

没有 Key、也没有 Ollama？鸭子照样能用：九条固定调试问题轮流出现，每条带自己的表情，可以先感受交互，再决定接不接模型。

## 工作原理

```
浏览器 ──POST /api/chat──▶ server.js ──▶ 你配置的 OpenAI 兼容接口
   ▲                            │
   └──── { content } ◀──────────┘
```

- `js/persona.js` — 角色设定：八种表情、标签、台词，以及“什么话触发什么脸色”的规则。
- `js/mascot.js` — 全身体和聊天头像的内联 SVG。同一个角色，两种裁切。
- `js/session.js` — 四阶段状态机和用时格式化。
- `js/storage.js` — 本地会话历史（localStorage，最多 30 条）。
- `js/redact.js` — 发送前遮盖常见密钥。
- `js/hints.js` — 三级提示阶梯。
- `js/stream.js` — 流式 SSE 读取。
- `js/receipt.js` — 900×1200 的 SVG 结案卡、纯文本和 Markdown 导出。
- `js/png.js` — 用 canvas 把 SVG 转 PNG，不依赖图片库。
- `js/prompt.js` — 苏格拉底式系统提示词、证据上下文和演示问题。
- `js/app.js` — 对话、模型设置、历史、证据、提示、阶段和结案卡。
- `lib/provider.js` — 服务端使用的 provider 解析与 URL 校验。
- `server.js` — 静态文件、流式/非流式代理、连接测试；只绑定 localhost。

系统提示词要求鸭子围绕这些方向追问：能否稳定复现、预期与实际、最近改了什么、完整报错、最小复现，以及“哪一行你只是觉得没问题”。它明确禁止直接给修复代码和罗列问题清单。

## 演示模式

没有 Key 时，顶栏显示“演示模式 · 点这里接入模型”，点开就是同一个连接弹窗。演示回复是固定脚本，但历史、证据、提示、阶段和结案卡都是完整可用的——截图和十秒钟讲清楚这个点子，都靠它。

## 本地数据

- 会话：`localStorage['duck-debug:sessions:v1']`，最多 30 条。
- 模型设置：勾选“记住”时在 `sessionStorage['duck-debug:provider']`，否则只在内存。
- 服务端不把 Key 或对话写盘。
- 外发消息和证据会遮盖密钥；本地会话和历史保留原文。

## 开发

```bash
npm test        # node --test，无开发依赖
npm start
```

63 个测试覆盖提示词约束、文字到表情的映射、八种表情在两种裁切下的 SVG、provider 解析与 URL 安全、阶段流转与阶段指令、结案卡的转义/Markdown/排版规则、localStorage 会话、脱敏、提示层级、消息组装、项目注册表、工作区路径安全/文件树/新建文件、日志 tail，以及命令执行。

## Roadmap

已发布：浏览器版（v0.4）和可安装的 Windows 桌面版（v0.6）。

计划中、还没做的：

- IDE / 终端自动捕获（现在日志、测试命令和 Git 是显式操作）。
- 可选的只读 AI 复盘；不做自动改代码。
- 代码签名和自动更新。
- CLI / MCP 伴生形态。
- 更多宠物状态和崩溃值衰减调参。

产品边界仍然是“只读的、项目感知的调试鸭”，不是全能 coding agent。欢迎开 issue 反驳。

## 设计说明

- 暖纸色、淡紫色色块、贴纸感阴影——更像独立杂志，而不是 AI 仪表盘。
- 眉毛承担了大部分表演。镜片上有一小道裂纹，是角色细节，不是渲染 bug。
- 整个角色都是矢量内联的；页面里没有图片资源、没有外部字体。
- `prefers-reduced-motion` 会关掉浮动、气泡弹出和道具摆动。
- 移动端把鸭子放在对话上方，八个表情排成 4×2，输入框始终够得着。

## License

MIT。
