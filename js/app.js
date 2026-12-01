import { buildMessages, demoReply } from './prompt.js';

const els = {
  chat: document.getElementById('messages'),
  form: document.getElementById('askForm'),
  input: document.getElementById('askInput'),
  send: document.getElementById('sendBtn'),
  reset: document.getElementById('resetBtn'),
  status: document.getElementById('statusChip'),
  bubble: document.getElementById('duckBubble'),
  bubbleText: document.getElementById('duckText'),
  suggestions: document.getElementById('suggestions'),
};

let history = [];
let turn = 0;
let busy = false;
let ready = false;

async function checkHealth() {
  try {
    const response = await fetch('/api/health');
    const data = await response.json();
    ready = Boolean(data.ready);
    els.status.textContent = ready ? `已连接 · ${data.model}` : '演示模式 · 未配置 API Key';
    els.status.classList.toggle('demo', !ready);
  } catch {
    els.status.textContent = '服务未启动';
  }
}

function addBubble(role, text) {
  const bubble = document.createElement('div');
  bubble.className = `bubble ${role}`;
  bubble.textContent = text;
  els.chat.appendChild(bubble);
  els.chat.scrollTop = els.chat.scrollHeight;
  if (role === 'user') els.suggestions.hidden = true;
  return bubble;
}

function setDuck(text) {
  els.bubbleText.textContent = text;
  els.bubble.classList.remove('pop');
  void els.bubble.offsetWidth;
  els.bubble.classList.add('pop');
}

function setBusy(value) {
  busy = value;
  els.send.disabled = value;
  els.send.textContent = value ? '…' : '问问鸭子';
}

function showTyping() {
  const bubble = document.createElement('div');
  bubble.className = 'bubble duck typing';
  bubble.innerHTML = '<span></span><span></span><span></span>';
  els.chat.appendChild(bubble);
  els.chat.scrollTop = els.chat.scrollHeight;
  return bubble;
}

async function ask(text) {
  if (busy) return;
  const question = text.trim();
  if (!question) return;

  addBubble('user', question);
  history.push({ role: 'user', content: question });
  els.input.value = '';
  els.input.style.height = 'auto';
  setBusy(true);
  const typing = showTyping();

  let reply;
  try {
    if (!ready) throw new Error('demo');
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ messages: buildMessages(history) }),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'request failed');
    reply = data.content;
  } catch {
    await new Promise((resolve) => setTimeout(resolve, 350));
    reply = demoReply(turn);
    turn += 1;
  } finally {
    typing.remove();
    setBusy(false);
  }

  history.push({ role: 'assistant', content: reply });
  addBubble('duck', reply);
  setDuck(reply);
  els.input.focus();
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
  els.input.style.height = `${Math.min(els.input.scrollHeight, 140)}px`;
});

els.reset.addEventListener('click', () => {
  history = [];
  turn = 0;
  els.chat.innerHTML = '';
  els.suggestions.hidden = false;
  addBubble('duck', '嗨，我是一只鸭子。把 bug 讲给我听，我不会给你答案，但会问你几个问题。');
  setDuck('先说说：它什么时候开始不对的？');
  els.input.focus();
});

els.suggestions.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-q]');
  if (button) ask(button.dataset.q);
});

checkHealth();
addBubble('duck', '嗨，我是一只鸭子。把 bug 讲给我听，我不会给你答案，但会问你几个问题。');
