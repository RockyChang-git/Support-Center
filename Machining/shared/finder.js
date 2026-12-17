/* Machining 共用初篩介面：只處理需求、候選與帶入網址，不在分類頁建立切削計算。 */
(function(){
  'use strict';
  const $=id=>document.getElementById(id),key=document.body.dataset.finder,config=FINDER_CATALOG.categories[key];
  const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const params=new URLSearchParams(location.search),values=Object.fromEntries(params),small=matchMedia('(max-width:575.98px)');
  let adapter,current=[],signature='',expanded=null;
  // 原搪孔分享連結若明確指定 DL，轉回車床選型。孔徑和孔深不可解讀為 DL 的刀桿尺寸。
  if(key==='boring'&&(params.get('family')==='nineswiss'||params.get('product')==='nine-swiss-boring')){
    const dl=new URLSearchParams({application:'boring'});
    for(const id of ['dlHolder','dlFit','dlDiameter','lang'])if(params.has(id))dl.set(id,params.get(id));
    location.replace('/Machining/Turning/index.html?'+dl+location.hash);
    return;
  }
  // 舊的詳細設定分享網址仍打開原產品工具；新初篩不解讀或改寫轉速、進給。
  if(config.legacy&&['rpm','vc','feed','values','holderId','insertId','bar','toleranceUpper','toleranceLower','machineMaxRpm'].some(id=>params.has(id))){location.replace(config.legacy+location.search+location.hash);return;}
  function safeHref(href){try{const u=new URL(href,location.origin);return u.origin===location.origin&&u.pathname.startsWith('/CuttingData/')?u.href:'';}catch{return '';}}
  function script(src){return new Promise((resolve,reject)=>{const el=document.createElement('script');el.src=src;el.onload=resolve;el.onerror=()=>reject(Error(src));document.head.append(el);});}
  async function json(src){const response=await fetch(src);if(!response.ok)throw Error(src);return response.json();}
  // 各分類只載入對應產品的正式選型核心；切削表與計算規則不抄進分類資料。
  async function loadAdapter(){
    if(config.adapter==='catalog'){
      await script('/CuttingData/Catalog/'+config.source+'.js');
      await script('/Machining/shared/swiss-er-adapter.js');
      return SWISS_ER_ADAPTER.create(key,window.NINE9_CATALOG_PRODUCTS);
    }
    if(config.adapter==='chamfer'){
      await script('/Products/AceSpotDrill/product-dataV2.0.js');await script('/CuttingData/AceSpotDrill/chamfer-geometry.js');await script('/CuttingData/NCSpotDrill/data.js');await script('/CuttingData/NCSpotDrill/core.js');await script('/Machining/shared/chamfer-adapter.js');
      const core=CHAMFER_ADAPTER.create({aceData:PRODUCT_PAGE_DATA,aceGeometry:{getChamferGeometry:getChamferGeometry,calculateChamfer:calculateChamfer,calculateSpotting:calculateSpotting},ncData:NC_SPOT_DATA,ncCore:NC_SPOT_CORE});
      await script('/CuttingData/Catalog/chamfer.js');
      await script('/Machining/shared/edge-adapter.js');
      return EDGE_ADAPTER.create(core,window.NINE9_CATALOG_PRODUCTS);
    }
    await script('/Machining/shared/verified-adapters.js');
    let sources;
    if(key==='centering'){await script('/CuttingData/ICenter/core.js');sources={core:ICENTER_CORE,data:await json('/CuttingData/ICenter/data.json')};}
    if(key==='boring'){
      await script('/CuttingData/NineBore/core.js');
      const data=await Promise.all(['data/product-inventory.json','data/clamping-data.json','data/cutting-data.json','confirmed-specs.json'].map(p=>json('/CuttingData/NineBore/'+p)));
      sources={core:NINEBORE_CORE,inventory:data[0],clamping:data[1],cutting:data[2],confirmed:data[3]};
    }
    if(key==='helix'){await script('/CuttingData/NCHelixDrill/data.js');await script('/CuttingData/NCHelixDrill/core.js');sources={core:HELIX_CORE,data:HELIX_DATA};}
    if(key==='threading'){await script('/CuttingData/MCCThreadMill/data.js');await script('/CuttingData/MCCThreadMill/core.js');sources={core:{createMccSelector:createMccSelector},data:MCC_QUICK_PICK};}
    // 一般搪孔沿用 NineBore。車床內孔刀只在 Turning 篩選。
    return VERIFIED_ADAPTERS.create(key,sources);
  }
  const ui=FINDER_UI, spec=ui.settings[key];
  const arrow='<svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h16m-7-7 7 7-7 7"/></svg>';
  const pages=new Map(), panelOpen=new Set();
  let allSeries=[],activeFields=[],lastResult;
  const countOf=groups=>groups.reduce((n,g)=>n+g.setups.length,0);
  const has=value=>value!==undefined && value!==null && value!=='';
  const fieldLabel=f=>esc(f.label);
  const currentValue=f=>values[f.id]??f.default??f.options?.[0]?.value??'';
  const labelOf=(f,v)=>f.options?.find(o=>String(o.value)===String(v))?.label ?? (v+(f.unit?' '+f.unit:''));
  // 只在正式型錄與依存條件允許時展開快速選項，保留長清單的原生下拉功能。
  function fieldMarkup(f,i) {
    const id='filter-'+f.id,v=currentValue(f);
    const options=f.options||[],items=options.filter(o=>o.value!=='');
    const unknown=has(v) && f.type==='select' && !options.some(o=>String(o.value)===String(v));
    const art=f.id===spec.visual;
    const material=f.id==='material' || f.id==='rcMaterial';
    const buttons=!unknown && options.length && options.some(o=>o.value==='') &&
      (art || material || (items.length<=8 && !['product','dmInsert','holder','insert','radius','series'].includes(f.id)));
    const hint=f.hint?`<p id="${id}-note" class="field-help">${esc(f.hint)}</p>`:'';
    const described=f.hint?` aria-describedby="${id}-note"`:'';
    const label=`<span class="field-number" aria-hidden="true">${String(i).padStart(2,'0')}</span>${fieldLabel(f)}`;
    if(buttons){
      const compact=['angle','dlFit','taper','erDiameter'].includes(f.id);
      const cols=items.length===3 && (key==='centering'||f.id==='application'||compact) || compact && items.length>=6 ? 3 : 2;
      const choices=items.map((o,n)=>{
        const image=ui.image(key,f.id,o.value);
        const iso=material && /^[PMKNSH]$/.test(o.iso) ? o.iso : '';
        return `<button id="${id}-${n}" type="button" class="finder-choice" data-field="${f.id}" value="${esc(o.value)}" aria-pressed="${v===o.value}">
          ${image?`<img src="${esc(image)}" alt="" width="80" height="50">`:''}
          ${iso?`<b class="iso-tag" data-iso="${esc(iso)}">${esc(iso)}</b>`:''}<span>${esc(o.label)}</span></button>`;
      }).join('');
      return `<div class="finder-field" role="group" aria-labelledby="${id}-label"${described}>
        <div class="field-top"><span id="${id}-label" class="form-label">${label}</span>
          <button id="${id}-all" type="button" class="text-control" data-field="${f.id}" value="" aria-pressed="${!has(v)}">Any</button>
        </div>
        <div class="choice-list cols-${cols}${art?' illustrated':''}" data-kind="${f.id}">${choices}</div>${hint}</div>`;
    }
    const attrs=`id="${id}" data-field="${f.id}"${described}`;
    let input;
    if(f.type==='select'){
      const list=options.map(o=>`<option value="${esc(o.value)}"${String(o.value)===String(v)?' selected':''}>${esc(o.label)}</option>`);
      if(unknown)list.unshift(`<option value="${esc(v)}" selected>Unlisted selection — revise</option>`);
      input=`<select class="form-select" ${attrs}>${list.join('')}</select>`;
    }else{
      input=`<span class="finder-input"><input class="form-control" ${attrs} type="${f.type==='number'?'number':'search'}" ${f.type==='number'?'step="any" inputmode="decimal" min="0"':'maxlength="75"'} value="${esc(v)}" placeholder="${esc(f.unit?'—':f.placeholder||'')}" autocomplete="off">${f.unit?`<span>${esc(f.unit)}</span>`:''}</span>`;
    }
    return `<div class="finder-field"><label class="form-label" for="${id}">${label}</label>${input}${hint}</div>`;
  }

  function fields() {
    const list=adapter.fields(values);
    if (key==='boring') list.push({id:'seriesId',label:'Tool series',type:'select',
      options:[{value:'',label:'All series'},...allSeries.map(id=>({value:id,label:id}))]});
    const sections=ui.sections(key,list,values);
    activeFields=sections.flatMap(s=>s.items);
    const next=JSON.stringify(sections);
    // 數值和搜尋欄不重建，保留手機鍵盤、游標與輸入中的小數點。
    if(signature===next) {
      for(const node of $('filterForm').querySelectorAll('[data-field]')){
        const val=values[node.dataset.field]??'';
        if(node.tagName==='BUTTON')node.setAttribute('aria-pressed',String(node.value===val));
        else if(document.activeElement!==node && node.value!==val) {
          const field=activeFields.find(f=>f.id===node.dataset.field);
          node.value=currentValue(field);
        }
      }
      return;
    }
    const focus=document.activeElement?.id;
    let n=0;
    $('filterFields').innerHTML=sections.map(({title,kind,items})=>{
      const controls=items.map(f=>fieldMarkup(f,++n)).join('');
      if(kind==='dimensions')return `<div class="dimension-block"><img src="../shared/operation-images/${key}-dimensions.svg" width="100" height="66" alt=""><div>${controls}</div></div>`;
      if(!title)return controls;
      const group=items[0].id;
      const open=panelOpen.has(group)||items.some(f=>has(values[f.id]));
      return `<details class="finder-advanced" data-panel="${group}"${open?' open':''}><summary>${esc(title)}</summary>${controls}</details>`;
    }).join('');
    signature=next;
    if(focus)$(focus)?.focus({preventScroll:true});
  }

  // 保留語系、原有分享條件和錨點，不將自由輸入當成目的網址。
  function save(){
    const p=new URLSearchParams();
    for(const [id,value] of Object.entries(values))if(id!=='lang'&&has(value))p.set(id,value);
    const url=location.pathname+(p.size?'?'+p:'')+location.hash;
    history.replaceState(history.state,'',window.NINE9_I18N?.withLanguage(url)||url);
  }
  function chips(){
    const list=activeFields.concat({id:'lookup',label:'Model or order code'});
    return list.filter(f=>has(values[f.id])).map(f=>{
      const v=values[f.id];
      const text=f.id==='query'||f.id==='lookup'?`<span translate="no">${esc(v)}</span>`:`<span>${esc(labelOf(f,v))}</span>`;
      return `<button type="button" data-remove="${f.id}"><span class="visually-hidden">Remove filter </span><span class="${f.type==='number'?'chip-label':'visually-hidden'}">${fieldLabel(f)} </span>${text}<span aria-hidden="true">×</span></button>`;
    }).join('');
  }

  // 同系列的料號並排比較。預覽後每頁至多 10 筆，大型牙規表也不需要逐一翻下拉選單。
  const pageSize=10;
  function card(group,index){
    const count=group.setups.length, pid='family-body-'+index;
    const page=pages.get(group.id), showing=page!==undefined;
    const start=showing?page*pageSize:0;
    const limit=showing?pageSize:(current.length===1?5:2);
    const end=count<=limit+1&&!showing?count:Math.min(start+limit,count);
    const open=!small.matches||expanded===group.id;
    const cols=ui.columns(key,group);
    const titles=cols.map(c=>`<span>${esc(c.label)}</span>`).join('');
    const rows=group.setups.slice(start,end).map(s=>{
      const href=safeHref(s.href);
      if(!href)return '<p class="filter-errors">No verified tool link is available.</p>';
      const cells=cols.map(c=>{
        const sub=c.sub?.(s);
        return `<span class="spec-cell"><span class="spec-label">${esc(c.label)} </span><span>${esc(c.read(s)||'—')}</span>${sub?`<small>${esc(sub)}</small>`:''}</span>`;
      }).join('');
      const selected=s.id===values['pick_'+group.id];
      return `<a class="spec-row" data-choice="${esc(s.id)}" href="${esc(href)}"${selected?' aria-current="true"':''}>${cells}<span class="next-mark"><span class="visually-hidden">${esc(s.actionLabel||'Get cutting data')}</span>${arrow}</span></a>`;
    }).join('');
    const more=!showing && count>end;
    const controls=(!more&&!showing)?'':`<div class="list-controls">
      ${showing && count>pageSize ? `<button type="button" data-page="${page-1}" aria-label="Previous page"${start===0?' disabled':''}>‹</button><span>${start+1}–${end} of ${count}</span><button type="button" data-page="${page+1}" aria-label="Next page"${end===count?' disabled':''}>›</button>`:''}
      <button type="button" data-page="${showing?-1:0}" aria-expanded="${showing}" aria-controls="rows-${index}">${showing?'Show fewer':(count>pageSize?'Browse all ':'Show all ')+count}</button></div>`;
    const art=group.image||'/img/'+config.image;
    const note=['centering','threading','er'].includes(key)?'':group.description;
    return `<details class="finder-card" data-group="${index}"${open?' open':''}>
      <summary aria-expanded="${open}" aria-controls="${pid}"${small.matches?'':' tabindex="-1"'}>
        <img src="${esc(art)}" alt="" width="46" height="46">
        <span><span class="group-title">${esc(group.name)}</span>${note?`<span class="group-note">${esc(note)}</span>`:''}</span>
        <span class="count-tag">${count} listed ${count===1?'setup':'setups'}</span><span class="mobile-chevron" aria-hidden="true"></span>
      </summary>
      <div id="${pid}"><div class="spec-table cols-${cols.length}" id="rows-${index}">
        <div class="spec-head" aria-hidden="true">${titles}</div>${rows}</div>${controls}</div>
      </details>`;
  }
  function renderResults() {
    current=ui.narrow(lastResult.groups,values);
    const total=countOf(current);
    $('resultCount').textContent=String(total);
    $('mobileCount').textContent=String(total);
    $('liveCount').textContent=total+(total===1?' listed setup':' listed setups');
    $('activeFilters').innerHTML=chips();
    const errors=(lastResult.errors||[]).join(' ');
    $('filterErrors').hidden=!errors;
    $('filterErrors').textContent=errors;
    $('criteria').textContent=lastResult.note||'';
    $('criteria').hidden=!total || !lastResult.note;
    $('emptyState').hidden=!!total;
    if(!total) {
      const noCode=values.lookup&&lastResult.groups.length;
      const reason=key==='centering'&&values.standard==='ANSI'&&values.material?'ANSI has no material rows in this table. Clear the material to browse sizes.'
        :key==='threading'?'No Quick Pick pair matches this designation.'
        :key==='boring'&& !lastResult.groups.length?lastResult.note
        :key==='er'?'Check the ER size, nut thread and cutter combination.':'No match for the selected operation and sizes.';
      $('emptyReason').textContent=errors || (noCode?'No matching code.':reason);
      const possible=activeFields.concat({id:'lookup',label:'Model or order code'}).filter(f=>has(values[f.id])).filter(f=>{
        const candidate={...values};delete candidate[f.id];
        adapter.clearDependent?.(candidate,f.id);
        return ui.narrow(adapter.filter(candidate).groups,candidate).length;
      });
      $('recovery').innerHTML=possible.length?'<p>Try removing a filter</p>'+possible.slice(0,3).map(f=>`<button type="button" data-remove="${f.id}">${fieldLabel(f)}</button>`).join(''):'';
    }
    $('productResults').innerHTML=current.map(card).join('');
  }
  function render(){
    fields();lastResult=adapter.filter(values);
    pages.clear();renderResults();save();
  }
  function change(id,value){
    if(has(value))values[id]=value;else delete values[id];
    if(id==='lookup')$('finderSearch').value=value||'';
    if(key==='centering'&&['form','standard'].includes(id)){
      // 使用者換規格時清除已失效的 d1，直接開啟的型錄連結仍需如實顯示異常。
      if(values.standard==='ANSI')delete values.form;
      const pilots=adapter.fields(values).find(f=>f.id==='pilotDiameter');
      if(!pilots.options.some(o=>o.value===values.pilotDiameter))delete values.pilotDiameter;
    }
    adapter.clearDependent?.(values,id);
    for(const name of Object.keys(values))if(name.startsWith('pick_'))delete values[name];
    if(id==='lookup'){pages.clear();renderResults();save();}else render();
  }
  function jump(el) {
    el.focus({preventScroll:true});
    el.scrollIntoView({block:'start'});
  }
  function reset(preset={}){
    for(const id of Object.keys(values))delete values[id];
    Object.assign(values,preset);
    $('finderSearch').value='';
    signature='';expanded=null;panelOpen.clear();render();
  }
  // 七頁共用同一份表單標題、搜尋和結果區，頁面只需保留分類與資料範圍。
  function mount(){
    $('examples').innerHTML=`<summary><svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 4h18v16H3zM3 9h18M9 9v11"/></svg>Try an example</summary>
        <div id="exampleList"></div>`;
    $('filterForm').innerHTML=`
          <div class="finder-toolbar">
            <h2 id="filterTitle"><svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" stroke-width="1.8" fill="none"><path d="M2 6h4m5 0h11M2 17h11m5 0h4"/><circle cx="8.5" cy="6" r="2.5"/><circle cx="15.5" cy="17" r="2.5"/></svg>Filters</h2>
            <button type="submit" id="showResults"><span>View results</span><b id="mobileCount"></b><span aria-hidden="true">↓</span></button>
            <button class="text-control" id="resetFilters" type="button"><span aria-hidden="true">↺</span> Reset</button>
          </div>
          <div id="filterFields"></div>
          <p id="filterErrors" class="filter-errors" role="alert" hidden></p>`;
    $('finderResults').innerHTML=`
          <div class="results-bar">
            <h2><span id="resultsTitle" tabindex="-1">Matching products</span><span id="resultCount"></span></h2>
            <label class="finder-lookup">
              <svg width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="2" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15.5 15.5 6 6"/></svg>
              <input id="finderSearch" type="search" maxlength="80" aria-label="Model or order code" placeholder="Model or order code" autocomplete="off">
            </label>
          </div>
          <span id="liveCount" class="visually-hidden" role="status"></span>
          <div id="activeFilters"></div>
          <p id="criteria" class="criteria"></p>
          <div class="empty-state" id="emptyState" hidden>
            <h3>No listed product matches these conditions.</h3>
            <p id="emptyReason"></p>
            <div id="recovery"></div>
            <button type="button" class="text-control" id="resetEmpty">Reset filters</button>
          </div>
          <div id="productResults"></div>
          <button type="button" class="text-control" id="editFilters"><span aria-hidden="true">↑</span> Edit filters</button>`;
  }
  function bind(){
    // 兩欄高度會隨工法、語言與頁次改變；短欄保持可見，長欄仍可完整捲動。
    if (window.ResizeObserver) {
      const observer=new ResizeObserver(entries=>{
        for(const {target} of entries)target.style.setProperty('--panel-height',target.offsetHeight+'px');
      });
      document.querySelectorAll('.finder-layout > *').forEach(el=>observer.observe(el));
    }
    $('resultsTitle').textContent=spec.heading;
    $('finderSearch').value=values.lookup||'';
    if(key==='threading') {
      $('finderSearch').placeholder='Insert code';
      $('finderSearch').setAttribute('aria-label','Insert code');
    }
    const form=$('filterForm'), results=$('productResults');
    form.addEventListener('submit',e=>{e.preventDefault();jump($('resultsTitle'));});
    form.addEventListener('input',e=>{
      const id=e.target.dataset.field;
      if(id)change(id,e.target.validity.badInput?'invalid':e.target.value);
    });
    form.addEventListener('click',e=>{
      const b=e.target.closest('button[data-field]');
      if(b) change(b.dataset.field,b.getAttribute('aria-pressed')==='true'?'':b.value);
    });
    form.addEventListener('toggle',e=>{
      const id=e.target.dataset.panel;
      if(id)e.target.open?panelOpen.add(id):panelOpen.delete(id);
    },true);
    $('finderSearch').addEventListener('input',e=>change('lookup',e.target.value));
    $('finderContent').addEventListener('click',e=>{
      const button=e.target.closest('[data-remove]');
      if(!button)return;
      change(button.dataset.remove,'');
      $('resultsTitle').focus({preventScroll:true});
      $('resultsTitle').scrollIntoView({block:'nearest'});
    });
    results.addEventListener('click',e=>{
      const container=e.target.closest('[data-group]');
      if(!container)return;
      const group=current[container.dataset.group], next=e.target.closest('[data-page]'), item=e.target.closest('[data-choice]');
      if(item){values['pick_'+group.id]=item.dataset.choice;save();return;}
      if(next){
        const page=Number(next.dataset.page);
        if(page<0)pages.delete(group.id);else pages.set(group.id,page);
        if(small.matches)expanded=group.id;
        const index=Number(container.dataset.group);
        container.outerHTML=card(group,index);
        const first=results.children[index].querySelector('.spec-row');
        first?.focus({preventScroll:true});
        results.children[index].scrollIntoView({block:'start'});
      }else if(e.target.closest('summary')&&!small.matches)e.preventDefault();
    });
    results.addEventListener('toggle',e=>{
      const d=e.target;
      if(!d.isConnected||!d.matches('details[data-group]'))return;
      d.querySelector('summary').setAttribute('aria-expanded',String(d.open));
      if(small.matches&&d.open){
        expanded=current[d.dataset.group].id;
        for(const other of results.querySelectorAll('details[open]'))if(other!==d)other.open=false;
      }else if(!d.open && current[d.dataset.group]?.id===expanded)expanded=null;
    },true);
    $('resetFilters').addEventListener('click',()=>reset());
    $('resetEmpty').addEventListener('click',()=>{reset();jump($('resultsTitle'));});
    $('editFilters').addEventListener('click',()=>{$('showResults').focus({preventScroll:true});form.scrollIntoView({block:'start'});});
    small.addEventListener('change',()=>{expanded=null;renderResults();});
    // 每類範例可繼續編輯，套用後與手選共用相同的查表和網址流程。
    const menu=$('examples'),trigger=menu.querySelector('summary');
    $('exampleList').innerHTML=spec.examples.map(([name],i)=>`<button type="button" data-example="${i}">${esc(name)}</button>`).join('');
    menu.hidden=false;
    menu.addEventListener('click',e=>{
      const b=e.target.closest('button');if(!b)return;
      menu.open=false; reset(spec.examples[b.dataset.example][1]);
      trigger.focus({preventScroll:true});
      if(matchMedia('(max-width:899.98px)').matches)jump($('resultsTitle'));
    });
    document.addEventListener('click',e=>{if(!menu.contains(e.target))menu.open=false;});
    menu.addEventListener('keydown',e=>{if(e.key==='Escape'){menu.open=false;trigger.focus();}});
    menu.addEventListener('focusout',e=>{if(e.relatedTarget&&!menu.contains(e.relatedTarget))menu.open=false;});
  }
  async function layout(part){const response=await fetch('/'+part+'/'+part+'.html');if(!response.ok)throw Error(part);$(part+'-placeholder').innerHTML=await response.text();if(part==='header'){const button=$('mobileMenuBtn'),nav=$('topNav');button?.setAttribute('aria-controls','topNav');button?.setAttribute('aria-expanded','false');button?.addEventListener('click',()=>{const open=nav.classList.toggle('active');button.setAttribute('aria-expanded',String(open));button.setAttribute('aria-label',open?'Close Menu':'Open Menu');});}}
  Promise.all([layout('header'),layout('footer')]).catch(()=>{});
  loadAdapter().then(api=>{
    adapter=api;
    if(key==='boring')allSeries=api.filter({}).groups.map(g=>g.id);
    mount();
    bind();
    render();
    $('loading').hidden=true;
    $('finderContent').hidden=false;
  }).catch(error=>{
    $('loading').hidden=true;
    $('loadError').hidden=false;
    $('loadError').textContent='Catalog selection data could not be loaded. Reload the page to try again.';
    console.error(error);
  });
})();
