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
import { buildReceiptSvg, buildReceiptText, buildReceiptMarkdown } from './receipt.js';
import { svgToPng, downloadDataUrl, downloadSvg } from './png.js';
import { createSessionId, loadSessions, saveSession, deleteSession } from './storage.js';
import { redactSecrets } from './redact.js';
import { MAX_HINTS, hintPrompt, demoHint } from './hints.js';
import { streamChat } from './stream.js';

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
  receiptMarkdown: document.getElementById('receiptMarkdown'),
  historyBtn: document.getElementById('historyBtn'),
  historyHeaderBtn: document.getElementById('historyHeaderBtn'),
  historyDialog: document.getElementById('historyDialog'),
  historyList: document.getElementById('historyList'),
  historyClose: document.getElementById('historyClose'),
  historyNew: document.getElementById('historyNew'),
  evidenceBtn: document.getElementById('evidenceBtn'),
  evidenceCount: document.getElementById('evidenceCount'),
  evidenceDialog: document.getElementById('evidenceDialog'),
  evidenceForm: document.getElementById('evidenceForm'),
  evidenceType: document.getElementById('evidenceType'),
  evidenceText: document.getElementById('evidenceText'),
  evidenceList: document.getElementById('evidenceList'),
  evidenceClose: document.getElementById('evidenceClose'),
  hintBtn: document.getElementById('hintBtn'),
  hintCount: document.getElementById('hintCount'),
  rootDialog: document.getElementById('rootDialog'),
  rootForm: document.getElementById('rootForm'),
  rootInput: document.getElementById('rootInput'),
  rootClose: document.getElementById('rootClose'),
  rootSkip: document.getElementById('rootSkip'),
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
  sessionId: createSessionId(),
  session: createSession(),
  questions: [],
  expressions: ['skeptical'],
  evidence: [],
  hintsUsed: 0,
  bug: '',
  rootCause: '',
  rootCauseConfirmed: false,
  solved: false,
  finishedAt: null,
  settingsTab: 'deepseek',
  receiptData: null,
  receiptSvg: '',
  phaseNoticeTimer: null,
  abortController: null,
  cancelled: false,
  partialReply: '',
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
  const phase = PHASES[active];
  els.chatStats.textContent = `${state.session.questions} 轮 · ${phase?.label || '现象'} · ${formatDuration(ended - state.session.startedAt)}`;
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
  els.send.classList.toggle('stop', value);
  els.send.querySelector('span').textContent = value ? '停止' : '说给鸭听';
  els.send.setAttribute('aria-label', value ? '停止生成' : '发送');
  updateQuickUI();
}

function updateStreaming(row, text) {
  const bubble = row.querySelector('.bubble');
  if (!bubble) return;
  bubble.textContent = text;
  bubble.classList.add('streaming');
  scrollChat();
}

function cancelStream() {
  if (!state.abortController) return;
  state.cancelled = true;
  state.abortController.abort();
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

function addSystemNote(text) {
  const row = document.createElement('div');
  row.className = 'msg system';
  const note = document.createElement('div');
  note.className = 'system-note';
  note.textContent = text;
  row.appendChild(note);
  els.chat.appendChild(row);
  scrollChat();
}

function snapshot() {
  return {
    id: state.sessionId,
    title: (state.bug || '未命名调试').slice(0, 64),
    bug: state.bug,
    phase: state.session.phase,
    solved: state.solved,
    rootCause: state.rootCause,
    rootCauseConfirmed: state.rootCauseConfirmed,
    startedAt: state.session.startedAt,
    finishedAt: state.finishedAt,
    updatedAt: Date.now(),
    rounds: state.session.questions,
    messages: state.history.map((message) => ({
      role: message.role,
      content: message.content,
      expression: message.expression || null,
      hidden: Boolean(message.hidden),
    })),
    questions: state.questions,
    expressions: state.expressions,
    evidence: state.evidence,
    hintsUsed: state.hintsUsed,
  };
}

function persist() {
  const hasVisibleUser = state.history.some((message) => message.role === 'user' && !message.hidden);
  if (!hasVisibleUser && state.evidence.length === 0) return;
  saveSession(snapshot());
  if (els.historyDialog.open) renderHistory();
}

function updateQuickUI() {
  els.evidenceCount.textContent = String(state.evidence.length);
  els.hintCount.textContent = `${state.hintsUsed}/${MAX_HINTS}`;
  els.hintBtn.disabled = state.busy || state.hintsUsed >= MAX_HINTS;
}

function restoreSession(record) {
  if (!record) return false;
  state.sessionId = record.id;
  state.bug = record.bug || record.title || '';
  state.rootCause = record.rootCause || '';
  state.rootCauseConfirmed = Boolean(record.rootCauseConfirmed);
  state.solved = Boolean(record.solved);
  state.finishedAt = record.finishedAt || null;
  state.session = {
    phase: record.phase || 'symptom',
    startedAt: record.startedAt || Date.now(),
    questions: record.rounds ?? record.questions?.length ?? 0,
  };
  state.history = (record.messages || [])
    .filter((message) => message && (message.role === 'user' || message.role === 'assistant'))
    .map((message) => ({
      role: message.role,
      content: message.content,
      expression: message.expression || null,
      hidden: Boolean(message.hidden),
    }));
  state.questions = Array.isArray(record.questions) ? record.questions : [];
  state.expressions = Array.isArray(record.expressions) && record.expressions.length
    ? record.expressions
    : ['skeptical'];
  state.evidence = Array.isArray(record.evidence) ? record.evidence : [];
  state.hintsUsed = Number(record.hintsUsed) || 0;
  state.turn = state.session.questions;

  els.chat.innerHTML = '';
  addMessage(
    'duck',
    '把 Bug 讲给我听。我不会替你改，但我会一直问，直到你自己想明白。',
    'skeptical',
  );
  const visible = state.history.filter((message) => !message.hidden);
  if (visible.length === 0) {
    addWelcomeNote();
  } else {
    for (const message of state.history) {
      if (message.hidden) continue;
      if (message.role === 'user') addMessage('user', message.content);
      else addMessage('duck', message.content, message.expression || 'skeptical');
    }
    if (state.solved) addReceiptHint();
  }
  els.suggestions.hidden = visible.length > 0;
  const lastExpression = [...state.expressions].reverse().find((id) => EXPRESSIONS[id]) || 'skeptical';
  setExpression(lastExpression, { pop: false });
  updateSessionUI();
  updateQuickUI();
  return true;
}

function startNewSession() {
  if (state.busy) return;
  state.history = [];
  state.turn = 0;
  state.questions = [];
  state.expressions = ['skeptical'];
  state.evidence = [];
  state.hintsUsed = 0;
  state.bug = '';
  state.rootCause = '';
  state.rootCauseConfirmed = false;
  state.solved = false;
  state.finishedAt = null;
  state.sessionId = createSessionId();
  state.session = createSession();
  state.receiptData = null;
  state.receiptSvg = '';
  els.chat.innerHTML = '';
  els.input.value = '';
  els.input.style.height = 'auto';
  els.suggestions.hidden = false;
  addMessage(
    'duck',
    '把 Bug 讲给我听。我不会替你改，但我会一直问，直到你自己想明白。',
    'skeptical',
  );
  addWelcomeNote();
  setExpression('skeptical');
  updateSessionUI();
  updateQuickUI();
  els.input.focus();
  resetIdle();
}

function renderHistory() {
  const sessions = loadSessions();
  els.historyList.innerHTML = '';
  if (sessions.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'history-empty';
    empty.textContent = '还没有历史会话。聊一次就会出现在这里。';
    els.historyList.appendChild(empty);
    return;
  }

  for (const session of sessions) {
    const item = document.createElement('div');
    item.className = `history-item${session.id === state.sessionId ? ' current' : ''}`;

    const main = document.createElement('button');
    main.type = 'button';
    main.className = 'history-main';
    const title = document.createElement('strong');
    title.textContent = session.title || '未命名调试';
    const meta = document.createElement('span');
    meta.className = 'history-meta';
    const date = new Date(session.updatedAt || session.startedAt || Date.now());
    meta.textContent = `${date.toLocaleString('zh-CN', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })} · ${session.rounds || 0} 轮 · ${session.solved ? '已结案' : '进行中'}`;
    main.append(title, meta);
    main.addEventListener('click', () => {
      if (session.id === state.sessionId) {
        els.historyDialog.close();
        return;
      }
      persist();
      restoreSession(session);
      els.historyDialog.close();
    });

    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'history-delete';
    remove.textContent = '×';
    remove.title = '删除这次会话';
    remove.addEventListener('click', () => {
      deleteSession(session.id);
      if (session.id === state.sessionId) startNewSession();
      renderHistory();
    });

    item.append(main, remove);
    els.historyList.appendChild(item);
  }
}

function openHistory() {
  if (state.busy) return;
  renderHistory();
  els.historyDialog.showModal();
}

function renderEvidenceList() {
  els.evidenceList.innerHTML = '';
  if (state.evidence.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'history-empty';
    empty.textContent = '还没有证据。贴一段日志，或者记一句你观察到的现象。';
    els.evidenceList.appendChild(empty);
    return;
  }
  for (const item of state.evidence) {
    const card = document.createElement('div');
    card.className = 'evidence-item';
    const head = document.createElement('div');
    head.className = 'evidence-item-head';
    const label = document.createElement('span');
    label.textContent = `${item.type || '记录'} · ${new Date(item.createdAt).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}`;
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'evidence-delete';
    remove.textContent = '删除';
    remove.addEventListener('click', () => {
      state.evidence = state.evidence.filter((entry) => entry.id !== item.id);
      persist();
      renderEvidenceList();
      updateQuickUI();
    });
    head.append(label, remove);
    const text = document.createElement('p');
    text.textContent = item.text;
    card.append(head, text);
    els.evidenceList.appendChild(card);
  }
}

function openEvidence() {
  renderEvidenceList();
  els.evidenceDialog.showModal();
  setTimeout(() => els.evidenceText.focus(), 40);
}

function requestHint() {
  if (state.busy || state.hintsUsed >= MAX_HINTS) return;
  state.hintsUsed += 1;
  updateQuickUI();
  addSystemNote(`提示 ${state.hintsUsed}/${MAX_HINTS} · 鸭子只给方向，不给答案`);
  ask(hintPrompt(state.hintsUsed), { hidden: true, hintLevel: state.hintsUsed });
}

function redactForRequest() {
  let count = 0;
  const history = state.history.map((message) => {
    const result = redactSecrets(message.content);
    count += result.count;
    return { ...message, content: result.text };
  });
  const evidence = state.evidence.map((item) => {
    const result = redactSecrets(item.text);
    count += result.count;
    return { ...item, text: result.text };
  });
  return { history, evidence, count };
}

async function ask(text, { hidden = false, hintLevel = 0 } = {}) {
  if (state.busy) return;
  const question = text.trim();
  if (!question) return;

  els.chat.querySelector('.welcome-note')?.remove();
  els.chat.querySelector('.receipt-hint')?.remove();
  if (!hidden) addMessage('user', question);
  state.history.push({ role: 'user', content: question, hidden });
  els.input.value = '';
  els.input.style.height = 'auto';
  els.suggestions.hidden = true;

  if (!state.bug && !hidden) {
    state.bug = question;
    state.session.startedAt = Date.now();
  }
  if (state.solved && !hidden) state.rootCause = question;

  const firstMood = hintLevel ? 'thinking' : expressionForUserText(question) || 'thinking';
  if (firstMood === 'solved') {
    state.solved = true;
    state.rootCause = question;
    state.rootCauseConfirmed = false;
    state.finishedAt = Date.now();
  }
  state.session.phase = nextPhase(state.session.phase, {
    kind: 'user',
    text: question,
    solved: firstMood === 'solved',
  });
  updateSessionUI();
  updateQuickUI();
  persist();

  setExpression(firstMood);
  setBusy(true);
  const typing = showTyping(firstMood);

  state.abortController = new AbortController();
  state.cancelled = false;
  state.partialReply = '';

  let reply = '';
  let expression = 'thinking';
  try {
    if (!isReady()) throw new Error('demo');
    const safe = redactForRequest();
    const userRedactions = redactSecrets(question).count;
    if (userRedactions > 0) addSystemNote(`发送前已遮盖 ${userRedactions} 处疑似密钥或密码`);
    const payload = {
      messages: buildMessages(safe.history, {
        evidence: safe.evidence,
        phase: state.session.phase,
      }),
    };
    if (requestProvider()) payload.provider = requestProvider();
    reply = await streamChat(payload, state.abortController.signal, (partial) => {
      state.partialReply = partial;
      updateStreaming(typing, partial);
    });
    if (!reply.trim()) throw new Error('empty_response');
    expression = hintLevel
      ? expressionForApiReply(reply)
      : expressionForUserText(question) || expressionForApiReply(reply);
    applyStatus();
  } catch (error) {
    const aborted = state.cancelled || error.name === 'AbortError';
    if (aborted) {
      reply = state.partialReply ? `${state.partialReply}\n\n（已停止）` : '';
      expression = 'thinking';
      if (isReady()) setStatus('已停止生成', 'demo');
    } else {
      await new Promise((resolve) => setTimeout(resolve, 420));
      if (hintLevel) {
        const hint = demoHint(hintLevel);
        reply = hint.text;
        expression = hint.expression;
      } else {
        const demo = demoReply(state.turn);
        state.turn += 1;
        if (firstMood === 'solved') {
          reply = '早说嘛。用一句话说说为什么——说不上来，就是还没找到。';
          expression = 'solved';
        } else {
          reply = demo.text;
          expression = firstMood === 'thinking' ? demo.expression : firstMood;
        }
      }
      if (isReady()) setStatus('接口失败 · 演示回复', 'demo');
    }
  } finally {
    typing.remove();
    state.abortController = null;
    setBusy(false);
  }

  if (!reply) {
    state.cancelled = false;
    state.partialReply = '';
    persist();
    els.input.focus();
    return;
  }

  if (expression === 'solved') {
    state.solved = true;
    if (!state.rootCause) state.rootCause = question;
    state.finishedAt = state.finishedAt || Date.now();
  }

  state.history.push({ role: 'assistant', content: reply, expression });
  state.questions.push(reply);
  state.expressions.push(expression);
  state.session.questions += 1;
  state.session.phase = nextPhase(state.session.phase, { kind: 'duck' });
  if (state.solved) state.session.phase = 'conclusion';

  addMessage('duck', reply, expression);
  setExpression(expression);
  updateSessionUI();
  updateQuickUI();
  if (state.solved) addReceiptHint();
  persist();
  state.cancelled = false;
  state.partialReply = '';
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
    evidence: state.evidence,
    hintsUsed: state.hintsUsed,
    durationMs: (state.finishedAt || Date.now()) - state.session.startedAt,
    solved: state.solved,
    date: new Date(),
  };
}

function buildReceiptNow() {
  state.receiptData = currentReceiptData();
  state.receiptSvg = buildReceiptSvg(state.receiptData);
  els.receiptPreview.innerHTML = state.receiptSvg;
  els.receiptDialog.showModal();
}

function openReceipt() {
  if (state.questions.length === 0) return;
  if (state.solved && !state.rootCauseConfirmed) {
    const lastUser = [...state.history]
      .reverse()
      .find((message) => message.role === 'user' && !message.hidden);
    els.rootInput.value = state.rootCause || lastUser?.content || '';
    els.rootDialog.showModal();
    setTimeout(() => els.rootInput.focus(), 40);
    return;
  }
  buildReceiptNow();
}

function confirmRootCause() {
  const text = els.rootInput.value.trim();
  if (text) {
    state.rootCause = text;
    state.rootCauseConfirmed = true;
    persist();
  }
  els.rootDialog.close();
  buildReceiptNow();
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

async function copyReceiptMarkdown() {
  if (!state.receiptData) return;
  try {
    await navigator.clipboard.writeText(buildReceiptMarkdown(state.receiptData));
    els.receiptMarkdown.textContent = '已复制 Markdown';
    setTimeout(() => (els.receiptMarkdown.textContent = '复制 Markdown'), 1600);
  } catch {
    els.receiptMarkdown.textContent = '复制失败';
    setTimeout(() => (els.receiptMarkdown.textContent = '复制 Markdown'), 1600);
  }
}

/* ---------- events ---------- */

els.form.addEventListener('submit', (event) => {
  event.preventDefault();
  if (state.busy) {
    cancelStream();
    return;
  }
  ask(els.input.value);
});

els.input.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' && !event.shiftKey) {
    event.preventDefault();
    if (state.busy) {
      cancelStream();
      return;
    }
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
  startNewSession();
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
  persist();
  const phase = PHASES[phaseIndex(state.session.phase)];
  const notice = document.getElementById('phaseNotice');
  if (notice) {
    notice.textContent = `已调整到「${phase.label}」· ${phase.hint}`;
    notice.classList.add('show');
    clearTimeout(state.phaseNoticeTimer);
    state.phaseNoticeTimer = setTimeout(() => notice.classList.remove('show'), 2200);
  }
});

els.settingsBtn.addEventListener('click', openSettings);
els.status.addEventListener('click', openSettings);
els.settingsClose.addEventListener('click', () => els.settingsDialog.close());
els.settingsTest.addEventListener('click', testSettings);
els.settingsForm.addEventListener('submit', (event) => {
  event.preventDefault();
  saveSettings();
});

els.historyBtn.addEventListener('click', openHistory);
els.historyHeaderBtn.addEventListener('click', openHistory);
els.historyClose.addEventListener('click', () => els.historyDialog.close());
els.historyNew.addEventListener('click', () => {
  startNewSession();
  els.historyDialog.close();
});

els.evidenceBtn.addEventListener('click', openEvidence);
els.evidenceClose.addEventListener('click', () => els.evidenceDialog.close());
els.evidenceForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const text = els.evidenceText.value.trim();
  if (!text) return;
  state.evidence.push({
    id: `e_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    type: els.evidenceType.value,
    text,
    createdAt: Date.now(),
  });
  els.evidenceText.value = '';
  persist();
  renderEvidenceList();
  updateQuickUI();
  addSystemNote(`已记录证据：${els.evidenceType.value}（共 ${state.evidence.length} 条）`);
});

els.hintBtn.addEventListener('click', requestHint);

els.receiptBtn.addEventListener('click', openReceipt);
els.receiptClose.addEventListener('click', () => els.receiptDialog.close());
els.receiptDownload.addEventListener('click', downloadReceipt);
els.receiptCopy.addEventListener('click', copyReceipt);
els.receiptMarkdown.addEventListener('click', copyReceiptMarkdown);

els.rootClose.addEventListener('click', () => els.rootDialog.close());
els.rootSkip.addEventListener('click', () => {
  els.rootDialog.close();
  buildReceiptNow();
});
els.rootForm.addEventListener('submit', (event) => {
  event.preventDefault();
  confirmRootCause();
});

for (const dialog of [
  els.settingsDialog,
  els.receiptDialog,
  els.historyDialog,
  els.evidenceDialog,
  els.rootDialog,
]) {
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

const latest = loadSessions()[0];
if (latest && Array.isArray(latest.messages) && latest.messages.length > 0) {
  restoreSession(latest);
} else {
  startNewSession();
}
checkHealth();
resetIdle();
setInterval(updateSessionUI, 1000);
