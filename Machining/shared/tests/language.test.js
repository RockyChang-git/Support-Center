/* 直接載入共用頁首和正式字典，避免在測試中複製語系切換規則。 */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '../../..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const families = vm.runInNewContext(read('nine9/js/products-data.js') + '\nPRODUCT_FAMILIES');
const languages = ['en', 'zh-TW', 'ja'];

function dictionary(lang, files = []) {
  const ctx = vm.createContext({ window: { NINE9_I18N: { language: lang } }, document: { addEventListener() {} } });
  for (const name of ['common', ...files]) {
    const file = 'Machining/shared/i18n/' + name + '.js';
    vm.runInContext(read(file), ctx, { filename: file });
  }
  return ctx.window.NINE9_I18N.translate;
}

test('共用頁首的地球按鈕連到可識別的英、繁中、日文選單', () => {
  const html = read('header/header.html');
  const trigger = html.match(/<button\b[^>]*id="siteLanguageButton"[\s\S]*?<\/button>/)?.[0];
  assert.ok(trigger);
  assert.match(trigger, /aria-expanded="false"/);
  assert.match(trigger, /aria-controls="siteLanguageMenu"/);
  assert.match(trigger, /aria-label="[^"]+"/);
  assert.match(trigger, /<span class="language-globe" aria-hidden="true"><\/span>/);
  assert.match(read('header/header.css'), /\.language-globe\s*\{[^}]*mask:\s*url\(["']data:image\/svg\+xml,/);
  const options = [...html.matchAll(/<button\b[^>]*data-language="([^"]+)"[^>]*>([^<]+)<\/button>/g)];
  assert.match(html, /id="siteLanguageMenu"[^>]*\bhidden\b/);
  assert.deepEqual(options.map(m => [m[1], m[2].trim()]), [
    ['en', 'English'], ['zh-TW', '繁體中文'], ['ja', '日本語']
  ]);
  assert.equal(options.filter(m => m[0].includes('aria-pressed="true"')).length, 1);
});

test('總覽和 12 個分類依序載入頁首語系、共用字典及對應的加工字典', () => {
  const source = 'https://site.test/nine9/products.html';
  const pages = [new URL(source), ...families.map(item => new URL(item.href, source))];
  for (const page of pages) {
    const html = read(page.pathname);
    const scripts = [...html.matchAll(/<script\b[^>]*\bsrc="([^"]+)"/g)]
      .map(match => new URL(match[1], page).pathname);
    const expected = ['/header/language.js', '/Machining/shared/i18n/common.js'];
    if (page.href !== source) {
      const folder = page.pathname.split('/')[2];
      const name = ['Spotting', 'Drilling', 'Engraving'].includes(folder) ? 'precision'
        : ['Milling', 'Chamfering_Corner_Radii', 'Deburring'].includes(folder) ? 'edges' : 'verified';
      expected.push('/Machining/shared/i18n/' + name + '.js');
      // 點鑽、雕刻等入口各有獨立頁名，直接測試實際 HTML，不假設頁籤都套用同一句樣板。
      const title = html.match(/<title\b[^>]*>([^<]+)<\/title>/i)?.[1].replaceAll('&amp;', '&');
      assert.ok(title, folder);
      const translated = languages.map(lang => dictionary(lang, [name])(title));
      assert.equal(new Set(translated).size, 3, folder);
      assert.doesNotMatch(translated[0], /[\u3040-\u30ff\u3400-\u9fff]/, folder);
    }
    assert.deepEqual(scripts.filter(file => expected.includes(file)), expected, page.pathname);
    for (const file of expected) assert.ok(fs.existsSync(path.join(root, file)), file);
  }
});

test('切削資料入口和鑽孔型錄說明的頁名與主標題均提供三語', () => {
  for (const [file, scripts] of [['CuttingData/index.html', []], ['Machining/Drilling/catalog-notes.html', ['precision']]]) {
    const html = read(file);
    for (const name of ['common', ...scripts]) assert.ok(html.includes('shared/i18n/' + name + '.js'), file);
    for (const tag of ['title', 'h1']) {
      const title = html.match(new RegExp('<' + tag + '[^>]*>([^<]+)<'))[1].replaceAll('&amp;', '&');
      const localized = languages.map(lang => dictionary(lang, scripts)(title));
      assert.equal(localized[0], title);
      assert.equal(new Set(localized).size, 3, file + ' ' + title);
    }
  }
});

test('網址指定的語系優先於儲存偏好，語系連結保留料號、選型條件及錨點', () => {
  for (const language of languages) {
    const location = new URL('https://site.test/Machining/Turning/index.html?lang=' + language);
    const window = {};
    const localStorage = { getItem: () => language === 'ja' ? 'en' : 'ja' };
    const document = { readyState: 'loading', addEventListener() {} };
    vm.runInNewContext(read('header/language.js'), { window, document, location, localStorage, URL });
    const api = window.NINE9_I18N;
    assert.equal(api.language, language);
    const detail = new URL(api.withLanguage('/CuttingData/product.html?product=nine-swiss-turning&tool=C530022&row=0#setup'));
    assert.equal(detail.searchParams.get('lang'), language);
    assert.equal(detail.searchParams.get('product'), 'nine-swiss-turning');
    assert.equal(detail.searchParams.get('tool'), 'C530022');
    assert.equal(detail.searchParams.get('row'), '0');
    assert.equal(detail.hash, '#setup');
    const external = 'https://example.org/catalog.pdf#page=6';
    assert.equal(api.withLanguage(external), external);
  }
});

test('12 個分類的標題、View 按鈕及頁籤名稱均套用相同語系', () => {
  assert.equal(families.length, 12);
  for (const lang of languages) {
    const translate = dictionary(lang);
    const titles = new Set();
    for (const { title } of families) {
      const result = translate(title);
      if (lang === 'en') assert.equal(result, title);
      else assert.match(result, /[\u3040-\u30ff\u3400-\u9fff]/, title);
      titles.add(result);
      const action = lang === 'en' ? 'View ' + title : lang === 'ja' ? result + 'を見る' : '查看' + result;
      assert.equal(translate('View ' + title), action);
      const suffix = lang === 'en' ? ' | Find a Tool' : lang === 'ja' ? '｜工具選定' : '｜刀具選型';
      assert.equal(translate(title + ' | Find a Tool'), result + suffix);
    }
    assert.equal(titles.size, 12);
  }
});

test('動態數量支援零、單數、複數與分類編號', () => {
  const strings = ['APPLICATION 01', '12 machining applications', '0 product families listed',
    '1 product family listed', '2 product families match', '1 listed setup', '18 listed setups'];
  for (const lang of languages) {
    const translate = dictionary(lang);
    for (const original of strings) {
      const result = translate(original);
      assert.equal(result.match(/\d+/)?.[0], original.match(/\d+/)[0]);
      if (lang === 'en') assert.equal(result, original);
      else assert.doesNotMatch(result, /[A-Za-z]/, original);
    }
  }
});

test('重複切換語言時維持原選項值，並可翻譯重新產生的結果', () => {
  // 模擬未指定 value 的原生 option，值原本跟隨顯示文字，翻譯前必須固定。
  const text = { isConnected: true, nodeType: 3, nodeValue: 'Internal thread' };
  let value;
  text.parentElement = {
    tagName: 'OPTION', closest: () => null, hasAttribute: () => value !== undefined,
    get value() { return value ?? text.nodeValue; }, set value(next) { value = next; }
  };
  const count = { isConnected: true, nodeType: 3, nodeValue: '1 listed setup' };
  const api = { language: 'zh-TW' }, events = {};
  let changed;
  class MutationObserver {
    constructor(callback) { changed = callback; }
    observe() {}
  }
  const ctx = vm.createContext({
    window: { NINE9_I18N: api }, Node: { TEXT_NODE: 3, ELEMENT_NODE: 1 }, MutationObserver,
    document: {
      documentElement: {}, querySelectorAll: () => [text, count],
      addEventListener: (name, fn) => { events[name] = fn; }
    }
  });
  for (const name of ['common', 'verified']) vm.runInContext(read('Machining/shared/i18n/' + name + '.js'), ctx);
  events.DOMContentLoaded();
  for (const [lang, expected] of [['zh-TW', '內螺紋'], ['ja', 'めねじ'], ['en', 'Internal thread']]) {
    api.language = lang;
    events['nine9:languagechange']();
    assert.equal(text.nodeValue, expected);
    assert.equal(text.parentElement.value, 'Internal thread');
    count.nodeValue = '18 listed setups';
    changed([{ type: 'characterData', target: count }]);
    assert.equal(count.nodeValue, api.translate('18 listed setups'));
  }
});

test('六類選型翻譯只處理介面文字，保留品牌、料號與型錄尺寸', () => {
  const examples = [
    ['Lathe operation', 'DM12-SVJBR-0625-11 · VBGT110304 · DM12-1216R-85H'],
    ['Nut thread', '00-99816-10A06-32L · 16-51A101'],
    ['Pilot diameter d1', 'I9MT08T1R0100-NC5074 · IC08 · Ø1 mm'],
    ['Required boring depth', '00-99121-05 · Ø4.9–5.1 mm · L1 15 mm'],
    ['Coolant available', '99321-010-1320'],
    ['Thread application', 'MF 6 × 0.75 · R06005-05006']
  ];
  for (const lang of languages) {
    const translate = dictionary(lang, ['verified']);
    for (const [label, code] of examples) {
      assert.equal(translate(code), code);
      if (lang === 'en') assert.equal(translate(label), label);
      else assert.match(translate(label), /[\u3040-\u30ff\u3400-\u9fff]/, label);
    }
    assert.equal(translate('DL06-0500W-070L-CC03'), 'DL06-0500W-070L-CC03');
    assert.match(translate('99321-010-1320 · cutter Ø11 mm'), /^99321-010-1320 · .+Ø11 mm$/);
    assert.match(translate('MCC · MF · Metric fine · internal'), /^MCC · MF · /);
    const error = translate('Choose a listed option for DM12 insert. Choose a listed option for DL catalog Ød.');
    assert.match(error, /DM12.*DL.*Ød/);
    if (lang !== 'en') assert.doesNotMatch(error, /listed option/);
  }
});
