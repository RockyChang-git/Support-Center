/* 孔加工工作台的跨頁回歸。使用真實的初篩連結、共用語言 API 與各產品型錄。
 * DOM 只模擬快選所需的公開控制項，切削值與適用條件仍由原始核心驗證。 */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const adapters = require('../Machining/shared/verified-adapters.js');
const source = file => fs.readFileSync(path.resolve(__dirname,file),'utf8');

function workbench(kind,lang) {
  const fields = new Map();
  function node() {
    return {
      children:[], attributes:{}, dataset:{}, events:{}, options:[], value:'', hidden:false,
      append(...items) { this.children.push(...items); },
      prepend(item) { this.children.unshift(item); },
      after(item) { this.next = item; }, before(item) { this.previous = item; },
      closest() { return this; }, classList:{add(){}},
      setAttribute(key,value) { this.attributes[key] = value; },
      addEventListener(key,handler) { this.events[key] = handler; },
      dispatchEvent(event) { this.lastEvent = event.type; }, focus() { this.focused = true; }
    };
  }
  const field = key => {
    if (!fields.has(key)) fields.set(key,node());
    return fields.get(key);
  };
  const main = Object.assign(node(),{
    dataset:{holeDetail:kind}, querySelector:field, querySelectorAll:() => [node(),node(),node()]
  });
  const document = Object.assign(node(),{
    readyState:'loading', querySelector:() => main, createElement:node, getElementById:field
  });
  const location = new URL('https://example.test/CuttingData/index.html?lang=' + lang);
  const context = vm.createContext({document,window:{},URL,location,Event,queueMicrotask});
  for (const file of ['../header/language.js','../Machining/shared/i18n/common.js','hole-detail.js']) {
    vm.runInContext(source(file),context,{filename:file});
  }
  return {field,ui:context.window.Nine9HoleDetail,api:context.window.NINE9_I18N,start:document.events.DOMContentLoaded};
}

for (const [kind,dir] of [['sd','SuperDrill'],['spd','SuperPowerDrill']]) {
  test(dir + ' 只提供型錄實際刀徑及同一刀徑的 T，改刀徑不覆寫孔深', () => {
    const core = require('./' + dir + '/core.js');
    const {tools} = core.normalizeCatalog(...['catalog','cutting-data'].map(key=>require('./'+dir+'/data/'+key+'.json')));
    const {field,ui} = workbench(kind,'ja');
    field('depth').value = '47';
    ui.drillSizes(tools);
    const picker = field('jobForm').children[0];
    const sizes = picker.children[2].children;
    const diameters = [...new Set(tools.map(tool=>tool.D))].sort((a,b)=>a-b);
    assert.deepEqual(sizes.map(item=>item.textContent),diameters.map(D=>'Ø '+D));
    for (const [index,item] of sizes.entries()) {
      const D = diameters[index];
      const depths = [...new Set(tools.filter(tool=>tool.D === D).map(tool=>tool.T))].sort((a,b)=>a-b);
      assert.equal(item.children[0].textContent,'T ' + depths.join(' / '));
      item.events.click();
      assert.equal(Number(field('diameter').value),D);
      assert.equal(field('diameter').lastEvent,'input');
      assert.equal(field('depth').value,'47');
    }
  });
}

test('NineBore 初篩的直柄與料號跨三語不變，快選只包含正式夾持選項', () => {
  const core = require('./NineBore/core.js');
  const model = core.normalize(...['product-inventory','clamping-data','cutting-data'].map(name=>require('./NineBore/data/'+name+'.json')),require('./NineBore/confirmed-specs.json'));
  const input = {diameter:'8',depth:'12',material:'Non-ferrous metal'};
  const {groups} = adapters.create('boring',{core,model}).filter(input);
  const setup = groups.find(group=>group.id === '99121').setups[0];
  const allowed = [...model.holders.map(item => item.id),'straight_shank'];
  for (const lang of ['en','zh-TW','ja']) {
    const {field,api,start} = workbench('boring',lang);
    const params = new URL(api.withLanguage(setup.href)).searchParams;
    assert.equal(params.get('lang'),lang);
    for (const [key,value] of Object.entries({...input,bar:setup.id,holderId:'straight_shank'})) assert.equal(params.get(key),value);
    const select = field('holderId');
    select.value = params.get('holderId');
    select.options = ['',...allowed].map((value,index)=>({value,index,textContent:value}));
    start();
    const choices = field('shankGroup').previous.children.slice(1);
    assert.equal(choices.length,allowed.length);
    assert.equal(choices.at(-1).attributes['aria-pressed'],'true');
    choices.forEach((choice,index)=>{
      choice.events.click();
      assert.equal(select.value,allowed[index]);
      assert.equal(select.lastEvent,'change');
    });
  }
});

test('NC Helix Drill 初篩與三語連結還原同一組刀具，功率與刀路快選沿用原控制項', () => {
  const core = require('./NCHelixDrill/core.js');
  const data = require('./NCHelixDrill/data.js');
  const {readHelixInitialQuery} = require('./NCHelixDrill/app.js');
  const input = {diameter:'20', depth:'20', material:'carbon025',coolant:'internal'};
  const setup = adapters.create('helix',{core,data}).filter(input).groups[0].setups[0];
  for (const lang of ['en','zh-TW','ja']) {
    const {field,api,start} = workbench('helix',lang);
    const url = new URL(api.withLanguage(setup.href));
    assert.equal(url.searchParams.get('lang'),lang);
    const query = readHelixInitialQuery(url.search,data);
    assert.deepEqual(query.invalid,[]);
    assert.deepEqual(query.values,{holeDiameter:'20',holeDepth:'20',material:input.material,coolant:input.coolant,toolId:setup.id});
    const select = field('power');
    const html = source('NCHelixDrill/index.html').match(/<select[^>]*id="power"[^>]*>(.*?)<\/select>/s)[1];
    select.options = [...html.matchAll(/<option value="(\d+)">([^<]+)<\/option>/g)].map(([,value,textContent])=>({value,textContent}));
    const slider = field('progress');
    slider.disabled = lang === 'ja';
    start();
    assert.equal(select.next.children.length,3);
    select.next.children.forEach((choice,index)=>{
      choice.events.click();
      assert.equal(select.value,String(index));
      assert.equal(select.lastEvent,'change');
    });
    slider.next.children.forEach((choice,index)=>{
      assert.equal(choice.disabled,slider.disabled);
      if (!slider.disabled) {
        choice.events.click();
        assert.equal(Number(slider.value),index*50);
        assert.equal(slider.lastEvent,'input');
      }
    });
    for (const text of ['Setup shortcuts','Hole size','Catalog diameters','Clamping shortcuts','Inspect tool position']) {
      assert.equal(api.translate(text) === text,lang === 'en');
    }
  }
});
