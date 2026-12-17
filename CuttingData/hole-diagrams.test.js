/* 驗證五款產品的實際繪圖程式、放大入口及各語系字典，數值不得沿用上一筆資料。 */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const sections = require('./hole-diagrams.js');
const helix = require('./NCHelixDrill/diagrams.js');
const {renderMccProfile} = require('./MCCThreadMill/app.js');
const mcc = require('./MCCThreadMill/data.js');
const read = file => fs.readFileSync(path.resolve(__dirname, file), 'utf8');

function verifyDrawing(markup) {
  assert.doesNotMatch(markup, /undefined|NaN|Infinity|<script|onerror=|<image/);
  for (const element of ['linearGradient','pattern','marker']) assert.ok(markup.includes('<'+element));
  const ids = [...markup.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
  assert.equal(ids.length, new Set(ids).size);
  for (const [,id] of markup.matchAll(/url\(#([^)]+)\)/g)) assert.ok(ids.includes(id),id);
}

test('SD、SPD 示意圖分開標示需求深度和型錄 T，外刃片數依實際刀體更新', () => {
  const host = {};
  const sd = {family:'sd',T:30};
  sections.render(host,{tool:sd,diameter:10,depth:24});
  verifyDrawing(host.innerHTML);
  assert.match(host.innerHTML,/ØD 10 mm · h 24 mm.*T 30 mm/);
  assert.match(host.innerHTML,/Drilling depth and cutting edges/);
  for (const peripheryQty of [1,2]) {
    sections.render(host,{tool:{family:'spd',T:100,peripheryQty},diameter:19,depth:75});
    verifyDrawing(host.innerHTML);
    assert.match(host.innerHTML,/ØD 19 mm · h 75 mm.*T 100 mm/);
    assert.match(host.innerHTML,/Drilling depth and pilot insert/);
    assert.equal((host.innerHTML.match(/<g transform="translate\(\d+ 143\)">/g)||[]).length,peripheryQty);
  }
  for (const values of [{tool:sd,diameter:null,depth:24},{tool:sd,diameter:10,depth:NaN},{tool:null,diameter:10,depth:24}]) {
    sections.render(host,values);
    assert.equal(host.hidden,true);
    assert.equal(host.innerHTML,'');
  }
});

test('兩款鑽頭逐筆核對型錄，中央定心刀片與外刃隨 SPD 型號變更', () => {
  const host = {}, pilots = new Map();
  for (const dir of ['SuperDrill','SuperPowerDrill']) {
    const {tools} = require('./'+dir+'/core.js').normalizeCatalog(require('./'+dir+'/data/catalog.json'),{});
    assert.ok(tools.length);
    for (const tool of tools) {
      sections.render(host,{tool,diameter:tool.D,depth:tool.T});
      const body = host.innerHTML;
      verifyDrawing(body);
      if (dir === 'SuperDrill') {
        assert.doesNotMatch(body,/fill="url\(#holeGold\)"/);
        assert.match(body,/fill="url\(#holeCarbide\)"/);
      } else {
        assert.match(body,/fill="url\(#holeGold\)"/);
        assert.equal((body.match(/translate\(\d+ 143\)/g)||[]).length,tool.peripheryQty,tool.id);
        const scale = body.match(/translate\(115 165\) scale\(([\d.]+) 1\)/)[1];
        if (pilots.has(tool.centerModel)) assert.equal(scale,pilots.get(tool.centerModel));
        pilots.set(tool.centerModel,scale);
      }
    }
  }
  assert.ok(Number(pilots.get('99307-CD8')) > Number(pilots.get('99307-CD6')));
});

test('NineBore 依搪桿系列顯示微調環與大徑刀頭', () => {
  const load = name => require('./NineBore/data/'+name+'.json');
  const {bars} = require('./NineBore/core.js').normalize(load('product-inventory'),load('clamping-data'),load('cutting-data'));
  assert.ok(bars.length);
  const host = {};
  for (const tool of bars) {
    sections.render(host,{tool,diameter:18,depth:20});
    verifyDrawing(host.innerHTML);
    assert.equal(host.innerHTML.includes('fill="url(#holeScale)"'),['99101','99121'].includes(tool.series),tool.id);
    assert.equal(host.innerHTML.includes('fill="url(#holeCarbide)"'),tool.series === '99151',tool.id);
    assert.equal(host.innerHTML.includes('M88 54H142V124'),/^00-99146-.*A$/.test(tool.id),tool.id);
  }
});

test('NineBore 僅標註計算核心已算出的單邊餘量，移除預孔即清空舊值', () => {
  const host = {}, job = {tool:{series:'A'},diameter:8,depth:12};
  sections.render(host,{...job,prebore:7.8,ae:(8-7.8)/2});
  verifyDrawing(host.innerHTML);
  assert.match(host.innerHTML,/d₀ 7.8 mm · Ae 0.1 mm/);
  for (const invalid of [{},{prebore:7.8,ae:null},{prebore:9,ae:-0.5},{prebore:'<script>',ae:1}]) {
    sections.render(host,{...job,...invalid});
    assert.equal(host.hidden,false);
    assert.doesNotMatch(host.innerHTML,/Ae [\d.-]+ mm|<script>/);
    assert.match(host.innerHTML,/Enter the pre-bore diameter/);
  }
});

test('NC Helix 俯視維持 D 與 Dc 比例，剖面依刀尖進度更新，未確認 Pitch 不顯示剖面', () => {
  const input = {diameter:20,dc:12,depth:10,turns:5,actualPitch:2};
  const start = helix.renderTop({...input,progress:0});
  const quarter = helix.renderTop({...input,progress:5});
  verifyDrawing(start);
  verifyDrawing(quarter);
  assert.match(start,/translate\(286 145\).*rotate\(0\)/);
  assert.match(quarter,/translate\(250 109\).*rotate\(0\)/);
  assert.match(start,/r="54" fill="url\(#helixTopSteel\)"/);
  const {tools} = require('./NCHelixDrill/data.js');
  for (const {series,dc,dmin} of tools) {
    const view = helix.renderTop({...input,series,dc,diameter:dmin,progress:0});
    verifyDrawing(view);
    assert.ok(view.includes('>'+series+'</text>'));
    assert.equal(view.includes('M4 0Q44 3 96 22'),series === '99321');
    assert.equal(view.includes('M31 46H69V67'),series === '99323');
  }
  assert.equal(helix.renderTop({...input,progress:0,series:'<script>'}),start);
  for (const progress of [0,50,100]) {
    const result = helix.renderSection({...input,progress});
    verifyDrawing(result);
    assert.ok(result.includes('Tool-tip Z '+(-progress/10)+' mm'));
  }
  assert.doesNotMatch(helix.renderSection({...input,actualPitch:NaN}),/helixSectionSteel/);
  assert.match(read('NCHelixDrill/app.js'),/motionZoom"\).addEventListener\("click", stopPlayback\)/);
});

test('MCC 各表列配對使用本列加工面、刀片直徑及牙型角，錐牙和平行牙輪廓有別', () => {
  const sides = new Set(), angles = new Set();
  for (const row of mcc.rows) {
    const standard = mcc.standards.find(item => item.id === row.standard);
    for (const id of row.insertIds) {
      const insert = mcc.inserts.find(item => item.id === id);
      const body = renderMccProfile(row.side,standard,insert);
      verifyDrawing(body);
      assert.ok(body.includes((row.side === 'internal' ? 'Internal' : 'External')+' thread insert selection'));
      assert.ok(body.includes('ØD '+insert.diameter+' mm'));
      assert.ok(body.includes('>'+standard.angle+'°<'));
      sides.add(row.side);
      angles.add(standard.angle);
    }
  }
  assert.deepEqual([...angles].sort(),[55,60]);
  assert.equal(sides.size,2);
  const render = kind => renderMccProfile('internal',{angle:55,kind},mcc.inserts[0]);
  assert.notEqual(render('parallel'),render('tapered'));
  assert.equal(renderMccProfile('internal',{angle:'<img>'},mcc.inserts[0]),'');
});

test('五款均有鍵盤可操作的放大按鈕，三種語系沿用同一組圖名及尺寸文字', () => {
  const api = {language:'en'};
  const context = vm.createContext({window:{NINE9_I18N:api},document:{addEventListener(){}}});
  for (const script of ['../Machining/shared/i18n/common.js','hole-diagrams.js','i18n/helix-thread.js']) vm.runInContext(read(script),context);
  for (const dir of ['SuperDrill','SuperPowerDrill','NineBore','NCHelixDrill','MCCThreadMill']) {
    const html = read(dir+'/index.html');
    assert.match(html,/href="\.\.\/diagram-viewer.css"/);
    assert.match(html,/defer src="\.\.\/diagram-viewer.js"/);
    assert.match(html,/<button type="button" [^>]*data-diagram-zoom[^>]*aria-haspopup="dialog"/);
    if(!['MCCThreadMill','NCHelixDrill'].includes(dir)) {
      assert.match(html,/defer src="\.\.\/hole-diagrams.js"/);
      assert.match(read(dir+'/app.js'),/Nine9HoleDiagrams\?\.render/);
    }
  }
  const titles = ['Drilling depth and cutting edges','Drilling depth and pilot insert','Boring diameter and radial stock','Catalog drilling depth','Schematic only.','Helical milling top view','Helical milling side view','Internal thread','External thread'];
  for(const title of titles) {
    const translations = ['zh-TW','ja','en'].map(lang => {api.language=lang; return api.translate(title);});
    assert.equal(translations[2],title);
    assert.equal(new Set(translations).size,3,title);
  }
});
