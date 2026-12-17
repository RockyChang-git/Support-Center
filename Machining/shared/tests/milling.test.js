/* 正式初篩與詳細頁共用 Power Mill 型錄，逐一檢查原表、料號及交集。 */
'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const directory = path.resolve(__dirname, '../../../CuttingData/PowerMill');
const { build, filter, load } = require(path.join(directory, 'catalog.js'));
const product = require(path.join(directory, 'product-data.json'));
const cutting = require(path.join(directory, 'cutting-data.json'));
const coverage = require(path.join(directory, 'recommendation-coverage.json'));
const catalog = build(product, cutting, coverage);
const { holders, materials } = catalog;
const find = options => filter(holders, options);
const material = (holder, id) => holder.materials.find(row => row.id === id);

test('完整保留四個家族、三張原始切削表及八個初篩材料選項', () => {
  assert.equal(catalog.cutting, cutting);
  assert.equal(new Set(holders.map(h => h.part)).size, 46);
  assert.equal(find({ series: '', mount: '', diameter: '', material: '', radius: '', search: '' }).length, 46);
  assert.equal(new Set(materials.map(m => m.id)).size, 8);
  assert.equal(materials.find(m => m.id === 'SCM440').name, 'Alloy steel');
  assert.equal(materials.find(m => m.id === 'malleable').sample, null);
  assert.equal(materials.find(m => m.id === 'FC25').name, 'Cast iron');
  for (const [id, count, insertCount, rowCount] of [
    ['A06', 16, 11, 7], ['A10', 7, 2, 7], ['C04', 2, 2, 4], ['C05', 21, 2, 4]
  ]) {
    const group = find({ search: id });
    assert.equal(group.length, count);
    assert.ok(group.every(h => h.family === id && h.inserts.length === insertCount && h.materials.length === rowCount));
    assert.equal(material(group[0], 'SUS304').name, 'Stainless steel');
  }
});

test('22 組材料與家族的刀片交集逐一符合原始核對表', () => {
  let checked = 0;
  for (const family of coverage.families) {
    const holder = holders.find(h => h.family === family.id);
    family.material_rows.forEach((source, i) => {
      const row = holder.materials[i];
      assert.deepEqual(row.grades, source.grades_as_printed);
      assert.deepEqual(row.inserts, source.matching_physical_inserts.map(item => ({
        part: item.part_no, sku: item.sku_as_printed, grade: item.grade_code, radius: item.Re_mm
      })));
      checked++;
    });
  }
  assert.equal(checked, 22);
});

test('Ø16 圓柱柄肩銑兩支刀體依完整料號查 SCM440 的不同切削表', () => {
  const rows = find({ series: 'A', mount: 'shank', diameter: '16', material: 'SCM440' });
  assert.deepEqual(rows.map(h => [h.part, h.connection, h.teeth, h.ap, h.angle, h.page]), [
    ['00-99802-BC16-16A06', '16', 3, '5', '2.0', 143],
    ['00-99802-BC16-16A10', '16', 2, '9', '2.5', 143]
  ]);
  assert.deepEqual(rows.map(h => {
    const r = material(h, 'SCM440');
    return [r.name, r.vc, r.fz, r.ap1, r.ap2, r.ae2, r.page, r.inserts.length];
  }), [
    ['Low alloy steel', '80~150', '0.03~0.07', '1.5', '4', '1', 145, 5],
    ['Low alloy steel', '150~250', '0.08~0.15', '3', '8', '2', 145, 1]
  ]);
  assert.deepEqual(material(rows[1], 'A6061').inserts, [
    { part: 'A9GT103505H', grade: 'NC9031', radius: '0.5', sku: null }
  ]);
});

test('材料與半徑必須同時符合，未選材料時仍可查實體刀片', () => {
  const a06 = find({ search: 'a06' })[0];
  assert.equal(a06.inserts.filter(i => i.grade === 'NC2032').length, 3);
  assert.ok(a06.materials.every(row => row.inserts.every(i => i.grade !== 'NC2032')));
  assert.equal(find({ series: 'A', radius: 1 }).length, 16);
  assert.equal(find({ series: 'A', radius: '1.0', material: 'A6061' }).length, 0);
  assert.equal(find({ series: 'A', radius: '0.4', material: 'SCM440' }).length, 7);
  // 模擬新增一款尚未列入切削表的刀片，不能因為有實體而放寬材料配對。
  const copy = structuredClone(product);
  copy.series[0].insert_tables[0].rows.find(r => r.part_no === 'A9GT060201U').Re_mm = '0.7';
  const modified = build(copy, cutting, coverage);
  assert.equal(filter(modified.holders, { radius: '0.7' }).length, 16);
  assert.equal(filter(modified.holders, { radius: '0.7', material: 'SCM440' }).length, 0);
});

test('C04 保留空交集，Ø11 淬硬鋼僅 C05 有 R1.0 實體刀片', () => {
  const request = { series: 'C', mount: 'screw', diameter: 11 };
  const [c04, c05] = find(request);
  assert.equal(c04.connection, 'M5xP0.8');
  assert.equal(c04.ap, null);
  assert.deepEqual(material(c04, 'SKD61').inserts, []);
  assert.equal(material(c05, 'SCM440').name, 'Alloy steel');
  assert.deepEqual(find({ ...request, material: 'SKD61' }), [c05]);
  assert.deepEqual(find({ ...request, material: 'SKD61', radius: 0.5 }), []);
  const hard = material(c05, 'SKD61');
  assert.deepEqual([hard.page, hard.vc, hard.fz, hard.ap1, hard.ap2, hard.ae2],
    [147, '100~150', '0.1~0.3', '0.1~0.3', null, null]);
  assert.deepEqual(hard.inserts, [
    { part: 'C9MT05T110H', sku: 'C9MT05T110H-NC2032', grade: 'NC2032', radius: '1.0' }
  ]);
});

test('搜尋僅比對刀體料號、型式和家族，保留同型式不同長度', () => {
  assert.deepEqual(find({ search: ' m06-12c5 ' }).map(h => [h.part, h.length]), [
    ['00-99802-M06-12C5', '25'], ['00-99805-M06-12C5', '13']
  ]);
  assert.equal(find({ search: '00-99802-M06-12C5' }).length, 1);
  assert.equal(find({ search: 'BC10-10A06-100' }).length, 1);
  for (const search of ['NC2032', 'A9GT103505H', 'SCM440']) assert.deepEqual(find({ search }), []);
});

test('46 支刀體的安裝、直徑、材料及刀尖半徑均能由正式資料交叉核對', () => {
  const parts = rows => rows.map(h => h.part).sort();
  const radii = new Set(holders.flatMap(h => h.radii));
  for (const series of product.series) {
    for (const table of series.holder_tables) {
      const scope = { series: series.id, mount: table.mounting === 'screw_fit' ? 'screw' : 'shank' };
      assert.deepEqual(parts(find(scope)), table.rows.map(r => r.part_no).sort());
      for (const row of table.rows) {
        const matches = find({ ...scope, diameter: row.D_mm, search: row.part_no });
        assert.equal(matches.length, 1);
        assert.equal(matches[0].part, row.part_no);
      }
    }
  }
  for (const m of materials) {
    for (const radius of radii) {
      const expected = coverage.families.flatMap(family => {
        const row = family.material_rows.find(r => {
          const source = r.cutting_source;
          const table = [...cutting.series_A.tables, ...cutting.series_C.tables]
            .find(t => t.source.section === source.section && t.source.printed_page === source.printed_page);
          const item = table.rows.find(entry => entry.source_row === source.source_row);
          return item.sample_code_JIS === m.sample;
        });
        return row?.matching_physical_inserts.some(i => i.Re_mm === radius)
          ? family.holder_records.map(h => h.part_no) : [];
      });
      assert.deepEqual(parts(find({ material: m.id, radius })), expected.sort(), m.id + ' R' + radius);
    }
  }
});

test('Node 與網頁都載入 CuttingData 正式來源，缺檔時回報來源', async () => {
  assert.deepEqual(await load(), catalog);
  const window = {};
  const files = new Map([
    ['/CuttingData/PowerMill/product-data.json', product],
    ['/CuttingData/PowerMill/cutting-data.json', cutting],
    ['/CuttingData/PowerMill/recommendation-coverage.json', coverage]
  ]);
  const context = { window, fetch: async url => ({ ok: files.has(url), status: 404, json: () => files.get(url) }) };
  vm.runInNewContext(fs.readFileSync(path.join(directory, 'catalog.js'), 'utf8'), context);
  const loaded = await window.MillCatalog.load();
  assert.equal(loaded.holders.length, 46);
  assert.equal(loaded.materials.length, 8);
  files.delete('/CuttingData/PowerMill/cutting-data.json');
  await assert.rejects(window.MillCatalog.load(), /cutting-data.*404/);
});
