'use strict';
// 0.6.0：阅读器里给高亮写的批注带进想法；摘句上面的「全选」「全不选」。都不需要 Obsidian。
const test = require('node:test');
const assert = require('node:assert/strict');
const Q = require('../src/qiaomu');
const L = require('../src/checkin-logic');

const noon = new Date(2026, 11, 4, 12, 0, 0).getTime(); // 本机时间的中午，不会跨天
const day = Q.dayOf(noon);

test('高亮带上阅读器里的批注（comment）：去掉首尾空白；没写、不是文字的都当没有', () => {
  const hls = Q.highlightsOn({ 'a.epub': [
    { id: 'h1', text: '第一句', created: noon, comment: '  这句让我想到上周的课。\n ' },
    { id: 'h2', text: '第二句', created: noon + 1 },
    { id: 'h3', text: '第三句', created: noon + 2, comment: 42 },
    { id: 'h4', text: '第四句', created: noon + 3, comment: '   ' },
  ] }, 'a.epub', day);
  assert.deepEqual(hls.map(h => [h.id, h.comment]), [['h1', '这句让我想到上周的课。'], ['h2', ''], ['h3', ''], ['h4', '']]);
});

test('同一句划了两次只留一条：留下的没有批注就用另一条的，已经有的不换', () => {
  const twice = Q.highlightsOn({ 'a.epub': [
    { id: 'h1', text: '同一句', created: noon },
    { id: 'h2', text: '同一句', created: noon + 5, comment: '后来补的批注' },
    { id: 'h3', text: '另一句', created: noon + 6, comment: '先写的' },
    { id: 'h4', text: '另一句', created: noon + 7, comment: '后写的' },
  ] }, 'a.epub', day);
  assert.deepEqual(twice.map(h => [h.id, h.comment]), [['h1', '后来补的批注'], ['h3', '先写的']]);
});

test('批注怎么进想法：网站上这句还没有想法就先填上；已经一样就不再交；不一样就不动网站上的，只给换的入口', () => {
  assert.deepEqual(L.thoughtPlan({}), { prefill: '', offer: '' });
  assert.deepEqual(L.thoughtPlan({ comment: '', siteThought: '网站上的' }), { prefill: '', offer: '' });
  assert.deepEqual(L.thoughtPlan({ comment: ' 我的批注 ' }), { prefill: '我的批注', offer: '' });
  assert.deepEqual(L.thoughtPlan({ comment: '我的批注', siteThought: null }), { prefill: '我的批注', offer: '' });
  assert.deepEqual(L.thoughtPlan({ comment: '我的  批注', siteThought: '我的 批注\n' }), { prefill: '', offer: '' }, '只差空白算一样');
  assert.deepEqual(L.thoughtPlan({ comment: '阅读器里改过的', siteThought: '网站上改过的' }), { prefill: '', offer: '阅读器里改过的' });
});

test('批注分段留着，太长的截到网站收的 2000 字', () => {
  assert.equal(L.thoughtPlan({ comment: '第一段\r\n\r\n第二段' }).prefill, '第一段\n\n第二段');
  assert.equal(L.THOUGHT_MAX, 2000);
  assert.equal(L.thoughtPlan({ comment: '字'.repeat(2300) }).prefill.length, 2000);
});

test('打卡窗口的摘句：有批注的高亮带着先填的想法；网站上今天已有的那句按文字对上（不管空白和 NFC）', () => {
  const items = L.excerptItems({
    clips: [{ id: 'c1', text: '读书时摘的一句' }],
    highlights: [
      { text: '没写批注的', comment: '' },
      { text: '写了批注的', comment: '我的想法' },
      { text: 'café 那一句', comment: '在网站上改过想法' },
      { text: '交过了的', comment: '一样的想法' },
    ],
    site: [
      { text: 'café  那一句', thought: '网站上写的另一个想法' },
      { text: '交过了的', thought: '一样的想法' },
      { text: '写了批注的', thought: null },
    ],
  });
  assert.deepEqual(items.map(i => [i.kind, i.checked, i.thought, i.offer]), [
    ['clip', true, '', ''],
    ['hl', true, '', ''],
    ['hl', true, '我的想法', ''],
    ['hl', true, '', '在网站上改过想法'],
    ['hl', true, '', ''],
  ]);
  // 不给网站上的摘录（老写法）也能用
  assert.deepEqual(L.excerptItems({ highlights: [{ text: '一句', comment: '批注' }] }).map(i => i.thought), ['批注']);
});

test('全选、全不选：两句以上才出现；全勾上了不能再全选，一句没勾不能再全不选', () => {
  assert.deepEqual(L.bulkButtons({ total: 0, checked: 0 }), { show: false, all: false, none: false });
  assert.deepEqual(L.bulkButtons({ total: 1, checked: 1 }), { show: false, all: false, none: true });
  assert.deepEqual(L.bulkButtons({ total: 18, checked: 18 }), { show: true, all: false, none: true });
  assert.deepEqual(L.bulkButtons({ total: 18, checked: 0 }), { show: true, all: true, none: false });
  assert.deepEqual(L.bulkButtons({ total: 18, checked: 5 }), { show: true, all: true, none: true });
});
