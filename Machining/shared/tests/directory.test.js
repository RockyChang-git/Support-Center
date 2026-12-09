/* 缺完整規格的系列只做類型初篩，不能把資料待備的產品冒稱尺寸或材料匹配。 */
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const catalog=require('../finder-catalog.js');
const root=path.resolve(__dirname,'../../..');
const box={document:{addEventListener(){}}};
vm.runInNewContext(fs.readFileSync(path.join(root,'CuttingData/cutting-data.js'),'utf8')+'\nthis.products=CUTTING_DATA_PRODUCTS;',box);
const products=JSON.parse(JSON.stringify(box.products));

test('NineSwiss turning and boring are separate product types, without inherited NineBore dimensions',()=>{
  const api=catalog.createDirectory('turning',products);
  assert.deepEqual(api.filter({application:'turning'}).groups.map(g=>g.id),['nine-swiss-turning']);
  assert.deepEqual(api.filter({application:'boring'}).groups.map(g=>g.id),['nine-swiss-boring']);
  assert.equal(api.filter({application:'boring',product:'nine-swiss-turning'}).groups.length,0);
  assert.equal(api.fields().some(f=>['diameter','material','depth'].includes(f.id)),false);
});

test('every pending family leads to a Cutting Data status page and remains explicitly unverified',()=>{
  for(const key of ['milling','deburring','turning','er','chamfering']){
    const result=catalog.createDirectory(key,products).filter({});
    assert.ok(result.groups.length);
    for(const group of result.groups){
      assert.equal(group.status,'review');
      const target=new URL(group.setups[0].href,'https://example.test');
      assert.equal(target.pathname,'/CuttingData/product.html');
      assert.ok(products.some(p=>p.id===target.searchParams.get('product')&&p.status==='Preparing'));
      assert.match(group.setups[0].details[1].value,/no dimensional or material match/);
    }
  }
});

test('unknown family or application cannot silently become a positive selection',()=>{
  const api=catalog.createDirectory('deburring',products);
  for(const input of [{product:'unknown'},{application:'unknown'}]){const result=api.filter(input);assert.ok(result.errors.length);assert.equal(result.groups.length,0);}
});

test('nine new category pages provide filters and resolve shared resources without test-folder dependencies',()=>{
  const folders=['Boring','Centering','NC_Helix_Drill','Threading','Chamfering_Corner_Radii','Milling','Deburring','Turning','ER_Taper-Shank_Cutter'];
  for(const folder of folders){
    const file=path.join(root,'Machining',folder,'index.html'),html=fs.readFileSync(file,'utf8');
    assert.match(html,/id="filterForm"/);assert.doesNotMatch(html,/location\.replace|測試資料/);
    for(const match of html.matchAll(/(?:href|src)="([^"?#]+)(?:[?#][^"]*)?"/g)){
      if(/^https?:/.test(match[1]))continue;
      assert.ok(fs.existsSync(path.resolve(path.dirname(file),match[1])),folder+': '+match[1]);
    }
  }
});
