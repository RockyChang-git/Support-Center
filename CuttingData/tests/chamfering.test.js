'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {calculate} = require('../calculator.js');

// 載入正式選型頁及型錄，僅攔截交給共用計算器的資料，不在測試重建另一份產品表。
async function setup(id, params = {}, mutate) {
  const ui = {}, page = {}, dictionary = {};
  const window = {
    NINE9_I18N: {register: entries => Object.assign(dictionary, entries)},
    Nine9Cutting: {
      materials(select, options) {
        assert.equal(select, ui['#ed-stock']);
        page.materials = structuredClone(options);
      },
      mount(element, config) {
        assert.match(ui['[data-main]'].innerHTML, /id="ed-calculation"/);
        assert.equal(element, ui['#ed-calculation']);
        assert.equal(dictionary[config.note]?.length, 2, config.note);
        page.config = structuredClone(config);
      }
    }
  };
  const ctx = vm.createContext({window});
  for (const filename of ['chamfer.js', 'chamfering-view.js']) {
    vm.runInContext(fs.readFileSync(path.join(__dirname, '../Catalog', filename), 'utf8'), ctx, {filename});
  }
  const products = window.NINE9_CATALOG_PRODUCTS;
  const product = products.find(item => item.id === id);
  mutate?.(product);
  const host = {querySelector: selector => ui[selector] ||= {}};
  ui.form = {querySelector: () => null, elements: {}};
  const url = (product, fields) => product + '?' + new URLSearchParams(fields);
  await window.renderCatalogTool(host, {products, product, query: new URLSearchParams(params), detailUrl: url, finderUrl: url});
  return Object.assign(page, {
    ui, product, host,
    change(name, value) {
      this.config = undefined;
      this.materials = undefined;
      ui.form.onchange({target: {name, value}});
    }
  });
}

const mill = 'chamfer-mill', rc = 'corner-rounding-rc', r = 'corner-rounding-r';

test('Chamfer Mill 分開細頸與標準表，取刀片對應的每齒進給及刀體刃數，ØC 不帶入計算', async () => {
  const page = await setup(mill, {holder:'00-99616-C20', diameter:'13'});
  assert.equal(page.config, undefined);
  assert.equal(page.materials.find(x=>x.value==='不鏽鋼').iso, 'M');
  page.change('stock', '不鏽鋼');
  assert.deepEqual(page.config.vcOptions, [120,150,180]);
  assert.deepEqual(page.config.vc, [120,180]);
  assert.deepEqual(page.config.feed, [.06,.10]);
  assert.equal(page.config.diameter, undefined);
  for (const row of page.product.rows) {
    page.change('holder', row.holder);
    const config = page.config;
    assert.equal(config.teeth, row.teeth);
    assert.equal(config.feedUnit, 'fz');
    assert.equal(config.diameter, undefined);
    if (row.mount.startsWith('Screw-Fit')) {
      assert.equal(config.manual, true);
      assert.equal(config.feed, undefined);
      assert.equal(config.vc, undefined);
      continue;
    }
    assert.ok(page.materials, '直柄應提供材料清單');
    if (row.teeth === 1) {
      assert.deepEqual(config.vcOptions, [30,60,100]);
      assert.deepEqual(config.feed, [.01,.04]);
    } else {
      const expected = {N9GX04T002:[.06,.10], N9GX060204:[.06,.15], N9GX090308:[.10,.20]};
      assert.deepEqual(config.feed, expected[row.insert]);
    }
  }
  page.change('holder', '00-99616-C20');
  assert.equal(page.config, undefined);
});

test('RC 使用實際 X、每轉進給及刀片牌號，兩種 R1.0 與英制不混用', async () => {
  const page = await setup(rc, {code:'011205', material:'碳鋼'});
  assert.equal(page.config.diameter, 3.5);
  assert.equal(page.config.feedUnit, 'f');
  assert.equal(page.config.teeth, undefined);
  assert.deepEqual(page.config.vc, [150,320]);
  assert.deepEqual(page.config.feed, [.05,.10]);
  page.change('code', '014209');
  assert.equal(page.config.diameter, 5.5);
  page.change('unit', 'in');
  assert.equal(page.config.diameter, 4.3688);
  assert.equal(page.materials.find(x=>x.value==='鈦及鈦合金').iso, 'S');
  page.change('stock', '鈦及鈦合金');
  assert.equal(page.config, undefined);
  assert.doesNotMatch(page.ui['[data-main]'].innerHTML, /id="ed-calculation"/);
  page.ui['[data-ed-alternative]'].onclick();
  assert.deepEqual(page.config.vc, [40,80]);
  assert.equal(page.config.diameter, 4.3688);
  for (const key of ['不鏽鋼', '銅、銅合金與鑄銅合金']) {
    page.change('stock', key);
    assert.equal(page.config.manual, true);
    assert.equal(page.config.diameter, 4.3688);
    assert.equal(page.config.feed, undefined);
    assert.equal(page.config.vc, undefined);
  }
  page.change('stock', '');
  assert.equal(page.config, undefined);
});

test('R 正面單刃需人工確認有效直徑，背面與四刃需自行提供所有切削值', async () => {
  const page = await setup(r, {material:'合金鋼'});
  assert.deepEqual(page.config.feed, [.04,.08]);
  assert.deepEqual(page.config.vc, [100,250]);
  assert.equal(page.config.diameter, undefined);
  for (const [key,value] of [['op','reverse'],['holder','00-99616-25-40R'],['op','round']]) {
    page.change(key,value);
    assert.equal(page.config.manual, true);
    assert.equal(page.config.feedUnit, 'f');
    for (const prop of ['teeth','diameter','feed','vc']) assert.equal(page.config[prop], undefined);
  }
  page.change('holder','00-99616-16-25R');
  assert.deepEqual(page.config.feed, [.04,.08]);
});

test('失效網址、缺失 X、錯誤速度與進給區間均不啟用型錄換算', async () => {
  const invalid = await setup(rc, {code:'018203',material:'不鏽鋼'});
  assert.equal(invalid.config, undefined);
  assert.doesNotMatch(invalid.ui['[data-cuts]'].innerHTML, /data-ed-alternative/);
  assert.equal((await setup(r, {op:'reverse',holder:'00-99616-16-25R'})).config, undefined);
  assert.equal((await setup(rc, {row:0,material:'碳鋼'}, p=>p.rows[0].offsets='— / 1 / 2 mm')).config, undefined);
  assert.equal((await setup(mill, {row:0,material:'不鏽鋼'}, p=>p.tables[0].rows[4][2]='100 / 60 / 30')).config, undefined);
  assert.equal((await setup(r, {material:'碳鋼'}, p=>p.tables[0].rows[0][2]='—')).config, undefined);
});

test('實接共用計算式，C20 取安裝刃數，RC 用所選 X，四刃 R 不重複乘刃數', async () => {
  const c20 = (await setup(mill, {holder:'00-99616-C20', diameter:13, material:'不鏽鋼'})).config;
  assert.equal(calculate(c20, {vc:150, feed:.08}).error, 'missing');
  assert.equal(calculate(c20, {diameter:12, vc:160, feed:.08}).error, 'listed');
  const chamfer = calculate(c20, {diameter:12, vc:150, feed:.08});
  assert.equal(chamfer.rpm, 150000 / (Math.PI * 12));
  assert.equal(chamfer.rate, chamfer.rpm * 4 * .08);
  const rc10 = (await setup(rc, {code:'014209', material:'碳鋼'})).config;
  const round = calculate(rc10, {diameter:99, vc:150, feed:.05});
  assert.equal(round.rpm, 150000 / (Math.PI * 5.5));
  assert.equal(round.rate, round.rpm * .05);
  const four = (await setup(r, {holder:'00-99616-25-40R', material:'合金鋼'})).config;
  assert.equal(calculate(four, {diameter:20, vc:120}).error, 'missing');
  const manual = calculate(four, {diameter:20, vc:120, feed:.05});
  assert.equal(manual.rpm, 120000 / (Math.PI * 20));
  assert.equal(manual.rate, manual.rpm * .05);
});
