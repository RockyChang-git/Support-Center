/* 鑽孔分類頁只負責需求篩選與導流；計算、刀片及圖面由兩個產品各自維護。 */
(() => {
  'use strict';
  const scriptRoot = new URL('.', document.currentScript.src);
  const siteRoot = new URL('../../', scriptRoot);
  const Selector = window.DrillingSelector;
  // 保留工具原有的繁中資料來源。日文由分類字典轉譯英文介面，料號和條件不變。
  const language = new URLSearchParams(location.search).get('lang') === 'zh-TW' ? 'zh-TW' : 'en';
  const chinese = language === 'zh-TW';
  const t = (zh, en) => chinese ? zh : en;
  document.documentElement.lang = chinese ? 'zh-Hant' : 'en';
  document.querySelectorAll('[data-zh]').forEach(element => { if (chinese) element.textContent = element.dataset.zh; });
  document.querySelectorAll('[data-zh-placeholder]').forEach(element => { if (chinese) element.placeholder = element.dataset.zhPlaceholder; });
  document.querySelectorAll('[data-zh-label]').forEach(element => { if (chinese) element.setAttribute('aria-label', element.dataset.zhLabel); });
  document.querySelectorAll('[data-zh-content]').forEach(element => { if (chinese) element.content = element.dataset.zhContent; });
  const $ = id => document.getElementById(id);
  const esc = value => String(value ?? '').replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
  const number = Selector.number;
  const fmt = (value, decimals = 2) => Number.isFinite(value) ? value.toLocaleString(chinese ? 'zh-TW' : 'en-US', { maximumFractionDigits: decimals }) : '—';
  let packages, materials, syncMaterial, state = { ...Selector.defaults };
  const selected = { sd: '', spd: '' };

  async function fetchJson(path) {
    const response = await fetch(new URL(path, siteRoot));
    if (!response.ok) throw new Error(t('型錄資料載入失敗', 'Could not load catalog data'));
    return response.json();
  }

  async function sharedComponent(path, target) {
    const response = await fetch(new URL(path, siteRoot));
    if (!response.ok) throw new Error(t('共用元件載入失敗', 'Could not load the shared component'));
    $(target).innerHTML = await response.text();
    if (target !== 'header-placeholder') return;
    const button = $('mobileMenuBtn'), nav = $('topNav');
    if (!button || !nav) return;
    button.innerHTML = '<svg width="24" height="24" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M2 12a.5.5 0 0 1 .5-.5h11a.5.5 0 0 1 0 1h-11A.5.5 0 0 1 2 12m0-4a.5.5 0 0 1 .5-.5h11a.5.5 0 0 1 0 1h-11A.5.5 0 0 1 2 8m0-4a.5.5 0 0 1 .5-.5h11a.5.5 0 0 1 0 1h-11A.5.5 0 0 1 2 4"/></svg>';
    button.setAttribute('aria-controls', 'topNav');
    button.setAttribute('aria-expanded', 'false');
    button.setAttribute('aria-label', t('開啟選單', 'Open menu'));
    button.addEventListener('click', () => { button.setAttribute('aria-expanded', String(nav.classList.toggle('active'))); });
  }

  function configure() {
    // 只列至少一個產品有正式配對的材料，不另加沒有適用資料的分類。
    materials = [...new Map(Object.values(packages).flatMap(entry => entry.catalog.materials).map(material => [material.id, material])).values()]
      .filter(material => Object.values(packages).some(entry => entry.core.getMaterialSupport(entry.catalog, material.id, language).supported === true));
    $('material').innerHTML = `<option value="">${t('請選擇材料', 'Select material')}</option>` + materials.map(material => `<option value="${esc(material.id)}">${esc(material.iso)} · ${esc(chinese ? material.label_zh : material.catalog_label)}</option>`).join('');
    syncMaterial = window.mountFinderMaterials?.($('material'), materials.map(m => ({
      id:m.id, iso:m.iso, label:chinese ? m.label_zh : m.catalog_label
    })));
    const query = new URLSearchParams(location.search);
    // 舊網址的不適用材料僅保留狀態，不列入選單；避免清空後誤當成未指定材料而推薦。
    const requestedMaterial = query.get('material');
    if (requestedMaterial && !Array.from($('material').options).some(option => option.value === requestedMaterial)) {
      const option = document.createElement('option');
      option.value = requestedMaterial; option.textContent = t('請選擇材料', 'Select material');
      option.hidden = true; option.disabled = true;
      $('material').append(option);
    }
    Selector.fields.forEach(key => {
      if (query.has(key)) state[key] = query.get(key);
      if ($(key)) { $(key).value = state[key]; state[key] = $(key).value; }
    });
    $('tolerances').open = Boolean(state.toleranceUpper || state.toleranceLower);
    // 名目孔徑以兩份實際型錄去重排序，不推估中間缺少的尺寸。
    const diameters=[...new Set(Object.values(packages).flatMap(({catalog})=>catalog.tools.map(tool=>tool.D)))].sort((a,b)=>a-b);
    const renderSize=d=>`<button type="button" data-size="${esc(d)}" aria-pressed="false">Ø${esc(d)}</button>`;
    $('quickDiameter').innerHTML=diameters.filter(d=>[12,16,20,24,30,36].includes(d)).map(renderSize).join('');
    $('allDiameter').innerHTML=diameters.map(renderSize).join('');
    selected.sd = query.get('sdTool') || '';
    selected.spd = query.get('spdTool') || '';
  }

  function validation() {
    if (state.diameter !== '' && !(number(state.diameter) > 0)) return t('請輸入大於 0 的完成孔徑。', 'Enter a finished hole diameter greater than 0.');
    if (state.depth !== '' && !(number(state.depth) > 0)) return t('請輸入大於 0 的鑽孔深度。', 'Enter a drilling depth greater than 0.');
    const upper = number(state.toleranceUpper), lower = number(state.toleranceLower);
    if ((state.toleranceUpper !== '' && upper === null) || (state.toleranceLower !== '' && lower === null)) return t('公差請填帶正負號的數字，例如 +0.05、−0.02。', 'Enter numeric tolerance deviations, such as +0.05 and −0.02.');
    if (upper !== null && lower !== null && lower > upper) return t('下偏差不可大於上偏差，請檢查公差。', 'The lower deviation must not exceed the upper deviation.');
    if (number(state.diameter) > 0 && lower !== null && number(state.diameter) + lower <= 0) return t('要求孔徑的下限必須大於 0。', 'The minimum required hole diameter must be greater than 0.');
    return '';
  }

  function render() {
    syncMaterial?.();
    const issue = validation();
    const diameter = number(state.diameter), upper = number(state.toleranceUpper), lower = number(state.toleranceLower);
    $('toleranceSummary').textContent = diameter > 0 && upper !== null && lower !== null && lower <= upper ? t(`要求孔徑範圍：${fmt(diameter + lower, 4)}–${fmt(diameter + upper, 4)} mm；公差作為加工需求紀錄。`, `Required hole range: ${fmt(diameter + lower, 4)}–${fmt(diameter + upper, 4)} mm. Tolerances are recorded as job requirements.`) : t('公差選填：上偏差／下偏差，單位 mm。', 'Optional tolerance: upper / lower deviation in mm.');
    const depth=number(state.depth);
    const complete=diameter>0 && depth>0 && !issue;
    const groups=issue ? [] : Selector.selectFamilies(packages,state,selected,language);
    const filtering=['diameter','depth','material'].some(key=>state[key]!=='');
    const total=groups.reduce((sum,g)=>sum+g.matching.length,0);
    const available=groups.filter(g=>g.canSelect).length;
    $('dataStatus').hidden=true;
    $('jobIssue').textContent=issue;
    $('mobileCount').textContent=String(total);
    $('resultCount').textContent=complete ? `${available} selectable ${available===1?'family':'families'} · ${total} matching ${total===1?'body':'bodies'}` : `${total} ${filtering?'matching':'standard'} ${total===1?'body':'bodies'}`;
    $('recommendationSummary').hidden=groups.length===0;
    $('recommendationSummary').textContent=complete
      ? 'Bodies are sorted by catalog drilling depth T. Choose the shortest body that meets your required depth.'
      : diameter>0 ? 'Enter the required drilling depth first.' : depth>0 ? 'Enter the finished hole diameter first.' : 'Enter the hole diameter and depth first. You can add the material next.';
    document.querySelectorAll('[data-size]').forEach(button=>button.setAttribute('aria-pressed',String(diameter===Number(button.dataset.size))));
    // 已選條件能逐項清除。未識別的網址材料可移除，但不可當成不指定材料繼續推薦。
    const active=[];
    const chip=(key,caption)=>`<button type="button" data-clear="${key}"><span class="visually-hidden">Remove filter </span>${caption}<span aria-hidden="true">×</span></button>`;
    if (diameter>0) active.push(chip('diameter','Ø'+fmt(diameter,4)+' mm'));
    if (depth>0) active.push(chip('depth','<span>Drilling depth</span> '+fmt(depth,4)+' mm'));
    if (state.material) {
      const material=materials.find(item=>item.id===state.material);
      active.push(chip('material',material?esc(material.iso+' · '+material.catalog_label):'Unlisted material'));
    }
    if (state.toleranceUpper || state.toleranceLower) active.push(chip('tolerance','<span>Diameter tolerances</span> '+esc(state.toleranceUpper||'—')+' / '+esc(state.toleranceLower||'—')+' mm'));
    $('resultSummary').innerHTML=active.join('');
    $('toolList').innerHTML=groups.map(({key,product,matching,chosen,shortest,grade,recommended,canSelect,selectionNote})=>{
      const tool=chosen.tool;
      if (complete) selected[key]=tool.id;
      const pdf=new URL(product.directory+'sources/'+product.pdf,siteRoot);
      const photo=new URL(product.directory+'assets/product.jpg',siteRoot);
      const ds=matching.map(row=>row.tool.D);
      const maxDepth=Math.max(...matching.map(row=>row.tool.T));
      const low=Math.min(...ds), high=Math.max(...ds);
      const range=low===high?'Ø'+fmt(low):'Ø'+fmt(low)+'–'+fmt(high);
      const dimensions=`<dl class="body-capacity">
        <div><dt>Catalog diameters</dt><dd>${range} mm</dd></div>
        <div><dt>Max. listed depth T</dt><dd>${fmt(maxDepth)} mm</dd></div>
        <div><dt>Body count</dt><dd>${matching.length}</dd></div>
      </dl>`;
      // 可選系列沿用最短 T。未選尺寸時不顯示預選料號；不適用的系列只提供型錄查閱。
      const options=canSelect ? matching.map(({tool:o})=>`<option value="${esc(o.id)}" ${o.id===tool.id?'selected':''}>${o.id===shortest.tool.id?t('最短尺寸 · ','Shortest · '):''}${esc(o.id)} · Ø${fmt(o.D)}${o.ratio?' · '+esc(o.ratio)+'D':''} · T${fmt(o.T)} · ${t('柄','Shank ')}Ø${fmt(o.shank)}</option>`).join('') : '';
      const setup=canSelect ? `<label class="form-label" for="hub-${key}-tool">Matching body</label>
        <select class="form-select family-setup-select" id="hub-${key}-tool" data-family="${key}">${options}</select>
        <dl class="body-capacity">
          <div><dt>Hole diameter</dt><dd>Ø${fmt(tool.D)} mm</dd></div>
          <div><dt>Catalog depth T</dt><dd>${fmt(tool.T)} mm</dd></div>
          <div><dt>Shank Ø</dt><dd>${fmt(tool.shank)} mm</dd></div>
        </dl>` : dimensions;
      const advice=grade ? `<div class="n9-recommendation is-compact">
        <span>${canSelect?'Recommended grade':'Grades by material'}</span>
        ${key==='sd' ? `<strong>${esc(grade.insertGrade)}</strong>${canSelect?`<span>${esc(tool.insertModel)} ×2</span>`:''}` :
          `<span><span>Center pilot</span> · <strong>${esc(grade.centerGrade)}</strong>${canSelect?' · '+esc(tool.centerModel):''}</span>
          <span><span>Periphery</span> · <strong>${esc(grade.peripheryGrade)}</strong>${canSelect?' · '+esc(tool.peripheryModel):''}</span>`}
        <small>${canSelect ? esc(grade.depthClass)+' · p. '+esc(grade.sourcePage) : 'Complete the hole dimensions to see the insert model.'}</small>
      </div>` : '';
      const action=canSelect ? `<a class="btn btn-brand" href="${esc(Selector.productUrl(siteRoot,key,state,tool,window.NINE9_I18N?.language || language))}"><span>${recommended?'Use recommended body':'Use this body'}</span> →</a>` : '';
      const note=complete ? selectionNote || chosen.notes[0] : '';
      return `<article class="surface drill-family">
        <header><div><p class="drill-kicker">${esc(product.eyebrow)}</p><h3>${esc(product.name)}</h3>
          ${recommended?'<span class="drill-preferred">Shortest · Recommended</span>':''}</div>
          <img class="photo-${key}" src="${esc(photo.href)}" alt=""></header>
        <p>${esc(product.note)}</p>
        ${setup}
        ${advice}
        ${note?`<p class="drill-note">${esc(note)}</p>`:''}
        <div class="drill-actions">${action}<a class="family-catalog-link" href="${esc(pdf.href)}" target="_blank" rel="noopener">Product catalog PDF ↗</a></div>
      </article>`;
    }).join('');
    $('emptyState').hidden = groups.length > 0;
    const diagnosis = !issue && groups.length === 0 ? Selector.explainNoMatch(packages, state, language) : null;
    $('emptyState').classList.toggle('no-match-explanation', Boolean(diagnosis));
    if (diagnosis) {
      if (diagnosis.families.some(item => item.reason === 'material')) $('resultCount').textContent = t('0 個材料適用系列', '0 material-compatible families');
      // 數值與型錄頁碼皆由各系列實際料號產生；缺資料不補上推估值。
      const reasons = diagnosis.families.map(item => {
        const product = Selector.products[item.key];
        const source = new URL(product.directory + 'sources/' + product.pdf, siteRoot);
        if (item.sourcePage) source.hash = `page=${item.sourcePage - product.firstPage + 1}`;
        return `<li class="col-12 col-md-6"><strong>${esc(item.name)}</strong><p class="mt-1 mb-0">${esc(item.message)}</p><a class="family-catalog-link" href="${esc(source.href)}" target="_blank" rel="noopener">${item.sourcePage ? `${t('型錄', 'Catalog')} p${item.sourcePage}` : t('產品型錄 PDF', 'Product catalog PDF')} ↗</a></li>`;
      }).join('');
      $('emptyState').innerHTML = `<h3>${esc(diagnosis.title)}</h3><p class="no-match-summary">${esc(diagnosis.summary)}</p><ul class="row g-3 list-unstyled mt-1 mb-0">${reasons}</ul><p class="no-match-guidance">${esc(diagnosis.guidance)}</p>`;
    } else $('emptyState').textContent = issue || t('目前尚無可核對的標準配對資料，請查看產品型錄。', 'No verified standard pairing is available. Please refer to the product catalog.');
    const query = Selector.queryFor(state);
    if (chinese) query.set('lang', 'zh-TW');
    const alternate = new URL(location.href);
    alternate.search = query.toString();
    if (chinese) alternate.searchParams.delete('lang'); else alternate.searchParams.set('lang', 'zh-TW');
    Object.entries(selected).forEach(([key, value]) => { if (value) alternate.searchParams.set(`${key}Tool`, value); });
    $('languageSwitch').href = alternate.href;
    $('languageSwitch').textContent = chinese ? 'English' : '繁體中文';
    $('languageSwitch').setAttribute('lang', chinese ? 'en' : 'zh-Hant');
    $('languageSwitch').setAttribute('hreflang', chinese ? 'en' : 'zh-Hant');
    document.querySelectorAll('a[data-language-link]').forEach(link => {
      const url = new URL(link.href);
      if (chinese) url.searchParams.set('lang', 'zh-TW');
      else url.searchParams.delete('lang');
      link.href = window.NINE9_I18N?.withLanguage(url) || url.href;
    });
    Object.entries(selected).forEach(([key, value]) => { if (value) query.set(`${key}Tool`, value); });
    const url = `${location.pathname}${query.size ? `?${query}` : ''}${location.hash}`;
    history.replaceState(null, '', window.NINE9_I18N?.withLanguage(url) || url);
  }

  function bindEvents() {
    function viewMatches() {
      const target=$('optionsTitle');
      target.focus({preventScroll:true});
      target.scrollIntoView({block:'start'});
    }
    $('viewMatches').addEventListener('click',viewMatches);
    $('editJob').addEventListener('click',()=>{
      $('diameter').focus({preventScroll:true});
      $('filterTitle').closest('section').scrollIntoView({block:'start'});
    });
    $('jobForm').addEventListener('submit',event=>{event.preventDefault();viewMatches();});
    $('jobForm').addEventListener('click',event=>{
      const button=event.target.closest('[data-size]');
      if (!button) return;
      $('diameter').value=button.dataset.size;
      $('diameter').dispatchEvent(new Event('input',{bubbles:true}));
      $('diameters').open=false;
      $('depth').focus();
    });
    $('resultSummary').addEventListener('click',event=>{
      const key=event.target.closest('[data-clear]')?.dataset.clear;
      if (!key) return;
      const keys=key==='tolerance'?['toleranceUpper','toleranceLower']:[key];
      for (const field of keys) $(field).value='';
      $(keys[0]).dispatchEvent(new Event('input',{bubbles:true}));
      $('optionsTitle').focus({preventScroll:true});
    });
    $('jobForm').addEventListener('input', event => {
      if (!Selector.fields.includes(event.target.id)) return;
      // 孔徑／深度一改就重新推薦最短尺寸；其餘條件保留使用者明確選定的刀體。
      if (['diameter', 'depth'].includes(event.target.id) && number(state[event.target.id]) !== number(event.target.value)) {
        selected.sd = ''; selected.spd = '';
      }
      Selector.fields.forEach(key => { if ($(key)) state[key] = $(key).value; });
      render();
    });
    $('toolList').addEventListener('change', event => {
      if (!event.target.matches('.family-setup-select') || event.target.disabled) return;
      selected[event.target.dataset.family] = event.target.value;
      render();
      $(event.target.id)?.focus({preventScroll:true});
    });
    $('exampleButton').addEventListener('click', () => {
      $('tolerances').open=$('diameters').open=false;
      state = { ...Selector.defaults, diameter: '24', depth: '36', material: 'low_alloy_low' };
      Selector.fields.forEach(key => { if ($(key)) $(key).value = state[key]; });
      selected.sd = ''; selected.spd = ''; render();
    });
    $('resetButton').addEventListener('click', () => {
      $('tolerances').open=$('diameters').open=false;
      state = { ...Selector.defaults }; selected.sd = ''; selected.spd = '';
      Selector.fields.forEach(key => { if ($(key)) $(key).value = state[key]; });
      render();
    });
  }

  Promise.allSettled([sharedComponent('header/header.html', 'header-placeholder'), sharedComponent('footer/footer.html', 'footer-placeholder')]);
  Promise.all(Object.entries(Selector.products).map(async ([key, product]) => {
    const [catalog, cutting] = await Promise.all(['catalog.json', 'cutting-data.json'].map(name => fetchJson(product.directory + 'data/' + name)));
    const core = key === 'sd' ? window.SuperDrillCore : window.SuperPowerDrillCore;
    return [key, { core, catalog: core.normalizeCatalog(catalog, cutting) }];
  })).then(entries => { packages = Object.fromEntries(entries); configure(); bindEvents(); render(); })
    .catch(error => { $('dataStatus').hidden=false; $('dataStatus').textContent = `${error.message}${t('。請重新整理頁面，或查看型錄與資料說明。', '. Reload the page or refer to the catalog notes.')}`; console.error(error); });
})();
