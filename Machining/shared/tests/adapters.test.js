/* 初篩必須沿用同一筆正式產品資料；測試真實邊界、未知條件與帶入料號，不測RPM/feed。 */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const root = path.resolve(__dirname,'../../..');
const adapters = require('../verified-adapters.js');
const load = file => require(path.join(root,file));
const sources = {
  centering:{core:load('CuttingData/ICenter/core.js'),data:load('CuttingData/ICenter/data.json')},
  boring:{core:load('CuttingData/NineBore/core.js'),inventory:load('CuttingData/NineBore/data/product-inventory.json'),clamping:load('CuttingData/NineBore/data/clamping-data.json'),cutting:load('CuttingData/NineBore/data/cutting-data.json'),confirmed:load('CuttingData/NineBore/confirmed-specs.json')},
  helix:{core:load('CuttingData/NCHelixDrill/core.js'),data:load('CuttingData/NCHelixDrill/data.js')},
  threading:{core:load('CuttingData/MCCThreadMill/core.js'),data:load('CuttingData/MCCThreadMill/data.js')}
};
const create = category => adapters.create(category,sources[category]);
const setups = result => result.groups.flatMap(group=>group.setups);
const url = setup => new URL(setup.href,'https://test.invalid/');

test('empty i-Center exploration preserves all 51 real catalog inserts and exact d1/form matching',()=>{
  const adapter=create('centering');
  assert.equal(setups(adapter.filter()).length,51);
  const result=setups(adapter.filter({standard:'DIN',form:'AB',pilotDiameter:'2.5'}));
  assert.ok(result.length);
  for(const setup of result) {
    const item=sources.centering.data.insert_inventory.items.find(item=>item.id===setup.id);
    assert.equal(item.family,'DIN332 Form A+B'); assert.equal(item.dimensions.d1,2.5);
    assert.equal(url(setup).searchParams.get('insertId'),item.id);
    assert.equal(url(setup).searchParams.get('form'),'AB');
    assert.equal(url(setup).searchParams.get('pilotDiameter'),'2.5');
    assert.equal(url(setup).searchParams.has('holderId'),false);
  }
  assert.equal(setups(adapter.filter({standard:'DIN',form:'AB',pilotDiameter:'2.50001'})).length,0);
});

test('i-Center material rows do not borrow a neighboring IC/d1 mapping or approve ANSI cutting data',()=>{
  const adapter=create('centering'), material='P-carbon-lt03';
  const result=setups(adapter.filter({standard:'DIN',material}));
  assert.ok(result.length);
  for(const setup of result) assert.ok(sources.centering.core.cuttingFor(sources.centering.data,setup.id,material).row);
  assert.equal(setups(adapter.filter({standard:'ANSI',material})).length,0);
  assert.equal(setups(adapter.filter({standard:'ANSI'})).length,8);
  assert.ok(!adapter.fields({standard:'ANSI'}).some(field=>field.id==='form'));
});

test('NineBore retains inclusive L1 boundaries and never extends depth using holder length',()=>{
  const adapter=create('boring');
  const matching=setups(adapter.filter({diameter:'5',depth:'15'}));
  assert.ok(matching.some(item=>item.id==='00-99121-05'));
  assert.ok(!setups(adapter.filter({diameter:'5',depth:'15.001'})).some(item=>item.id==='00-99121-05'));
  assert.equal(setups(adapter.filter({diameter:'8',depth:'10000'})).length,0);
});

test('NineBore material matches the same physical insert and straight bars keep their route on handoff',()=>{
  const adapter=create('boring');
  const input={diameter:'8',depth:'12',material:'Non-ferrous metal'};
  const result=setups(adapter.filter(input));
  assert.ok(result.length);
  const s=sources.boring, model=s.core.normalize(s.inventory,s.clamping,s.cutting,s.confirmed);
  const candidates=s.core.find(model,{...input,clamping:'unknown'}).candidates;
  for(const setup of result) {
    const candidate=candidates.find(item=>item.id===setup.id);
    assert.ok(s.core.applicableInserts(model,candidate,input.material).some(item=>item.materialSuitable===true&&item.exactGeometry));
    const query=url(setup).searchParams;
    assert.equal(query.get('bar'),setup.id); assert.equal(query.get('diameter'),'8'); assert.equal(query.get('depth'),'12');
    assert.equal(query.get('material'),'Non-ferrous metal');
    if(['99101','99121'].includes(candidate.bar.series)) assert.equal(query.get('holderId'),'straight_shank');
    assert.equal(query.has('vc'),false); assert.equal(query.has('feed'),false);
  }
});

test('五款孔加工初篩與詳頁的刀片建議及未確認範圍均支援三語',()=>{
  const vm=require('node:vm'),fs=require('node:fs');
  const api={language:'en'};
  const context=vm.createContext({window:{NINE9_I18N:api},document:{addEventListener(){}}});
  for (const script of ['Machining/shared/i18n/common.js','Machining/shared/i18n/verified.js',
    'Machining/Drilling/language.js','CuttingData/i18n/helix-thread.js']) {
    vm.runInContext(fs.readFileSync(path.join(root,script),'utf8'),context);
  }
  const keys=['Recommended grade','Matching inserts','Pending manufacturer confirmation',
    'Center pilot','Periphery','Grades by material','Complete the hole dimensions to see the insert model.',
    'Check the hole diameter and material.',
    'Confirm the holder, order code and flute count for this insert. The values are for the thread milling family only.',
    'F is the feed at the cutting edge. Apply circular interpolation compensation separately for the tool center.',
    create('threading').filter({material:'stainless'}).note,
    create('boring').filter({material:'Non-ferrous metal'}).note,
    create('helix').filter({diameter:20,depth:10,material:'stainless'}).note,
    create('threading').filter().note];
  for (const key of keys) {
    const text=['en','zh-TW','ja'].map(language=>{api.language=language;return api.translate(key);});
    assert.equal(text[0],key);
    assert.equal(new Set(text).size,3,key);
  }
});

test('NineBore 初篩只交接明確的一組實體刀片，換料不沿用相同座型的舊牌號',()=>{
  const adapter=create('boring');
  const find=(material,diameter='8')=>setups(adapter.filter({diameter,depth:'12',material}))
    .find(s=>s.id==='00-99121-0'+diameter);
  for(const [material,diameter,parts,grade] of [
    ['Stainless Steel','8','CCGT040102','NC30'],
    ['Non-ferrous metal','8','CCGT040102','NC9036'],
    ['Non-ferrous metal','9','CCFT060204','NC9036']
  ]) {
    const match=find(material,diameter);
    assert.equal(url(match).searchParams.get('insertId'),parts+'|'+grade);
    assert.equal(match.details.find(d=>d.label==='Matching inserts').value,parts+' · '+grade);
  }
  assert.equal(url(find('')).searchParams.has('insertId'),false);
  assert.equal(find('Hardened Steel <HRC 50','9'),undefined);
});

test('NC Helix 逐一核對 10 把刀、12 種材料的表列牌號與詳頁交接',()=>{
  const {core,data}=sources.helix;
  const {readHelixInitialQuery}=load('CuttingData/NCHelixDrill/app.js');
  const adapter=create('helix');
  for (const tool of data.tools) for (const {id:material} of data.materials) {
    const args={diameter:String(tool.dmin),depth:'10',material,coolant:tool.coolant};
    const choice=setups(adapter.filter(args)).find(s=>s.id===tool.id);
    const initial=readHelixInitialQuery(url(choice).search,data);
    assert.equal(initial.values.toolId,tool.id);
    assert.equal(initial.values.material,material);
    assert.equal(choice.details.find(d=>d.label==='Grade').value,tool.table[0].values[material].grade);
    assert.equal(core.materialRow(tool,material,initial.values.holeDiameter).grade,tool.table[0].values[material].grade);
  }
  const tool=structuredClone(data.tools[0]);
  const middle=(tool.table[0].diameter+tool.table[1].diameter)/2;
  tool.table[1].values.stainless.grade='OTHER';
  assert.equal(core.materialRow(tool,'stainless',middle),null);
  assert.equal(core.materialRow(tool,'stainless',''),null);
  assert.equal(core.materialRow(tool,'stainless',tool.table[1].diameter).grade,'OTHER');
});

test('Helix dimensional and coolant matches come directly from the product core',()=>{
  const adapter=create('helix'), input={diameter:'20',depth:'30',coolant:'external',material:'carbon025'};
  const result=setups(adapter.filter(input));
  const expected=sources.helix.core.getCandidates(sources.helix.data.tools,input).map(tool=>tool.id).sort();
  assert.deepEqual(result.map(item=>item.id).sort(),expected);
  for(const setup of result) {
    const query=url(setup).searchParams;
    assert.equal(query.get('tool'),setup.id); assert.equal(query.get('diameter'),'20');
    assert.equal(query.get('depth'),'30'); assert.equal(query.get('coolant'),'external');
    assert.equal(query.get('material'),'carbon025');
    assert.equal(query.has('vc'),false); assert.equal(query.has('fz'),false); assert.equal(query.has('pitch'),false);
  }
});

test('blank Helix exploration does not pass synthetic dimension endpoints as customer inputs',()=>{
  const result=setups(create('helix').filter());
  assert.equal(result.length,10);
  for(const setup of result) {
    const query=url(setup).searchParams;
    assert.equal(query.has('diameter'),false); assert.equal(query.has('depth'),false);
    assert.ok(['internal','external'].includes(query.get('coolant')));
  }
});

test('Helix material missing at the requested table interval cannot borrow another material row',()=>{
  const data=structuredClone(sources.helix.data);
  const tool=data.tools[0];
  for(const row of tool.table) delete row.values.carbon025;
  const adapter=adapters.create('helix',{core:sources.helix.core,data});
  assert.ok(!setups(adapter.filter({diameter:'16',depth:'10',material:'carbon025'})).some(item=>item.id===tool.id));
});

test('MCC uses exact Quick Pick side, standard and thread / insert pairs with normalized decimal search',()=>{
  const adapter=create('threading');
  assert.match(adapter.filter().note,/need manufacturer confirmation/);
  const {readMccInitialQuery}=load('CuttingData/MCCThreadMill/app.js');
  for (const item of setups(adapter.filter())) {
    const query=url(item);
    const initial=readMccInitialQuery(query.search,sources.threading.data);
    assert.deepEqual(initial.invalid,[]);
    assert.equal(initial.values.insertId,query.searchParams.get('insertId'));
    assert.equal(query.searchParams.has('material')||query.searchParams.has('grade'),false);
  }
  assert.equal(setups(adapter.filter()).length,476);
  const a=setups(adapter.filter({side:'internal',standard:'M',query:'M6 × 1'}));
  const b=setups(adapter.filter({side:'internal',standard:'M',query:'M6 x 1.0'}));
  assert.ok(a.length); assert.deepEqual(a.map(item=>item.id),b.map(item=>item.id));
  for(const setup of a) {
    const query=url(setup).searchParams;
    const row=sources.threading.data.rows.find(row=>row.id===query.get('threadId'));
    assert.equal(row.side,'internal'); assert.equal(row.standard,'M');
    assert.ok(row.insertIds.includes(query.get('insertId')));
    assert.equal(query.get('mode'),'thread'); assert.equal(query.get('side'),'internal');
    assert.equal(query.has('rpm'),false);
  }
});

test('MCC 全部牙規與材料帶入後保留相同的原廠料號，未知或矛盾牌號不套用',()=>{
  const adapter=create('threading');
  const {readMccInitialQuery}=load('CuttingData/MCCThreadMill/app.js');
  const data=sources.threading.data, selector=sources.threading.core.createMccSelector(data);
  const options=adapter.fields().find(f=>f.id==='material').options.filter(item=>item.value);
  assert.equal(options.map(item=>item.iso).join(''),'PPMKNH');
  for (const {value:material} of options) {
    const choices=setups(adapter.filter({material}));
    assert.equal(choices.length,476);
    let calculable=0;
    for (const item of choices) {
      const {values,invalid}=readMccInitialQuery(url(item).search,data,selector);
      assert.deepEqual(invalid,[]);
      assert.equal(values.material,material);
      const setup=selector.getSetup(values.threadId,values.insertId,material);
      assert.equal(item.details.find(d=>d.label==='Insert').value,setup.part);
      assert.equal(item.details.find(d=>d.label===(setup.calculation?'Recommended grade':'Series grade')).value,setup.grade);
      if(setup.calculation) calculable++;
    }
    assert.equal(calculable,462);
  }
  assert.equal(adapter.filter({material:'unknown'}).groups.length,0);
  assert.deepEqual(readMccInitialQuery('?material=stainless&grade=XP9000',data).invalid,['grade']);
  assert.deepEqual(readMccInitialQuery('?material=unknown',data).invalid,['material']);
});

test('invalid numbers, unknown classifications and unlisted materials produce no false matches',()=>{
  for(const category of ['centering','boring','helix']) {
    const adapter=create(category), field=category==='centering'?'pilotDiameter':'diameter';
    for(const val of ['0','-1','Infinity','bad',true]) {
      const result=adapter.filter({[field]:val});
      assert.equal(result.groups.length,0); assert.ok(result.errors.length);
    }
    const result=adapter.filter({material:'unlisted material'});
    assert.equal(result.groups.length,0); assert.ok(result.errors.length);
  }
  for(const input of [{side:'both'},{standard:'fake'}]) {
    const result=create('threading').filter(input); assert.equal(result.groups.length,0); assert.ok(result.errors.length);
  }
});

test('adapters are browser-compatible and leave every authoritative product source unchanged',()=>{
  const before=JSON.stringify(sources);
  for(const category of Object.keys(sources)) {
    const adapter=create(category); adapter.fields(); adapter.filter();
    for(const group of adapter.filter().groups) for(const setup of group.setups) {
      assert.ok(setup.href.startsWith('/CuttingData/')); assert.ok(Array.isArray(setup.details));
    }
  }
  assert.equal(JSON.stringify(sources),before);
  const fs=require('node:fs'), vm=require('node:vm');
  const browser={URLSearchParams};
  vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../verified-adapters.js'),'utf8'),browser);
  assert.equal(typeof browser.VERIFIED_ADAPTERS.create,'function');
  assert.equal(browser.VERIFIED_ADAPTERS.create('centering',sources.centering).filter().groups.length,4);
});
