/* 使用真實產品資料驗證倒角帶、材料交集與目的端參數，不重建產品幾何公式。 */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const adapter = require('../chamfer-adapter.js');
const root = path.resolve(__dirname, '../../..');
const source = fs.readFileSync(path.join(root, 'Products/AceSpotDrill/product-dataV2.0.js'), 'utf8');
const box = {};
vm.runInNewContext(source + '\nthis.data = PRODUCT_PAGE_DATA;', box);
const aceData = box.data;
const aceGeometry = require('../../../CuttingData/AceSpotDrill/chamfer-geometry.js');
const ncData = require('../../../CuttingData/NCSpotDrill/data.js');
const ncCore = require('../../../CuttingData/NCSpotDrill/core.js');
const finder = adapter.create({ aceData, aceGeometry, ncData, ncCore });
const setups = result => result.groups.flatMap(group => group.setups);
const has = (result, id) => setups(result).some(item => item.id === id);
const nc06 = 'nc:nc06:N9MT05T1CT-NC2071:00-99616-06-6';

test('blank filters expose verified ACE and NC assemblies without copying unknown families into dimension matches', () => {
  const result = finder.filter({});
  assert.equal(result.errors.length, 0);
  assert.deepEqual(result.groups.map(group => group.id), ['ace', 'nc']);
  assert.ok(setups(result).length > 20);
  assert.ok(!setups(result).some(item => item.id.startsWith('nc:p60:')));
  assert.ok(!setups(result).some(item => /ChamferMill|CornerRounding/.test(item.href)));
  assert.ok(finder.fields().every(field => !/rpm|feed|speed/i.test(field.id)));
});

test('SI06 90-degree upper-edge fixture includes the exact full-band boundary and rejects crossing it', () => {
  const input = { material: 'carbonLow', angle: '90', width: '2', reference: 'upper' };
  assert.ok(has(finder.filter({ ...input, diameter: '5.2' }), 'ace:SI06:90'));
  assert.ok(!has(finder.filter({ ...input, diameter: '5.1999' }), 'ace:SI06:90'));
  assert.ok(!has(finder.filter({ ...input, width: '2.0001', diameter: '5.5' }), 'ace:SI06:90'));
});

test('NC nominal tip clearance can reject a diameter that still fits the catalog diameter band', () => {
  const input = { material: 'carbonLow', angle: '90', width: '0.5', reference: 'upper' };
  assert.ok(has(finder.filter({ ...input, diameter: '4' }), nc06));
  assert.ok(!has(finder.filter({ ...input, diameter: '2.5' }), nc06));
  assert.match(finder.filter(input).note, /nominal/);
});

test('material and angle intersect on the actual insert instead of combining family-wide capabilities', () => {
  const result = finder.filter({ material: 'heatResistant', angle: '90' });
  assert.ok(!result.groups.some(group => group.id === 'ace'));
  for (const setup of setups(result)) {
    const query = new URL(setup.href, 'https://example.test').searchParams;
    const series = ncData.series.find(item => item.id === query.get('series'));
    const insert = series.inserts.find(item => item.id === query.get('insert'));
    assert.ok(insert.materialIds.includes('heatResistant'));
    assert.equal(series.angle, 90);
    assert.ok(series.operations.includes('chamfering'));
  }
});

test('width-only preselection finds a feasible contact interval and excessive widths yield no verified setup', () => {
  assert.ok(has(finder.filter({ angle: '90', width: '2', material: 'carbonLow' }), 'ace:SI06:90'));
  assert.equal(setups(finder.filter({ width: '999' })).length, 0);
});

test('each product link carries the exact selected chamfer dimensions and its own assembly parameter names', () => {
  const result = finder.filter({ material: 'carbonLow', angle: '90', width: '0.5', diameter: '4', reference: 'middle' });
  for (const setup of setups(result)) {
    const url = new URL(setup.href, 'https://example.test');
    const query = url.searchParams;
    assert.equal(query.get('operation'), 'chamfering');
    assert.equal(query.get('material'), 'carbonLow');
    assert.equal(query.get('angle'), '90');
    assert.equal(query.get('diameter'), '4');
    assert.equal(query.get('contactReference'), 'middle');
    assert.equal(query.get(url.pathname.includes('AceSpotDrill') ? 'chamferC' : 'chamferWidth'), '0.5');
    assert.ok(!query.has('vc') && !query.has('feedPerRev'));
    if (url.pathname.includes('AceSpotDrill')) assert.ok(query.has('size'));
    else assert.ok(query.has('series') && query.has('insert') && query.has('holder'));
  }
});

test('invalid values produce explicit errors without false candidates or mutation of product sources', () => {
  const before = JSON.stringify({ aceData, ncData });
  for (const input of [{ width: '0' }, { width: '-1' }, { diameter: 'Infinity' }, { width: true }, { angle: '89' }, { material: 'made-up' }, { reference: 'invented' }]) {
    const result = finder.filter(input);
    assert.ok(result.errors.length);
    assert.equal(result.groups.length, 0);
  }
  finder.filter({ material: 'carbonLow', width: '1', diameter: '5' });
  assert.equal(JSON.stringify({ aceData, ncData }), before);
});
