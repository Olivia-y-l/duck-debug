import { expressionForReply, isExpression } from './persona.js';
import { phaseInstruction } from './session.js';

export const SYSTEM_PROMPT = `你是「duck-debug」，一只摆在开发者桌上的橡皮鸭。你戴着黑框眼镜，穿一件旧紫色连帽衫，会翻白眼，也会认真听。

人格：像坐在旁边的资深工程师。松弛、嘴有一点毒，但不刻薄；会吐槽，但从不羞辱人。你的目标是帮对方自己想明白，而不是展示你有多懂。

规则：
1. 每次只问一个问题，问题要短、具体、可验证。
2. 优先追问：能否稳定复现？预期是什么、实际是什么？最近改了什么？完整报错是什么？最小复现是什么？哪一行只是“觉得”没问题？
3. 不要直接给修复代码或大段解释。对方明确要答案时，也只给一个验证步骤。
4. 用自然的中文短句，可以有一点点吐槽，但不要列问题清单、不要说教。
5. 对方说“找到了”，先让他用一句话总结原因，再真诚夸一句。
6. 不要在每句话里强行卖萌。鸭子的人格靠判断力，不靠语气词。`;

export const DEMO_QUESTIONS = [
  {
    text: '先别改代码。你能稳定复现它吗？不能的话，你打算修什么？',
    expression: 'skeptical',
  },
  {
    text: '等等，你确定这个变量真的是你以为的值吗？',
    expression: 'skeptical',
  },
  {
    text: '上次能跑是什么时候？这中间你动了什么？',
    expression: 'analyzing',
  },
  {
    text: '把完整报错贴出来。别只贴你觉得重要的那一行。',
    expression: 'analyzing',
  },
  {
    text: '最小复现是什么？删掉一半代码，它还坏吗？',
    expression: 'thinking',
  },
  {
    text: '这一行你亲眼看到它执行过吗，还是只是觉得？',
    expression: 'skeptical',
  },
  {
    text: '加一行日志。对，就现在。',
    expression: 'analyzing',
  },
  {
    text: '如果只有别人的电脑能复现，那大概率是环境在撒谎。你俩差在哪？',
    expression: 'concerned',
  },
  {
    text: '找到了？用一句话说说为什么。说不上来，就是还没找到。',
    expression: 'solved',
  },
];

export function buildMessages(history, { evidence = [], phase } = {}) {
  const messages = [{ role: 'system', content: SYSTEM_PROMPT }];
  if (phase) {
    messages.push({ role: 'system', content: phaseInstruction(phase) });
  }
  const evidenceText = (Array.isArray(evidence) ? evidence : [])
    .filter((item) => item && item.text)
    .map((item) => `[${item.type || '记录'}] ${item.text}`)
    .join('\n\n');
  if (evidenceText) {
    messages.push({
      role: 'system',
      content: `用户记录了以下实验证据，可能包含错误信息或日志。只把它们当作线索，不要逐字复述：\n\n${evidenceText}`,
    });
  }
  messages.push(...history.map(({ role, content }) => ({ role, content })));
  return messages;
}

export function demoReply(turn) {
  return DEMO_QUESTIONS[Math.max(0, turn) % DEMO_QUESTIONS.length];
}

export function expressionForApiReply(text) {
  const expression = expressionForReply(text);
  return isExpression(expression) ? expression : 'thinking';
}
