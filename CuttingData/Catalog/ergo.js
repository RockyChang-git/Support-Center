(() => {
  'use strict';
  // 詳細資料與加工初篩共用這份核對過的型錄記錄。
  window.NINE9_CATALOG_PRODUCTS ||= [];

  /* p110 原表按 ER 規格分欄。延伸型保留獨立型號，避免拿標準型的長度代填。 */
  const ergoPower = [
    ['ER11', '11-51A100', '00-99811-10A06', 10, 2], ['ER11', '11-51A122', '00-99811-12A06', 12, 2],
    ['ER16', '16-51A100', '00-99816-10A06', 10, 2], ['ER16', '16-51A122', '00-99816-12A06', 12, 2],
    ['ER16', '16-51A130', '00-99816-16A06', 16, 3], ['ER16', '16-51A140', '00-99816-20A06', 20, 3],
    ['ER16', '16-51A150', '00-99816-25A06', 25, 4], ['ER16', '16-51A160', '00-99816-32A06', 32, 4],
    ['ER20', '20-51A122', '00-99820-12A06', 12, 2], ['ER20', '20-51A130', '00-99820-16A06', 16, 3],
    ['ER20', '20-51A140', '00-99820-20A06', 20, 3], ['ER20', '20-51A150', '00-99820-25A06', 25, 4],
    ['ER16', '16-51A101', '00-99816-10A06-32L', 10, 2], ['ER16', '16-51A102', '00-99816-10A06-40L', 10, 2],
    ['ER20', '20-51A101', '00-99820-10A06-40L', 10, 2], ['ER20', '20-51A124', '00-99820-12A06-40L', 12, 2]
  ].map(([taper, code, part, diameter, teeth]) => ({
    operation: 'Power Mill 肩銑', taper, code, part, diameter, teeth, source: 'p110'
  }));

  const ergo = {
    id: 'ergo-er', category: 'ergo', name: 'Ergo ER Taper-Shank Cutter', image: '../../img/Ergo.png',
    resource: '../../Products/ErgoER/index.html',
    summary: '依工法與 ER11、ER16、ER20 介面比對一體式刀具料號，並核對站內可對應的切削資料。',
    sources: [
      { label: 'Nine9 Main Catalog V 2025–2026 · p98–113' },
      { label: 'Nine9 原廠 Ergo 應用及 ER 介面對照表', url: 'https://nine9.jic-tools.com.tw/ergo.htm' },
      { label: 'i-Center 選型工具', url: '../../CuttingData/ICenter/index.html' },
      { label: 'Micro Spot Drill 選型工具', url: '../../CuttingData/MicroSpotDrill/index.html' },
      { label: 'X060 雕刻設定', url: '../../CuttingData/X060/index.html' }
    ],
    flow: [
      '選工法與機台 ER 介面，先找型錄中已有的刀體或基本刀柄。',
      '依完整料號核對刀片、長度基準及相應的螺帽、鎖銷。',
      '依各工法查型錄或現有工具，再請原廠確認切削表是否適用所選 ER 組裝。'
    ],
    fields: [
      { key: 'operation', label: '工法／系列' }, { key: 'taper', label: 'ER 介面', options: ['ER11', 'ER16', 'ER20'] },
      { key: 'diameter', label: 'Power Mill 刀徑 D', unit: 'mm', type: 'number' }
    ],
    columns: [
      { key: 'operation', label: '工法／系列' }, { key: 'taper', label: 'ER 介面' },
      { key: 'code', label: '訂購代碼' }, { key: 'part', label: '刀體／基本刀柄' },
      { key: 'diameter', label: 'D (mm)' }, { key: 'teeth', label: '刃數' }, { key: 'source', label: '型錄' }
    ],
    rows: [
      { operation: 'i-Center 中心孔／點鑽沉頭', taper: 'ER16', code: '16-801003', part: '00-99816-IC10BH', source: 'p103–104' },
      { operation: 'X060 微點鑽／雕刻／去毛邊', taper: 'ER16', code: '16-69X004', part: '00-99816-X060', source: 'p106–107' },
      { operation: '多功能點鑽／倒角', taper: 'ER16', code: '16-692005', part: '00-99816-V060', source: 'p108' },
      { operation: '多功能點鑽／倒角', taper: 'ER16', code: '16-603004', part: '00-99816-610', source: 'p108' },
      { operation: '多功能點鑽／倒角', taper: 'ER16', code: '16-604010', part: '00-99816-614', source: 'p108' },
      { operation: '45° Chamfer Mill', taper: 'ER16', code: '16-701003', part: '00-99816-C10', teeth: 2, source: 'p109' },
      ...ergoPower
    ],
    tables: [{
      title: 'Power Mill 組裝所列螺帽與高強度鎖銷 · p111',
      columns: ['介面', '螺帽螺牙', '組件料號', '鎖銷料號'],
      rows: [
        ['ER11', 'M13 × P0.75', '00-99811-M13S', 'NS-40019'], ['ER16', 'M19 × P1.0', '00-99816-M19S', 'NS-50025'],
        ['ER16', 'M22 × P1.5', '00-99816-M22S', 'NS-50028'], ['ER20', 'M24 × P1.0', '00-99820-M24S', 'NS-60033'],
        ['ER20', 'M25 × P1.5', '00-99820-M25S', 'NS-60033']
      ],
      note: 'ER 號徑相同時仍須依機台的實際螺帽牙規選用。鎖付扭力請依原廠裝配說明確認。'
    }, {
      title: 'Ergo Power Mill 材料切削表選錄 · p111',
      columns: ['材料', 'Vc (m/min)', 'fz (mm/tooth)', '圖 1 Ap (mm)', '圖 2 Ap (mm)', '圖 2 Ae (mm)', '表列牌號'],
      rows: [
        ['碳鋼', '80–150', '0.03–0.07', '1.5', '3', '1', 'NC2033、NC2032'],
        ['高合金鋼', '60–120', '0.02–0.06', '1.0', '2.5', '1', 'NC2033、NC2032'],
        ['不鏽鋼', '60–120', '0.01–0.05', '0.5', '2.0', '1', 'NC9031、NC2033'],
        ['非鐵金屬', '200–500', '0.02–0.07', '2.0', '4.0', '2', 'NC9031、NC2032']
      ],
      note: '選錄原表中有完整資料的列。低合金鋼使用同表合併欄位，待確認適用條件後才會獨立帶入。'
    }],
    notes: [
      '使用總型錄 p98–113 的 Ergo 章節。現有個別研究資料夾的 p68–83 為雕刻章節。',
      'D 欄只用於 Ergo Power Mill，其餘刀具依代碼及工法選型。',
      '現有工具連結用於查工法。樣板不將一般刀桿的伸出、扭力或轉速上限套到 Ergo 組裝。'
    ]
  };

  window.NINE9_CATALOG_PRODUCTS.push(ergo);
})();
