/* 使用正式選項與切削表開啟去毛邊詳頁，只替身處理 DOM、ISO 按鈕和換算元件掛載。 */
'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

async function detail(family, search = '') {
  const id = family + '-deburring';
  const nodes = new Map();
  const conversions = [];
  let side;
  const get = name => {
    if (!nodes.has(name)) nodes.set(name, {
      id:'deb-' + name, value: '', textContent: '', validity: {valid:true}, events: {},
      set checked(on) { if (on) side = name; },
      get checked() { return side === name; },
      setAttribute() {},
      addEventListener(event, listener) { this.events[event] = listener; },
      querySelector(selector) { return get(selector.replace(/^#deb-/, '')); },
      set innerHTML(html) {
        this.html = html;
        // 重繪後移除舊選項，未指定 selected 的選單依原生行為取第一項。
        if (name === 'results') {
          nodes.delete('pick-' + id);
          nodes.delete('info-' + id);
        }
        for (const [, key, list] of html.matchAll(/<select [^>]*id="deb-([^"]+)"[^>]*>([\s\S]*?)<\/select>/g)) {
          const options = [...list.matchAll(/<option value="([^"]*)"( selected)?>/g)];
          get(key).value = (options.find(o => o[2]) || options[0])?.[1] ?? '';
        }
      },
      get innerHTML() { return this.html || ''; }
    });
    return nodes.get(name);
  };
  const window = {Nine9Cutting: {
    mount(element, setup) { assert.ok(element); conversions.push(setup); },
    materials(select) { assert.equal(select,get('material')); return () => {}; }
  }};
  const context = vm.createContext({window});
  for (const file of ['deburring.js','deburring-view.js']) {
    vm.runInContext(fs.readFileSync(path.join(__dirname, '..', file), 'utf8'), context, {filename:file});
  }
  const products = window.NINE9_CATALOG_PRODUCTS;
  const product = products.find(p => p.id === id);
  const link = (product, values) => '?' + new URLSearchParams({product, ...values});
  await window.renderCatalogTool(get('host'), {product, products, mode:'detail',
    query:new URLSearchParams(search), detailUrl:link, finderUrl:link});
  function choose(key, value, quick = false) {
    const target = get(key);
    assert.ok(!target.disabled, key + ' 須可操作');
    target.value = value;
    // 原生下拉會先冒泡 input，材料色塊只會送出 change。
    if (!quick) get('form').events.input({target});
    target.events.change?.({target});
  }
  function click(key) {
    const target = get(key);
    const listener = target.events.click || target.onclick;
    assert.equal(typeof listener,'function','找不到按鈕事件 #deb-'+key);
    listener({target});
  }
  return {get, choose, conversions, click,
    grade:() => get('grade').value, insert:() => get('pick-' + id).value,
    selected:() => product.rows.find(row => row.code === get('pick-' + id).value)};
}

const backLink = 'side=back&angle=90&material=carbon-steel&insert=01R4301';
function checkLinks(page,material,insert) {
  for (const key of ['permalink','compare']) {
    const link = new URL(page.get(key).href,'https://support.example');
    assert.equal(link.searchParams.get('insert'),insert);
    assert.equal(link.searchParams.get('material'),material);
    assert.equal(link.searchParams.has('grade'),false,'自動建議不得變成回傳網址的手動牌號');
  }
}
test('MCC 背面初篩直接顯示 NC2032，快速切換非鐵金屬顯示 XP9000，清除材料解除牌號限制', async () => {
  const page = await detail('mcc',backLink);
  assert.ok(page.get('back').checked);
  assert.equal(page.grade(),'NC2032');
  assert.equal(page.insert(),'01R4301');
  assert.ok(page.get('advice').innerHTML.includes(page.selected().insert));
  checkLinks(page,'carbon-steel','01R4301');
  assert.equal(page.conversions.length,1);
  page.choose('material','non-ferrous-metals',true);
  assert.equal(page.grade(),'XP9000');
  assert.equal(page.insert(),'01R4302');
  assert.ok(page.get('advice').innerHTML.includes(page.selected().insert));
  checkLinks(page,'non-ferrous-metals','01R4302');
  assert.equal(page.selected().grade,'XP9000');
  assert.equal(page.selected().angle,'90°');
  assert.ok(page.get('back').checked);
  page.choose('material','carbon-steel');
  assert.equal(page.grade(),'NC2032');
  assert.equal(page.insert(),'01R4301');
  checkLinks(page,'carbon-steel','01R4301');
  page.choose('material','');
  assert.equal(page.grade(),'');
  assert.ok(!page.get('grade').disabled);
  assert.doesNotMatch(page.get('permalink').href,/grade=|material=/);
});

test('MCC 同刀座有兩種直徑時，換材質保持所選刀徑、角度及刀座', async () => {
  for (const [steel,nonferrous] of [['01R2601','01R2602'],['01R2603','01R2604']]) {
    const page = await detail('mcc','material=carbon-steel&insert='+steel);
    const original = page.selected();
    page.choose('material','non-ferrous-metals');
    assert.equal(page.insert(),nonferrous);
    for (const key of ['diameter','angle','holder']) assert.equal(page.selected()[key],original[key]);
    page.choose('material','carbon-steel',true);
    assert.equal(page.insert(),steel);
  }
});

test('NC 非鐵金屬使用 XP9001，改材料重新查表，缺資料與六刃不會產生換算', async () => {
  const page = await detail('nc','angle=90&material=non-ferrous-metals&insert=01X912');
  assert.equal(page.grade(),'XP9001');
  assert.equal(page.insert(),'01X912');
  checkLinks(page,'non-ferrous-metals','01X912');
  assert.equal(page.conversions.at(-1).teeth,3);
  page.choose('material','stainless-steel');
  assert.equal(page.grade(),'NC2032');
  assert.equal(page.selected().grade,'NC2032');
  page.choose('flutes','6');
  assert.equal(page.selected().flutes,'6 刃');
  const count = page.conversions.length;
  page.choose('material','non-ferrous-metals',true);
  assert.equal(page.grade(),'XP9001');
  assert.equal(page.insert(),'');
  page.choose('material','hardened-steel');
  assert.equal(page.grade(),'');
  assert.equal(page.insert(),'');
  assert.equal(page.conversions.length,count);
  page.choose('material','',true);
  assert.equal(page.grade(),'');
});

test('NC 從正面切換到未確認的加工面應清空自動牌號，回正面重新查表', async () => {
  const page = await detail('nc','material=carbon-steel&insert=01X611');
  for (const [side, grade] of [['back',''],['both',''],['front','NC2032']]) {
    const target = page.get(side);
    target.checked = true;
    page.get('form').events.input({target});
    assert.equal(page.grade(), grade);
    assert.equal(page.insert(), grade ? '01X611' : '');
  }
  assert.equal(page.conversions.length, 2);
});

test('兩個系列分開查 P、M、K、N、H 材料，選單與實際列出的刀片牌號一致', async () => {
  for (const family of ['mcc','nc']) {
    const page = await detail(family);
    const grades = {
      'carbon-steel':'NC2032', 'alloy-steel':'NC2032', 'stainless-steel':'NC2032', 'cast-iron':'NC2032',
      'non-ferrous-metals': family === 'nc' ? 'XP9001' : 'XP9000',
      'hardened-steel': family === 'nc' ? '' : 'NC2032'
    };
    for (const [material,grade] of Object.entries(grades)) {
      const count = page.conversions.length;
      page.choose('material',material);
      assert.equal(page.grade(),grade,family+' '+material);
      assert.equal(page.selected()?.grade ?? '', grade);
      assert.equal(page.conversions.length,count + (grade ? 1 : 0));
    }
  }
});

test('材料未指定時可手選牌號，範例和重設各自同步刀片、材料與牌號', async () => {
  for (const [family,manual,example,material,grade,insert] of [
    ['mcc','XP9000','rear','stainless-steel','NC2032','01R4301'],
    ['mcc','XP9000','edge','stainless-steel','NC2032','01R4301'],
    ['nc','NC2032','fine','non-ferrous-metals','XP9001','01X912']
  ]) {
    const page = await detail(family);
    assert.equal(page.grade(),'');
    page.choose('grade',manual);
    assert.equal(page.grade(),manual);
    assert.equal(page.selected().grade,manual);
    assert.equal(new URLSearchParams(page.get('permalink').href).get('grade'),manual);
    assert.equal(page.conversions.length,0);
    page.click(example);
    assert.equal(page.get('material').value,material);
    assert.equal(page.grade(),grade);
    assert.equal(page.insert(),insert);
    assert.equal(page.conversions.length,1);
    page.click('reset');
    assert.equal(page.get('material').value,'');
    assert.equal(page.grade(),'');
    assert.ok(page.get('front').checked);
    page.choose('grade',manual);
    assert.equal(page.selected().grade,manual);
  }
});

test('明確指定的牌號或刀片與材料衝突時保留錯誤，不以另一片產生計算', async () => {
  for (const [family,query] of [
    ['mcc',backLink+'&grade=XP9000'],
    ['mcc','side=back&angle=90&material=non-ferrous-metals&insert=01R4301'],
    ['nc','material=non-ferrous-metals&grade=NC2032'],
    ['nc','material=carbon-steel&insert=01X912']
  ]) {
    const page = await detail(family,query);
    const warning = page.get('error').textContent || page.get('results').innerHTML +
      page.get('info-'+family+'-deburring').innerHTML + page.get('advice').innerHTML;
    assert.match(warning,/grade differs|does not match|unknown filter|conflict|role="alert"|incompatible|deb-apply-grade/i,query);
    assert.equal(page.insert(),'',query);
    assert.equal(page.conversions.length,0,query);
    page.click('reset');
    assert.equal(page.get('error').textContent,'');
    assert.equal(page.grade(),'');
  }
});

test('網址牌號與材料不一致時，必須按下採用建議才啟用正確牌號的刀片', async () => {
  const page = await detail('mcc', backLink + '&grade=XP9000');
  assert.match(page.get('advice').innerHTML,/id="deb-apply-grade"/);
  assert.equal(page.grade(),'XP9000');
  assert.equal(page.conversions.length,0);
  page.click('apply-grade');
  assert.equal(page.grade(),'NC2032');
  assert.equal(page.insert(),'01R4301');
  assert.equal(page.conversions.length,1);
  checkLinks(page,'carbon-steel','01R4301');
});
