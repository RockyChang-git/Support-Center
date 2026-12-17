/* 直接從加工初篩取得 36 筆型錄交接網址。此處驗證車削專屬的參數傳遞及失效條件；
 * 換算數值由共用 Nine9Cutting 的測試驗證。 */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const vm = require('node:vm');
const {create} = require('../../Machining/shared/swiss-er-adapter.js');
const read = file => fs.readFileSync(path.resolve(__dirname,'../..',file),'utf8');
const sources = [
  'Machining/shared/i18n/common.js','Machining/shared/i18n/edges.js','Machining/shared/i18n/verified.js',
  'CuttingData/i18n/catalog.js','CuttingData/Catalog/nineswiss.js','CuttingData/Catalog/turning-view.js'
].map(file=>new vm.Script(read(file),{filename:file}));

function page() {
  const api = {language:'en'};
  const calls = [];
  const window = {NINE9_I18N:api,Nine9Cutting:{mount(element,config){calls.push({element,config});}}};
  const ctx = vm.createContext({window,document:{addEventListener(){}}});
  for (const script of sources) script.runInContext(ctx);
  const products = window.NINE9_CATALOG_PRODUCTS;
  const adapter = create('turning',products);
  const find = fields => adapter.filter(fields).groups.flatMap(group=>group.setups);
  const nodes = new Map();
  // 只模擬產品層會呼叫的 DOM。每次換組都要掛載在乾淨的節點。
  function get(selector) {
    if (!nodes.has(selector)) nodes.set(selector,{
      events:{},focus(){},addEventListener(name,callback){this.events[name]=callback;},
      set innerHTML(html) {
        this.markup = html;
        if (selector === '#ns-conversion') nodes.delete('#ns-cutting');
      },
      get innerHTML() {return this.markup;}
    });
    return nodes.get(selector);
  }
  const host = {querySelector:get};
  const change = (name,value) => get('#ns-choices').events.change({target:{name,value}});
  async function render(href) {
    const query = new URL(href,'https://example.test').searchParams;
    const product = products.find(item=>item.id === query.get('product'));
    const link = (id,params)=>id+'?'+new URLSearchParams(params);
    await window.renderCatalogTool(host,{product,products,mode:'detail',query,detailUrl:link,finderUrl:link});
  }
  return {window,find,render,calls,get,change,host,api};
}

test('36 筆跨頁組合僅掛載限速必填的手動每轉進給換算，刀具尺寸不傳入 D',async()=>{
  const p = page();
  const setups = p.find({});
  assert.equal(setups.length,36);
  for (const {href} of setups) {
    const query = new URL(href,'https://example.test').searchParams;
    await p.render(href);
    const {element,config} = p.calls.at(-1);
    assert.equal(element,p.get('#ns-cutting'));
    assert.equal(config.turning,true);
    assert.equal(config.manual,true);
    assert.equal(config.requireLimit,true);
    assert.equal(config.feedUnit,'f');
    assert.deepEqual(Object.keys(config).sort(),['feedUnit','manual','note','requireLimit','source','turning']);
    for (const key of ['tool','holder','insert']) assert.ok(config.source.includes(query.get(key)));
    const markup = p.get('#ns-conversion').innerHTML;
    assert.match(markup,/mm\/rev/);
    assert.match(markup,/lowest approved speed limit/);
    if (query.get('op')==='bore') {
      assert.match(markup,/bore diameter at the cutting edge/);
      assert.match(config.note,/full insert code/);
    } else if (query.get('op')==='part') {
      assert.match(markup,/remaining diameter/);
      assert.match(markup,query.get('insert').endsWith('NC2032')?/>Steel</:/>Aluminum and copper</);
      assert.match(config.note,/center or tube breakthrough/);
    } else assert.match(markup,/outside diameter/);
  }
  assert.equal(p.calls.length,36);
});

test('變更刀頭、刀片、工法或刀座會重掛，轉速欄位與選型區彼此獨立',async()=>{
  const p = page();
  await p.render(p.find({application:'turning'})[0].href);
  const first = p.calls[0].element;
  p.change('tool','C560069');
  assert.match(p.calls.at(-1).config.source,/VCGT110304/);
  p.change('op','part');
  assert.match(p.calls.at(-1).config.source,/C500149/);
  assert.match(p.get('#ns-choices').innerHTML,/N9C1020N0002-NC2032 · Steel/);
  assert.match(p.get('#ns-choices').innerHTML,/N9C1020N0002-XP9001 · Aluminum and copper/);
  p.api.language = 'ja';
  assert.equal(p.api.translate('N9C1020N0002-XP9001 · Aluminum and copper'),'N9C1020N0002-XP9001 · アルミ・銅');
  p.api.language = 'zh-TW';
  assert.equal(p.api.translate('N9C1020N0002-NC2032 · Steel'),'N9C1020N0002-NC2032 · 鋼');
  p.change('insert','N9C1020N0002-XP9001');
  p.change('holder','C590120');
  assert.match(p.calls.at(-1).config.source,/XP9001 · C590120/);
  assert.equal(p.calls.length,5);
  assert.notEqual(first,p.calls.at(-1).element);
  assert.equal(new Set(p.calls.map(call=>call.element)).size,5);
  assert.doesNotMatch(p.get('#ns-choices').innerHTML,/ns-cutting/);
});

test('DL 座型更換先清空換算，明選新刀桿後維持機台柄徑及相符的刀桿與刀座',async()=>{
  const p=page();
  await p.render(p.find({application:'boring',dlFit:'6',dlDiameter:'5',dlHolder:'22'})[0].href);
  assert.match(p.get('#ns-choices').innerHTML,/CC…03" checked/);
  assert.match(p.get('#ns-specs').innerHTML,/32\.7 mm/);
  assert.match(p.get('#ns-specs').innerHTML,/22\.7 mm/);
  assert.equal(p.calls.length,1);
  p.change('seat','CC…04');
  assert.equal(p.get('#ns-conversion').innerHTML,'');
  assert.doesNotMatch(p.get('#ns-links').innerHTML,/Link to this pairing/);
  assert.match(p.get('#ns-choices').innerHTML,/DL08-0750W/);
  assert.doesNotMatch(p.get('#ns-choices').innerHTML,/DL06-0500W|DL10-0900W/);
  assert.equal(p.get('[data-jump="ns-conditions"]').disabled,true);
  assert.equal(p.calls.length,1);
  p.change('tool','00-99862-DL08-0750W');
  assert.equal(p.calls.length,2);
  assert.equal(p.get('[data-jump="ns-conditions"]').disabled,false);
  assert.match(p.calls[1].config.source,/DL08-0750W · CC…04 · 00-99860-DL08-22/);
  assert.match(p.get('#ns-links').innerHTML,/dlFit=8/);
  assert.doesNotMatch(p.get('#ns-links').innerHTML,/material=/);
  assert.equal(p.calls[1].config.manual,true);
});

test('DL 換座型後的網址保留語言與錨點，續選刀桿後可重載完整組合',async()=>{
  const p=page();
  const urls=[];
  p.window.history={replaceState:(_,__,url)=>urls.push(new URL(url,'https://example.test'))};
  p.window.location={hash:'#setup'};
  p.api.withLanguage=href=>href.replace('#setup','&lang=ja#setup');
  await p.render(p.find({application:'boring',dlFit:'6',dlDiameter:'5',dlHolder:'22'})[0].href);
  p.change('seat','CC…04');
  const draft=urls.at(-1);
  assert.equal(draft.searchParams.get('chooseSeat'),'CC…04');
  assert.equal(draft.searchParams.has('tool'),false);
  // 此測試的 detailUrl 僅將產品編號寫進路徑，重開時補回正式入口的 product 欄位。
  draft.searchParams.set('product','nine-swiss-boring');
  await p.render(draft);
  assert.equal(p.get('#ns-conversion').innerHTML,'');
  assert.match(p.get('#ns-choices').innerHTML,/CC…04" checked/);
  p.change('tool','00-99862-DL08-0750W');
  const final=urls.at(-1);
  assert.equal(final.hash,'#setup');
  assert.equal(final.searchParams.get('lang'),'ja');
  assert.equal(final.searchParams.get('dlDiameter'),'7.5');
  assert.equal(final.searchParams.get('holder'),'00-99860-DL08-22');
  assert.equal(final.searchParams.has('chooseSeat'),false);
  final.searchParams.set('product','nine-swiss-boring');
  await p.render(final);
  assert.match(p.calls.at(-1).config.source,/DL08-0750W · CC…04 · 00-99860-DL08-22/);
  draft.searchParams.set('tool','00-99862-DL06-0500W');
  await p.render(draft);
  assert.match(p.host.innerHTML,/No matching assembly/);
});

test('DL 專冊 p.6 的刀片與刀座螺絲、扭力和扳手分開核對，尺寸不套用為孔深',async()=>{
  const p=page();
  const hardware = {
    'CC…03':['NS-16030 · 0.4 N·m','NK-T6','L1 12 · L2 10'],
    'CC…04':['NS-20036 · 0.6 N·m','NK-T6','L1 14 · L2 12'],
    'CC…06':['NS-25045 · 0.9 N·m','NK-T7','L1 15 · L2 14']
  };
  const setups=p.find({application:'boring'});
  assert.equal(setups.length,18);
  for (const {href} of setups) {
    await p.render(href);
    const query=new URL(href,'https://example.test').searchParams;
    const html=p.get('#ns-specs').innerHTML;
    const [screw,key,dims]=hardware[query.get('insert')];
    assert.ok(html.includes(screw) && html.includes(key));
    assert.ok(html.includes(dims+' · L 80 · A '+(query.get('holder').endsWith('-20')?'19':'21')+' (mm)'));
    assert.match(html,/M6 · NS-60060 · 6\.0 N·m/);
    assert.match(html,/NK-LW3/);
    assert.match(html,/Pending manufacturer confirmation/);
    assert.doesNotMatch(html,/Recommended grade/);
    assert.equal(p.calls.at(-1).config.diameter,undefined);
  }
  for (const label of ['DL interface / insert seat','Select a bar for this insert seat','DL holder dimensions',
    'Insert screw key','Holder ball-end screw / torque','Holder screw key',
    'Two ball-end screws locate and lock the bar. Check the separate torques for the insert and holder on p. 6.']) {
    for(const lang of ['en','ja','zh-TW']) {
      p.api.language=lang;
      assert.equal(p.api.translate(label)===label,lang==='en',label);
    }
  }
});

test('錯誤配對、重複料號、跨工法或不一致的原始列索引均無法換算',async()=>{
  const p = page();
  for (const changed of ['holder=bad','insert=bad','op=part','row=999']) {
    const url = new URL(p.find({application:'boring'})[0].href,'https://example.test');
    const [key,value] = changed.split('=');
    if (key==='holder') url.searchParams.append(key,value);
    else url.searchParams.set(key,value);
    await p.render(url.href);
    assert.match(p.host.innerHTML,/No matching assembly/);
  }
  assert.equal(p.calls.length,0);
});

test('三種工法的換算流程英繁日皆有譯文，料號維持原文',async()=>{
  const p = page();
  for (const application of ['turning','parting','boring']) {
    await p.render(p.find({application})[0].href);
    const markup = p.get('#ns-conversion').innerHTML;
    const {note,source} = p.calls.at(-1).config;
    const labels = [...markup.matchAll(/<(?:p|h2)\b[^>]*>([^<>]+)<\//g)].map(match=>match[1]);
    for (const lang of ['en','zh-TW','ja']) {
      p.api.language = lang;
      assert.equal(p.api.translate(source),source);
      for (const label of [...labels,note,'Convert speed and feed','Changing the assembly clears the conversion.']) {
        assert.equal(p.api.translate(label)===label,lang==='en',lang+' '+label);
      }
    }
  }
});
