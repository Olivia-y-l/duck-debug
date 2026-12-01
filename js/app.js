import { buildMessages, demoReply, expressionForApiReply } from './prompt.js';
import {
  EXPRESSIONS,
  EXPRESSION_IDS,
  MOOD_ORDER,
  expressionForUserText,
} from './persona.js';
import { duckSvg } from './mascot.js';
import { PROVIDERS, PROVIDER_IDS, providerFromUrl } from './providers.js';
import { PHASES, createSession, nextPhase, phaseIndex, formatDuration } from './session.js';
import { buildReceiptSvg, buildReceiptText } from './receipt.js';
import { svgToPng, downloadDataUrl, downloadSvg } from './png.js';

const STORAGE_KEY = 'duck-debug:provider';

const els = {
  brandMark: document.getElementById('brandMark'),
  chat: document.getElementById('messages'),
  form: document.getElementById('askForm'),
  input: document.getElementById('askInput'),
  send: document.getElementById('sendBtn'),
  reset: document.getElementById('resetBtn'),
  status: document.getElementById('statusChip'),
  chatStatus: document.getElementById('chatStatus'),
  chatAvatar: document.getElementById('chatAvatar'),
  chatStats: document.getElementById('chatStats'),
  stage: document.getElementById('duckStage'),
  bubble: document.getElementById('duckBubble'),
  bubbleText: document.getElementById('duckText'),
  moodLabel: document.getElementById('moodLabel'),
  moodRow: document.getElementById('moodRow'),
  shuffle: document.getElementById('shuffleBtn'),
  suggestions: document.getElementById('suggestions'),
  phaseBar: document.getElementById('phaseBar'),
  receiptBtn: document.getElementById('receiptBtn'),
  settingsBtn: document.getElementById('settingsBtn'),
  settingsDialog: document.getElementById('settingsDialog'),
  settingsForm: document.getElementById('settingsForm'),
  providerTabs: document.getElementById('providerTabs'),
  baseUrlInput: document.getElementById('baseUrlInput'),
  modelInput: document.getElementById('modelInput'),
  apiKeyInput: document.getElementById('apiKeyInput'),
  rememberKey: document.getElementById('rememberKey'),
  settingsStatus: document.getElementById('settingsStatus'),
  settingsTest: document.getElementById('settingsTest'),
  settingsClose: document.getElementById('settingsClose'),
  receiptDialog: document.getElementById('receiptDialog'),
  receiptPreview: document.getElementById('receiptPreview'),
  receiptClose: document.getElementById('receiptClose'),
  receiptDownload: document.getElementById('receiptDownload'),
  receiptCopy: document.getElementById('receiptCopy'),
};

function loadSavedProvider() {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed.baseUrl !== 'string' || typeof parsed.model !== 'string') {
      return null;
    }
    const provider = {
      baseUrl: parsed.baseUrl,
      model: parsed.model,
    };
    if (typeof parsed.apiKey === 'string') provider.apiKey = parsed.apiKey;
    return provider;
  } catch {
    return null;
  }
}

const state = {
  history: [],
  turn: 0,
  busy: false,
  expression: 'skeptical',
  idleTimer: null,
  serverUp: false,
  env: { ready: false, base: '', model: '' },
  provider: loadSavedProvider(),
  session: createSession(),
  questions: [],
  expressions: ['skeptical'],
  bug: '',
  rootCause: '',
  solved: false,
  finishedAt: null,
  settingsTab: 'deepseek',
  receiptData: null,
  receiptSvg: '',
  phaseNoticeTimer: null,
};

function avatarSvg(expression) {
  return duckSvg(expression, { variant: 'avatar' });
}

function setStatus(text, cls = '') {
  els.status.className = `chip chip-button ${cls}`.trim();
  els.status.innerHTML = '<i class="dot"></i>';
  els.status.append(document.createTextNode(text));
}

function sameBase(a = '', b = '') {
  return a.replace(/\/+$/, '') === b.replace(/\/+$/, '');
}

function isReady() {
  return state.serverUp && (Boolean(state.provider) || state.env.ready);
}

function applyStatus() {
  if (state.provider) {
    setStatus(`已接入 · ${state.provider.model}`, 'ready');
    els.chatStatus.textContent = '鸭子在线 · 自定义';
  } else if (state.env.ready) {
    setStatus(`在线 · ${state.env.model}`, 'ready');
    els.chatStatus.textContent = '鸭子在线';
  } else {
    setStatus('演示模式 · 点这里接入模型', 'demo');
    els.chatStatus.textContent = '鸭子在线 · 演示';
  }
}

async function checkHealth() {
  try {
    const response = await fetch('/api/health');
    const data = await response.json();
    state.serverUp = true;
    state.env = {
      ready: Boolean(data.ready),
      base: data.base || '',
      model: data.model || '',
    };
    if (
      state.provider &&
      state.provider.apiKey === undefined &&
      !sameBase(state.provider.baseUrl, state.env.base)
    ) {
      state.provider.apiKey = '';
    }
    applyStatus();
  } catch {
    state.serverUp = false;
    setStatus('服务未启动', 'demo');
    els.chatStatus.textContent = '鸭子离线';
  }
}

function setExpression(expression, { pop = true } = {}) {
  const safe = EXPRESSIONS[expression] ? expression : 'skeptical';
  state.expression = safe;
  els.stage.innerHTML = duckSvg(safe, { variant: 'scene' });
  els.chatAvatar.innerHTML = avatarSvg(safe);
  els.moodLabel.textContent = EXPRESSIONS[safe].label;
  els.moodRow.querySelectorAll('.mood').forEach((button) => {
    button.classList.toggle('active', button.dataset.expression === safe);
  });

  els.bubbleText.textContent = EXPRESSIONS[safe].line;
  if (pop) {
    els.bubble.classList.remove('pop');
    void els.bubble.offsetWidth;
    els.bubble.classList.add('pop');
    els.stage.classList.remove('swap');
    void els.stage.offsetWidth;
    els.stage.classList.add('swap');
  }
}

function preview(expression) {
  setExpression(expression);
  resetIdle();
}

function buildMoodRow() {
  els.moodRow.innerHTML = '';
  for (const id of MOOD_ORDER) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'mood';
    button.dataset.expression = id;
    button.textContent = EXPRESSIONS[id].label;
    button.title = EXPRESSIONS[id].hint;
    button.addEventListener('click', () => preview(id));
    els.moodRow.appendChild(button);
  }
}

function buildPhaseBar() {
  const steps = PHASES.map(
    (phase, index) =>
      `<button class="phase-step" type="button" data-phase="${phase.id}" title="${phase.hint} · 点击手动调整"><i>${index + 1}</i>${phase.label}</button>`,
  ).join('');
  els.phaseBar.innerHTML = `<span class="phase-caption" title="鸭子会根据对话自动推进，也可以点任意阶段手动校正">调试进度</span><div class="phase-steps">${steps}</div><span class="phase-notice" id="phaseNotice" role="status"></span>`;
}

function updateSessionUI() {
  const active = phaseIndex(state.session.phase);
  els.phaseBar.querySelectorAll('.phase-step').forEach((step, index) => {
    step.classList.toggle('active', index === active);
    step.classList.toggle('done', index < active);
    step.setAttribute('aria-pressed', index === active ? 'true' : 'false');
  });
  const ended = state.finishedAt || Date.now();
  els.chatStats.textContent = `${state.session.questions} 轮 · ${formatDuration(ended - state.session.startedAt)}`;
  const hasQuestions = state.questions.length > 0;
  els.receiptBtn.disabled = !hasQuestions;
  els.receiptBtn.classList.toggle('ready', state.solved && hasQuestions);
}

function shuffle() {
  const options = EXPRESSION_IDS.filter((id) => id !== state.expression);
  preview(options[Math.floor(Math.random() * options.length)]);
}

function scrollChat() {
  els.chat.scrollTop = els.chat.scrollHeight;
}

function addMessage(role, text, expression = state.expression) {
  const row = document.createElement('div');
  row.className = `msg ${role}`;

  if (role === 'duck') {
    const avatar = document.createElement('span');
    avatar.className = 'mini-avatar';
    avatar.innerHTML = avatarSvg(expression);
    row.appendChild(avatar);
  }

  const bubble = document.createElement('div');
  bubble.className = 'bubble';
  bubble.textContent = text;
  row.appendChild(bubble);

  if (role === 'user') {
    const you = document.createElement('span');
    you.className = 'you-avatar';
    you.textContent = '>_';
    you.setAttribute('aria-hidden', 'true');
    row.appendChild(you);
  }

  els.chat.appendChild(row);
  scrollChat();
}

function showTyping(expression) {
  const row = document.createElement('div');
  row.className = 'msg duck typing';
  row.innerHTML = `<span class="mini-avatar">${avatarSvg(expression)}</span>
    <div class="bubble typing"><span class="typing-dots"><span></span><span></span><span></span></span></div>`;
  els.chat.appendChild(row);
  scrollChat();
  return row;
}

function setBusy(value) {
  state.busy = value;
  els.send.disabled = value;
  els.send.querySelector('span').textContent = value ? '在想…' : '说给鸭听';
}

function resetIdle() {
  clearTimeout(state.idleTimer);
  state.idleTimer = setTimeout(() => {
    if (!state.busy) setExpression('sleepy');
  }, 45_000);
}

function addWelcomeNote() {
  const note = document.createElement('aside');
  note.className = 'welcome-note';
  note.innerHTML = `<span class="welcome-tag">HOW TO TALK TO A DUCK</span>
    <strong>和鸭子说话的正确姿势</strong>
    <ol>
      <li><b>01</b> 先讲现象，别急着解释。</li>
      <li><b>02</b> 再说你预期它做什么。</li>
      <li><b>03</b> 最后交代：你刚刚改了什么。</li>
    </ol>`;
  els.chat.appendChild(note);
  scrollChat();
}

function addReceiptHint() {
  if (els.chat.querySelector('.receipt-hint')) return;
  const hint = document.createElement('div');
  hint.className = 'receipt-hint';
  hint.innerHTML = '<span>鸭子把这次对话收好了。</span><button type="button">生成结案卡 →</button>';
  hint.querySelector('button').addEventListener('click', openReceipt);
  els.chat.appendChild(hint);
  scrollChat();
}

function requestProvider() {
  if (!state.provider) return undefined;
  return state.provider;
}

async function ask(text) {
  if (state.busy) return;
  const question = text.trim();
  if (!question) return;

  els.chat.querySelector('.welcome-note')?.remove();
  els.chat.querySelector('.receipt-hint')?.remove();
  addMessage('user', question);
  state.history.push({ role: 'user', content: question });
  els.input.value = '';
  els.input.style.height = 'auto';
  els.suggestions.hidden = true;

  if (!state.bug) {
    state.bug = question;
    state.session.startedAt = Date.now();
  }
  if (state.solved) state.rootCause = question;

  const firstMood = expressionForUserText(question) || 'thinking';
  if (firstMood === 'solved') {
    state.solved = true;
    state.rootCause = question;
    state.finishedAt = Date.now();
  }
  state.session.phase = nextPhase(state.session.phase, {
    kind: 'user',
    text: question,
    solved: firstMood === 'solved',
  });
  updateSessionUI();

  setExpression(firstMood);
  setBusy(true);
  const typing = showTyping(firstMood);

  let reply;
  let expression;
  try {
    if (!isReady()) throw new Error('demo');
    const payload = { messages: buildMessages(state.history) };
    if (requestProvider()) payload.provider = requestProvider();
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.detail || data.error || 'request failed');
    reply = data.content;
    expression = expressionForUserText(question) || expressionForApiReply(reply);
    applyStatus();
  } catch {
    await new Promise((resolve) => setTimeout(resolve, 420));
    const demo = demoReply(state.turn);
    state.turn += 1;
    if (firstMood === 'solved') {
      reply = '早说嘛。用一句话说说为什么——说不上来，就是还没找到。';
      expression = 'solved';
    } else {
      reply = demo.text;
      expression = firstMood === 'thinking' ? demo.expression : firstMood;
    }
    if (isReady()) setStatus('接口失败 · 演示回复', 'demo');
  } finally {
    typing.remove();
    setBusy(false);
  }

  if (expression === 'solved') {
    state.solved = true;
    if (!state.rootCause) state.rootCause = question;
    state.finishedAt = state.finishedAt || Date.now();
  }

  state.history.push({ role: 'assistant', content: reply });
  state.questions.push(reply);
  state.expressions.push(expression);
  state.session.questions += 1;
  state.session.phase = nextPhase(state.session.phase, { kind: 'duck' });
  if (state.solved) state.session.phase = 'conclusion';

  addMessage('duck', reply, expression);
  setExpression(expression);
  updateSessionUI();
  if (state.solved) addReceiptHint();
  els.input.focus();
  resetIdle();
}

/* ---------- model settings ---------- */

function settingsConfig() {
  const baseUrl = els.baseUrlInput.value.trim();
  const model = els.modelInput.value.trim();
  const apiKey = els.apiKeyInput.value.trim();

  if (!baseUrl && !model && !apiKey) return { provider: null };
  if (!baseUrl) return { error: 'Base URL 不能为空' };
  if (!model) return { error: '模型不能为空' };
  let parsed;
  try {
    parsed = new URL(baseUrl);
  } catch {
    return { error: 'Base URL 不是合法网址' };
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { error: 'Base URL 只支持 http:// 或 https://' };
  }

  const provider = { baseUrl, model };
  if (apiKey) provider.apiKey = apiKey;
  else if (!(state.env.ready && sameBase(baseUrl, state.env.base))) provider.apiKey = '';
  return { provider };
}

function needsKey(provider) {
  if (!provider || provider.apiKey || !provider.baseUrl) return false;
  let host;
  try {
    host = new URL(provider.baseUrl).hostname;
  } catch {
    return false;
  }
  if (['localhost', '127.0.0.1', '::1', '[::1]'].includes(host)) return false;
  if (state.env.ready && sameBase(provider.baseUrl, state.env.base)) return false;
  return true;
}

function renderProviderTabs() {
  els.providerTabs.innerHTML = '';
  for (const id of PROVIDER_IDS) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `provider-tab${id === state.settingsTab ? ' active' : ''}`;
    button.dataset.provider = id;
    button.textContent = PROVIDERS[id].label;
    button.addEventListener('click', () => selectProviderTab(id));
    els.providerTabs.appendChild(button);
  }
}

function selectProviderTab(id) {
  const changed = id !== state.settingsTab;
  state.settingsTab = id;
  renderProviderTabs();
  const preset = PROVIDERS[id];
  if (id !== 'custom') {
    els.baseUrlInput.value = preset.baseUrl;
    els.modelInput.value = preset.model;
  }
  if (changed) els.apiKeyInput.value = '';
  els.apiKeyInput.placeholder = preset.keyHint;
  setSettingsStatus('');
}

function setSettingsStatus(text, kind = '') {
  els.settingsStatus.textContent = text;
  els.settingsStatus.className = `settings-status ${kind}`.trim();
}

function openSettings() {
  const provider = state.provider;
  state.settingsTab = provider
    ? providerFromUrl(provider.baseUrl)
    : state.env.ready
      ? providerFromUrl(state.env.base)
      : 'deepseek';
  renderProviderTabs();

  if (provider) {
    els.baseUrlInput.value = provider.baseUrl || '';
    els.modelInput.value = provider.model || '';
    els.apiKeyInput.value = provider.apiKey || '';
  } else if (state.env.ready) {
    els.baseUrlInput.value = state.env.base || '';
    els.modelInput.value = state.env.model || '';
    els.apiKeyInput.value = '';
  } else {
    const preset = PROVIDERS[state.settingsTab];
    els.baseUrlInput.value = preset.baseUrl;
    els.modelInput.value = preset.model;
    els.apiKeyInput.value = '';
  }

  els.apiKeyInput.placeholder = state.env.ready
    ? '留空使用服务端环境变量'
    : PROVIDERS[state.settingsTab].keyHint;
  els.rememberKey.checked = true;
  setSettingsStatus(
    state.env.ready
      ? '服务端已检测到 Key。留空即可直接使用，也可以在这里覆盖。'
      : '填入 Key 后点“测试连接”。Key 不会写进仓库。',
  );
  els.settingsDialog.showModal();
  setTimeout(() => (els.apiKeyInput.value ? els.apiKeyInput : els.baseUrlInput).focus(), 40);
}

async function testSettings() {
  const config = settingsConfig();
  if (config.error) {
    setSettingsStatus(config.error, 'error');
    return;
  }
  if (needsKey(config.provider)) {
    setSettingsStatus('远程模型需要 API Key。留空只适用于本机 Ollama 或服务端已配置的同源模型。', 'error');
    return;
  }
  els.settingsTest.disabled = true;
  els.settingsTest.textContent = '连接中…';
  setSettingsStatus('正在向模型发一个很小的请求…');
  try {
    const body = config.provider ? { provider: config.provider } : {};
    const response = await fetch('/api/test', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.detail || data.error || '连接失败');
    setSettingsStatus(`连接成功 · ${data.model} · ${data.latencyMs}ms`, 'ok');
  } catch (error) {
    setSettingsStatus(`连接失败：${error.message}`, 'error');
  } finally {
    els.settingsTest.disabled = false;
    els.settingsTest.textContent = '测试连接';
  }
}

function saveSettings() {
  const config = settingsConfig();
  if (config.error) {
    setSettingsStatus(config.error, 'error');
    return;
  }
  if (needsKey(config.provider)) {
    setSettingsStatus('远程模型需要 API Key。留空只适用于本机 Ollama 或服务端已配置的同源模型。', 'error');
    return;
  }
  state.provider = config.provider;
  try {
    if (state.provider && els.rememberKey.checked) {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state.provider));
    } else {
      sessionStorage.removeItem(STORAGE_KEY);
    }
  } catch {
    // Private browsing can reject storage; the in-memory config still works.
  }
  applyStatus();
  els.settingsDialog.close();
}

/* ---------- receipt ---------- */

function currentReceiptData() {
  const asked = state.questions.filter((question) => /[?？]/.test(question));
  return {
    bug: state.bug,
    rootCause: state.rootCause,
    questions: asked.length ? asked : state.questions.slice(0, 4),
    expressions: state.expressions,
    durationMs: (state.finishedAt || Date.now()) - state.session.startedAt,
    solved: state.solved,
    date: new Date(),
  };
}

function openReceipt() {
  if (state.questions.length === 0) return;
  state.receiptData = currentReceiptData();
  state.receiptSvg = buildReceiptSvg(state.receiptData);
  els.receiptPreview.innerHTML = state.receiptSvg;
  els.receiptDialog.showModal();
}

async function downloadReceipt() {
  if (!state.receiptSvg) return;
  els.receiptDownload.disabled = true;
  els.receiptDownload.textContent = '生成中…';
  try {
    const png = await svgToPng(state.receiptSvg, { width: 900, height: 1200, scale: 2 });
    downloadDataUrl(png, `duck-debug-receipt-${Date.now()}.png`);
  } catch {
    downloadSvg(state.receiptSvg, `duck-debug-receipt-${Date.now()}.svg`);
  } finally {
    els.receiptDownload.disabled = false;
    els.receiptDownload.textContent = '下载 PNG';
  }
}

async function copyReceipt() {
  if (!state.receiptData) return;
  try {
    await navigator.clipboard.writeText(buildReceiptText(state.receiptData));
    els.receiptCopy.textContent = '已复制';
    setTimeout(() => (els.receiptCopy.textContent = '复制文字'), 1400);
  } catch {
    els.receiptCopy.textContent = '复制失败';
    setTimeout(() => (els.receiptCopy.textContent = '复制文字'), 1400);
  }
}

/* ---------- events ---------- */

els.form.addEventListener('submit', (event) => {
  event.preventDefault();
  ask(els.input.value);
});

els.input.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' && !event.shiftKey) {
    event.preventDefault();
    ask(els.input.value);
  }
});

els.input.addEventListener('input', () => {
  els.input.style.height = 'auto';
  els.input.style.height = `${Math.min(els.input.scrollHeight, 132)}px`;
  if (state.expression === 'sleepy') setExpression('skeptical');
  resetIdle();
});

els.reset.addEventListener('click', () => {
  state.history = [];
  state.turn = 0;
  state.questions = [];
  state.expressions = ['skeptical'];
  state.bug = '';
  state.rootCause = '';
  state.solved = false;
  state.finishedAt = null;
  state.session = createSession();
  state.receiptData = null;
  state.receiptSvg = '';
  els.chat.innerHTML = '';
  els.suggestions.hidden = false;
  addMessage(
    'duck',
    '把 Bug 讲给我听。我不会替你改，但我会一直问，直到你自己想明白。',
    'skeptical',
  );
  addWelcomeNote();
  setExpression('skeptical');
  updateSessionUI();
  els.input.focus();
  resetIdle();
});

els.suggestions.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-q]');
  if (button) ask(button.dataset.q);
});

els.stage.addEventListener('click', shuffle);
els.stage.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    shuffle();
  }
});
els.shuffle.addEventListener('click', shuffle);

els.phaseBar.addEventListener('click', (event) => {
  const step = event.target.closest('.phase-step');
  if (!step || step.dataset.phase === state.session.phase) return;
  state.session.phase = step.dataset.phase;
  updateSessionUI();
  const phase = PHASES[phaseIndex(state.session.phase)];
  const notice = document.getElementById('phaseNotice');
  if (notice) {
    notice.textContent = `已调整到「${phase.label}」`;
    notice.classList.add('show');
    clearTimeout(state.phaseNoticeTimer);
    state.phaseNoticeTimer = setTimeout(() => notice.classList.remove('show'), 1600);
  }
});

els.settingsBtn.addEventListener('click', openSettings);
els.status.addEventListener('click', openSettings);els.settingsClose.addEventListener('click', () => els.settingsDialog.close());
els.settingsTest.addEventListener('click', testSettings);
els.settingsForm.addEventListener('submit', (event) => {
  event.preventDefault();
  saveSettings();
});

els.receiptBtn.addEventListener('click', openReceipt);
els.receiptClose.addEventListener('click', () => els.receiptDialog.close());
els.receiptDownload.addEventListener('click', downloadReceipt);
els.receiptCopy.addEventListener('click', copyReceipt);

for (const dialog of [els.settingsDialog, els.receiptDialog]) {
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
}

['pointerdown', 'keydown'].forEach((eventName) => {
  document.addEventListener(eventName, resetIdle, { passive: true });
});

els.brandMark.innerHTML = avatarSvg('skeptical');
buildMoodRow();
buildPhaseBar();
setExpression('skeptical', { pop: false });
addMessage(
  'duck',
  '把 Bug 讲给我听。我不会替你改，但我会一直问，直到你自己想明白。',
  'skeptical',
);
addWelcomeNote();
updateSessionUI();
checkHealth();
resetIdle();
setInterval(updateSessionUI, 1000);
