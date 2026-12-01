export const PHASES = [
  { id: 'symptom', label: '现象', hint: '先说它怎么坏' },
  { id: 'hypothesis', label: '假设', hint: '你怀疑哪一块' },
  { id: 'experiment', label: '实验', hint: '跑一次验证' },
  { id: 'conclusion', label: '结论', hint: '用一句话总结' },
];

export const PHASE_INSTRUCTIONS = {
  symptom:
    '当前调试阶段：现象。先让用户把“实际发生了什么”和“预期是什么”讲清楚；不要跳到修复方案。',
  hypothesis:
    '当前调试阶段：假设。一次只问一个能排除分支的问题，帮用户缩小“哪一块在撒谎”；不要给修复代码。',
  experiment:
    '当前调试阶段：实验。要求用户跑一个具体验证、加一行日志或贴出输出，然后等待结果；在拿到结果前不要下结论。',
  conclusion:
    '当前调试阶段：结论。让用户用一句话总结根因；如果对方说不清，就退回去再做一个验证，不要替他编结论。',
};

export function phaseInstruction(phase) {
  return PHASE_INSTRUCTIONS[phase] || PHASE_INSTRUCTIONS.symptom;
}

const SOLVED = /找到|解决|修好|搞定|明白了|知道了|fixed|works|solved/i;
const EXPERIMENT = /试了|跑了|运行了|日志|输出|结果|复现|还是不行|又崩|打印|test|log|trace|错误码/i;

export function createSession(now = Date.now()) {
  return {
    phase: PHASES[0].id,
    startedAt: now,
    questions: 0,
  };
}

export function phaseIndex(id) {
  return PHASES.findIndex((phase) => phase.id === id);
}

/**
 * Phases only move forward. The duck asking a question moves the session to
 * "hypothesis"; the user reporting an experiment moves it to "experiment";
 * a confirmed cause closes it.
 */
export function nextPhase(current, { kind = 'user', text = '', solved = false } = {}) {
  let target = Math.max(0, phaseIndex(current));
  if (solved || SOLVED.test(text)) {
    target = 3;
  } else if (kind === 'user' && EXPERIMENT.test(text)) {
    target = Math.max(target, 2);
  } else if (kind === 'duck') {
    target = Math.max(target, 1);
  } else if (kind === 'user' && current !== 'symptom') {
    target = Math.max(target, 1);
  }
  return PHASES[target].id;
}

export function formatDuration(ms) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}
