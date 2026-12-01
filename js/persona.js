/**
 * The duck's character bible. Copy lives here so the UI, the system prompt and
 * the expression sheet can't drift apart.
 */
export const EXPRESSIONS = {
  skeptical: {
    label: '怀疑',
    tag: 'HMMM?',
    line: '你确定？',
    hint: '它不是不信你，只是见过太多“应该没问题”。',
  },
  thinking: {
    label: '思考',
    tag: 'THINKING',
    line: '先别改。让我想想。',
    hint: '一次只问一个问题，答案得你自己说出来。',
  },
  idea: {
    label: '有思路',
    tag: 'AHA',
    line: '哦——你刚刚那句话就是线索。',
    hint: '答案通常藏在你懒得讲的那一段里。',
  },
  solved: {
    label: '收工',
    tag: 'SHIP IT',
    line: '早说嘛。',
    hint: '找到之后，用一句话总结原因。说不上来就是还没找到。',
  },
  concerned: {
    label: '别急',
    tag: 'EASY',
    line: '别急。先把完整报错贴出来。',
    hint: '慌的时候，人只会改错地方。',
  },
  analyzing: {
    label: '看日志',
    tag: 'LOGS',
    line: '我看看。你觉得哪一行最可疑？',
    hint: '日志不会撒谎。人会。',
  },
  deadpan: {
    label: '听着呢',
    tag: 'LISTENING',
    line: '我听着呢。你继续。',
    hint: '沉默也是一种提问。',
  },
  sleepy: {
    label: '摸鱼',
    tag: 'COMPILING',
    line: '没睡。在编译。',
    hint: '等你把问题讲清楚。',
  },
};

export const EXPRESSION_IDS = Object.keys(EXPRESSIONS);

export const MOOD_ORDER = [
  'skeptical',
  'thinking',
  'idea',
  'solved',
  'concerned',
  'analyzing',
  'deadpan',
  'sleepy',
];

export const IDLE_LINES = [
  '我没睡。在编译。',
  '你可以继续盯着我，但变量不会自己变对。',
  '这不叫沉默，这叫等你把话说完。',
  '鸭子不需要咖啡。鸭子需要你复现一下。',
];

export function isExpression(value) {
  return Object.hasOwn(EXPRESSIONS, value);
}

/** Pick a face for a reply the duck just wrote. */
export function expressionForReply(text = '') {
  if (/找到|解决|修好|搞定|明白了|知道了|fixed|works|solved/i.test(text)) return 'solved';
  if (/确定|真的|上次|改了什么|为什么|确定吗|真的吗/i.test(text)) return 'skeptical';
  if (/日志|报错|堆栈|复现|最小|变量|打印|log|trace/i.test(text)) return 'analyzing';
  if (/别急|先|慢慢|环境|别人|冷静/i.test(text)) return 'concerned';
  if (/思路|线索|哦|原来|aha/i.test(text)) return 'idea';
  return 'thinking';
}

/** The user's own message can change the mood before the reply lands. */
export function expressionForUserText(text = '') {
  if (/找到|解决|修好|搞定|明白了|知道了|fixed|works|solved/i.test(text)) return 'solved';
  if (/急|崩了|完蛋|又挂了|不行了/i.test(text)) return 'concerned';
  if (/不知道|没头绪|迷茫/i.test(text)) return 'thinking';
  return null;
}
