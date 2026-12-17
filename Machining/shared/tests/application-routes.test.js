/* 直接執行正式總覽與 Cutting Data 的卡片產生器，核對分類入口與產品詳頁。 */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '../../..');
const origin = 'https://support.example';
const overview = origin + '/nine9/products.html';
const cutting = origin + '/CuttingData/index.html';

function read(file) {
  const source = fs.readFileSync(path.join(root, file), 'utf8');
  assert.doesNotMatch(source, /測試資料|%E6%B8%AC%E8%A9%A6%E8%B3%87%E6%96%99|milling-finder\/|pending-cutting-tools\//i, file);
  return source;
}

function target(href, base) {
  const url = new URL(href.replaceAll('&amp;', '&'), base);
  assert.equal(url.origin, origin);
  const file = decodeURIComponent(url.pathname).slice(1);
  assert.ok(fs.statSync(path.join(root, file)).isFile(), file);
  return url;
}

// 只模擬卡片容器，使用頁面實際產出的連結，避免在測試裡再實作一次網址規則。
function render(files, id, call) {
  const grid = {};
  const document = { addEventListener() {}, getElementById: key => key === id ? grid : null };
  const records = vm.runInNewContext(files.map(read).join('\n') + '\n' + call, { document });
  return { records: Array.from(records), html: grid.innerHTML };
}
const families = render(['nine9/js/products-data.js', 'nine9/js/products-render.js'],
  'productsGrid', 'renderProductsCards(); PRODUCT_FAMILIES;');
const cards = render(['CuttingData/cutting-data.js'],
  'cuttingProductGrid', 'renderProductCards(); CUTTING_DATA_PRODUCTS;');
const byFolder = new Map(families.records.map(f => [target(f.href, overview).pathname.split('/')[2], f]));
const cardUrls = new Map([...cards.html.matchAll(/<a\s+href="([^"]+)"[^>]*data-product-id="([^"]+)"/g)]
  .map(([, href, id]) => [id, target(href, cutting)]));

test('12 個 View 入口都開啟獨立的加工初篩', () => {
  const views = [...families.html.matchAll(/<a class="product-family-cta" href="([^"]+)">\s*View /g)];
  assert.equal(views.length, 12);
  assert.equal(byFolder.size, 12);
  for (const [i, [, href]] of views.entries()) {
    const url = target(href, overview);
    assert.equal(url.href, target(families.records[i].href, overview).href);
    assert.match(url.pathname, /^\/Machining\/[^/]+\/index\.html$/);
    const html = read(url.pathname);
    assert.match(html, /id="(?:filterForm|jobForm)"/, href);
    target(families.records[i].image, overview);
  }
});

test('產品總覽的 22 個不同產品均與 Cutting Data 實際卡片目的頁一致', () => {
  // ACE、NC 共用點鑽與倒角工具，另保留雕刻分類下 NC 的產品資源入口。
  const identity = url => url.pathname + (url.searchParams.get('product') || '');
  const ids = new Map([...cardUrls].map(([id, url]) => [identity(url), id]));
  assert.equal(cards.records.length, 22);
  assert.equal(ids.size, 22);
  for (const item of cards.records) {
    const url = cardUrls.get(item.id);
    assert.match(url.pathname, /^\/CuttingData\//);
    if (item.catalog) assert.equal(url.searchParams.get('product'), item.id);
    target(item.image, cutting);
    read(url.pathname);
  }
  const listed = new Set();
  for (const [folder, family] of byFolder) {
    for (const item of family.products) {
      const url = target(item.href, overview);
      if (folder === 'Engraving' && url.pathname === '/Products/NCSpotDrill/index.html') continue;
      const id = ids.get(identity(url));
      assert.ok(id, item.href);
      if (['ace-spot-drill', 'micro-spot-drill', 'nc-spot-drill'].includes(id)) {
        assert.equal(url.searchParams.get('operation'), folder === 'Spotting' ? 'spotting' : 'chamfering');
      }
      listed.add(id);
    }
  }
  assert.deepEqual(listed, new Set(cardUrls.keys()));
});

test('正式頁面的本機指令碼和樣式皆可直接載入，沒有測試區依賴', () => {
  const pages = new Set([new URL(overview).pathname, new URL(cutting).pathname,
    ...families.records.map(f => target(f.href, overview).pathname),
    ...Array.from(cardUrls.values(), url => url.pathname)]);
  const assets = new Set();
  for (const page of pages) {
    for (const [, href] of read(page).matchAll(/<(?:script|link)\b[^>]*?\b(?:src|href)="([^"]+)"/gi)) {
      if (/^(?:https?:|\/\/|data:)/.test(href)) continue;
      const url = target(href, origin + page);
      if (/\.(js|css)$/i.test(url.pathname)) assets.add(url.pathname);
    }
  }
  for (const file of assets) read(file);
});

test('每種型錄可單獨啟動詳頁，產品、原料號和返回初篩的分類正確', async () => {
  const counts = { 'chamfer-mill':13, 'corner-rounding-rc':134, 'corner-rounding-r':25,
    'nc-deburring':6, 'mcc-deburring':14, 'nine-swiss-turning':18, 'nine-swiss-boring':18, 'ergo-er':22 };
  const items = cards.records.filter(item => item.catalog);
  assert.equal(items.length, Object.keys(counts).length);
  for (const item of items) {
    // 每個產品都建立空白 window，避免另一組型錄預先建立的陣列掩蓋載入錯誤。
    const url = cardUrls.get(item.id);
    const elements = { 'tool-host': { setAttribute() {} }, finderLink: {}, finderDivider: {} };
    const context = vm.createContext({ window: {}, location: url, URLSearchParams });
    let selection;
    context.document = {
      body: { dataset: {} }, createElement: () => ({}), getElementById: id => elements[id],
      head: { append(script) {
        const file = target(script.src, url).pathname;
        vm.runInContext(read(file), context, { filename: file });
        if (file.endsWith('-view.js')) {
          assert.equal(typeof context.window.renderCatalogTool, 'function');
          context.window.renderCatalogTool = (_, data) => { selection = data; };
        }
        script.onload();
      } }
    };
    vm.runInContext(read('CuttingData/Catalog/entry.js'), context);
    await context.window.NINE9_CATALOG.open(item);
    assert.equal(selection.mode, 'detail');
    assert.equal(selection.product.id, item.id);
    assert.equal(selection.product.rows.length, counts[item.id]);
    assert.equal(target(selection.detailUrl(item.id), url).href, url.href);
    const family = families.records.find(f => f.products.some(p => target(p.href, overview).href === url.href));
    assert.equal(target(selection.finderUrl(item.id), url).pathname, target(family.href, overview).pathname);
  }
});

test('NineSwiss DM 和 DL 僅屬車床 Turning，一般 Boring 只提供 NineBore', () => {
  const ids = ['nine-swiss-turning', 'nine-swiss-boring'];
  const config = require('../finder-catalog.js').categories;
  assert.deepEqual(new Set(config.turning.products), new Set(ids));
  assert.equal(config.boring.product, 'nine-bore');
  assert.throws(() => require('../swiss-er-adapter.js').create('boring', []), /Unknown/);
  assert.doesNotMatch(read('Machining/Boring/index.html'), /NineSwiss|nine-swiss/i);
  assert.deepEqual(Array.from(byFolder.get('Boring').products, p => target(p.href, overview).pathname),
    ['/CuttingData/NineBore/index.html']);
  for (const id of ids) {
    const folders = [...byFolder].filter(([, f]) =>
      f.products.some(p => target(p.href, overview).searchParams.get('product') === id));
    assert.deepEqual(folders.map(([key]) => key), ['Turning']);
    assert.match(cards.records.find(p => p.id === id).category, /Turning/i);
  }
});
