// 用意：用正式入口驗證四個工具的路徑，以及切換語系後的文字與連結。
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '../..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const home = read('NCProgram/index.html');
const entry = 'https://site.test/NCProgram/index.html';

test('四個 NC 工具可由靜態首頁直接進入，所有站內資源均使用正式路徑', () => {
  assert.doesNotMatch(home, /noindex|測試資料/);
  const tools = [...home.matchAll(/<a\b[^>]*class="[^"]*\bprogram-card\b[^"]*"[^>]*href="([^"]+)"/g)];
  assert.deepEqual(tools.map(m => m[1]).sort(), [
    './Engraving_Beta/index.html', './NC_Helix/index.html',
    './Thread_Milling/index.html', './Thread_Milling_V2/index.html'
  ]);
  for (const [, href] of home.matchAll(/(?:src|href)="([^"]+)"/g)) {
    const url = new URL(href, entry);
    if (url.origin !== new URL(entry).origin || href.startsWith('#')) continue;
    assert.ok(fs.existsSync(path.join(root, decodeURIComponent(url.pathname))), href);
  }
});

test('三語網址分別載入對應文案和站內連結，減少動態效果時預設暫停', () => {
  // 用意：只提供首頁用到的節點，直接執行共用語系及入口腳本。
  const fields = [...home.matchAll(/data-key="([^"]+)"/g)].map(([, key]) => ({ dataset: { key } }));
  const links = [...home.matchAll(/<a\s[^>]*href="([^"]+)"/g)].map(([, href]) => ({ href: new URL(href, entry).href }));
  const paths = links.map(link => new URL(link.href).pathname);
  const motion = { addEventListener() {}, setAttribute() {}, querySelector() { return this; } };
  const main = {
    querySelector: selector => selector === '.motion' ? motion : { classList: { toggle() {} } },
    querySelectorAll: selector => selector === '[data-key]' ? fields : links
  };
  const originalDescription = home.match(/name="description" content="([^"]+)"/)[1];
  const meta = {};
  const document = {
    readyState: 'loading', documentElement: {},
    querySelector: selector => selector === '.nc-portal' ? main : meta,
    addEventListener() {}
  };
  const window = { matchMedia: () => ({ matches: true, addEventListener() {} }) };
  for (const [lang, htmlLang, heading, play] of [
    ['zh-TW', 'zh-Hant', 'NC 程式工具', '播放螺紋示意動畫'],
    ['en', 'en', 'NC Programming', 'Play thread animation'],
    ['ja', 'ja', 'NCプログラム作成', 'ねじのアニメーションを再生']
  ]) {
    meta.content = originalDescription;
    const location = new URL(entry + '?lang=' + lang);
    vm.runInNewContext(read('header/language.js'), { document, window, location, URL });
    vm.runInNewContext(read('NCProgram/scripts/programs.js'), { document, window });
    assert.equal(document.documentElement.lang, htmlLang);
    assert.equal(document.title, heading + ' | Nine9 Support Center');
    assert.equal(meta.content === originalDescription, lang === 'en');
    assert.equal(motion.title, play);
    for (const field of fields) assert.ok(field.textContent?.trim(), field.dataset.key);
    links.forEach(({href}, i) => {
      assert.equal(new URL(href).pathname, paths[i]);
      assert.equal(new URL(href).searchParams.get('lang'), lang);
    });
  }
});
