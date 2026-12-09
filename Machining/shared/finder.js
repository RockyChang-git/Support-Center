/* Machining 共用初篩介面：只處理需求、候選與帶入網址，不在分類頁建立切削計算。 */
(function(){
  'use strict';
  const $=id=>document.getElementById(id),key=document.body.dataset.finder,config=FINDER_CATALOG.categories[key];
  const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const params=new URLSearchParams(location.search),values=Object.fromEntries(params),small=matchMedia('(max-width:575.98px)');
  let adapter,current=[],signature='',expanded=null;
  // 舊的詳細設定分享網址仍打開原產品工具；新初篩不解讀或改寫轉速、進給。
  if(config.legacy&&['rpm','vc','feed','values','holderId','insertId','bar','toleranceUpper','toleranceLower','machineMaxRpm'].some(id=>params.has(id))){location.replace(config.legacy+location.search+location.hash);return;}
  function safeHref(href){try{const u=new URL(href,location.origin);return u.origin===location.origin&&u.pathname.startsWith('/CuttingData/')?u.href:'';}catch{return '';}}
  function script(src){return new Promise((resolve,reject)=>{const el=document.createElement('script');el.src=src;el.onload=resolve;el.onerror=()=>reject(Error(src));document.head.append(el);});}
  async function json(src){const response=await fetch(src);if(!response.ok)throw Error(src);return response.json();}
  // 各分類只載入對應產品的正式選型核心；切削表與計算規則不抄進分類資料。
  async function loadAdapter(){
    if(config.adapter==='directory')return FINDER_CATALOG.createDirectory(key,CUTTING_DATA_PRODUCTS);
    if(config.adapter==='chamfer'){
      await script('/Products/AceSpotDrill/product-dataV2.0.js');await script('/CuttingData/AceSpotDrill/chamfer-geometry.js');await script('/CuttingData/NCSpotDrill/data.js');await script('/CuttingData/NCSpotDrill/core.js');await script('/Machining/shared/chamfer-adapter.js');
      const core=CHAMFER_ADAPTER.create({aceData:PRODUCT_PAGE_DATA,aceGeometry:{getChamferGeometry:getChamferGeometry,calculateChamfer:calculateChamfer,calculateSpotting:calculateSpotting},ncData:NC_SPOT_DATA,ncCore:NC_SPOT_CORE});
      const pending=FINDER_CATALOG.createDirectory(key,CUTTING_DATA_PRODUCTS);
      return {
        fields:v=>[{id:'application',label:'Application',type:'select',options:[{value:'',label:'All operations'},{value:'chamfering',label:'Chamfering'},{value:'rounding',label:'Corner rounding'}]}].concat(v.application==='rounding'?pending.fields(v).map(f=>f.id==='product'?{...f,options:f.options.filter(o=>!o.value||o.value.startsWith('corner-rounding'))}:f):core.fields(v)),
        filter:v=>{
          if(v.application&&!['chamfering','rounding'].includes(v.application))return {groups:[],errors:['Choose a listed application.']};
          const result=v.application==='rounding'?{groups:[],errors:[],note:''}:core.filter(v);
          const pendingResult=pending.filter({...v,application:''});
          const more=pendingResult.groups.filter(g=>v.application==='rounding'?g.id.startsWith('corner-rounding'):v.application==='chamfering'?g.id==='chamfer-mill':true);
          return {...result,groups:(result.errors||[]).length?[]:(result.groups||[]).concat(more),note:(result.note||'')+' Other listed families need catalog review; their dimensions and material pairing are not verified by this filter.'};
        }
      };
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
    const verified=VERIFIED_ADAPTERS.create(key,sources);
    if(key!=='boring')return verified;
    const pending=FINDER_CATALOG.createDirectory(key,CUTTING_DATA_PRODUCTS);
    return {
      fields:v=>[{id:'family',label:'Boring system',type:'select',options:[{value:'',label:'All listed systems'},{value:'ninebore',label:'NineBore'},{value:'nineswiss',label:'NineSwiss modular head'}]}].concat(v.family==='nineswiss'?[]:verified.fields(v)),
      filter:v=>{
        if(v.family&&!['ninebore','nineswiss'].includes(v.family))return {groups:[],errors:['Choose a listed boring system.']};
        if(v.family==='nineswiss')return pending.filter({});
        const result=verified.filter(v);
        return v.family==='ninebore'||result.errors.length?result:{...result,groups:result.groups.concat(pending.filter({}).groups),note:result.note+' NineSwiss is listed for product review only; its dimensions and material pairing are not verified here.'};
      }
    };
  }
  // 相依選項真的改變時才重建欄位；保留焦點與未列入的輸入，避免靜默換成有效值。
  function fields(){
    const list=adapter.fields(values),next=JSON.stringify(list);
    if(signature===next)return;
    const focus=document.activeElement?.id;
    $('filterFields').innerHTML=list.map((f,i)=>{
      const value=values[f.id]??f.default??'';
      if(values[f.id]===undefined&&f.default!==undefined)values[f.id]=f.default;
      const id='filter-'+f.id,label='<label class="form-label" for="'+esc(id)+'"><span class="field-number">'+String(i+1).padStart(2,'0')+'</span>'+esc(f.label)+'</label>';
      let control;
      if(f.type==='select'){
        const options=f.options||[],unknown=value!==''&&!options.some(o=>String(o.value)===String(value));
        control='<select class="form-select" id="'+esc(id)+'" data-field="'+esc(f.id)+'">'+(unknown?'<option value="'+esc(value)+'" selected>Unlisted selection — revise</option>':'')+options.map(o=>'<option value="'+esc(o.value)+'"'+(String(value)===String(o.value)?' selected':'')+'>'+esc(o.label)+'</option>').join('')+'</select>';
      }else{
        control='<input class="form-control" id="'+esc(id)+'" data-field="'+esc(f.id)+'" type="'+(f.type==='number'?'number':'text')+'"'+(f.type==='number'?' step="any" inputmode="decimal"':'')+' value="'+esc(value)+'" placeholder="'+esc(f.placeholder||'')+'">';
        if(f.unit)control='<div class="input-group">'+control+'<span class="input-group-text">'+esc(f.unit)+'</span></div>';
      }
      return '<div class="col-12 col-sm-6 col-lg-'+(list.length===4?'3':'4')+'">'+label+control+(f.hint?'<p class="field-help mt-2 mb-0">'+esc(f.hint)+'</p>':'')+'</div>';
    }).join('');
    signature=next;if(focus)document.getElementById(focus)?.focus();
  }
  function setupMarkup(setup){return (setup.details||[]).map(item=>'<div><dt>'+esc(item.label)+'</dt><dd>'+esc(item.value)+'</dd></div>').join('');}
  function choose(group,index){return group.setups.find(s=>s.id===values['pick_'+group.id])||group.setups[index||0];}
  function save(){const p=new URLSearchParams();for(const [id,value] of Object.entries(values))if(value!==''&&value!==undefined)p.set(id,value);history.replaceState(null,'',location.pathname+(p.size?'?'+p:'')+location.hash);}
  // 所有顯示文字先跳脫；目的網址另限制為同站 Cutting Data，不接受任意跳轉。
  function render(){
    fields();const result=adapter.filter(values);current=result.groups||[];
    $('filterErrors').hidden=!(result.errors||[]).length;$('filterErrors').textContent=(result.errors||[]).join(' ');
    $('resultCount').textContent=current.length+' product '+(current.length===1?'family':'families')+' listed';
    $('criteria').textContent=result.note||'Select a listed setup and continue to its Cutting Data tool.';
    $('emptyState').hidden=!!current.length;
    $('emptyReason').textContent=(result.errors||[]).join(' ')||'No listed setup matches these conditions. Adjust the filters; missing catalog data is not treated as a match.';
    $('productResults').innerHTML=current.map((group,index)=>{
      const selected=choose(group),bodyId='family-body-'+index,review=group.status==='review',href=safeHref(selected?.href);
      return '<div class="col-12 col-md-6 col-xl-4"><details class="finder-card" data-group="'+index+'"'+(!small.matches||expanded===group.id?' open':'')+'><summary aria-expanded="'+(!small.matches||expanded===group.id)+'" aria-controls="'+bodyId+'"><span class="product-icon"><img src="'+esc(group.image||'/img/'+config.image)+'" alt=""></span><span><span class="card-kicker">'+esc(review?'CATALOG REVIEW':'YOUR OPTIONS')+'</span><h3>'+esc(group.name)+'</h3></span><span class="mobile-chevron" aria-hidden="true"><svg viewBox="0 0 16 16" fill="currentColor"><path d="M1.646 4.646a.5.5 0 0 1 .708 0L8 10.293l5.646-5.647a.5.5 0 0 1 .708.708l-6 6a.5.5 0 0 1-.708 0l-6-6a.5.5 0 0 1 0-.708"/></svg></span></summary><div class="card-body-content" id="'+bodyId+'"><p class="product-note">'+esc(group.description)+'</p><span class="match-badge'+(review?' review':'')+'">'+esc(review?'Data being prepared':group.setups.length+' listed setups')+'</span><label class="model-label" for="setup-'+index+'">'+(review?'Product family':'Matching tool / insert')+'</label><select class="form-select setup-select" id="setup-'+index+'" data-setup="'+index+'">'+group.setups.map(s=>'<option value="'+esc(s.id)+'"'+(s===selected?' selected':'')+'>'+esc(s.label)+'</option>').join('')+'</select><dl class="setup-details">'+setupMarkup(selected)+'</dl>'+(href?'<a class="card-action'+(review?' secondary':'')+'" href="'+esc(href)+'">'+esc(selected.actionLabel|| (review?'View cutting data status':'Get cutting data'))+'</a>':'<p class="text-danger">No verified tool link is available.</p>')+'</div></details></div>';
    }).join('');
    // 原生 details 保留鍵盤操作；桌面完整顯示，手機預設收合並維持一次只開一張。
    $('productResults').querySelectorAll('details').forEach(el=>{
      el.querySelector('summary').addEventListener('click',e=>{if(!small.matches)e.preventDefault();});
      el.addEventListener('toggle',()=>{el.querySelector('summary').setAttribute('aria-expanded',String(el.open));if(small.matches&&el.open){expanded=current[Number(el.dataset.group)].id;for(const other of $('productResults').querySelectorAll('details'))if(other!==el)other.open=false;}});
    });save();
  }
  $('filterForm').addEventListener('submit',e=>e.preventDefault());
  $('filterForm').addEventListener('input',e=>{if(!e.target.dataset.field)return;values[e.target.dataset.field]=e.target.validity.badInput?'invalid':e.target.value;render();});
  $('productResults').addEventListener('change',e=>{if(e.target.dataset.setup===undefined)return;const group=current[Number(e.target.dataset.setup)];values['pick_'+group.id]=e.target.value;render();});
  function reset(){for(const id of Object.keys(values))delete values[id];signature='';expanded=null;render();}
  $('resetFilters').addEventListener('click',reset);$('resetEmpty').addEventListener('click',reset);small.addEventListener('change',()=>{expanded=null;render();});
  async function layout(part){const response=await fetch('/'+part+'/'+part+'.html');if(!response.ok)throw Error(part);$(part+'-placeholder').innerHTML=await response.text();if(part==='header'){const button=$('mobileMenuBtn'),nav=$('topNav');button?.setAttribute('aria-controls','topNav');button?.setAttribute('aria-expanded','false');button?.addEventListener('click',()=>{const open=nav.classList.toggle('active');button.setAttribute('aria-expanded',String(open));button.setAttribute('aria-label',open?'Close Menu':'Open Menu');});}}
  Promise.all([layout('header'),layout('footer')]).catch(()=>{});
  loadAdapter().then(api=>{adapter=api;render();$('loading').hidden=true;$('finderContent').hidden=false;}).catch(error=>{$('loading').hidden=true;$('loadError').hidden=false;$('loadError').textContent='Catalog selection data could not be loaded. Reload the page to try again.';console.error(error);});
})();
