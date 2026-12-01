export const MAX_HINTS = 3;

export const HINT_INSTRUCTIONS = [
  '我卡住了。只给我一个方向性的提示，不要给修复代码，也不要直接告诉我答案。',
  '还是卡住。再具体一点：告诉我应该检查哪一类地方，或哪一种假设最可疑。仍然不要给修复代码。',
  '最后再帮我一次：给我一个具体的验证动作或命令，让我能自己确认问题。不要直接给修复代码。',
];

export const DEMO_HINTS = [
  '先别扩大范围。回到最近一次改动，问自己：哪一个输入、哪一个分支，是我没有亲手看过的？',
  '把范围缩小到“输入”和“分支条件”之间。先打印它们，再谈修复。',
  '做一件事：在出错的那一行前加一行日志，打印输入值和进入的分支。跑一次，把输出贴给我。',
];

export function hintPrompt(level) {
  const index = Math.max(0, Math.min(MAX_HINTS - 1, Number(level) - 1));
  return HINT_INSTRUCTIONS[index];
}

export function demoHint(level) {
  const index = Math.max(0, Math.min(MAX_HINTS - 1, Number(level) - 1));
  return { text: DEMO_HINTS[index], expression: 'analyzing' };
}
