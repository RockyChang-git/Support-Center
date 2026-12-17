/* NineSwiss 車床加工詳頁。DM 外徑車削與切斷、DL 內孔車削都留在 Turning (Lathe)。 */
'use strict';
// 車床只轉換操作者已確認的數值，保留工件直徑與型錄刀具幾何的區別。
window.NINE9_I18N?.register({
  'DL interface / insert seat': ['DL 介面／刀片座型','DL 規格／インサート座'],
  'Select a bar for this insert seat': ['選擇符合此座型的刀桿','このインサート座に適合するバーを選択'],
  'The previous bar and conversion are cleared. Select a bar to pair it with the same holder shank diameter.': ['已清除先前的刀桿與換算數值。選好新刀桿後，會配對相同柄徑的刀座。','前のバーと換算値をクリアしました。バーを選ぶと同じシャンク径のホルダを組み合わせます。'],
  'Insert screw key': ['刀片螺絲扳手','インサートねじ用レンチ'],
  'DL holder dimensions': ['DL 刀座尺寸','DL ホルダ寸法'],
  'Holder ball-end screw / torque': ['刀座球端螺絲／扭力','ホルダのボールエンドねじ／トルク'],
  'Holder screw key': ['刀座螺絲扳手','ホルダねじ用レンチ'],
  'Two ball-end screws locate and lock the bar. Check the separate torques for the insert and holder on p. 6.': ['刀座以兩顆球端螺絲定位並鎖緊刀桿。請分別核對專冊第 6 頁的刀片及刀座螺絲扭力。','2 本のボールエンドねじでバーを位置決めし、固定します。カタログ 6 ページでインサートとホルダの各ねじの締付トルクを確認してください。'],
  'Choose a material to match the parting insert.': ['選擇工件材料，配對切斷刀片。','被削材を選ぶと突切りインサートを絞り込めます。'],
  'Only the seat size is listed. Confirm the full insert code and grade for your material.': ['型錄僅列刀片座型。請確認所加工材料適用的完整刀片料號及牌號。','カタログはインサート座の規格のみ掲載しています。被削材に適した正式型番と材種をご確認ください。'],
  'The ISO insert code specifies geometry. Confirm the grade and chipbreaker for your material.': ['ISO 刀片型號僅表示幾何規格。請確認所加工材料適用的牌號及斷屑槽。','ISO インサート型番は形状を示します。被削材に適した材種とチップブレーカをご確認ください。'],
  'Convert speed and feed': ['換算轉速與進給', '回転速度と送りを換算'],
  'Diameter at the cutting edge': ['切削刃所在處的工件直徑', '切れ刃位置でのワーク径'],
  'Use the outside diameter of the workpiece at the cut. Shank dimensions describe the holder.': [
    'D 取切削位置的工件外徑。刀柄尺寸僅供裝夾核對。', 'D には切削位置のワーク外径を入力します。シャンク寸法は取付けの確認用です。'
  ],
  'Use the bore diameter at the cutting edge. The catalog Ød, clamping diameter and holder ØD are tool dimensions.': [
    'D 取刀刃切削位置的工件內徑。型錄 Ød、夾持直徑和刀座 ØD 都是刀具尺寸。', 'D には切れ刃位置でのワーク内径を入力します。カタログの Ød、把握径、ホルダの ØD は工具寸法です。'
  ],
  'Use the remaining diameter at the parting edge. The catalog cut diameter does not set the workpiece diameter or its limit.': [
    'D 取切斷刃所在處的剩餘直徑。型錄的切斷直徑標示無法決定實際工件直徑或加工上限。', 'D には突切り刃の位置での残り径を入力します。カタログの突切り径表記からワーク径や加工上限は決められません。'
  ],
  'Parting applies at one diameter only. Confirm feed and speed changes separately near the center or tube breakthrough.': [
    '切斷換算只適用於輸入的單一直徑。接近實心料中心或即將切穿管壁時，須另行確認進給和轉速調整。', '突切りの換算は入力した径の位置だけに適用されます。中実材の中心付近や管壁を突き抜ける直前の送りと回転速度の変更条件は別途確認してください。'
  ],
  'Use approved settings for this insert grade, work material and type of cut.': [
    '請使用已依刀片牌號、工件材料與加工方式確認的切削條件。', 'インサート材種、被削材、加工方法に応じて確認済みの切削条件を使用してください。'
  ],
  'Confirm the full insert code, grade and bar overhang before entering cutting values. The seat code identifies only the interface.': [
    '填入切削值前，請確認完整刀片料號、牌號與刀桿伸出量。刀片座型僅供辨識介面。', '切削値の入力前にインサートの正式型番、材種、バーの突出し量を確認してください。座の記号は取付規格のみを示します。'
  ],
  'Enter feed per workpiece revolution (f, mm/rev). Use the lowest approved speed limit for the machine, workholding and workpiece.': [
    '請輸入工件每轉進給量 f（mm/rev）。機台、夾具與工件各自的核准轉速上限中，請取最低值。', 'ワーク1回転当たりの送り量 f（mm/rev）を入力します。機械、把持具、ワークそれぞれの許容回転速度のうち、最も低い上限値を使用してください。'
  ],
  'Changing the assembly clears the conversion.': ['變更刀具組合會清除換算條件。','組合せを変更すると換算条件がクリアされます。']
}, (text,lang) => {
  // 切斷刀片選單的材料提示只翻譯尾段，保留料號及表單值。
  const pair = text.match(/^(N9C[A-Z0-9-]+) · (Steel|Aluminum and copper)$/);
  if (pair && lang !== 'en') return pair[1] + ' · ' + window.NINE9_I18N.translate(pair[2]);
});

window.renderCatalogTool = async function (host, {product, products, mode, query, detailUrl, finderUrl}) {
  const dm = products.find(p => p.id === 'nine-swiss-turning');
  const dl = products.find(p => p.id === 'nine-swiss-boring');
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[c]);
  const find = selector => host.querySelector(selector);
  const operations = [
    {id: 'turn', name: 'External turning', family: 'DM12', data: dm, source: '外徑車削'},
    {id: 'part', name: 'Parting', family: 'DM12', data: dm, source: '切斷'},
    {id: 'bore', name: 'Internal turning', family: 'DL', data: dl}
  ].filter(op => op.data?.rows?.length && op.data.id === product.id);
  const initial = operations[0];
  const invalid = () => {
    host.innerHTML = `<section class="panel p-3 p-md-4">
      <h2 class="h4 fw-bold">No matching assembly</h2>
      <p role="alert">This selection does not match the catalog. Check the operation and part numbers.</p>
      <a class="btn primary" href="${esc(finderUrl(product.id, {}))}">Start a new search</a></section>`;
  };
  if (mode !== 'detail' || !initial) return invalid();
  let op = query.has('op') ? operations.find(item => item.id === query.get('op')) : initial;
  if (!op) return invalid();
  let material = query.get('material') || '';
  const materials = [{value:'',iso:'',label:'Select material'}, {value:'steel',iso:'P',label:'Steel'},
    {value:'al-cu',iso:'N',label:'Aluminum and copper'}];

  // 中文資料僅在顯示時轉譯。留用原訂購碼，避免以相似刀徑或刀片座型擴大配對。
  const model = part => part.split('（')[0];
  const order = part => part.match(/（([^）]+)）$/)?.[1] || part;
  const shank = row => row.shank.replace('方柄', 'Rectangular').replace('圓柄', 'Round');
  const geometry = row => row.geometry.replace('型錄 ', '').replace('，', ' · ')
    .replace('鋼用', 'Steel').replace('鋁、銅用', 'Aluminum and copper');
  const partingMaterial = row => geometry(row).split(' · ')[1] || '';
  const isDL = () => op.data === dl;
  const target = row => isDL() ? row.bar : row.head;
  const records = () => op.data.rows.filter(row => isDL() || row.operation === op.source);
  const keys = row => ({op: op.id, tool: order(target(row)), insert: row.insert, holder: order(row.holder), ...(material ? {material} : {})});
  // 返回正式初篩時沿用 swiss-er-adapter 的欄位名稱和機台型式。
  const criteria = row => isDL()
    ? { application: 'boring', dlHolder: row.holderDiameter, dlFit: row.fit, dlDiameter: row.diameter }
    : { application: op.id === 'part' ? 'parting' : 'turning', dmShank: model(row.holder), dmInsert: row.insert, ...(material ? {material} : {}) };
  const options = (rows, value, label) => [...new Map(rows.map(row => [value(row), label(row)]))];
  const select = (id, title, items, selected) => `
    <label class="form-label fw-bold" for="ns-${esc(id)}">${esc(title)}</label>
    <select class="form-select" name="${esc(id)}" id="ns-${esc(id)}">
      ${items.map(([v, text]) => `<option value="${esc(v)}"${selected === v ? ' selected' : ''}>${esc(text)}</option>`).join('')}
    </select>`;
  // 兩個 DM12 工法直接切換。DL 只顯示內孔車削，保留車床分類。
  const operation = () => `<fieldset class="catalog-choices"><legend>Operation</legend>
    <div>${operations.map(item=>`<label>
      <input class="btn-check" type="radio" id="ns-op-${item.id}" name="op" value="${item.id}"${item===op?' checked':''}>
      <img src="../Machining/shared/operation-images/turning-${item.id==='turn'?'turning':'parting'}.svg" width="68" height="42" alt="">
      <span>${esc(item.name)}</span></label>`).join('')}</div></fieldset>`;
  const limits = () => isDL()
    ? 'Match the bar and holder by DL interface. Catalog Ød and L1 do not establish a finished bore size or depth.'
    : op.id === 'part'
      ? 'Choose the insert grade for the listed material. The catalog cut diameter is not a verified maximum.'
      : 'Match your machine shank and ISO insert. Check clearance and mounting direction on the machine.';

  // 版差只讀正式型錄註記，不用刀桿尺寸推估加工深度，也不把 L1 相減當成伸出。
  function revision(row) {
    if (!row.lengths?.includes('待核對')) return '';
    const evidence = dl.notes?.find(note => note.includes('DL06-0500W') && note.includes('L1')) || '';
    const versions = [...evidence.matchAll(/(\d{6})\s*版.*?(\d+(?:\.\d+)?)\s*mm/g)];
    return `<div class="pending-note mt-3">
      <h3 class="h6 fw-bold">L1 differs between editions</h3>
      ${versions.map(([, edition, length]) => `<div>${esc(edition)} edition · L1 <strong>${esc(length)} mm</strong></div>`).join('')}
      <p class="mb-0 mt-1">Confirm the drawing revision and batch with Nine9 before using this dimension.</p></div>`;
  }
  // 工件正視示意。橘色圓弧是刀刃所在的切削圓，剖面比例不從刀桿或型錄尺寸推算。
  function diameterDiagram() {
    const outer = op.id === 'turn';
    const r = outer ? 42 : 24;
    return `<svg viewBox="0 0 176 104" width="154" height="91" class="flex-shrink-0" aria-hidden="true" focusable="false">
      <circle cx="51" cy="52" r="42" fill="${op.id === 'part' ? '#f6fbff' : '#d7ebfd'}" stroke="#789aba"
        ${op.id === 'part' ? 'stroke-dasharray="4 3"' : ''}/>
      ${outer ? '' : `<circle cx="51" cy="52" r="24" fill="${isDL() ? 'white' : '#d7ebfd'}" stroke="#6d97b9"/>`}
      <path d="M1 52H101 M51 2V102" stroke="#597893" stroke-dasharray="5 3"/>
      <path d="M51 ${52-r}A${r} ${r} 0 0 1 ${51+r} 52" fill="none" stroke="#f05a1a" stroke-width="4"/>
      <path d="M54 ${52-r}H138 M54 ${52+r}H138 M130 ${52-r}V${52+r}" stroke="#0067ad" fill="none"/>
      <path d="M130 ${52-r}l-4 9h8z M130 ${52+r}l-4 -9h8z" fill="#0067ad"/>
      <text x="142" y="59" font-size="20" font-weight="700" fill="#0067ad">D</text>
    </svg>`;
  }
  function conversion(row) {
    if (!window.Nine9Cutting?.mount) return;
    const description = {
      turn: 'Use the outside diameter of the workpiece at the cut. Shank dimensions describe the holder.',
      bore: 'Use the bore diameter at the cutting edge. The catalog Ød, clamping diameter and holder ØD are tool dimensions.',
      part: 'Use the remaining diameter at the parting edge. The catalog cut diameter does not set the workpiece diameter or its limit.'
    }[op.id];
    const note = {
      turn: 'Use approved settings for this insert grade, work material and type of cut.',
      bore: 'Confirm the full insert code, grade and bar overhang before entering cutting values. The seat code identifies only the interface.',
      part: 'Parting applies at one diameter only. Confirm feed and speed changes separately near the center or tube breakthrough.'
    }[op.id];
    // 每次切換工法、刀片或刀座都重建節點，絕不沿用先前總成的手動數值。
    find('#ns-conversion').innerHTML = `<section class="panel mt-3 p-3 p-md-4" id="ns-conditions" tabindex="-1" aria-labelledby="ns-diameter-title">
      <div class="d-flex flex-column flex-sm-row gap-3 align-items-center">
        <button class="n9-diagram flex-shrink-0" type="button" data-diagram-zoom aria-haspopup="dialog">
          <span class="n9-diagram-heading"><strong>${esc(op.name)}</strong></span>
          ${diameterDiagram()}
          <span class="n9-diagram-caption">${esc(order(target(row)))}</span>
        </button>
        <div class="flex-grow-1">
          <p class="kicker mb-1"><span>${esc(op.name)}</span> · <span>${esc(row.insert)}</span>${op.id === 'part' ? ' · <span>'+esc(partingMaterial(row))+'</span>' : ''}</p>
          <h2 id="ns-diameter-title" class="h5 fw-bold mb-2">Diameter at the cutting edge</h2>
          <p class="mb-1">${esc(description)}</p>
          <p class="mb-0 muted">Enter feed per workpiece revolution (f, mm/rev). Use the lowest approved speed limit for the machine, workholding and workpiece.</p>
        </div>
      </div>
    </section><div id="ns-cutting"></div>
    <button type="button" class="btn link-btn d-lg-none w-100 mt-3" data-jump="ns-title">Back to setup</button>`;
    window.Nine9Cutting.mount(find('#ns-cutting'), {
      turning:true, manual:true, feedUnit:'f', requireLimit:true,
      source:[op.family,order(target(row)),row.insert,order(row.holder)].join(' · '),
      note
    });
  }
  function references() {
    const labels = isDL()
      ? ['NineSwiss 202609 · PDF p. 6', 'NineSwiss product overview', 'NineSwiss 202509 · PDF p. 4 (distributor archive)']
      : ['NineSwiss 202609 · PDF pp. 3–5', 'Nine9 Chinese handbook · pp. 10–11', 'NineSwiss product overview'];
    return `<section class="panel p-3 p-md-4 mt-3">
      <h2 class="h5 fw-bold mb-2">Catalog references</h2>
      <div class="d-flex flex-wrap column-gap-4">${op.data.sources.map((source, i) =>
        /^https:\/\//.test(source.url) ? `<a class="action-link py-2" target="_blank" rel="noopener noreferrer"
          href="${esc(source.url)}">${esc(labels[i] || 'Catalog')}</a>` : '').join('')}</div></section>`;
  }
  function detail() {
    // 無機台設定時展示型錄首筆範例。有帶入料號時，缺欄、重複欄或跨介面都禁止套入預設組合。
    const params = ['op', 'tool', 'insert', 'holder'];
    // 若只傳篩選條件、未指定完整組合，不得把型錄第一組當成查詢結果。
    const foreign = isDL() ? ['dmShank','dmInsert'] : ['dlHolder','dlFit','dlDiameter'];
    if (foreign.some(key => query.has(key))) return invalid();
    // 換座型而尚未選刀桿時，只保存座型與刀座柄徑。重新整理或切換語言都不應復原舊刀桿。
    let choosing = query.has('chooseSeat');
    if (choosing && (!isDL() || query.getAll('chooseSeat').length !== 1 || query.getAll('dlHolder').length !== 1 ||
        [...query.keys()].some(key => !['product','lang','chooseSeat','dlHolder'].includes(key)))) return invalid();
    const supplied = ['row',...params,'application','dmShank','dmInsert','dlHolder','dlFit','dlDiameter','material'].some(key => query.has(key));
    const exact = supplied && params.every(key => query.getAll(key).length === 1);
    let row = choosing
      ? records().find(r => r.insert === query.get('chooseSeat') && String(r.holderDiameter) === query.get('dlHolder'))
      : supplied ? exact && records().find(r => params.every(key => keys(r)[key] === query.get(key))) : records()[0];
    if (!row || (query.has('material') && (!material || row.material !== material))) return invalid();
    // 若網址同時帶原始列號與配對，兩者必須指向同一筆型錄資料。
    const filters = criteria(row);
    if (query.has('row')) filters.row = String(product.rows.indexOf(row));
    if (Object.entries(filters).some(([key, value]) => query.has(key) &&
        (query.getAll(key).length !== 1 || query.get(key) !== String(value)))) return invalid();
    let example = !supplied;
    let seat = isDL() ? row.insert : '';
    host.innerHTML = `<div class="row g-3">
      <div class="col-lg-4">
        <section class="panel p-3 p-md-4 detail-setup" aria-labelledby="ns-title">
          <h2 id="ns-title" tabindex="-1" class="h5 fw-bold mb-3">Change assembly</h2>
          <div id="ns-choices"></div>
          ${window.Nine9Cutting?.mount ? `<button class="btn primary w-100" type="button" data-jump="ns-conditions">Convert speed and feed</button>
            <p class="small muted mt-2 mb-1">Changing the assembly clears the conversion.</p>` : ''}
          <button class="btn ${window.Nine9Cutting?.mount ? 'link-btn' : 'primary'} w-100" type="button" data-jump="ns-pair">View specifications</button>
          <div id="ns-links" class="d-grid gap-2 mt-3"></div>
        </section>
      </div>
      <div class="col-lg-8"><section class="panel p-3 p-md-4 text-break data-panel" aria-labelledby="ns-pair">
        <p class="kicker mb-2" role="status" aria-atomic="true"></p>
        <div id="ns-specs"></div>
      </section></div>
    </div><div id="ns-conversion"></div>${references()}`;

    function saveDLSelection() {
      if (!isDL() || !window.history?.replaceState) return;
      const values = choosing ? {chooseSeat:seat, dlHolder:row.holderDiameter} :
        {row:product.rows.indexOf(row), ...criteria(row), ...keys(row)};
      const href = detailUrl(product.id, values) + window.location.hash;
      window.history.replaceState(window.history.state, '', window.NINE9_I18N?.withLanguage?.(href) || href);
    }
    function render(focus) {
      const internal = isDL();
      const parting = op.id === 'part';
      const group = records();
      // 一個座型有多支不同尺寸的刀桿。變更座型後讓操作者指定新刀桿，再恢復換算與分享。
      const tools = internal ? group.filter(r=>r.insert===seat) : group;
      const sameTool = group.filter(item => target(item) === target(row));
      const sameInsert = sameTool.filter(item => item.insert === row.insert);
      const selectors = [];
      if (!internal) selectors.push(operation());
      else selectors.push(`<fieldset class="catalog-choices" id="ns-seat"><legend>DL interface / insert seat</legend>
        <div>${options(group,r=>r.insert,r=>r.interface).map(([code,series])=>`<label>
          <input type="radio" class="btn-check" name="seat" id="ns-seat-${esc(series)}" value="${esc(code)}"${code===seat?' checked':''}>
          <span>${esc(series)}</span><span>${esc(code)}</span></label>`).join('')}</div></fieldset>`);
      const toolItems = options(tools, r => order(target(r)), r => model(target(r)));
      if (choosing) toolItems.unshift(['','Select a bar for this insert seat']);
      selectors.push(select('tool', internal ? 'Internal turning bar' : 'Modular head',
        toolItems, choosing?'':order(target(row))));
      if (parting) selectors.push(select('material','Workpiece material',materials.map(item=>[item.value,item.label]),material));
      if (!internal) selectors.push(select('insert', 'Insert', options(sameTool.filter(r=>!material || material===r.material), r => r.insert,
        r => parting ? [r.insert,partingMaterial(r)].filter(Boolean).join(' · ') : r.insert), row.insert));
      if (!choosing) selectors.push(select('holder', 'Compatible holder', options(sameInsert, r => order(r.holder), r => model(r.holder)), order(row.holder)));
      find('#ns-choices').innerHTML = selectors.map(html => `<div class="mb-3">${html}</div>`).join('');
      if (internal) {
        const convert = find('[data-jump="ns-conditions"]');
        if (convert) convert.disabled=choosing;
        if (focus==='seat') find('#ns-seat-'+tools[0].interface)?.focus({preventScroll:true});
        if (choosing) {
          const filters = {application:'boring',dlFit:tools[0].fit,dlHolder:row.holderDiameter};
          find('#ns-links').innerHTML = `<a class="btn link-btn text-wrap" href="${esc(finderUrl(product.id,filters))}">Review filters</a>`;
          find('[role="status"]').textContent = tools[0].interface+' · '+seat;
          find('#ns-specs').innerHTML = `<h2 class="h5 fw-bold" id="ns-pair" tabindex="-1">Select a bar for this insert seat</h2>
            <p>The previous bar and conversion are cleared. Select a bar to pair it with the same holder shank diameter.</p>
            <p><span>Holder shank ØD</span> · <strong>${esc(row.holderDiameter)} mm</strong></p>
            <button type="button" class="btn link-btn" data-jump="ns-tool">Internal turning bar</button>`;
          find('#ns-conversion').innerHTML = '';
          return;
        }
      }
      if (parting) window.Nine9Cutting?.materials?.(find('#ns-material'),materials);
      find('#ns-links').innerHTML = `<a class="btn link-btn text-wrap" href="${esc(detailUrl(product.id, { row: String(product.rows.indexOf(row)), ...keys(row) }))}">Link to this pairing</a>
        <a class="btn link-btn text-wrap" href="${esc(finderUrl(product.id, {...criteria(row),['pick_'+product.id]:product.id+'-'+product.rows.indexOf(row)}))}">Review filters</a>`;
      find('[role="status"]').textContent = `Turning (Lathe) · ${example ? 'Catalog example' : 'Catalog match'} · ${op.family} · ${op.name} · ${order(target(row))} / ${order(row.holder)}`;
      const specs = internal ? [
        ['Bar order code', order(row.bar)], ['Holder order code', order(row.holder)],
        ['Holder shank ØD', `${row.holderDiameter} mm`], ['Bar clamping diameter', `${row.fit} mm`],
        ['Catalog Ød', `${row.diameter} mm`], ['Insert seat', row.insert],
        ...row.lengths.split('／').map(segment => {
          const [label, value] = segment.split(' ');
          return [`Bar ${label}`, value.replace('（待核對）', '') + ' mm' + (value.includes('待核對') ? ' · Verify revision' : '')];
        }),
        ['Insert screw / torque', row.screw.replace('，', ' · ')],
        ['Insert screw key', row.insertKey],
        ['DL holder dimensions', `L1 ${row.holderSpecs.length1} · L2 ${row.holderSpecs.length2} · L ${row.holderSpecs.length} · A ${row.holderSpecs.a} (mm)`],
        ['Holder ball-end screw / torque', `${row.holderSpecs.thread} · ${row.holderSpecs.screw} · ${row.holderSpecs.torque}`],
        ['Holder screw key', row.holderSpecs.key]
      ] : [
        ['Head order code', order(row.head)], ['Holder order code', order(row.holder)],
        ['Machine shank', shank(row)], ['Holder length L', `${row.length} mm`],
        [parting ? 'Parting insert' : 'ISO insert', row.insert],
        [parting ? 'Catalog marking and material' : 'Head angle', geometry(row)]
      ];
      const pending = internal
        ? 'Confirm bore limits, blind or through depth, overhang and coolant with Nine9. The seat code identifies the insert size only. Obtain an approved insert and grade for the work material and hardness.'
        : parting
          ? 'Confirm solid or tubular stock, overhang, coolant, spindle limits and feed near center. This page uses the Chinese handbook order code. The English diagram and table differ on 1 versus I in the head model. Verify the order code before purchasing.'
          : 'Confirm the insert grade, chipbreaker, work material, hardness and coolant for roughing, finishing or interrupted cuts. Threading and grooving combinations are still under review.';
      // 切斷的材料配對來自中文版手冊；DM 車削與 DL 只列型號或刀座，不能反推牌號。
      const advice = parting
        ? material ? `<div class="n9-recommendation" role="status"><span>Recommended grade</span>
            <strong>${esc(row.insert.split('-').at(-1))}</strong><span>${esc(row.insert)}</span>
            <small><span>${esc(partingMaterial(row))}</span> · <span>Nine9 Chinese handbook · pp. 10–11</span></small></div>`
          : '<div class="n9-recommendation" role="status"><span>Choose a material to match the parting insert.</span></div>'
        : `<div class="n9-recommendation is-pending" role="status"><span>Pending manufacturer confirmation</span>
          <strong>${esc(row.insert)}</strong><small>${internal?'Only the seat size is listed. Confirm the full insert code and grade for your material.'
            :'The ISO insert code specifies geometry. Confirm the grade and chipbreaker for your material.'}</small></div>`;
      find('#ns-specs').innerHTML = `<div class="d-flex align-items-center gap-3 mb-3">
        <img class="category-picture flex-shrink-0" src="../Machining/shared/operation-images/turning-${internal?'boring':parting?'parting':'turning'}.svg" alt="">
        <div><h2 class="h4 fw-bold mb-1" id="ns-pair" tabindex="-1">${esc(model(target(row)))}</h2>
          <p class="mb-0">With <strong>${esc(model(row.holder))}</strong></p></div></div>
        <dl class="catalog-identity">${specs.slice(0,2).map(([label,code])=>`<div><dt>${esc(label)}</dt>
          <dd><button type="button" data-copy-code title="Copy order code"><span class="visually-hidden">Copy order code </span><strong>${esc(code)}</strong></button></dd></div>`).join('')}</dl>
        ${advice}
        ${window.Nine9Sections?.turning(op,order(target(row)),row.insert,order(row.holder)) || ''}
        <table class="table table-sm catalog-table mb-0" style="min-width:0;table-layout:fixed;overflow-wrap:anywhere">
          <caption class="visually-hidden">Selected assembly specifications</caption>
          <tbody>${specs.slice(2).map(([label, value]) => `<tr><th class="p-2" scope="row">${esc(label)}</th>
            <td class="p-2">${esc(value)}</td></tr>`).join('')}</tbody>
        </table>
        ${internal?'<p class="small mt-2 mb-0">Two ball-end screws locate and lock the bar. Check the separate torques for the insert and holder on p. 6.</p>':''}
        ${revision(row)}
        <h3 class="h6 fw-bold mt-4">Before machining</h3>
        <p><span>${limits()}</span> <span>${pending}</span></p>
        <p class="pending-note mb-0">Cutting speed, feed and depth of cut are pending manufacturer confirmation.</p>
        ${window.Nine9Cutting?.mount ? '' : '<button type="button" class="btn link-btn d-lg-none" data-jump="ns-title">Back to setup</button>'}`;
      conversion(row);
      if (focus && focus!=='seat') find(focus === 'op' ? '#ns-op-' + op.id : '#ns-' + focus)?.focus({preventScroll:true});
    }

    // 使用者明確更換刀具時才調整相依選單；DL 優先保留機台的刀座外徑。
    find('#ns-choices').addEventListener('change', event => {
      const {name, value} = event.target;
      if (name==='seat' && isDL()) {
        if (!records().some(item=>item.insert===value)) return;
        seat=value;
        choosing=true;
        saveDLSelection();
        render('seat');
        return;
      }
      if (name==='tool' && !value) return;
      if (name === 'op') {
        op = operations.find(item => item.id === value);
        material = '';
      }
      if (name === 'material') material = value;
      let choices = records().filter(item => (!material || item.material === material) && (!seat || item.insert===seat));
      if (name === 'material' && !material) choices = choices.filter(item => item.insert === row.insert);
      if (name !== 'op') choices = choices.filter(item =>
        order(target(item)) === (name === 'tool' ? value : order(target(row))));
      if (name === 'insert' || name === 'holder') choices = choices.filter(item =>
        item.insert === (name === 'insert' ? value : row.insert));
      if (name === 'holder') choices = choices.filter(item => order(item.holder) === value);
      row = choices.find(item => item.holder === row.holder) ||
        (isDL() && choices.find(item => item.holderDiameter === row.holderDiameter)) || choices[0];
      if (!row) return invalid();
      example = false;
      choosing=false;
      saveDLSelection();
      render(name);
    });
    render();
  }
  detail();
};
