/* 逐筆使用正式訂購碼，檢查換裝後的刀座、刃角、切削點和圖面引用。 */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const window = {};
for (const file of ['nineswiss.js','sections.js']) {
  vm.runInNewContext(fs.readFileSync(path.join(__dirname,'..',file),'utf8'), {window});
}
const product = id => window.NINE9_CATALOG_PRODUCTS.find(p => p.id === id);
const order = part => part.match(/（([^）]+)）$/)[1];

function render(data,row,id) {
  const tool = order(row.bar || row.head), holder = order(row.holder);
  const card = window.Nine9Sections.turning({id,data,name:id},tool,row.insert,holder);
  assert.match(card,/data-diagram-zoom aria-haspopup="dialog"/);
  assert.match(card,/viewBox="0 0 260 140"/);
  assert.match(card,/>D<\/text>/);
  assert.ok(card.includes(tool+' · '+row.insert) && card.includes(holder));
  assert.doesNotMatch(card,/undefined|NaN|Infinity|<image|<script/);
  for (const [,ref] of card.matchAll(/url\(#([^)]+)\)/g)) assert.ok(card.includes('id="'+ref+'"'),ref);
  return card.match(/<svg[\s\S]*?<\/svg>/)[0];
}

// 從兩條相鄰邊計算實際畫出的角度，不以圖中說明文字代替。
function checkAngle(svg,x,y,expected) {
  const tip = svg.split('data-tip-angle="')[1];
  assert.ok(tip.includes('transform="translate('+x+' '+y+')"'));
  const [,ax,ay,bx,by] = tip.match(/M0 0L([\d.]+) (-[\d.]+)L[\d.]+ -[\d.]+L([\d.]+) (-[\d.]+)Z/);
  const angle = Math.acos((ax*bx+ay*by)/(Math.hypot(ax,ay)*Math.hypot(bx,by)))*180/Math.PI;
  assert.ok(Math.abs(angle-expected)<.05,angle+'°');
}

test('DM12 外徑、切斷依機台選用圓柄或方柄，切斷刃上無鎖付孔', () => {
  const dm = product('nine-swiss-turning');
  assert.ok(dm.rows.length);
  for (const row of dm.rows) {
    const part = row.operation === '切斷';
    const svg = render(dm,row,part?'part':'turn');
    assert.ok(svg.includes(row.shank.startsWith('圓柄') ? 'data-shank="round"' : 'data-shank="square"'));
    if (part) {
      assert.match(svg,/M105 62H127M105 96H127/);
      const blade = svg.split('data-blade="n9c1">')[1].split('</g>')[0];
      assert.match(blade,/L126 62H106/);
      assert.doesNotMatch(blade,/<circle|<ellipse|data-tip-angle/);
    } else {
      assert.match(svg,/M96 50H208M96 108H208/);
      checkAngle(svg,96,50,{VBGT:35,VCGT:35,CCGT:80,DCMT:55}[row.insert.slice(0,4)]);
    }
  }
});

test('DL 刃尖位於下孔壁，刀座雙鎖付孔與工件中心線分離，尺寸依介面切換', () => {
  const dl = product('nine-swiss-boring');
  const shapes = new Set();
  for (const row of dl.rows) {
    const svg = render(dl,row,'bore');
    checkAngle(svg,103,113,80);
    assert.match(svg,/M103 45H162M103 113H162/);
    assert.match(svg,/M9 79H164/);
    assert.equal((svg.match(/<circle r="7.5"/g)||[]).length,2);
    shapes.add(svg);
  }
  assert.equal(shapes.size,6);
});
