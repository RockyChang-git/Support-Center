(() => {
  'use strict';
  // 詳細資料與加工初篩共用這份核對過的型錄記錄。
  window.NINE9_CATALOG_PRODUCTS ||= [];

  const image = '../../img/chamfering.png';
  const catalog = (pages) => `Nine9 Main Catalog V 2025–2026 ${pages}`;

  // ØCmin／ØCmax 保留型錄符號。使用者可比對直徑，但不從這個區間推算背面穿孔能力。
  const chamferHolders = [
    ['偏置細頸直柄', 'C02', '701003', 6.8, 8.8, 'Ø10 × 80', 1, 'N9GX04T002', '88'],
    ['偏置細頸直柄', 'C04', '701004', 8.5, 10.8, 'Ø12 × 100', 1, 'N9GX04T002', '88'],
    ['偏置細頸直柄', 'C06', '701005', 10.26, 13.2, 'Ø12 × 100', 1, 'N9GX04T002', '88'],
    ['標準直柄', 'C10', '701001', 7, 11, 'Ø10 × 60', 2, 'N9GX04T002', '89'],
    ['標準直柄', 'C20', '701002', 11, 16, 'Ø12 × 100', 4, 'N9GX04T002', '89'],
    ['標準直柄', 'C30', '703001', 15, 21, 'Ø16 × 120', 4, 'N9GX060204', '89'],
    ['標準直柄', 'C40', '703002', 19, 25, 'Ø20 × 130', 4, 'N9GX060204', '89'],
    ['標準直柄', 'C50', '705001', 22, 32, 'Ø20 × 130', 4, 'N9GX090308', '89'],
    ['標準直柄', 'C52', '705002', 22, 32, 'Ø25 × 180', 4, 'N9GX090308', '89'],
    ['Screw-Fit 螺牙刀頭', 'CM16-M05', '721101', 11, 16, 'M5 × L15', 3, 'N9GX04T002', '89'],
    ['Screw-Fit 螺牙刀頭', 'CM20-M06', '721201', 15, 20, 'M6 × L16', 4, 'N9GX04T002', '89'],
    ['Screw-Fit 螺牙刀頭', 'CM23-M08', '723301', 19, 23.5, 'M8 × L19', 4, 'N9GX04T002', '89'],
    ['Screw-Fit 螺牙刀頭', 'CM29-M10', '723401', 23, 29, 'M10 × L17', 4, 'N9GX060204', '89']
  ].map(([mount, holder, orderCode, min, max, size, teeth, insert, page]) => ({
    mount, holder: `00-99616-${holder}`, orderCode, diameter: [min, max], size, teeth, insert, page: `p.${page}`
  }));

  const chamferSlimCutting = [
    ['低碳鋼 C < 0.3%', 'SS400', '60 / 80 / 120', '0.02–0.07', 'NC9071'],
    ['碳鋼 C > 0.3%', 'S50C、P5', '60 / 80 / 120', '0.02–0.07', 'NC2032'],
    ['低合金鋼 C < 0.3%', 'SCM420', '60 / 80 / 120', '0.01–0.04', 'NC9071'],
    ['高合金鋼', 'SKD11', '60 / 80 / 120', '0.02–0.07', 'NC2032'],
    ['不鏽鋼', 'SUS304', '30 / 60 / 100', '0.01–0.04', 'NC9071'],
    ['鑄鐵', 'FC25', '60 / 80 / 120', '0.02–0.06', 'NC2032'],
    ['非鐵金屬', 'A6061', '80 / 100 / 150', '0.03–0.10', 'NC9071']
  ];

  const chamferStandardCutting = [
    ['低碳鋼 C < 0.3%', 'SS400', '150 / 250 / 350', '0.06–0.12', '0.10–0.25', '0.10–0.25', 'NC9071'],
    ['碳鋼 C > 0.3%', 'S50C、P5', '200 / 300 / 400', '0.06–0.10', '0.10–0.20', '0.10–0.25', 'NC2032'],
    ['低合金鋼 C < 0.3%', 'SCM420', '180 / 240 / 260', '0.06–0.10', '0.10–0.20', '0.10–0.20', 'NC9071'],
    ['高合金鋼', 'SKD11', '120 / 150 / 200', '0.06–0.10', '0.10–0.15', '0.10–0.15', 'NC2032'],
    ['不鏽鋼', 'SUS304', '120 / 150 / 180', '0.06–0.10', '0.06–0.15', '0.10–0.20', 'NC9071'],
    ['鑄鐵', 'FC25', '120 / 150 / 180', '0.06–0.10', '0.10–0.15', '0.10–0.20', 'NC2032'],
    ['非鐵金屬', 'A6061', '200 / 400 / 600', '0.06–0.15', '0.10–0.25', '0.10–0.25', 'NC9071'],
    ['淬硬鋼 < HRC 50', 'SKD61', '80 / 90 / 100', '0.06–0.10', '0.06–0.12', '0.10–0.15', 'NC2032']
  ];

  // 公制與英制依原表獨立列示。每筆訂購碼與相容刀桿均可回溯型錄頁碼。
  const rcFamilies = [
    {
      series: 'N9MT05T1RC',
      page: '43',
      grades: ['NC2071', 'NC9036'],
      holders: ['00-99616-06-6', '00-99616-06-5', '00-99616-06-6L'],
      radii: [
        ['0.5', '05', '011203', '011206', '1.25 / 0.75 / 1.25'],
        ['0.75', '075', '011204', '011207', '1.50 / 0.75 / 1.50'],
        ['1.0', '10', '011205', '011208', '1.75 / 0.75 / 1.75']
      ]
    },
    {
      series: 'N9MT11T3RC',
      page: '44',
      grades: ['NC40', 'NC9036'],
      holders: ['00-99616-14-12', '00-99616-14', '00-99616-14-1/2', '00-99616-14-5/8'],
      radii: [
        ['1.0', '10', '014209', '014224', '2.75 / 1.50 / 2.50'],
        ['1.5', '15', '014210', '014225', '3.25 / 1.50 / 3.00'],
        ['2.0', '20', '014211', '014226', '3.75 / 1.50 / 3.50'],
        ['2.5', '25', '014212', '014227', '4.25 / 1.50 / 4.00'],
        ['3.0', '30', '014213', '014228', '4.75 / 1.40 / 4.40'],
        ['1/64', '1/64', '014214', '014229', '0.086 / 0.059 / 0.0747'],
        ['1/32', '1/32', '014215', '014230', '0.101 / 0.059 / 0.090'],
        ['1/16', '1/16', '014216', '014231', '0.133 / 0.059 / 0.122'],
        ['3/32', '3/32', '014217', '014232', '0.164 / 0.059 / 0.153'],
        ['1/8', ' 1/8', '014218', '014233', '0.199 / 0.055 / 0.180']
      ]
    },
    {
      series: 'N9MT1704RC',
      page: '45',
      grades: ['NC2071', 'NC9036'],
      holders: ['00-99616-22', '00-99616-22-25'],
      radii: [
        ['4.0', '40', '016202', '016208', '6.15 / 2 / 6'],
        ['5.0', '50', '016203', '016209', '7.1 / 2 / 7'],
        ['6.0', '60', '016204', '016210', '8.1 / 2 / 8']
      ]
    },
    {
      series: 'N9MT2506RC',
      page: '45',
      grades: ['NC2033', 'XP9000'],
      holders: ['00-99616-32-25', '00-99616-32-1'],
      radii: [
        ['7.0', '70', '018203', '018204', '9.5 / 3 / 10'],
        ['8.0', '80', '018205', '018206', '10.5 / 3 / 11'],
        ['9.0', '90', '018207', '018208', '11.5 / 3 / 12'],
        ['10.0', '100', '018209', '018210', '12.5 / 3 / 13'],
        ['5/16', '5/16', '018213', '018214', '0.411 / 0.118 / 0.430'],
        ['3/8', '3/8', '018211', '018212', '0.474 / 0.118 / 0.493']
      ]
    }
  ];

  const rcSetups = rcFamilies.flatMap(({ series, page, grades, holders, radii }) => radii.flatMap(
    ([nominalRadius, suffix, firstCode, secondCode, offsets]) => {
      const unit = nominalRadius.includes('/') ? 'in' : 'mm';
      return [firstCode, secondCode].flatMap((orderCode, index) => holders.map(holder => ({
        series, radius: `${nominalRadius} ${unit}`, orderCode, grade: grades[index], holder,
        insert: `${series}${suffix}`, offsets: `${offsets} ${unit}`, page: `p.${page}`
      })));
    }
  ));

  const rcCutting = [
    ['碳鋼', '150–320', '0.05–0.10', 'NC40、NC2071、NC2033'],
    ['合金鋼', '100–250', '0.05–0.10', 'NC40、NC2071、NC2033'],
    ['高合金鋼', '80–150', '0.04–0.08', 'NC40、NC2071、NC2033'],
    ['不鏽鋼', '65–125', '0.03–0.08', 'NC9036'],
    ['鑄鐵', '150–250', '0.05–0.10', 'NC40、NC2071、NC2033'],
    ['鋁及鋁合金 Si < 12%', '150–320', '0.05–0.10', 'NC9036、XP9000'],
    ['鑄鋁合金 Si > 12%', '100–300', '0.05–0.10', 'NC9036、XP9000'],
    ['銅、銅合金與鑄銅合金', '150–250', '0.05–0.10', 'NC9036、XP9000'],
    ['鈦及鈦合金', '40–80', '0.03–0.08', 'NC9036'],
    ['淬硬鋼 < HRC 50', '30–60', '0.03–0.08', 'NC2033']
  ];

  // p.48 給定正／背面的原始尺寸。25R 背面四欄為破折號，樣板不產生該組合。
  const rHolderTypes = ['16-25R', '16-30R', '25-40R'];
  const rOffsetsByRadius = [
    [1, '10', '014404', ['8.25 / 9.25 / 3.25 / 4.25', '10.75 / 11.75 / 3.25 / 4.25', '15.75 / 16.75 / 3.25 / 4.25'], ['10.75 / 11.75 / 11.65 / 10.65', '15.75 / 16.75 / 11.65 / 10.65']],
    [1.5, '15', '014405', ['8 / 9.5 / 3 / 4.5', '10.5 / 12 / 3 / 4.5', '15.5 / 17 / 3 / 4.5'], ['10.5 / 12 / 11.9 / 10.4', '15.5 / 17 / 11.9 / 10.4']],
    [2, '20', '014406', ['7.75 / 9.75 / 2.75 / 4.75', '10.25 / 12.25 / 2.75 / 4.75', '15.25 / 17.25 / 2.75 / 4.75'], ['10.25 / 12.25 / 12.15 / 10.15', '15.25 / 17.25 / 12.15 / 10.15']],
    [2.5, '25', '014407', ['7.5 / 10 / 2.5 / 5', '10 / 12.5 / 2.5 / 5', '15 / 17.5 / 2.5 / 5'], ['10 / 12.5 / 12.4 / 9.9', '15 / 17.5 / 12.4 / 9.9']],
    [3, '30', '014408', ['7.25 / 10.25 / 2.25 / 5.25', '9.75 / 12.75 / 2.25 / 5.25', '14.75 / 17.75 / 2.25 / 5.25'], ['9.75 / 12.75 / 12.65 / 9.65', '14.75 / 17.75 / 12.65 / 9.65']]
  ];

  const rSetups = rOffsetsByRadius.flatMap(([radius, suffix, orderCode, front, back]) => {
    const toRow = (side, offsets, index) => ({
      side, radius, offsets, orderCode, holder: `00-99616-${rHolderTypes[index]}`,
      insert: `N9MT11T3R${suffix}-NC2071`, teeth: index === 2 ? 4 : 1, page: 'p.47–48'
    });
    return [
      ...front.map((offsets, index) => toRow('正面圓角', offsets, index)),
      ...back.map((offsets, index) => toRow('背面圓角', offsets, index + 1))
    ];
  });

  const radiusCuttingColumns = ['工件材料', 'Vc（m/min）', 'f（mm/rev）', '刀片牌號'];

  window.NINE9_CATALOG_PRODUCTS.push({
    id: 'chamfer-mill',
    category: 'chamfering',
    name: 'Chamfer Mill',
    summary: '45° 正背倒角與 90° 沉頭的可轉位銑刀。依刀體安裝方式與型錄直徑比較 N9GX 刀片組合。',
    image,
    resource: '../../Products/ChamferMill/index.html',
    sources: [
      { label: catalog('p.86–91（工法、尺寸、切削表）') }, { label: catalog('p.109、164（ER 版本、延長桿）') },
      { label: 'Nine9 原廠 Chamfer Mill 用途說明', url: 'https://nine9.jic-tools.com.tw/chamfer-mill.htm' }
    ],
    flow: ['先確認正面、背面或沉頭工法，以及工件尺寸。', '按安裝方式和 ØCmin–ØCmax 篩選刀體。', '用選中的刀體與 N9GX 刀片查 p.91 對應材料列。', '正式出值前確認有效直徑、背倒角進退刀及機台定向。'],
    fields: [
      { key: 'mount', label: '安裝方式' },
      { key: 'diameter', label: '對照型錄 ØCmin–ØCmax', type: 'range', unit: 'mm' },
      { key: 'insert', label: '刀片型號' }
    ],
    columns: [
      { key: 'holder', label: '刀桿／刀頭' }, { key: 'orderCode', label: '訂購碼' },
      { key: 'diameter', label: 'ØCmin–ØCmax（mm）' }, { key: 'size', label: '柄徑／螺牙 × L（mm）' },
      { key: 'teeth', label: '安裝刃數 z' }, { key: 'insert', label: '相容刀片' }, { key: 'page', label: '型錄頁' }
    ],
    rows: chamferHolders,
    tables: [
      {
        title: '偏置細頸直柄 99616-C02 / C04 / C06',
        columns: ['工件材料', 'JIS 示例', 'Vc（m/min）', 'N9GX04T002 fz（mm/tooth）', '刀片牌號'],
        rows: chamferSlimCutting,
        note: '型錄 p.91 上表。N9GX04T002 欄列最大倒角 1.5 mm。'
      },
      {
        title: '標準直柄 99616-C10～C52',
        columns: ['工件材料', 'JIS 示例', 'Vc（m/min）', '04 fz（mm/tooth）', '06 fz（mm/tooth）', '09 fz（mm/tooth）', '刀片牌號'],
        rows: chamferStandardCutting,
        note: '型錄 p.91 下表。N9GX04T002／N9GX060204／N9GX090308 欄列最大倒角 1.5／2.5／4 mm。'
      }
    ],
    notes: [
      '已收錄 p.88–89 列出的 9 支直柄及 4 個 Screw-Fit 刀頭。刀片各有 4 個可轉位切刃，計算整刀進給時要用刀體安裝刃數 z。',
      'p.90 的 Cmin 轉速公式和性能例僅作來源核對，背倒角穿孔尺寸、D 的取法及 Screw-Fit 條件待原廠確認。'
    ],
  }, {
    id: 'corner-rounding-rc',
    category: 'chamfering',
    name: 'Corner Rounding RC Type',
    summary: 'RC 型成形圓角刀可依公英制半徑、刀片牌號與 NC Spot Drill 基礎刀桿初篩。',
    image,
    resource: '../../Products/CornerRoundingRC/index.html',
    sources: [{ label: catalog('p.42–45（刀片尺寸及刀桿配對）') }, { label: catalog('p.53（圓角切削參考、X/Y/Z 定義）') }],
    flow: ['先選型錄公制半徑或英制分數半徑。', '比對刀片系列、牌號、訂購碼與成套刀桿。', '以材料與實際刀片牌號對照 RC 圓角表。', '確認用途與補正後，再計算轉速及進給。'],
    fields: [{ key: 'radius', label: '型錄圓角半徑' }, { key: 'grade', label: '刀片牌號' }, { key: 'series', label: '刀片系列' }, { key: 'holder', label: '刀桿' }],
    columns: [
      { key: 'radius', label: 'R' }, { key: 'insert', label: '刀片型號' }, { key: 'grade', label: '牌號' },
      { key: 'orderCode', label: '訂購碼' }, { key: 'holder', label: '對應刀桿' },
      { key: 'offsets', label: 'X / Y / Z（原表單位）' }, { key: 'page', label: '型錄頁' }
    ],
    rows: rcSetups,
    tables: [{ title: 'RC 插片圓角切削參考', columns: radiusCuttingColumns, rows: rcCutting, note: 'p.53 RC 表。應同時符合該列牌號及所選半徑實際提供的牌號。' }],
    notes: [
      '篩選涵蓋 p.43–45 的 4 個系列。R1.0 有兩個系列，對應刀桿及 X/Y/Z 請分開核對。',
      'p.53 的 RC 圓角公式使用 d＝2 × X 與每轉進給 f。公英制尺寸保留原表值。',
      'p.44 提到 N9MT11T3RC 可做 45° 倒角，p.53 最下方的 45° 切削表標的是 LA 刀片。'
    ],
  }, {
    id: 'corner-rounding-r',
    category: 'chamfering',
    name: 'Corner Rounding R Type',
    summary: 'N9MT11T3R 圓角刀支援 R1.0 至 R3.0。先區分加工面，再選刀桿並對照該面尺寸。',
    image,
    resource: '../../Products/CornerRoundingR/index.html',
    sources: [
      { label: catalog('p.46–48（刀片、刀桿與切削位置）') }, { label: catalog('p.53（R 型圓角切削表）') },
      { label: 'Nine9 原廠 308LA 刀桿規格與相容性', url: 'https://nine9.jic-tools.com.tw/45-Chamfering-Tool.html' }
    ],
    flow: ['先選正面圓角或背面圓角。', '輸入型錄標稱 R，查對應的 NC2071 刀片和刀桿。', '依加工面對照 E/X/Y/Z 或 E₂/X₂/Y₂/Z₂。', '正式輸出前確認有效直徑、每轉進給與背面可達性。'],
    fields: [{ key: 'side', label: '加工面' }, { key: 'radius', label: '標稱圓角半徑', type: 'number', unit: 'mm' }, { key: 'holder', label: '刀桿型號' }],
    columns: [
      { key: 'side', label: '加工面' }, { key: 'radius', label: 'R（mm）' }, { key: 'holder', label: '刀桿' },
      { key: 'insert', label: '相容刀片' }, { key: 'orderCode', label: '刀片訂購碼' },
      { key: 'offsets', label: '所選面 E / X / Y / Z（mm）' }, { key: 'teeth', label: '安裝刃數 z' }, { key: 'page', label: '型錄頁' }
    ],
    rows: rSetups,
    tables: [{
      title: 'N9MT-R 圓角切削參考',
      columns: radiusCuttingColumns,
      rows: [
        ['碳鋼', '150–320', '0.05–0.10', 'NC2071'],
        ['合金鋼', '100–250', '0.04–0.08', 'NC2071'],
        ['高合金鋼', '60–80', '0.03–0.06', 'NC2071'],
        ['鑄鐵', '150–250', '0.05–0.10', 'NC2071']
      ],
      note: '型錄 p.53 的 R 型表列每轉進給。背面與 4 刃刀桿的套用方式列入原廠確認。'
    }],
    notes: [
      'p.48 只標註 00-99616-16-30R 和 00-99616-25-40R 可做正背圓角。00-99616-16-25R 只有正面尺寸。',
      '已收錄 p.47–48 的 5 個標稱 R 與 25 組加工面配對。尺寸為型錄位置資料，轉成機台補正需要對刀基準。'
    ]
  });
})();
