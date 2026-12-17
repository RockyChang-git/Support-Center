'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const html = read('index.html');

// 只模擬目錄使用的 DOM 事件。分類、網址、翻譯與卡片全部由正式程式產生。
function directory(params = '') {
  const location = new URL('https://example.test/CuttingData/index.html' + params);
  const history = { replaceState(_, title, url) { location.href = url; } };
  function element(dataset = {}) {
    const handlers = {};
    return {
      dataset, firstElementChild: {}, lastElementChild: {}, focus() { this.focused = true; },
      setAttribute(key, value) { this[key] = value; }, getAttribute(key) { return this[key]; },
      addEventListener(key, fn) { (handlers[key] ||= []).push(fn); },
      emit(key, event = {}) { handlers[key].forEach(fn => fn(event)); }
    };
  }
  const ui = Object.fromEntries([...html.matchAll(/\bid="([^"]+)"/g)].map(m => [m[1], element()]));
  const kinds = [...html.matchAll(/data-kind="(\w+)"/g)].map(m => element({kind: m[1]}));
  const { applicationList: list, productSearch: search, directoryEmpty: empty } = ui;
  const clear = element();
  empty.querySelector = () => clear;
  search.maxLength = 100;
  list.parentElement = element();
  Object.defineProperty(list, 'innerHTML', { set(value) {
    this.children = [...value.matchAll(/data-group="([^"]*)"/g)].map(m => element({group: m[1]}));
  } });
  const document = { addEventListener() {}, getElementById: id => ui[id], querySelectorAll: () => kinds };
  const ctx = vm.createContext({document, location, history, URL, URLSearchParams, window: {NINE9_I18N: {}}});
  // 載入正式搜尋字典，略過瀏覽器中的整頁翻譯觀察器。
  vm.runInContext(read('../Machining/shared/i18n/common.js'), ctx);
  Object.assign(document, element());
  for (const file of ['../nine9/js/products-data.js', 'cutting-data.js', 'directory.js']) {
    vm.runInContext(read(file), ctx, {filename: file});
  }
  document.emit('DOMContentLoaded');
  const cards = () => [...ui.cuttingProductGrid.innerHTML.matchAll(/<a\s+([^>]+)>/g)].map(([, attrs]) => ({
    id: attrs.match(/data-product-id="([^"]+)"/)[1],
    url: new URL(attrs.match(/href="([^"]+)"/)[1].replaceAll('&amp;', '&'), location)
  }));
  return {
    ui, clear, search, cards, location, groups: list.children,
    ids: () => cards().map(card => card.id).sort(),
    kind: value => kinds.find(b => b.dataset.kind === value).emit('click'),
    group: id => list.emit('click', {target: {closest: () => list.children.find(b => b.dataset.group === id)}}),
    query(value, composing = false) { search.value = value; search.emit('input', {isComposing: composing}); }
  };
}

test('12 個加工分類覆蓋 22 個唯一入口，雕刻排除純產品資源', () => {
  const page = directory();
  const all = new Set(page.ids());
  assert.equal(page.cards().length, 22);
  assert.equal(all.size, 22);
  assert.equal(new Set(page.cards().map(card => card.url.href)).size, 22);
  const groups = page.groups.map(button => button.dataset.group).filter(Boolean);
  assert.equal(groups.length, 12);
  assert.equal(new Set(groups).size, 12);
  const seen = new Set();
  for (const group of groups) {
    page.group(group);
    assert.ok(page.cards().length, group);
    assert.equal(page.ui.finderLink.href, '../Machining/' + group + '/index.html');
    for (const {id, url} of page.cards()) {
      assert.match(url.pathname, /^\/CuttingData\//);
      seen.add(id);
    }
  }
  assert.deepEqual(seen, all);
  page.group('Engraving');
  assert.equal(page.ids().length, 4);
  assert.ok(!page.ids().includes('nc-spot-drill'));
});

test('ACE 和 NC 點鑽、倒角分流，13 個設定工具與 9 份型錄互斥', () => {
  const page = directory();
  const all = page.ids();
  page.kind('tool');
  const tools = page.ids();
  assert.equal(tools.length, 13);
  assert.equal(page.groups.find(b => b.dataset.group === 'Turning').lastElementChild.textContent, 0);
  assert.equal(page.groups.find(b => b.dataset.group === 'Chamfering_Corner_Radii').lastElementChild.textContent, 2);
  page.kind('catalog');
  const catalogs = page.ids();
  assert.equal(catalogs.length, 9);
  assert.deepEqual([...tools, ...catalogs].sort(), all);
  page.group('Chamfering_Corner_Radii');
  assert.equal(page.ids().length, 3);
  page.kind('tool');
  const chamfer = page.ids();
  assert.deepEqual(chamfer, ['ace-spot-drill', 'nc-spot-drill']);
  for (const {url} of page.cards()) assert.equal(url.searchParams.get('operation'), 'chamfering');
  page.group('Spotting');
  assert.deepEqual(page.ids().filter(id => chamfer.includes(id)), chamfer);
  for (const {url} of page.cards()) assert.equal(url.searchParams.get('operation'), 'spotting');
});

test('英、繁中、日文可跨語搜尋，支援全形型號與輸入法組字', () => {
  const page = directory();
  for (const query of ['Engraving', '雕刻', '彫刻加工']) {
    page.query(query + ' Ｖ０４５');
    assert.deepEqual(page.ids(), ['v060']);
  }
  page.query('車削', true);
  assert.deepEqual(page.ids(), ['v060']);
  page.search.emit('compositionend');
  assert.equal(page.ids().length, 2);
  page.kind('tool');
  assert.equal(page.ui.directoryEmpty.hidden, false);
  assert.equal(page.ids().length, 0);
  page.clear.emit('click');
  assert.equal(page.ids().length, 22);
  assert.ok(page.ui.directoryEmpty.hidden && page.search.focused);
});

test('從網址還原分類、類型及關鍵字，重設保留語系、其他參數和錨點', () => {
  const mixed = directory('?application=Chamfering_Corner_Radii&kind=tool&q=倒角');
  assert.deepEqual(mixed.ids(), ['ace-spot-drill', 'nc-spot-drill']);
  mixed.kind('catalog');
  assert.equal(directory(mixed.location.search).ids().length, 3);
  const page = directory('?lang=ja&from=guide&application=Turning&kind=catalog&q=DM12#tools');
  assert.deepEqual(page.ids(), ['nine-swiss-turning']);
  assert.equal(page.ui.applicationMenu.firstElementChild.textContent, 'Turning');
  assert.equal(page.search.value, 'DM12');
  page.query('DL');
  assert.equal(page.location.searchParams.get('q'), 'DL');
  assert.deepEqual(directory(page.location.search).ids(), ['nine-swiss-boring']);
  page.ui.directoryReset.emit('click');
  assert.equal(page.location.search + page.location.hash, '?lang=ja&from=guide#tools');
  assert.equal(page.ids().length, 22);
  assert.equal(page.search.value, '');
  assert.ok(page.ui.directoryReset.hidden);
});
