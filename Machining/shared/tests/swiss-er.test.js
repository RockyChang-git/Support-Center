'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const vm = require('node:vm');
const { create } = require('../swiss-er-adapter.js');

// 直接讀取正式產品資料，核對每個交接網址與原始組裝相符。
const products = [];
const window = { NINE9_CATALOG_PRODUCTS: products };
for (const file of ['nineswiss.js', 'ergo.js']) {
  const source = path.resolve(__dirname, '../../../CuttingData/Catalog', file);
  vm.runInNewContext(fs.readFileSync(source, 'utf8'), { window }, { filename: source });
}
const turning = create('turning', products);
const ergo = create('er', products);
const matches = (adapter, values) => adapter.filter(values).groups.flatMap(group => group.setups);
const query = setup => new URL(setup.href, 'https://example.invalid').searchParams;

test('Every catalog link preserves the original index and exact tool keys', () => {
  for (const adapter of [turning, ergo]) {
    for (const group of adapter.filter().groups) {
      const product = products.find(item => item.id === group.id);
      assert.equal(group.status, 'catalog');
      assert.equal(group.setups.length, product.rows.length);
      group.setups.forEach((setup, index) => {
        const row = product.rows[index];
        const params = query(setup);
        assert.match(setup.href, /^\/CuttingData\/product\.html\?/);
        assert.equal(setup.actionLabel, 'View catalog data');
        assert.equal(params.get('product'), product.id);
        assert.equal(params.get('row'), String(index));
        if (product.id === 'ergo-er') {
          assert.equal(params.get('part'), row.part);
          assert.equal(params.has('nut'), false);
        } else {
          assert.equal(params.get('op'), row.bar ? 'bore' : row.operation === '切斷' ? 'part' : 'turn');
          assert.ok((row.bar || row.head).endsWith('（' + params.get('tool') + '）'));
          assert.ok(row.holder.endsWith('（' + params.get('holder') + '）'));
          assert.equal(params.get('insert'), row.insert);
        }
      });
    }
  }
});

test('DM turning and parting match the selected shank and exact insert', () => {
  assert.equal(matches(turning).length, 36);
  assert.equal(matches(turning, { application: 'turning' }).length, 12);
  assert.equal(matches(turning, { application: 'parting' }).length, 6);
  const selection = { application: 'parting', dmShank: 'SL20-DM12-56H', dmInsert: 'N9C1020N0002-XP9001' };
  const result = matches(turning, selection);
  assert.equal(result.length, 1);
  const params = query(result[0]);
  assert.equal(params.get('tool'), 'C500149');
  assert.equal(params.get('holder'), 'C590120');
  assert.equal(params.get('row'), '17');
  for (const [field, value] of Object.entries(selection)) assert.equal(params.get(field), value);
  assert.equal(matches(turning, { ...selection, application: 'turning' }).length, 0);
  assert.equal(matches(turning, { dmShank: 'SL20', dmInsert: 'VBGT110304' }).length, 0);
});

test('DL internal boring is a lathe operation with matched bar and holder dimensions', () => {
  const operation = { application: 'boring' };
  const groups = turning.filter(operation).groups;
  assert.deepEqual(groups.map(group => group.id), ['nine-swiss-boring']);
  assert.match(groups[0].description, /lathe/i);
  assert.equal(groups[0].setups.length, 18);
  assert.deepEqual(turning.fields(operation).map(field => field.id), ['application', 'dlHolder', 'dlFit', 'dlDiameter']);
  const dimensions = { ...operation, dlFit: '8', dlDiameter: '7.5', dlHolder: '22' };
  const result = matches(turning, dimensions);
  assert.equal(result.length, 1);
  const params = query(result[0]);
  assert.equal(params.get('holder'), '00-99860-DL08-22');
  assert.equal(params.get('tool'), '00-99862-DL08-0750W');
  assert.equal(params.get('insert'), 'CC…04');
  assert.equal(matches(turning, { ...dimensions, dlFit: 6 }).length, 0);
  assert.equal(matches(turning, { ...dimensions, dlDiameter: '7.501' }).length, 0);
  const first = matches(turning, { dlDiameter: 5, dlHolder: 20 })[0];
  assert.equal(query(first).get('row'), '0');
  assert.doesNotMatch(JSON.stringify(first.details), /L1|depth|32\.7|22\.7/);
});

test('DL06／08／10 座型各自限制型錄 Ød；切換時保留機台柄徑，不修改衝突網址', () => {
  const filters = {application:'boring',dlHolder:'22',dlFit:'6',dlDiameter:'5'};
  const get = key => turning.fields(filters).find(field=>field.id===key).options.filter(o=>o.value);
  assert.deepEqual(get('dlFit').map(o=>o.label),['DL06 · Ø6 mm · CC…03','DL08 · Ø8 mm · CC…04','DL10 · Ø10 mm · CC…06']);
  assert.deepEqual(get('dlDiameter').map(o=>o.value),['5','5.5','6','6.5']);
  filters.dlFit='8';
  assert.equal(matches(turning,filters).length,0);
  assert.equal(filters.dlDiameter,'5');
  turning.clearDependent(filters,'dlFit');
  assert.deepEqual(filters,{application:'boring',dlHolder:'22',dlFit:'8'});
  assert.deepEqual(get('dlDiameter').map(o=>o.value),['7','7.5','8']);
  const hits=matches(turning,filters);
  assert.equal(hits.length,3);
  for(const setup of hits) {
    assert.equal(query(setup).get('insert'),'CC…04');
    assert.equal(query(setup).get('holder'),'00-99860-DL08-22');
  }
  filters.dlFit='10';
  turning.clearDependent(filters,'dlFit');
  assert.deepEqual(get('dlDiameter').map(o=>o.value),['9','10']);
});

test('ER size, diameter and nut thread identify separate catalog holders and kits', () => {
  assert.equal(matches(ergo).length, 22);
  const selection = { erApplication: 'power', taper: 'ER16', erDiameter: '10', nut: 'M19 × P1.0' };
  const result = matches(ergo, selection);
  assert.deepEqual(result.map(item => query(item).get('part')), [
    '00-99816-10A06', '00-99816-10A06-32L', '00-99816-10A06-40L'
  ]);
  for (const item of result) {
    assert.equal(query(item).get('nut'), selection.nut);
    assert.ok(item.details.some(detail => detail.value === 'NS-50025'));
  }
  const m22 = matches(ergo, { ...selection, nut: 'M22 × P1.5' });
  assert.ok(m22.length && m22.every(item => item.details.some(detail => detail.value === 'NS-50028')));
  assert.equal(matches(ergo, { ...selection, taper: 'ER20' }).length, 0);
  assert.equal(matches(ergo, { ...selection, erApplication: 'chamfer' }).length, 0);
  assert.equal(matches(ergo, { taper: 'ER25' }).length, 0);
  assert.equal(matches(ergo, { nut: 'M19 × P1.5' }).length, 0);
  assert.equal(matches(ergo, { erApplication: 'x060', taper: 'ER16' }).length, 1);
});

test('Changes clear only incompatible dependent filters and legacy product links remain usable', () => {
  const values = { application: 'parting', dmShank: 'SL20-DM12-56H', dmInsert: 'VBGT110304' };
  turning.clearDependent(values, 'application');
  assert.deepEqual(values, { application: 'parting', dmShank: 'SL20-DM12-56H' });
  values.application = 'boring';
  turning.clearDependent(values, 'application');
  assert.deepEqual(values, { application: 'boring' });
  assert.equal(matches(turning, values).length, 18);
  values.product = 'nine-swiss-turning';
  values.dlFit = '8';
  turning.clearDependent(values, 'product');
  assert.deepEqual(values, { product: 'nine-swiss-turning' });
  assert.equal(matches(turning, values).length, 18);
  assert.equal(matches(turning, { product: 'unknown' }).length, 0);
  const er = { erApplication: 'icenter', taper: 'ER11', nut: 'M13 × P0.75', erDiameter: '10' };
  ergo.clearDependent(er, 'erApplication');
  assert.deepEqual(er, { erApplication: 'icenter' });
  assert.equal(matches(ergo, er).length, 1);
});

test('材料僅出現在明列牌號的 DM12 切斷及 Ergo 肩銑，換工法清空原材料', () => {
  const parting={application:'parting',dmShank:'SL20-DM12-56H',dmInsert:'N9C1020N0002-NC2032',material:'al-cu'};
  assert.equal(matches(turning,parting).length,0);
  turning.clearDependent(parting,'material');
  assert.equal(parting.dmInsert,undefined);
  assert.equal(parting.dmShank,'SL20-DM12-56H');
  assert.equal(query(matches(turning,parting)[0]).get('insert'),'N9C1020N0002-XP9001');
  parting.application='turning';
  turning.clearDependent(parting,'application');
  assert.equal(parting.material,undefined);
  assert.ok(!turning.fields(parting).some(f=>f.id==='material'));
  const er={erApplication:'power',taper:'ER16',material:'0'};
  assert.equal(query(matches(ergo,er)[0]).get('material'),'0');
  er.erApplication='x060';
  ergo.clearDependent(er,'erApplication');
  assert.equal(er.material,undefined);
  assert.equal(er.taper,'ER16');
  assert.ok(!ergo.fields(er).some(f=>f.id==='material'));
});

test('Switching a lathe interface without an operation clears the other system', () => {
  const values = {dmInsert:'VBGT110304',dlHolder:'22'};
  turning.clearDependent(values,'dlHolder');
  assert.deepEqual(values,{dlHolder:'22'});
  assert.equal(matches(turning,values).length,9);
  values.dmInsert='VBGT110304';
  turning.clearDependent(values,'dmInsert');
  assert.deepEqual(values,{dmInsert:'VBGT110304'});
  assert.equal(matches(turning,values).length,3);
});
