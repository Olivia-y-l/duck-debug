import test from 'node:test';
import assert from 'node:assert/strict';
import { PHASES, PHASE_INSTRUCTIONS, createSession, nextPhase, phaseIndex, phaseInstruction, formatDuration } from '../js/session.js';

test('session starts at the symptom phase', () => {
  const session = createSession(1700000000000);
  assert.equal(session.phase, 'symptom');
  assert.equal(session.startedAt, 1700000000000);
  assert.equal(session.questions, 0);
});

test('a duck question moves to hypothesis', () => {
  assert.equal(nextPhase('symptom', { kind: 'duck' }), 'hypothesis');
});

test('an experiment report moves to experiment', () => {
  assert.equal(nextPhase('hypothesis', { kind: 'user', text: '我跑了一遍，日志里是空的' }), 'experiment');
  assert.equal(nextPhase('hypothesis', { kind: 'user', text: '还是不行' }), 'experiment');
});

test('finding the cause closes the session', () => {
  assert.equal(nextPhase('experiment', { kind: 'user', text: '找到了，是缓存没清' }), 'conclusion');
  assert.equal(nextPhase('hypothesis', { kind: 'user', text: 'fixed it' }), 'conclusion');
});

test('phases never move backwards', () => {
  assert.equal(nextPhase('conclusion', { kind: 'duck' }), 'conclusion');
  assert.equal(nextPhase('experiment', { kind: 'duck' }), 'experiment');
  assert.equal(nextPhase('conclusion', { kind: 'user', text: '等等' }), 'conclusion');
});

test('phase helpers are stable', () => {
  assert.equal(PHASES.length, 4);
  assert.equal(phaseIndex('symptom'), 0);
  assert.equal(phaseIndex('nope'), -1);
  assert.equal(formatDuration(0), '0:00');
  assert.equal(formatDuration(65_000), '1:05');
  assert.equal(formatDuration(3_600_000), '60:00');
});

test('every phase has a model instruction', () => {
  for (const phase of PHASES) {
    assert.ok(PHASE_INSTRUCTIONS[phase.id].includes(phase.label));
    assert.equal(phaseInstruction(phase.id), PHASE_INSTRUCTIONS[phase.id]);
  }
  assert.equal(phaseInstruction('nope'), PHASE_INSTRUCTIONS.symptom);
});
