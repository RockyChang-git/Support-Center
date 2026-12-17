'use strict';

const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

// 每項測試從正式型錄建立獨立資料，避免模擬異常欄位時改到其他測項。
function load(extras = {}) {
  const window = {...extras};
  for (const file of ['deburring.js', 'deburring-view.js']) {
    vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../Catalog', file), 'utf8'), {window});
  }
  const api = window.NINE9_DEBURRING;
  const products = window.NINE9_CATALOG_PRODUCTS;
  return {api, products, nc: products.find(api.isNC), mcc: products.find(p => !api.isNC(p)), render: window.renderCatalogTool};
}

test('逐一核對 20 支刀片的材料、每刃進給與轉速單位，不把刀具或孔徑視為有效直徑', () => {
  const {api, products} = load();
  let count = 0;
  for (const p of products) for (const insert of p.rows) {
    for (const [material] of api.materialOptions) {
      const state = {material, hole: '8.8', c: '0.7'};
      const setup = api.conversionSetup(p, state, insert);
      const row = api.materialRow(p, state);
      if (row?.[3] !== insert.grade) {
        assert.equal(setup, null);
        continue;
      }
      const nc = api.isNC(p);
      assert.equal(setup.source, nc ? 'p. 85' : 'p. 97');
      assert.equal(setup.teeth, nc ? Number(insert.insert.match(/T([36])-/)[1]) : 6);
      assert.equal(setup.feedUnit, 'fz');
      assert.deepEqual([...setup.feed], row[2].split('–').map(Number));
      assert.deepEqual([...(nc ? setup.rpm : setup.vc)], row[1].replaceAll(',', '').split('–').map(Number));
      assert.equal(nc ? setup.vc : setup.rpm, undefined);
      assert.equal(setup.diameter, undefined);
      count++;
    }
  }
  assert.equal(count, 60);
});

test('NC 不採用背面、未選材料、不符刃數及缺失的資料，資料單位錯置時停止換算', () => {
  const {nc, api} = load();
  const insert = nc.rows[0];
  const state = {material:'carbon-steel'};
  const config = fields => api.conversionSetup(nc, {...state, ...fields}, insert);
  assert.deepEqual([...config().rpm], [8000, 40000]);
  for (const invalid of [{material:''}, {side:'back'}, {flutes:'6'}, {t:'3'}, {grade:'XP9001'}]) {
    assert.equal(config(invalid), null);
  }
  const table = nc.tables.find(t => t.title.includes('切削參考表'));
  table.columns[2] = '每轉進給 f（mm/rev）';
  assert.equal(config(), null);
  table.columns[2] = '每刃進給 fz（mm/tooth）';
  for (const bad of ['0–0.03', '0.03–0.01', '–', '', null, '0.01–NaN']) {
    api.materialRow(nc, state)[2] = bad;
    assert.equal(config(), null);
  }
});

test('MCC 材料快選、失效刀桿、範例與重設同步更新，切換刀桿後清除之前的輸入', async () => {
  const mounted = [], words = {};
  let options, synced;
  const {products, mcc, render} = load({
    NINE9_I18N: {register(entries) { Object.assign(words, entries); }},
    Nine9Cutting: {
      materials(select, entries) { options = entries; return () => {synced = select.value;}; },
      mount(panel, setup) {assert.equal(panel.innerHTML, ''); mounted.push(setup);}
    }
  });
  // 模擬選單與換算元件之間的事件，數值計算由共用元件測試。
  const nodes = {};
  function field(id) {
    return nodes[id] ||= {value:'', validity:{valid:true}, setAttribute(){},
      addEventListener(name, callback) { this[name] = callback; }};
  }
  const host = {querySelector(selector) {return field(selector.slice(5));}};
  field('pick-mcc-deburring').value = '01R4301';
  const setup = {mode:'detail', products, product:mcc, detailUrl:()=>'', finderUrl:()=>'',
    query:new URLSearchParams('insert=01R4301&holder=unknown&material=stainless-steel')};
  await render(host, setup);
  assert.equal(mounted.length, 0);
  assert.deepEqual(Array.from(options, o => o.iso), ['', 'P', 'P', 'M', 'K', 'N', 'H']);
  assert.equal(synced, 'stainless-steel');
  field('holder').value = '70R305';
  field('holder').change();
  assert.deepEqual([...mounted[0].vc], [40, 120]);
  assert.equal(words[mounted[0].note].length, 2);
  field('conversion').innerHTML = 'old';
  field('holder').value = '70R304';
  field('holder').change();
  assert.equal(mounted.length, 2);
  field('material').value = 'carbon-steel';
  field('material').change();
  assert.deepEqual([...mounted[2].vc], [80, 250]);
  field('reset').click();
  assert.equal(synced, '');
  assert.equal(mounted.length, 3);
  field('edge').click();
  assert.equal(synced, 'stainless-steel');
  assert.deepEqual([...mounted[3].vc], [40, 120]);
});
