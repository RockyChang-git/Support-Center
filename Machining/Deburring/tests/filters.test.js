/* 初篩與型錄詳頁直接共用正式型錄，測試只列需要核對的訂購碼和邊界。 */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const read = file => fs.readFileSync(path.resolve(__dirname, '../../../CuttingData/Catalog', file), 'utf8');
const context = vm.createContext({ window: { NINE9_CATALOG_PRODUCTS: [{ id: 'other-family' }] } });
vm.runInContext(read('deburring.js'), context);
const api = context.window.NINE9_DEBURRING;
const products = context.window.NINE9_CATALOG_PRODUCTS;
const nc = products.find(api.isNC);
const mcc = products.find(p => p.id === 'mcc-deburring');
const codes = (product, state) => Array.from(api.filterRows(product, state), row => row.code);

test('正面可比較 NC 6 與 MCC 14 列，材料清單保留兩組 P 類，查表不混用切削單位', () => {
  assert.equal(codes(nc, {}).length, 6);
  assert.equal(codes(mcc, {}).length, 14);
  assert.deepEqual(Array.from(api.materialOptions, item => item[0]), [
    'carbon-steel', 'alloy-steel', 'stainless-steel', 'cast-iron', 'non-ferrous-metals', 'hardened-steel'
  ]);
  assert.equal(api.materialRow(nc, { material: 'carbon-steel' })[1], '8,000–40,000');
  assert.equal(api.materialRow(nc, { material: 'alloy-steel' })[1], '6,000–35,000');
  assert.equal(api.materialRow(mcc, { material: 'carbon-steel' })[1], '80–250');
  assert.equal(api.materialRow(mcc, { material: 'alloy-steel' })[1], '60–200');
  for (const p of [nc, mcc]) assert.deepEqual(codes(p, { material: 'unknown' }), []);
});

test('非鐵材料依系列使用不同牌號，未列的六刃 XP9001 與 NC 淬硬鋼均不配對', () => {
  const state = { side: 'front', material: 'non-ferrous-metals', angle: '90' };
  assert.deepEqual(codes(nc, state), ['01X912']);
  assert.deepEqual(codes(nc, { ...state, flutes: '6' }), []);
  assert.deepEqual(codes(mcc, state), ['01R4102', '01R4302', '01R4602']);
  for (const p of [nc, mcc]) assert.deepEqual(codes(p, { ...state, grade: 'NC2032' }), []);
  assert.deepEqual(codes(nc, { material: 'hardened-steel' }), []);
  assert.equal(codes(mcc, { material: 'hardened-steel' }).length, 7);
});

test('NC 深度 T 含端點，工件 C、孔徑、MCC 座型均不影響 NC 篩選', () => {
  const state = { side: 'front', angle: '90', flutes: '6', c: '0.1', hole: '6.8', seat: 'CR07' };
  for (const t of ['0.5', '1.5']) assert.deepEqual(codes(nc, { ...state, t }), ['01X901']);
  for (const t of ['0.49', '1.51']) assert.deepEqual(codes(nc, { ...state, t }), []);
  assert.deepEqual(codes(nc, { ...state, angle: '60', t: '1.8' }), ['01X601']);
  assert.deepEqual(codes(nc, { ...state, flutes: '3', t: '0.9' }), ['01X911', '01X912']);
});

test('MCC 正面 0.1C 孔徑含邊界，遇重疊區間保留全部刀片，不以 NC 刃數或 T 限制', () => {
  const state = { side: 'front', angle: '90', material: 'stainless-steel', c: '0.10', flutes: '3', t: '5' };
  for (const hole of ['5.6', '6.8']) {
    assert.equal(api.useHole({ ...state, hole }), true);
    assert.deepEqual(codes(mcc, { ...state, hole }), ['01R4301']);
  }
  assert.deepEqual(codes(mcc, { ...state, hole: '6.81' }), []);
  assert.deepEqual(codes(mcc, { ...state, hole: '6.8', seat: 'CR10' }), []);
  for (const hole of ['7.6', '8.3']) {
    assert.deepEqual(codes(mcc, { ...state, angle: '60', hole }), ['01R2601', '01R2603']);
  }
});

test('背面與雙面排除 NC，MCC 不套用正面查表；未提供正面 0.1C 的完整條件時不以孔徑排除刀片', () => {
  const state = { angle: '90', seat: 'CR07', hole: '8.8', material: 'stainless-steel' };
  for (const side of ['back', 'both']) {
    assert.deepEqual(codes(nc, { ...state, side }), []);
    for (const c of ['0.1', '0.7']) {
      assert.equal(api.useHole({ ...state, side, c }), false);
      assert.deepEqual(codes(mcc, { ...state, side, c }), ['01R4301']);
    }
  }
  for (const partial of [{ c: '' }, { c: '0.7' }, { c: '0.1', hole: '' }]) {
    const input = { ...state, ...partial, side: 'front' };
    assert.equal(api.useHole(input), false);
    assert.deepEqual(codes(mcc, input), ['01R4301']);
  }
});

test('手動選擇刀片、刀桿後逐列往返詳細頁，只傳送適用條件與所選訂購碼', () => {
  const holderCounts = { X060: 5, CR05: 6, CR07: 6, CR10: 5 };
  for (const p of [nc, mcc]) for (const row of p.rows) {
    const seat = row.holder || 'X060';
    const holders = api.holderRows(p, row);
    assert.equal(holders.length, holderCounts[seat]);
    const state = Object.freeze({
      side: 'front', angle: row.angle.slice(0, -1), grade: row.grade,
      material: row.grade === 'NC2032' ? 'stainless-steel' : 'non-ferrous-metals',
      t: String(row.depth?.[0] || 0.5), flutes: api.fluteCount(row), seat: row.holder || 'CR05',
      c: '0.1', hole: String(row.hole?.[0] || 8), insert: 'old', holder: 'old', product: 'other-family'
    });
    for (const [holder, part] of holders) {
      assert.ok(part.includes(seat));
      const query = new URLSearchParams(api.params(p, state, row, holder));
      assert.equal(query.get('insert'), row.code);
      assert.equal(query.get('holder'), holder);
      assert.equal(query.has('t'), api.isNC(p));
      assert.equal(query.has('flutes'), api.isNC(p));
      assert.equal(query.has('seat'), !api.isNC(p));
      assert.equal(query.has('product'), false);
      assert.ok(codes(p, Object.fromEntries(query)).includes(row.code));
    }
    const clean = api.params(p, state);
    assert.equal(clean.insert, undefined);
    assert.equal(clean.holder, undefined);
  }
});

test('僅分類初篩交給新版介面，既有詳頁與未載入新版的初篩仍能獨立查表', async () => {
  const scope = vm.createContext({ window: { NINE9_DEBURRING: api } });
  vm.runInContext(read('deburring-view.js'), scope);
  const render = scope.window.renderCatalogTool;
  const query = new URLSearchParams('side=front&angle=90&material=stainless-steel&hole=6.8&c=0.1&seat=CR07&insert=01R4301&holder=70R305');
  const link = (id, values) => id + '?' + new URLSearchParams(values);
  const setup = { mode: 'finder', product: mcc, products, query, detailUrl: link, finderUrl: link };
  // 只提供初始繪製會用到的 DOM 欄位，模擬使用者已指定的刀片／刀桿。
  const nodes = new Map();
  const initial = { '#deb-pick-mcc-deburring': '01R4301', '#deb-pick-nc-deburring': '01X911', '#deb-holder': '70R305' };
  const host = { querySelector(id) {
    if (!nodes.has(id)) nodes.set(id, {
      value: initial[id] || '', validity: { valid: true }, setAttribute() {}, addEventListener() {}
    });
    return nodes.get(id);
  }};
  await render(host, setup);
  assert.match(host.querySelector('#deb-info-mcc-deburring').innerHTML, /insert=01R4301/);
  assert.match(host.querySelector('#deb-info-nc-deburring').innerHTML, /insert=01X911/);
  scope.window.NINE9_DEBURRING_FINDER = (target, options) => {
    assert.equal(target, host);
    assert.deepEqual({ ...options }, setup);
    return 'finder';
  };
  assert.equal(await render(host, setup), 'finder');
  await render(host, { ...setup, mode: 'detail' });
  assert.match(host.querySelector('#deb-data').innerHTML, /Stainless steel · Catalog ranges/);
  assert.match(host.querySelector('#deb-data').innerHTML, /40–120/);
  assert.match(host.querySelector('#deb-permalink').href, /insert=01R4301&holder=70R305/);
  assert.match(host.querySelector('#deb-compare').href, /insert=01R4301&holder=70R305/);
});

test('三組範例在分類及詳頁以同一組條件查到指定刀片，背面範例僅攜帶參考尺寸', () => {
  const expected = { fine: '01X912', edge: '01R4301', rear: '01R4301' };
  assert.equal(api.examples.length, 3);
  for (const [id, , state] of api.examples) {
    const product = state.t ? nc : mcc;
    assert.deepEqual(codes(product, state), [expected[id]]);
    assert.equal(api.useHole(state), id === 'edge');
    const row = api.filterRows(product, state)[0];
    const query = api.params(product, state, row);
    assert.equal(query.insert, expected[id]);
    assert.equal(query.hole, state.hole);
    assert.equal(query.c, state.c);
  }
});

test('初篩卡片依各自材料列標示建議牌號，保留明確指定的牌號與無結果狀態', () => {
  function page(search) {
    const fields = new Map(), query = new URLSearchParams(search);
    const field = id => {
      if (!fields.has(id)) fields.set(id, {
        value: '', children: [], validity: {valid:true},
        elements: { namedItem: key => ({value: key==='side'?'front':''}) },
        addEventListener(){}, setAttribute(){}, reset(){},
        querySelector: key => key==='[aria-invalid="true"]'?null:field(key)
      });
      return fields.get(id);
    };
    const window={NINE9_DEBURRING:api};
    vm.runInNewContext(read('../../Machining/Deburring/finder.js'), {
      window, URLSearchParams, location:{search}, history:{replaceState(){}},
      document: {getElementById:field,addEventListener(){}}
    });
    window.NINE9_DEBURRING_FINDER(field('host'), {
      product:nc,products:[nc,mcc],query,
      detailUrl: (id,params)=>id+'?'+new URLSearchParams(params)
    });
    return field('deb-results').innerHTML;
  }
  const hints = html => [...html.matchAll(/Recommended grade<\/span> <strong>([^<]+)/g)].map(m=>m[1]);
  assert.deepEqual(hints(page('')), []);
  const metals = page('material=non-ferrous-metals');
  assert.deepEqual(hints(metals), ['XP9001','XP9000']);
  assert.doesNotMatch(metals,/grade=/);
  assert.deepEqual(hints(page('material=hardened-steel')), ['NC2032']);
  const pinned=page('material=non-ferrous-metals&grade=XP9000');
  assert.deepEqual(hints(pinned),['XP9000']);
  assert.match(pinned,/grade=XP9000/);
  assert.deepEqual(hints(page('material=non-ferrous-metals&grade=NC2032')), []);
});
