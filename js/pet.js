import { duckSvg } from './mascot.js';

const els = {
  card: document.getElementById('petCard'),
  avatar: document.getElementById('petAvatar'),
  bubble: document.getElementById('petBubble'),
  badge: document.getElementById('petBadge'),
  fill: document.getElementById('petFill'),
  crash: document.getElementById('petCrash'),
  focus: document.getElementById('petFocus'),
  hide: document.getElementById('petHide'),
};

let expression = 'skeptical';
let effectTimer = null;

function applyEffect(effect = '', badge = '') {
  els.card.className = 'pet-card';
  if (effect) els.card.classList.add(`effect-${effect}`);
  if (badge) {
    els.badge.hidden = false;
    els.badge.textContent = badge;
    els.badge.className = `pet-badge${effect === 'stamp' ? ' stamp' : effect === 'success' ? ' success' : ''}`;
  } else {
    els.badge.hidden = true;
  }
  clearTimeout(effectTimer);
  if (effect && effect !== 'collapse' && effect !== 'thinking') {
    effectTimer = setTimeout(() => {
      els.card.className = 'pet-card';
    }, 2400);
  }
}

function render(payload = {}) {
  const next = payload.expression || 'skeptical';
  if (next !== expression || !els.avatar.innerHTML) {
    expression = next;
    els.avatar.innerHTML = duckSvg(expression, { variant: 'avatar' });
  }
  if (payload.line) els.bubble.textContent = payload.line;
  const crash = Math.max(0, Math.min(100, Number(payload.crash) || 0));
  els.fill.style.width = `${crash}%`;
  els.crash.textContent = `${Math.round(crash)}%`;
  const effect = payload.effect || (crash >= 90 ? 'collapse' : '');
  applyEffect(effect, payload.badge || '');
}

render({ expression: 'skeptical', line: '代码还活着。', crash: 0 });

window.duckDesktop?.onPetMood((payload) => render(payload));

els.focus.addEventListener('click', () => window.duckDesktop?.focusMain());
els.hide.addEventListener('click', async () => {
  await window.duckDesktop?.togglePet(false);
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') window.duckDesktop?.togglePet(false);
});
