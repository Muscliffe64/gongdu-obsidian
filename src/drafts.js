'use strict';
// 打卡窗口里写了一半的字：点到窗口外面、按 Esc、点取消，窗口关了也不丢，下次打开原样填回去。
// 只存在本机插件数据里，按“哪一天 + 哪本书（阅读器里的文件路径）”分开；打卡成功后清掉，不是今天的也去掉。
// 每份：{ own: 自己写的一句, ownThought: 它的想法, thoughts: { 摘句原文: 想法 }, off: [没勾上的摘句原文], at }
// thoughts 里存空字符串也算数：表示学生把先填好的批注清空了，下次打开还是空的。

const NO_FILE = '(没有文件)';

function keyOf(day, book) {
  return `${day}|${book || NO_FILE}`;
}

/** 拿一份；没有就是 null。 */
function get(drafts, day, book) {
  const d = drafts && drafts[keyOf(day, book)];
  return d && typeof d === 'object' ? d : null;
}

/** 这份草稿里有没有学生写的东西（什么都没写就不用存）。 */
function isEmpty(d) {
  if (!d) return true;
  return !String(d.own || '').trim() && !String(d.ownThought || '').trim()
    && !Object.keys(d.thoughts || {}).length && !(d.off || []).length;
}

/** 存一份（空的就删掉）。返回同一个 drafts 对象。 */
function put(drafts, day, book, d, now = 0) {
  const k = keyOf(day, book);
  if (isEmpty(d)) { delete drafts[k]; return drafts; }
  drafts[k] = {
    own: String(d.own || ''),
    ownThought: String(d.ownThought || ''),
    thoughts: { ...(d.thoughts || {}) },
    off: [...new Set(d.off || [])],
    at: now,
  };
  return drafts;
}

/** 打卡成功：这一天这本书的草稿清掉。 */
function clear(drafts, day, book) {
  delete drafts[keyOf(day, book)];
  return drafts;
}

/** 不是今天的都去掉（插件加载时调一次）。 */
function prune(drafts, today) {
  const out = {};
  for (const [k, v] of Object.entries(drafts || {})) if (k.startsWith(`${today}|`)) out[k] = v;
  return out;
}

/**
 * 一句摘句的想法该填什么：草稿里有这句（哪怕是空的）就用草稿的，不然用先填好的（阅读器里的批注）。
 * 返回 { value, fromDraft }。
 */
function thoughtFor(d, text, prefill = '') {
  if (d && d.thoughts && Object.prototype.hasOwnProperty.call(d.thoughts, text)) return { value: String(d.thoughts[text]), fromDraft: true };
  return { value: prefill || '', fromDraft: false };
}

/**
 * 从窗口里现在的样子做一份草稿。rows：[{ text, thought, prefill, checked, defaultChecked }]。
 * 想法只存和先填好的不一样的（没动过的不存，下次照样从阅读器里填）；勾选只存取消了的。
 */
function fromForm({ own = '', ownThought = '', rows = [] }) {
  const thoughts = {};
  const off = [];
  for (const r of rows) {
    if (String(r.thought) !== String(r.prefill || '')) thoughts[r.text] = String(r.thought);
    if (r.defaultChecked && !r.checked) off.push(r.text);
  }
  return { own, ownThought, thoughts, off };
}

module.exports = { keyOf, get, put, clear, prune, isEmpty, thoughtFor, fromForm };
