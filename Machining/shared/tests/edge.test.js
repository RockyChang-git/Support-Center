/* 以正式型錄與原有的 ACE、NC 核心驗證跨工法、型錄列索引和條件切換。 */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const edge = require('../edge-adapter.js');
const chamfer = require('../chamfer-adapter.js');
const root = path.resolve(__dirname, '../../..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const box = { window: {} };
vm.runInNewContext(read('CuttingData/Catalog/chamfer.js'), box);
const products = box.window.NINE9_CATALOG_PRODUCTS;
const core = chamfer.create({
  aceData: vm.runInNewContext(read('Products/AceSpotDrill/product-dataV2.0.js') + '\nPRODUCT_PAGE_DATA', {}),
  aceGeometry: require('../../../CuttingData/AceSpotDrill/chamfer-geometry.js'),
  ncData: require('../../../CuttingData/NCSpotDrill/data.js'),
  ncCore: require('../../../CuttingData/NCSpotDrill/core.js')
});
const finder = edge.create(core, products);
const families = values => finder.filter(values).groups.map(group => group.id);
const setups = values => finder.filter(values).groups.flatMap(group => group.setups);
const params = setup => new URL(setup.href, 'https://example.test').searchParams;
const chamferMill = { application: 'chamfering', product: 'chamfer-mill' };
const rc = { application: 'rounding', product: 'corner-rounding-rc' };
const r = { application: 'rounding', product: 'corner-rounding-r' };

test('五個系列同時可找，型錄選型的每一筆連回原始列', () => {
  assert.deepEqual(families({}), ['ace', 'nc', chamferMill.product, rc.product, r.product]);
  for (const product of products) {
    const group = finder.filter({ product: product.id }).groups[0];
    assert.equal(group.status, 'catalog');
    assert.equal(group.setups.length, product.rows.length);
    group.setups.forEach((setup, index) => {
      assert.equal(setup.actionLabel, 'View catalog data');
      const url = new URL(setup.href, 'https://example.test');
      assert.equal(url.pathname, '/CuttingData/product.html');
      assert.equal(url.searchParams.get('product'), product.id);
      assert.equal(url.searchParams.get('row'), String(index));
      assert.ok(setup.label.includes(product.rows[index].holder));
      assert.ok(!url.searchParams.has('rpm') && !url.searchParams.has('feed'));
    });
  }
});

test('ACE 與 NC 的頂角、材料及接觸直徑沿用原有幾何，不誤套到 ØC', () => {
  const input = { application: 'chamfering', material: 'carbonLow', width: '0.5', angle: '90', diameter: '4', reference: 'upper' };
  assert.deepEqual(finder.filter(input), core.filter(input));
  assert.deepEqual(families({ ...input, product: 'nc' }), ['nc']);
  assert.deepEqual(families({ ...input, product: 'ace' }), ['ace']);
  assert.deepEqual(families({ width: '999' }), []);
});

test('倒角銑刀只查刀體直徑區間和實際刀片，不將背面通孔認定為已通過', () => {
  const millFromFront = finder.filter({ application: 'chamfering' }).groups.find(group => group.id === chamferMill.product);
  assert.equal(params(millFromFront.setups[0]).get('application'), 'chamfering');
  const input = { ...chamferMill, mount: '偏置細頸直柄', insert: 'N9GX04T002', diameter: '6.8' };
  assert.equal(setups(input).length, 1);
  assert.equal(params(setups(input)[0]).get('row'), '0');
  assert.equal(params(setups(input)[0]).get('diameter'), '6.8');
  assert.equal(setups({ ...input, diameter: '6.7999' }).length, 0);
  assert.equal(setups({ ...input, insert: 'N9GX060204' }).length, 0);
  for (const application of ['back-chamfering', 'countersink']) {
    assert.deepEqual(families({ application }), [chamferMill.product]);
    assert.ok(finder.fields({ application }).find(field => field.id === 'diameter').hint.includes('clearance'));
  }
});

test('R 型背面排除 16-25R，公制 R1.0 同時顯示 R 與兩個 RC 系列', () => {
  assert.equal(setups({ ...r, side: 'front' }).length, 15);
  assert.equal(setups({ ...r, side: 'back' }).length, 10);
  const back = setups({ ...r, side: 'back', radius: '2.0' });
  assert.deepEqual(back.map(setup => params(setup).get('row')), ['13', '14']);
  assert.ok(back.every(setup => params(setup).get('side') === '背面圓角'));
  assert.equal(setups({ ...r, side: 'back', holder: '00-99616-16-25R' }).length, 0);
  assert.deepEqual(families({ application: 'rounding', side: 'front' }), [r.product]);
  assert.deepEqual(families({ application: 'rounding', side: 'back' }), [r.product]);
  const radius = { application: 'rounding', radius: '1.0 mm' };
  assert.deepEqual(families(radius), [rc.product, r.product]);
  assert.equal(setups({ ...radius, product: rc.product }).length, 14);
});

test('RC 公英制及材料交集使用同一筆實體刀片與牌號', () => {
  const input = { ...rc, unit: 'in', radius: '1/64 in', rcMaterial: '不鏽鋼' };
  const result = setups(input);
  assert.equal(result.length, 4);
  assert.ok(result.every(setup => params(setup).get('grade') === 'NC9036'));
  assert.equal(setups({ ...input, grade: 'NC40' }).length, 0);
  assert.equal(setups({ ...rc, radius: '7.0 mm', rcMaterial: '不鏽鋼' }).length, 0);
  assert.deepEqual(families({ application: 'rounding', unit: 'in' }), [rc.product]);
});

test('切換工法清除舊選型，切換單位保留工件材料', () => {
  const input = { ...rc, unit: 'in', radius: '1/32 in', rcMaterial: '不鏽鋼', holder: '00-99616-14', pick_nc: 'old' };
  input.unit = 'mm';
  finder.clearDependent(input, 'unit');
  assert.deepEqual(input, { ...rc, unit: 'mm', rcMaterial: '不鏽鋼' });
  input.application = 'chamfering';
  finder.clearDependent(input, 'application');
  assert.deepEqual(families(input), ['ace', 'nc', chamferMill.product]);
  Object.assign(input, { width: '999', diameter: '3', product: chamferMill.product });
  assert.equal(finder.clearDependent(input, 'product'), true);
  assert.deepEqual(input, chamferMill);
  assert.equal(setups(input).length, 13);
});

test('換材保留 RC 每組 R1.0 的幾何，直柄換螺牙頭後清除不適用的材料表', () => {
  const input = {...rc,radius:'1.0 mm',holder:'00-99616-06-6',grade:'NC2071',rcMaterial:'不鏽鋼'};
  assert.equal(setups(input).length,0);
  finder.clearDependent(input,'rcMaterial');
  assert.equal(input.grade,undefined);
  const [match]=setups(input);
  assert.equal(params(match).get('holder'),'00-99616-06-6');
  assert.equal(params(match).get('radius'),'1.0 mm');
  assert.equal(params(match).get('grade'),'NC9036');
  const mill={...chamferMill,mount:'標準直柄',material:'淬硬鋼 < HRC 50'};
  assert.ok(setups(mill).every(item=>item.details.some(d=>d.value==='NC2032')));
  mill.mount='偏置細頸直柄';
  finder.clearDependent(mill,'mount');
  assert.equal(mill.material,undefined);
  mill.material='不鏽鋼';
  mill.mount='Screw-Fit 螺牙刀頭';
  assert.ok(!setups(mill).length);
  finder.clearDependent(mill,'mount');
  assert.equal(mill.material,undefined);
  assert.ok(!finder.fields(mill).some(field=>field.id==='material'));
  assert.equal(setups(mill).length,4);
});

test('無效工法、系列與未列尺寸不能靜默帶回其他選型', () => {
  for (const values of [{ application: 'unknown' }, { product: 'unknown' }, { ...rc, application: 'chamfering' },
    { application: 'rounding', product: 'nc' }, { application: 'countersink', product: 'ace' },
    { ...r, radius: '0' }, { ...r, side: 'unknown' }, { ...rc, radius: '1/7 in' }, { ...rc, rcMaterial: 'unknown' },
    { ...chamferMill, diameter: 'NaN' }, { ...chamferMill, insert: 'unknown' }]) {
    assert.doesNotThrow(() => finder.fields(values));
    const result = finder.filter(values);
    assert.ok(result.errors.length);
    assert.equal(result.groups.length, 0);
  }
});
