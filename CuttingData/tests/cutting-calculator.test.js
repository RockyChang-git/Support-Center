'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const {calculate,range} = require('../calculator.js');
const mill = require('../PowerMill/catalog.js');
const read = file => fs.readFileSync(path.join(__dirname,'..',file),'utf8');
const sample = {diameter:16,teeth:3,feedUnit:'fz',vc:[80,150],feed:[.03,.07],slotFactor:.7};

test('銑削以未捨入的 S 計 F，僅在選擇開槽後套用型錄降幅', () => {
  const params = {vc:'８０',feed:'0.03'};
  const result = calculate(sample,params);
  assert.equal(result.rpm,80000/(16*Math.PI));
  assert.equal(result.rate,result.rpm*3*.03);
  assert.equal(calculate(sample,{...params,slot:true}).rate,result.rate*.7);
  assert.equal(calculate({...sample,slotFactor:undefined},{...params,slot:true}).error,'incomplete');
  assert.equal(calculate(sample,{...params,limit:'1500'}).error,'limit');
  assert.ok(!calculate(sample,{...params,limit:'1600'}).error);
});

test('確定的轉速直接換算，不借用直徑，區分每刃及每轉進給', () => {
  const c = {rpm:[8000,40000],feedUnit:'fz',teeth:3,feed:[.005,.05]};
  const v = {rpm:'8000',feed:'.005'};
  assert.deepEqual(calculate(c,v),{rpm:8000,rate:120});
  assert.equal(calculate({...c,teeth:6},v).rate,240);
  assert.equal(calculate({...c,feedUnit:'f'},v).rate,40);
  assert.equal(calculate({...c,teeth:0},v).error,'incomplete');
  assert.equal(calculate({...c,vc:[1,2]},v).error,'incomplete');
  assert.equal(calculate(c,{...v,rpm:40001}).error,'outside');
});

test('空白、負數、單位文字、科學記號、超限值不得留下舊結果', () => {
  for (const value of ['',0,'0.0','1e2','120 rpm','-30','Infinity','NaN',79.9999,151]) {
    const blocked = calculate(sample,{vc:value,feed:.04});
    assert.ok(blocked.error);
    assert.equal(blocked.rpm,undefined);
    assert.equal(blocked.rate,undefined);
  }
  assert.equal(calculate(sample,{vc:100,feed:.071}).error,'outside');
  assert.equal(calculate(sample,{vc:100,feed:.04,limit:'et'}).field,'limit');
  assert.equal(calculate({...sample,diameter:undefined},{vc:100,feed:.04}).error,'missing');
  for (const text of ['10~20~30','0~80','80~60','x','80–','']) assert.equal(range(text),null);
});

test('NineSwiss 僅接受指定工件直徑、每轉進給與已確認限速', () => {
  const c = {turning:true, manual:true, feedUnit:'f'};
  const v = {diameter:20,vc:50,feed:.1,limit:1000};
  const n = 50000/(20*Math.PI);
  assert.deepEqual(calculate(c,v),{rpm:n,rate:n*.1});
  for (const key of Object.keys(v)) assert.ok(calculate(c,{...v,[key]:''}).error);
  for (const invalid of [{diameter:5},{feedUnit:'fz',teeth:1},{vc:[20,50]}]) {
    assert.equal(calculate({...c,...invalid},v).error,'incomplete');
  }
  assert.equal(calculate(c,{...v,diameter:0}).error,'positive');
  assert.equal(calculate(c,{...v,diameter:10}).error,'limit');
});

test('46 支 Power Mill 刀體逐筆檢查有效切削列及 A 系列降幅來源', async () => {
  const {holders,cutting} = await mill.load();
  const factor = cutting.series_A.notes.find(row=>row.feed_reduction_percent != null);
  assert.equal(Number(factor.remaining_feed_factor),1-factor.feed_reduction_percent/100);
  assert.equal(holders.length,46);
  for (const h of holders) {
    for (const m of h.materials.filter(m=>m.inserts.length)) {
      const vc=range(m.vc),feed=range(m.fz);
      assert.ok(vc && feed);
      const c={vc,feed,feedUnit:'fz',teeth:h.teeth,diameter:h.series==='A'?Number(h.diameter):undefined};
      const input={vc:vc[0],feed:feed[0]};
      if (h.series==='C') assert.equal(calculate(c,input).error,'missing');
      const r=calculate(c,{...input,diameter:8});
      assert.ok(r.rate > 0 && r.rpm > 0,h.part);
    }
  }
});

test('ER 只核對肩銑完整列，長刀未輸入上限時不得換算', () => {
  const window={};
  vm.runInNewContext(read('Catalog/ergo.js'),{window});
  const p=window.NINE9_CATALOG_PRODUCTS.find(row=>row.id==='ergo-er');
  const tools=p.rows.filter(h=>h.diameter!=null);
  assert.equal(tools.length,16);
  for (const h of tools) for (const [,speed,fz] of p.tables[1].rows) {
    const vc=range(speed),feed=range(fz);
    const c={diameter:h.diameter,feedUnit:'fz',teeth:h.teeth,vc,feed,requireLimit:h.part.endsWith('L')};
    const inputs={vc:vc[0],feed:feed[0]};
    if(c.requireLimit) assert.equal(calculate(c,inputs).error,'missing');
    const res=calculate(c,{...inputs,limit:100000});
    assert.equal(res.rate,1000*vc[0]/(Math.PI*h.diameter)*h.teeth*feed[0]);
  }
});

test('三語字典包含換算錯誤、工件直徑及材料快選名稱', () => {
  const api = {language:'en'};
  const ctx={window:{NINE9_I18N:api},document:{addEventListener(){}}};
  vm.runInNewContext(read('../Machining/shared/i18n/common.js'),ctx);
  vm.runInNewContext(read('i18n/calculator.js'),ctx);
  for(const text of ['Workpiece cutting Ø','Feed per revolution f','Feed per tooth fz','Material shortcuts',
    'Speed and feed calculator','Calculated speed exceeds the confirmed limit. Check the cutting conditions.']) {
    const translations = ['en','ja','zh-TW'].map(code=>{api.language=code;return api.translate(text);});
    assert.equal(new Set(translations).size,3);
  }
});
