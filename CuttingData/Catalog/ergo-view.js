'use strict';
/* Ergo 正式詳細頁。沿用初篩對應的刀體、配件及切削表，依實際工法分流。 */
window.renderCatalogTool = async function (host, { product, products, mode, query, detailUrl, finderUrl }) {
  window.NINE9_I18N?.register({
    'No priority is specified. Verify the exact insert and corner radius for this holder on p.110.': ['型錄未列優先順序。請依第 110 頁核對此刀柄適用的完整刀片料號與刀尖半徑。','優先順位の指定はありません。110 ページでこのホルダに合うインサート型番とコーナー半径を確認してください。'],
    'Confirm the grade for this operation. Page 111 covers Ergo shoulder milling only.': ['本工法的刀片牌號請向原廠確認。第 111 頁僅適用於 Ergo 肩銑。','この加工に適した材種はメーカーに確認してください。111 ページは Ergo の肩削り専用です。']
  });
  const rows = product.rows;
  const [hardware, cutting] = product.tables;
  if (mode !== 'detail' || product.id !== 'ergo-er') throw new Error('Invalid Ergo catalog selection.');
  const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[ch]);
  const unique = values => [...new Set(values)];
  const option = (key, label, current) =>
    `<option value="${esc(key)}"${String(key) === current ? ' selected' : ''}>${esc(label)}</option>`;
  const select = (key, title, list, value, disabled = false) => `
    <label class="form-label fw-bold" for="ergo-${key}">${esc(title)}</label>
    <select id="ergo-${key}" name="${key}" class="form-select py-2"${disabled ? ' disabled' : ''}>
      ${list.map(([id, label]) => option(id, label, value)).join('')}
    </select>`;
  const spec = (title, value) => `<div class="col-12 col-sm-6 text-break">
    <dt class="muted fw-normal">${esc(title)}</dt><dd class="fw-bold mb-0">${esc(value)}</dd></div>`;
  const source = 'Nine9 Main Catalog V 2025–2026';
  const web = product.sources?.find(s => s.url?.startsWith('https://nine9.jic-tools.com.tw/ergo.htm'));

  /* 同一刀柄可對應多種用途。依 p100、103–110 的工法分流，保留各自的查表限制。 */
  const uses = [
    ['mill', 'Shoulder milling', 'Power Mill', 'Use A9GT0602 inserts. See p110 for grades and corner radii. The U type is recommended for long holders.'],
    ['center', 'Center drilling', 'i-Center', 'Check DIN 332 R or A+B and pilot diameter d1 on p103. See p105 for center drilling with internal coolant.'],
    ['spot', 'Spotting / countersinking', 'i-Center', 'Match the I9MT1003CT insert at 60°, 90° or 120° on p104. The 90° spotting feed range for carbon steel above 0.3% C on p105 needs correction.'],
    ['micro', 'Micro spotting', 'X060', 'Check the 90°, 120° or 142° inserts on p106. Confirm ER speed and feed limits before using the p25 reference.'],
    ['engrave', 'Engraving', 'X060', 'Match the tip profile, angle, width and depth on p106. Confirm the ER setup before using the engraving table on p81.'],
    ['deburr', 'Deburring', 'X060', 'Check the 60° and 90° T3 or T6 inserts on p107. Verify the p85 feed per tooth and speed limits for this assembly.'],
    ['multi', 'Spotting / chamfering', '多功能', 'Match the insert family on p108. Check the operation and grade before using p82 for 60° or p51 for 90°.'],
    ['chamfer', '45° front / back chamfering', '45°', 'See p109 for the C10 holder. Check bore clearance for back chamfering. Confirm which table on p91 applies to the ER holder.'],
    ['face', 'Face milling', '45°', 'Face milling is shown on p100. Confirm the effective diameter and cutting conditions separately from the chamfering data on p91.'],
    ['round', 'Corner rounding · pending', '', 'The application chart lists ER16 references 99816-606 and 99816-614. Page 108 lists 614 for spotting and chamfering only. Confirm the rounding holder and insert before ordering.']
  ];
  const tapers = unique([...product.fields.find(f => f.key === 'taper').options, 'ER25']);
  const diameters = unique(rows.map(row => row.diameter).filter(Number.isFinite)).sort((a, b) => a - b).map(String);
  const materials = { '碳鋼': 'Carbon steel', '高合金鋼': 'High-alloy steel', '不鏽鋼': 'Stainless steel', '非鐵金屬': 'Non-ferrous metal' };
  const materialRows = cutting.rows.filter(row => Object.hasOwn(materials, row[0]));

  /* L1 取自 p103–110 的刀體尺寸欄，長型辨識僅看料號結尾，不能拿 OAL 換算刀補。 */
  function geometry(row) {
    const suffix = row.part.split('-').pop();
    if (row.diameter != null) {
      const long = row.part.match(/-(32|40)L$/);
      const length = long ? long[1] : ({ ER11: 14, ER16: 14.5, ER20: 26 })[row.taper];
      return [long ? 'Long ' + long[1] + 'L' : 'Standard', 'Ø' + row.diameter + ' mm', row.teeth + ' teeth', 'L1 ' + length + ' mm'].join(' · ');
    }
    return ({
      IC10BH: 'i-Center IC10 · L1 45 mm', X060: 'X060 · L1 22 mm', V060: '60° · V060 · L1 22 mm',
      610: '90° · N9MT0802 · L1 22 mm', 614: '90° · N9MT11T3 · L1 22 mm',
      C10: 'N9GX04T002 · ' + row.teeth + ' teeth · L1 22 mm'
    })[suffix] || row.taper;
  }

  /* 直接開啟顯示 ER16 Ø10 範例。若提供了完整料號，用原列補齊省略的條件，不替換錯誤的選型。 */
  // 正式初篩依刀柄家族分組，詳細頁另保留細分的用途，例如 X060 的雕刻或去毛邊。
  const applications = {
    power: ['mill'], icenter: ['center', 'spot'], x060: ['micro', 'engrave', 'deburr'],
    multi: ['multi'], chamfer: ['chamfer', 'face']
  };
  const application = () => Object.keys(applications).find(id => applications[id].includes(use));
  const incoming = query.get('part');
  const original = rows.find(row => row.part === incoming);
  const initialUse = original && uses.find(([, , prefix]) => prefix && original.operation.startsWith(prefix));
  const requested = query.get('erApplication');
  let use = query.get('use') || initialUse?.[0] || 'mill';
  let er = query.get('taper') || query.get('er') || original?.taper || 'ER16';
  let diameter = query.get('erDiameter') ?? query.get('diameter') ??
    (original ? String(original.diameter ?? '') : use === 'mill' && !query.has('er') && !query.has('taper') ? '10' : '');
  let part = incoming || '';
  let nut = query.get('nut') || '';
  const keys = ['use', 'er', 'diameter', 'part', 'nut', 'material', 'row', 'erApplication', 'taper', 'erDiameter'];
  let example = !keys.some(key => query.has(key));
  // 只有明示的型錄範例預選碳鋼。初篩傳來的刀體沿用使用者選擇的材料。
  let material = example ? '0' : query.get('material') || '';
  let invalid = keys.some(key => query.getAll(key).length > 1) ||
    ['use','erApplication','taper','er','part','nut'].some(key => query.has(key) && !query.get(key)) ||
    (material && use !== 'mill') ||
    (query.has('row') && (!original || query.get('row') !== String(rows.indexOf(original)))) ||
    (requested && application() !== requested) ||
    (query.has('er') && query.get('er') !== er) ||
    (query.has('diameter') && query.get('diameter') !== diameter);
  const params = () => ({ use, er, ...(diameter && use === 'mill' ? { diameter } : {}) });
  const filters = (holder,kit) => ({
    erApplication: application(), taper: er, ...(kit ? { nut } : {}),
    // 相同刀徑可能有標準型及不同長度。返回初篩時保留實際點選的刀體列。
    ...(holder ? {['pick_'+product.id]:product.id+'-'+rows.indexOf(holder)} : {}),
    ...(holder && use==='mill' && material ? {material} : {}),
    ...(diameter && use === 'mill' ? { erDiameter: diameter } : {})
  });
  const reset = '<button type="button" class="btn btn-outline-primary action-link" id="ergo-reset">Reset example</button>';

  /* 保留 p111 的兩種工法圖及各欄位單位，不與標準銑刀系列合併。 */
  function cuttingPanel(holder) {
    const choices = select('material', 'Workpiece material', [['', 'Select material'], ...materialRows.map(([name], i) => [i, materials[name]])], material);
    const heading = `<div class="kicker">Ergo Power Mill · p111</div>
      <h2 class="h4 fw-bold">Material reference</h2>`;
    if (!material) return `<section class="panel p-3 p-md-4 mt-3 data-panel" id="ergo-data" tabindex="-1">
      ${heading}${choices}<p class="muted mt-2 mb-0">Select a work material to calculate speed and feed.</p></section>`;
    const data = materialRows[Number(material)];
    if (!data) return '<p>Material data is unavailable.</p>';
    const [, vc, fz, ap1, ap2, ae, grade] = data;
    return `<section class="panel p-3 p-md-4 mt-3 data-panel" id="ergo-data" tabindex="-1">
      ${heading}
      <div class="row g-3 align-items-start">
        <div class="col-lg-5">${choices}</div>
        <div class="col-lg-7"><dl class="row g-2 mb-0 catalog-range">
          ${spec('Cutting speed Vc', vc + ' m/min')}${spec('Feed per tooth fz', fz + ' mm/tooth')}
        </dl></div>
      </div>
      <div class="n9-recommendation mt-3" role="status"><span>Listed grades</span>
        <strong>${esc(grade.replaceAll('、', ' / '))}</strong><span>A9GT0602 · p.111</span>
        <small>No priority is specified. Verify the exact insert and corner radius for this holder on p.110.</small>
      </div>
      ${window.Nine9Sections?.ergo(use,uses[0][1],holder,data) || ''}
      <div class="table-responsive mt-3" role="region" aria-label="Depth and width of cut by catalog figure" tabindex="0">
        <table class="table catalog-table table-sm align-middle mb-0">
          <thead class="table-light"><tr><th scope="col">p111</th><th scope="col">Ap (mm)</th><th scope="col">Ae (mm)</th></tr></thead>
          <tbody><tr><th scope="row">Fig. 1</th><td>${esc(ap1)}</td><td>Unlisted</td></tr>
          <tr><th scope="row">Fig. 2</th><td>${esc(ap2)}</td><td>${esc(ae)}</td></tr></tbody>
        </table>
      </div>
      <p class="muted mb-0">These are catalog ranges. Verify the cutting diagram, insert, ER size and long-holder limits before use.
        Low-alloy steel shares a printed row and is omitted pending confirmation. Check NC2032 for the selected holder. The standard Power Mill table on p145 differs.</p>
      <div id="ergo-calculation"></div>
    </section>`;
  }

  function render() {
    const current = uses.find(item => item[0] === use);
    if (invalid || !current || !tapers.includes(er) || (diameter && (use !== 'mill' || !diameters.includes(diameter))) ||
        (use === 'mill' && material && !materialRows.some((row, i) => String(i) === material))) {
      host.innerHTML = `<div class="panel p-3 p-md-4" role="alert"><p>Check the application, ER size, diameter and material in this link.</p>${reset}</div>`;
      return;
    }
    const [, , prefix, note] = current;
    const pending = use === 'round' || er === 'ER25';
    const matches = pending ? [] : rows.filter(row => row.operation.startsWith(prefix) && row.taper === er &&
      (!diameter || String(row.diameter) === diameter));
    const showD = use === 'mill' && !pending;
    // 實際 ER 介面直接顯示，ER25 只能查看待確認說明。沿用原本的 er 變更事件。
    const header = `<section class="panel p-3 p-md-4 mb-3 detail-setup" id="ergo-setup" tabindex="-1">
      <div class="d-flex flex-wrap gap-2 align-items-center mb-3">
        <img class="category-picture" width="64" height="64" src="${esc(product.image)}" alt="">
        <div class="me-auto"><div class="kicker">Ergo · Holder details</div>
          <h2 class="h4 fw-bold mb-0">Check the assembly</h2></div>${example?'<span class="total">Catalog example</span>':''}${reset}
      </div>
      <div class="row g-3 align-items-end">
        <div class="col-lg">${select('use', 'Application', uses, use)}</div>
        <fieldset class="col-lg-5 catalog-choices catalog-interface"><legend>Machine interface</legend>
          <div>${tapers.map(t=>`<label><input type="radio" name="er" id="ergo-er-${esc(t)}" class="btn-check" value="${esc(t)}"${er===t?' checked':''}>
            <span>${esc(t==='ER25'?'ER25 · pending':t)}</span></label>`).join('')}</div>
        </fieldset>
        ${showD ? `<div class="col-lg-3">${select('diameter', 'Cutter Ø (mm)', [['', 'All diameters'], ...diameters.map(d => [d, d])], diameter)}</div>` : ''}
      </div>
    </section>`;
    const refs = `<p class="muted mt-3 mb-0">${source} · pp. 98–113 and 163.
      ${web ? `<a class="action-link" href="${esc(web.url)}">Ergo application chart</a>` : ''}</p>`;
    if (!matches.length) {
      const message = use === 'round' ? note : er === 'ER25'
        ? 'The online milling chart mentions ER25 / M32. Page 112 mentions ER25, but pp. 110–111 list no matching holder, nut or pin. Supply is unconfirmed.'
        : use === 'mill' ? 'This diameter is not listed for the selected ER size on p110. Try all diameters.'
          : 'This application is listed for ER16 only. Check your machine interface.';
      host.innerHTML = header + `<section class="panel p-3 p-md-4" role="status">
        <h2 class="h5 fw-bold">${pending ? 'Pending confirmation' : 'No matching holder'}</h2>
        <p class="mb-1">${esc(message)}</p>
      </section>` + refs;
      return;
    }
    /* 同一刀徑可能有標準與長型，保留完整料號。牙規一律由機台規格指定。 */
    if (!part && example) part = matches[0].part;
    const holder = matches.find(row => row.part === part);
    const sets = hardware.rows.filter(([taper]) => taper === er);
    const kit = sets.find(([, pitch]) => pitch === nut);
    const choose = select('part', 'Holder part number', [['', 'Select a holder'], ...matches.map(r => [r.part, r.part])], part);
    const mismatch = (part && !holder) || (nut && !kit);
    host.innerHTML = header + `<div class="row g-3 catalog-hardware">
      <div class="col-lg-6"><section class="panel h-100 p-3 p-md-4">
        <h2 class="h5 fw-bold">1. Integrated holder</h2>
        ${choose}
        ${holder ? `<div class="catalog-code-row mt-2" aria-live="polite"><span>Order code</span>
          <button type="button" data-copy-code title="Copy order code"><span class="visually-hidden">Copy order code </span><strong>${esc(holder.code)}</strong></button>
          <span>${esc(holder.source)}</span></div>
          <p class="fw-bold mt-2 mb-1">${esc(geometry(holder))}</p>
          ${!mismatch && use!=='mill' ? '<div class="n9-recommendation is-pending" role="status"><span>Pending manufacturer confirmation</span><small>Confirm the grade for this operation. Page 111 covers Ergo shoulder milling only.</small></div>' : ''}
          ${!mismatch && (use !== 'mill' || !material) ? window.Nine9Sections?.ergo(use,current[1],holder) || '' : ''}
          <p class="mb-0">${esc(note)}</p>` : '<p class="mt-3 mb-0">Choose the exact holder to view its specifications.</p>'}
      </section></div>
      <div class="col-lg-6"><section class="panel h-100 p-3 p-md-4">
        <h2 class="h5 fw-bold">2. Nut and locking pin</h2>
        ${select('nut', 'Actual machine thread', [['', 'Check the thread'], ...sets.map(([, pitch]) => [pitch, pitch])], nut, !holder)}
        <div role="status">${mismatch ? '<p class="pending-note mt-3">The supplied holder or thread does not match these filters. Reselect it to continue.</p>' : ''}
          ${holder && kit ? `<dl class="row g-2 mt-2 mb-2">${spec('Accessory set', kit[2])}${spec('High-strength pin', kit[3])}</dl>`
            : '<p class="muted mt-3 mb-2">Check the holder and machine thread before choosing a set.</p>'}</div>
        <p class="muted mb-0">${esc(use === 'mill' ? 'p111' : matches[0].source)} · The set contains the nut, pin and L-key. Order the holder separately.</p>
        ${holder && !mismatch && use === 'mill' ? '<button type="button" class="btn primary mt-3" data-jump="ergo-data">View material data</button>' : ''}
      </section></div>
    </div>
    ${holder && !mismatch && use === 'mill' ? cuttingPanel(holder) : ''}
    <section class="panel p-3 p-md-4 mt-3">
      <h2 class="h5 fw-bold">Before setup</h2>
      <p>Confirm thread clearance and tightening torque (pp. 101, 111–112). Check L1 against the tool length datum before applying offsets (pp. 99–101, 163).
        The ER16 starter kits on p113 exclude inserts and do not list long holders. Confirm assembly speed and feed limits separately.</p>
      <div class="d-flex flex-wrap gap-2 mt-2">
        <a class="btn btn-outline-primary action-link" href="${esc(finderUrl(product.id, filters(holder,kit)))}">Compare holders</a>
        ${holder && !mismatch ? `<a class="btn primary action-link" href="${esc(detailUrl(product.id, { ...params(), part, row: String(rows.indexOf(holder)), ...(kit ? { nut } : {}), ...(use === 'mill' && material ? { material } : {}) }))}">Open selected setup</a>` : ''}
        <button type="button" class="btn link-btn d-lg-none" data-jump="ergo-setup">Back to setup</button>
      </div>
    </section>` + refs;
    // 僅對應 p110 的 ER 肩銑刀體與 p111 的完整材料列。其他用途不可借用此表。
    const calc = window.Nine9Cutting;
    if (holder && !mismatch && use === 'mill' && calc) {
      const iso = {'碳鋼':'P','高合金鋼':'P','不鏽鋼':'M','非鐵金屬':'N'};
      calc.materials(host.querySelector('#ergo-material'), [{value:'',iso:'',label:'Select material'},
        ...materialRows.map(([name],i)=>({value:i,iso:iso[name],label:materials[name]}))]);
      if (!material || mismatch) return;
      const [,vc,fz] = materialRows[Number(material)];
      calc.mount(host.querySelector('#ergo-calculation'),{
        diameter:holder.diameter, teeth:holder.teeth, feedUnit:'fz', vc:calc.range(vc),feed:calc.range(fz),
        requireLimit:/-(32|40)L$/.test(holder.part), source:holder.part + ' · p. 111',
        note:'Confirm the insert and overhang limits for this ER assembly. Only the milling table on p. 111 is used.'
      });
    }
  }

  /* 切換工法清掉不適用的刀徑；跨介面不可沿用牙規。重繪後將焦點還給原欄位。 */
  host.addEventListener('change', event => {
    const { name, value, id } = event.target;
    if (name === 'use') { use = value; diameter = ''; }
    else if (name === 'er') { er = value; if (er === 'ER25') diameter = ''; }
    else if (name === 'diameter') diameter = value;
    else if (name === 'part') part = value;
    else if (name === 'nut') nut = value;
    else if (name === 'material') material = value;
    else return;
    example = false;
    if (['use', 'er', 'diameter'].includes(name)) { part = ''; nut = ''; }
    if (['use', 'er', 'diameter','part'].includes(name)) material = '';
    if (name === 'part' && !part) nut = '';
    render();
    host.querySelector('#' + id)?.focus({ preventScroll: true });
  });
  host.addEventListener('click', event => {
    if (event.target.id !== 'ergo-reset') return;
    use = 'mill'; er = 'ER16'; diameter = '10'; part = ''; nut = ''; material = '0'; example = true; invalid = false;
    render();
    host.querySelector('#ergo-use')?.focus();
  });
  render();
};
