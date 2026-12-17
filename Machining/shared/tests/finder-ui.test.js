/* 以正式選型核心及型錄檢查畫面設定，避免範例、結果欄位或工法圖片與實際選項脫節。 */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { settings, sections, image, columns, narrow } = require('../finder-ui.js');
const verified = require('../verified-adapters.js');
const swiss = require('../swiss-er-adapter.js');
const root = path.resolve(__dirname, '../../..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const load = file => require(path.join(root, 'CuttingData', file));

function catalog(name) {
  const window = {};
  vm.runInNewContext(read('CuttingData/Catalog/' + name + '.js'), { window });
  return window.NINE9_CATALOG_PRODUCTS;
}
const chamfer = require('../chamfer-adapter.js').create({
  aceData: vm.runInNewContext(read('Products/AceSpotDrill/product-dataV2.0.js') + '\nPRODUCT_PAGE_DATA'),
  aceGeometry: load('AceSpotDrill/chamfer-geometry.js'),
  ncData: load('NCSpotDrill/data.js'), ncCore: load('NCSpotDrill/core.js')
});
const adapters = {
  centering: verified.create('centering', { core: load('ICenter/core.js'), data: load('ICenter/data.json') }),
  boring: verified.create('boring', {
    core: load('NineBore/core.js'), inventory: load('NineBore/data/product-inventory.json'),
    clamping: load('NineBore/data/clamping-data.json'), cutting: load('NineBore/data/cutting-data.json'),
    confirmed: load('NineBore/confirmed-specs.json')
  }),
  helix: verified.create('helix', { core: load('NCHelixDrill/core.js'), data: load('NCHelixDrill/data.js') }),
  threading: verified.create('threading', { core: load('MCCThreadMill/core.js'), data: load('MCCThreadMill/data.js') }),
  turning: swiss.create('turning', catalog('nineswiss')),
  er: swiss.create('er', catalog('ergo')),
  chamfering: require('../edge-adapter.js').create(chamfer, catalog('chamfer'))
};

test('材料色標與正式型錄選項一一對應，RC 用自身材料值，兩組倒角不混用', () => {
  for (const [key, expected] of Object.entries({centering:'PPPPMKN', boring:'PPMKNH', helix:'PPPPPMKNNSSH', chamfering:'PPPPMKNSSH'})) {
    const field = adapters[key].fields({}).find(f => f.id === 'material');
    assert.equal(field.options.filter(o => o.value).map(o => o.iso).join(''), expected, key);
  }
  const rc = adapters.chamfering.fields({application:'rounding', product:'corner-rounding-rc'}).find(f => f.id === 'rcMaterial');
  assert.equal(rc.options.filter(o => o.value).map(o => o.iso).join(''), 'PPPMKNNNSH');
});

test('銑削與鑽孔的快選改動原欄位，保留再按一次清除、重設及切換語系', () => {
  const events = {};
  function element() {
    return {children:[], dataset:{}, append(child){this.children.push(child);},
      addEventListener(type, fn){this[type] = fn;}, setAttribute(key,val){this[key] = val;}};
  }
  const document = {createElement:element, addEventListener(type,fn){events[type]=fn;}};
  const window = {NINE9_I18N:{translate:s=>s}};
  vm.runInNewContext(read('Machining/shared/material-options.js'),{document,window,Event});
  const select = {id:'material', labels:[{}], value:'', after(group){this.group=group;},
    dispatchEvent(event){assert.equal(event.type,'input'); assert.equal(event.bubbles,true);sync();}};
  const sync = window.mountFinderMaterials(select,[{id:'SCM440',iso:'P',label:'P · Alloy steel · SCM440'}]);
  const [all, steel] = select.group.children;
  sync();
  assert.equal(select.hidden,true);
  assert.equal(steel.children[0].dataset.iso,'P');
  steel.click();
  assert.equal(select.value,'SCM440');
  assert.equal(steel['aria-pressed'],'true');
  window.NINE9_I18N.translate = s=>s.replace('Alloy steel','合金鋼');
  events['nine9:languagechange']();
  assert.equal(steel.children[1].textContent,'合金鋼 · SCM440');
  steel.click();
  assert.equal(select.value,'');
  assert.equal(all['aria-pressed'],'true');
  select.value='SCM440';
  sync();
  assert.equal(steel['aria-pressed'],'true');
  all.click();
  assert.equal(select.value,'');
});

for (const [key, adapter] of Object.entries(adapters)) {
  test(key + ' 所有範例均能呈現已選條件和相符料號，並交接至正式切削資料', () => {
    assert.ok(settings[key].examples.length);
    for (const [title, values] of settings[key].examples) {
      const fields = sections(key, adapter.fields(values), values).flatMap(section => section.items);
      assert.equal(new Set(fields.map(f => f.id)).size, fields.length, title);
      for (const [id, value] of Object.entries(values)) {
        const field = fields.find(item => item.id === id);
        assert.ok(field, title + ' / ' + id);
        if (field.options) assert.ok(field.options.some(option => option.value === value), title + ' / ' + value);
      }
      const result = adapter.filter(values);
      assert.equal(result.errors.length, 0, title);
      const groups = narrow(result.groups, values);
      assert.ok(groups.length, title);
      for (const group of groups) {
        const [first] = columns(key, group);
        for (const setup of group.setups) {
          assert.ok(setup.id && first.read(setup), title);
          const url = new URL(setup.href, 'https://example.test');
          assert.match(url.pathname, /^\/CuttingData\//);
          assert.ok(url.searchParams.size && fs.existsSync(path.join(root, url.pathname)), setup.href);
        }
      }
    }
  });
}

test('各工法示意圖與孔徑深度圖均有對應資源，尺寸與系列條件依用途分組', () => {
  for (const [key, adapter] of Object.entries(adapters)) {
    const fields = adapter.fields({});
    const groups = sections(key, fields, {});
    if (settings[key].dimensions) {
      const dims = groups.find(section => section.kind === 'dimensions');
      assert.deepEqual(dims.items.map(f => f.id), ['diameter', 'depth']);
      assert.ok(fs.existsSync(path.resolve(__dirname, '../operation-images/' + key + '-dimensions.svg')));
    }
    const id = settings[key].visual;
    if (!id) continue;
    const options = fields.find(f => f.id === id).options;
    const pictures = options.filter(o => o.value).map(o => image(key, id, o.value));
    assert.equal(image(key, id, ''), '');
    assert.equal(new Set(pictures).size, pictures.length);
    for (const picture of pictures) {
      const file = new URL(picture, 'https://example.test/Machining/' + key + '/index.html');
      assert.match(file.pathname, /\.(png|svg)$/);
      assert.ok(fs.existsSync(path.join(root, file.pathname)), picture);
    }
  }
  const ids = (key, values) => sections(key, adapters[key].fields(values), values).flatMap(s => s.items.map(f => f.id));
  assert.ok(!ids('turning', { application: 'boring' }).includes('dmInsert'));
  assert.ok(!ids('turning', { application: 'parting' }).includes('dlFit'));
  assert.ok(!ids('er', { erApplication: 'icenter' }).includes('erDiameter'));
  assert.ok(!ids('centering', { standard: 'ANSI' }).includes('form'));
  assert.ok(ids('chamfering', { application: 'rounding' }).includes('radius'));
});

test('中心鑽只標示型錄明列的材料牌號，倒角選料時顯示相符牌號', () => {
  for (const item of adapters.centering.fields({}).find(f=>f.id==='material').options.filter(o=>o.value)) {
    const groups=adapters.centering.filter({material:item.value}).groups;
    assert.ok(groups.length);
    for (const group of groups) {
      const grade=columns('centering',group).find(col=>col.label==='Grade');
      for (const s of group.setups) {
        assert.ok(grade.read(s));
        const approved = item.iso==='P' && grade.read(s)==='NC2057' ||
          ['P','K'].includes(item.iso) && grade.read(s)==='NC2033';
        assert.equal(grade.sub(s),approved ? 'Catalog p. 55' : 'Pending manufacturer confirmation');
      }
    }
  }
  const {groups}=adapters.chamfering.filter({application:'chamfering',angle:'90',material:'carbonLow',width:'0.1'});
  for (const [id,label] of [['ace','Recommended grade'],['nc','Grade']]) {
    const group=groups.find(row=>row.id===id);
    assert.ok(group?.setups.length,id);
    const cols=columns('chamfering',group);
    assert.ok(cols.length<=6);
    const grade=cols.find(col=>col.label===label);
    assert.ok(group.setups.every(s=>grade.read(s)));
  }
});

test('比較欄位有實際資料，搜尋支援型號與次要資料，置頂選取列不更動原始排序', () => {
  for (const [key, adapter] of Object.entries(adapters)) {
    const { groups } = adapter.filter({});
    assert.ok(groups.length);
    for (const group of groups) {
      const cols = columns(key, group);
      assert.ok(cols.length > 1);
      for (const col of cols) {
        assert.ok(group.setups.some(s => col.read(s)), key + ' / ' + group.id + ' / ' + col.label);
        if (col.sub) assert.ok(group.setups.every(s => col.sub(s)), group.id);
      }
      const original = group.setups.map(s => s.id);
      const chosen = group.setups.at(-1);
      const values = { seriesId: group.id, ['pick_' + group.id]: chosen.id };
      for (const lookup of ['', chosen.label, chosen.details[0].value]) {
        const result = narrow(groups, { ...values, lookup: '  ' + lookup.toLowerCase() + ' ' });
        assert.equal(result.length, 1);
        assert.equal(result[0].setups[0].href, chosen.href);
      }
      assert.deepEqual(group.setups.map(s => s.id), original);
    }
    assert.equal(narrow(groups, { lookup: 'not-a-real-nine9-part' }).length, 0);
  }
});

test('英、繁中與日文的結果標題和頁次皆可切換，數量不隨語系改變', () => {
  const translate = ['en', 'zh-TW', 'ja'].map(language => {
    const env = { window: { NINE9_I18N: { language } }, document: { addEventListener() {} } };
    for (const name of ['common', 'finder']) vm.runInNewContext(read('Machining/shared/i18n/' + name + '.js'), env);
    return env.window.NINE9_I18N.translate;
  });
  for (const source of [...Object.values(settings).map(s => s.heading), 'Show all 23', '11–20 of 23']) {
    const labels = translate.map(fn => fn(source));
    assert.equal(labels[0], source);
    assert.equal(new Set(labels).size, 3, source);
    if (source.includes('23')) assert.ok(labels.every(text => text.includes('23')));
  }
});
