import test from 'node:test';
import assert from 'node:assert/strict';
import { duckSvg } from '../js/mascot.js';
import { EXPRESSION_IDS } from '../js/persona.js';

test('every expression renders a scene and an avatar', () => {
  for (const id of EXPRESSION_IDS) {
    const scene = duckSvg(id, { variant: 'scene' });
    const avatar = duckSvg(id, { variant: 'avatar' });
    for (const svg of [scene, avatar]) {
      assert.match(svg, /^<svg /);
      assert.ok(svg.includes(`data-expression="${id}"`));
      assert.ok(!svg.includes('undefined'));
      assert.ok(!svg.includes('NaN'));
    }
    assert.ok(!avatar.includes('mascot-laptop'));
    assert.ok(avatar.includes('viewBox="124 18 232 232"'));
  }
});

test('only working-at-the-desk expressions get a laptop', () => {
  for (const id of ['skeptical', 'thinking', 'analyzing']) {
    assert.ok(duckSvg(id).includes('mascot-laptop'));
  }
  for (const id of ['idea', 'solved', 'concerned', 'deadpan', 'sleepy']) {
    assert.ok(!duckSvg(id).includes('mascot-laptop'));
  }
});

test('unknown expressions fall back to the skeptical duck', () => {
  const svg = duckSvg('not-a-face');
  assert.ok(svg.includes('data-expression="skeptical"'));
});

test('the avatar is self-contained with its own background', () => {
  const avatar = duckSvg('idea', { variant: 'avatar' });
  assert.ok(avatar.includes('<rect'));
  assert.ok(avatar.includes('aria-label="debug duck，有思路表情"'));
  assert.ok(!avatar.includes('mascot-prop'));
});

test('the scene includes character props', () => {
  for (const id of EXPRESSION_IDS) {
    assert.ok(duckSvg(id).includes('mascot-prop'), `${id} is missing a prop`);
  }
});
