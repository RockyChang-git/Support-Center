/* 去毛邊型錄。刀片尺寸與刀桿合併欄位以主型錄原頁核對，頁碼採型錄印刷頁碼。 */
(() => {
  window.NINE9_CATALOG_PRODUCTS ||= [];
  const ncInserts = [
    ['60°', '3 刃', 'NC2032', '01X611', 'X060A60T3-NC2032', 'TiAlN', '2.8', [0.1, 0.9]],
    ['60°', '3 刃', 'XP9001', '01X612', 'X060A60T3-XP9001', '無鍍層', '2.8', [0.1, 0.9]],
    ['90°', '3 刃', 'NC2032', '01X911', 'X060A90T3-NC2032', 'TiAlN', '2.8', [0.1, 0.9]],
    ['90°', '3 刃', 'XP9001', '01X912', 'X060A90T3-XP9001', '無鍍層', '2.8', [0.1, 0.9]],
    ['60°', '6 刃', 'NC2032', '01X601', 'X060A60T6-NC2032', 'TiAlN', '2.0', [0.1, 1.8]],
    ['90°', '6 刃', 'NC2032', '01X901', 'X060A90T6-NC2032', 'TiAlN', '2.0', [0.5, 1.5]],
  ].map(([angle, flutes, grade, code, insert, coating, thickness, depth]) => ({
    angle, flutes, grade, code, insert, coating, thickness, depth, source: 'p.85'
  }));

  const mccInserts = [
    ['60°', 'CR05', '05010', '01R2103', '01R2104', '5.0', '0.35', '0.45', '2.00', '0.40', [4.2, 4.8]],
    ['60°', 'CR07', '06810', '01R2301', '01R2302', '6.8', '0.40', '0.50', '2.35', '0.50', [5.6, 6.6]],
    ['60°', 'CR10', '08510', '01R2601', '01R2602', '8.5', '0.49', '0.59', '3.60', '0.65', [7.2, 8.3]],
    ['60°', 'CR10', '10010', '01R2603', '01R2604', '10.0', '0.90', '1.00', '3.60', '1.20', [7.6, 9.8]],
    ['90°', 'CR05', '05060', '01R4101', '01R4102', '5.0', '0.60', '1.20', '2.00', '0.4', [4.2, 4.8]],
    ['90°', 'CR07', '07020', '01R4301', '01R4302', '7.0', '1.00', '1.20', '2.35', '0.7', [5.6, 6.8]],
    ['90°', 'CR10', '10010', '01R4601', '01R4602', '10.0', '1.45', '1.55', '3.60', '1.2', [7.6, 9.8]],
  ].flatMap(([angle, holder, size, coated, uncoated, diameter, length1, length2, thickness, chamfer, hole]) => {
    const series = `R0${angle.slice(0, 2)}${holder.slice(2)}-${size}`;
    return [
      { code: coated, insert: `${series}-32`, coating: 'TiAlN', grade: 'NC2032' },
      { code: uncoated, insert: `${series}-00`, coating: '無鍍層', grade: 'XP9000' },
    ].map(item => ({ ...item, angle, holder, diameter, length1, length2, thickness, chamfer, hole, source: 'p.94' }));
  });

  window.NINE9_CATALOG_PRODUCTS.push({
    id: 'nc-deburring',
    category: 'deburring',
    name: 'NC Deburring',
    summary: '小孔去毛邊與倒角。依 60°／90°、3 刃／6 刃、牌號及型錄 T 尺寸篩選 X060A 刀片，再核對 X060 刀桿。',
    image: '../../img/deburring.png',
    resource: '../../Products/NCDeburring/index.html',
    sources: [{ label: 'Nine9 Main Catalog V 2025–2026，pp.84–85（應用、型號及切削資料）' }],
    flow: [
      '記錄材料、硬度、孔徑、刀具進入方向，以及圖面指定的倒角尺寸。',
      '選擇 60° 或 90°；依輪廓與型錄 T 尺寸比對 3 刃或 6 刃刀片。',
      '以 X060 刀桿表核對柄徑與全長，再依材料欄查閱型錄轉速及每刃進給範圍。',
      '提交圖面並確認有效切削直徑、干涉邊界與孔周路徑，再補齊進給及機台設定。',
    ],
    fields: [
      { key: 'angle', label: '刀片角度' },
      { key: 'flutes', label: '刃數' },
      { key: 'grade', label: '刀片牌號' },
      { key: 'depth', label: '型錄深度 T', unit: 'mm', type: 'range' },
    ],
    columns: [
      { key: 'insert', label: '刀片料號' }, { key: 'code', label: '訂購碼' },
      { key: 'angle', label: '刀片角度' }, { key: 'flutes', label: '刃數' },
      { key: 'grade', label: '牌號' }, { key: 'coating', label: '鍍層' },
      { key: 'thickness', label: 'S（mm）' }, { key: 'depth', label: 'Tmin.–Tmax.（mm）' },
      { key: 'source', label: '型錄' },
    ],
    rows: ncInserts,
    tables: [
      {
        title: 'X060 刀桿（p.85）',
        columns: ['訂購碼', '刀桿料號', '柄材', '柄徑 Ød（mm）', '全長 L（mm）'],
        rows: [
          ['69X001', '00-99619-X060-06', '鋼', '6', '40'],
          ['69X002', '00-99619-X060-06L', '碳化鎢', '6', '60'],
          ['69X003', '00-99619-X060-06LS', '鋼', '6', '60'],
          ['69X004', '00-99619-X060-06XL', '碳化鎢', '6', '100'],
          ['69X005', '00-99619-X060-08', '鋼', '8', '60'],
        ],
        note: '共用 NS-22044 螺絲（0.9 Nm）與 NK-T7 扳手。型錄全長 L 不能直接當成可達深度。',
      },
      {
        title: '入門套組（p.85）',
        columns: ['訂購碼', '套組料號', '含刀片（各 2 片）', '含刀桿（各 1 支）'],
        rows: [
          ['69X202-X601', '00-99619-X060-DB60-02K-32', 'X060A60T6-NC2032', '00-99619-X060-06L'],
          ['69X202-X901', '00-99619-X060-DB90-02K-32', 'X060A90T6-NC2032', '00-99619-X060-06L'],
        ],
        note: '套組另含 T7 扳手。',
      },
      {
        title: '材料切削參考表（p.85）',
        columns: ['工件材料', 'S（rpm）', '每刃進給 fz（mm/tooth）', '牌號'],
        rows: [
          ['P 碳鋼', '8,000–40,000', '0.005–0.05', 'NC2032'],
          ['P 合金鋼', '6,000–35,000', '0.005–0.04', 'NC2032'],
          ['M 不鏽鋼', '6,000–25,000', '0.005–0.03', 'NC2032'],
          ['K 鑄鐵', '6,000–35,000', '0.005–0.03', 'NC2032'],
          ['N 非鐵金屬', '8,000–40,000', '0.005–0.05', 'XP9001'],
        ],
        note: '來源欄以 S（rpm）表示，保留原單位與範圍供查表。NC2032 的鋼材適用說明為 HRC < 40。',
      },
    ],
    notes: [
      '型錄 60°／90°是刀片夾角。篩選以型錄 T 尺寸為準，尚待確認如何從工件的 C 尺寸及孔徑換算。',
      '型錄列出 3 刃刀片有兩個可換刃端、6 刃只有一個可用刃端。查進給時使用當次參與切削的刃數。',
      '非鐵金屬的切削表對應 XP9001，p.85 只列 3 刃型號。',
    ],
  }, {
    id: 'mcc-deburring',
    category: 'deburring',
    name: 'MCC Deburring Mill',
    summary: '60°／90°六刃刀片，用於前後緣去毛邊。依 0.1C 孔徑、角度、刀桿座與牌號初篩，再核對進刀路徑和零件背面空間。',
    image: '../../img/deburring.png',
    resource: '../../Products/MCCDeburring/index.html',
    sources: [{ label: 'Nine9 Main Catalog V 2025–2026，pp.92–94、96–97（工法、刀片、刀桿與切削資料）' }],
    flow: [
      '選擇前倒角、背倒角或兩面加工，並記錄孔徑、倒角 C、工件厚度與進退刀空間。',
      '依角度與牌號篩刀。若工件是型錄標示的 0.1C 條件，可再用品號表的孔徑範圍初篩。',
      '用同一 CR05／CR07／CR10 刀座核對刀桿，檢查頸徑、L1 和總長。',
      '依材料查閱 60°／90°去毛邊表。背面路徑、有效直徑及補正先由原廠提供範例。',
    ],
    fields: [
      { key: 'angle', label: '刀片角度' },
      { key: 'holder', label: '刀桿座' },
      { key: 'grade', label: '刀片牌號' },
      { key: 'hole', label: '0.1C 條件的孔徑', unit: 'mm', type: 'range' },
    ],
    columns: [
      { key: 'insert', label: '刀片料號' }, { key: 'code', label: '訂購碼' },
      { key: 'angle', label: '刀片角度' }, { key: 'holder', label: '刀桿座' },
      { key: 'grade', label: '牌號' }, { key: 'diameter', label: 'ØD（mm）' },
      { key: 'length1', label: 'L1（mm）' }, { key: 'length2', label: 'L2（mm）' },
      { key: 'thickness', label: 'S（mm）' }, { key: 'chamfer', label: 'C（mm）' },
      { key: 'hole', label: '0.1C 孔徑（mm）' }, { key: 'source', label: '型錄' },
    ],
    rows: mccInserts,
    tables: [
      {
        title: '刀桿與刀座（p.96）',
        columns: ['刀桿座', '訂購碼', '刀桿料號', '柄材', '柄徑 Ød（mm）', '頸徑 Ød1（mm）', 'L1（mm）', 'L2（mm）', 'L（mm）'],
        rows: [
          ['CR05', '70R104', '00-99626-CR05-06-039', '鋼', '6', '3.5', '4', '33', '39'],
          ['CR05', '70R105', '00-99626-CR05-06-045', '鋼', '6', '3.5', '10', '33', '45'],
          ['CR05', '70R103', '00-99626-CR05-08-076', '鋼', '8', '3.5', '10', '60', '74'],
          ['CR05', '70R101', '00-99626-CR05-05-043', '鋼', '5', '3.5', '16', '24', '41'],
          ['CR05', '70R106', '00-99626-CR05-06-051', '鋼', '6', '3.5', '16', '33', '51'],
          ['CR05', '70R107', '00-99626-CR05-06-051W', '碳化鎢', '6', '3.5', '16', '33', '51'],
          ['CR07', '70R304', '00-99626-CR07-06-041', '鋼', '6', '5.0', '6', '33', '41'],
          ['CR07', '70R303', '00-99626-CR07-08-078', '鋼', '8', '5.0', '13', '60', '75'],
          ['CR07', '70R305', '00-99626-CR07-06-049', '鋼', '6', '5.0', '14', '33', '49'],
          ['CR07', '70R301', '00-99626-CR07-06-052', '鋼', '6', '5.0', '21', '27', '49'],
          ['CR07', '70R306', '00-99626-CR07-06-057', '鋼', '6', '5.0', '22', '33', '57'],
          ['CR07', '70R307', '00-99626-CR07-06-057W', '碳化鎢', '6', '5.0', '22', '33', '57'],
          ['CR10', '70R604', '00-99626-CR10-08-049', '鋼', '8', '6.8', '7', '40', '49'],
          ['CR10', '70R603', '00-99626-CR10-08-082', '鋼', '8', '6.8', '16', '60', '78'],
          ['CR10', '70R605', '00-99626-CR10-08-059', '鋼', '8', '6.8', '17', '40', '59'],
          ['CR10', '70R606', '00-99626-CR10-08-069', '鋼', '8', '6.8', '27', '40', '69'],
          ['CR10', '70R607', '00-99626-CR10-08-084W', '碳化鎢', '8', '6.8', '27', '55', '84'],
        ],
        note: 'CR05：NS-20045／0.6 Nm／NK-T6；CR07：NS-25060／0.9 Nm／NK-T7；CR10：NS-35080／2.5 Nm／NK-T15。L 依型錄欄值填列，有些料號尾碼與 L 不同。',
      },
      {
        title: '套組例（p.96）',
        columns: ['套組料號', '刀片料號', '刀桿料號'],
        rows: [
          ['00-99626-R106-4101', 'R09005-05060-32', '00-99626-CR05-06-051'],
          ['00-99626-R306-4301', 'R09007-07020-32', '00-99626-CR07-06-057'],
          ['00-99626-R606-4601', 'R09010-10010-32', '00-99626-CR10-08-069'],
        ],
        note: '型錄列出可詢單的範例組合。',
      },
      {
        title: '60°／90°去毛邊切削參考表（p.97）',
        columns: ['工件材料', 'Vc（m/min）', '每刃進給 fz（mm/tooth）', '牌號'],
        rows: [
          ['P 碳鋼', '80–250', '0.005–0.12', 'NC2032'],
          ['P 合金鋼', '60–200', '0.005–0.10', 'NC2032'],
          ['M 不鏽鋼', '40–120', '0.005–0.10', 'NC2032'],
          ['K 鑄鐵', '60–180', '0.005–0.10', 'NC2032'],
          ['N 非鐵金屬', '100–500', '0.005–0.15', 'XP9000'],
          ['H 淬硬鋼（HRC < 60）', '30–80', '0.005–0.05', 'NC2032'],
        ],
        note: 'p.97 同頁有 55°／60°銑牙表，去毛邊依上方 60°／90°去毛邊區查表。',
      },
    ],
    notes: [
      '所有此表刀片都是 6 刃。60° R060 刀片在型錄也有銑牙用途；此處採 p.94 去毛邊尺寸與 p.97 去毛邊切削表。',
      '孔徑欄依 p.94 的 0.1C 圖示；型錄另列穿孔間隙圖及其他 C 尺寸的實切案例，這些條件須分別判讀。',
      'C、L1、L2、S 與 ØD 保留 p.94 的圖面欄名。正式搭配選型要再確認工件厚度、進退刀干涉及目標 C。',
    ]
  });

  // 初篩與詳細查表共用同一份型錄列。選型條件來自表單或網址，料號與名稱不隨顯示語言改變。
  const isNC = p => p.id === 'nc-deburring';
  const families = window.NINE9_CATALOG_PRODUCTS.filter(p => isNC(p) || p.id === 'mcc-deburring');
  const names = new Map([
    ['P 碳鋼', 'Carbon steel'], ['P 合金鋼', 'Alloy steel'], ['M 不鏽鋼', 'Stainless steel'],
    ['K 鑄鐵', 'Cast iron'], ['N 非鐵金屬', 'Non-ferrous metals'], ['H 淬硬鋼（HRC < 60）', 'Hardened steel (HRC < 60)']
  ]);
  const materials = p => p.tables.find(t => t.title.includes('切削參考表')).rows;
  // 保留兩種 P 類材料各自的查詢碼，並以該系列的原表列決定牌號。
  const materialId = name => names.get(name)?.split(' (')[0].toLowerCase().replaceAll(' ', '-');
  const materialOptions = [...new Set(families.flatMap(p => materials(p).map(r => r[0])))]
    .filter(k => names.has(k)).map(k => [materialId(k), k[0] + ' · ' + names.get(k)]);
  const materialRow = (p, state) => materials(p).find(r => materialId(r[0]) === state.material);
  const fluteCount = r => r.flutes ? r.flutes.split(' ')[0] : '6';
  const between = (value, [low, high]) => Number(value) >= low && Number(value) <= high;
  const sideOf = state => state.side || 'front';
  // 只有正面 0.1C 可用 MCC 的孔徑表，含兩端點。NC 深度 T 與工件 C 無換算關係。
  const useHole = state => sideOf(state) === 'front' && Number(state.c) === 0.1 && Boolean(state.hole);
  function filterRows(p, state) {
    const material = materialRow(p, state);
    if ((isNC(p) && sideOf(state) !== 'front') || (state.material && !material)) return [];
    return p.rows.filter(r => (!state.angle || r.angle === state.angle + '°') &&
      (!state.grade || r.grade === state.grade) && (!material || r.grade === material[3]) &&
      (isNC(p) ? (!state.flutes || fluteCount(r) === state.flutes) && (!state.t || between(state.t, r.depth))
        : (!state.seat || r.holder === state.seat) && (!useHole(state) || between(state.hole, r.hole))));
  }
  // MCC 的刀桿表首欄為刀座，統一回傳以訂購碼起首的欄位，NC 直接對應所有 X060 刀桿。
  function holderRows(p, r) {
    return p.tables[0].rows.filter(a => isNC(p) || a[0] === r.holder).map(a => a.slice(isNC(p) ? 0 : 1));
  }
  // 正式表的 S 以逗點分千位，fz 為小數。單位或範圍格式改變時停止換算，保留原表供核對。
  function range(text) {
    const values = String(text).split('–');
    if (values.length !== 2 || values.some(v => !/^(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d+)?$/.test(v))) return null;
    const limits = values.map(v => Number(v.replaceAll(',', '')));
    return limits.every(v => Number.isFinite(v) && v > 0) && limits[0] <= limits[1] ? limits : null;
  }
  // 僅接受本系列、同一個材料與牌號的正式列。NC 用原表轉速，MCC 的刀片 ØD 不帶入有效切削直徑。
  function conversionSetup(p, state, insert) {
    if (!families.includes(p) || !state.material || !filterRows(p, state).includes(insert)) return null;
    const nc = isNC(p);
    const table = p.tables.find(t => t.title.includes('切削參考表'));
    if (table.columns[1] !== (nc ? 'S（rpm）' : 'Vc（m/min）') ||
        table.columns[2] !== '每刃進給 fz（mm/tooth）') return null;
    const row = materialRow(p, state);
    // 三刃刀片的兩個可換刃端不能相加。MCC 全部型號為六刃。
    const teeth = nc ? Number(insert.flutes?.split(' ')[0]) : Number(fluteCount(insert));
    const speed = range(row[1]), feed = range(row[2]);
    if (!speed || !feed || ![3, 6].includes(teeth)) return null;
    return {
      teeth, feedUnit: 'fz', feed, [nc ? 'rpm' : 'vc']: speed,
      source: nc ? 'p. 85' : 'p. 97',
      note: nc
        ? 'Use spindle speed S directly. Feed excludes circular interpolation compensation.'
        : 'Confirm the effective cutting diameter for this edge. Insert ØD and hole Ø cannot replace it. Feed excludes circular interpolation compensation.'
    };
  }
  function params(p, state, row, holder) {
    const keys = ['side', 'angle', 'material', 'hole', 'c', 'grade', ...(isNC(p) ? ['t', 'flutes'] : ['seat'])];
    const out = Object.fromEntries(keys.filter(k => state[k]).map(k => [k, state[k]]));
    if (row) out.insert = row.code;
    if (holder) out.holder = holder;
    return out;
  }
  // 初篩與詳頁的示範條件須同步，背面範例的孔徑及 C 僅供核對圖面。
  const examples = [
    ['fine', 'NC · T 0.5', { side: 'front', angle: '90', material: 'non-ferrous-metals', t: '0.5', flutes: '3' }],
    ['edge', 'MCC · 0.1C', { side: 'front', angle: '90', material: 'stainless-steel', hole: '6.8', c: '0.1', seat: 'CR07' }],
    ['rear', 'MCC · Back C0.7', { side: 'back', angle: '90', material: 'stainless-steel', hole: '8.8', c: '0.7', seat: 'CR07' }]
  ];
  window.NINE9_DEBURRING = { isNC, materialOptions, filterRows, fluteCount, holderRows, params, useHole, materialRow, conversionSetup, examples };
})();
