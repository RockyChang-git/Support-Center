/* NC、MCC 去毛邊共用初篩及詳細查表。正式入口從 deburring.js 取得產品資料。 */
'use strict';
window.NINE9_I18N?.register?.({
  'Selected insert': ['目前刀片', '選択中のインサート'],
  'Use recommended grade': ['套用建議牌號', '推奨材種を適用'],
  'Choose a material for a grade recommendation.': ['選擇材料後，自動帶入型錄建議牌號。', '被削材を選ぶと、カタログ推奨材種が自動で設定されます。'],
  'Steel only below 40 HRC.': ['鋼材限硬度低於 40 HRC。', '鋼は硬さ 40 HRC 未満が対象です。'],
  'Three flutes only.': ['僅適用三刃刀片。', '3 枚刃のみ対応します。'],
  'Grade differs from the material table.': ['所選牌號與材料表不符。', '選択した材種が被削材の表と一致しません。'],
  'Check insert and clearance': ['核對刀片與間隙', 'インサートと干渉を確認'],
  'Review insert options': ['查看候選刀片', '候補のインサートを見る'],
  'Choose material to calculate feed': ['選擇材料以換算進給', '被削材を選択して送りを計算'],
  'Use spindle speed S directly. Feed excludes circular interpolation compensation.': [
    '直接使用表列主軸轉速 S。進給換算未包含圓弧插補的進給補正。',
    '表の主軸回転数 S を直接使用します。送り速度には円弧補間の送り補正を含みません。'
  ],
  'Confirm the effective cutting diameter for this edge. Insert ØD and hole Ø cannot replace it. Feed excludes circular interpolation compensation.': [
    '請輸入已確認的加工位置有效切削直徑，勿以刀片 ØD 或孔徑代替。進給換算未包含圓弧插補的進給補正。',
    '加工位置で確認済みの有効切削径を入力してください。インサート外径 ØD や穴径は代用できません。送り速度には円弧補間の送り補正を含みません。'
  ]
});
window.renderCatalogTool = async function (host, { product, products, mode, query, detailUrl, finderUrl }) {
  // 加工分類可提供自己的初篩畫面；詳細頁與未載入新版的入口仍走原本的查表流程。
  if (mode === 'finder' && window.NINE9_DEBURRING_FINDER) {
    return window.NINE9_DEBURRING_FINDER(host, { product, products, mode, query, detailUrl, finderUrl });
  }
  const detail = mode === 'detail';
  const { isNC, materialOptions, filterRows, fluteCount, holderRows, params, useHole, materialRow, conversionSetup } = window.NINE9_DEBURRING;
  const nc = products.find(isNC);
  const mcc = products.find(p => p.id === 'mcc-deburring');
  // 共用入口可能同時載入其他系列，只對照本分類兩張去毛邊切削表。
  const families = [nc, mcc].filter(Boolean);
  if (!detail && !product) product = nc;
  if ((!detail && families.length !== 2) || !families.some(p => p.id === product?.id)) {
    throw new Error('Unable to load the requested deburring family.');
  }
  const group = detail ? [product] : isNC(product) ? [nc, mcc] : [mcc, nc];
  const showNC = !detail || isNC(product);
  const showMCC = !detail || !isNC(product);
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[c]);
  const el = id => host.querySelector('#deb-' + id);
  const unique = list => [...new Set(list)];
  const source = 'Nine9 Main Catalog V · 2025–2026';
  const coating = r => r.coating === '無鍍層' ? 'Uncoated' : r.coating;
  const shank = s => s === '鋼' ? 'Steel' : s === '碳化鎢' ? 'Carbide' : 'Check catalog';
  const options = (pairs, selected) => pairs.map(([id, text]) =>
    `<option value="${esc(id)}"${id === selected ? ' selected' : ''}>${esc(text)}</option>`).join('');
  const inputKeys = [];
  const choices = {};
  function select(key, label, pairs, prompt, width = 'col-sm-6') {
    inputKeys.push(key);
    choices[key] = pairs.map(([id]) => id);
    return `<div class="col-12 ${width}"><label class="form-label fw-bold" for="deb-${key}">${label}</label>
      <select id="deb-${key}" class="form-select" style="min-height:44px">${options([['', prompt], ...pairs])}</select></div>`;
  }
  function dimension(key, label) {
    inputKeys.push(key);
    return `<div class="col-12 col-sm-6"><label class="form-label fw-bold" for="deb-${key}">${label} (mm)</label>
      <input class="form-control" type="number" min="0" step="any" inputmode="decimal" id="deb-${key}"
        style="min-height:44px" placeholder="Optional" aria-describedby="deb-error"></div>`;
  }
  const sides = [['front', 'Front'], ['back', 'Back'], ['both', 'Both']];
  // 橘色標示工件孔口，不表示刀具進退刀軌跡。
  function sideButton([key, label]) {
    return `<div class="col"><input type="radio" class="btn-check" name="deb-side" id="deb-${key}" value="${key}">
      <label class="btn btn-outline-primary w-100 fw-bold px-1" for="deb-${key}">
        <img class="d-block mx-auto mb-1 mw-100" width="64" height="40" src="/Machining/Deburring/images/edge-${key}.svg" alt="">${label}
      </label></div>`;
  }
  const examples = window.NINE9_DEBURRING.examples.filter(([, , values]) => !detail || Boolean(values.t) === isNC(product));
  const angles = unique(group.flatMap(p => p.rows.map(r => r.angle))).map(a => [a.replace('°', ''), a]);
  const pairs = items => unique(items).map(v => [v, v]);
  host.innerHTML = `<div lang="en" class="row g-3 g-xl-4 text-break">
    <div class="col-lg-5" style="min-width:0">
      <form class="panel detail-setup p-3 p-md-4" id="deb-form" tabindex="-1" aria-labelledby="deb-form-heading" novalidate>
        <div class="d-flex align-items-center justify-content-between gap-2 mb-2">
          <h2 id="deb-form-heading" class="h5 fw-bold mb-0">${detail ? 'Edit your setup' : 'Define the workpiece'}</h2>
          <button type="button" class="btn btn-link action-link" id="deb-reset">Reset</button>
        </div>
        <fieldset class="mb-3"><legend class="fs-6 fw-bold mb-2">Edge to deburr</legend>
          <div class="row row-cols-3 g-2">${sides.map(sideButton).join('')}</div>
        </fieldset>
        <fieldset class="mb-3">
          <legend class="fs-6 fw-bold mb-2">Workpiece dimensions</legend>
          <div class="row g-2">
          ${select('material', 'Workpiece material', materialOptions, 'All materials', 'col-sm-12')}
          ${detail ? '<div class="col-12" id="deb-advice" role="status" aria-atomic="true"></div>' : ''}
          ${dimension('hole', 'Hole Ø')}${dimension('c', 'Workpiece C')}
          </div>
          <p class="muted mt-2 mb-0" id="deb-help"></p>
        </fieldset>
        <fieldset>
          <legend class="fs-6 fw-bold mb-2">Insert options</legend>
          <div class="row g-2">
          ${select('angle', 'Included angle', angles, 'Any angle')}
          ${detail ? select('grade', 'Insert grade', pairs(product.rows.map(r => r.grade)), 'Any listed grade') : ''}
          ${showNC ? select('flutes', 'NC flutes', pairs(nc.rows.map(fluteCount)), 'Any flute count') + dimension('t', 'NC depth T') : ''}
          ${showMCC ? select('seat', 'MCC seat', pairs(mcc.rows.map(r => r.holder)), 'Any seat') : ''}
          </div>
        </fieldset>
        <p class="text-danger mt-2 mb-0" id="deb-error" role="alert"></p>
        <button type="submit" class="btn primary action-link justify-content-center fw-bold w-100 mt-3">${detail ? 'View matching setup' : 'Compare inserts'}</button>
        <div class="mt-3 d-flex gap-2 align-items-center flex-wrap">
          <strong>Try an example</strong>${examples.map(([id, label]) => `<button class="btn btn-outline-primary action-link" type="button" id="deb-${id}">${label}</button>`).join('')}
        </div>
      </form>
    </div>
    <div class="col-lg-7" style="min-width:0">
      <p class="kicker mb-2" id="deb-status" role="status" tabindex="-1"></p>
      <div id="deb-results" class="d-grid gap-3" style="grid-template-columns:minmax(0,1fr)"></div>
    </div>
  </div>`;

  let state = {}, requestedInsert = '', requestedHolder = '', automaticGrade = '';
  const chosen = new Map();
  const activeSide = () => sides.find(([key]) => el(key).checked)?.[0];
  function scope(p) {
    if (isNC(p)) {
      if (state.side !== 'front') return 'Back access is unconfirmed for NC. Select Front or review MCC for this operation.';
      return (state.t ? 'Filtered by catalog depth T. ' : 'No T filter applied. ') +
        'Workpiece C and hole diameter cannot be converted to T from the published diagram.';
    }
    if (useHole(state)) return 'The 0.1C lookup includes both hole limits. Entry clearance and tool travel still need confirmation.';
    return (state.side !== 'front' ? 'Back and two-sided operations require separate clearance checks. ' : 'The hole chart applies only to the 0.1C lookup. ') +
      'Hole diameter and workpiece C have not been used to approve a fit.';
  }
  function noMatch(p) {
    if (isNC(p) && state.side !== 'front') return 'NC access needs review';
    const material = materialRow(p, state);
    if (state.material && !material) return 'No cutting row for this material';
    if (state.grade && material && state.grade !== material[3]) return 'Grade differs from the material table.';
    if (isNC(p) && state.flutes === '6' && (state.grade === 'XP9001' || material?.[3] === 'XP9001'))
      return 'No six-flute XP9001 listed. Try three flutes.';
    return 'No catalog entry matches. Check the dimensions or clear a filter.';
  }

  // 材料表只決定牌號。背面間隙、NC 的加工方向與刃數等限制仍由原選型流程判斷。
  function recommendedGrade() {
    if (!detail || !state.material || (isNC(product) && state.side !== 'front')) return '';
    return materialRow(product, state)?.[3] || '';
  }
  function showAdvice(rows, current) {
    const panel = el('advice');
    const grade = recommendedGrade();
    if (!grade) {
      const message = state.material ? noMatch(product) : 'Choose a material for a grade recommendation.';
      panel.innerHTML = `<p class="muted mb-0">${esc(message)}</p>`;
      return;
    }
    const conflict = state.grade && state.grade !== grade;
    const note = rows.length && isNC(product) && state.material === 'non-ferrous-metals' ? 'Three flutes only.' :
      isNC(product) && ['carbon-steel','alloy-steel'].includes(state.material) ? 'Steel only below 40 HRC.' : '';
    const target = state.side === 'front' ? 'deb-pick-' + product.id : 'deb-scope-' + product.id;
    const action = conflict
      ? '<button class="btn btn-outline-primary" type="button" id="deb-apply-grade">Use recommended grade</button>'
      : rows.length ? `<button class="deb-review" type="button" data-jump="${esc(target)}">
          <span>${state.side === 'front' ? 'Review insert options' : 'Check insert and clearance'}</span>
          <span aria-hidden="true">↓</span>
        </button>` : '';
    panel.innerHTML = `<div class="deb-recommendation">
      <div class="d-flex gap-2 flex-wrap align-items-baseline">
        <span class="fw-bold">Recommended grade</span>
        <strong>${esc(grade)}</strong>
        ${current ? `<span>${esc(coating(current))}</span>` : ''}
        <span class="ms-auto muted">${isNC(product) ? 'p.85' : 'p.97'}</span>
      </div>
      ${note ? `<p class="mb-0 muted">${esc(note)}</p>` : ''}
      <div class="d-flex align-items-center flex-wrap gap-1 column-gap-2">
        ${current ? `<span>Selected insert</span><b>${esc(current.insert)}</b>` :
          `<span class="muted">${rows.length ? 'Choose a listed insert' : esc(noMatch(product))}</span>`}
        ${action}
      </div>
    </div>`;
    if (conflict) el('apply-grade').addEventListener('click', () => {
      el('grade').value = '';
      update();
      el('grade').focus?.();
    });
  }
  function metrics(pairs) {
    return `<dl class="row g-2 mb-0">${pairs.map(([label, text]) => `<div class="col-6 col-md-4">
      <dt class="muted fw-normal">${esc(label)}</dt><dd class="fw-bold mb-0">${esc(text)}</dd></div>`).join('')}</dl>`;
  }
  function table(title, headers, rows, selected) {
    return `<div class="table-responsive" tabindex="0" role="region" aria-label="${esc(title)}">
      <table class="table table-sm catalog-table text-nowrap align-middle mb-0">
        <caption class="caption-top">${esc(title)}</caption>
        <thead><tr>${headers.map(h => `<th scope="col">${esc(h)}</th>`).join('')}</tr></thead>
        <tbody>${rows.map((r, i) => `<tr${i === selected ? ' class="table-primary"' : ''}><th scope="row">${esc(r[0])}</th>${r.slice(1).map(v => `<td>${esc(v)}</td>`).join('')}</tr>`).join('')}</tbody>
      </table></div>`;
  }
  function dimensions(p, r) {
    const sizes = isNC(p)
      ? [['T range (mm)', r.depth.join('–')], ['Thickness S (mm)', r.thickness]]
      : [['Seat', r.holder], ['ØD (mm)', r.diameter], ['0.1C hole Ø (mm)', r.hole.join('–')], ['Insert C (mm)', r.chamfer]];
    if (detail && !isNC(p)) sizes.push(['L1 / L2 (mm)', r.length1 + ' / ' + r.length2], ['Thickness S (mm)', r.thickness]);
    return metrics([['Grade', r.grade], ['Angle / flutes', r.angle + ' / ' + fluteCount(r)], ...sizes, ['Coating', coating(r)]]);
  }
  // 主型錄 p.85 是主軸轉速，p.97 是切削速度。查表與未補正的進給換算分開顯示。
  function cuttingData(p, r) {
    const selected = materialRow(p, state);
    const speed = isNC(p) ? 'Spindle S (rpm)' : 'Cutting speed Vc (m/min)';
    const page = isNC(p) ? 'p.85' : 'p.97';
    // 共用材料名稱，表格沿用原本不含 ISO 前綴的標示與切削單位。
    const rows = materialOptions.map(([material, label]) => ({
      name: label.replace(/^[A-Z] · /, ''), row: materialRow(p, { material })
    })).filter(item => item.row?.[3] === r.grade);
    const data = rows.map(({ name, row }) => [name, row[1], row[2], row[3]]);
    const active = rows.findIndex(item => item.row === selected);
    return `<section class="mt-4" id="deb-cuts" tabindex="-1">
      <h3 class="h5 fw-bold">Cutting data · ${esc(r.grade)}</h3>
      ${active >= 0 ? `<p class="mb-2">${esc(rows[active].name)} · Catalog ranges</p>
        <div class="rounded-3 p-3 mb-2 catalog-range" style="background:#eef7fe">${metrics([[speed, selected[1]], ['fz (mm/tooth)', selected[2]]])}</div>` : ''}
      <p class="muted my-2">${isNC(p)
        ? 'For NC2032, the steel application note specifies HRC below 40. The non-ferrous table lists XP9001 in three-flute inserts only. Confirm plastics and acrylic separately.'
        : 'Use the 60° / 90° deburring table. Hardened steel is listed below HRC 60. The 55° / 60° thread milling table has separate limits.'}</p>
      <div id="deb-conversion"></div>
      ${!state.material && window.Nine9Cutting?.mount ? '<button type="button" class="btn link-btn px-0" data-jump="deb-material">Choose material to calculate feed</button>' : ''}
      ${table('Deburring · ' + page, ['Material', speed, 'fz (mm/tooth)', 'Grade'], data, active)}
      <p class="muted mt-2 mb-0">Confirm effective cutting diameter, tool-center feed and arc compensation before programming.</p>
    </section>`;
  }
  function detailPanel(p, r, holders) {
    const seat = isNC(p) ? 'X060' : r.holder;
    const heads = ['Code', 'Holder', 'Shank', 'Ød', ...(isNC(p) ? [] : ['Ød1', 'L1', 'L2']), 'L'];
    const example = r.code === '01R4301' && state.side === 'back' && Number(state.hole) === 8.8 &&
      Number(state.c) === 0.7 && state.material === 'stainless-steel';
    const thread = !isNC(p) && r.angle === '60°' && /^R060\d{2}-\d{5}-(32|00)$/.test(r.insert);
    el('data').innerHTML = `
      <div class="catalog-code-row mt-2">
        <span>Order code</span>
        <button type="button" data-copy-code title="Copy order code"><span class="visually-hidden">Copy order code </span><strong>${esc(r.code)}</strong></button>
        <button class="btn link-btn ms-sm-auto" type="button" data-jump="deb-cuts">View cutting data</button>
      </div>
      <div class="mt-3">
        <label class="form-label fw-bold" for="deb-holder">${esc(seat)} holders · ${holders.length} candidates</label>
        <select class="form-select" id="deb-holder" style="min-height:44px">${options([['', 'Compare holders'], ...holders.map(a => [a[0], a[1] + ' · ' + a[0]])], requestedHolder)}</select>
        <div id="deb-holder-info" class="mt-2"></div>
      </div>
      ${example ? '<p class="pending-note mt-3"><strong>Published back chamfer · p.97</strong><br>Stainless steel, Ø8.8 mm, C0.7. Verify the case holder 00-99626-CR07-049 against 00-99626-CR07-06-049 on p.96. The example does not define a general toolpath.</p>' : ''}
      ${cuttingData(p, r)}
      <h3 class="h5 fw-bold mt-4">Before machining</h3>
      <p>${isNC(p)
        ? 'Check the 0.5 mm tip reference, pilot hole, usable reach and clearance on the part drawing. Keep the X060A T3 / T6 data separate from engraving and spotting. Back access needs confirmation.'
        : 'Insert C is a tool dimension. Check entry and return clearance, neck diameter and part thickness separately. The > ØD + 0.1 mm sketch on p.94 does not replace a path check.'}</p>
      <p class="muted mb-1">${source} · ${isNC(p) ? 'pp.84–85, geometry, inserts, X060 holders and cutting data.' : 'pp.92–94, applications and inserts · p.96, holders · p.97, deburring data and examples.'}</p>
      ${thread ? `<a class="action-link fw-semibold" href="/CuttingData/MCCThreadMill/index.html?mode=insert&amp;insertId=${encodeURIComponent(r.insert.slice(0, -3))}">Look up this insert for thread milling →</a>` : ''}
      <div class="d-flex flex-wrap gap-2 mt-2">
        <a id="deb-permalink" class="btn btn-outline-primary action-link">Open this setup</a>
        <a id="deb-compare" class="btn btn-link action-link">Compare families</a>
        <button class="btn link-btn d-lg-none" type="button" data-jump="deb-form">Back to setup</button>
      </div>`;
    function holderInfo() {
      const code = el('holder').value;
      const index = holders.findIndex(a => a[0] === code);
      const rows = holders.map(a => [a[0], a[1], shank(a[2]), ...a.slice(3)]);
      const invalid = requestedHolder && !holders.some(a => a[0] === requestedHolder);
      el('holder-info').innerHTML = `
        ${invalid ? '<p role="alert" class="text-danger">This holder is not listed for the selected insert. Choose another holder above.</p>' : ''}
        ${!invalid && window.Nine9Sections ? window.Nine9Sections.deburr(isNC(p),r,state.side,code) : ''}
        ${index >= 0 ? `<div class="catalog-code-row mb-2"><span>Holder order code</span>
          <button type="button" data-copy-code title="Copy order code"><span class="visually-hidden">Copy order code </span><strong>${esc(code)}</strong></button></div>` +
          metrics(heads.slice(2).map((h, i) => [h + (i ? ' (mm)' : ''), rows[index][i + 2]])) : ''}
        <details${index < 0 ? ' open' : ''}><summary class="fw-semibold">Compare holder dimensions</summary>
          ${table(seat + ' · mm · ' + (isNC(p) ? 'p.85' : 'p.96'), heads, rows, index)}</details>
        <p class="muted mb-0">L is overall length. Verify usable reach separately.</p>`;
      // 回到分類比較後再開啟同一刀片，保留已選的刀桿。
      const selection = params(p, state, r, code);
      el('permalink').hidden = Boolean(invalid);
      el('permalink').href = detailUrl(p.id, selection);
      el('compare').href = finderUrl(p.id, selection);
      // 換刀桿時也清空上次的手動直徑與進給，失效的分享連結保留型錄而不顯示計算結果。
      const panel = el('conversion');
      panel.innerHTML = '';
      const setup = !invalid && conversionSetup(p, state, r);
      if (setup) window.Nine9Cutting?.mount?.(panel, setup);
    }
    el('holder').addEventListener('change', () => { requestedHolder = el('holder').value; holderInfo(); });
    holderInfo();
  }

  function renderCard(p, rows) {
    const id = p.id;
    const stale = detail && requestedInsert && !rows.some(r => r.code === requestedInsert);
    return `<section class="panel data-panel p-3 p-md-4" style="min-width:0" aria-labelledby="deb-heading-${esc(id)}">
      <div class="d-flex align-items-center gap-3">
        <img class="category-picture" src="${esc(p.image)}" width="64" height="64" alt="">
        <div><p class="kicker mb-1">${isNC(p) ? 'Fine holes · X060' : 'Front and back · MCC'} · ${rows.length} of ${p.rows.length}</p>
          <h2 id="deb-heading-${esc(id)}" class="h4 fw-bold mb-0">${esc(p.name)}</h2></div>
      </div>
      <p class="pending-note my-3" id="deb-scope-${esc(id)}" tabindex="-1">${esc(scope(p))}</p>
      ${rows.length ? `<label class="form-label fw-bold" for="deb-pick-${esc(id)}">Insert · order code</label>
        <select class="form-select" id="deb-pick-${esc(id)}" style="min-height:44px">
          ${stale ? '<option value="">Choose a listed insert</option>' : ''}
          ${options(rows.map(r => [r.code, r.insert + ' · ' + r.code]), chosen.get(id))}
        </select>
        <div class="mt-3" id="deb-info-${esc(id)}"></div>` :
        `<p class="fw-bold mb-1">${esc(noMatch(p))}</p>${detail ? `<a class="action-link" href="${esc(finderUrl(p.id, params(p, state)))}">Compare families</a>` : ''}`}
    </section>`;
  }
  function showSelection(p, rows) {
    const input = el('pick-' + p.id);
    const info = el('info-' + p.id);
    const r = rows.find(item => item.code === input.value);
    if (detail) showAdvice(rows, r);
    if (!r) {
      info.innerHTML = '<p role="alert">The requested insert does not match these filters. Choose a listed insert or reset.</p>';
      return;
    }
    chosen.set(p.id, r.code);
    const holders = holderRows(p, r);
    info.innerHTML = `
      <div class="rounded-3 p-3" style="background:#eff7fd">${dimensions(p, r)}</div>
      ${detail ? '<div id="deb-data"></div>' : `<div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mt-3">
        <span class="muted">${holders.length} ${esc(isNC(p) ? 'X060' : r.holder)} holders · ${esc(r.source)}</span>
        <a class="btn primary action-link fw-bold" href="${esc(detailUrl(p.id, params(p, state, r)))}">View holders &amp; cutting data →</a>
      </div>`}`;
    if (detail) detailPanel(p, r, holders);
  }

  function update(badQuery = false, materialChanged = false) {
    state = { side: activeSide() };
    const rear = state.side !== 'front';
    const invalid = [];
    for (const key of inputKeys) {
      const input = el(key);
      input.disabled = rear && ['t', 'flutes'].includes(key);
      if (input.disabled) input.value = '';
      const bad = !input.disabled && !choices[key] && (!input.validity.valid || (input.value && !(Number(input.value) > 0)));
      input.setAttribute('aria-invalid', String(Boolean(bad)));
      if (bad) invalid.push(key);
      state[key] = input.value;
    }
    if (detail) {
      // 自動牌號不寫入分享網址，避免帶回初篩後仍鎖住上一種材料的牌號。
      // 若網址或操作明確指定不同牌號，保留衝突供使用者選擇是否採用建議。
      const suggested = badQuery ? '' : recommendedGrade();
      if (materialChanged || !state.grade || state.grade === suggested || state.grade === automaticGrade) {
        el('grade').value = suggested;
        state.grade = '';
        automaticGrade = suggested;
      } else automaticGrade = '';
    }
    el('help').textContent = (showNC ? 'NC uses catalog depth T, separate from workpiece C. ' : '') +
      (showMCC ? 'MCC uses the hole chart only for a front lookup with C = 0.1 mm.' : '');
    el('error').textContent = badQuery ? 'Unknown filter in the link. Review the fields or reset.' :
      invalid.length ? 'Enter positive dimensions or leave them blank.' : '';
    if (badQuery || invalid.length) {
      if (detail) el('advice').innerHTML = '';
      el('status').textContent = 'Check your input';
      el('results').innerHTML = '';
      return;
    }
    const sets = group.map(p => [p, filterRows(p, state)]);
    if (detail) {
      const rows = sets[0][1];
      if (!rows.length) showAdvice(rows);
      // 只改材料時優先沿用相同幾何和刀座，避免 CR07 因換牌號跳到清單第一列 CR05。
      if (materialChanged) {
        const prior = product.rows.find(r => r.code === chosen.get(product.id));
        const peer = prior && !rows.includes(prior) && rows.find(r => r.angle === prior.angle && (isNC(product)
          ? fluteCount(r) === fluteCount(prior)
          : r.holder === prior.holder && r.diameter === prior.diameter));
        if (peer) chosen.set(product.id, peer.code);
      }
    }
    const count = sets.reduce((n, [, rows]) => n + rows.length, 0);
    el('status').textContent = (detail ? 'Insert & holder setup' : 'Compare families') + ' · ' + count + (count === 1 ? ' insert' : ' inserts');
    el('results').innerHTML = sets.map(([p, rows]) => renderCard(p, rows)).join('');
    for (const [p, rows] of sets) if (rows.length) {
      el('pick-' + p.id).addEventListener('change', () => {
        requestedInsert = requestedHolder = '';
        showSelection(p, rows);
      });
      showSelection(p, rows);
    }
  }
  // ISO 快選與下拉選單使用相同材料代碼，保留兩個 P 組及 H 組的硬度限制。
  const syncMaterial = detail && window.Nine9Cutting?.materials?.(el('material'), [
    { value: '', iso: '', label: 'All materials' },
    ...materialOptions.map(([value, text]) => {
      const [iso, label] = text.split(' · ');
      return {value, iso, label};
    })
  ]);
  // 同一流程處理直接進入、範例及跨頁帶值。未知型號不自動代換成另一組切削建議。
  function load(values, invalidLink = false) {
    chosen.clear();
    automaticGrade = '';
    requestedInsert = values.insert || '';
    requestedHolder = values.holder || '';
    if (requestedInsert) chosen.set(product.id, requestedInsert);
    const side = values.side || 'front';
    let invalid = invalidLink || !sides.some(([key]) => key === side);
    el(invalid ? 'front' : side).checked = true;
    for (const key of inputKeys) {
      const input = el(key);
      const raw = values[key] || '';
      input.value = raw;
      if (raw && (input.value !== raw || (choices[key] && !choices[key].includes(raw)))) invalid = true;
    }
    if (syncMaterial) syncMaterial();
    update(invalid);
  }
  function changeSetup() {
    // 調整工件尺寸時保留已選刀桿。若變更刀片系列，必須重新確認刀桿介面。
    requestedInsert = '';
    update(false, state.material !== el('material').value);
  }
  el('form').addEventListener('input', changeSetup);
  // 快選按鈕會觸發 change，原生選單另有 input，兩者只需更新一次。
  el('material').addEventListener('change', () => {
    if (state.material !== el('material').value) changeSetup();
  });
  el('form').addEventListener('submit', event => {
    event.preventDefault();
    const target = el('form').querySelector('[aria-invalid="true"]') || el('status');
    target.focus();
    target.scrollIntoView({ block: 'start' });
  });
  for (const [id, , values] of examples) el(id).addEventListener('click', () => load(values));
  el('reset').addEventListener('click', () => load({}));
  const invalidLink = detail && (
    ['insert','holder','side',...inputKeys].some(key=>query.getAll(key).length > 1) ||
    ['insert','holder','side'].some(key=>query.has(key) && !query.get(key)) ||
    (query.has('holder') && !query.has('insert')) ||
    (isNC(product) ? query.has('seat') : query.has('flutes') || query.has('t'))
  );
  load(Object.fromEntries(query), invalidLink);
};
