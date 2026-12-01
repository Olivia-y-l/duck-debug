import test from 'node:test';
import assert from 'node:assert/strict';
import { buildReceiptSvg, buildReceiptText, buildReceiptMarkdown } from '../js/receipt.js';

const base = {
  bug: '页面白屏，控制台只有一行红字',
  rootCause: '缓存没清，旧 bundle 还在',
  questions: ['你能稳定复现吗？', '上次能跑是什么时候？', '加一行日志了吗？'],
  expressions: ['skeptical', 'skeptical', 'analyzing', 'solved'],
  evidence: [{ type: '日志', text: 'GET /app.js 200' }],
  durationMs: 65_000,
  solved: true,
};

test('receipt contains the story, stats and faces', () => {
  const svg = buildReceiptSvg(base);
  assert.match(svg, /调试结案报告/);
  assert.match(svg, /页面白屏/);
  assert.match(svg, /缓存没清/);
  assert.match(svg, /1:05/);
  assert.match(svg, /怀疑/);
  assert.match(svg, /收工/);
  assert.match(svg, /鸭子问过的问题/);
  assert.ok(!svg.includes('undefined'));
  assert.ok(!svg.includes('NaN'));
});

test('receipt escapes user content', () => {
  const svg = buildReceiptSvg({ ...base, bug: '<script>alert(1)</script>' });
  assert.ok(!svg.includes('<script>'));
  assert.ok(svg.includes('&lt;script&gt;'));
});

test('unsolved receipts stay honest', () => {
  const svg = buildReceiptSvg({ ...base, solved: false, rootCause: '' });
  assert.match(svg, /还没结案/);
  assert.match(svg, /还在进行中/);
});

test('receipt caps the question list at four', () => {
  const svg = buildReceiptSvg({
    ...base,
    questions: ['q1', 'q2', 'q3', 'q4', 'q5'],
  });
  assert.match(svg, /q4/);
  assert.ok(!svg.includes('q5'));
});

test('plain-text receipt is copyable', () => {
  const text = buildReceiptText(base);
  assert.match(text, /DEBUG RECEIPT/);
  assert.match(text, /页面白屏/);
  assert.match(text, /缓存没清/);
  assert.match(text, /1\. 你能稳定复现吗/);
  assert.match(text, /用时：1:05/);
});

test('markdown receipt is issue-ready and includes evidence', () => {
  const markdown = buildReceiptMarkdown({ ...base, hintsUsed: 2 });
  assert.match(markdown, /^# 🦆 Debug Receipt/);
  assert.match(markdown, /## 现象/);
  assert.match(markdown, /## 结论/);
  assert.match(markdown, /GET \/app\.js 200/);
  assert.match(markdown, /提示使用：2\/3/);
  assert.match(markdown, /证据：1 条/);
});
