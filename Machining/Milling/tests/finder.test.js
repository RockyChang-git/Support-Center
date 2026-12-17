/* 載入正式型錄和顯示函式，核對初篩與詳頁傳遞的鍵值。 */
'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
const catalog=require('../../../CuttingData/PowerMill/catalog.js');
const read=file=>fs.readFileSync(path.resolve(__dirname,'..',file),'utf8');
async function render(search) {
  const data=await catalog.load();
  const nodes=new Map();
  const field=id=>{
    if(!nodes.has(id)) nodes.set(id,{value:'',dataset:{},addEventListener(){},querySelectorAll(){return []},replaceChildren(){}});
    return nodes.get(id);
  };
  field('filterForm').elements={namedItem:field};
  const window={};
  const context=vm.createContext({window,document:{getElementById:field},Option:class{},URLSearchParams});
  vm.runInContext(read('../../CuttingData/PowerMill/view.js'),context);
  const {filters}=window.MillView;
  Object.assign(context,{
    MillCatalog:catalog,MillView:{...window.MillView,start:callback=>callback(data)},
    location:{search,pathname:'/Machining/Milling/index.html',hash:''},history:{replaceState(){}},
    FormData:class{*[Symbol.iterator](){for (const key of filters) yield [key,field(key).value];}}
  });
  vm.runInContext(read('finder.js'),context);
  return field;
}
test('銑削按鈕依 46 支型錄刀體生成，不將未列出的直徑視為連續尺寸',async()=>{
  const get=await render('');
  assert.equal(get('count').textContent,'46 of 46');
  assert.match(get('diameter').innerHTML,/value="17"/);
  assert.doesNotMatch(get('diameter').innerHTML,/value="18"/);
  assert.equal(get('results').innerHTML.match(/class="model-line"/g).length,46);
});
test('Ø16 直柄肩銑保留兩個完整料號和材料；無結果時可只解除搜尋',async()=>{
  const query='?series=A&diameter=16&material=SCM440&mount=shank';
  const get=await render(query);
  assert.equal(get('pm-total').textContent,'2');
  const links=Array.from(get('results').innerHTML.matchAll(/href="([^"]+index.html\?[^"]+)"/g),m=>m[1]);
  assert.equal(new Set(links).size,2);
  for(const link of links) assert.match(link,/PowerMill\/index.html\?part=.*material=SCM440/);
  const invalid=await render(query+'&search=%3Cscript%3E');
  assert.equal(invalid('pm-total').textContent,'0');
  assert.equal(invalid('pm-undo').dataset.key,'search');
  assert.doesNotMatch(invalid('pm-active').innerHTML,/<script>/);
});

// 跟隨真實型錄列的 href 進入詳細頁，再將選到的資料送進正式換算核心。
const math=require('../../../CuttingData/calculator.js');
async function detail(href,lang){
  const data=await catalog.load();
  const location=new URL(href,'https://example.test/Machining/Milling/index.html');
  location.searchParams.set('lang',lang);
  const fields=new Map();
  function field(id){
    if(!fields.has(id))fields.set(id,{
      value:'',dataset:{},events:{},children:[],
      addEventListener(event,fn){this.events[event]=fn;},
      replaceChildren(...items){this.children=items;this.value=items[0]?.value||'';},
      appendChild(item){this.children.push(item);},add(item){this.children.push(item);},
      setAttribute(){},focus(){}
    });
    return fields.get(id);
  }
  const window={};
  const context=vm.createContext({
    window,document:{getElementById:field,querySelectorAll(){return [];},createElement:()=>field(Symbol()),addEventListener(){},readyState:'loading'},
    URLSearchParams,URL,location,history:{replaceState(a,b,url){location.href=new URL(url,location).href;}},
    Option:class{constructor(text,value){this.text=text;this.value=value;}}
  });
  vm.runInContext(read('../../header/language.js'),context);
  vm.runInContext(read('../../Machining/shared/i18n/common.js'),context);
  vm.runInContext(read('../../Machining/shared/i18n/edges.js'),context);
  vm.runInContext(read('../../CuttingData/i18n/power-mill.js'),context);
  vm.runInContext(read('../../CuttingData/PowerMill/view.js'),context);
  context.MillView=window.MillView;
  vm.runInContext(read('../../CuttingData/PowerMill/figures.js'),context);
  context.MillFigures=window.MillFigures;
  const capture={field,location,translate:window.NINE9_I18N.translate};
  window.Nine9Cutting={...math,
    materials(select,items){capture.items=items;return ()=>{capture.iso=items.find(item=>item.value===select.value)?.iso;};},
    mount(element,config){capture.config=config;}
  };
  Object.assign(context,{MillCatalog:catalog,MillView:{...window.MillView,start:callback=>callback(data)}});
  vm.runInContext(read('../../CuttingData/PowerMill/power-mill.js'),context);
  return capture;
}
test('同材質的 A06、A10 分開配對，換料解除舊牌號，C04 缺對照時不套用別系列', async()=>{
  const get=await render('?series=A&diameter=16&material=SCM440&mount=shank');
  assert.match(get('results').innerHTML,/A06<\/b>[^]*?NC5072 \/ NC2033/);
  assert.match(get('results').innerHTML,/A10<\/b>[^]*?NC2032/);
  const page=async(part,query)=> (await detail('../../CuttingData/PowerMill/index.html?part='+part+'&'+query,'zh-TW')).field;
  const f=await page('00-99802-BC16-16A06','material=SCM440&radius=0.5');
  assert.equal(f('grade').value,'');
  assert.match(f('mill-advice').innerHTML,/NC5072[^]*A9MT060205[^]*NC2033[^]*A9GT060205H/);
  f('work').value='A6061';
  f('work').events.change();
  assert.equal(f('grade').value,'NC9031');
  f('work').value='SCM440';
  f('work').events.change();
  assert.equal(f('grade').value,'');
  const a10=await page('00-99802-BC16-16A10','material=SCM440');
  assert.equal(a10('grade').value,'NC2032');
  const c04=await page('00-99802-M05-10C4','material=SKD61');
  assert.equal(c04('grade').value,'');
  assert.match(c04('mill-advice').innerHTML,/Pending manufacturer confirmation/);
});
test('R1 還原為 R1.0，衝突只提供替代選項，換刀體同步更新網址與返回條件',async()=>{
  const get=await render('?radius=1');
  assert.equal(get('radius').value,'1.0');
  const url='../../CuttingData/PowerMill/index.html?part=00-99802-BC16-16A06&material=SCM440&series=A&mount=shank&diameter=16';
  const p=await detail(url+'&radius=1','zh-TW');
  assert.equal(p.field('re').value,'1.0');
  assert.equal(p.field('work').value,'SCM440');
  const conflict=await detail(url+'&radius=0.5&grade=NC2032','ja');
  assert.match(conflict.field('mill-advice').innerHTML,/Grade mismatch/);
  assert.equal(conflict.config,null);
  for(const [part,series,diameter,mount] of [['00-99802-M05-10C4','C','10','screw'],['00-99802-BC16-16A06','A','16','shank']]){
    p.field('part').value=part;
    p.field('part').events.change();
    for(const params of [p.location.searchParams,new URL(p.field('back').href,p.location).searchParams]){
      assert.deepEqual(['series','diameter','mount'].map(k=>params.get(k)),[series,diameter,mount]);
    }
  }
});
test('三語初篩進入 Power Mill，保留 A、C 操作、料號、半徑與 ISO 材料，依刀體刃數換算',async()=>{
  const data=await catalog.load();
  for(const series of ['A','C']){
    const get=await render('?series='+series+'&diameter=16&material=SCM440&mount=shank&radius=0.5');
    const hrefs=Array.from(get('results').innerHTML.matchAll(/href="([^"]+index.html\?[^"]+)"/g),m=>m[1].replaceAll('&amp;','&'));
    assert.ok(hrefs.length);
    for(const href of hrefs)for(const lang of ['en','zh-TW','ja']){
      const p=await detail(href,lang);
      const part=p.location.searchParams.get('part');
      const h=data.holders.find(item=>item.part===part);
      assert.equal(h.series,series);
      assert.equal(p.field('part').value,part);
      assert.equal(p.field('work').value,'SCM440');
      assert.equal(p.field('re').value,'0.5');
      assert.equal(p.iso,'P');
      assert.equal(p.config.teeth,h.teeth);
      const input={vc:p.config.vc[0],feed:p.config.feed[0]};
      const figures=p.field('values').innerHTML;
      const row=h.materials.find(m=>m.id==='SCM440');
      if(series==='A'){
        assert.equal((figures.match(/data-mill-figure=/g)||[]).length,2);
        assert.deepEqual([...figures.matchAll(/<b>([\d.]+)<\/b> mm/g)].map(m=>m[1]),[row.ap1,row.ap2,row.ae2].map(String));
        assert.ok(!figures.includes('page-4.png'));
      }
      if(series==='C'){
        assert.ok(!figures.includes('data-mill-figure'));
        const heading=figures.match(/class="n9-diagram-heading">([^<]+)/)[1];
        assert.equal(p.translate(heading),{en:'C series · Cylindrical shank','zh-TW':'C 系列 · 圓柱直柄',ja:'C シリーズ · ストレートシャンク'}[lang]);
        assert.equal(p.config.diameter,undefined);
        assert.equal(math.calculate(p.config,input).error,'missing');
        input.diameter=15;
      }
      const out=math.calculate(p.config,input);
      const rpm=1000*input.vc/Math.PI/(input.diameter||Number(h.diameter));
      assert.ok(Math.abs(out.rpm-rpm)<1e-8);
      assert.ok(Math.abs(out.rate-rpm*h.teeth*input.feed)<1e-8);
      p.field('work').value='';
      p.field('work').events.change();
      assert.equal(p.config,null);
      assert.ok(!p.field('values').innerHTML.includes('data-mill-figure'));
      assert.ok(!p.field('values').innerHTML.includes('mill-section'));
      assert.equal(p.location.searchParams.get('lang'),lang);
      assert.equal(p.location.searchParams.get('part'),part);
      const empty=await detail(p.location.href,lang);
      assert.equal(empty.field('work').value,'');
      assert.equal(empty.config,null);
    }
  }
});

// 按鈕／放大圖皆由同一列數值產生，換材料後不得保留上一列的圖例。
test('Power Mill 兩張剖面放大與切換，同步更新材料和切深',async()=>{
  const p=await detail('../../CuttingData/PowerMill/index.html','zh-TW');
  const f=p.field;
  // 共用檢視器直接複製按鈕中的 SVG 與讀值，不再維護另一份對話框。
  const cards=()=>[...f('values').innerHTML.matchAll(/<button class="mill-figure"[^]*?<\/button>/g)].map(m=>m[0]);
  const [first,second]=cards();
  for(const [index,card] of [first,second].entries()){
    assert.ok(card.includes('id="mill-figure-'+(index+1)+'"'));
    assert.ok(card.includes('data-diagram-zoom data-diagram-next="mill-figure-'+(2-index)+'"'));
    assert.ok(card.includes('class="n9-diagram-heading">Figure '+(index+1)));
    assert.match(card,/<svg class="mill-section"/);
    assert.match(card,/class="n9-zoom-caption"[^]*00-99802-BC16-16A06[^]*SCM440[^]*Depth of cut/);
  }
  assert.match(first,/<b>1\.5<\/b> mm/);
  assert.doesNotMatch(first,/Width of cut/);
  assert.match(second,/<b>4<\/b> mm[^]*Width of cut[^]*<b>1<\/b> mm/);
  f('work').value='SUS304';
  f('work').events.change();
  for(const card of cards()){
    assert.match(card,/SUS304/);
    assert.doesNotMatch(card,/SCM440/);
  }
  assert.match(cards()[0],/<b>0\.5<\/b> mm/);
  const all=f('values').innerHTML;
  const ids=[...all.matchAll(/ id="([^"]+)"/g)].map(m=>m[1]);
  assert.equal(ids.length,new Set(ids).size);
});

// 所有刀體依實際安裝方式切換，C 僅保留本列 Ap 與 Ae 建議上限。
test('Power Mill 逐支核對直柄、螺紋頭，以及 C 系列獨立圖面和讀值',async()=>{
  const {holders,cutting}=await catalog.load();
  const limit=cutting.series_C.notes.find(n=>n.Ae_limit).Ae_limit;
  for(const h of holders){
    const p=await detail('../../CuttingData/PowerMill/index.html?part='+h.part+'&material=SCM440','en');
    const html=p.field('values').innerHTML;
    const diagrams=[...html.matchAll(/<svg class="mill-section"[^]*?<\/svg>/g)].map(match=>match[0]);
    assert.equal(diagrams.length,h.series==='A'?2:1,h.part);
    for(const svg of diagrams){
      assert.ok(svg.includes('data-mill-mount="'+h.mount+'"'),h.part);
      assert.ok(svg.includes('data-mill-series="'+h.series+'"'));
      assert.equal(svg.includes('-thread"'),h.mount==='screw');
      assert.equal(svg.match(/class="mill-torx"/g).length,1);
      const ids=new Set([...svg.matchAll(/ id="([^"]+)"/g)].map(match=>match[1]));
      for(const [,id] of svg.matchAll(/url\(#([^)]+)\)/g)) assert.ok(ids.has(id),id);
    }
    if(h.series==='C'){
      assert.match(html,/mill-radius[^]*data-diagram-zoom/);
      assert.doesNotMatch(html,/data-diagram-next|data-mill-figure|Figure [12]/);
      const row=h.materials.find(m=>m.id==='SCM440');
      const values=[...html.matchAll(/<b>([^<]+)<\/b> mm/g)].map(m=>m[1].replace('&lt;','<'));
      assert.deepEqual(values,[row.ap1.replace('~','–'),limit.operator+' '+limit.value]);
      assert.equal(p.config.diameter,undefined);
    }
  }
});
