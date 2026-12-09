/* 搪孔分類接到既有工具：驗證分享設定不遺失，並確認工具仍只有 Cutting Data 一份來源。 */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '../../..');
const toolFile = path.join(root, 'CuttingData/NineBore/index.html');
const entryFile = path.join(root, 'Machining/Boring/index.html');
const entry = fs.readFileSync(entryFile, 'utf8');
const tool = fs.readFileSync(toolFile, 'utf8');

test('legacy detailed boring shares preserve all job, language and anchor parameters', () => {
  const script = fs.readFileSync(path.join(root, 'Machining/shared/finder.js'), 'utf8');
  const catalog = require('../../../Machining/shared/finder-catalog.js');
  const cases = [
    ['?diameter=8&depth=12&material=Non-ferrous+metal&holderId=00-99146-BT40H&insertId=CCGT040102%7CNC9036&condition=Regular+cutting&vc=200&feed=0.07&bar=00-99146-0800S&values=median', ''],
    ['?lang=zh-TW&diameter=10&toleranceUpper=%2B0.05&toleranceLower=-0.02', '#setupTitle']
  ];
  for (const [search, hash] of cases) {
    let destination;
    vm.runInNewContext(script, {FINDER_CATALOG:catalog,URLSearchParams,document:{body:{dataset:{finder:'boring'}}},matchMedia:()=>({}),location:{search, hash, replace(value) { destination = new URL(value, 'https://example.test/Machining/Boring/index.html'); }}});
    assert.equal(destination.pathname, '/CuttingData/NineBore/index.html');
    assert.equal(destination.search, search);
    assert.equal(destination.hash, hash);
  }
});

test('Boring offers initial filters while the detailed tool and other boring product remain reachable', () => {
  assert.match(entry, /data-finder="boring"/);
  assert.match(entry, /id="filterForm"/);
  assert.match(entry, /shared\/finder\.js/);
  assert.match(tool, /href="\.\.\/\.\.\/Products\/NineSwissBoring\/index\.html"/);
  assert.ok(fs.existsSync(path.join(root, 'Products/NineSwissBoring/index.html')));
  assert.doesNotMatch(entry, /location\.replace/);
});

test('the shared tool keeps its local resources and product catalog available', () => {
  for (const match of tool.matchAll(/(?:href|src)="([^"?#]+)(?:[?#][^"]*)?"/g)) {
    if (/^(?:https?:|\/\/)/.test(match[1])) continue;
    const resolved = path.resolve(path.dirname(toolFile), decodeURIComponent(match[1]));
    assert.ok(fs.existsSync(resolved), match[1]);
  }
  for (const resource of ['data/product-inventory.json', 'data/clamping-data.json', 'data/cutting-data.json', 'confirmed-specs.json', 'assets/line-drawings/manifest.json']) {
    assert.ok(fs.existsSync(path.resolve(path.dirname(toolFile), resource)), resource);
  }
});
