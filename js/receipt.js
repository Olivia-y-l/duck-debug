import { EXPRESSIONS } from './persona.js';
import { duckSvg } from './mascot.js';
import { formatDuration } from './session.js';
import { MAX_HINTS } from './hints.js';

const C = {
  paper: '#fbf6ec',
  card: '#fffdf8',
  ink: '#26232f',
  ink2: '#5b5468',
  muted: '#91887a',
  line: '#e2d6c2',
  yellow: '#ffd43b',
  yellowSoft: '#fff2c0',
  lilac: '#ece7ff',
  purple: '#6c5ce7',
  mint: '#dff4ea',
  orange: '#f08c00',
};

const MONO = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
const SANS = 'Segoe UI, PingFang SC, Microsoft YaHei, system-ui, sans-serif';

function escapeXml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

function wrap(text, maxChars, maxLines) {
  const chars = [...String(text ?? '').replace(/\s+/g, ' ').trim()];
  if (chars.length === 0) return [''];
  const lines = [];
  for (let i = 0; i < chars.length && lines.length < maxLines; i += maxChars) {
    lines.push(chars.slice(i, i + maxChars).join(''));
  }
  if (chars.length > maxChars * maxLines) {
    lines[lines.length - 1] = `${lines[lines.length - 1].slice(0, -1)}…`;
  }
  return lines;
}

function dedupeTrail(expressions) {
  const out = [];
  for (const id of expressions) {
    if (!EXPRESSIONS[id]) continue;
    if (out[out.length - 1] !== id) out.push(id);
  }
  return out.length ? out : ['skeptical'];
}

function textLines(lines, x, y, { size = 21, lineHeight = 30, fill = C.ink, weight = 500 } = {}) {
  return lines
    .map(
      (line, index) =>
        `<text x="${x}" y="${y + index * lineHeight}" font-family="${SANS}" font-size="${size}" font-weight="${weight}" fill="${fill}">${escapeXml(line)}</text>`,
    )
    .join('');
}

function statBox(x, label, value, width = 236) {
  return `
    <g>
      <rect x="${x}" y="258" width="${width}" height="92" rx="16" fill="${C.yellowSoft}" stroke="${C.line}" stroke-width="1.5"/>
      <text x="${x + 16}" y="283" font-family="${MONO}" font-size="9.5" font-weight="700" letter-spacing="1.2" fill="${C.muted}">${label}</text>
      <text x="${x + 16}" y="330" font-family="${SANS}" font-size="32" font-weight="800" fill="${C.ink}">${escapeXml(value)}</text>
    </g>`;
}

/**
 * A shareable "debug receipt". The SVG is self-contained (no external assets)
 * so it can be shown in the dialog and rasterised to PNG in the browser.
 */
export function buildReceiptSvg({
  bug = '',
  rootCause = '',
  questions = [],
  expressions = [],
  evidence = [],
  durationMs = 0,
  solved = false,
  date = new Date(),
} = {}) {
  const trail = dedupeTrail(expressions);
  const latest = trail[trail.length - 1];
  const avatar = duckSvg(solved ? 'solved' : latest, { variant: 'avatar' }).replace(
    '<svg ',
    '<svg x="654" y="54" width="180" height="180" ',
  );
  const bugLines = wrap(bug || '还没有 Bug。先讲一个。', 28, 4);
  const causeLines = wrap(
    solved
      ? rootCause || '鸭子说：先别急着收工，用一句话总结原因。'
      : '还没结案。把最后一步验证完，再来领这张卡。',
    30,
    3,
  );
  const asked = (questions.length ? questions : ['鸭子还没开始问。']).slice(0, 4);
  const dateLabel = `${date.getFullYear()}.${String(date.getMonth() + 1).padStart(2, '0')}.${String(date.getDate()).padStart(2, '0')}`;
  const trailLabel = trail.map((id) => EXPRESSIONS[id].label).join('  →  ');

  const questionBlocks = asked
    .map((question, index) => {
      const y = 650 + index * 52;
      const lines = wrap(`“${question}”`, 38, 2);
      return `
        <g>
          <circle cx="94" cy="${y - 6}" r="11" fill="${C.ink}"/>
          <text x="94" y="${y - 2}" text-anchor="middle" font-family="${MONO}" font-size="10" font-weight="700" fill="${C.yellow}">${index + 1}</text>
          ${textLines(lines, 118, y, { size: 17, lineHeight: 22, fill: C.ink2, weight: 500 })}
        </g>`;
    })
    .join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="1200" viewBox="0 0 900 1200" font-family="${SANS}">
    <rect width="900" height="1200" fill="${C.paper}"/>
    <rect x="30" y="24" width="840" height="1152" rx="28" fill="${C.card}" stroke="${C.ink}" stroke-width="2.5"/>
    <rect x="30" y="24" width="840" height="10" rx="5" fill="${C.ink}"/>

    <text x="66" y="92" font-family="${MONO}" font-size="12" font-weight="700" letter-spacing="2" fill="${C.muted}">DUCK-DEBUG / DEBUG RECEIPT</text>
    <text x="834" y="92" text-anchor="end" font-family="${MONO}" font-size="12" fill="${C.muted}">${dateLabel}</text>

    <text x="66" y="156" font-size="46" font-weight="850" letter-spacing="-1" fill="${C.ink}">调试结案报告</text>
    <text x="66" y="192" font-size="18" fill="${C.ink2}">${solved ? '这个 Bug，鸭子陪你问清楚了。' : '一次还在进行中的调试会话。'}</text>

    <rect x="644" y="44" width="200" height="200" rx="32" fill="${C.lilac}" transform="rotate(4 744 144)"/>
    ${avatar}

    ${statBox(66, 'QUESTIONS / 问题', String(questions.length), 180)}
    ${statBox(258, 'TIME / 用时', formatDuration(durationMs), 180)}
    ${statBox(450, 'FACES / 表情', String(trail.length), 180)}
    ${statBox(642, 'EVIDENCE / 证据', String(evidence.length), 180)}

    <text x="66" y="404" font-family="${MONO}" font-size="11" font-weight="700" letter-spacing="1.8" fill="${C.muted}">01 / 现象</text>
    <rect x="66" y="422" width="768" height="138" rx="16" fill="#fff8e8" stroke="${C.line}" stroke-width="1.5"/>
    ${textLines(bugLines, 88, 458, { size: 21, lineHeight: 30, fill: C.ink, weight: 600 })}

    <text x="66" y="608" font-family="${MONO}" font-size="11" font-weight="700" letter-spacing="1.8" fill="${C.muted}">02 / 鸭子问过的问题</text>
    <path d="M66 620h768" stroke="${C.line}" stroke-width="1.5" stroke-dasharray="5 5"/>
    ${questionBlocks}

    <text x="66" y="874" font-family="${MONO}" font-size="11" font-weight="700" letter-spacing="1.8" fill="${C.muted}">03 / 结论</text>
    <rect x="66" y="892" width="768" height="118" rx="16" fill="${solved ? C.yellowSoft : '#f4f0e8'}" stroke="${solved ? C.orange : C.line}" stroke-width="1.5"/>
    ${textLines(causeLines, 88, 928, { size: 20, lineHeight: 28, fill: solved ? C.ink : C.muted, weight: solved ? 700 : 500 })}

    <text x="66" y="1056" font-family="${MONO}" font-size="11" font-weight="700" letter-spacing="1.8" fill="${C.muted}">04 / 表情轨迹</text>
    <text x="66" y="1086" font-size="18" font-weight="600" fill="${C.ink}">${escapeXml(trailLabel)}</text>

    <path d="M66 1112h768" stroke="${C.line}" stroke-width="1.5" stroke-dasharray="6 5"/>
    <text x="66" y="1146" font-size="17" font-weight="700" fill="${C.ink}">把 Bug 讲给鸭子听。想清楚，再动手。</text>
    <text x="834" y="1146" text-anchor="end" font-family="${MONO}" font-size="11" fill="${C.muted}">local-first · duck-debug</text>
  </svg>`;
}

export function buildReceiptText({
  bug = '',
  rootCause = '',
  questions = [],
  durationMs = 0,
  solved = false,
  date = new Date(),
} = {}) {
  const dateLabel = date.toLocaleDateString('zh-CN');
  const lines = [
    'DEBUG RECEIPT · duck-debug',
    dateLabel,
    '',
    `现象：${bug || '还没有 Bug。'}`,
    '',
    `鸭子问过 ${questions.length} 个问题：`,
    ...(questions.length ? questions.map((q, i) => `${i + 1}. ${q}`) : ['还没开始问。']),
    '',
    `结论：${solved ? rootCause || '找到了，但还没说出原因。' : '还没结案。'}`,
    `用时：${formatDuration(durationMs)}`,
    '',
    '把 Bug 讲给鸭子听。想清楚，再动手。',
  ];
  return lines.join('\n');
}

export function buildReceiptMarkdown({
  bug = '',
  rootCause = '',
  questions = [],
  expressions = [],
  evidence = [],
  hintsUsed = 0,
  durationMs = 0,
  solved = false,
  date = new Date(),
} = {}) {
  const trail = dedupeTrail(expressions).map((id) => EXPRESSIONS[id].label);
  const lines = [
    '# 🦆 Debug Receipt',
    '',
    `> ${solved ? '已结案' : '进行中'} · ${date.toLocaleDateString('zh-CN')} · ${formatDuration(durationMs)}`,
    '',
    '## 现象',
    '',
    bug || '还没有 Bug。',
    '',
    '## 鸭子问过的问题',
    '',
    ...(questions.length ? questions.map((q, i) => `${i + 1}. ${q}`) : ['还没开始问。']),
    '',
    '## 结论',
    '',
    solved ? rootCause || '找到了，但还没说出原因。' : '还没结案。',
    '',
    '## 调试信息',
    '',
    `- 表情轨迹：${trail.join(' → ')}`,
    `- 提示使用：${hintsUsed}/${MAX_HINTS}`,
    `- 证据：${evidence.length} 条`,
  ];
  if (evidence.length) {
    lines.push('', '### 证据摘要', '');
    for (const item of evidence.slice(0, 4)) {
      lines.push(`- **${item.type || '记录'}**：${String(item.text || '').replace(/\s+/g, ' ').slice(0, 160)}`);
    }
  }
  lines.push('', '---', '', '把 Bug 讲给鸭子听。想清楚，再动手。', '');
  return lines.join('\n');
}
