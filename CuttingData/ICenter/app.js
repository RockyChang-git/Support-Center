/* i-Center 正式中心孔工具：孔形／IC配對讀同一份研究資料，型錄數字、手動深度與分段結果各有基準。 */
(() => {
  'use strict';
  const $=id=>document.getElementById(id), core=ICENTER_CORE;
  const ids=['standard','pilotDiameter','material','insertId','holderId','rpm','feed','depth','machineMaxRpm'];
  const controls=Object.fromEntries(ids.map(id=>[id,$(id)]));
  const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const fmt=(value,digits=4)=>Number.isFinite(value)?Number(value.toFixed(digits)).toLocaleString('en-US',{maximumFractionDigits:digits}):'—';
  const raw=value=>Number.isFinite(value)?String(Number(value.toFixed(8))):'';
  const familyForms={'DIN332 Form A':'A','DIN332 Form A+B':'AB','DIN332 Form R':'R','ANSI 60°':'ANSI'};
  const formNames={A:'DIN 332 · A',AB:'DIN 332 · A+B',R:'DIN 332 · R',ANSI:'ANSI · 60°'};
  const pdf='./sources/04_i-Center_p054-067.pdf';
  let data,state,copyText='',origin='manual',example=false;
  const form=()=>controls.standard.value==='ANSI'?'ANSI':document.querySelector('input[name="holeForm"]:checked').value;
  const input=()=>({insertId:controls.insertId.value,holderId:controls.holderId.value,materialId:controls.material.value,rpm:controls.rpm.value,feed:controls.feed.value,depth:controls.depth.value,machineMaxRpm:controls.machineMaxRpm.value});
  function holderDescription(holder){
    const group={standard_F:'Round shank · F',prebalanced_cylindrical_B:'Prebalanced round · B',square_25x25:'Square shank',double_flat_S:'Double flat · S'}[holder.holder_group]||holder.holder_group.replaceAll('_',' ');
    const size=holder.shank_cross_section_mm?`${holder.shank_cross_section_mm.join(' × ')} mm`:holder.shank_diameter?`${String(holder.shank_diameter.catalog_display).replaceAll('"','')} ${holder.shank_diameter.unit==='inch'?'in':'mm'}`:'';
    return [size,group,holder.hand?`${holder.hand[0].toUpperCase()+holder.hand.slice(1)} hand`:''].filter(Boolean).join(' · ');
  }
  function options(select,entries,previous,placeholder){
    select.replaceChildren(...(placeholder?[new Option(placeholder,'')]:[]),...entries.map(([value,label])=>new Option(label,value)));
    if(select===controls.material){
      const groups=new Map(core.materials(data).map(material=>[material.id,material.iso]));
      for(const option of select.options)option.dataset.iso=groups.get(option.value)||'';
    }
    select.value=entries.some(([value])=>value===previous)?previous:placeholder?'':entries[0]?.[0]||'';
  }
  function refresh({diameter=controls.pilotDiameter.value,insertId=controls.insertId.value,report=false}={}){
    const oldInsert=controls.insertId.value,oldHolder=controls.holderId.value;
    const all=core.findInserts(data,{standard:controls.standard.value,form:form()==='ANSI'?undefined:form()});
    const sizes=[...new Set(all.map(row=>row.dimensions.d1))].sort((a,b)=>a-b);
    options(controls.pilotDiameter,sizes.map(d=>{const ansi=all.find(row=>row.dimensions.d1===d)?.size_designation;return [String(d),`${ansi?ansi+' · ':''}Ø${fmt(d)} mm`];}),String(diameter));
    const materialId=controls.material.value;
    const matches=core.findInserts(data,{standard:controls.standard.value,form:form()==='ANSI'?undefined:form(),diameter:controls.pilotDiameter.value,materialId});
    options(controls.insertId,matches.map(row=>[row.id,`IC${row.ic} · ${row.grade_code} · ${row.parts_no}`]),insertId,'Choose an insert');
    // 只把同孔形、同 d1 且 p.55 明列的刀片放在快捷按鈕。有指名時仍保留原刀片與刀柄。
    const listed=materialId && !core.gradeListed(data,controls.insertId.value,materialId)
      ? matches.filter(item=>core.gradeListed(data,item.id,materialId)) : [];
    $('gradeOptions').hidden=!listed.length;
    $('gradeButtons').innerHTML=listed.map(item=>`<button type="button" class="btn secondary-button text-start text-break" data-grade-insert="${esc(item.id)}">
      <strong>IC${esc(item.ic)} · ${esc(item.grade_code)}</strong><span class="d-block fw-normal">${esc(item.parts_no)}</span></button>`).join('');
    options(controls.holderId,core.holdersFor(data,controls.insertId.value).map(holder=>[holder.parts_no,`${holder.parts_no} · ${holderDescription(holder)}`]),oldHolder,'Choose a holder');
    controls.holderId.disabled=!controls.insertId.value;
    $('matchingMessage').textContent=materialId
      ? `Dimension matches: ${matches.length} · Grades listed for this material: ${matches.filter(item=>core.gradeListed(data,item.id,materialId)).length}`
      : `${matches.length} matching ${matches.length===1?'insert':'inserts'} · compare the IC interface and fixed grade.`;
    $('formOptions').hidden=controls.standard.value==='ANSI';
    $('diameterHint').textContent=controls.standard.value==='ANSI'?'ANSI size and original catalog mm value are retained together.':'Select the pilot diameter, rather than the outer center-hole diameter.';
    $('formDescription').textContent={A:'60° straight seating cone, without the outer protective countersink.',AB:'60° seating cone with a 120° protective countersink. The insert tip angle is a separate feature.',R:'A radius seating surface. R describes the hole profile, rather than holder handedness.',ANSI:'ANSI sizes are a separate catalog family. Their cutting-table column mapping needs confirmation.'}[form()];
    if(report){const messages=[];if(oldInsert&&!controls.insertId.value)messages.push('Choose an insert for the new hole form and pilot diameter.');if(oldHolder&&!controls.holderId.value)messages.push('The previous holder was cleared; choose the matching IC interface.');$('selectionNotice').textContent=messages.join(' ');$('selectionNotice').hidden=!messages.length;}
  }
  // 第 67 頁的切削範圍仍可查閱。只有同時符合第 55 頁牌號用途，才提供一鍵帶入。
  function medianForSelection(){
    const insertId=controls.insertId.value,materialId=controls.material.value;
    return core.gradeListed(data,insertId,materialId) &&
      core.recommendation(data,{insertId,materialId,machineMaxRpm:controls.machineMaxRpm.value});
  }
  function applyMedians(){
    const recommended=medianForSelection();
    if(!recommended?.valid)return false;
    controls.rpm.value=raw(recommended.rpm);
    controls.feed.value=raw(recommended.feed);
    origin='median';
    return true;
  }
  function render(){
    state=core.calculate(data,input());const {insert,holder,material,cutting,stage}=state,row=cutting.row,d=insert?.dimensions;
    $('stainlessNotice').hidden=material?.id!=='M-stainless';
    $('stainlessNotice').textContent=$('stainlessNotice').hidden?'':core.stainlessNotice;
    // 牌號適用與切削欄分開顯示。ANSI 及 IC10 Ø1.5 即使牌號有列，也不借用相近的切削值。
    const advice=$('insertAdvice');
    advice.hidden=!insert;
    advice.classList.toggle('is-pending',!state.gradeMatch);
    const applicability=state.gradeMatch?'Catalog p. 55 lists this grade for the selected material group.':
      insert?.grade_code==='NC5074'?'Catalog p. 55 describes a small-diameter insert without listing specific materials.':'Confirm the individual grade for this material.';
    advice.innerHTML=!insert?'':!material?'<span>Select a workpiece material to check the insert grade.</span>':
      `<span>${state.gradeMatch?'Catalog grade match':'Pending manufacturer confirmation'}</span><strong>${esc(insert.grade_code)}</strong><span>${esc(insert.parts_no)}</span>
      <small>${esc(applicability)}</small>${!row?'<small>Cutting values need separate confirmation.</small>':''}
      <a class="d-inline-flex align-items-center py-2" href="${pdf}#page=2" target="_blank" rel="noopener">Grade applications · p. 55</a>`;
    $('materialBadge').dataset.iso=material?.iso||'';$('materialBadge').textContent=material?.iso||'—';
    $('insertHint').textContent=insert?`Order code ${insert.order_code} · ${insert.coating_catalog_table} · IC${insert.ic}. Grade is fixed for this part number.`:'The same pilot diameter may have more than one IC size.';
    $('holderHint').textContent=holder?`Holder code ${holder.code} · ${holderDescription(holder)}${holder.prebalance?` · G${holder.prebalance.grade.replace(/^G/,'')} at ${fmt(holder.prebalance.reference_speed_rpm,0)} rpm is a balance reference` : ''}.`:'Select a holder after choosing the insert.';
    $('cuttingSource').textContent=row?`Catalog p. 67 · IC${insert.ic} · ${cutting.column.catalog_header} · ${material.label}`:cutting.reason;
    $('catalogRanges').hidden=!row;
    $('catalogRanges').innerHTML=row?`<div><small>Spindle range S</small><strong>${fmt(row.spindle_speed_rpm.min,0)}–${fmt(row.spindle_speed_rpm.max,0)} rpm</strong></div><div><small>Feed range f</small><strong>${fmt(row.feed_mm_per_rev.min)}–${fmt(row.feed_mm_per_rev.max)} mm/rev</strong></div><p>Original f sequence: ${esc(row.feed_mm_per_rev.raw)} mm/rev · Vc ${esc(row.vc_m_per_min.operator)} ${fmt(row.vc_m_per_min.value)} m/min</p>`:'';
    $('rangeStartButton').disabled=!medianForSelection()?.valid;
    $('rangeStartButton').hidden=Boolean(row&&!state.gradeMatch);
    $('valueOrigin').textContent=origin==='example'?'Example values · adjustable starting setup.':origin==='median'?'Median recommendation · adjustable inputs.':origin==='retained'?'Retained inputs · check the new catalog row.':'Your initial spindle and feed settings.';
    if(row&&!state.gradeMatch) $('valueOrigin').textContent='Reference range only. Confirm the insert grade before entering your own values.';
    $('exampleNote').hidden=!example;
    for(const key of ['rpm','feed','depth','machineMaxRpm']){const error=state.fieldErrors[key]||'';$(key+'Error').textContent=error;controls[key].classList.toggle('is-invalid',Boolean(error));controls[key].setAttribute('aria-invalid',String(Boolean(error)));controls[key].setAttribute('aria-describedby',`${key}Error${key==='depth'?' depthHint':''}`);}
    $('resultRpm').textContent=$('mobileRpm').textContent=fmt(state.rpm,0);$('resultFeed').textContent=$('mobileFeed').textContent=fmt(state.feedRate,2);$('resultZ').textContent=$('mobileZ').textContent=fmt(state.z,4);
    $('phaseLabel').textContent=stage?'Initial cutting values · see the L2 stage below':'Your cutting values';
    $('resultInsert').textContent=insert?.parts_no||'Choose an insert';$('resultGrade').textContent=insert?`${insert.grade_code} · ${insert.coating_catalog_table}`:'';
    $('resultForm').textContent=insert?formNames[familyForms[insert.family]]:'—';$('resultDiameter').textContent=insert?`Ø${fmt(d.d1)} mm`:'—';$('resultIC').textContent=insert?`IC${insert.ic}`:'—';$('resultCode').textContent=insert?.order_code||'—';$('resultHolder').textContent=holder?.parts_no||'—';
    $('stagePanel').hidden=!stage;$('stageTrigger').textContent=stage?`At catalog L2 = ${fmt(stage.triggerDepth)} mm${stage.reached?' · your entered depth crosses this stage':''}.`:'';
    $('stageInitial').textContent=`${fmt(state.rpm,0)} rpm · ${fmt(state.feedRate,2)} mm/min`;$('stageReduced').textContent=stage?`${fmt(stage.rpm,0)} rpm · ${fmt(stage.feedRate,2)} mm/min`:'—';
    const coolant=row?.coolant;$('coolantNote').textContent=coolant?coolant.air?'Catalog coolant: Air.':`Internal coolant: ${coolant.internal?.legend||'not listed'} · External: ${coolant.external?.legend||'not listed'}${coolant.pressure_bar_min?` · pressure ≥${coolant.pressure_bar_min} bar`:''}.`:'';
    const actionable=state.warnings.filter(text=>/outside the listed|does not overlap|exceeds the listed L3/.test(text));
    const messages=[...state.errors,...actionable];if(!state.errors.length&&state.missingFields.length){const names={insertId:'insert',holderId:'holder',materialId:'material',rpm:'initial speed S',feed:'feed f',depth:'your programmed depth'};messages.unshift(`Complete your setup: ${state.missingFields.map(key=>names[key]||key).join(', ')}.`);}
    $('setupIssues').innerHTML=messages.length?`<ul>${messages.map(text=>`<li>${esc(text)}</li>`).join('')}</ul>`:'';$('setupIssues').classList.toggle('has-error',Boolean(state.errors.length));
    $('setupStatus').textContent=state.valid?actionable.length?'Check inputs':'Values calculated':state.errors.length?'Check input':'Complete setup';$('setupStatus').dataset.status=state.valid&&!actionable.length?'ready':'check';
    $('copyButton').disabled=!state.canCopy;$('copyFeedback').textContent='';
    $('dimensionTable').innerHTML=insert?`<dl class="dimension-grid">${Object.entries(d).map(([key,value])=>`<div><dt>${esc(key)}</dt><dd>${fmt(value)} mm</dd></div>`).join('')}</dl>`:'Choose an insert to see its catalog dimensions.';
    $('assemblyNote').textContent=holder?`Screw ${holder.screw.parts_no} · ${holder.screw.tightening_torque.value} ${holder.screw.tightening_torque.unit} · key ${holder.key}. Catalog holder L dimensions describe the holder, separately from insert L dimensions.`:'Same-IC pairing follows the catalog interface. Confirm your machine, clamping and assembly speed limit.';
    $('insertSource').hidden=!insert;if(insert)$('insertSource').href=`${pdf}#page=${insert.source.pdf_page}`;
    $('vcNote').textContent=state.cuttingValid?`Converted Vc = π × d1 × S / 1000 = ${fmt(Math.PI*d.d1*state.rpm/1000,2)} m/min. The catalog Vc entry is an upper bound, rather than a speed preset.`:'Enter cutting values to see the Vc conversion.';
    $('diagramCanvas').innerHTML=ICENTER_DIAGRAMS.renderSection({insert,form:form(),depth:state.depth});
    $('mobileSummary').hidden=!state.cuttingValid;$('mobileSummary').setAttribute('aria-label',`View machining setup: initial S ${fmt(state.rpm,0)} rpm, initial Vf ${fmt(state.feedRate,2)} mm/min, programmed Z ${fmt(state.z)} mm.`);
    copyText=state.canCopy?buildCopy():'';saveURL();
  }
  function buildCopy(){const s=state,i=s.insert;const lines=['i-Center | '+i.family,`Material: ${s.material.label}`,`Insert: ${i.parts_no} | IC${i.ic} | Grade: ${i.grade_code} | Order code: ${i.order_code}`,`Holder: ${s.holder.parts_no} | same-IC catalog interface pairing`,`Pilot d1: ${i.dimensions.d1} mm`,`Initial S: ${fmt(s.rpm,0)} rpm | f: ${fmt(s.feed)} mm/rev | Initial Vf: ${fmt(s.feedRate,2)} mm/min`,`Entered depth: ${fmt(s.depth)} mm | Z: ${fmt(s.z)} mm`,s.depthBasis,`Input origin: ${origin} | Range basis: ${s.valueBasis}`];if(s.stage)lines.push(`At L2 ${s.stage.triggerDepth} mm: S ${fmt(s.stage.rpm,0)} rpm, f unchanged ${fmt(s.stage.feed)} mm/rev, Vf ${fmt(s.stage.feedRate,2)} mm/min. L2 is a stage reference, not an automatic final depth.`);lines.push(`Catalog dimensions: ${Object.entries(i.dimensions).map(([k,v])=>`${k} ${v}`).join(' | ')} mm`,...s.warnings,`Insert source: printed p. ${i.source.printed_page} / PDF p. ${i.source.pdf_page}`,new URL(`${pdf}#page=${i.source.pdf_page}`,location.href).href);return lines.join('\n');}
  function saveURL(){const params=new URLSearchParams({standard:controls.standard.value,form:form()});for(const id of ids)if(controls[id].value)params.set(id,controls[id].value);const url=location.pathname+'?'+params+location.hash;history.replaceState(null,'',window.NINE9_I18N?.withLanguage(url) || url);}
  function loadExample(){controls.standard.value='DIN';document.querySelector('input[name="holeForm"][value="AB"]').checked=true;controls.material.value='P-carbon-lt03';controls.machineMaxRpm.value='';refresh({diameter:'2.5',insertId:'I9MT1003B0250-NC2057'});controls.holderId.value=core.holdersFor(data,controls.insertId.value)[0]?.parts_no||'';applyMedians();controls.depth.value='6';origin='example';example=true;$('selectionNotice').hidden=true;render();}
  function lookup(){const needle=$('partLookup').value.trim().toUpperCase().replace(/[^A-Z0-9]/g,'');if(!needle){$('lookupFeedback').textContent='Enter a complete part number or order code.';return;}const rows=data.insert_inventory.items;const exact=rows.filter(row=>[row.parts_no,row.order_code].some(value=>value.toUpperCase().replace(/[^A-Z0-9]/g,'')===needle));const matches=exact.length?exact:rows.filter(row=>row.parts_no.toUpperCase().replace(/[^A-Z0-9]/g,'').includes(needle));if(matches.length!==1){$('lookupFeedback').textContent=matches.length?`${matches.length} matches. Enter the complete part number or order code.`:'No listed cutting insert matches this part number.';return;}const item=matches[0],shape=familyForms[item.family];controls.standard.value=shape==='ANSI'?'ANSI':'DIN';if(shape!=='ANSI')document.querySelector(`input[name="holeForm"][value="${shape}"]`).checked=true;refresh({diameter:String(item.dimensions.d1),insertId:item.id,report:true});origin='retained';example=false;$('lookupFeedback').textContent=`Selected ${item.parts_no}. Choose its holder and cutting inputs.`;render();}
  $('setupForm').addEventListener('submit',event=>event.preventDefault());
  $('gradeButtons').addEventListener('click',event=>{
    const id=event.target.closest('[data-grade-insert]')?.dataset.gradeInsert;
    if(!id || ![...controls.insertId.options].some(option=>option.value===id)
      || !core.gradeListed(data,id,controls.material.value))return;
    controls.insertId.value=id;
    controls.insertId.dispatchEvent(new Event('change',{bubbles:true}));
    controls.insertId.focus();
  });
  for(const id of ids)controls[id].addEventListener(['standard','pilotDiameter','material','insertId','holderId'].includes(id)?'change':'input',()=>{if(!data)return;example=false;const wasPreset=['example','median'].includes(origin);if(['standard','pilotDiameter','material','insertId'].includes(id))refresh({report:true});if(['standard','pilotDiameter','material','insertId'].includes(id)){if(wasPreset&&(!core.gradeListed(data,controls.insertId.value,controls.material.value)||!applyMedians())){controls.rpm.value='';controls.feed.value='';origin='manual';}else if(!wasPreset)origin='retained';}if(['rpm','feed'].includes(id))origin='manual';render();});
  document.querySelectorAll('input[name="holeForm"]').forEach(radio=>radio.addEventListener('change',()=>{example=false;refresh({report:true});if(['example','median'].includes(origin)){if(!core.gradeListed(data,controls.insertId.value,controls.material.value)||!applyMedians()){controls.rpm.value='';controls.feed.value='';origin='manual';}}else origin='retained';render();}));
  // 聚焦數字欄位後按方向鍵或滾輪，以現場常用微調單位更新；不改寫更細的手動輸入。
  for(const [id,step] of [['rpm',100],['feed',.001],['depth',.1]]){const control=controls[id];const adjust=sign=>{if(!control.value)return;const next=Number((Number(control.value)+sign*step).toFixed(6));if(next<=0)return;control.value=raw(next);control.dispatchEvent(new Event('input',{bubbles:true}));};control.addEventListener('keydown',event=>{if(!['ArrowUp','ArrowDown'].includes(event.key))return;event.preventDefault();adjust(event.key==='ArrowUp'?1:-1);});control.addEventListener('wheel',event=>{if(document.activeElement!==control||!event.deltaY||event.ctrlKey)return;event.preventDefault();adjust(event.deltaY<0?1:-1);},{passive:false});}
  $('lookupButton').addEventListener('click',lookup);$('partLookup').addEventListener('keydown',event=>{if(event.key==='Enter'){event.preventDefault();lookup();}});$('exampleButton').addEventListener('click',loadExample);
  $('rangeStartButton').addEventListener('click',()=>{if(applyMedians()){example=false;render();}});
  $('resetButton').addEventListener('click',()=>{for(const id of ['insertId','holderId','rpm','feed','depth','machineMaxRpm'])controls[id].value='';origin='manual';example=false;$('selectionNotice').hidden=true;$('lookupFeedback').textContent='';refresh();render();});
  $('copyButton').addEventListener('click',async()=>{if(!copyText)return;const text=copyText;try{await navigator.clipboard.writeText(text.split('\n').map(line => window.NINE9_I18N?.translate?.(line) ?? line).join('\n'));if(copyText===text)$('copyFeedback').textContent='Machining setup copied.';}catch{$('copyFeedback').textContent='Copy is unavailable in this browser. Select the displayed values to copy.';}});
  async function layout(part){const response=await fetch(`../../${part}/${part}.html`);if(!response.ok)return;$(part+'-placeholder').innerHTML=await response.text();if(part==='header'){const button=$('mobileMenuBtn'),nav=$('topNav');if(!button||!nav)return;button.setAttribute('aria-controls','topNav');button.setAttribute('aria-expanded','false');button.addEventListener('click',()=>{const open=nav.classList.toggle('active');button.setAttribute('aria-expanded',String(open));button.setAttribute('aria-label',open?'Close Menu':'Open Menu');});}}
  async function start(){try{const response=await fetch('./data.json');if(!response.ok)throw Error('data');data=await response.json();options(controls.material,core.materials(data).map(item=>[item.id,item.label]),'','Choose material');for(const icon of document.querySelectorAll('.form-icon'))icon.innerHTML=ICENTER_DIAGRAMS.formIcon(icon.dataset.form);$('insertParts').replaceChildren(...data.insert_inventory.items.map(item=>new Option(`IC${item.ic} · ${item.order_code}`,item.parts_no)));const params=new URLSearchParams(location.search);params.delete('lang');if(!params.size)loadExample();else{controls.standard.value=params.get('standard')==='ANSI'?'ANSI':'DIN';const shape=params.get('form');if(['A','AB','R'].includes(shape))document.querySelector(`input[name="holeForm"][value="${shape}"]`).checked=true;if(core.materials(data).some(m=>m.id===params.get('material')))controls.material.value=params.get('material');refresh({diameter:params.get('pilotDiameter'),insertId:params.get('insertId')});for(const id of ['holderId','rpm','feed','depth','machineMaxRpm'])if(params.has(id))controls[id].value=params.get(id);origin='manual';render();}$('loading').hidden=true;$('workspace').hidden=false;}catch(error){$('loading').hidden=true;$('loadError').hidden=false;$('loadError').textContent='i-Center data could not be loaded. Reload the page to try again.';}}
  Promise.all([layout('header'),layout('footer')]).catch(()=>{});start();
})();
