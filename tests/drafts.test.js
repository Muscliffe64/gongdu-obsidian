'use strict';
// 0.6.1：打卡窗口里写了一半的字，关了窗口也不丢。不需要 Obsidian。
const test = require('node:test');
const assert = require('node:assert/strict');
const D = require('../src/drafts');

const DAY = '2026-12-05';
const BOOK = 'Books/乡土中国.epub';

test('写了一半关掉窗口：按“哪天 + 哪本书”存下，下次打开原样拿回来', () => {
  const drafts = {};
  const draft = D.fromForm({
    own: '自己写的一句', ownThought: '我的想法',
    rows: [
      { text: '摘的一句', thought: '写了想法', prefill: '', checked: true, defaultChecked: true },
      { text: '高亮一句', thought: '', prefill: '', checked: false, defaultChecked: true },
    ],
  });
  D.put(drafts, DAY, BOOK, draft, 1);
  const back = D.get(drafts, DAY, BOOK);
  assert.equal(back.own, '自己写的一句');
  assert.equal(back.ownThought, '我的想法');
  assert.deepEqual(back.thoughts, { 摘的一句: '写了想法' });
  assert.deepEqual(back.off, ['高亮一句']);
  assert.equal(D.get(drafts, DAY, 'Books/活着.epub'), null, '别的书不串');
  assert.equal(D.get(drafts, '2026-12-06', BOOK), null, '别的日子不串');
});

test('批注清空了也记着：下次打开还是空的，不再把批注填回去', () => {
  const drafts = {};
  D.put(drafts, DAY, BOOK, D.fromForm({ rows: [{ text: '高亮一句', thought: '', prefill: '阅读器里的批注', checked: true, defaultChecked: true }] }));
  const back = D.get(drafts, DAY, BOOK);
  assert.deepEqual(D.thoughtFor(back, '高亮一句', '阅读器里的批注'), { value: '', fromDraft: true });
  assert.deepEqual(D.thoughtFor(back, '另一句', '另一条批注'), { value: '另一条批注', fromDraft: false }, '没动过的照样用批注');
  assert.deepEqual(D.thoughtFor(null, '一句', ''), { value: '', fromDraft: false });
});

test('没动过的想法不存；什么都没写就不存，原来存着的也删掉', () => {
  const drafts = {};
  const same = D.fromForm({ rows: [{ text: '高亮一句', thought: '批注', prefill: '批注', checked: true, defaultChecked: true }] });
  assert.equal(D.isEmpty(same), true);
  D.put(drafts, DAY, BOOK, { own: '写了' });
  assert.ok(D.get(drafts, DAY, BOOK));
  D.put(drafts, DAY, BOOK, same);
  assert.equal(D.get(drafts, DAY, BOOK), null);
  assert.equal(D.isEmpty({ own: '   ' }), true, '只有空格不算写了');
});

test('打卡成功清掉这本书今天的草稿；插件加载时不是今天的都去掉', () => {
  const drafts = {};
  D.put(drafts, DAY, BOOK, { own: '今天的' });
  D.put(drafts, DAY, 'Books/活着.epub', { own: '另一本' });
  D.put(drafts, '2026-12-04', BOOK, { own: '昨天的' });
  D.clear(drafts, DAY, BOOK);
  assert.equal(D.get(drafts, DAY, BOOK), null);
  assert.ok(D.get(drafts, DAY, 'Books/活着.epub'));
  const kept = D.prune(drafts, DAY);
  assert.deepEqual(Object.keys(kept), [D.keyOf(DAY, 'Books/活着.epub')]);
});

test('没找到阅读器里的书（没有文件）也能存', () => {
  const drafts = {};
  D.put(drafts, DAY, '', { own: '一句' });
  assert.equal(D.get(drafts, DAY, null).own, '一句');
});
