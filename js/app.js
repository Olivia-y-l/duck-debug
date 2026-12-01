import { buildMessages, demoReply, expressionForApiReply } from './prompt.js';
import {
  EXPRESSIONS,
  EXPRESSION_IDS,
  MOOD_ORDER,
  expressionForUserText,
} from './persona.js';
import { duckSvg } from './mascot.js';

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
  stage: document.getElementById('duckStage'),
  bubble: document.getElementById('duckBubble'),
  bubbleText: document.getElementById('duckText'),
  moodLabel: document.getElementById('moodLabel'),
  moodRow: document.getElementById('moodRow'),
  shuffle: document.getElementById('shuffleBtn'),
  suggestions: document.getElementById('suggestions'),
};

const state = {
  history: [],
  turn: 0,
  busy: false,
  ready: false,
  model: '',
  expression: 'skeptical',
  idleTimer: null,
};

function avatarSvg(expression) {
  return duckSvg(expression, { variant: 'avatar' });
}

function setStatus(text, cls = '') {
  els.status.className = `chip ${cls}`.trim();
  els.status.innerHTML = '<i class="dot"></i>';
  els.status.append(document.createTextNode(text));
}

async function checkHealth() {
  try {
    const response = await fetch('/api/health');
    const data = await response.json();
    state.ready = Boolean(data.ready);
    state.model = data.model || '';
    if (state.ready) {
      setStatus(`在线 · ${data.model}`, 'ready');
      els.chatStatus.textContent = '鸭子在线';
    } else {
      setStatus('演示模式 · 没配 Key', 'demo');
      els.chatStatus.textContent = '鸭子在线 · 演示';
    }
  } catch {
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

async function ask(text) {
  if (state.busy) return;
  const question = text.trim();
  if (!question) return;

  els.chat.querySelector('.welcome-note')?.remove();
  addMessage('user', question);
  state.history.push({ role: 'user', content: question });
  els.input.value = '';
  els.input.style.height = 'auto';
  els.suggestions.hidden = true;

  const firstMood = expressionForUserText(question) || 'thinking';
  setExpression(firstMood);
  setBusy(true);
  const typing = showTyping(firstMood);

  let reply;
  let expression;
  try {
    if (!state.ready) throw new Error('demo');
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ messages: buildMessages(state.history) }),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'request failed');
    reply = data.content;
    expression = expressionForUserText(question) || expressionForApiReply(reply);
    if (state.ready) setStatus(`在线 · ${state.model || '模型'}`, 'ready');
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
    if (state.ready) setStatus('接口失败 · 演示回复', 'demo');
  } finally {
    typing.remove();
    setBusy(false);
  }

  state.history.push({ role: 'assistant', content: reply });
  addMessage('duck', reply, expression);
  setExpression(expression);
  els.input.focus();
  resetIdle();
}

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
  els.chat.innerHTML = '';
  els.suggestions.hidden = false;
  addMessage(
    'duck',
    '把 Bug 讲给我听。我不会替你改，但我会一直问，直到你自己想明白。',
    'skeptical',
  );
  addWelcomeNote();
  setExpression('skeptical');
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

['pointerdown', 'keydown'].forEach((eventName) => {
  document.addEventListener(eventName, resetIdle, { passive: true });
});

els.brandMark.innerHTML = avatarSvg('skeptical');
buildMoodRow();
setExpression('skeptical', { pop: false });
addMessage(
  'duck',
  '把 Bug 讲给我听。我不会替你改，但我会一直问，直到你自己想明白。',
  'skeptical',
);
addWelcomeNote();
checkHealth();
resetIdle();
