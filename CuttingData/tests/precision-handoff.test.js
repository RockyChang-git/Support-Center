/* 從正式 HTML 取得選項、型錄及腳本，模擬原生選單與事件。初篩和詳細工具共用實際資料，測試不造切削表。 */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '../..');
const read = file => fs.readFileSync(path.join(root, file),'utf8');
const base = 'https://example.test';
const decode = text => text.replaceAll('&amp;', '&').replaceAll('&lt;', '<').replaceAll('&gt;', '>');
const attr = (html,key) => html.match(new RegExp('\\b'+key+'="([^"]*)"'))?.[1] || '';

class Field {
  constructor(tag='div', html='') {
    this.tagName=tag.toUpperCase();
    this.name=attr(html,'name');
    this.value=attr(html,'value');
    this.dataset={}; this.validity={}; this.style={}; this.events={}; this.options=[]; this.children=[];
    this.classList={add(){},remove(){},toggle(){},contains:()=>false};
    this.hidden=html.includes(' hidden'); this.checked=html.includes(' checked');
  }
  addEventListener(name,fn){ (this.events[name] ||= []).push(fn); }
  fire(name,target=this){ for(const fn of this.events[name] || []) fn({target,preventDefault(){}}); }
  getAttribute(k){return this[k];}
  setAttribute(k,v){this[k]=v;}
  removeAttribute(k){delete this[k];}
  querySelectorAll(){return [];}
  focus(){}
  dispatchEvent(event){this.fire(event.type);this.form?.fire(event.type,this);}
  append(...children){this.children.push(...children);}
  prepend(child){this.children.unshift(child);}
  before(){}
  after(child){this.nextElementSibling=child;}
  replaceChildren(...items){this.options=items;this.value=items[0]?.value || '';}
  add(item){this.options.push(item);}
  showModal(){this.open=true;}
  close(){this.open=false;}
  insertAdjacentHTML(_,html){this.innerHTML=(this.innerHTML || '')+html;}
  set innerHTML(html){
    this.html=html;
    if(this.tagName!=='SELECT') return;
    this.options=Array.from(html.matchAll(/<option\b([^>]*)>([^<]*)<\/option>/g), ([,props,text])=>{
      const opt=new Option(decode(text),props.includes('value=')?decode(attr(props,'value')):text);
      opt.selected=props.includes('selected');return opt;
    });
    this.value=(this.options.find(opt=>opt.selected)||this.options[0])?.value || '';
  }
  get innerHTML(){return this.html;}
}
class Option extends Field {
  constructor(label,value){ super('option');this.label=this.textContent=label;this.value=String(value); }
}
async function open(target, input={}) {
  const location=new URL(target,base), html=read(location.pathname), fields={};
  for(const [,tag,attrs] of html.matchAll(/<([\w-]+)\b([^>]*\bid="[^"]+"[^>]*)>/g)) fields[attr(attrs,'id')]=new Field(tag,attrs);
  for(const [,attrs,options] of html.matchAll(/<select\b([^>]*)>([\s\S]*?)<\/select>/g)) fields[attr(attrs,'id')].innerHTML=options;
  const radios=[...html.matchAll(/<input\b[^>]*name="holeForm"[^>]*>/g)].map(([attrs])=>new Field('input',attrs));
  // 透過共用頁首的真實切換事件驗證網址與計算狀態，略過版面和字型。
  const languageButtons=['en','zh-TW','ja'].map(language=>Object.assign(new Field(),{dataset:{language}}));
  const header={}, menu=new Field();
  menu.hidden=true; menu.querySelectorAll=()=>languageButtons;
  fields['header-placeholder'].querySelector=()=>Object.assign(new Field(),{querySelector:key=>key==='#siteLanguageMenu'?menu:(header[key] ||= new Field())});
  const document=Object.assign(new Field(),{
    readyState:'complete',body:Object.assign(new Field(),{dataset:{product:attr(html,'data-product')}}),
    getElementById:id=>fields[id],
    createElement:tag=>new Field(tag), createElementNS:(_,tag)=>new Field(tag),
    querySelector(selector){
      if(!selector.includes('holeForm')) return null;
      if(selector.endsWith(':checked')) return radios.find(r=>r.checked);
      for(const radio of radios)radio.checked=false;
      return radios.find(r=>r.value===attr(selector,'value'));
    },
    querySelectorAll:selector=>selector.includes('holeForm')?radios:[]
  });
  const errors=[];
  const c=vm.createContext({document,location,URL,URLSearchParams,Option,Intl,Event, setTimeout,clearTimeout,
    MutationObserver:class {observe(){} disconnect(){}},CustomEvent:class {constructor(type){this.type=type;}},
    console:{error(...args){errors.push(args.map(String).join(' '));},warn(){}},
    history:{replaceState(_,title,url){location.href=new URL(url,location).href;}},
    matchMedia:()=>new Field(),
    fetch:async href=>{
      const file=new URL(href,location).pathname;
      return {ok:true,json:async()=>JSON.parse(read(file)),text:async()=>read(file)};
    },
    mountPrecisionControls({render}){
      for(const [id,value] of Object.entries(input)) fields[id].value=String(value);
      c.render=render;
      return ()=>{};
    }
  });
  c.window=c;
  for(const [,src] of html.matchAll(/<script[^>]*\bsrc="([^"]+)"/g)){
    const file=new URL(src,location);
    if(file.origin!==base || /precision-(controls|detail)\.js/.test(src))continue;
    vm.runInContext(read(file.pathname),c,{filename:file.pathname});
  }
  await new Promise(resolve=>setImmediate(resolve));
  assert.deepEqual(errors,[]);
  const urls=area=>[...fields[area].innerHTML.matchAll(/href="([^"]+)"/g)].map(([,href])=>new URL(c.NINE9_I18N.withLanguage(decode(href)),location));
  // 在型錄載入後接上正式材料快選，刻意略過與篩選無關的導覽與圖面放大。
  function materialControls() {
    assert.ok(html.includes('../precision-detail.js') && html.includes('../calculator.css'));
    const page=new Field('main');
    page.dataset.precision=attr(html,'data-precision');
    const header=new Field(), tool=new Field();
    page.querySelector=key=>key==='header'?header:key==='.tool-panel'?tool:fields[key.slice(1)];
    const query=document.querySelector;
    document.querySelector=key=>key==='main[data-precision]'?page:query(key);
    fields.material.id='material';
    fields.material.form=fields.jobForm;
    vm.runInContext(read('CuttingData/precision-detail.js'),c);
    return fields.material.nextElementSibling;
  }
  const triggerCode=header['#siteLanguageButton'].children.find(el=>el.className==='language-code');
  return {fields,location,document,urls,api:c.NINE9_I18N,languageButtons,triggerCode,materialControls};
}

async function spot(folder, diameter, angle, material) {
  const page=await open('/Machining/Spotting/index.html?lang=ja',{diameter,angle,material});
  const target=page.urls('productResults').find(item=>item.pathname.includes('/'+folder+'/'));
  assert.ok(target,folder);
  return target;
}
async function engrave(family, input, insertId) {
  const page=await open('/Machining/Engraving/index.html?lang=zh-TW',input);
  page.document.fire('click',{closest:s=>s==='[data-open-family]'?{dataset:{openFamily:family}}:null});
  const target=page.urls('dialogContent').find(item=>item.searchParams.get('insertId')===insertId);
  assert.ok(target,insertId);
  return target;
}

const products = file=>require(path.join(root, 'CuttingData', file));
const adapter = file=>require(path.join(root, 'Machining/shared', file));
const flatten = result=>result.groups.flatMap(group=>group.setups);
function center() {
  const finder=adapter('verified-adapters.js').create('centering',{core:products('ICenter/core.js'),data:products('ICenter/data.json')});
  const list=flatten(finder.filter({standard:'DIN', form:'AB', pilotDiameter:'2.5',material:'P-carbon-lt03'}));
  return new URL(list.find(item=>item.id==='I9MT1003B0250-NC2057').href,base);
}
function chamfers() {
  const finder=adapter('chamfer-adapter.js').create({
    aceData:vm.runInNewContext(read('Products/AceSpotDrill/product-dataV2.0.js')+';PRODUCT_PAGE_DATA'),
    aceGeometry:products('AceSpotDrill/chamfer-geometry.js'),
    ncData:products('NCSpotDrill/data.js'), ncCore:products('NCSpotDrill/core.js')
  });
  return flatten(finder.filter({material:'carbonLow',angle:'90',width:'0.5',diameter:'4',reference:'middle'}))
    .map(item=>new URL(item.href,base));
}

// 詳頁實際輸入項目和視窗網址必須經過繁中、日文、英文切換後仍指向相同料號。
function checkLanguage(page, engraving=false) {
  const before = new URLSearchParams(page.location.search);
  before.delete('lang');
  const fieldValues = () => Object.values(page.fields).filter(item=>['INPUT','SELECT'].includes(item.tagName)).map(item=>item.value);
  const expected = fieldValues();
  for (const button of [...page.languageButtons.slice(1),page.languageButtons[0]]) {
    button.fire('click');
    const lang=button.dataset.language;
    assert.equal(page.triggerCode.textContent,{'zh-TW':'ZH',en:'EN',ja:'JA'}[lang]);
    assert.equal(button.dataset.code,page.triggerCode.textContent);
    assert.equal(button.getAttribute('aria-pressed'),'true');
    const query=new URLSearchParams(page.location.search);
    assert.equal(query.get('lang'),lang);
    query.delete('lang');
    assert.equal(query.toString(),before.toString());
    assert.deepEqual(fieldValues(),expected);
    assert.equal(page.api.translate(engraving?'工件材料':'Machining conditions'),(engraving ?
      {'zh-TW':'工件材料',ja:'被削材',en:'Workpiece material'} : {'zh-TW':'加工條件',ja:'加工条件',en:'Machining conditions'})[lang]);
    for(const option of page.fields.material.options.filter(option=>option.value)){
      assert.match(engraving?option.label:option.dataset.iso,/^[PMKNSH](?: · |$)/);
      // 合金鋼在繁中和日文的寫法相同。
      const unchanged = engraving && lang==='ja' && option.value==='alloy_steel';
      if (!unchanged && lang!==(engraving?'zh-TW':'en')) assert.notEqual(page.api.translate(option.label),option.label);
    }
  }
}
function checkFields(page, values) {
  for(const [key,value] of Object.entries(values)) assert.equal(page.fields[key].value,String(value),key);
}
function output(page,key) {
  return Number(String(page.fields[key].textContent).replaceAll(',',''));
}

test('Spotting 的 ACE 和 NC 帶入實際組裝、角度、孔徑及材料後計算', async()=>{
  const ace=await open(await spot('AceSpotDrill',5,60,'carbonLow'));
  checkFields(ace,{operation:'spotting',insertSize:'SI06',angle:60,diameter:5,material:'carbonLow'});
  assert.deepEqual([output(ace,'rpm'),output(ace,'feedRate')],[11777,353.3]);
  checkLanguage(ace);
  const nc=await open(await spot('NCSpotDrill',17,120,'carbonHigh'));
  checkFields(nc,{operation:'spotting',series:'nc120',insert:'N9MT11T3CT2T-H-NC5071',holder:'00-99616-20-120',angle:120,diameter:17,material:'carbonHigh'});
  assert.deepEqual([output(nc,'rpm'),output(nc,'feedRate')],[3277,196.6]);
  checkLanguage(nc);
});

function changeMaterial(page,material){
  page.fields.material.value=material;
  page.fields.material.fire('change');
}
const adviceText=page=>page.fields.insertAdvice.innerHTML || page.fields.insertAdvice.options.map(item=>item.textContent).join(' ');
test('ACE 同一角度對應型錄料號，換材質時保留尺寸並更新牌號',async()=>{
  const page=await open(await spot('AceSpotDrill',5,60,'carbonLow'));
  for (const [material,grade] of [['carbonLow','NC5254'],['carbonHigh','NC2057'],['nonFerrous','XP9000']]){
    changeMaterial(page,material);
    checkFields(page,{material,angle:60,insertSize:'SI06',diameter:5});
    assert.ok(adviceText(page).includes(grade));
    assert.ok(adviceText(page).includes('S9MT06T1-060'));
  }
  assert.equal(page.api.translate('Recommended grade'),'推奨インサート材種');
});

test('NC 刀片評級並列保留組裝，失配時多筆不代選，單一匹配才可換刀',async()=>{
  const page=await open('/CuttingData/NCSpotDrill/index.html?series=nc10&insert=N9MT080204CT-NC40&angle=90&material=stainless&diameter=6.3');
  changeMaterial(page,'carbonLow');
  checkFields(page,{insert:'N9MT080204CT-NC40',angle:90,diameter:6.3});
  for (const part of ['N9MT080208CT-NC40','N9MT080204CT-NC40','N9MT0802CT2T-H-NC40']) assert.ok(adviceText(page).includes(part));
  changeMaterial(page,'nonFerrous');
  checkFields(page,{insert:'N9MT080204CT-NC40',angle:90,diameter:6.3,vc:'',feedPerRev:''});
  assert.match(adviceText(page),/Pending manufacturer confirmation/);
  changeMaterial(page,'hardened');
  checkFields(page,{insert:'N9MT0802CT2T-H-NC5071',angle:90,diameter:6.3});
  page.fields.diameter.value='18';
  changeMaterial(page,'carbonLow');
  checkFields(page,{diameter:18,angle:90});
  assert.equal(page.fields.copyButton.disabled,true);
});

test('初篩缺漏或錯誤材料不套用範例，保留刀具尺寸，選材後可重新比對',async()=>{
  for(const [folder,diameter,angle,material] of [
    ['AceSpotDrill',5,60,'carbonLow'],['MicroSpotDrill',.5,90,'stainless'],
    ['NCSpotDrill',17,120,'carbonHigh'],['NCSpotDrill',6.3,145,'carbonLow']
  ]){
    const target=await spot(folder,diameter,angle,'');
    assert.equal(target.searchParams.has('material'),false);
    for(const bad of [null,'constructor']){
      if(bad) target.searchParams.set('material',bad);
      const page=await open(target);
      checkFields(page,{material:'',diameter,angle});
      assert.match(adviceText(page),/Select a workpiece material to check the insert grade/);
      assert.doesNotMatch(adviceText(page),/NC\d|XP\d/);
      assert.equal(page.fields.copyButton.disabled,true);
      if(folder!=='MicroSpotDrill') assert.equal(page.fields.rpm.textContent,'—');
      const message='Select a workpiece material to check the insert grade.';
      assert.match(page.api.translate(message),/被削材/);
      page.languageButtons[1].fire('click');
      assert.match(page.api.translate(message),/工件材料/);
      changeMaterial(page,material);
      checkFields(page,{material,diameter,angle});
      assert.doesNotMatch(adviceText(page),/Select a workpiece material/);
      assert.equal(page.location.searchParams.get('material'),material);
    }
  }
});

test('中心鑽分開顯示固定牌號與型錄用途，ACE、NC 倒角只在選材後才列對應牌號',()=>{
  const centerFinder=adapter('verified-adapters.js').create('centering',{core:products('ICenter/core.js'),data:products('ICenter/data.json')});
  const ic=flatten(centerFinder.filter({material:'P-carbon-lt03'}));
  assert.ok(ic.length);
  for(const row of ic){
    assert.ok(row.details.some(item=>item.label==='Grade'&&item.value));
    const status=row.id.endsWith('NC5074')?'Pending manufacturer confirmation':'Catalog p. 55';
    assert.ok(row.details.some(item=>item.label==='Applicability'&&item.value===status));
  }
  const finder=adapter('chamfer-adapter.js').create({
    aceData:vm.runInNewContext(read('Products/AceSpotDrill/product-dataV2.0.js')+';PRODUCT_PAGE_DATA'),
    aceGeometry:products('AceSpotDrill/chamfer-geometry.js'),
    ncData:products('NCSpotDrill/data.js'),ncCore:products('NCSpotDrill/core.js')
  });
  for(const group of finder.filter({angle:'90',material:'carbonLow'}).groups){
    for(const row of group.setups){
      if(group.id==='ace'){
        assert.match(row.label,/-090/);
        assert.equal(row.details.find(item=>item.label==='Recommended grade').value,'NC5254');
      } else if(group.id==='nc'){
        const grade=row.details.find(item=>item.label==='Grade').value;
        assert.ok(row.label.split(' · ')[0].endsWith('-'+grade));
      }
    }
  }
  assert.ok(flatten(finder.filter({angle:'90'})).every(row=>!row.details.some(item=>/grade/i.test(item.label))));
});

test('WSP 專用初篩連結可還原螺紋、牌號與語系，未列材料不沿用切削條件',async()=>{
  const target=await spot('NCSpotDrill',6.3,145,'carbonLow');
  const page=await open(target);
  const setup={operation:'wsp',series:'wsp0802',insert:'N9MT0802M06C-NC2033',diameter:6.3,angle:145};
  checkFields(page,{...setup,material:'carbonLow',vc:225,feedPerRev:.1});
  assert.match(adviceText(page),/Matching inserts NC2033/);
  checkLanguage(page);
  changeMaterial(page,'nonFerrous');
  checkFields(page,{...setup,vc:'',feedPerRev:''});
  assert.equal(page.fields.copyButton.disabled,true);
  assert.match(adviceText(page),/Pending manufacturer confirmation/);
  changeMaterial(page,'stainless');
  checkFields(page,{...setup,vc:115,feedPerRev:.06});
});

test('Micro 換料保留同一刀尖，合金鋼顯示兩個牌號的不同硬度上限，未填直徑暫存初篩料號',async()=>{
  const target=await spot('MicroSpotDrill',.5,90,'stainless');
  target.searchParams.delete('diameter');
  const page=await open(target);
  checkFields(page,{variant:''});
  page.fields.diameter.value='0.5';
  page.fields.diameter.fire('input');
  checkFields(page,{variant:'01X0082'});
  changeMaterial(page,'alloySteel');
  assert.match(adviceText(page),/NC2032 \(HRC &lt; 40\).*NC2035 \(HRC &lt; 50\)/);
  checkFields(page,{variant:'01X0082',diameter:.5,angle:90});
  changeMaterial(page,'nonFerrous');
  checkFields(page,{variant:'01X0220',diameter:.5,angle:90});
  assert.match(adviceText(page),/X060A90W010R XP9001/);
  changeMaterial(page,'alloySteel');
  checkFields(page,{variant:'',diameter:.5,angle:90});
});

test('中心鑽選材後先列同型式同 d1 的適用牌號，點擊才更換指定刀片並清除不相容刀柄', async()=>{
  const finder=adapter('verified-adapters.js').create('centering',{core:products('ICenter/core.js'),data:products('ICenter/data.json')});
  const choice={standard:'DIN',form:'AB',pilotDiameter:'2',material:'P-carbon-lt03'};
  const list=flatten(finder.filter(choice));
  assert.deepEqual(list.map(item=>item.id),['I9MT1003B0200-NC2057','I9MT12T2B0200-NC2033','I9MT08T1B0200-NC5074']);
  const target=new URL(list.at(-1).href,base);
  target.searchParams.set('holderId','00-99616-IC08-10F');
  target.searchParams.set('lang','zh-TW');
  const page=await open(target);
  const f=page.fields;
  assert.equal(f.gradeOptions.hidden,false);
  assert.match(f.gradeButtons.innerHTML,/I9MT1003B0200-NC2057/);
  assert.match(f.gradeButtons.innerHTML,/I9MT12T2B0200-NC2033/);
  assert.doesNotMatch(f.gradeButtons.innerHTML,/NC5074|R0200/);
  changeMaterial(page,'K-cast-iron');
  checkFields(page,{insertId:'I9MT08T1B0200-NC5074',holderId:'00-99616-IC08-10F',pilotDiameter:2});
  assert.doesNotMatch(f.gradeButtons.innerHTML,/NC2057/);
  const pick=id=>f.gradeButtons.fire('click',{closest:()=>({dataset:{gradeInsert:id}})});
  pick('I9MT1003B0200-NC2057');
  pick('I9MT12T2R0200-NC2033');
  checkFields(page,{insertId:'I9MT08T1B0200-NC5074'});
  pick('I9MT12T2B0200-NC2033');
  checkFields(page,{insertId:'I9MT12T2B0200-NC2033',holderId:'',pilotDiameter:2});
  assert.equal(f.gradeOptions.hidden,true);
  assert.equal(page.location.searchParams.get('insertId'),'I9MT12T2B0200-NC2033');
  changeMaterial(page,'M-stainless');
  assert.equal(f.gradeOptions.hidden,true);
  assert.equal(f.stainlessNotice.hidden,false);
  assert.match(page.api.translate(f.stainlessNotice.textContent),/內冷至少 5 bar/);
  assert.equal(finder.filter({...choice,material:'M-stainless'}).note,f.stainlessNotice.textContent);
  page.languageButtons[2].fire('click');
  assert.match(page.api.translate(f.stainlessNotice.textContent),/5 bar 以上/);
  changeMaterial(page,'P-high-alloy');
  assert.equal(f.stainlessNotice.hidden,true);
  target.searchParams.delete('insertId');
  target.searchParams.delete('holderId');
  const empty=await open(target);
  assert.equal(empty.fields.gradeOptions.hidden,false);
  assert.match(empty.fields.gradeButtons.innerHTML,/NC2057/);
  assert.equal(empty.fields.insertId.value,'');
});

test('同一倒角條件可帶入 ACE 與 NC 的專屬寬度、接觸位置及 Z 計算', async()=>{
  const links=chamfers();
  for(const [folder, setup, expected] of [
    ['AceSpotDrill',{insertSize:'SI06',chamferC:.5},[8356,417.8,-1.9]],
    ['NCSpotDrill',{series:'nc06',insert:'N9MT05T1CT-NC2071',holder:'00-99616-06-6',chamferWidth:.5},[16623,1662.3,-2.25]]
  ]){
    const page=await open(links.find(link=>link.pathname.includes(folder)));
    checkFields(page,{operation:'chamfering',angle:90,material:'carbonLow',diameter:4,contactReference:'middle',...setup});
    assert.deepEqual(['rpm','feedRate','zTarget'].map(key=>output(page,key)),expected);
    checkLanguage(page);
  }
});

test('Micro 初篩刀片與 i-Center 孔形還原，刀柄選擇及中點計算不由初篩代填', async()=>{
  const micro=await open(await spot('MicroSpotDrill',.5,90,'stainless'));
  checkFields(micro,{material:'stainless',angle:90,variant:'01X0082',diameter:.5,holder:'',rpm:''});
  micro.fields.holder.value='00-99619-X060-06';
  micro.fields.holder.fire('change');
  micro.fields.midpointButton.fire('click');
  assert.deepEqual(['resultRpm','resultFeed','resultDepth'].map(k=>output(micro,k)),[24000,120,.2]);
  checkLanguage(micro);
  const ic=await open(center());
  assert.match(adviceText(ic),/Catalog grade match.*NC2057.*I9MT1003B0250-NC2057/);
  assert.doesNotMatch(adviceText(ic),/Recommended grade/);
  checkFields(ic,{standard:'DIN',pilotDiameter:2.5,material:'P-carbon-lt03',insertId:'I9MT1003B0250-NC2057',holderId:'',rpm:''});
  assert.equal(ic.document.querySelector('input[name="holeForm"]:checked').value,'AB');
  ic.fields.holderId.value='00-99616-IC10-12F';
  ic.fields.holderId.fire('change');
  ic.fields.rangeStartButton.fire('click');
  ic.fields.depth.value='6';
  ic.fields.depth.fire('input');
  assert.deepEqual(['resultRpm','resultFeed','mobileZ'].map(k=>output(ic,k)),[4800,240,-6]);
  checkLanguage(ic);
  changeMaterial(ic,'M-stainless');
  checkFields(ic,{insertId:'I9MT1003B0250-NC2057',pilotDiameter:2.5,rpm:'',feed:''});
  assert.match(adviceText(ic),/Pending manufacturer confirmation/);
  assert.equal(ic.fields.rangeStartButton.disabled,true);
  assert.equal(ic.fields.catalogRanges.hidden,false);
  ic.fields.rangeStartButton.fire('click');
  checkFields(ic,{rpm:'',feed:''});
  assert.match(ic.fields.matchingMessage.textContent,/Dimension matches: 2 .*material: 0/);
  ic.languageButtons[1].fire('click');
  assert.match(ic.api.translate(ic.fields.matchingMessage.textContent),/尺寸符合 2 款.*有 0 款/);
  ic.languageButtons[2].fire('click');
  assert.match(ic.api.translate(ic.fields.matchingMessage.textContent),/寸法が一致する 2 点.*0 点/);
  const link=center();
  link.searchParams.delete('material');
  const noMaterial=await open(link);
  checkFields(noMaterial,{material:'',insertId:'I9MT1003B0250-NC2057'});
  assert.match(adviceText(noMaterial),/Select a workpiece material/);
  const noRange=await open('/CuttingData/ICenter/index.html?standard=DIN&form=R&pilotDiameter=1.5&insertId=I9MT1003R0150-NC2057&material=P-carbon-lt03&lang=ja');
  assert.match(adviceText(noRange),/Catalog grade match/);
  assert.match(adviceText(noRange),/Cutting values need separate confirmation/);
  assert.equal(noRange.fields.rangeStartButton.disabled,true);
  assert.equal(noRange.api.translate('Catalog grade match'),'カタログ記載の適合材種');
});

test('雕刻由初篩逐項帶入各系列刀片、角度、底形、材料、寬深與切削結果', async()=>{
  for(const [family,width,depth,angle,material,insertId,rpm,rate] of [
    ['X060',.2,.1,30,'carbon_steel','X060A30W020R|NC2032',24000,132],
    ['V045',.5,.1,45,'stainless_steel','V04506T1W06|NC9031',22500,652.5],
    ['V060',.3,.1,60,'stainless_steel','V06006T1W03|NC9036',21500,139.75],
    ['W060',.15,.1,60,'carbon_steel','W06004S101|NC2032',24000,204],
    ['N9MT-W',.5,.2,90,'alloy_steel','N9MT080201W|NC40',12500,175]
  ]){
    const target=await engrave(family,{width,depth,angle,material},insertId);
    const page=await open(target);
    const directory=family==='V045'?'V060':family.replace('-','');
    assert.equal(page.location.pathname,'/CuttingData/'+directory+'/index.html');
    checkFields(page,{width,depth,angle,material,insertId,form:target.searchParams.get('form')});
    assert.ok(page.fields.holderId.value);
    assert.deepEqual([output(page,'rpmOutput'),output(page,'feedOutput')],[rpm,rate]);
    checkLanguage(page,true);
  }
});

test('雕刻重配保留同刀型，清除分享連結中不屬於新配對的手動數值', async()=>{
  const baseURL='/CuttingData/X060/index.html?width=0.2&depth=0.1&angle=90&material=stainless_steel&rpm=32000&feed=0.009';
  for (const [insert,holder] of [['XP9001','00-99619-X060-06'],['NC2032','wrong']]) {
    const page=await open(baseURL+'&insertId=X060A90W020R%7C'+insert+'&holderId='+holder);
    checkFields(page,{insertId:'X060A90W020R|NC2032',rpm:24000,feed:0.006});
    for(const id of ['rpm','feed']) assert.equal(page.location.searchParams.has(id),false);
    assert.equal(page.fields.pairingNotice.hidden,false);
  }
  const original=await open(baseURL+'&insertId=X060A90W020R%7CNC2032&holderId=00-99619-X060-06');
  checkFields(original,{rpm:32000,feed:0.009});
  const shared=await open('/CuttingData/V060/index.html?width=0.8&depth=0.1&material=stainless_steel&insertId=V04506T1W06%7CNC9031');
  assert.match(shared.fields.engravingAdvice.innerHTML,/NC9031/);
  assert.doesNotMatch(shared.fields.engravingAdvice.innerHTML,/NC9036/);
});

test('先選雕刻刀片再補尺寸，空尺寸時保留料號且不產生切削值', async()=>{
  const insertId='X060A30W020R|NC2032';
  const page=await open(await engrave('X060',{angle:30,material:'carbon_steel'},insertId));
  checkFields(page,{insertId,rpm:'',feed:''});
  assert.equal(page.location.searchParams.get('insertId'),insertId);
  assert.equal(page.fields.copyButton.disabled,true);
  page.fields.width.value='0.2';
  page.fields.jobForm.fire('input',page.fields.width);
  checkFields(page,{insertId,rpm:24000});
});

test('初篩與詳細頁六種 ISO 色標一致，實際快選可連動八款工具的材料與選取狀態', async()=>{
  const colors=file=>Object.fromEntries([...read(file).matchAll(/\[data-iso=(\w)\]\s*\{([^}]+)\}/g)]
    .map(([,iso,style])=>[iso,style.replace(/\s+/g,'').replace(/;$/,'')]));
  const finder=colors('Machining/shared/precision-controls.css');
  assert.deepEqual(Object.keys(finder).sort(),[...'HKMNPS']);
  assert.deepEqual(finder,colors('CuttingData/calculator.css'));
  assert.deepEqual(finder,colors('Machining/shared/material-options.css'));
  const deburr=read('Machining/Deburring/finder.css');
  for(const key of 'PMKNH')assert.ok(deburr.includes('.deb-iso-'+key+'{'+finder[key]+'}'));
  for(const folder of ['AceSpotDrill','MicroSpotDrill','NCSpotDrill','ICenter','X060','V060','W060','N9MTW']){
    const page=await open('/CuttingData/'+folder+'/index.html?lang=ja');
    const group=page.materialControls();
    const field=page.fields.material;
    assert.equal(group.children.length,field.options.filter(o=>o.value).length,folder);
    const button=group.children.find(b=>b.dataset.value!==field.value);
    assert.ok(button,folder);
    group.fire('click',{closest:()=>button});
    assert.equal(field.value,button.dataset.value);
    assert.equal(button.getAttribute('aria-pressed'),'true');
    const option=field.options.find(o=>o.value===field.value);
    const iso=option.dataset.iso||option.label[0];
    assert.ok(finder[iso] && button.innerHTML.includes('data-iso="'+iso+'"'));
    if(page.fields.materialBadge)assert.equal(page.fields.materialBadge.dataset.iso,iso);
    else assert.equal(page.location.searchParams.get('material'),field.value);
  }
});
