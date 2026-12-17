/* 詳細頁只展示原表範圍。換刀或變更條件後交集為空時，移除整組參考值。 */
(() => {
  'use strict';
  const { byId, esc, label, connection, operation, mounting, options, picture, uniqueNumbers, pdf, start, path } = MillView;
  const selectPart = byId('part'), work = byId('work'), re = byId('re'), grade = byId('grade');
  const query = new URLSearchParams(location.search);
  const filterState = Object.fromEntries(MillView.filters.map(key => [key,query.get(key)]));
  const back = path('../../Machining/Milling/index.html',filterState);
  byId('back').href = back;
  const metric = (name,value,unit) => `<div class="param">
    <dt>${esc(name)}</dt><dd>${esc(String(value).replace('~','–'))} <span>${esc(unit)}</span></dd></div>`;

  start(({holders,materials,cutting}) => {
    const requested = query.get('part');
    // 純語系網址仍為第一次開啟，須顯示與英文入口相同的型錄範例。
    const demo = ![...query.keys()].some(key => key !== 'lang');
    const selected = demo ? '00-99802-BC16-16A06' : requested;
    const holderMap = new Map(holders.map(h => [h.part,h]));

    // 純數字先對照刀徑，找不到再比對料號片段。含 Ø 或 mm 時只查刀徑。
    const search = byId('part-search'), matches = byId('part-matches');
    function preview() {
      const term = search.value.normalize('NFKC').trim();
      const size = term.match(/^(?:[ø⌀φd]\s*)?(\d+(?:[.,]\d+)?)\s*(?:mm)?$/i);
      let rows = [];
      if (size) rows = MillCatalog.filter(holders, {diameter: size[1].replace(',', '.')});
      if (term && (!size || (!rows.length && /^\d+$/.test(term)))) {
        rows = MillCatalog.filter(holders, {search: term});
      }
      byId('clear-search').hidden = !term;
      byId('part-count').textContent = !term ? '' : rows.length
        ? 'Choose a cutter · ' + rows.length : 'No cutters found. Try another part number or diameter.';
      matches.hidden = !rows.length;
      matches.innerHTML = rows.map(h => `<button type="button" data-part="${esc(h.part)}">
        <strong>${esc(h.part)}</strong>
        <span>Ø${esc(h.diameter)} · Z${esc(h.teeth)} · L${esc(h.length)} mm</span>
      </button>`).join('');
      matches.scrollTop = 0;
    }
    function clearSearch() {
      search.value = '';
      preview();
    }
    search.addEventListener('input',preview);
    byId('clear-search').addEventListener('click',() => {clearSearch(); search.focus();});
    matches.addEventListener('click',event => {
      const part = event.target.closest('[data-part]')?.dataset.part;
      if (!holderMap.has(part)) return;
      if (selectPart.value !== part) {
        selectPart.value = part;
        configure(false);
      }
      clearSearch();
      selectPart.focus();
    });
    for (const button of document.querySelectorAll('[data-jump]')) {
      button.addEventListener('click',() => {
        const target = byId(button.dataset.jump);
        target.focus({preventScroll:true});
        target.scrollIntoView({block:'start'});
      });
    }
    selectPart.add(new Option('Select a cutter', ''));
    for (const series of ['A','C']) {
      for (const mount of ['shank','screw']) {
        const group = document.createElement('optgroup');
        group.label = operation[series] + ' · ' + mounting[mount];
        for (const h of holders.filter(h => h.series === series && h.mount === mount)) {
          group.appendChild(new Option(h.part + '  ·  Ø' + h.diameter, h.part));
        }
        selectPart.appendChild(group);
      }
    }
    const requestedMaterial = demo ? 'SCM440' : query.get('material') || '';
    options(work, [['','Select material'],...materials.map(m => [m.id,label(m)])],requestedMaterial);
    const calc = window.Nine9Cutting;
    const syncMaterials = calc?.materials(work,materials.map(m=>({value:m.id,iso:m.iso,label:label(m)})));
    selectPart.value = holderMap.has(selected) ? selected : '';
    const message = byId('example');
    if (demo) {
      message.textContent = 'Example setup · Ø16 mm, cylindrical shank, SCM440. Change the cutter or material to look up your setup.';
      message.hidden = false;
    } else if (!selectPart.value && requested) {
      message.textContent = 'This cutter is not listed. Choose a part number from the catalog.';
      message.hidden = false;
    }

    let autoGrade = '';
    function configure(first) {
      autoGrade = '';
      const h = holderMap.get(selectPart.value);
      // 改選刀體後，分享連結與返回初篩都應對應新刀體，不可沿用舊搜尋條件。
      if (!first) Object.assign(filterState,{series:h?.series,diameter:h?.diameter,mount:h?.mount,search:''});
      const radii = h ? uniqueNumbers(h.radii) : [];
      const grades = h ? [...new Set(h.inserts.map(i => i.grade))] : [];
      options(re,[['','All radii'],...radii.map(v => [v,'R' + v])],first ? MillView.radiusValue(radii,query.get('radius')) : '');
      options(grade,[['','All grades'],...grades.map(v => [v,v])],first ? query.get('grade') : '');
      re.disabled = grade.disabled = !h;
      // 舊網址帶入不存在的限制時不可悄悄放寬到所有刀片。
      if (first && h && ((query.get('radius') && !re.value) || (query.get('grade') && !grade.value))) {
        work.value = '';
        message.textContent = 'The shared radius or grade is not listed for this cutter. Check the insert and select the material again.';
        message.hidden = false;
      }
      byId('family').textContent = h?.family || '—';
      byId('result-part').hidden = !h;
      byId('result-part').textContent = h ? h.part + ' · Ø' + h.diameter + ' mm' : '';
      byId('body-info').innerHTML = h ? `
        <p class="mt-3 mb-1 fw-bold">${esc(operation[h.series])}</p>
        <p class="muted mb-2">${esc(mounting[h.mount])} · ${esc(h.type)}</p>
        <dl class="specs mb-0">
          ${metric('Cutter Ø',h.diameter,'mm')}
          ${metric(h.mount === 'shank' ? 'Shank' : 'Thread',connection(h),h.mount === 'shank' ? 'mm' : '')}
          ${metric('Length L',h.length,'mm')}
          ${metric('Teeth Z',h.teeth,'')}
        </dl>
        <details>
          <summary>Series drawing</summary>
          <figure class="drawing mb-0">${picture(h,true)}
            <figcaption><a href="${pdf(h.page)}" target="_blank" rel="noopener">Catalog p. ${esc(h.page)} ↗</a></figcaption>
          </figure>
        </details>
        ${h.mount === 'screw' ? '<p class="small muted mt-3 mb-0">Confirm the extension and assembled reach separately.</p>' : ''}` : '';
      render(first);
    }

    function render(first = false, materialChanged = false) {
      const h = holderMap.get(selectPart.value);
      syncMaterials?.();
      const {row:m, inserts:allowed, grades} = MillCatalog.insertOptions(h, work.value, re.value);
      // 唯一可用的牌號才自動帶入。手選或分享網址指定的衝突照實顯示，材料切換時重新判定。
      if (materialChanged || !grade.value || grade.value === autoGrade) {
        autoGrade = m && grades.length === 1 ? grades[0] : '';
        grade.value = autoGrade;
      } else autoGrade = '';
      const inserts = allowed.filter(i => !grade.value || grade.value === i.grade);
      const advice = byId('mill-advice');
      const conflict = !inserts.length && allowed.length > 0;
      advice.hidden = !(work.value && h);
      advice.className = 'n9-recommendation' + (!inserts.length ? ' is-pending' : '');
      // 並列刀片依原表牌號分組，不把使用者的手選或表中第一列當成原廠首選。
      advice.innerHTML = advice.hidden ? '' : !allowed.length
        ? `<span>${m && m.inserts.length ? 'No matching inserts.' : 'Pending manufacturer confirmation'}</span>`
        : `<span>${conflict ? 'Grade mismatch. Available alternatives' : grades.length === 1 ? 'Recommended grade' : 'Matching inserts'}</span>
          <span class="ms-auto">p.${esc(m.page)}</span>
          ${grades.map(g => `<div class="w-100"><strong class="text-primary-emphasis">${esc(g)}</strong> · ${
            allowed.filter(i => i.grade === g).map(i => esc(i.part)).join(' / ')}</div>`).join('')}`;
      const source = byId('source');
      const values = byId('values');
      source.href = pdf(m?.page || h?.page || 142);
      source.textContent = 'Catalog p. ' + (m?.page || h?.page || 142) + ' ↗';
      let explanation = '';
      if (!h) explanation = 'Select a cutter part number to see the available inserts.';
      else if (!work.value) explanation = 'Select a work material to see catalog cutting ranges and matching grades.';
      else if (!m) explanation = 'The selected material has no cutting row for this cutter. Choose another material or cutter.';
      else if (!inserts.length) {
        if (h.family === 'C04' && m.iso === 'H') explanation = 'Hardened steel calls for NC2032. The C04 insert list only includes NC30. No C04 cutting values are shown.';
        else if (h.family === 'A06' && grade.value === 'NC2032') explanation = 'NC2032 inserts are listed for A06, but the A06 cutting table has no data for this grade.';
        else explanation = 'No listed insert matches this material, grade and radius together. Try clearing the insert filters.';
      }
      // 改變刀具、材料或刀片都清除輸入與輸出，舊數值不能沿用到不同型錄列。
      const panel = byId('mill-calculation');
      if (explanation) {
        calc?.mount(panel,null);
        values.innerHTML = `<p class="pending-note mb-2">${esc(explanation)}</p>`;
      } else {
        const isA = h.series === 'A';
        const slot = cutting.series_A.notes.find(n => n.feed_reduction_percent != null);
        const limit = cutting.series_C.notes.find(n => n.Ae_limit)?.Ae_limit;
        // A 系列為 90° 肩銑，使用對應刀體的 D。C 系列圓弧刀刃需確認切深處有效直徑。
        calc?.mount(panel,{
          feedUnit:'fz', teeth:h.teeth, vc:calc.range(m.vc), feed:calc.range(m.fz),
          source:h.part + ' · p. ' + m.page,
          ...(isA ? {diameter:Number(h.diameter),slotFactor:Number(slot.remaining_feed_factor)} :
            {note:'Confirm the effective cutting diameter at the selected cutting depth.'})
        });
        values.innerHTML = `<p class="mb-3 fw-bold">${esc(label(m))}</p>
          <dl class="range-pair mb-3">
            ${metric('Cutting speed · Vc',m.vc,'m/min')}
            ${metric('Feed per tooth · fz',m.fz,'mm/tooth')}
          </dl>
          ${isA ? `${MillFigures.cards(m,h)}
            <p class="small muted mb-2">Check the operation against the catalog figures. The operation names still need confirmation.</p>
            <p class="pending-note mb-0">Keep the ramp angle below ${esc(h.angle)}°. The catalog specifies a ${esc(slot.feed_reduction_percent)}% feed reduction for slotting. The ranges above are unadjusted.</p>`
          : `${MillFigures.radiusCard(m,h,limit)}
            <p class="pending-note mb-0">The catalog recommends Ae below ${esc(limit.value)} mm.${m.iso === 'H' ? ' This row applies only below 52 HRC.' : ''}</p>`}`;
      }
      byId('insert-title').textContent = work.value ? 'Matching inserts' : 'Catalog inserts';
      byId('insert-count').textContent = String(inserts.length);
      byId('insert-hint').hidden = !inserts.length || Boolean(grade.value && re.value);
      byId('show-inserts').hidden = (!grade.value || Boolean(autoGrade)) && !re.value;
      byId('reset-insert').disabled = byId('show-inserts').hidden;
      byId('inserts').innerHTML = inserts.length ? `<div class="table-responsive">
        <table class="table catalog-table mb-0 align-middle" aria-label="Insert choices">
          <thead><tr><th scope="col">Insert</th><th scope="col">Grade</th><th scope="col">R<sub>e</sub> (mm)</th></tr></thead>
          <tbody>${inserts.map(i => `<tr><td>
            <button type="button" class="insert-choice" data-grade="${esc(i.grade)}" data-radius="${esc(i.radius)}"
              aria-pressed="${grade.value === i.grade && re.value === i.radius}">${esc(i.sku || i.part)}</button></td>
            <td>${esc(i.grade)}</td><td>${esc(i.radius)}</td></tr>`).join('')}</tbody>
        </table></div>` : '<p class="muted mb-0">No matching inserts.</p>';
      if (!first) {
        message.hidden = true;
        filterState.material = work.value;
        filterState.radius = re.value;
        const finder = path('../../Machining/Milling/index.html',filterState);
        byId('back').href = window.NINE9_I18N?.withLanguage(finder) || finder;
        const url = path(location.pathname,{...filterState,part:selectPart.value,
          grade:autoGrade ? '' : grade.value, setup:'custom'}) + location.hash;
        history.replaceState(null,'',window.NINE9_I18N?.withLanguage(url) || url);
      }
    }
    selectPart.addEventListener('change',() => {clearSearch(); configure(false);});
    work.addEventListener('change', () => render(false, true));
    for (const select of [re,grade]) select.addEventListener('change',() => render());
    // 點擊整列與鍵盤操作料號按鈕都套用相同的篩選，切削資料仍由原本的交集決定。
    function clearInsert() {
      re.value = grade.value = '';
      render();
    }
    byId('inserts').addEventListener('click',event => {
      const button = event.target.closest('tr')?.querySelector('.insert-choice');
      if (!button) return;
      if (button.getAttribute('aria-pressed') === 'true') clearInsert();
      else {
        grade.value = button.dataset.grade;
        re.value = button.dataset.radius;
        render();
      }
      byId('insert-title').focus();
    });
    byId('reset-insert').addEventListener('click',() => {clearInsert(); re.focus();});
    byId('show-inserts').addEventListener('click',() => {clearInsert(); byId('insert-title').focus();});
    configure(true);
  });
})();
