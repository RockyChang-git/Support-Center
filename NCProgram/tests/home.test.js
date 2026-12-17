// 用意：用正式入口驗證各工具的路徑，以及切換語系後的文字與連結。
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '../..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const home = read('NCProgram/index.html');
const entry = 'https://site.test/NCProgram/index.html';

test('五個 NC 工具入口可由靜態首頁直接進入，所有站內資源均使用正式路徑', () => {
  assert.doesNotMatch(home, /noindex|測試資料/);
  const tools = [...home.matchAll(/<a\b[^>]*class="[^"]*\bprogram-card\b[^"]*"[^>]*href="([^"]+)"/g)];
  assert.deepEqual(tools.map(m => m[1]).sort(), [
    './Engraving_Beta/index.html', './NC_Helix/index.html', './NC_Helix_V2/index.html',
    './Thread_Milling/index.html', './Thread_Milling_V2/index.html'
  ]);
  for (const [, href] of home.matchAll(/(?:src|href)="([^"]+)"/g)) {
    const url = new URL(href, entry);
    if (url.origin !== new URL(entry).origin || href.startsWith('#')) continue;
    assert.ok(fs.existsSync(path.join(root, decodeURIComponent(url.pathname))), href);
  }
});

test('螺旋鑽孔版本名稱與入口相符，V2.0 Beta 的程式、模型及授權可獨立部署', () => {
  const links = [...home.matchAll(/<a\b[^>]*href="\.\/(NC_Helix(?:_V2)?)\/index\.html"[^>]*>([\s\S]*?)<\/a>/g)];
  // 入口順序和鍵盤焦點順序一致，左邊主按鈕永遠先連 V1.0。
  assert.deepEqual(links.map(link => link[1]), ['NC_Helix', 'NC_Helix_V2']);
  assert.match(home, /class="program-card simulator" href="\.\/NC_Helix\/index\.html" aria-labelledby="helix-title helix-v1"/);
  assert.match(home, /class="program-card classic" href="\.\/NC_Helix_V2\/index\.html" aria-labelledby="helix-title helix-v2"/);
  for (const [, folder, body] of links) {
    const text = body.replace(/<[^>]*>/g, '').trim().replace(/\s+/g, ' ');
    assert.equal(text, folder === 'NC_Helix' ? 'NC Helix Drill V1.0' : 'NC Helix Drill V2.0 Beta');
  }
  const beta = read('NCProgram/NC_Helix_V2/index.html');
  assert.match(beta, /<h1>[^<]*NC Helix Drill[^<]*<span[^>]*>V2\.0 Beta<\/span>/);
  assert.doesNotMatch(beta, /測試資料|nc-helix-studio|nc-helix-program|gcode-simulator/);
  for (const [, href] of beta.matchAll(/(?:src|href)="([^"]+)"/g)) {
    const url = new URL(href, new URL('./NC_Helix_V2/index.html', entry));
    if (url.origin !== new URL(entry).origin || href.startsWith('#')) continue;
    assert.ok(fs.existsSync(path.join(root, decodeURIComponent(url.pathname))), href);
  }
  assert.match(read('NCProgram/NC_Helix_V2/vendor/cnc-gcode-tools/LICENSE.txt'), /MIT License/);
  const parts = [...read('NCProgram/NC_Helix_V2/cad-loader.js').matchAll(/'(9932[13]-\d{3}-\d{4})'/g)];
  assert.equal(new Set(parts.map(match => match[1])).size, 11);
  for (const [, part] of parts) {
    const model = fs.readFileSync(path.join(root, 'NCProgram/NC_Helix_V2/models', part + '.bin'));
    assert.equal(model.toString('ascii', 0, 4), 'N9C1', part);
    assert.equal(model.length, 12 + model.readUInt32LE(4)*20 + model.readUInt32LE(8)*2, part);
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
