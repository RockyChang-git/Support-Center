/* 去毛邊初篩沿用正式型錄。只在本頁管理畫面、條件和網址，尺寸與材料比對由兩頁共用。 */
'use strict';
window.NINE9_DEBURRING_FINDER = (host, {product, products, query, detailUrl}) => {
  const {isNC, materialOptions, materialRow, filterRows, fluteCount, params, useHole, examples} = window.NINE9_DEBURRING;
  const families = [product, ...products.filter(p => p !== product && p.category === 'deburring')];
  const nc = families.find(isNC), mcc = families.find(p => p.id === 'mcc-deburring');
  if (!nc || !mcc) throw new Error('Incomplete deburring catalog');
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({
    '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
  })[c]);
  const el = id => document.getElementById('deb-' + id);
  const unique = list => [...new Set(list)];
  const sides = {front:'Front', back:'Back', both:'Both'};
  const angleOptions = unique(families.flatMap(p => p.rows.map(r => r.angle.replace('°',''))));
  const seats = unique(mcc.rows.map(r => r.holder));
  const flutes = unique(nc.rows.map(fluteCount));
  const choices = {side:Object.keys(sides), angle:angleOptions, material:materialOptions.map(pair=>pair[0]),
    family:['nc','mcc'], flutes, seat:seats, grade:unique(families.flatMap(p => p.rows.map(r => r.grade)))};
  const arrow = '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h16m-7-7 7 7-7 7"/></svg>';
  function radio(key,id,label) {
    const name = esc(key === 'side' ? id : key+'-'+(id||'any'));
    return `<input type="radio" class="btn-check" name="${key}" id="deb-${name}" value="${esc(id)}">
      <label for="deb-${name}">${label}</label>`;
  }
  const options = (key, list, prompt) => `<select class="form-select" name="${key}" id="deb-${key}">
    <option value="">${prompt}</option>${list.map(v=>`<option value="${esc(v)}">${esc(v)}</option>`).join('')}</select>`;
  const dimension = (key, label, hint) => `<label><span>${label}</span><span class="deb-unit"><input id="deb-${key}" name="${key}" type="number" inputmode="decimal" step="any" min="0" placeholder="Optional" aria-describedby="deb-error deb-${hint}"><span>mm</span></span></label>`;
  // 面別與角度使用原生單選，材料按鈕可再點一次取消。不要用顏色當作唯一選取提示。
  host.innerHTML = `
    <div class="deb-workspace">
      <form id="deb-form" class="panel" aria-labelledby="deb-form-heading" novalidate>
        <div class="deb-row deb-form-title">
          <h2 id="deb-form-heading"><svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.8" stroke-linecap="round"><path d="M2 6h4m5 0h11M2 17h11m5 0h4"/><circle cx="8.5" cy="6" r="2.5"/><circle cx="15.5" cy="17" r="2.5"/></svg>Filters</h2>
          <button class="deb-jump" type="submit" id="deb-jump"><span>View results</span><b id="deb-mobile-count"></b>${arrow}</button>
          <button class="deb-text" type="button" id="deb-reset"><svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10a9 9 0 1 1 2 8M3 4v6h6"/></svg>Reset</button>
        </div>
        <fieldset><legend><span>01</span>Edge to deburr</legend>
          <div class="deb-sides">${Object.entries(sides).map(([key,label])=>radio('side',key,
            `<img width="80" height="50" src="./images/edge-${key}.svg" alt=""><span>${label}</span>`)).join('')}</div>
        </fieldset>
        <section aria-labelledby="deb-stock-label">
          <div class="deb-row"><h3 id="deb-stock-label"><span>02</span>Workpiece material</h3>
            <button type="button" class="deb-text" id="deb-all-stock" aria-pressed="true">All materials</button>
          </div>
          <div class="deb-stock" id="deb-material">${materialOptions.map(([id,name])=>{
            const [iso, label]=name.split(' · ');
            return `<button type="button" data-stock="${esc(id)}" aria-pressed="false"><b class="deb-iso deb-iso-${esc(iso)}">${esc(iso)}</b><span>${esc(label)}</span></button>`;
          }).join('')}</div>
        </section>
        <fieldset><legend><span>03</span>Included angle</legend>
          <div class="deb-angles">${radio('angle','','Any angle')}${angleOptions.map(a=>radio('angle',a,esc(a)+'°')).join('')}</div>
        </fieldset>
        <section class="deb-refine" aria-labelledby="deb-refine-label">
          <div class="deb-row"><h3 id="deb-refine-label">Refine by series</h3><span id="deb-optional">Optional</span>
            <button class="deb-text" type="button" id="deb-show-all" hidden>All series</button>
          </div>
          <div class="deb-family">
            <button type="button" data-family="nc" id="deb-nc" aria-expanded="false" aria-controls="deb-nc-panel"><b>NC</b><span>Depth T</span></button>
            <button type="button" data-family="mcc" id="deb-mcc" aria-expanded="false" aria-controls="deb-mcc-panel"><b>MCC</b><span id="deb-mcc-label">Hole Ø</span></button>
          </div>
          <fieldset id="deb-nc-panel" hidden>
            <legend class="visually-hidden">NC Deburring</legend>
            <div class="deb-fields">${dimension('t','NC depth T','nc-note')}<label><span>NC flutes</span>${options('flutes',flutes,'Any flute count')}</label></div>
            <p id="deb-nc-note">Use the catalog T dimension. Hole diameter and workpiece C do not determine T.</p>
          </fieldset>
          <fieldset id="deb-mcc-panel" hidden>
            <legend class="visually-hidden">MCC Deburring Mill</legend>
            <div class="deb-fields" id="deb-size-fields">${dimension('hole','Hole Ø','mcc-note')}${dimension('c','Workpiece C','mcc-note')}</div>
            <p id="deb-mcc-note"></p>
            <button type="button" id="deb-chart" class="deb-text">Set C to 0.1 mm</button>
            <label class="deb-seat-field"><span>MCC seat</span>${options('seat',seats,'Any seat')}</label>
          </fieldset>
          <p class="deb-note" id="deb-scope"></p>
        </section>
        <p id="deb-error" class="text-danger" role="alert"></p>
      </form>
      <section class="deb-list" aria-labelledby="deb-status">
        <div class="deb-row deb-bar">
          <h2 id="deb-status" tabindex="-1"><span>Matching inserts</span><strong id="deb-count"></strong></h2>
          <label class="deb-search">
            <svg width="19" height="19" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="2" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15.5 15.5 6 6"/></svg>
            <input id="deb-search" type="search" form="deb-form" placeholder="Insert or order code" aria-label="Insert or order code" maxlength="60" autocomplete="off">
          </label>
        </div>
        <span class="visually-hidden" role="status" id="deb-live"></span>
        <div id="deb-results"></div>
        <button type="button" class="deb-text deb-return" id="deb-return">↑ Edit filters</button>
      </section>
    </div>`;

  const form = el('form');
  const expanded = new Set();
  const keys = ['t','flutes','hole','c','seat'];
  let family = '', material = '', grade = '', shared = null, badLink = false;
  let ncReference = false;
  const value = key => form.elements.namedItem(key).value;
  const isFront = () => value('side') === 'front';
  const showPanel = which => family === which;
  function reflect() {
    const front = isFront();
    if (!front && family === 'nc') family = '';
    el('nc').disabled = !front;
    el('optional').hidden = !!family;
    el('show-all').hidden = !family;
    el('mcc-label').textContent = front ? 'Hole Ø' : 'Seat';
    for (const key of ['nc','mcc']) {
      el(key).setAttribute('aria-expanded',String(showPanel(key)));
      el(key+'-panel').hidden = !showPanel(key);
    }
    // 背面範例保留圖面尺寸，只有正面 0.1C 才比對孔徑範圍。
    const hole = el('hole').value, c = el('c').value;
    el('size-fields').hidden = !front && !hole && !c;
    el('all-stock').setAttribute('aria-pressed',String(!material));
    for (const button of el('material').children) button.setAttribute('aria-pressed',String(button.dataset.stock===material));
    el('scope').textContent = !front ? 'Back access requires a separate clearance check. NC is listed for front edges only.'
      : family ? '' : 'Choose a series to filter by size or tool geometry.';
    el('mcc-note').textContent = !front ? (hole || c ? 'Hole Ø and workpiece C are for reference only.' : '') : Number(c) === 0.1
      ? (hole ? 'Hole chart active for front edges at C = 0.1 mm. Verify clearance separately.' : 'Enter the hole diameter to check the 0.1C chart.')
      : 'Hole Ø filters the MCC chart only at C = 0.1 mm. Other dimensions are for reference.';
    el('chart').hidden = !front || Number(c) === 0.1;
    for (const key of keys) {
      const reference = family === 'nc' && ncReference && ['hole','c'].includes(key);
      el(key).disabled = !reference && family !== (['t','flutes'].includes(key)?'nc':'mcc');
    }
  }
  function read() {
    const state = {side:value('side'), material, grade, angle:value('angle'), family, search:el('search').value.trim()};
    for (const key of keys) {
      const input = el(key);
      const active = !input.disabled;
      const invalid = active && (!input.validity.valid || (input.value && ['t','hole','c'].includes(key) && !(Number(input.value)>0)));
      input.setAttribute('aria-invalid', String(Boolean(invalid)));
      if (active && input.value) state[key] = input.value;
    }
    return state;
  }
  function remember(state) {
    const q = new URLSearchParams(location.search);
    // 從其他系列的詳頁返回後，分享連結的產品代號也要跟著目前選擇更新。
    if (q.has('product') && state.family) q.set('product', state.family === 'nc' ? nc.id : mcc.id);
    for (const k of ['family','side','angle','material','search',...keys,'insert','holder','grade']) q.delete(k);
    for (const [key,v] of Object.entries(state)) if (v && !(key === 'side' && v === 'front')) q.set(key,v);
    if (shared?.insert) q.set('insert', shared.insert);
    if (shared?.holder) q.set('holder', shared.holder);
    const url = location.pathname + (q.size ? '?' + q : '') + location.hash;
    history.replaceState(history.state,'',window.NINE9_I18N?.withLanguage(url)||url);
  }

  // 整列連結可用鍵盤開啟。孔徑範圍只顯示於正面 0.1C，其他工況改列刀片直徑。
  function resultCard(p,rows,state) {
    const small = isNC(p);
    // 僅標示本系列材料表中的牌號。使用者指定的 grade 仍由 filterRows 比對並原樣帶入詳頁。
    const suggested = state.material && materialRow(p,state)?.[3];
    const isChart = !small && isFront() && Number(state.c) === 0.1;
    const id=esc(p.id), open=expanded.has(p.id);
    const preview=state.search || rows.length<=3 ? rows : rows.slice(0,2);
    const list=open ? rows : preview;
    const rowHTML = list.map(r=>{
      const dimension = small ? r.depth.join('–') : isChart ? r.hole.join('–') : 'Ø'+r.diameter;
      const seat = small ? fluteCount(r) : r.holder;
      const current = shared?.insert === r.code;
      const link = detailUrl(p.id, params(p,state,r,current ? shared.holder : undefined));
      return `<a class="deb-insert" href="${esc(link)}"${current?' aria-current="true"':''}>
        <span class="deb-name"><strong>${esc(r.insert)}</strong><small>${esc(r.code)}</small></span>
        <span>${esc(r.angle)}</span>
        <span><span class="deb-mobile-key">${small?'Flutes':'Seat'} </span>${esc(seat)}</span>
        <span class="deb-measure"><span class="deb-mobile-key">${small?'T ':isChart?'0.1C Ø ':''}</span>${esc(dimension)}<span class="deb-mobile-key"> mm</span></span>
        <span class="deb-grade"><span class="visually-hidden">Grade </span>${esc(r.grade)}</span>
        <span class="deb-next"><span class="visually-hidden">View holders &amp; cutting data →</span>${arrow}</span></a>`;
    }).join('');
    return `<article class="panel deb-card" aria-labelledby="deb-heading-${id}">
      <header class="deb-row">
        <div>
          <div class="d-flex align-items-center flex-wrap gap-2">
            <h3 id="deb-heading-${id}">${esc(p.name)}</h3>
            ${suggested ? `<span class="deb-suggested"><span>Recommended grade</span> <strong>${esc(suggested)}</strong></span>` : ''}
          </div>
          <p>${small?'Front edge · X060 holders':'Front, back or both · 6 flutes'}</p>
        </div><span class="deb-badge">${rows.length} ${rows.length===1?'insert':'inserts'}</span>
      </header>
      <div class="deb-head" aria-hidden="true"><span>Insert / Order code</span><span>Angle</span><span>${small?'Flutes':'Seat'}</span>
        <span>${small?'T range (mm)':isChart?'0.1C hole Ø (mm)':'Insert Ø (mm)'}</span><span>Grade</span></div>
      <div id="deb-rows-${id}">${rowHTML}</div>
      ${preview.length < rows.length ? `<button class="deb-more" type="button" data-more="${id}" aria-expanded="${open}" aria-controls="deb-rows-${id}">${open?'Show fewer inserts':'Show all '+rows.length+' inserts'}</button>`:''}
    </article>`;
  }
  function find(state) {
    const phrase = state.search.toLowerCase();
    return families.filter(p => !state.family || state.family === (isNC(p)?'nc':'mcc')).map(p=>{
      const rows = filterRows(p,state).filter(r=>[r.insert,r.code,r.grade].some(x=>x.toLowerCase().includes(phrase)));
      return {p,rows};
    });
  }
  // 尺寸若僅供圖面交接，獨立列出，不與實際用來比對的條件混在一起。
  function summary(state) {
    const criteria = [];
    const chip = (key, label) => `<button type="button" data-clear="${key}"><span class="visually-hidden">Remove filter </span>${label}<span aria-hidden="true">×</span></button>`;
    if (state.side !== 'front') criteria.push(chip('side',esc(sides[state.side])));
    if (state.material) criteria.push(chip('material',esc(materialOptions.find(([k])=>k===state.material)[1].split(' · ')[1])));
    if (state.angle) criteria.push(chip('angle',esc(state.angle)+'°'));
    if (state.family) criteria.push(chip('family',esc(state.family.toUpperCase())));
    if (state.grade) criteria.push(chip('grade',esc(state.grade)));
    if (state.flutes) criteria.push(chip('flutes',`<span>Flutes</span> ${esc(state.flutes)}`));
    if (state.t) criteria.push(chip('t','T '+esc(state.t)+' mm'));
    if (state.seat) criteria.push(chip('seat',esc(state.seat)));
    const dimensions = [];
    if (state.hole) dimensions.push(chip('hole','Ø'+esc(state.hole)+' mm'));
    if (state.c) dimensions.push(chip('c','C '+esc(state.c)+' mm'));
    const reference = dimensions.length && !(state.family==='mcc' && useHole(state));
    if (!reference) criteria.push(...dimensions);
    return (criteria.length ? `<div class="deb-chips">${criteria.join('')}</div>` : '') +
      (reference ? `<div class="deb-chips deb-reference"><strong>Reference only</strong>${dimensions.join('')}</div>` : '');
  }
  function empty(state) {
    const fixes = [['search','Clear search'], ['grade','Clear grade'], ['hole','Clear hole diameter'], ['t','Clear depth T'],
      ['flutes','Clear flute count'], ['seat','Clear seat'], ['angle','Clear angle'], ['material','Clear material']];
    const available = fixes.filter(([key]) => state[key] && find({...state,[key]:''}).some(group=>group.rows.length));
    const message = state.search ? 'Check the insert number or order code.'
      : state.family==='nc' && material==='non-ferrous-metals' && state.flutes==='6' ? 'No six-flute XP9001 listed. Try three flutes.'
      : state.family==='nc' && material==='hardened-steel' ? 'No cutting row for this material'
      : state.family==='mcc' && useHole(state) ? 'No MCC hole range covers this diameter with the current filters.'
      : 'No catalog entry matches. Check the dimensions or clear a filter.';
    return `<section class="panel deb-empty"><h3>No matching inserts</h3><p>${message}</p>
      <div>${(available.length ? available.slice(0,2) : [['all','Reset filters']]).map(([key,label])=>
        `<button type="button" data-clear="${key}">${label}</button>`).join('')}</div></section>`;
  }
  function render() {
    reflect();
    const state=read(), results=el('results');
    const error = badLink ? 'Unknown filter in the link. Review the fields or reset.'
      : form.querySelector('[aria-invalid="true"]') ? 'Enter positive dimensions or leave them blank.' : '';
    const groups = error ? [] : find(state);
    for (const {rows} of groups) {
      const idx=rows.findIndex(r=>r.code===shared?.insert);
      if (idx>0) rows.unshift(...rows.splice(idx,1));
    }
    const count=groups.reduce((n,g)=>n+g.rows.length,0);
    const stale = shared?.insert && !groups.some(({rows})=>rows.some(r=>r.code===shared.insert));
    const warning = error || (stale ? 'The requested insert does not match these filters. Choose a listed insert or reset.' : '');
    el('error').textContent=warning;
    el('count').textContent=el('mobile-count').textContent=String(count);
    el('live').textContent=warning||count+(count===1?' insert':' inserts');
    const body = error ? '<p class="panel deb-empty">Check your input</p>'
      : !count ? empty(state) : `<p class="deb-guide">Select an insert to view holders and cutting data.</p>` +
        groups.filter(g=>g.rows.length).map(g=>resultCard(g.p,g.rows,state)).join('') +
        (state.material==='hardened-steel' && !state.family && isFront() ? '<p class="deb-note">NC has no catalog row for hardened steel.</p>' : '');
    results.innerHTML = (error ? '' : summary(state)) + body;
    if (!badLink && !stale) remember(state);
  }
  function load(raw, invalid = false) {
    form.reset();
    expanded.clear();
    badLink = invalid;
    const values={...raw};
    for (const [key,allowed] of Object.entries(choices)) {
      if (values[key] && !allowed.includes(values[key])) {values[key]=''; badLink=true;}
    }
    el(values.side||'front').checked=true;
    el('angle-'+(values.angle||'any')).checked=true;
    el('search').value=values.search||'';
    material=values.material||'';
    grade=values.grade||'';
    // 詳頁帶回的 NC 圖面可能含孔徑和倒角，不應因此切換產品，或套用 MCC 的孔徑表。
    const owner = families.find(p=>p.rows.some(row=>row.code===values.insert)) ||
      families.find(p=>p.id===values.product);
    const ncSize = values.flutes || values.t, mccSize = values.hole || values.c || values.seat;
    const inferNC = (ncSize || mccSize) && (owner ? isNC(owner) : ncSize);
    family=values.family || (inferNC ? 'nc' : mccSize ? 'mcc' : '');
    ncReference=family==='nc' && !!(values.hole || values.c);
    for (const key of keys) {
      el(key).value=values[key]||'';
      if (values[key] && el(key).value!==values[key]) badLink=true;
    }
    shared=values;
    render();
  }
  function changed() {
    expanded.clear();
    badLink=false;
    shared=null;
    render();
  }
  function jump(target) {
    target.focus({preventScroll:true});
    target.scrollIntoView({block:'start'});
  }
  el('reset').addEventListener('click',()=>load({}));
  el('show-all').addEventListener('click',()=>{
    const previous=el(family);
    family='';
    changed();
    previous.focus({preventScroll:true});
  });
  el('all-stock').addEventListener('click',()=>{material='';changed();});
  el('material').addEventListener('click',event=>{
    const stock=event.target.closest('[data-stock]')?.dataset.stock;
    if (!stock) return;
    material=material===stock?'':stock;
    changed();
  });
  for(const key of ['nc','mcc']) el(key).addEventListener('click',()=>{
    family=family===key?'':key;
    changed();
  });
  el('chart').addEventListener('click',()=>{
    el('c').value='0.1';
    changed();
    el('hole').focus();
  });
  form.addEventListener('input',changed);
  el('search').addEventListener('input',changed);
  form.addEventListener('submit',event=>{
    event.preventDefault();
    jump(form.querySelector('[aria-invalid="true"]')||el('status'));
  });
  el('return').addEventListener('click',()=>{
    el('jump').focus({preventScroll:true});
    form.scrollIntoView({block:'start'});
  });
  el('results').addEventListener('click',event=>{
    const action=event.target.closest('button');
    if(!action) return;
    const {clear,more}=action.dataset;
    if(more) {
      if(expanded.has(more)) expanded.delete(more); else expanded.add(more);
      render();
      const btn=host.querySelector('[data-more="'+more+'"]');
      if(btn) btn.focus({preventScroll:true});
      if(!expanded.has(more)) el('heading-'+more).scrollIntoView({block:'nearest'});
    } else if(clear) {
      if(clear==='all') load({});
      else {
        if(clear==='material') material='';
        else if(clear==='grade') grade='';
        else if(clear==='family') family='';
        else if(clear==='side') el('front').checked=true;
        else if(clear==='angle') el('angle-any').checked=true;
        else el(clear).value='';
        changed();
      }
      el('status').focus({preventScroll:true});
      el('status').scrollIntoView({block:'nearest'});
    }
  });
  // 範例、返回上一頁與手動篩選共用同一路徑。網址不帶入未驗證的試算值。
  const menu=el('examples'), trigger=menu.querySelector('summary');
  el('presets').innerHTML = examples.map(([id,label,values])=>{
    const hint = values.t ? materialOptions.find(([key])=>key===values.material)[1] : sides[values.side]+' · Ø'+values.hole+' mm';
    return `<button type="button" id="deb-${esc(id)}"><strong>${esc(label)}</strong><span>${esc(hint)}</span></button>`;
  }).join('');
  menu.hidden=false;
  for (const [id, , values] of examples) el(id).addEventListener('click',()=>{
    menu.open=false;
    load({...values, family:values.t?'nc':'mcc'});
    trigger.focus({preventScroll:true});
    if(window.matchMedia('(max-width: 899px)').matches) jump(el('status'));
  });
  document.addEventListener('click',e=>{ if(!menu.contains(e.target)) menu.open=false; });
  menu.addEventListener('keydown',e=>{if(e.key==='Escape'){menu.open=false;trigger.focus();}});
  menu.addEventListener('focusout',e=>{if(e.relatedTarget&&!menu.contains(e.relatedTarget)) menu.open=false;});
  // 過期分享連結可能混入兩個系列或重複條件，不能以最後一筆覆寫前一筆。
  const invalid = [...Object.keys(choices),'hole','c','t','insert','holder'].some(key=>query.getAll(key).length>1) ||
    (query.has('insert') && !query.get('insert')) ||
    (query.has('holder') && (!query.get('insert') || !query.get('holder'))) ||
    (query.get('family')==='nc' && (query.get('seat') || ['back','both'].includes(query.get('side')))) ||
    (query.get('family')==='mcc' && (query.get('flutes') || query.get('t')));
  load(Object.fromEntries(query), Boolean(invalid));
};
