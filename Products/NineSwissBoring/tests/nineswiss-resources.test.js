'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const vm = require('node:vm');
const root = path.resolve(__dirname, '../../..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');

// 只讀入正式清單，略過瀏覽器初始化及頁面繪製。
function data(file, name) {
  return vm.runInNewContext(read(file) + '\n' + name, {
    document: { addEventListener() {} }, console: { log() {} }
  });
}

test('Both NineSwiss families appear exclusively under Turning in the shared resource lists', () => {
  const groups = data('js/data/product-categories.js', 'PRODUCT_CATEGORIES');
  const products = groups.flatMap(group => group.products.map(p => ({ ...p, category: group.title })));
  const faq = data('TechnicalFAQ/technical-faq.js', 'FAQ_PRODUCTS');
  const videos = data('ProductVideos/product-videos.js', 'PRODUCT_VIDEO_ITEMS');
  for (const list of [products, faq, videos]) {
    for (const family of ['NineSwissBoring', 'NineSwissTurning']) {
      const entries = list.filter(item => item.href.includes('/' + family + '/'));
      assert.equal(entries.length, 1);
      assert.equal(entries[0].category, 'Turning');
      assert.match(entries[0].image, /\/turning\.png$/);
    }
  }
});

test('DL questions, holder examples and finder link refer to the actual lathe catalog', () => {
  const page = data('Products/NineSwissBoring/product-data.js', 'PRODUCT_PAGE_DATA');
  const window = { NINE9_CATALOG_PRODUCTS: [] };
  vm.runInNewContext(read('CuttingData/Catalog/nineswiss.js'), { window });
  const dl = window.NINE9_CATALOG_PRODUCTS.find(item => item.id === 'nine-swiss-boring');
  const answers = page.faqs.map(item => item.answer).join('\n');
  assert.doesNotMatch(JSON.stringify(page.faqs), /991\d\d|NineBore|C2D0183A|N9MT11T308LA/);
  assert.match(answers, /車床/);
  const example = dl.rows.filter(row => answers.includes(row.bar.split('（')[0]));
  assert.equal(example.length, 2);
  for (const row of example) assert.ok(answers.includes(row.holder.split('（')[0]));
  assert.ok(page.downloads.some(item => item.href === dl.sources[0].url));
  assert.ok(page.downloads.some(item => item.href === '../../Machining/Turning/index.html?application=boring'));
});

test('DM12 resource links and FAQ examples match the lathe turning and parting catalog', () => {
  const page = data('Products/NineSwissTurning/product-data.js', 'PRODUCT_PAGE_DATA');
  const window = { NINE9_CATALOG_PRODUCTS: [] };
  vm.runInNewContext(read('CuttingData/Catalog/nineswiss.js'), { window });
  const dm = window.NINE9_CATALOG_PRODUCTS.find(item => item.id === 'nine-swiss-turning');
  const faq = page.faqs.map(item => item.question + '\n' + item.answer).join('\n');
  assert.doesNotMatch(faq, /placeholder|knowledge base|knowledge-base/i);
  assert.match(faq, /車床/);
  const names = part => part.split('（')[0];
  const holders = new Map(dm.rows.map(row => [row.shank, names(row.holder)]));
  for (const [shank, model] of holders) assert.ok(faq.includes(shank + ' 對應 ' + model));
  const examples = new Map(dm.rows.filter(row => faq.includes(row.insert)).map(row => [row.insert, names(row.head)]));
  assert.equal(examples.size, 4);
  for (const [insert, head] of examples) {
    assert.ok(page.faqs.some(item => item.answer.includes(insert) && (item.question + item.answer).includes(head)));
  }
  assert.ok(page.downloads.some(item => item.href === dm.sources[0].url));
  assert.ok(page.downloads.some(item => item.href === '../../Machining/Turning/index.html?product=nine-swiss-turning'));
  assert.equal(page.programming.href, '');
});

test('The FAQ generator leaves the independently maintained NineSwiss resource pages untouched', () => {
  // 完全隔離磁碟讀寫，模擬只有兩個 NineSwiss 產品資料夾的情形。
  const files = {
    readdirSync: () => ['NineSwissBoring', 'NineSwissTurning'].map(name => ({ name, isDirectory: () => true })),
    existsSync: () => true,
    readFileSync: () => assert.fail('NineSwiss must not load the general boring knowledge base'),
    writeFileSync: () => assert.fail('NineSwiss product data must not be overwritten')
  };
  vm.runInNewContext(read('tools/generate-product-faqs.js'), {
    __dirname: path.join(root, 'tools'),
    require: name => ({ fs: files, path })[name],
    console: { table() {} }
  });
});
