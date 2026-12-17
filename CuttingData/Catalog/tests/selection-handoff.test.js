/* 從正式初篩輸出的網址開啟詳頁。只模擬 DOM 及元件掛載，材料、料號、配件和換算均用站內原始資料。 */
'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const vm = require('node:vm');
const swiss = require('../../../Machining/shared/swiss-er-adapter.js');
const edge = require('../../../Machining/shared/edge-adapter.js');
const {calculate,range} = require('../../calculator.js');
const root = path.resolve(__dirname,'../../..');
const url = link => new URL(link.replaceAll('&amp;', '&'), 'https://support.example');

function tool(catalog) {
  const nodes = new Map();
  const page = {};
  // 原生 select 會選取第一項或有 selected 的項目，需實際還原才能測出誤帶預設值。
  function get(key) {
    if (!nodes.has(key)) nodes.set(key, {
      value:'', events:{}, children:[], validity:{valid:true},
      elements:{namedItem:name=>{
        if (name==='side') return {value:['front','back','both'].find(id=>get('#deb-'+id).checked)};
        if (name==='angle') return {value:['60','90'].find(id=>get('#deb-angle-'+id).checked) || ''};
        return get('#deb-'+name);
      }},
      addEventListener(name,fn){this.events[name]=fn;},
      setAttribute(){}, focus(){}, reset(){}, replaceChildren(){},
      querySelector:selector=>selector==='[aria-invalid="true"]' ? null : get(selector),
      set innerHTML(text) {
        this.html = text;
        for (const [,id,options] of text.matchAll(/<select [^>]*id="([^"]+)"[^>]*>([\s\S]*?)<\/select>/g)) {
          const entries = [...options.matchAll(/<option value="([^"]*)"( selected)?>/g)];
          get('#'+id).value = (entries.find(e=>e[2]) || entries[0])?.[1] || '';
        }
      },
      get innerHTML(){return this.html || '';}
    });
    return nodes.get(key);
  }
  const location = url('/CuttingData/product.html');
  const api = {language:'en',withLanguage:href=>href};
  const window = {NINE9_I18N:api, Nine9Cutting:{
    range, mount(el,config){assert.ok(el);page.config=config;},
    materials(el,list){page.materials=list;return ()=>{page.stock=el.value;};}
  }};
  const document = {
    body:{dataset:{}}, createElement:()=>({setAttribute(){}}), head:{append:script=>script.onload()},
    addEventListener(){}, getElementById:id=>get('#'+id)
  };
  const context = vm.createContext({window,document,location,history:{replaceState(){}},URLSearchParams,
    console:{error(error){throw error;}}});
  const run = file=>vm.runInContext(fs.readFileSync(path.join(root,file),'utf8'),context,{filename:file});
  for (const script of ['common','verified','edges']) run('Machining/shared/i18n/'+script+'.js');
  for (const script of ['catalog','calculator']) run('CuttingData/i18n/'+script+'.js');
  const view = ({nineswiss:'turning',chamfer:'chamfering'})[catalog] || catalog;
  for (const script of ['sections','entry',catalog,view+'-view']) run('CuttingData/Catalog/'+script+'.js');
  const products = window.NINE9_CATALOG_PRODUCTS;
  if (catalog==='deburring') run('Machining/Deburring/finder.js');
  const adapter = catalog==='chamfer' ? edge.create(null,products) :
    catalog==='deburring' ? null : swiss.create(catalog==='ergo'?'er':'turning',products);
  async function open(href,finder=false) {
    nodes.clear();
    page.config = page.materials = undefined;
    location.href = url(href).href;
    await window.NINE9_CATALOG.open(finder ? undefined : {catalog,id:location.searchParams.get('product')});
    return get('#tool-host');
  }
  function checkNote() {
    const {note} = page.config;
    for (const lang of ['zh-TW','ja','en']) {
      api.language=lang;
      assert.equal(api.translate(note)===note,lang==='en',lang+' '+note);
    }
  }
  return Object.assign(page,{open,get,products,api,checkNote,
    find:filters=>adapter.filter(filters).groups.flatMap(g=>g.setups)});
}

// 檢查實際詳頁輸出，同一頁的各張剖面都必須獨立放大且留有目前的料號。
function diagrams(page, selector, count=1) {
  const source=page.get(selector).innerHTML;
  const cards=[...source.matchAll(/<button type="button" class="n9-diagram" data-diagram-zoom aria-haspopup="dialog">([\s\S]*?)<\/button>/g)].map(m=>m[1]);
  assert.equal(cards.length,count,selector);
  const ids=new Set();
  for (const card of cards) {
    const title=card.match(/class="n9-diagram-heading"><strong>([^<]+)<\/strong>/)?.[1];
    assert.ok(title);
    for (const language of ['zh-TW','ja','en']) {
      page.api.language=language;
      assert.equal(page.api.translate(title)===title,language==='en',language+' '+title);
    }
    assert.match(card,/viewBox="0 0 260 140"/);
    assert.match(card,/class="n9-diagram-caption"/);
    assert.doesNotMatch(card,/NaN|undefined|Infinity/);
    // 各刀體的塗層與磨面數不同。每張圖都要有一道工件斜線及金屬漸層，所有定義和引用須逐一配對。
    assert.equal([...card.matchAll(/<pattern id="/g)].length,1);
    assert.match(card,/<linearGradient id="/);
    const refs=new Set([...card.matchAll(/url\(#([^)]+)\)/g)].map(m=>m[1]));
    for(const [,id] of card.matchAll(/ id="([^"]+)"/g)){
      assert.ok(!ids.has(id) && refs.delete(id),id);
      ids.add(id);
    }
    assert.equal(refs.size,0);
  }
  assert.ok(ids.size>=count*2);
  return cards.join('');
}

test('倒角、沉頭與圓角依工法切換剖面，保留 RC 英制半徑與 R 背面方向',async()=>{
  const page=tool('chamfer');
  const product=id=>page.open('/CuttingData/product.html?product='+id);
  const change=(name,value)=>page.get('form').onchange({target:{name,value}});
  const card=()=>diagrams(page,'[data-main]');
  await product('chamfer-mill');
  assert.match(card(),/chamfer-mill-front/);
  change('op','back');
  assert.match(card(),/chamfer-mill-back/);
  change('op','sink');
  assert.match(card(),/chamfer-mill-sink/);
  await product('corner-rounding-rc');
  assert.match(card(),/R [\d.]+ mm/);
  change('unit','in');
  assert.match(card(),/R [\d/]+ in/);
  await product('corner-rounding-r');
  assert.match(card(),/corner-rounding-r-round/);
  change('op','reverse');
  assert.match(card(),/corner-rounding-r-reverse/);
});

test('Ergo 換刀體清除前張剖面，p111 兩組 Ap、Ae 隨材料更新，未列工法不可展示刀具',async()=>{
  const page=tool('ergo');
  const rows=page.products[0].rows;
  const show=async(use,part)=>page.open('/CuttingData/product.html?product=ergo-er&use='+use+'&part='+part);
  const mill=rows.find(row=>row.diameter);
  const host=await show('mill',mill.part);
  assert.match(diagrams(page,'#tool-host'),/er-mill/);
  for(const [i,[,,,ap1,ap2,ae]] of page.products[0].tables[1].rows.entries()) {
    host.events.change({target:{name:'material',value:String(i),id:'ergo-material'}});
    const cards=diagrams(page,'#tool-host',2);
    assert.ok(cards.includes('Ap '+ap1+' mm</span>'));
    assert.ok(cards.includes('Ap '+ap2+' mm · Ae '+ae+' mm'));
  }
  host.events.change({target:{name:'part',value:'',id:'ergo-part'}});
  diagrams(page,'#tool-host',0);
  for(const [prefix,uses] of [['i-Center',['center','spot']],['X060',['micro','engrave','deburr']],['45°',['chamfer','face']],['多功能',['multi']]]) {
    const part=rows.find(row=>row.operation.startsWith(prefix)).part;
    for(const use of uses){
      await show(use,part);
      assert.ok(diagrams(page,'#tool-host',use==='chamfer'?2:1).includes(part));
    }
  }
  await show('round',mill.part);
  diagrams(page,'#tool-host',0);
});

test('去毛邊 MCC 分開呈現正背面，NC 僅正面有圖，T 不取自工件尺寸',async()=>{
  const page=tool('deburring');
  for(const side of ['front','back','both']) {
    await page.open('/CuttingData/product.html?product=mcc-deburring&insert=01R2103&side='+side);
    const cards=diagrams(page,'#deb-holder-info',side==='both'?2:1);
    assert.equal(cards.includes('mcc-front'),side!=='back');
    assert.equal(cards.includes('mcc-back'),side!=='front');
  }
  await page.open('/CuttingData/product.html?product=nc-deburring&insert=01X611&side=front');
  assert.match(diagrams(page,'#deb-holder-info'),/T 0.1–0.9 mm/);
  await page.open('/CuttingData/product.html?product=nc-deburring&side=back');
  diagrams(page,'#deb-holder-info',0);
});

test('六款刀頭依料號與工法對應刀片與刀座，不以同一個通用刀片取代',async()=>{
  const edges=tool('chamfer');
  for(const product of edges.products){
    const type={'chamfer-mill':'n9gx','corner-rounding-rc':'n9mt-rc','corner-rounding-r':'n9mt-r'}[product.id];
    for(const [index,row] of product.rows.entries()){
      await edges.open('/CuttingData/product.html?product='+product.id+'&row='+index);
      const drawing=diagrams(edges,'[data-main]');
      assert.ok(drawing.includes('data-head="'+type+'"'));
      if(row.teeth)assert.ok(drawing.includes('data-teeth="'+row.teeth+'"'));
      if(type!=='n9gx')assert.match(drawing,/M89 58A23 23 0 0 1 112 81/);
    }
  }
  const deb=tool('deburring');
  for(const product of deb.products)for(const row of product.rows){
    await deb.open('/CuttingData/product.html?product='+product.id+'&insert='+row.code);
    const drawing=diagrams(deb,'#deb-holder-info');
    const type=row.flutes?'x060-t'+row.flutes[0]:'mcc';
    assert.ok(drawing.includes('data-head="'+type+'"'));
    assert.ok(drawing.includes('>'+row.angle+'</text>'));
    if(!row.flutes)assert.doesNotMatch(drawing,/-socket"/);
  }
  const er=tool('ergo');
  for(const row of er.products[0].rows){
    await er.open('/CuttingData/product.html?product=ergo-er&part='+row.part);
    const drawing=diagrams(er,'#tool-host',row.part.endsWith('C10')?2:1);
    const type=row.diameter?'a9gt':({C10:'n9gx',IC10BH:'ic10',X060:'x060'})[row.part.split('-').at(-1)]||row.part.split('-').at(-1);
    assert.match(drawing,/data-shank="er"/);
    assert.ok(drawing.includes('data-head="'+type+'"'));
  }
});

test('倒角銑刀、RC 和 R 共 172 筆初篩還原原始訂購碼與刀桿，直徑和工法分開交接',async()=>{
  const page=tool('chamfer');
  let count=0;
  for (const product of page.products) for (const {href} of page.find({product:product.id})) {
    const row = product.rows[url(href).searchParams.get('row')];
    await page.open(href);
    assert.equal(page.get('#ed-holder').value,row.holder);
    assert.ok(page.get('[data-main]').innerHTML.includes('<strong>'+row.orderCode+'</strong>'));
    assert.ok(diagrams(page,'[data-main]').includes(row.holder+' · '+row.insert));
    if (row.mount?.startsWith('Screw-Fit')) assert.equal(page.config.manual,true);
    else assert.equal(page.config,undefined);
    count++;
  }
  assert.equal(count,172);
  const back=page.find({application:'back-chamfering',diameter:'6.8'})[0];
  await page.open(back.href);
  assert.match(page.get('form').innerHTML,/value="back" checked/);
  assert.match(page.get('[data-main]').innerHTML,/6\.8 mm/);
  page.get('form').onchange({target:{name:'stock',value:'不鏽鋼'}});
  assert.equal(calculate(page.config,{vc:60,feed:.01}).error,'missing');
  page.checkNote();
  const rc=page.find({application:'rounding',product:'corner-rounding-rc',unit:'in',rcMaterial:'鈦及鈦合金'})[0];
  await page.open(rc.href);
  assert.equal(page.get('#ed-stock').value,'鈦及鈦合金');
  assert.equal(page.config.feedUnit,'f');
  assert.ok(calculate(page.config,{vc:40,feed:.03}).rate>0);
  page.checkNote();
  const r=page.find({application:'rounding',product:'corner-rounding-r',side:'back'})[0];
  await page.open(r.href);
  page.get('form').onchange({target:{name:'stock',value:'合金鋼'}});
  assert.equal(page.config.manual,true);
  page.checkNote();
  for(const extra of ['&row=0','&holder=','&material=碳鋼&material=鑄鐵','&rcMaterial=碳鋼']) {
    assert.match((await page.open(back.href+extra)).innerHTML,/role="alert"/);
    assert.equal(page.config,undefined);
  }
});

test('Ergo 依刀體對應螺帽和鎖銷，初篩不指定材料，選料後才啟用肩銑換算',async()=>{
  const page=tool('ergo');
  const product=page.products[0];
  const sample=await page.open('/CuttingData/product.html?product=ergo-er&lang=ja');
  assert.match(sample.innerHTML,/Catalog example/);
  assert.equal(page.get('#ergo-material').value,'0');
  const setups = page.find({});
  assert.equal(setups.length,22);
  for(const {href} of setups) {
    const row=product.rows[url(href).searchParams.get('row')];
    const host=await page.open(href);
    assert.equal(page.get('#ergo-part').value,row.part);
    assert.ok(host.innerHTML.includes(row.code));
    const back=url(host.innerHTML.match(/href="([^"]+)">Compare holders/)[1]);
    assert.equal(back.searchParams.get('pick_ergo-er'),'ergo-er-'+product.rows.indexOf(row));
    assert.doesNotMatch(host.innerHTML,/Catalog example/);
    assert.equal(page.config,undefined);
    if (row.diameter) {
      assert.equal(page.get('#ergo-material').value,'');
      assert.deepEqual(Array.from(page.materials,o=>o.iso),['','P','P','M','N']);
      host.events.change({target:{name:'material',id:'ergo-material',value:'2'}});
      assert.equal(page.config.diameter,row.diameter);
      assert.equal(page.config.teeth,row.teeth);
      assert.deepEqual([...page.config.feed],[.01,.05]);
      assert.equal(page.config.requireLimit,row.part.endsWith('L'));
      const answer=calculate(page.config,{vc:60,feed:.01,limit:100000});
      assert.equal(answer.rate,answer.rpm*row.teeth*.01);
      page.checkNote();
      const share = host.innerHTML.match(/href="([^"]+)">Open selected setup/)[1];
      await page.open(share);
      assert.equal(page.get('#ergo-material').value,'2');
    } else assert.equal(page.materials,undefined);
  }
  for(const [taper,nut,kit,pin] of product.tables[0].rows) {
    for(const {href} of page.find({taper,nut})) {
      const host=await page.open(href);
      assert.equal(page.get('#ergo-nut').value,nut);
      assert.ok(host.innerHTML.includes(kit) && host.innerHTML.includes(pin));
    }
  }
  const holder=page.find({erApplication:'power',taper:'ER11',erDiameter:'10'})[0];
  const host=await page.open(holder.href);
  host.events.change({target:{name:'part',id:'ergo-part',value:''}});
  assert.equal(page.get('#ergo-part').value,'');
  assert.doesNotMatch(host.innerHTML,/id="ergo-calculation"/);
  for(const extra of ['&part=','&material=bad','&taper=ER16']) {
    assert.match((await page.open(holder.href+extra)).innerHTML,/role="alert"/);
    assert.equal(page.config,undefined);
  }
});

// 直接檢查初篩產出的網址、詳頁建議、回初篩連結與實際掛載的計算模式。
function checkAdvice(page,selector) {
  const content=page.get(selector).innerHTML.match(/<div [^>]*class="n9-recommendation[^"]*"[^>]*>([\s\S]*?)<\/div>/)?.[1];
  assert.ok(content,selector);
  for (const [,text] of content.matchAll(/<(?:span|small)>([A-Za-z][^<]+)<\//g)) {
    if (/\d/.test(text) && !text.includes(' ')) continue;
    if (/^A9GT|^N9[A-Z]|^[VDSCT]B?[A-Z]+\d/.test(text)) continue;
    for(const lang of ['en','zh-TW','ja']) {
      page.api.language=lang;
      assert.equal(page.api.translate(text)===text,lang==='en',lang+' '+text);
    }
  }
  return content;
}

test('Chamfer Mill 直柄帶入同款刀片建議牌號，螺牙頭不套直柄資料',async()=>{
  const page=tool('chamfer');
  const matches=page.find({application:'back-chamfering',material:'不鏽鋼'});
  assert.ok(matches.length);
  for(const setup of matches) {
    assert.ok(setup.details.some(d=>d.label==='Recommended grade' && d.value==='NC9071'));
    await page.open(setup.href);
    assert.match(checkAdvice(page,'[data-main]'),/NC9071/);
    assert.equal(page.get('#ed-stock').value,'不鏽鋼');
    const holder=page.get('#ed-holder').value;
    page.get('form').onchange({target:{name:'stock',value:'高合金鋼'}});
    assert.equal(page.get('#ed-holder').value,holder);
    assert.match(checkAdvice(page,'[data-main]'),/NC2032/);
    const back=url(page.get('[data-links]').innerHTML.match(/href="([^"]+)">Compare similar tools/)[1]);
    assert.equal(back.searchParams.get('material'),'高合金鋼');
    assert.ok(page.find(Object.fromEntries(back.searchParams)).some(s=>s.id===setup.id));
  }
  const screw={application:'countersink',mount:'Screw-Fit 螺牙刀頭'};
  assert.equal(page.find({...screw,material:'不鏽鋼'}).length,0);
  await page.open(page.find(screw)[0].href);
  assert.match(checkAdvice(page,'[data-main]'),/Pending manufacturer confirmation/);
  assert.equal(page.config.manual,true);
});

test('RC 更換材料保留 R1.0 各系列 X、刀桿與訂購碼配對，明確衝突網址不自動換刀',async()=>{
  const page=tool('chamfer');
  const base={application:'rounding',product:'corner-rounding-rc',radius:'1.0 mm',rcMaterial:'碳鋼'};
  for (const [holder,steel,stainless,d] of [['00-99616-06-6','011205','011208',3.5],['00-99616-14','014209','014224',5.5]]) {
    const [setup]=page.find({...base,holder});
    await page.open(setup.href);
    assert.equal(page.get('#ed-code').value,steel);
    page.get('form').onchange({target:{name:'stock',value:'不鏽鋼'}});
    assert.match(checkAdvice(page,'[data-main]'),/NC9036/);
    assert.equal(page.get('#ed-code').value,stainless);
    assert.equal(page.get('#ed-holder').value,holder);
    assert.equal(page.config.manual,true);
    assert.equal(page.config.diameter,d);
    page.get('form').onchange({target:{name:'stock',value:'碳鋼'}});
    assert.equal(page.get('#ed-code').value,steel);
    const conflict=url(setup.href);
    conflict.searchParams.set('material','不鏽鋼');
    await page.open(conflict.href);
    assert.equal(page.get('#ed-code').value,steel);
    assert.equal(page.config,undefined);
    assert.match(checkAdvice(page,'[data-main]'),/Confirm the insert below/);
    page.get('[data-ed-alternative]').onclick();
    assert.equal(page.get('#ed-code').value,stainless);
  }
  await page.open(page.find({...base,radius:'7.0 mm'})[0].href);
  page.get('form').onchange({target:{name:'stock',value:'不鏽鋼'}});
  assert.match(checkAdvice(page,'[data-main]'),/No listed grade/);
  assert.doesNotMatch(page.get('[data-main]').innerHTML,/id="ed-calculation"/);
});

test('R 牌號限鋼與鑄鐵，背面和四刃只列幾何及待確認提示',async()=>{
  const page=tool('chamfer');
  const base={application:'rounding',product:'corner-rounding-r',radius:'1',material:'合金鋼'};
  assert.equal(page.find({...base,material:'不鏽鋼'}).length,0);
  const setups=page.find(base);
  assert.equal(setups.length,5);
  for(const setup of setups) {
    await page.open(setup.href);
    const params=url(setup.href).searchParams;
    const pending=params.get('side')==='背面圓角'||params.get('holder').endsWith('25-40R');
    assert.match(checkAdvice(page,'[data-main]'),pending?/Pending manufacturer confirmation/:/NC2071/);
    assert.equal(!!page.config.manual,pending);
    assert.equal(page.get('#ed-stock').value,'合金鋼');
  }
});

test('Ergo p.111 保留並列牌號與實選的筒夾及螺帽，其他工法不挪用',async()=>{
  const page=tool('ergo');
  const base={erApplication:'power',taper:'ER16',erDiameter:'10',nut:'M19 × P1.0',material:'2'};
  const [setup]=page.find(base);
  assert.ok(setup.details.some(d=>d.label==='Listed grades' && d.value==='NC9031 / NC2033'));
  const host=await page.open(setup.href);
  const part=page.get('#ergo-part').value;
  assert.match(checkAdvice(page,'#tool-host'),/NC9031 \/ NC2033/);
  assert.doesNotMatch(host.innerHTML,/Recommended grade/);
  host.events.change({target:{name:'material',id:'ergo-material',value:'0'}});
  assert.match(checkAdvice(page,'#tool-host'),/NC2033 \/ NC2032/);
  assert.equal(page.get('#ergo-part').value,part);
  assert.equal(page.get('#ergo-nut').value,base.nut);
  const back=url(host.innerHTML.match(/href="([^"]+)">Compare holders/)[1]);
  assert.equal(back.searchParams.get('material'),'0');
  assert.ok(page.find(Object.fromEntries(back.searchParams)).some(s=>s.id===setup.id));
  assert.equal(page.find({erApplication:'icenter',material:'0'}).length,0);
  await page.open(page.find({erApplication:'icenter'})[0].href);
  assert.match(checkAdvice(page,'#tool-host'),/Pending manufacturer confirmation/);
  assert.equal(page.config,undefined);
});

test('NineSwiss 切斷鋼與鋁銅換料保留刀桿，外徑、內孔和衝突網址不套用切斷牌號',async()=>{
  const page=tool('nineswiss');
  const base={application:'parting',dmShank:'SL20-DM12-56H',material:'steel'};
  const [setup]=page.find(base);
  await page.open(setup.href);
  assert.match(checkAdvice(page,'#ns-specs'),/NC2032/);
  assert.deepEqual(Array.from(page.materials,item=>item.iso),['','P','N']);
  const holder=page.get('#ns-holder').value;
  const stock=value=>page.get('#ns-choices').events.change({target:{name:'material',value}});
  stock('al-cu');
  assert.equal(page.get('#ns-holder').value,holder);
  assert.equal(page.get('#ns-insert').value,'N9C1020N0002-XP9001');
  assert.match(checkAdvice(page,'#ns-specs'),/XP9001/);
  for(const [,link] of page.get('#ns-links').innerHTML.matchAll(/href="([^"]+)"/g)) assert.equal(url(link).searchParams.get('material'),'al-cu');
  stock('');
  assert.doesNotMatch(checkAdvice(page,'#ns-specs'),/Recommended grade/);
  assert.equal(page.get('#ns-insert').value,'N9C1020N0002-XP9001');
  for (const application of ['turning','boring']) {
    assert.equal(page.find({application,material:'steel'}).length,0);
    await page.open(page.find({application})[0].href);
    assert.match(checkAdvice(page,'#ns-specs'),/Pending manufacturer confirmation/);
    assert.equal(page.materials,undefined);
  }
  assert.match((await page.open(setup.href.replace('material=steel','material=al-cu'))).innerHTML,/role="alert"/);
  assert.equal(page.config,undefined);
});

test('NineSwiss 工法、插片與機台選項跨頁核對，混入另一系統的欄位不啟用換算',async()=>{
  const page=tool('nineswiss');
  for(const application of ['turning','parting','boring']) {
    const setup=page.find({application})[0];
    const p=url(setup.href).searchParams;
    await page.open(setup.href);
    assert.ok(page.config.source.includes(p.get('holder')));
    assert.ok(page.config.source.includes(p.get('insert')));
    const card=diagrams(page,'#ns-specs');
    assert.ok(card.includes(p.get('tool')) && card.includes(p.get('holder')) && card.includes(p.get('insert')));
    assert.match(card,/>D<\/text>/);
    assert.match(page.get('#ns-conversion').innerHTML,/data-diagram-zoom/);
    const back=url(page.get('#ns-links').innerHTML.match(/href="([^"]+)">Review filters/)[1]);
    assert.equal(back.searchParams.get('pick_'+p.get('product')),setup.id);
    assert.equal(calculate(page.config,{vc:100,feed:.02,diameter:10}).error,'missing');
    const answer=calculate(page.config,{vc:100,feed:.02,diameter:10,limit:5000});
    assert.equal(answer.rate,answer.rpm*.02);
    page.checkNote();
    const invalid=setup.href+(application==='boring'?'&dmInsert=bad':'&dlHolder=20');
    assert.match((await page.open(invalid)).innerHTML,/role="alert"/);
    assert.equal(page.config,undefined);
  }
});

test('去毛邊讀取初篩實際產生的刀片連結，還原刃數、材料、刀桿與背面參考尺寸',async()=>{
  const page=tool('deburring');
  await page.open('/Machining/Deburring/index.html?search=01',true);
  const links = [...page.get('#deb-results').innerHTML.matchAll(/class="deb-insert" href="([^"]+)"/g)];
  assert.equal(links.length,20);
  for (const [,href] of links) {
    const query = url(href).searchParams;
    await page.open(href);
    assert.equal(page.get('#deb-pick-'+query.get('product')).value,query.get('insert'));
    assert.equal(page.config,undefined);
  }
  for (const [family,code,holder,fields] of [
    ['nc','01X912','69X002','angle=90&material=non-ferrous-metals&t=0.5&flutes=3'],
    ['mcc','01R4301','70R305','side=back&angle=90&material=stainless-steel&hole=8.8&c=0.7&seat=CR07']
  ]) {
    const nc=family==='nc';
    const search='?product='+family+'-deburring&family='+family+'&insert='+code+'&holder='+holder+'&'+fields;
    await page.open('/Machining/Deburring/index.html'+search,true);
    const href=page.get('#deb-results').innerHTML.match(/class="deb-insert" href="([^"]+)"/)[1];
    assert.equal(url(href).searchParams.get('insert'),code);
    await page.open(href);
    assert.equal(page.get('#deb-holder').value,holder);
    assert.equal(page.config.teeth,nc?3:6);
    assert.equal(page.stock,nc?'non-ferrous-metals':'stainless-steel');
    if(nc) assert.equal(calculate(page.config,{rpm:8000,feed:.005}).rate,120);
    else {
      assert.equal(page.get('#deb-hole').value,'8.8');
      assert.equal(page.get('#deb-c').value,'0.7');
      assert.equal(calculate(page.config,{vc:60,feed:.01}).error,'missing');
    }
    page.checkNote();
    page.get('#deb-material').value=nc?'non-ferrous-metals':'carbon-steel';
    page.get('#deb-form').events.input();
    assert.equal(page.get('#deb-holder').value,holder);
    await page.open('/Machining/Deburring/index.html'+search+'&angle=60',true);
    assert.match(page.get('#deb-error').textContent,/Unknown filter/);
    assert.doesNotMatch(page.get('#deb-results').innerHTML,/deb-insert/);
    await page.open(href+'&insert=bad');
    assert.equal(page.config,undefined);
    assert.match(page.get('#deb-error').textContent,/Unknown filter/);
  }
});
