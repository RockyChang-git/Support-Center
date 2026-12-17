/* 從正式清單載入每一張產品卡的目的頁及字典，避免複製一份測試專用產品對照表。 */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const vm = require('node:vm');
const root = path.resolve(__dirname, '../..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const base = new URL('https://example.test/CuttingData/index.html');
const products = vm.runInNewContext(read('CuttingData/cutting-data.js') + '\nCUTTING_DATA_PRODUCTS', {
  document: {addEventListener() {}}
});

function pageFor(product) {
  return new URL(product.catalog ? './product.html?product=' + product.id : product.catalogHref || product.href, base);
}
function load(page) {
  const html = read(page.pathname);
  const scripts = [...html.matchAll(/<script\b[^>]*src="([^"]+)"/g)]
    .map(match => new URL(match[1], page).pathname)
    .filter(url => /\/(header\/language|i18n\/[^/]+)\.js$/.test(url));
  assert.deepEqual(scripts.slice(0,2), ['/header/language.js','/Machining/shared/i18n/common.js'],page.pathname);
  assert.ok(scripts.at(-1).startsWith('/CuttingData/i18n/'),page.pathname);
  const api = {language:'en'};
  const ctx = vm.createContext({window:{NINE9_I18N:api}, document:{addEventListener() {}},location:page});
  for (const file of scripts.slice(1)) vm.runInContext(read(file),ctx,{filename:file});
  return {api,html};
}
test('切削清單的 22 個入口都載入對應產品的字典，標題支援多語切換且料號不變', () => {
  assert.equal(products.length,22);
  const pages = new Map();
  for (const product of products) {
    const page = pageFor(product);
    if (!pages.has(page.pathname)) pages.set(page.pathname,load(page));
    const {api,html} = pages.get(page.pathname);
    const title = product.catalog ? product.name + ' | Cutting Data' : html.match(/<title[^>]*>([^<]+)<\/title>/i)[1];
    const results = {};
    for (const code of ['en','zh-TW','ja']) {
      api.language = code;
      results[code] = api.translate(title);
      if (product.catalog && code !== 'en') assert.notEqual(api.translate(product.summary),product.summary);
      for (const id of ['00-99802-BC16-16A06','N9MT0802','DL06-0500W-070L-CC03','Ø8.8 mm','NC2032']) {
        assert.equal(api.translate(id),id,product.id);
      }
    }
    assert.doesNotMatch(results.en,/[\u3040-\u30ff\u3400-\u9fff]/,product.id);
    assert.match(results.ja,/[\u3040-\u30ff\u3400-\u9fff]/,product.id);
    // 原生雙語工具以內建字典處理中英頁名，日文由共用選單載入。
    if (!['super-drill','super-power-drill','nine-bore'].includes(product.id)) {
      assert.match(results['zh-TW'],/[\u3400-\u9fff]/,product.id);
      assert.equal(new Set(Object.values(results)).size,3,product.id);
    }
  }
});
test('銑削範例的進給降幅、斜坡角和硬度限制在翻譯後仍完整', () => {
  const {api} = load(pageFor(products.find(p=>p.id==='power-mill')));
  for (const code of ['zh-TW','ja']) {
    api.language = code;
    for (const source of [
      'Keep the ramp angle below 2.0°. The catalog specifies a 30% feed reduction for slotting. The ranges above are unadjusted.',
      'The catalog recommends Ae below 0.5 mm. This row applies only below 52 HRC.',
      'P · Low alloy steel · SCM440'
    ]) {
      const result = api.translate(source);
      assert.notEqual(result,source);
      assert.deepEqual(result.match(/[\d.]+(?:°|%)?|\bHRC\b/g)?.filter(x=>x!=='.'),
        source.match(/[\d.]+(?:°|%)?|\bHRC\b/g)?.filter(x=>x!=='.'));
    }
  }
});
test('型錄保留材料門檻、車刀配對和零筆結果，切回英文可還原原稿', () => {
  const {api} = load(new URL('product.html',base));
  for (const [source,required] of [
    ['Carbon steel, C > 0.3% · S50C, P5','C > 0.3% · S50C, P5'],
    ['Turning (Lathe) · Catalog match · DM12 · Parting · C500149 / C530021','C500149 / C530021'],
    ['Cut dia. 25 mm · Aluminum and copper','25 mm'],
    ['Insert & holder setup · 0 inserts','0'],
    ['The hole chart applies only to the 0.1C lookup. Hole diameter and workpiece C have not been used to approve a fit.','0.1C']
  ]) {
    for (const code of ['ja','zh-TW','en']) {
      api.language = code;
      const result = api.translate(source);
      assert.ok(result.includes(required));
      if (code==='en') assert.equal(result,source);
      else assert.doesNotMatch(result,/Carbon steel|Turning|Parting|inserts|Hole diameter|hole chart|Cut dia|Aluminum/);
    }
  }
});
test('原廠回覆保持原文，欄位提示可隨語言切換', () => {
  const events = {}, api = {language:'ja'};
  const reply = {isConnected:true,nodeType:3,nodeValue:'Cutting Data'};
  const values = {'data-placeholder':'Cutting Data'};
  const input = {
    isConnected:true,nodeType:1,childNodes:[reply],
    matches:selector=>selector==='[contenteditable="true"]',
    closest:selector=>selector.includes('[contenteditable="true"]')?input:null,
    hasAttribute:name=>Object.hasOwn(values,name),getAttribute:name=>values[name],
    setAttribute:(name,value)=>{values[name]=value;}
  };
  reply.parentElement = input;
  let rendered;
  class MutationObserver {constructor(fn){rendered=fn;} observe(){}}
  const document = {
    documentElement:{},querySelectorAll:()=>[input],
    addEventListener(name,fn){events[name]=fn;}
  };
  const ctx = vm.createContext({window:{NINE9_I18N:api},document,Node:{TEXT_NODE:3,ELEMENT_NODE:1},MutationObserver});
  vm.runInContext(read('Machining/shared/i18n/common.js'),ctx);
  events.DOMContentLoaded();
  for (const [lang,label] of [['ja','切削データ'],['zh-TW','切削資料'],['en','Cutting Data']]) {
    api.language=lang;
    events['nine9:languagechange']();
    rendered([{type:'characterData',target:reply}]);
    assert.equal(values['data-placeholder'],label);
    assert.equal(reply.nodeValue,'Cutting Data');
  }
});
test('動態更新的組合網址保留查詢、刀片與錨點，原連結與 PDF 不重複改寫', () => {
  const handlers = {};
  let onChange, writes = 0;
  const location = new URL('product.html?lang=ja',base);
  const target = new URL('product.html?product=nc-deburring&insert=01R4301#setup',base);
  const link = {
    isConnected:true, nodeType:1, childNodes:[], origin:target.origin, pathname:target.pathname,
    get href(){return target.href;}, set href(value){target.href=value; writes++;},
    matches: selector=>selector.startsWith('a['),hasAttribute:()=>false
  };
  const document = {
    readyState:'loading',documentElement:{},getElementById:()=>null,
    querySelectorAll:()=>[link],addEventListener(name,fn){handlers[name]=fn;}
  };
  class MutationObserver {constructor(callback){onChange=callback;} observe(){}}
  const ctx = vm.createContext({window:{},location,document,MutationObserver,URL,Node:{ELEMENT_NODE:1,TEXT_NODE:3}});
  for (const file of ['header/language.js','Machining/shared/i18n/common.js']) vm.runInContext(read(file),ctx);
  handlers.DOMContentLoaded();
  assert.equal(target.searchParams.get('lang'),'ja');
  assert.equal(target.searchParams.get('insert'),'01R4301');
  assert.equal(target.hash,'#setup');
  const edited = () => onChange([{type:'attributes',attributeName:'href',target:link}]);
  edited();
  assert.equal(writes,1);
  target.searchParams.delete('lang');
  target.searchParams.set('holder','CR07');
  edited();
  assert.equal(target.searchParams.get('lang'),'ja');
  assert.equal(target.searchParams.get('holder'),'CR07');
  link.pathname='/CuttingData/sources/catalog.pdf';
  edited();
  assert.equal(writes,2);
});
