import { EXPRESSIONS, isExpression } from './persona.js';

const C = {
  yellow: '#ffd43b',
  belly: '#ffe37a',
  ink: '#26232f',
  cream: '#fff8e7',
  paper: '#fffdf7',
  orange: '#f08c00',
  orangeDeep: '#d97706',
  tongue: '#d9480f',
  blush: '#ff9f80',
  lilac: '#ece7ff',
  purple: '#6c5ce7',
  blue: '#6f8df6',
  mint: '#4cc9a4',
  coral: '#ef6f5e',
  sky: '#7cc7f5',
  desk: '#e8d5b5',
  deskEdge: '#cdb08a',
  screen: '#1d2030',
  screenInner: '#151824',
  metal: '#c9c4d8',
};

const MONO = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';

const POSES = {
  skeptical: { laptop: true, prop: 'question', bg: '#fff1bf' },
  thinking: { laptop: true, prop: 'thought', bg: '#e9e4ff' },
  analyzing: { laptop: true, prop: 'magnifier', bg: '#e3efff' },
  idea: { laptop: false, prop: 'bulb', bg: '#fff0b8' },
  solved: { laptop: false, prop: 'sparkle', bg: '#e2f6ee' },
  concerned: { laptop: false, prop: 'alert', bg: '#ffe6e2' },
  deadpan: { laptop: false, prop: 'dots', bg: '#f0ebe2' },
  sleepy: { laptop: false, prop: 'zzz', bg: '#e9e4ff' },
};

function tuft() {
  return `
    <g fill="${C.yellow}" stroke="${C.ink}" stroke-width="5" stroke-linejoin="round">
      <path d="M210 66c-6-18 0-32 11-40 0 13 4 24 12 31z" />
      <path d="M234 54c-1-21 9-35 23-40-2 15 2 28 10 37z" />
      <path d="M260 60c5-16 16-25 28-26-7 11-6 22 0 31z" />
    </g>`;
}

function silhouette() {
  return `
    <path d="M240 52C294 52 328 92 326 144c-1 22 4 36 18 52 22 24 32 58 24 96-8 36-60 58-128 58s-120-22-128-58c-8-38 2-72 24-96 14-16 19-30 18-52-2-52 32-92 86-92z"
      fill="${C.yellow}" stroke="${C.ink}" stroke-width="6" stroke-linejoin="round"/>
    <ellipse cx="240" cy="286" rx="82" ry="54" fill="${C.belly}" opacity="0.9"/>
    <path d="M206 304q12 7 24 0M252 310q12 7 24 0" fill="none" stroke="${C.orange}" stroke-width="3" stroke-linecap="round" opacity="0.25"/>`;
}

function feet() {
  return `
    <g fill="${C.orange}" stroke="${C.ink}" stroke-width="4" stroke-linejoin="round">
      <path d="M156 356c0-12 10-18 20-18 7 0 12 2 16 6 3-4 8-6 14-6 10 0 17 6 17 16 0 7-8 11-21 11h-24c-13 0-22-3-22-9z"/>
      <path d="M248 356c0-12 10-18 20-18 7 0 12 2 16 6 3-4 8-6 14-6 10 0 17 6 17 16 0 7-8 11-21 11h-24c-13 0-22-3-22-9z"/>
    </g>`;
}

function blush() {
  return `
    <ellipse cx="172" cy="196" rx="14" ry="8" fill="${C.blush}" opacity="0.55"/>
    <ellipse cx="320" cy="212" rx="11" ry="7" fill="${C.blush}" opacity="0.4"/>`;
}

function eyes(expression) {
  switch (expression) {
    case 'skeptical':
      return `
        <path d="M190 149q16 9 31 1" fill="none" stroke="${C.ink}" stroke-width="5" stroke-linecap="round"/>
        <circle cx="273" cy="148" r="9" fill="${C.ink}"/>
        <circle cx="276" cy="145" r="2.8" fill="${C.paper}"/>`;
    case 'thinking':
      return `
        <circle cx="203" cy="141" r="9" fill="${C.ink}"/>
        <circle cx="269" cy="141" r="9" fill="${C.ink}"/>
        <circle cx="206" cy="138" r="2.8" fill="${C.paper}"/>
        <circle cx="272" cy="138" r="2.8" fill="${C.paper}"/>`;
    case 'analyzing':
      return `
        <circle cx="203" cy="152" r="8" fill="${C.ink}"/>
        <circle cx="269" cy="152" r="8" fill="${C.ink}"/>
        <circle cx="206" cy="149" r="2.5" fill="${C.paper}"/>
        <circle cx="272" cy="149" r="2.5" fill="${C.paper}"/>`;
    case 'idea':
      return `
        <circle cx="207" cy="146" r="12" fill="${C.paper}" stroke="${C.ink}" stroke-width="3"/>
        <circle cx="207" cy="146" r="6" fill="${C.ink}"/>
        <circle cx="209" cy="143" r="2" fill="${C.paper}"/>
        <circle cx="273" cy="146" r="12" fill="${C.paper}" stroke="${C.ink}" stroke-width="3"/>
        <circle cx="273" cy="146" r="6" fill="${C.ink}"/>
        <circle cx="275" cy="143" r="2" fill="${C.paper}"/>`;
    case 'solved':
      return '';
    case 'concerned':
      return `
        <circle cx="207" cy="150" r="7" fill="${C.ink}"/>
        <circle cx="271" cy="150" r="7" fill="${C.ink}"/>
        <circle cx="209" cy="153" r="1.8" fill="${C.paper}"/>
        <circle cx="273" cy="153" r="1.8" fill="${C.paper}"/>`;
    case 'deadpan':
      return `
        <path d="M190 147h32M250 147h32" fill="none" stroke="${C.ink}" stroke-width="4.5" stroke-linecap="round"/>
        <circle cx="207" cy="153" r="4" fill="${C.ink}"/>
        <circle cx="273" cy="153" r="4" fill="${C.ink}"/>`;
    case 'sleepy':
      return `
        <path d="M190 146q17 14 32 0M250 146q17 14 32 0" fill="none" stroke="${C.ink}" stroke-width="5" stroke-linecap="round"/>`;
    default:
      return '';
  }
}

function brows(expression) {
  const line = (d) =>
    `<path d="${d}" fill="none" stroke="${C.ink}" stroke-width="6" stroke-linecap="round"/>`;
  switch (expression) {
    case 'skeptical':
      return line('M186 105q18-14 35-5') + line('M249 117q17-5 32 4');
    case 'thinking':
      return line('M188 108q18-9 33 2') + line('M247 111q16-11 32-3');
    case 'idea':
      return line('M186 100q18-16 35-5') + line('M248 95q18-11 33 0');
    case 'solved':
      return line('M186 108q18-12 33-3');
    case 'concerned':
      return line('M186 118q18-16 34-5') + line('M247 113q18-11 34 5');
    case 'analyzing':
      return line('M188 112h32') + line('M248 103q18-9 33 1');
    case 'deadpan':
      return line('M190 110h32') + line('M247 110h32');
    case 'sleepy':
      return line('M190 111q17 4 31-3') + line('M247 108q16 7 32 4');
    default:
      return '';
  }
}

function beak(expression) {
  const open = expression === 'idea';
  const smirk = expression === 'solved' || expression === 'deadpan';
  const transform = open
    ? 'translate(0 8) rotate(6 272 198)'
    : smirk
      ? 'rotate(-5 272 198)'
      : '';
  return `
    <g class="mascot-beak">
      <path d="M246 180q44-10 62 6-14 16-56 10-10-1-10-8t4-8z"
        fill="${C.orange}" stroke="${C.ink}" stroke-width="4" stroke-linejoin="round"/>
      <circle cx="276" cy="184" r="2.2" fill="${C.ink}" opacity="0.7"/>
      ${open ? `<path d="M256 196q17 4 31-4-4 17-17 19-13 2-14-15z" fill="${C.tongue}"/>` : ''}
      <g transform="${transform}">
        <path d="M250 196q40 6 56-8-10 24-42 24-16 0-14-16z"
          fill="${C.orangeDeep}" stroke="${C.ink}" stroke-width="4" stroke-linejoin="round"/>
      </g>
    </g>`;
}

function glasses() {
  return `
    <g class="mascot-glasses">
      <circle cx="207" cy="146" r="29" fill="${C.paper}" opacity="0.14"/>
      <circle cx="273" cy="146" r="29" fill="${C.paper}" opacity="0.14"/>
      <circle cx="207" cy="146" r="29" fill="none" stroke="${C.ink}" stroke-width="6"/>
      <circle cx="273" cy="146" r="29" fill="none" stroke="${C.ink}" stroke-width="6"/>
      <path d="M236 143h8" stroke="${C.ink}" stroke-width="5" stroke-linecap="round"/>
      <path d="M178 141l-16-7M302 141l16-7" stroke="${C.ink}" stroke-width="5" stroke-linecap="round"/>
      <path d="M191 132q8-8 18-9" fill="none" stroke="${C.paper}" stroke-width="3" stroke-linecap="round" opacity="0.65"/>
      <path d="M198 129l8 8-5 8 9 7" fill="none" stroke="${C.ink}" stroke-width="1.6" stroke-linecap="round" opacity="0.4"/>
    </g>`;
}

function sunglasses() {
  return `
    <g class="mascot-shades">
      <path d="M176 122h56q10 0 10 10v10q0 16-16 16h-34q-16 0-16-16v-10q0-10 10-10z"
        fill="${C.ink}" stroke="${C.ink}" stroke-width="3"/>
      <path d="M238 122h56q10 0 10 10v10q0 16-16 16h-34q-16 0-16-16v-10q0-10 10-10z"
        fill="${C.ink}" stroke="${C.ink}" stroke-width="3"/>
      <path d="M232 135h6" stroke="${C.ink}" stroke-width="5"/>
      <path d="M178 128l-16-7M302 128l16-7" stroke="${C.ink}" stroke-width="5" stroke-linecap="round"/>
      <path d="M189 132l12 6M251 132l12 6" stroke="${C.paper}" stroke-width="3" stroke-linecap="round" opacity="0.35"/>
    </g>`;
}

function sweatDrop() {
  return `
    <path d="M320 104c-8 11-11 18-6 23 5 6 14 3 14-5 0-5-3-11-8-18z"
      fill="${C.sky}" stroke="${C.ink}" stroke-width="3" stroke-linejoin="round"/>`;
}

function face(expression) {
  return `
    ${blush()}
    ${beak(expression)}
    ${eyes(expression)}
    ${expression === 'solved' ? sunglasses() : glasses()}
    ${brows(expression)}
    ${expression === 'concerned' ? sweatDrop() : ''}`;
}

function limb(d, width = 30) {
  return `
    <path d="${d}" fill="none" stroke="${C.ink}" stroke-width="${width + 8}" stroke-linecap="round"/>
    <path d="${d}" fill="none" stroke="${C.yellow}" stroke-width="${width}" stroke-linecap="round"/>`;
}

function arms(expression, laptop) {
  if (laptop) {
    const leftTyping = limb('M158 266c-2 30 12 48 38 54');
    if (expression === 'analyzing') {
      return {
        before: leftTyping + limb('M322 266c2 30-12 48-38 54'),
        after: '',
      };
    }
    return {
      before: leftTyping + limb('M328 258c4-22-4-34-30-30'),
      after: '',
    };
  }

  switch (expression) {
    case 'idea':
      return {
        before: limb('M154 258c-26-14-34-44-22-66') + limb('M326 258c26-14 34-44 22-66'),
        after: '',
      };
    case 'solved':
    case 'deadpan':
      return {
        before: limb('M326 268c-36 22-84 28-132 26') + limb('M154 268c36 22 84 28 132 26'),
        after: '',
      };
    case 'concerned':
      return {
        before: limb('M158 270c18 18 44 28 66 30') + limb('M322 270c-18 18-44 28-66 30'),
        after: '',
      };
    case 'sleepy':
    default:
      return {
        before: limb('M156 260c-16 22-20 44-12 60') + limb('M324 260c16 22 20 44 12 60'),
        after: '',
      };
  }
}

function laptop() {
  return `
    <g class="mascot-laptop">
      <ellipse cx="240" cy="352" rx="138" ry="10" fill="${C.ink}" opacity="0.12"/>
      <path d="M126 336h228l16 14H110z" fill="${C.metal}" stroke="${C.ink}" stroke-width="4" stroke-linejoin="round"/>
      <rect x="108" y="348" width="264" height="9" rx="4.5" fill="#3a3d52" stroke="${C.ink}" stroke-width="3"/>
      <path d="M148 346h184" stroke="#8f8aa3" stroke-width="2.5" stroke-linecap="round"/>
      <rect x="146" y="252" width="188" height="90" rx="11" fill="${C.screen}" stroke="${C.ink}" stroke-width="5"/>
      <rect x="156" y="262" width="168" height="66" rx="5" fill="${C.screenInner}"/>
      <circle cx="163" cy="257" r="2.3" fill="${C.coral}"/>
      <circle cx="172" cy="257" r="2.3" fill="${C.yellow}"/>
      <circle cx="181" cy="257" r="2.3" fill="${C.mint}"/>
      <g stroke-linecap="round">
        <path d="M166 274h50" stroke="${C.mint}" stroke-width="4"/>
        <path d="M178 284h72" stroke="${C.blue}" stroke-width="4"/>
        <path d="M166 294h34" stroke="${C.coral}" stroke-width="4"/>
        <path d="M208 294h54" stroke="${C.paper}" stroke-width="4" opacity="0.5"/>
        <path d="M178 304h44" stroke="${C.mint}" stroke-width="4"/>
        <path d="M230 304h42" stroke="${C.yellow}" stroke-width="4"/>
        <path d="M166 314h62" stroke="${C.blue}" stroke-width="4"/>
        <path d="M236 314h28" stroke="${C.paper}" stroke-width="4" opacity="0.35"/>
      </g>
      <path d="M286 294l6-6 6 6-6 6z" fill="${C.coral}"/>
      <rect x="276" y="320" width="7" height="8" rx="1" fill="${C.yellow}"/>
    </g>`;
}

function sceneDesk() {
  return `
    <g class="mascot-desk">
      <rect x="22" y="356" width="436" height="14" rx="7" fill="${C.desk}" stroke="${C.ink}" stroke-width="4"/>
      <path d="M22 370h436" stroke="${C.deskEdge}" stroke-width="4"/>
      <g class="mug">
        <path d="M58 318h40v34q0 8-8 8H66q-8 0-8-8z" fill="${C.paper}" stroke="${C.ink}" stroke-width="4"/>
        <path d="M98 326q18-2 18 9t-18 9" fill="none" stroke="${C.ink}" stroke-width="4"/>
        <text x="78" y="340" text-anchor="middle" font-family="${MONO}" font-size="10" font-weight="700" fill="${C.ink}">&gt;_</text>
        <path d="M70 309q5-7 0-14M83 309q5-7 0-14" fill="none" stroke="${C.ink}" stroke-width="3" stroke-linecap="round" opacity="0.35"/>
      </g>
      <g class="sticky" transform="translate(366 318) rotate(-6)">
        <rect width="86" height="30" rx="3" fill="#fff0a8" stroke="${C.ink}" stroke-width="3"/>
        <text x="43" y="13" text-anchor="middle" font-size="8.5" font-weight="700" fill="${C.ink}">加日志</text>
        <text x="43" y="24" text-anchor="middle" font-size="8.5" font-weight="700" fill="${C.ink}">了吗？</text>
      </g>
    </g>`;
}

function backdrop() {
  return `
    <g class="mascot-backdrop">
      <path d="M52 290C20 198 74 96 164 66c90-30 216-26 274 44 58 70 26 180-46 224-72 44-304 46-340-44z"
        fill="${C.lilac}"/>
      <g fill="${C.purple}" opacity="0.3">
        <circle cx="92" cy="132" r="3"/>
        <circle cx="406" cy="238" r="3"/>
        <circle cx="332" cy="60" r="2.5"/>
        <circle cx="62" cy="242" r="2.5"/>
      </g>
      <g stroke="${C.orange}" stroke-width="4" stroke-linecap="round" opacity="0.55">
        <path d="M86 168v14M79 175h14"/>
        <path d="M412 104v12M406 110h12"/>
      </g>
    </g>`;
}

function prop(expression) {
  const wrap = (inner) => `<g transform="translate(378 72)"><g class="mascot-prop">${inner}</g></g>`;
  switch (expression) {
    case 'skeptical':
      return wrap(`
        <text x="10" y="56" font-size="62" font-weight="800" fill="${C.yellow}" stroke="${C.ink}"
          stroke-width="4" paint-order="stroke" transform="rotate(12 22 38)">?</text>
        <path d="M0 74l-9 6M44 6l6-9" stroke="${C.ink}" stroke-width="3" stroke-linecap="round" opacity="0.5"/>`);
    case 'thinking':
      return wrap(`
        <rect x="-18" y="2" width="72" height="44" rx="20" fill="${C.paper}" stroke="${C.ink}" stroke-width="3"/>
        <path d="M4 44l-4 13 17-9z" fill="${C.paper}" stroke="${C.ink}" stroke-width="3" stroke-linejoin="round"/>
        <text x="18" y="35" text-anchor="middle" font-size="25" font-weight="800" fill="${C.purple}">?</text>
        <circle cx="-22" cy="50" r="4" fill="${C.paper}" stroke="${C.ink}" stroke-width="2.5"/>
        <circle cx="-31" cy="62" r="2.8" fill="${C.paper}" stroke="${C.ink}" stroke-width="2.5"/>`);
    case 'idea':
      return wrap(`
        <circle cx="22" cy="24" r="17" fill="${C.yellow}" stroke="${C.ink}" stroke-width="3.5"/>
        <path d="M13 38h18l-3 8H16z" fill="${C.metal}" stroke="${C.ink}" stroke-width="3" stroke-linejoin="round"/>
        <path d="M16 49h12" stroke="${C.ink}" stroke-width="3" stroke-linecap="round"/>
        <path d="M22 2V-6M7 8L1 2M37 8l6-6" stroke="${C.orange}" stroke-width="3.5" stroke-linecap="round"/>`);
    case 'solved':
      return wrap(`
        <g fill="${C.yellow}" stroke="${C.ink}" stroke-width="2.5">
          <path d="M6 8l4 10 10 4-10 4-4 10-4-10-10-4 10-4z"/>
          <path d="M50 42l3 7 7 3-7 3-3 7-3-7-7-3 7-3z"/>
        </g>
        <g transform="rotate(8 28 30)">
          <rect x="2" y="22" width="52" height="24" rx="4" fill="${C.mint}" stroke="${C.ink}" stroke-width="3"/>
          <text x="28" y="38" text-anchor="middle" font-family="${MONO}" font-size="10" font-weight="700" fill="${C.ink}">LGTM</text>
        </g>`);
    case 'concerned':
      return wrap(`
        <path d="M20 2l24 44H-4z" fill="${C.yellow}" stroke="${C.ink}" stroke-width="3.5" stroke-linejoin="round"/>
        <path d="M20 16v15" stroke="${C.ink}" stroke-width="4" stroke-linecap="round"/>
        <circle cx="20" cy="38" r="3" fill="${C.ink}"/>`);
    case 'analyzing':
      return wrap(`
        <g transform="rotate(-14 24 24)">
          <circle cx="20" cy="20" r="18" fill="${C.paper}" fill-opacity="0.55" stroke="${C.purple}" stroke-width="6"/>
          <path d="M33 34l16 18" stroke="${C.ink}" stroke-width="8" stroke-linecap="round"/>
          <path d="M8 14q6-6 13-6" fill="none" stroke="${C.paper}" stroke-width="3" stroke-linecap="round" opacity="0.8"/>
        </g>`);
    case 'deadpan':
      return wrap(`
        <rect x="-10" y="12" width="58" height="36" rx="18" fill="${C.paper}" stroke="${C.ink}" stroke-width="3"/>
        <circle cx="5" cy="30" r="3.5" fill="${C.ink}"/>
        <circle cx="19" cy="30" r="3.5" fill="${C.ink}"/>
        <circle cx="33" cy="30" r="3.5" fill="${C.ink}"/>`);
    case 'sleepy':
      return wrap(`
        <text x="18" y="22" font-size="22" font-weight="800" fill="${C.blue}">z</text>
        <text x="34" y="8" font-size="16" font-weight="800" fill="${C.blue}">z</text>
        <text x="44" y="40" font-size="26" font-weight="800" fill="${C.blue}">Z</text>`);
    default:
      return '';
  }
}

function fullScene(expression) {
  const pose = POSES[expression];
  const armSet = arms(expression, pose.laptop);
  return `
    ${backdrop()}
    ${pose.laptop ? sceneDesk() : `<ellipse cx="240" cy="371" rx="104" ry="9" fill="${C.ink}" opacity="0.1"/>${feet()}`}
    ${tuft()}
    ${silhouette()}
    ${face(expression)}
    ${armSet.before}
    ${pose.laptop ? laptop() : ''}
    ${armSet.after}
    ${prop(expression)}`;
}

function avatarScene(expression) {
  return `
    <rect x="124" y="8" width="232" height="232" fill="${POSES[expression].bg}"/>
    ${tuft()}
    ${silhouette()}
    ${face(expression)}`;
}

/**
 * Inline mascot SVG. No external assets and no ids, so the same markup can be
 * repeated for every chat bubble without gradient collisions.
 */
export function duckSvg(expression = 'skeptical', { variant = 'scene' } = {}) {
  const safe = isExpression(expression) ? expression : 'skeptical';
  const label = EXPRESSIONS[safe].label;
  const isAvatar = variant === 'avatar';
  const viewBox = isAvatar ? '124 18 232 232' : '0 0 480 400';
  return `<svg class="mascot mascot-${isAvatar ? 'avatar' : 'scene'}" data-expression="${safe}"
    viewBox="${viewBox}" xmlns="http://www.w3.org/2000/svg" role="img"
    aria-label="debug duck，${label}表情">${isAvatar ? avatarScene(safe) : fullScene(safe)}</svg>`;
}
