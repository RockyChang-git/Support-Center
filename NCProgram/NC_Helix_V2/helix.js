/* 用意：正式 NC 服務從 DOM 取得數值。此層只管理選擇、欄位顯示、輸入檢查與輸出狀態。 */
window.currentMode = 'Mode1';
window.LangCtl = { get: (key,fallback) => key === 'form.results.machiningTime' ? tr('time') : fallback };

(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const all = selector => [...document.querySelectorAll('.helix-app '+selector)];
  const num = id => $(id).valueAsNumber;
  const active = () => currentMode === 'Mode3' ? 3 : currentMode === 'Mode2' ? pass : 1;
  const stages = () => currentMode === 'Mode2' ? [1,2] : [active()];
  const selected = () => HELIX_DATA.tools.find(t=>'00-'+t.id===getSelectedPartNo());
  const format = value => Number(value.toFixed(4));
  const text = (id,value) => { $(id).textContent=value; };
  const show = (id,value) => {text(id,value); $(id).hidden=!value;};
  const labels = (node,key) => {node.dataset.t=key; node.textContent=tr(key);};
  const option = (value,key) => {const o = new Option('',value); labels(o,key);return o;};
  const fmt = new Intl.NumberFormat('en-US',{maximumFractionDigits:2});
  const query = new URLSearchParams(location.search);
  let pass=1, example=false, dirty=false;
  const parts = [$('partsGroup1'),$('partsGroup2')];
  const groups = {Material01:'P',Material02:'P',Material03:'P',Material04:'P',Material06:'M',Material07:'K',Material08:'N',Material09:'N',Material10:'S',Material11:'S',Material12:'H'};
  const directMaterial = {highAlloy:'Material04',stainless:'Material06',castIron:'Material07',aluminium:'Material08',copper:'Material09',titanium:'Material11',hardened:'Material12'};
  const carbon = {carbon025:'Material01',carbon045:'Material02',carbon060:'Material02'};
  const linkedMaterial = () => Object.keys(directMaterial).find(k=>directMaterial[k]===$('selectMaterial').value);
  const catalogLabel = key => carbon[key]?tr('carbon')+' · '+(Number(key.slice(-3))/100).toFixed(2)+'% C':tr(directMaterial[key]||key);
  // NC 的低碳鋼大類在型錄中只有一列。比較明列材料名稱，不將其寫回使用者的材料條件。
  function comparisonKey(){
    const key=$('selectMaterial').value;
    const original=query.get('material');
    if(key && carbon[original]===key)return original;
    return linkedMaterial()||(key==='Material01'?'carbon025':'');
  }
  // 欄位只建立一次，切換語系時可保留焦點與修改值。
  function field(parent,id,key,symbol,unit,span='col-6',init='') {
    const col=document.createElement('div');
    col.className='field '+span;
    const label=document.createElement('label'),caption=document.createElement('span'),varName=document.createElement('i');
    label.htmlFor=id;
    if(key) {labels(caption,key); label.append(caption);}
    if(symbol) {varName.textContent=symbol;label.append(varName);}
    const wrapper=document.createElement('div'),input=document.createElement('input');
    wrapper.className='position-relative';
    input.className='form-control';
    input.id=id;
    input.type=id==='gcode'?'text':'number';
    if(input.type==='number') {
      input.step='any';
      input.inputMode='decimal';
    }
    input.required=true;
    input.defaultValue=init;
    input.placeholder='—';
    wrapper.append(input);
    if(unit) {
      const suffix=document.createElement('span');
      suffix.className='unit';
      suffix.textContent=unit;
      input.classList.add('has-unit');
      input.setAttribute('aria-description',unit);
      if(unit.length>2) input.style.setProperty('--unit-pad',unit.length===5?'63px':'82px');
      wrapper.append(suffix);
    }
    col.append(label,wrapper);
    parent.append(col);
  }
  for(let i=1;i<=3;i++){
    const group=document.createElement('div'),row=document.createElement('div');
    group.id='group'+i;
    row.className='row g-3';
    if(i<3) {
      const title=document.createElement('h3');
      labels(title,'pass'+i);group.append(title);
    }
    const col=i===3?'col-6':'col-4';
    if(i===3)field(row,'preBore3','pre','D₀','mm',col);
    for(const [prefix,key,letter] of [['machiningDia','diameter','D'],['depthDia','depth','L'],['pitch','pitch','P']]){
      field(row,prefix+i,key,letter,'mm',col);
    }
    group.append(row);$('dimensions').append(group);
  }
  field($('cutting'),'vc','vc','Vc','m/min');
  field($('cutting'),'fz','fz','fz','mm/tooth');
  field($('machineFields'),'toolNo','toolNo','T','','col-6','99');
  field($('machineFields'),'gcode','system','','','col-6','G54');
  for(const [id,label,symbol,value] of [['x','','X','0'],['y','','Y','0'],['zsafe','safe','Z','20'],['zsurface','surface','Z','0']]){
    field($('machineFields'),id,label,symbol,'mm','col-6',value);
  }
  field($('findFields'),'findD','diameter','D','mm');
  field($('findFields'),'findL','depth','L','mm');
  parts.forEach((select,index)=>{
    select.add(option('','pick'));
    const series=$('series').options[index].value;
    Object.keys(PART_TO_DIAMETER).filter(key=>getSeriesFromPart(key)===series)
      .forEach(key=>select.add(new Option(key,key)));
  });
  $('selectMaterial').add(option('','pick'));
  for(const key of Object.keys(groups)) $('selectMaterial').add(option(key,key));

  function switchTool(key) {
    const second=$('series').value==='99323';
    parts.forEach((select,i)=>{
      select.hidden=select.disabled=i!==Number(second);
      select.value=!select.disabled && PART_TO_DIAMETER[key]?key:'';
      if(!select.disabled) $('partLabel').htmlFor=select.id;
    });
    const part=getSelectedPartNo();
    $('toolDiameter').value=PART_TO_DIAMETER[part]||'';
    $('extension').hidden=!PART_TO_BARS[part];
    $('extensionBarSelect').replaceChildren(option('','pick'));
    for(const bar of PART_TO_BARS[part]||[]) $('extensionBarSelect').add(new Option(bar,bar));
  }

  function suggestions() {
    // 避免上次的手動數值在缺少料號或材料時成為本次建議。
    ['vc','fz','pitch1','pitch2','pitch3'].forEach(id=>{$(id).value='';});
    if(getSelectedPartNo() && $('selectMaterial').value) updateSuggestedParameters();
    else updateSpindleSpeed();
  }
  function setMode(mode) {
    currentMode=mode;
    pass=1;
    for(const button of all('#modes button')) button.setAttribute('aria-pressed',button.dataset.mode===mode);
    for(const i of [1,2,3]){
      const group=$('group'+i);
      group.hidden=!stages().includes(i);
      if(i<3) group.querySelector('h3').hidden=mode!=='Mode2';
      for(const input of group.querySelectorAll('input')){
        input.disabled=group.hidden;
        if(group.hidden)input.value='';
      }
    }
    $('passes').hidden=mode!=='Mode2';
  }
  function populate(sample,params,exampleTool) {
    $('settings').reset();
    $('coords').open=false;
    setMode('Mode1');
    example=sample;
    const tool=params?.get('tool')?.replace(/^00-/,'');
    const cooling=params?.get('coolant');
    const part=sample?(exampleTool||'00-99321-010-1320'):tool?'00-'+tool:'';
    const series=getSeriesFromPart(part)||(cooling==='internal'?'99323':'99321');
    const mismatch=part && (!PART_TO_DIAMETER[part] || (cooling && cooling!==(series==='99323'?'internal':'external')));
    $('series').value=series;
    switchTool(mismatch?'':part);
    const material=params?.get('material');
    $('selectMaterial').value=sample?'Material01':directMaterial[material]||carbon[material]||'';
    const startD=sample?Math.max(20,PART_TO_DRILL_RANGE[part].Dmin):0;
    for(const [id,param,start] of [['machiningDia1','diameter',startD],['depthDia1','depth',12]]){
      const v=Number(params?.get(param));
      $(id).value=sample?start:Number.isFinite(v)&&v>0?v:'';
    }
    suggestions();
    clearIssues();
    if(mismatch) show('inputError',tr('mismatch'));
    render();
  }

  // 依孔找刀只用正式切削資料的單孔初篩；選取後由 NC 產生器重新查自己的參數。
  function matches() {
    const diameter=num('findD'),depth=num('findL'),coolant=$('coolant').value;
    const valid=diameter>0&&depth>0;
    const tools=HELIX_CORE.getCandidates(HELIX_DATA.tools,{diameter,depth,coolant});
    text('found',!valid?'':tools.length?tr('match')+' ('+tools.length+')':tr('missing'));
    $('matches').replaceChildren();
    for(const tool of tools){
      const b=document.createElement('button'),spec=document.createElement('small');
      b.textContent=tool.id;
      spec.textContent=tr(tool.coolant)+' · Ø'+tool.dc+' mm · '+tr('maxDepth')+' '+tool.maxDepth+' mm';
      b.append(spec);
      b.onclick=()=>{
        setMode('Mode1');
        $('series').value=tool.series;
        switchTool('00-'+tool.id);
        $('machiningDia1').value=diameter;
        $('depthDia1').value=depth;
        $('finder').close();
        changed(true);
      };
      $('matches').append(b);
    }
  }
  $('find').onclick=()=>{
    $('findD').value=$('machiningDia'+active()).value;
    $('findL').value=$('depthDia'+active()).value;
    $('coolant').value=selected()?.coolant||'all';
    matches();
    $('finder').showModal();
  };
  $('finder').oninput=matches;
  $('closeFind').onclick=()=>$('finder').close();

  // 用意：NC 建議值採分段查表，切削資料頁另有原表與區間估算。對照只讀取，不回填設定。
  function compareValues() {
    const tool=selected(), d=num('machiningDia1'), material=$('catalogMaterial').value;
    const values=HELIX_CORE.materialRow(tool,material,d);
    const row=values && HELIX_CORE.getSuggestedPresets(tool,material,d);
    const power=HELIX_DATA.powers.find(item=>item.id===$('selectPower').value);
    text('compareTool',tool.id+(d>0?' · Ø'+d+' mm':'')+' · '+$('selectPower').selectedOptions[0].textContent);
    const makeCell=(tag,value)=>{
      const cell=document.createElement(tag);cell.textContent=value;return cell;
    };
    $('diff').replaceChildren();
    for(const [id,label,ref] of [['vc','Vc (m/min)',values?.vc[tool.series]],['fz','fz (mm/tooth)',row?.fz],['pitch1','P (mm)',row?.pitches[power.index]]]){
      const line=document.createElement('tr');
      line.classList.toggle('different',Boolean(row&&Number.isFinite(num(id))&&Math.abs(num(id)-ref)>1e-6));
      line.append(makeCell('th',label),makeCell('td',$(id).value||'—'),makeCell('td',row?Number(ref.toFixed(6)):'—'));
      $('diff').append(line);
    }
    text('basis',row?tr(row.kind)+' · Ø'+[...new Set(row.bounds)].join('–')+' mm · '+values.grade:tr('noRow'));
    $('source').href=new URL(tool.sourceUrl,new URL('/CuttingData/NCHelixDrill/',location.href)).href;
  }
  $('compare').onclick=()=>{
    const select=$('catalogMaterial');
    select.replaceChildren(option('','pick'));
    for(const item of HELIX_DATA.materials){
      select.add(new Option(item.iso+' · '+catalogLabel(item.id),item.id));
    }
    select.value=comparisonKey();
    compareValues();$('comparison').showModal();
  };
  $('catalogMaterial').onchange=compareValues;
  $('closeCompare').onclick=()=>$('comparison').close();

  // 只傳兩頁語意相同的項目。材料無一對一對應時，保留給使用者重新指定。
  function updateLinks() {
    const url=new URL(NINE9_I18N.withLanguage('/CuttingData/NCHelixDrill/index.html'));
    const tool=selected();
    if(tool){
      url.searchParams.set('tool',tool.id);
      url.searchParams.set('coolant',tool.coolant);
    }
    const material=linkedMaterial();
    if(material)url.searchParams.set('material',material);
    if(currentMode==='Mode1'){
      for(const [key,id] of [['diameter','machiningDia1'],['depth','depthDia1']]){
        if(num(id)>0)url.searchParams.set(key,num(id));
      }
    }
    url.searchParams.set('mode',tool?'tool':'hole');
    $('toCut').href=url.href;
  }
  function geometry(i) {
    const diameter=num('machiningDia'+i),depth=num('depthDia'+i),pitch=num('pitch'+i),dc=Number($('toolDiameter').value);
    const turns=Math.ceil(depth/pitch);
    if(!(diameter>dc && dc>0 && depth>0 && pitch>0 && turns>=1 && turns<=10000))return null;
    return {diameter,depth,dc,turns,radius:(diameter-dc)/2,actualPitch:depth/turns,series:$('series').value};
  }

  function render(keep=false) {
    $('sampleNote').hidden=!example;
    labels($('load').querySelector('span'),example?'reset':'load');
    const group=groups[$('selectMaterial').value]||'';
    const badge=$('iso');
    badge.textContent=group;
    badge.style.background=({P:'#0067ad',M:'#f6cd45',S:'#b52370',N:'#11784e',K:'#c83340',H:'#65727e'})[group]||'';
    badge.style.color=group==='M'?'#17293b':'white';
    const range=PART_TO_DRILL_RANGE[getSelectedPartNo()];
    text('limits',range&&currentMode!=='Mode3'?(currentMode==='Mode2'?tr('pass1'):tr('limits'))+' Ø'+range.Dmin+'–'+range.Dmax+' mm':'');
    const refs=[];
    if($('toolDiameter').value)refs.push(tr('tool')+' Ø'+$('toolDiameter').value+' mm',tr('teeth')+' 2');
    if(selected())refs.push(tr('insert')+' '+selected().insert);
    show('toolSummary',refs.join('  ·  '));
    $('compare').hidden=!selected()||currentMode!=='Mode1';
    const ref=comparisonKey();
    const vc=!$('compare').hidden && ref && HELIX_CORE.materialRow(selected(),ref,num('machiningDia1'))?.vc[selected().series];
    const differs=vc && num('vc')>0 && vc!==num('vc');
    show('catalogAlert',differs ? tr('checkVc')+' '+catalogLabel(ref)+' ('+vc+' m/min)' : '');
    text('machineHint','T'+($('toolNo').value||'—')+'  ·  '+$('gcode').value);
    text('rpmLabel',numValue('n'));
    text('feedLabel',numValue('vf'));
    all('#passes button').forEach((btn,i)=>btn.setAttribute('aria-pressed',pass===i+1));
    const g=geometry(active());
    text('turnLabel',g?fmt.format(g.turns):'—');
    text('needed',tr('need'));
    pathPreview.bind(g,keep);
    updateLinks();
    updateOutput();
  }
  function numValue(id) { return $(id).value?fmt.format(Number($(id).value)):'—'; }

  function clearIssues(){
    show('inputError','');
    for(const input of all('#settings [aria-invalid]')) input.removeAttribute('aria-invalid');
  }
  function changed(refresh=false) {
    example=false;
    dirty=Boolean($('result').value);
    clearIssues();
    if(refresh) suggestions();
    else updateSpindleSpeed();
    render();
  }
  $('settings').onsubmit=e=>e.preventDefault();
  $('series').onchange=()=>{
    const previous=getSelectedPartNo();
    const next=previous.replace(/^00-\d+-/,'00-'+$('series').value+'-');
    switchTool(next);changed(true);
  };
  parts.forEach(select=>select.onchange=()=>{switchTool(select.value);changed(true);});
  for(const id of ['selectMaterial','selectPower']) $(id).onchange=()=>changed(true);
  $('extensionBarSelect').onchange=()=>changed();
  $('settings').oninput=e=>{
    if(e.target.tagName!=='INPUT')return;
    if(currentMode==='Mode2' && e.target.closest('#dimensions'))pass=e.target.closest('#group2')?2:1;
    e.target.classList.remove('is-suggested');
    changed(e.target.id.startsWith('machiningDia'));
  };
  all('#modes button').forEach(b=>b.onclick=()=>{
    if(currentMode===b.dataset.mode)return;
    setMode(b.dataset.mode);changed(true);
  });
  all('#passes button').forEach((b,i)=>b.onclick=()=>{pass=i+1;render();});
  $('suggest').onclick=()=>changed(true);
  $('load').onclick=()=>{
    dirty=Boolean($('result').value);
    populate(!example,null,getSelectedPartNo());
    view(false);
  };
  $('tryExample').onclick=()=>$('load').click();

  // 用意：先在對應欄位顯示問題，正式服務仍會執行原有的產生前檢查。
  function invalid(id,reason) {
    const input=$(id);
    if($('zoom').open) $('zoom').close();
    if(input.closest('details')) $('coords').open=true;
    input.setAttribute('aria-invalid','true');
    show('inputError',reason);
    show('message',reason);
    input.focus({preventScroll:true});
    input.scrollIntoView({block:'center'});
    return false;
  }
  function validate(addOnly) {
    clearIssues();
    const key=getSelectedPartNo();
    if(!key)return invalid(parts.find(el=>!el.disabled).id,tr('materialError'));
    if(!$('selectMaterial').value)return invalid('selectMaterial',tr('materialError'));
    if(!(num('vc')>0 && Number($('n').value)>0))return invalid('vc',tr('valueError'));
    if(!Number.isInteger(num('toolNo')) || num('toolNo')<0)return invalid('toolNo',tr('valueError'));
    if(!/^G\d+(?:\.\d+)?(?:\s+P\d+)?$/i.test($('gcode').value.trim()))return invalid('gcode',tr('valueError'));
    if(addOnly)return true;
    const dc=PART_TO_DIAMETER[key];
    const {Dmin,Dmax}=PART_TO_DRILL_RANGE[key];
    for(const i of stages()) {
      for(const name of ['machiningDia','depthDia','pitch']){
        if(!(num(name+i)>0))return invalid(name+i,tr('valueError'));
      }
      const d=num('machiningDia'+i);
      if(!(d>dc))return invalid('machiningDia'+i,tr('larger'));
      if(i===1 && (d<Dmin||d>Dmax))return invalid('machiningDia1',tr('rangeError')+' Ø'+Dmin+'–'+Dmax+' mm');
      if(i!==1) {
        const first=i===2?num('machiningDia1'):num('preBore3');
        if(!(first>0 && first<d))return invalid(i===2?'machiningDia2':'preBore3',tr('valueError'));
        const ae=(d-first)/2;
        if(ae<PART_TO_MIN_AE[key]||ae>PART_TO_MAX_AE[key])return invalid('machiningDia'+i,tr('ae')+' '+PART_TO_MIN_AE[key]+'–'+PART_TO_MAX_AE[key]+' mm');
      }
      // 舊版預孔模式未攔截零螺距，沿用單孔工具的預覽圈數上限以免無限迴圈。
      if(!geometry(i))return invalid('pitch'+i,tr('limit'));
    }
    if(!(num('fz')>0 && Number($('vf').value)>0))return invalid('fz',tr('valueError'));
    for(const id of ['x','y','zsurface','zsafe']) if(!Number.isFinite(num(id)))return invalid(id,tr('valueError'));
    return true;
  }

  function view(code) {
    pathPreview.stop();
    $('drawing').hidden=code;
    $('program').hidden=!code;
    for(const btn of all('.view-tabs button')){
      const active=(btn.id==='ncTab')===code;
      btn.setAttribute('aria-selected',active);
      btn.tabIndex=active?0:-1;
    }
  }
  $('pathTab').onclick=()=>view(false);
  $('ncTab').onclick=()=>view(true);
  $('pathTab').parentElement.onkeydown=e=>{
    if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
    e.preventDefault();
    const code=e.key==='End'||(e.key!=='Home'&&$('program').hidden);
    view(code);$(code?'ncTab':'pathTab').focus();
  };
  const zoom=$('zoom'),preview=$('preview'),column=preview.parentElement;
  function zoomLabel(){
    $('enlarge').setAttribute('aria-pressed',zoom.open);
    $('enlarge').querySelector('use').setAttribute('href',zoom.open?'#collapse':'#expand');
    $('enlarge').title=tr(zoom.open?'close':'enlarge');
    $('enlarge').setAttribute('aria-label',$('enlarge').title);
  }
  $('enlarge').onclick=()=>{
    if(zoom.open)return zoom.close();
    zoom.append(preview);
    zoom.showModal();zoomLabel();
    const area=$('drawingArea');
    area.scrollLeft=(area.scrollWidth-area.clientWidth)/2;
    $('enlarge').focus({preventScroll:true});
  };
  zoom.onclose=()=>{
    column.prepend(preview);
    zoomLabel();$('enlarge').focus({preventScroll:true});
  };
  function updateOutput(){
    const filled=Boolean($('result').value);
    $('dot').hidden=!filled;
    $('emptyCode').hidden=filled;
    for(const btn of all('.code-tools button'))btn.disabled=!filled;
    labels($('generateButton').querySelector('span'),filled?'append':'generate');
    show('message',filled?tr(dirty?'changed':'caution'):'');
    text('machiningTimeResult',cumulativeMachiningTimeInSeconds?tr('time').replace('{time}',cumulativeMachiningTimeInSeconds.toFixed(2)):'');
  }
  function generate(addOnly){
    if(!validate(addOnly))return;
    const previous=$('result').value.length;
    if(addOnly)addTool();
    else calculateGCode();
    if(previous===$('result').value.length)return;
    dirty=false;
    view(true);updateOutput();
    $('result').scrollTop=previous?$('result').scrollHeight:0;
    if(!zoom.open && preview.getBoundingClientRect().top<0)preview.scrollIntoView({block:'start'});
  }
  $('generateButton').onclick=()=>generate(false);
  $('addToolButton').onclick=()=>generate(true);
  $('exportButton').onclick=exportToFile;
  $('copyButton').onclick=async()=>{
    try {await navigator.clipboard.writeText($('result').value);show('message',tr('copied'));}
    catch { $('result').focus();$('result').select();show('message',tr('copyManually')); }
  };
  $('clearButton').onclick=()=>{
    if(!confirm(tr('confirm')))return;
    clearOutput();dirty=false;updateOutput();
  };

  function translate(){
    all('svg.ico').forEach(icon=>icon.setAttribute('viewBox','0 0 24 24'));
    document.documentElement.lang=NINE9_I18N.htmlLanguage;
    document.title=tr('title')+' '+$('version').textContent+' | Nine9 Support Center';
    all('[data-t]').forEach(el=>labels(el,el.dataset.t));
    all('[data-aria]').forEach(el=>{
      el.setAttribute('aria-label',tr(el.dataset.aria));
      if(el.tagName==='BUTTON') el.title=tr(el.dataset.aria);
    });
    all('a[href]:not([href^="#"])').forEach(a=>a.href=NINE9_I18N.withLanguage(a.href));
    zoomLabel();
    clearIssues();
  }
  document.addEventListener('nine9:languagechange',()=>{translate();render(true);});
  translate();
  const incoming=['tool','material','coolant','depth','diameter'].some(k=>query.has(k));
  populate(!incoming,query);
})();
