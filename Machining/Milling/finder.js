/* 初篩只列實際的刀體與刀片交集，完整料號和查詢條件由網址交給切削資料頁。 */
(() => {
  'use strict';
  const {byId, esc, operation, mounting, connection, label, uniqueNumbers, options, path, picture, start} = MillView;
  // 工法圖以同一個軸測角度呈現肩部和圓鼻輪廓，並以橘色標示加工面。
  function profile(key) {
    const round = key === 'C';
    const near = round ? 'V47 Q30 58 41 63.5' : 'V58 L41 63.5';
    const far = round ? 'L80 42.5 Q69 37 69 26 V23' : 'L80 42.5 69 37 V23';
    return `<svg class="profile" aria-hidden="true" viewBox="0 0 100 94" stroke="#305674" stroke-width="1.6" stroke-linejoin="round">
      <path fill="#9ebfd5" d="M54 85 93 64V${key ? 49 : 35}L54 ${key ? 70 : 56}Z"/>
      ${key ? `<path fill="#eaf5ff" d="M7 32 46 11 69 23 30 44Z"/>
        <path fill="#ff8747" d="M30 44 ${near}L54 70 93 49 ${far}Z"/>
        <path d="M${round ? '37 60 76 39' : '30 58 69 37'}" fill="none" stroke="#b14b12"/>
        <path fill="#c5dcee" d="M7 32 30 44 ${near}L54 70V85L7 61Z"/>` :
        `<path fill="#eaf5ff" d="M7 32 46 11 93 35 54 56Z"/>
        <path fill="#c5dcee" d="M7 32 54 56V85L7 61Z"/>
        <path fill="#ff8747" d="M18 32 46 17 82 35 54 50Z"/>`}
    </svg>`;
  }

  start(({holders, materials}) => {
    const form = byId('filterForm');
    const query = new URLSearchParams(location.search);
    // 直接列出型錄選項。單選群組仍用原欄名，網址與詳頁共用同一組值。
    const choices = {
      series: [['','All operations'], ...Object.entries(operation)],
      diameter: [['','All'], ...uniqueNumbers(holders.map(h=>h.diameter)).map(d=>[d,'Ø'+d])],
      mount: [['','All'], ...Object.entries(mounting)],
      radius: [['','All'], ...uniqueNumbers(holders.flatMap(h=>h.radii)).map(r=>[r,'R'+r])]
    };
    for (const [name,items] of Object.entries(choices)) {
      const area = byId(name==='series'?'profiles':name);
      area.innerHTML = items.map(([value,text],i)=>{
        const id='pm-'+name+'-'+i;
        const display = name==='series'
          ? `${profile(value)}<strong>${esc(text)}</strong><span class="dot" aria-hidden="true"></span>`
          : esc(text);
        return `<input type="radio" class="btn-check" id="${id}" name="${name}" value="${esc(value)}" autocomplete="off" ${i===0?'checked':''}>
          <label class="${name==='series'?'op-choice':'pm-option'}" for="${id}">${display}</label>`;
      }).join('');
    }
    options(byId('material'), [['','All materials'],...materials.map(m=>[m.id,label(m)])]);
    const syncMaterial = window.mountFinderMaterials?.(byId('material'), materials.map(m=>({id:m.id,iso:m.iso,label:label(m)})));
    for (const key of MillView.filters) {
      const value = query.get(key);
      if (!value) continue;
      const field = form.elements.namedItem(key);
      if (key==='search') field.value=value.slice(0,64);
      else if (key==='radius') field.value=MillView.radiusValue(choices.radius.map(([r])=>r),value);
      else if (key==='material' ? materials.some(m=>m.id===value) : choices[key].some(([v])=>v===value)) field.value=value;
    }

    // 只按工法與安裝方式分組；每一列都能直接進入該料號。長度、刃數不同的同名刀體不合併。
    function card(rows, criteria) {
      const item = rows[0];
      const key = item.series + '-' + item.mount;
      const shank = item.mount === 'shank';
      const prefix = `${item.series} series · ${mounting[item.mount]}`;
      // 同一張刀體卡可能含 A06、A10 等不同刀片家族，須逐一列示交集。
      const families = new Map(rows.map(h => [h.family, h]));
      const advice = criteria.material ? Array.from(families.values(), h => {
        const {grades, inserts} = MillCatalog.insertOptions(h, criteria.material, criteria.radius);
        return `<div class="n9-recommendation is-compact">
          <b>${esc(h.family)}</b><span>${grades.length === 1 ? 'Recommended grade' : 'Matching inserts'}</span>
          <strong>${esc(grades.join(' / '))}</strong>
          ${inserts.length === 1 ? `<span>${esc(inserts[0].part)}</span>` : ''}
        </div>`;
      }).join('') : '';
      const cells = rows.map((h,index) => {
        const href = path('../../CuttingData/PowerMill/index.html', {part:h.part, ...criteria});
        return `<a class="model-line" href="${esc(href)}" ${index >= 3 ? 'hidden' : ''}
          aria-label="${esc(h.part)}, Ø${esc(h.diameter)}, L ${esc(h.length)}, Z ${esc(h.teeth)}, view cutting data">
          <span class="model-no">${esc(h.part)}</span>
          <span class="model-d">Ø${esc(h.diameter)}</span>
          <span>${esc(connection(h))}</span><span><span class="d-sm-none">L </span>${esc(h.length)}</span>
          <span><span class="d-sm-none">Z </span>${esc(h.teeth)}</span>
          <span class="go" aria-hidden="true">→</span></a>`;
      }).join('');
      return `<div>
        <article class="panel cutter-card h-100">
          <header class="d-flex align-items-center justify-content-between gap-2">
            <div><p class="category-label mb-1">${esc(prefix)}</p>
              <h3 class="h5 fw-bold mb-0">${esc(operation[item.series])}</h3></div>
            <span class="pm-n">${rows.length}</span>
            <div class="tool-crop ${item.mount}">${picture(item)}</div>
          </header>
          ${advice}
          <div class="model-line model-heading" aria-hidden="true">
            <span>Part number</span><span>D</span><span>${shank ? 'Shank' : 'Thread'}</span><span>L</span><span>Z</span><span></span>
          </div>
          <div id="${key}">${cells}</div>
          ${rows.length > 3 ? `<button class="more btn link-btn w-100" type="button"
            aria-expanded="false" aria-controls="${key}" data-rows="${rows.length}">Show all ${rows.length} cutters ↓</button>` : ''}
        </article>
      </div>`;
    }

    const results = byId('results');
    function clearFilter(key) {
      form.elements.namedItem(key).value = '';
      update();
      byId('results-title').focus({preventScroll:true});
      byId('results-title').scrollIntoView({block:'nearest'});
    }
    byId('pm-active').addEventListener('click', e=>{
      const action=e.target.closest('button[data-key]');
      if (action) clearFilter(action.dataset.key);
    });
    byId('pm-undo').addEventListener('click', e=>clearFilter(e.currentTarget.dataset.key));
    function update() {
      syncMaterial?.();
      const criteria = Object.fromEntries(new FormData(form));
      const rows = MillCatalog.filter(holders,criteria);
      // 只依現有型錄的交集淡化不合規格的尺寸，搜尋料號不會停用整個面板。
      for (const input of form.querySelectorAll('input[type="radio"]')) {
        input.disabled = Boolean(input.value && input.name!=='series' && !input.checked &&
          !MillCatalog.filter(holders,{...criteria,search:'',[input.name]:input.value}).length);
      }
      byId('pm-total').textContent=String(rows.length);
      byId('pm-active').innerHTML = MillView.filters.filter(key=>criteria[key]).map(key=>{
        const text = key==='search' ? criteria[key] : key==='material' ? label(materials.find(m=>m.id===criteria[key])) :
          choices[key].find(([value])=>value===criteria[key])[1];
        return `<button type="button" data-key="${key}"><span class="visually-hidden">Remove filter </span>
          <span ${key==='search'?'translate="no"':''}>${esc(text)}</span><span aria-hidden="true">×</span></button>`;
      }).join('');
      const groups = new Map();
      for (const row of rows) {
        const id = row.series + row.mount;
        if (!groups.has(id)) groups.set(id, []);
        groups.get(id).push(row);
      }
      byId('count').textContent = `${rows.length} of ${holders.length}`;
      byId('empty').hidden = rows.length !== 0;
      results.hidden = !rows.length;
      if (!rows.length) {
        const relaxed = ['search','radius','material','diameter','mount','series'].find(key =>
          criteria[key] && MillCatalog.filter(holders, {...criteria,[key]:''}).length);
        const advice = {search:'Clear the part number',radius:'Remove the corner radius',material:'Clear the work material',
          diameter:'Clear the diameter',mount:'Select all mounts',series:'Select all operations'};
        byId('pm-undo').hidden = !relaxed;
        if(relaxed) {
          byId('pm-undo').dataset.key=relaxed;
          byId('pm-undo').textContent=advice[relaxed];
        }
        byId('hint').textContent = relaxed ? advice[relaxed] + ' to see cutters matching the other filters.'
          : 'Broaden the selection. Only cataloged sizes and documented material matches are shown.';
      }
      results.innerHTML = [...groups.values()].map(group => card(group.sort((a,b) =>
        a.diameter - b.diameter || a.length - b.length),criteria)).join('');
      const url = path(location.pathname,criteria) + location.hash;
      history.replaceState(null,'',window.NINE9_I18N?.withLanguage(url) || url);
    }
    results.addEventListener('click', event => {
      const button = event.target.closest('.more');
      if (!button) return;
      const open = button.getAttribute('aria-expanded') !== 'true';
      const block = byId(button.getAttribute('aria-controls'));
      [...block.children].slice(3).forEach(row => {row.hidden = !open;});
      button.setAttribute('aria-expanded',String(open));
      button.textContent = open ? 'Show fewer ↑' : `Show all ${button.dataset.rows} cutters ↓`;
    });
    form.addEventListener('submit',event => {
      event.preventDefault();
      byId('results-title').focus({preventScroll:true});
      byId('results-title').scrollIntoView({block:'start'});
    });
    byId('pm-edit').addEventListener('click',()=>{
      form.querySelector('input[name="series"]:checked').focus({preventScroll:true});
      form.scrollIntoView({block:'start'});
    });
    form.addEventListener('input',update);
    // 搜尋欄在 form 外面，透過 form 屬性一起送出與重設。
    byId('search').addEventListener('input',update);
    form.addEventListener('reset',() => setTimeout(update,0));
    update();
  });
})();
