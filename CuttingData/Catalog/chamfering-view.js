/* 倒角、圓角詳細查表。加工初篩與本頁共用 CuttingData/Catalog/chamfer.js 的原始列。 */
'use strict';
window.renderCatalogTool = async function (host, {product, products, mode, query, detailUrl, finderUrl}) {
  const p = products.find(item => item.id === product.id);
  if (!p || !['chamfer-mill','corner-rounding-rc','corner-rounding-r'].includes(p.id)) {
    throw new Error('This edge tool is unavailable.');
  }
  const mill = p.id === 'chamfer-mill', rc = p.id === 'corner-rounding-rc', r = p.id === 'corner-rounding-r';
  window.NINE9_I18N?.register({
    'Confirm the grade for this Screw-Fit head. Page 91 covers straight shanks only.': ['請向原廠確認此螺牙刀頭的適用牌號。第 91 頁僅列直柄刀具。','このねじ込みヘッドに適合する材種をメーカーに確認してください。91 ページはストレートシャンク専用です。'],
    'Confirm grade and cutting conditions for back rounding or four teeth. Page 53 is a general reference.': ['背面圓角或四刃刀桿的牌號與切削條件需另確認。第 53 頁僅供一般參考。','裏面加工または 4 枚刃ホルダに適した材種と切削条件をご確認ください。53 ページは一般的な参考値です。'],
    'No listed grade matches this radius and holder for the selected material.': ['所選材料、半徑及刀桿沒有型錄明列的適用牌號。','選択した被削材、半径、ホルダに適合する材種の記載がありません。'],
    'This grade differs from your selection. Confirm the insert below before calculating.': ['建議牌號與選定的刀片不同。請在下方確認切換刀片後再計算。','推奨材種が選択したインサートと異なります。計算する前に下のボタンでインサートの変更を確定してください。'],
    'Use the matching insert for this radius': ['改用此半徑的相符刀片','この半径に適合するインサートに変更'],
    'View calculation': ['查看切削換算','切削計算を見る'],
    'Enter the confirmed effective diameter for this operation. Use the listed Vc and the feed per tooth for the mounted insert grade.': [
      '請輸入已確認的加工有效直徑。依實裝刀片牌號使用表列 Vc 與每齒進給 fz。',
      'この加工で確認済みの有効径を入力してください。装着したインサート材種の表にある Vc と一刃送り fz を使用します。'
    ],
    'Screw-fit head. Enter the effective diameter, Vc and feed per tooth confirmed for the complete assembly.': [
      '螺牙刀頭請輸入整組刀頭與延長桿確認適用的有效直徑、Vc 及每齒進給 fz。',
      'ねじ込み式ヘッドと延長ホルダの組み合わせで確認済みの有効径、Vc、一刃送り fz を入力してください。'
    ],
    'RC rounding uses d = 2 × X. The feed is per revolution.': [
      'RC 圓角採用有效直徑 d = 2 × X，進給以每轉計。','RC の丸め加工は有効径 d = 2 × X と一回転送りを使用します。'
    ],
    'RC rounding uses d = 2 × X after converting X from inches to millimeters. The feed is per revolution.': [
      'RC 圓角先將 X 從英吋換成毫米，再以 d = 2 × X 取得有效直徑。進給以每轉計。',
      'RC の丸め加工は X をインチから mm に換算し、有効径 d = 2 × X と一回転送りを使用します。'
    ],
    'Catalog editions differ for this material. Enter confirmed Vc and feed per revolution. The RC diameter uses d = 2 × X in mm.': [
      '此材料的型錄版本數據有差異，請填入已確認的 Vc 與每轉進給 f。RC 有效直徑採 d = 2 × X，單位為 mm。',
      'この被削材はカタログの版によって条件が異なります。確認済みの Vc と一回転送り f を入力してください。RC の有効径は d = 2 × X（mm）です。'
    ],
    'Enter the confirmed effective diameter for front rounding. The R insert uses feed per revolution.': [
      '請輸入已確認的正面圓角有效直徑。R 型刀片採每轉進給 f。','正面の丸め加工で確認済みの有効径を入力してください。R インサートは一回転送り f を使用します。'
    ],
    'For back rounding or a four-tooth holder, enter confirmed diameter, Vc and feed per revolution. Do not multiply f by the tooth count.': [
      '背面圓角或四刃刀桿請輸入已確認的有效直徑、Vc 與每轉進給 f。每轉進給不再乘刃數。',
      '裏面の丸め加工または 4 枚刃ホルダには確認済みの有効径、Vc、一回転送り f を入力してください。f に刃数を掛けないでください。'
    ]
  });
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[c]);
  const $ = s => host.querySelector(s);
  const jobs = {front:'45° front chamfer', back:'45° back chamfer', sink:'90° countersink', round:'Front radius', reverse:'Back radius'};
  const ops = mill ? ['front','back','sink'] : rc ? ['round'] : ['round','reverse'];
  const mount = {'偏置細頸直柄':'Offset slim shank','標準直柄':'Standard shank','Screw-Fit 螺牙刀頭':'Screw-fit head'};
  // 僅翻譯材料名稱。刀桿、訂購碼、牌號、尺寸與切削值都讀取傳入的型錄資料。
  const stock = {
    '低碳鋼 C < 0.3%':'Carbon steel, C < 0.3%', '碳鋼 C > 0.3%':'Carbon steel, C > 0.3%',
    '低合金鋼 C < 0.3%':'Low-alloy steel, C < 0.3%', '碳鋼':'Carbon steel', '合金鋼':'Alloy steel',
    '高合金鋼':'High-alloy steel', '不鏽鋼':'Stainless steel', '鑄鐵':'Cast iron',
    '非鐵金屬':'Non-ferrous metals', '淬硬鋼 < HRC 50':'Hardened steel < HRC 50',
    '鋁及鋁合金 Si < 12%':'Aluminum alloys, Si < 12%', '鑄鋁合金 Si > 12%':'Cast aluminum, Si > 12%',
    '銅、銅合金與鑄銅合金':'Copper and copper alloys', '鈦及鈦合金':'Titanium and titanium alloys'
  };
  // ISO 僅作材料索引。除顯示名稱外，選型及網址仍使用型錄原始值。
  const iso = {
    '低碳鋼 C < 0.3%':'P', '碳鋼 C > 0.3%':'P', '低合金鋼 C < 0.3%':'P',
    '碳鋼':'P', '合金鋼':'P', '高合金鋼':'P', '不鏽鋼':'M', '鑄鐵':'K', '非鐵金屬':'N',
    '鋁及鋁合金 Si < 12%':'N', '鑄鋁合金 Si > 12%':'N', '銅、銅合金與鑄銅合金':'N',
    '鈦及鈦合金':'S', '淬硬鋼 < HRC 50':'H'
  };
  const unitOf = row => row.radius.endsWith(' in') ? 'in' : 'mm';
  const scope = (op, unit) => p.rows.filter(row => mill ||
    (rc ? unitOf(row) === unit : row.side === (op === 'reverse' ? '背面圓角' : '正面圓角')));
  const select = (key, label, values, chosen, format = String, any = '') => `<div class="min-size-zero">
    <label for="ed-${key}" class="form-label fw-bold">${esc(label)}</label>
    <select class="form-select" name="${key}" id="ed-${key}">
      ${any ? `<option value="">${esc(any)}</option>` : ''}
      ${[...new Set(values)].map(v => `<option value="${esc(v)}"${String(v) === String(chosen) ? ' selected' : ''}>${esc(format(v))}</option>`).join('')}
    </select></div>`;
  // 工法、圓角面與單位直接並排，沿用既有選項值。背面圓角把同一剖面上下翻轉。
  function operation(op, unit) {
    const images = {front:'chamfering', back:'back-chamfering', sink:'countersink', round:'rounding', reverse:'rounding'};
    const name = rc ? 'unit' : 'op';
    return `<fieldset class="catalog-choices"><legend>${rc?'Radius and offset units':'Operation'}</legend>
      <div>${(rc?['mm','in']:ops).map(value=>`<label>
        <input type="radio" class="btn-check" name="${name}" value="${value}"${(rc?unit:op)===value?' checked':''}>
        ${rc?'':`<img src="../Machining/shared/operation-images/chamfer-${images[value]}.svg" width="64" height="40" alt=""${value==='reverse'?' class="catalog-reverse"':''}>`}
        <span>${esc(rc?(value==='mm'?'Metric (mm)':'Inch (in)'):jobs[value])}</span></label>`).join('')}</div></fieldset>`;
  }
  const link = (url,title) => `<a class="btn primary action-link fw-bold text-wrap" href="${esc(url)}">${esc(title)} →</a>`;
  const table = (label,heads,body) => `<p class="small muted d-md-none">Swipe the table to see all columns.</p>
    <div class="table-responsive" tabindex="0" role="region" aria-label="${esc(label)}">
    <table class="table catalog-table align-middle mb-0"><caption class="visually-hidden">${esc(label)}</caption>
      <thead><tr>${heads.map(h=>`<th scope="col">${esc(h)}</th>`).join('')}</tr></thead><tbody>${body}</tbody>
    </table></div>`;
  const tr = cells => `<tr>${cells.map(v=>`<td>${esc(v)}</td>`).join('')}</tr>`;
  const heading = title => `<div class="d-flex align-items-center gap-3 flex-wrap mb-3">
    <img src="${esc(p.image)}" alt="" class="category-picture" width="64" height="64">
    <div class="text-break"><div class="kicker">${esc(p.name)}</div><h2 class="h4 fw-bold mb-0">${esc(title)}</h2></div></div>`;
  const limits = {
    front:'Check chamfer width and effective diameter separately.',
    back:'Check through-hole clearance, spindle orientation and the entry and exit paths before machining.',
    sink:'Verify the pilot hole, depth and effective diameter for the 90° countersink.',
    round:'Check the nominal radius and tool datum before applying compensation.',
    reverse:'Only 16-30R and 25-40R have back-side dimensions. Verify the bore, part thickness and exit clearance.'
  };
  const panel = 'panel p-3 p-md-4';
  function layout(title) {
    return `<div class="row g-3">
      <div class="col-lg-4"><section class="${panel} detail-setup" id="ed-setup" tabindex="-1">
        <h2 class="h5 fw-bold mb-3">${esc(title)}</h2><form class="d-grid gap-3" novalidate></form>
        <div data-links class="mt-3"></div></section></div>
      <div class="col-lg-8"><section class="${panel} data-panel" data-main id="ed-result" tabindex="-1"></section></div></div>`;
  }
  // p.91 的細頸與標準直柄分開查表，只取刀片對應的每齒進給欄。
  // p.53 的 RC、R 表則採每轉進給。未指明適用的組合不可借用相近料號的切削表。
  function cuts(row) {
    if (mill) {
      const slim = row.mount==='偏置細頸直柄';
      if (!slim && row.mount!=='標準直柄') return null;
      const sheet = p.tables[slim?0:1];
      const prefix = slim ? row.insert : row.insert.slice(4,6);
      const col = sheet.columns.findIndex(s=>s.startsWith(prefix+' fz'));
      if (col<0) return null;
      const max = sheet.note.match(/([\d.／]+) mm/)?.[1].split('／')[col-3];
      return {
        label:'p.91 · '+mount[row.mount], feed:'fz (mm/tooth)', max,
        data:sheet.rows.map(line=>[line[0],line[2],line[col],line.at(-1),line[1].replaceAll('、',', ')])
      };
    }
    return {
      label:'p.53 · '+p.name, feed:'f (mm/rev)',
      data:p.tables[0].rows
    };
  }

  // 型錄的斜線三段值是離散選項，只有破折號表示連續區間。未列或格式不符一律不預填。
  function numbers(text, count) {
    const fields = String(text).split(count === 3 ? '/' : '–').map(value=>value.trim());
    if (fields.length !== count || !fields.every(value=>/^\d+(?:\.\d+)?$/.test(value))) return null;
    const values = fields.map(Number);
    return values.every((v,i)=>Number.isFinite(v) && v>0 && (!i || v>=values[i-1])) ? values : null;
  }
  function calculation(row, op, line) {
    if (mill) {
      if (!Number.isInteger(row.teeth) || row.teeth <= 0) return null;
      const tool = {feedUnit:'fz', teeth:row.teeth};
      if (row.mount === 'Screw-Fit 螺牙刀頭') return {
        ...tool, source:'p.89', manual:true,
        note:'Screw-fit head. Enter the effective diameter, Vc and feed per tooth confirmed for the complete assembly.'
      };
      if (!line?.[3]) return null;
      const vcOptions = numbers(line[1],3), feed = numbers(line[2],2);
      if (!vcOptions || !feed) return null;
      // ØC 查表範圍和初篩傳入的 diameter 都不能當成轉速使用的有效直徑。
      return {...tool, source:'p.91 · '+line[3], vcOptions, vc:[vcOptions[0],vcOptions[2]], feed,
        note:'Enter the confirmed effective diameter for this operation. Use the listed Vc and the feed per tooth for the mounted insert grade.'};
    }
    if (!line) return null;
    const tool = {feedUnit:'f', source:'p.53'};
    if (rc) {
      // 取自所選訂購碼的 X，不能由標稱半徑反推。英制換算只在計算邊界進行一次。
      const match = /^(\d+(?:\.\d+)?) \/ .* (in|mm)$/.exec(row.offsets);
      if (!match || match[2] !== unitOf(row)) return null;
      const inch = match[2] === 'in';
      tool.diameter = Number((2 * Number(match[1]) * (inch ? 25.4 : 1)).toFixed(8));
      if (!Number.isFinite(tool.diameter) || tool.diameter <= 0) return null;
      // 舊版 1-27 的不鏽鋼 f 與銅類 Vc 和現行摘錄不同，待原廠回覆前不預填。
      if (['不鏽鋼','銅、銅合金與鑄銅合金'].includes(line[0])) return {
        ...tool, manual:true, source:'p.53 / 1-27',
        note:'Catalog editions differ for this material. Enter confirmed Vc and feed per revolution. The RC diameter uses d = 2 × X in mm.'
      };
      tool.note = inch ? 'RC rounding uses d = 2 × X after converting X from inches to millimeters. The feed is per revolution.'
        : 'RC rounding uses d = 2 × X. The feed is per revolution.';
    } else {
      // R 型 p.48 的位置尺寸不可直接當有效直徑。背面與四刃刀桿不套用正面單刃參數。
      if (op === 'reverse' || row.teeth !== 1) return {
        ...tool, manual:true, source:'pp.47–48, 53',
        note:'For back rounding or a four-tooth holder, enter confirmed diameter, Vc and feed per revolution. Do not multiply f by the tooth count.'
      };
      tool.note = 'Enter the confirmed effective diameter for front rounding. The R insert uses feed per revolution.';
    }
    const vc = numbers(line[1],2), feed = numbers(line[2],2);
    return vc && feed ? {...tool, vc, feed} : null;
  }

  // 新入口保留原表 row，既有訂購碼則由 op、code、holder 定位。
  // 全部參數必須屬於同一筆資料，避免過時分享網址改選近似的刀桿或加工面。
  const applications = {front:'chamfering',back:'back-chamfering',sink:'countersink',round:'rounding',reverse:'rounding'};
  const sideOf = row => row.side === '背面圓角' ? 'back' : 'front';
  const diameterFits = (x, d) => !d || (mill && Number(d) >= x.diameter[0] && Number(d) <= x.diameter[1]);
  const match = (key, value) => !query.get(key) || (value != null && query.get(key) === String(value));
  const selectionKeys = ['row','holder','code','insert','series','grade','mount','unit','radius','side','op','application','diameter'];
  function resolveSetup() {
    // 失效連結不能把空白或重複的料號當成「未指定」，自動挑選另一支刀具。
    if (selectionKeys.some(key => query.has(key) && (query.getAll(key).length !== 1 || !query.get(key))) ||
        ['material','rcMaterial'].some(key => query.getAll(key).length > 1) ||
        (query.has('rcMaterial') && (!rc || (query.has('material') && query.get('material') !== query.get('rcMaterial'))))) return;
    const d = query.get('diameter');
    const candidates = p.rows.flatMap((x,index) => {
      if (!match('row',index) || !match('holder',x.holder) || !match('code',x.orderCode) ||
          !match('insert',x.insert) || !match('series',x.series) || !match('grade',x.grade) ||
          !match('mount',x.mount) || !diameterFits(x,d)) return [];
      if (!match('unit',rc ? unitOf(x) : r ? 'mm' : null)) return [];
      if (!match('radius',x.radius) && !(r && Number(query.get('radius')) === x.radius)) return [];
      if (!match('side',x.side) && !(r && match('side',sideOf(x)))) return [];
      const op = mill
        ? ops.find(k=>match('op',k) && match('application',applications[k]))
        : r && sideOf(x)==='back' ? 'reverse' : 'round';
      if (!op || !match('op',op) || !match('application',applications[op])) return [];
      return [{row:x, op}];
    });
    // 不帶指定刀具時才使用頁面原有範例，仍必須完整符合其他查詢欄位。
    return candidates.find(({row:x}) => mill ? x.holder.endsWith('-C20') :
      rc ? x.insert === 'N9MT11T3RC10' : x.radius === 2) || candidates[0];
  }

  function details() {
    const initial = resolveSetup();
    let material = query.get('material') || query.get('rcMaterial') || '';
    if (!initial || (material && !cuts(initial.row)?.data.some(line=>line[0]===material))) {
      host.innerHTML = `<section class="${panel}"><h2 class="h5" role="alert">This setup is not listed for the selected operation or material.</h2>
        ${link(finderUrl(p.id,{product:p.id}),'Choose another setup')}</section>`;
      return;
    }
    let {row,op} = initial;
    let example = !selectionKeys.some(key=>query.has(key));
    let diameter = query.get('diameter') || '';
    let manualCode = false;
    // p.53 的牌號必須能在同系列、同半徑、同刀桿找到實際刀片。R1.0 的兩套 X 偏置不可互換。
    function matchingRC(target) {
      const grades = p.tables[0].rows.find(line => line[0] === material)?.[3].split('、') || [];
      return p.rows.filter(x => x.radius === target.radius && x.series === target.series &&
        x.holder === target.holder && grades.includes(x.grade));
    }
    host.innerHTML = layout('Change setup');
    const form = $('form');
    form.onsubmit=e=>e.preventDefault();
    function draw(focus) {
      const unit = rc?unitOf(row):'mm';
      const pool = scope(op,unit);
      const sameR = mill ? pool : pool.filter(x=>x.radius===row.radius);
      const holders = rc?sameR.filter(x=>x.orderCode===row.orderCode):sameR;
      const sheet = cuts(row);
      const grade = rc?row.grade:r?row.insert.split('-').at(-1):'';
      const labels = sheet?.data.map(v=>v[0]) || [];
      const materialName = key => stock[key] || key;
      if (!labels.includes(material)) material='';
      const applicable = sheet?.data.filter(line=>(!material||line[0]===material) &&
        (!grade||line[3].split('、').includes(grade))) || [];
      const config = calculation(row,op,material && applicable.length===1 ? applicable[0] : null);
      const calculator = config && window.Nine9Cutting?.mount;
      form.innerHTML = operation(op,unit) +
        (mill?'':select('radius',r?'Nominal radius (mm)':'Nominal radius',pool.map(x=>x.radius),row.radius)) +
        (rc?select('code','Insert and grade',sameR.map(x=>x.orderCode),row.orderCode,v=>{
          const x=sameR.find(y=>y.orderCode===v);
          return x.insert+' · '+x.grade;
        }):'') +
        select('holder',mill?'Holder or head':'Holder',holders.map(x=>x.holder),row.holder) +
        (sheet?select('stock','Work material',labels,material,materialName,'All listed materials'):'');
      if (sheet) window.Nine9Cutting?.materials?.($('#ed-stock'), [
        {value:'', iso:'', label:'All listed materials'},
        ...labels.map(value=>({value, iso:iso[value] || '', label:materialName(value)}))
      ]);
      if (focus) (form.querySelector('input:checked[name="'+focus+'"]') || form.elements[focus])?.focus({preventScroll:true});
      // 返回初篩時使用分類頁的欄位名稱與原文值。pick_ 還原列表內實際選中的組裝。
      const index = p.rows.indexOf(row);
      const back = {product:p.id, application:applications[op], ['pick_'+p.id]:p.id+':'+index};
      const selected = {row:String(index), op, code:row.orderCode, holder:row.holder};
      if (mill) {
        Object.assign(back,{mount:row.mount,insert:row.insert});
        if (diameter) back.diameter=selected.diameter=diameter;
      } else {
        Object.assign(back,{radius:row.radius,holder:row.holder});
        selected.radius=row.radius;
        if (rc) {
          Object.assign(back,{unit,series:row.series,grade:row.grade});
          Object.assign(selected,{unit,grade:row.grade});
          if (material && sheet.data.some(line=>line[0]===material && line[3].split('、').includes(grade))) {
            back.rcMaterial=material;
          }
        } else back.side=sideOf(row);
      }
      if (material) selected.material=material;
      if (material && !rc) back.material=material;
      $('[data-links]').innerHTML = `<button type="button" class="btn primary w-100" data-jump="${calculator?'ed-calculation':sheet?'ed-cuts':'ed-result'}">${calculator?'View calculation':sheet?'View cutting data':'View specifications'}</button>
        <div class="catalog-links"><a class="action-link" href="${esc(finderUrl(p.id,back))}">Compare similar tools →</a>
        <a class="action-link" href="${esc(detailUrl(p.id,selected))}">Link to this setup</a></div>`;

      const specs = mill ? [['Mount',mount[row.mount]],['Catalog ØC',row.diameter.join('–')+' mm'],['Shank or thread × L (mm)',row.size]]
        : [['Nominal radius',rc?row.radius:row.radius+' mm'],['Grade',grade]];
      if (row.teeth) specs.push(['Mounted teeth (z)',row.teeth]);
      if (diameter) specs.push(['Selected ØC',diameter+' mm']);
      if (!mill) {
        const keys = rc?['X','Y','Z']:op==='reverse'?['E₂','X₂','Y₂','Z₂']:['E','X','Y','Z'];
        const offsets = String(row.offsets || '').replace(/ (mm|in)$/,'').split(' / ');
        keys.forEach((key,i)=>specs.push([key+' ('+unit+')',offsets[i]]));
      }
      const source = mill?'pp.86–91, 109 and 164':rc?'pp.42–45 and 53':'pp.46–48 and 53';
      // 手動輸入切削值的機型不能從一般表格推導出正式推薦。
      const matches = rc && material ? matchingRC(row) : [];
      const pending = !sheet ? 'Confirm the grade for this Screw-Fit head. Page 91 covers straight shanks only.'
        : r && (op==='reverse' || row.teeth!==1) ? 'Confirm grade and cutting conditions for back rounding or four teeth. Page 53 is a general reference.'
        : rc && material && !matches.length ? 'No listed grade matches this radius and holder for the selected material.' : '';
      const alternative = !applicable.length && matches.length===1 && matches[0];
      const recommendation = pending
        ? `<div role="status" class="n9-recommendation is-pending"><span>Pending manufacturer confirmation</span><small>${esc(pending)}</small></div>`
        : alternative ? `<div role="status" class="n9-recommendation"><span>Recommended grade</span>
            <strong>${esc(alternative.grade)}</strong><span>${esc(alternative.insert)} · ${esc(alternative.orderCode)}</span>
            <small>This grade differs from your selection. Confirm the insert below before calculating.</small></div>`
        : !material || !applicable.length ? ''
        : `<div role="status" class="n9-recommendation"><span>Recommended grade</span>
          <strong>${esc(grade||applicable[0][3])}</strong><span>${esc(row.insert)}${rc?' · '+esc(row.orderCode):''}</span>
          <small><span>${esc(materialName(material))}</span> · ${mill?'p.91':'p.53'}</small></div>`;
      $('[data-main]').innerHTML = `${example?'<p class="kicker mb-2">Catalog example</p>':''}${heading(rc ? 'Corner rounding' : jobs[op])}
        <dl class="catalog-identity" aria-live="polite">
          <div><dt>Holder</dt><dd>${esc(row.holder)}</dd></div>
          <div><dt>Insert</dt><dd>${esc(row.insert)}</dd></div>
          <div><dt>${mill?'Tool code':'Insert code'}</dt><dd><button type="button" data-copy-code title="Copy order code"><span class="visually-hidden">Copy order code </span><strong>${esc(row.orderCode)}</strong></button></dd></div>
        </dl>
        ${recommendation}
        ${window.Nine9Sections?.edge(p.id,op,jobs[op],row,diameter) || ''}
        <dl class="row row-cols-2 row-cols-xl-3 g-3 mb-4 catalog-specs">${specs.map(([k,v])=>`<div class="col">
          <dt class="muted small">${esc(k)}</dt><dd class="mb-0 fw-bold text-break">${esc(v)}</dd></div>`).join('')}</dl>
        <h3 class="h5 fw-bold" id="ed-cuts" tabindex="-1">Catalog cutting data</h3>
        <div data-cuts></div>
        ${calculator?'<div id="ed-calculation" class="mt-3" tabindex="-1"></div>':''}
        <p class="pending-note mt-3 mb-0">${esc(limits[op])}
          ${mill?'Use ØC for catalog comparison only. Verify through-hole clearance independently.'
            :rc?'The 1.0 mm inserts have different X offsets. The 45° table on p.53 applies to LA inserts. Confirm RC chamfering conditions separately.'
            :'Confirm the p.48 position labels and setup datum before programming.'}</p>
        <p class="muted mt-3 mb-0">Source · Nine9 Main Catalog V 2025–2026, ${esc(source)}. Setup dimensions from ${esc(row.page)}.</p>
        <button type="button" class="btn link-btn d-lg-none" data-jump="ed-setup">Back to setup</button>`;
      function showCuts() {
        const out = $('[data-cuts]');
        if (!sheet) {
          out.innerHTML = `<p class="pending-note">The straight-shank tables do not specify Screw-Fit conditions. Confirm the head, extension bar and overhang before selecting speed or feed.</p>`;
          return;
        }
        // 開啟網址或手動指定刀片遇到衝突，保留原組合讓使用者決定是否改選。
        const caution = mill
          ? `The three Vc values follow the printed order. The p.90 example conflicts with the feed unit on p.91. Confirm the operating point and effective diameter. Do not extrapolate to face milling.`
          : rc ? 'X is the tool radius offset. The p.53 formula uses d = 2 × X in mm. Inch offsets require conversion before use. The feed is per revolution.'
          : 'These are general R-insert references. Confirm the effective diameter and feed for the chosen side and tooth count. Do not multiply the per-revolution feed by z.';
        out.innerHTML = `<p class="muted">${esc(sheet.label)}${sheet.max?' · Max. chamfer in insert column '+esc(sheet.max)+' mm':''}</p>
          <p class="mb-2" role="status">${applicable.length?`${applicable.length} matching material ${applicable.length===1?'row':'rows'}`:
          'No cutting data for this grade and material. Choose another material or insert grade.'}</p>
          ${alternative?`<button type="button" class="btn link-btn text-wrap" data-ed-alternative><span>Use the matching insert for this radius</span> · ${esc(alternative.grade)} (${esc(alternative.orderCode)})</button>`:''}
          ${!material && applicable.length && window.Nine9Cutting?.mount?'<button type="button" class="btn link-btn mb-2 text-start text-wrap" data-jump="ed-stock">Select a work material to calculate speed and feed.</button>':''}
          ${applicable.length?table('Cutting data',['Work material'+(mill?' / JIS':''),'Vc (m/min)',sheet.feed,'Grade'],
          applicable.map(([name,vc,f,g,jis])=>tr([materialName(name)+(jis?' · '+jis:''),vc,f,grade||g])).join('')):''}
          <p class="mt-3 mb-1">${esc(caution)}</p>`;
        if (alternative) $('[data-ed-alternative]').onclick=()=>{
          example=false;
          manualCode=false;
          row=alternative;
          draw('code');
        };
      }
      showCuts();
      // 換工法、料號或材料都建立新的計算區，避免沿用不同刀體的直徑或前次計算結果。
      if (calculator) window.Nine9Cutting.mount($('#ed-calculation'), config);
      form.onchange=e=>{
        const {name,value}=e.target;
        if (name !== 'stock') example = false;
        if (name==='stock') material=value;
        else if (name==='op') {
          op=value;
          const next=scope(op,unit);
          row=next.find(x=>x.orderCode===row.orderCode&&x.holder===row.holder) ||
            next.find(x=>x.orderCode===row.orderCode) || next[0];
        } else if (name==='unit') row=scope(op,value)[0];
        else if (name==='radius') {
          const options=pool.filter(x=>String(x.radius)===value);
          row=options.find(x=>x.grade===row.grade&&x.holder===row.holder) || options.find(x=>x.grade===row.grade) || options[0];
        } else if (name==='code') {
          manualCode=true;
          const options=sameR.filter(x=>x.orderCode===value);
          row=options.find(x=>x.holder===row.holder)||options[0];
        } else if (name==='holder') row=holders.find(x=>x.holder===value);
        // 手動指定牌號後，須先明確套用建議。其他情況只在同幾何有唯一候選時自動連動。
        if (rc && material && !manualCode && ['stock','radius','unit','holder'].includes(name)) {
          const alternatives = matchingRC(row);
          if (alternatives.length===1 && alternatives[0]!==row) {
            row=alternatives[0];
            example=false;
          }
        }
        if (!diameterFits(row,diameter)) diameter='';
        draw(name);
      };
    }
    draw();
  }
  details();
};
