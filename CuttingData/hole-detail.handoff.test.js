/* 初篩使用正式 adapter；目的頁執行正式 app.js，避免只驗證網址解析器而忽略範例覆寫。 */
'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const {create}=require('../Machining/shared/verified-adapters.js');
const helixData=require('./NCHelixDrill/data.js');
const helixCore=require('./NCHelixDrill/core.js');
const mccData=require('./MCCThreadMill/data.js');
const mccCore=require('./MCCThreadMill/core.js');
const boreCore=require('./NineBore/core.js');
const model=boreCore.normalize(...['product-inventory','clamping-data','cutting-data'].map(key=>require('./NineBore/data/'+key+'.json')),require('./NineBore/confirmed-specs.json'));
const helix=create('helix',{data:helixData,core:helixCore});
const boring=create('boring',{model,core:boreCore});
const threading=create('threading',{data:mccData,core:mccCore});
const setups=(adapter,inputs)=>adapter.filter(inputs).groups.flatMap(group=>group.setups);
const read=file=>fs.readFileSync(path.join(__dirname,file),'utf8');

async function detail(href,lang='en'){
  const location=new URL(href,'https://example.test');
  location.searchParams.set('lang',lang);
  const dir=location.pathname.split('/')[2];
  const fields=new Map();
  function get(id) {
    if(!fields.has(id))fields.set(id,{
      id,get value(){return this.raw||'';},set value(v){this.raw=String(v??'');},
      style:{},dataset:{},attrs:{},parentElement:{},events:{},children:[],options:[],
      classList:{toggle(){},add(){},remove(){}},querySelectorAll(){return [];},
      addEventListener(type,handler){this.events[type]=handler;},
      setAttribute(k,v){this.attrs[k]=v;},
      replaceChildren(...items){this.options=items;this.value=items[0]?.value||'';}
    });
    return fields.get(id);
  }
  for(const m of read(dir+'/index.html').matchAll(/<input[^>]*\bid="([^"]+)"[^>]*>/g)){
    get(m[1]).value=m[0].match(/\bvalue="([^"]+)"/)?.[1]||'';
  }
  get('power').value='0';
  const document={currentScript:{src:new URL('app.js',location).href},documentElement:{},readyState:'loading',getElementById:get,
    addEventListener(){},querySelector:get,querySelectorAll(){return [];}};
  const window={location};
  const history={replaceState(a,b,target){location.href=new URL(target,location).href;}};
  const context=vm.createContext({
    window,location,document,history,URL,URLSearchParams,console,Intl,
    HELIX_DATA:helixData,HELIX_CORE:helixCore,HELIX_DIAGRAMS:require('./NCHelixDrill/diagrams.js'),
    MCC_QUICK_PICK:mccData,...mccCore,
    NINEBORE_CORE:boreCore,NINEBORE_DIAMETER_TOLERANCE:require('./NineBore/diameter-tolerance.js'),
    NINEBORE_CATALOG_DIAGRAM:require('./NineBore/catalog-diagram.js'),NINEBORE_CATALOG_DRAWINGS:require('./NineBore/catalog-drawings.js'),
    NINEBORE_UI_LOCALE:{translate:t=>t,apply(){}},
    Option:class {constructor(text,value){this.text=text;this.value=value;}},
    matchMedia:()=>({addEventListener(){}}),cancelAnimationFrame(){},
    IntersectionObserver:class {observe(){}},
    fetch:async file=>({ok:true,text:async()=>'',json:async()=>JSON.parse(read(dir+'/'+file))})
  });
  for(const file of ['../header/language.js','../Machining/shared/i18n/common.js']){
    vm.runInContext(read(file),context,{filename:file});
  }
  context.NINE9_I18N=window.NINE9_I18N;
  if(dir==='MCCThreadMill'){
    window.history=history;
    // 保留共用材料控制器和換算器的呼叫邊界，切削數值另由 selector 測試呼叫正式計算函式。
    window.Nine9Cutting={
      materials:(field,items)=>()=>{field.materials=items;},
      mount:(host,setup)=>{host.setup=setup;}
    };
    for(const file of ['Catalog/deburring.js','i18n/calculator.js','i18n/helix-thread.js']){
      vm.runInContext(read(file),context,{filename:file});
    }
  }
  vm.runInContext(read(dir+'/app.js'),context,{filename:dir+'/app.js'});
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(window.NINE9_I18N.language,lang);
  const enter=(id,value,type='input')=>{
    const field=get(id);
    field.value=value;
    field.events[type]({target:field});
  };
  const translate=lang==='zh-TW'&&dir==='NineBore'?require('./NineBore/locale.ui.js').translate:window.NINE9_I18N.translate;
  if(dir==='NineBore')vm.runInContext(read('i18n/holes.js'),context);
  return {get,enter,location,translate};
}

test('螺旋鑽孔三語交接保留實際刀具、冷卻、ISO 材料及表列切削條件',async()=>{
  const inputs={diameter:'20',depth:'12',coolant:'internal',material:'carbon025'};
  const matches=setups(helix,inputs);
  assert.ok(matches.length);
  for(const lang of ['en','zh-TW','ja']){
    for(const row of matches){
      const {get}=await detail(row.href,lang);
      assert.equal(get('selectedPart').textContent,row.id);
      for(const [id,v] of Object.entries({holeDiameter:'20',holeDepth:'12',coolant:'internal',material:'carbon025'}))assert.equal(get(id).value,v);
      assert.equal(get('materialBadge').textContent,'P');
      const tool=helixData.tools.find(t=>t.id===row.id);
      const preset=helixCore.getSuggestedPresets(tool,inputs.material,20);
      assert.equal(Number(get('fz').value),preset.fz);
      assert.equal(Number(get('pitch').value),preset.pitches[0]);
      assert.equal(get('copyButton').disabled,false);
      const rpm=Math.round(Number(get('vc').value)*1000/(Math.PI*tool.dc));
      assert.equal(get('spindleResult').textContent,rpm.toLocaleString('en-US'));
    }
  }
});

test('NC Helix 初篩只選刀具，孔徑、深度及材料留空，補齊後恢復計算',async()=>{
  const row=setups(helix,{}).find(row=>row.id==='99323-010-1320');
  const {get,enter}=await detail(row.href,'ja');
  for(const id of ['holeDiameter','holeDepth','material','vc','fz','pitch'])assert.equal(get(id).value,'',id);
  assert.equal(get('ownedTool').value,row.id);
  assert.equal(get('copyButton').disabled,true);
  enter('holeDiameter','16');enter('holeDepth','10');
  assert.equal(get('copyButton').disabled,true);
  enter('material','carbon025','change');
  assert.equal(get('copyButton').disabled,false);
  enter('material','','change');enter('vc','100');enter('fz','0.01');enter('pitch','0.1');
  assert.equal(get('copyButton').disabled,true);
  const example=await detail('/CuttingData/NCHelixDrill/index.html','zh-TW');
  assert.equal(example.get('holeDiameter').value,'20');
  assert.equal(example.get('material').value,'carbon025');
});

test('MCC 初篩產生的內、外牙與刀片組合在詳細頁均維持原牙規和資料頁',async()=>{
  const pairs=setups(threading,{standard:'M',query:'M6x1'});
  assert.ok(pairs.length>=4);
  for(const lang of ['en','zh-TW','ja']) for(const pair of pairs){
    const {get}=await detail(pair.href,lang);
    const params=new URL(pair.href,'https://example.test').searchParams;
    const row=mccData.rows.find(r=>r.id===params.get('threadId'));
    assert.equal(get('selectionDetail').hidden,false);
    assert.equal(get('selectedModel').textContent,params.get('insertId'));
    assert.equal(get('threadSelect').value,row.id);
    assert.equal(get('selectedThread').textContent,(row.side==='internal'?'Internal':'External')+' thread · '+row.size);
    assert.ok(get('rowSourceLink').href.endsWith('#page='+row.page));
  }
});

test('MCC 材料切換更新完整料號、換算條件與分享連結，只列相符刀座的刀桿',async()=>{
  const [choice]=setups(threading,{side:'internal',standard:'M',query:'M6x1',material:'stainless'});
  for(const lang of ['en','zh-TW','ja']){
    const {get,enter,location,translate}=await detail(choice.href,lang);
    assert.equal(get('material').materials.map(i=>i.iso).join(''),'PPMKNH');
    assert.equal(get('material').value,'stainless');
    assert.match(get('recommendation').innerHTML,/NC2032[\s\S]*R06005-05010-32/);
    assert.deepEqual(get('threadCalculator').setup.vc,[30,80]);
    assert.equal(get('holderSeat').textContent,'CR05');
    assert.match(get('holderRows').innerHTML,/CR05-08-076[\s\S]*?L 74 mm/);
    assert.doesNotMatch(get('holderRows').innerHTML,/CR07|CR10/);
    enter('material','nonferrous','change');
    assert.match(get('recommendation').innerHTML,/XP9000[\s\S]*R06005-05010-00/);
    assert.deepEqual(get('threadCalculator').setup.vc,[60,200]);
    assert.equal(location.searchParams.get('material'),'nonferrous');
    assert.equal(location.searchParams.get('lang'),lang);
    if(lang!=='en')assert.notEqual(translate(get('threadDirection').textContent),get('threadDirection').textContent);
    enter('material','','change');
    assert.equal(get('threadCalculator').setup,undefined);
    assert.equal(location.searchParams.has('material'),false);
    assert.doesNotMatch(get('recommendation').innerHTML,/XP9000|NC2032/);
  }
  const [pending]=setups(threading,{standard:'NPT',query:'1/4',material:'stainless'});
  const {get}=await detail(pending.href);
  assert.equal(get('holderList').hidden,true);
  assert.equal(get('threadCalculator').setup,null);
  assert.match(get('recommendation').innerHTML,/R06010-09808-32[\s\S]*flute count/);
  assert.match(get('recommendation').innerHTML,/Series grade/);
  assert.doesNotMatch(get('recommendation').innerHTML,/Recommended grade/);
});

test('NineBore 詳頁還原刀桿與材質，按選定的刀柄計算並保留公差',async()=>{
  const row=setups(boring,{diameter:8,depth:12,material:'Non-ferrous metal'}).find(r=>r.id==='00-99146-0800S');
  assert.ok(row);
  for(const lang of ['en','zh-TW','ja']){
    const {get,enter,location}=await detail(row.href,lang);
    assert.equal(get('workbench').hidden,false);
    assert.equal(get('setupTitle').textContent,row.id);
    assert.equal(get('materialBadge').dataset.iso,'N');
    assert.equal(get('holderId').value,'');
    enter('holderId','00-99146-BT40H','change');
    enter('toleranceUpper','+0.05');enter('toleranceLower','-0.02');
    assert.equal(location.searchParams.get('bar'),row.id);
    assert.equal(location.searchParams.get('toleranceUpper'),'+0.05');
    assert.equal(location.searchParams.get('toleranceLower'),'-0.02');
    assert.ok(Number(get('resultRpm').textContent.replaceAll(',',''))>0);
    const restored=await detail(location.href,lang==='zh-TW'?'ja':'zh-TW');
    assert.equal(restored.get('setupTitle').textContent,row.id);
    for(const id of ['holderId','material','diameter','depth','toleranceUpper','toleranceLower'])assert.equal(restored.get(id).value,get(id).value,id);
  }
});

test('NineBore 初篩未填孔徑時保留指定的直柄刀桿，補孔徑後仍是同一料號',async()=>{
  const row=setups(boring,{}).find(r=>r.id==='00-99101-08');
  const {get,enter,location}=await detail(row.href,'ja');
  assert.equal(get('diameter').value,'');
  assert.equal(get('depth').value,'');
  assert.equal(get('material').value,'');
  assert.equal(get('holderId').value,'straight_shank');
  assert.equal(location.searchParams.get('bar'),row.id);
  assert.equal(get('setupTitle').textContent,row.id);
  assert.equal(get('resultRpm').textContent,'—');
  enter('diameter','8');
  enter('depth','12');
  assert.equal(get('setupTitle').textContent,row.id);
  get('resetButton').events.click();
  assert.equal(location.searchParams.has('bar'),false);
  const cleared=await detail(location.href,'zh-TW');
  assert.equal(cleared.get('diameter').value,'');
  assert.equal(cleared.get('material').value,'');
});

test('NineBore 未輸入 Vc、f 不標示為手動，仍保留缺值提示、計算及複製限制',async()=>{
  const href='/CuttingData/NineBore/index.html?diameter=8&depth=12&material=Stainless+Steel&bar=00-99121-08&holderId=straight_shank';
  for(const [lang,label] of [['en','Enter cutting values'],['zh-TW','請輸入切削值'],['ja','切削条件を入力']]){
    const {get,enter,translate,location}=await detail(href,lang);
    const assertBlank=()=>{
      assert.equal(translate(get('valueOrigin').textContent),label);
      assert.doesNotMatch(get('setupIssues').innerHTML,/user-entered values/);
      assert.doesNotMatch(get('referenceNote').textContent,/your manual inputs|手動輸入/);
      assert.match(get('setupIssues').innerHTML,/Enter manual cutting speed/);
      assert.match(get('setupIssues').innerHTML,/Enter manual feed per revolution/);
      for(const id of ['vc','feed']){
        assert.equal(get(id).value,'');
        assert.equal(get(id).attrs['aria-invalid'],'false');
      }
      assert.equal(get('resultRpm').textContent,'—');
      assert.equal(get('resultFeed').textContent,'—');
      assert.equal(get('copyButton').disabled,true);
    };
    assertBlank();
    assert.notEqual(location.searchParams.get('values'),'manual');
    const restored=await detail(location.href,lang);
    assert.equal(translate(restored.get('valueOrigin').textContent),label);
    enter('vc','-1');
    assert.equal(get('vc').attrs['aria-invalid'],'true');
    assert.equal(get('feed').attrs['aria-invalid'],'false');
    enter('vc','100');
    assert.equal(get('vc').attrs['aria-invalid'],'false');
    assert.equal(get('valueOrigin').textContent,'Your cutting values');
    assert.equal(get('resultRpm').textContent,'—');
    assert.equal(get('copyButton').disabled,true);
    enter('feed','0.05');
    assert.match(get('setupIssues').innerHTML,/user-entered values/);
    enter('vc','');enter('feed','');
    assertBlank();
  }
});
