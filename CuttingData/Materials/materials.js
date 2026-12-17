/* 材料探索樣板。材料牌號、工件狀態及既有產品入口分開維護。 */
(() => {
  'use strict';

  const groups = [
    { id: 'P', name: '鋼材', subtitle: '碳鋼、合金鋼與退火工具鋼' },
    { id: 'M', name: '不鏽鋼', subtitle: '沃斯田鐵系、雙相、麻田散鐵系與肥粒鐵系' },
    { id: 'K', name: '鑄鐵', subtitle: '灰口鑄鐵與球墨鑄鐵' },
    { id: 'N', name: '非鐵金屬', subtitle: '鋁合金、純銅與黃銅' },
    { id: 'S', name: '耐熱合金與鈦', subtitle: '鎳基合金與鈦合金' },
    { id: 'H', name: '淬硬鋼', subtitle: '依加工處的實測硬度確認' },
    // 工程塑膠提供獨立的瀏覽入口；型錄中的通用塑膠用途僅作產品參考。
    {
      id: 'plastics', name: '工程塑膠', subtitle: '聚甲醛與聚醚醚酮', showCode: false,
      supportDetails: '可提供供應商牌號、填料與加工需求，請技術支援協助確認。',
      reference: {
        label: 'X060／XP9001 產品資料',
        href: 'https://www.nine9tool.com/products2_detail.php?Key=41',
        englishHref: 'https://nine9.jic-tools.com.tw/60-degree-X060-engraving-tool.html',
        note: 'Nine9 產品頁列 XP9001 可用於一般塑膠刻字。POM、PEEK 的牌號及填料仍需核對。'
      }
    }
  ];

  const products = {
    superDrill: {
      name: 'Super Drill', operation: '標準孔鑽削',
      href: '../../CuttingData/SuperDrill/index.html',
      image: '../../CuttingData/SuperDrill/assets/product.jpg'
    },
    superPowerDrill: {
      name: 'Super Power Drill', operation: '長孔鑽削',
      href: '../../CuttingData/SuperPowerDrill/index.html',
      image: '../../CuttingData/SuperPowerDrill/assets/product.jpg'
    },
    helix: {
      name: 'NC Helix Drill', operation: '螺旋銑孔',
      href: '../../Machining/NC_Helix_Drill/index.html',
      image: '../../assets/home-products/nc-helix-drill.jpg'
    }
  };

  const state = (id, label, note, tools = []) => ({ id, label, note, tools });
  const unknown = (note = '先查看圖面或材證，確認供料狀態及硬度。') => state('unknown', '狀態未確認', note);

  // 兩個鑽孔工具各自的 data/cutting-data.json（型錄 p.141／p.135）均列出這些材料例，且接受 material 參數。
  // 只帶入來源的工件選項；刀體與切削資料仍由產品工具依孔徑、深度及其他條件判定。
  const drillRoutes = material => ['superDrill', 'superPowerDrill'].map(product => ({ product, query: { lang: 'zh-TW', material } }));
  const catalog = (material, note) => state('catalog', '依型錄一般條件', note, drillRoutes(material));

  // Helix 為型錄實際工件案例，選型頁的參數只預選材料群，不能傳遞牌號或調質狀態。
  const helixCase = (material, pages, grade = '') => ({
    product: 'helix', mode: 'case', query: { material },
    note: `Nine9 型錄 ${pages} 的${grade ? ` ${grade} ` : ''}加工案例。入口預選材料群，請再輸入孔徑和深度。`
  });
  const hardenedHelixReference = {
    label: 'NC Helix Drill 型錄案例 p.125',
    href: 'https://nine9.jic-tools.com.tw/upload_files/download/catalog/nc-helix/NC_Helix_Drill_2025-2026_ENG.pdf#page=12',
    note: '同一刀具案例的 JIS 欄標示 SKD61 50 HRC。站內螺旋銑孔工具的淬硬鋼選項限低於 50 HRC。'
  };

  // 搜尋詞只用於找工件牌號；同級材料或替代料應另外審核。待核對的條件保留空入口。
  const materials = [
    {
      id: 's25c', group: 'P', family: '碳鋼', standard: 'JIS', grade: 'S25C', keywords: ['JIS S25C', '機械構造用碳鋼'],
      note: 'Nine9 鑽孔型錄將 S25C 列在 C < 0.3% 的碳鋼範例。',
      states: [catalog('carbon_low', '以型錄 S25C 範例預選碳鋼條件，再填完成孔徑及鑽孔深度。'), unknown()]
    },
    {
      id: 's45c', group: 'P', family: '中碳鋼', standard: 'JIS', grade: 'S45C', keywords: ['JIS S45C', '機械構造用碳鋼'],
      note: '從圖面確認 S45C 的供料或熱處理狀態，並記錄加工處硬度。',
      states: [state('reference', '查看型錄案例', '可先查看螺旋銑孔案例的材料群，再依實際工件選型。', [helixCase('carbon045', 'p.125', 'JIS S45C')]), unknown()]
    },
    {
      id: 's50c', group: 'P', family: '中碳鋼', standard: 'JIS', grade: 'S50C', keywords: ['JIS S50C', '機械構造用碳鋼'],
      note: 'Nine9 鑽孔型錄將 S50C 列在 C > 0.3% 的碳鋼範例。',
      states: [catalog('carbon_high', '以型錄 S50C 範例預選碳鋼條件；熱處理工件需再核對實測硬度。'), unknown()]
    },
    {
      id: 'ss400', group: 'P', family: '一般結構用鋼', standard: 'JIS', grade: 'SS400', keywords: ['JIS SS400', '結構鋼'],
      note: '依圖面原牌號記錄 SS400，並確認鋼材形式及加工面狀態。',
      states: [unknown()]
    },
    {
      id: 'scm415', group: 'P', family: '鉻鉬合金鋼', standard: 'JIS', grade: 'SCM415', keywords: ['JIS SCM415', '鉻鉬鋼', '滲碳鋼'],
      note: '如工件已滲碳，確認刀具接觸的是硬化表層或心部。',
      states: [catalog('low_alloy_low', '以型錄 SCM415 範例預選低合金鋼條件。'), state('case-hardened', '滲碳後', '記錄表面硬度及硬化層深度，供後續核對刀具條件。'), unknown()]
    },
    {
      id: 'scm440', group: 'P', family: '鉻鉬合金鋼', standard: 'JIS', grade: 'SCM440', keywords: ['JIS SCM440', '鉻鉬鋼', '調質鋼'],
      note: '調質會改變材料狀態。請依材證或實測記錄工件硬度。',
      states: [catalog('low_alloy_high', '以型錄 SCM440 範例預選低合金鋼條件。'), state('quenched-tempered', '已調質', '需用調質後的實測硬度重新核對產品適用範圍。'), unknown()]
    },
    {
      id: 'skd11', group: 'P', family: '冷作工具鋼', standard: 'JIS', grade: 'SKD11', keywords: ['JIS SKD11', '模具鋼'],
      note: 'Nine9 鑽孔型錄在高合金鋼欄列出 SKD11。淬硬後請以實測硬度核對。',
      states: [catalog('high_alloy', '以型錄 SKD11 範例預選高合金鋼條件。'), state('hardened', '已淬硬', '請先取得加工位置的實測 HRC，再與產品資料核對。'), unknown()]
    },
    {
      id: 'd2-annealed', group: 'P', family: '冷作工具鋼', standard: 'AISI', grade: 'D2（退火）', keywords: ['D2', 'AISI D2', '模具鋼', '軟化退火'],
      note: 'D2 用相同牌號查找；退火與淬硬工件各自保留狀態。',
      states: [state('annealed', '已確認退火', '用退火材證及硬度核對產品資料。'), unknown('只知道 D2 時，請先確認是退火供料，或已完成淬硬。')]
    },
    {
      id: 'scm435', group: 'P', family: '鉻鉬合金鋼', standard: 'JIS', grade: 'SCM435', keywords: ['鉻鉬鋼', '機械構造用合金鋼'],
      note: '依材證記錄 SCM435 的供料或熱處理狀態。',
      states: [unknown(), state('quenched-tempered', '已調質', '請記錄加工處的實測硬度。')]
    },
    {
      id: 'sae1045', group: 'P', family: '中碳鋼', standard: 'SAE', grade: '1045', keywords: ['AISI 1045', '機械構造用碳鋼'],
      note: 'Nine9 NC Helix Drill 型錄在 SAE 欄列出 1045 的指定工況。',
      states: [state('reference', '查看型錄案例', '查看型錄的螺旋銑孔工況，再依實際尺寸及材料狀態選型。', [helixCase('carbon045', 'p.125', 'SAE 1045')]), unknown()]
    },
    {
      id: 'en-c45', group: 'P', family: '中碳鋼', standard: 'EN', grade: 'C45', number: '1.0503', keywords: ['機械構造用碳鋼'],
      note: '圖面標示 C45 或 1.0503 時，請依材證保留原牌號及供料狀態。',
      states: [unknown()]
    },
    {
      id: 'en-c45e', group: 'P', family: '中碳鋼', standard: 'EN', grade: 'C45E', number: '1.1191', keywords: ['機械構造用碳鋼'],
      note: 'Nine9 NC Helix Drill 型錄在 DIN 欄列出 C45E 的指定工況。',
      states: [state('reference', '查看型錄案例', '查看型錄的螺旋銑孔工況，再依實際尺寸及材料狀態選型。', [helixCase('carbon045', 'p.125', 'DIN C45E')]), unknown()]
    },
    {
      id: 'sae4140', group: 'P', family: '鉻鉬合金鋼', standard: 'SAE', grade: '4140', keywords: ['AISI 4140', '鉻鉬鋼'],
      note: '請核對 4140 的材證、供料狀態與硬度。',
      states: [unknown(), state('quenched-tempered', '已調質', '請記錄加工處的實測硬度。')]
    },
    {
      id: 'en-42crmo4', group: 'P', family: '鉻鉬合金鋼', standard: 'EN', grade: '42CrMo4', number: '1.7225', keywords: ['鉻鉬鋼'],
      note: '依材證保留 EN 牌號與交貨狀態，並確認加工處的實測硬度。',
      states: [unknown(), state('quenched-tempered', '已調質', '請記錄加工處的實測硬度。')]
    },
    {
      id: 'aisi-h13', group: 'P', family: '熱作工具鋼', standard: 'AISI', grade: 'H13', keywords: ['模具鋼'],
      note: '依材證確認工件是退火供料或已淬硬，並記錄實測硬度。',
      reference: hardenedHelixReference,
      states: [unknown(), state('annealed', '退火供料', '確認材證及硬度。'), state('hardened', '已淬硬', '提供加工處的實測 HRC，以便核對對應資料。')]
    },
    {
      id: 'en-12344', group: 'P', family: '熱作工具鋼', standard: 'EN', grade: 'X40CrMoV5-1', number: '1.2344', keywords: ['模具鋼'],
      note: '保存圖面的 EN 牌號或材料編號，並依材證確認熱處理狀態。',
      reference: hardenedHelixReference,
      states: [unknown(), state('annealed', '退火供料', '確認材證及硬度。'), state('hardened', '已淬硬', '提供加工處的實測 HRC，以便核對對應資料。')]
    },
    // 保留舊圖面與 Nine9 型錄 DIN 欄寫法。相同字串在 EN 分類仍有自己的記錄。
    {
      id: 'din-c45e', group: 'P', family: '中碳鋼', standard: 'DIN', grade: 'C45E', keywords: ['機械構造用碳鋼', 'medium carbon steel'],
      note: '採用 Nine9 NC Helix Drill 型錄 DIN 欄的 C45E 寫法，供比對該案例。',
      states: [state('reference', '查看型錄案例', '查看型錄的螺旋銑孔工況，再依實際尺寸及材料狀態選型。', [helixCase('carbon045', 'p.125', 'DIN C45E')]), unknown()]
    },
    {
      id: 'din-ck45', group: 'P', family: '中碳鋼', standard: 'DIN', grade: 'Ck45', number: '1.1191', keywords: ['DIN 17200', '機械構造用碳鋼', 'medium carbon steel'],
      note: 'Ck45 是 DIN 17200 的材料標示。請依原圖面及材證核對供料狀態。',
      states: [unknown()]
    },
    {
      id: 'din-42crmo4', group: 'P', family: '鉻鉬合金鋼', standard: 'DIN', grade: '42CrMo4', number: '1.7225', keywords: ['DIN 17200', '鉻鉬鋼', 'chromium-molybdenum alloy steel'],
      note: '可用 DIN 17200 舊圖面的牌號或材料編號查找，並從材證核對調質狀態。',
      states: [unknown()]
    },
    {
      id: 'din-x40crmov5-1', group: 'P', family: '熱作工具鋼', standard: 'DIN', grade: 'X40CrMoV5 1', number: '1.2344', keywords: ['模具鋼', 'hot-work tool steel'],
      note: '保留 Nine9 型錄 DIN 欄的 X40CrMoV5 1 寫法。請依材證確認熱處理及加工處硬度。',
      reference: hardenedHelixReference,
      states: [unknown()]
    },
    {
      id: 'sus304', group: 'M', family: '沃斯田鐵系不鏽鋼', standard: 'JIS', grade: 'SUS304', keywords: ['304', 'JIS SUS304', '304不鏽鋼', '奧氏體'],
      note: 'Nine9 鑽孔型錄明列 SUS304 範例。加工前確認工件有無冷作或硬化層。',
      states: [catalog('stainless', '以型錄 SUS304 範例預選不鏽鋼條件。'), state('cold-worked', '已冷作', '記錄冷作狀態及硬度，並依實際工件重新核對。'), unknown()]
    },
    {
      id: 'sus316', group: 'M', family: '沃斯田鐵系不鏽鋼', standard: 'JIS', grade: 'SUS316', keywords: ['316', 'JIS SUS316', '316不鏽鋼', '奧氏體'],
      note: '請依材證區分 SUS316 與 SUS316L，並記錄交貨狀態。',
      states: [state('solution-annealed', '固溶處理', '已有材證時，保留實際的處理狀態供產品比對。'), unknown()]
    },
    {
      id: 'sus316l', group: 'M', family: '沃斯田鐵系不鏽鋼', standard: 'JIS', grade: 'SUS316L', keywords: ['316L', 'JIS SUS316L', '316L不鏽鋼', '奧氏體'],
      note: '保留牌號尾碼 L，方便比對實際材料規格及產品證據。',
      reference: {
        label: 'NC Deburring 技術問答', href: '../../Products/NCDeburring/index.html#faq',
        note: '技術問答提供 SUS316L 搭配 99616-13V／V9MT12T3CT-NC2071 的指定刀組案例。'
      },
      states: [state('solution-annealed', '固溶處理', '已有材證時，保留實際的處理狀態供產品比對。'), unknown()]
    },
    {
      id: 'sus410', group: 'M', family: '麻田散鐵系不鏽鋼', standard: 'JIS', grade: 'SUS410',
      keywords: ['410', 'JIS SUS410', '410不鏽鋼', '馬氏體不鏽鋼', 'Martensitic stainless'],
      note: '依材證確認是退火供料或已淬硬／回火，並記錄加工處的硬度。',
      states: [
        unknown(),
        state('annealed', '退火供料', '確認材證所列的退火狀態及硬度，供刀具資料比對。'),
        state('hardened-tempered', '已淬硬／回火', '備妥熱處理紀錄和加工處的實測硬度，再核對刀具。')
      ]
    },
    {
      id: 'sus430', group: 'M', family: '肥粒鐵系不鏽鋼', standard: 'JIS', grade: 'SUS430',
      keywords: ['430', 'JIS SUS430', '430不鏽鋼', '鐵素體不鏽鋼', 'Ferritic stainless'],
      note: '以材證上的完整牌號與尾碼核對。圖面若標示 SUS430F，請照原牌號提供。',
      states: [unknown(), state('as-supplied', '已確認供料狀態', '記錄材證上的供料狀態，以及加工面是否經冷加工。')]
    },
    {
      id: 'duplex-2205', group: 'M', family: '雙相不鏽鋼', grade: '2205', keywords: ['Duplex 2205', '雙相鋼'],
      note: '請用材證確認適用的完整標準牌號及供料狀態。',
      states: [unknown()]
    },
    {
      id: 'sus303', group: 'M', family: '易切削沃斯田鐵系不鏽鋼', standard: 'JIS', grade: 'SUS303', keywords: ['303不鏽鋼', '快削不鏽鋼', '奧氏體'],
      note: '依材證核對 SUS303 的完整牌號與供料狀態。',
      states: [unknown()]
    },
    {
      id: 'aisi304', group: 'M', family: '沃斯田鐵系不鏽鋼', standard: 'AISI', grade: '304', keywords: ['SAE 304', '304不鏽鋼', '奧氏體'],
      note: 'Nine9 NC Helix Drill 型錄以 SAE 304 標示指定工況。',
      states: [state('reference', '查看型錄案例', '檢視該案例的刀具與孔徑，再依工件狀態選型。', [helixCase('stainless', 'p.125', 'SAE 304')]), unknown()]
    },
    {
      id: 'en-14301', group: 'M', family: '沃斯田鐵系不鏽鋼', standard: 'EN', grade: 'X5CrNi18-10', number: '1.4301', keywords: ['奧氏體'],
      note: 'Nine9 NC Helix Drill 型錄在 DIN 欄列出 X5CrNi18-10 的指定工況。',
      states: [state('reference', '查看型錄案例', '檢視該案例的刀具與孔徑，再依工件狀態選型。', [helixCase('stainless', 'p.125', 'DIN X5CrNi18-10')]), unknown()]
    },
    {
      id: 'aisi316', group: 'M', family: '沃斯田鐵系不鏽鋼', standard: 'AISI', grade: '316', keywords: ['316不鏽鋼', '奧氏體'],
      note: '依材證區分 316 與 316L，並記錄交貨狀態。',
      states: [unknown(), state('solution-annealed', '固溶處理', '已有材證時，記錄實際的處理狀態供產品比對。')]
    },
    {
      id: 'aisi316l', group: 'M', family: '沃斯田鐵系不鏽鋼', standard: 'AISI', grade: '316L', keywords: ['316L不鏽鋼', '奧氏體'],
      note: '保留圖面上的 316L 牌號及供料狀態，供產品條件核對。',
      states: [unknown(), state('solution-annealed', '固溶處理', '已有材證時，記錄實際的處理狀態供產品比對。')]
    },
    {
      id: 'en-14401', group: 'M', family: '沃斯田鐵系不鏽鋼', standard: 'EN', grade: 'X5CrNiMo17-12-2', number: '1.4401', keywords: ['奧氏體'],
      note: '以圖面上的材料編號 1.4401 或牌號 X5CrNiMo17-12-2 核對材證。',
      states: [unknown(), state('solution-annealed', '固溶處理', '已有材證時，記錄實際的處理狀態供產品比對。')]
    },
    {
      id: 'en-14404', group: 'M', family: '沃斯田鐵系不鏽鋼', standard: 'EN', grade: 'X2CrNiMo17-12-2', number: '1.4404', keywords: ['奧氏體'],
      note: '以圖面上的材料編號 1.4404 或牌號 X2CrNiMo17-12-2 核對材證。',
      states: [unknown(), state('solution-annealed', '固溶處理', '已有材證時，記錄實際的處理狀態供產品比對。')]
    },
    {
      id: 'din-x5crni18-10', group: 'M', family: '沃斯田鐵系不鏽鋼', standard: 'DIN', grade: 'X5CrNi18-10', number: '1.4301', keywords: ['奧氏體', 'austenitic stainless steel'],
      note: '採用 Nine9 NC Helix Drill 型錄 DIN 欄的 X5CrNi18-10 寫法，供比對該案例。',
      states: [state('reference', '查看型錄案例', '檢視該案例的刀具與孔徑，再依工件狀態選型。', [helixCase('stainless', 'p.125', 'DIN X5CrNi18-10')]), unknown()]
    },
    {
      id: 'fc25', group: 'K', family: '灰口鑄鐵', grade: 'FC25', keywords: ['FC 25', '灰鑄鐵', '灰鐵', '灰口鐵'],
      note: 'Nine9 鑽孔型錄使用 FC25 紀錄灰口鑄鐵範例。',
      states: [catalog('cast_iron', '以型錄 FC25 範例預選鑄鐵條件；有硬皮或夾砂時再核對。'), unknown()]
    },
    {
      id: 'fc250', group: 'K', family: '灰口鑄鐵', standard: 'JIS', grade: 'FC250', keywords: ['FC 250', 'JIS FC250', '灰鑄鐵', '灰鐵'],
      note: '若圖面寫 FC250，保留原牌號及標準版本。請一併確認加工面狀態。',
      states: [unknown()]
    },
    {
      id: 'fcd400', group: 'K', family: '球墨鑄鐵', standard: 'JIS', grade: 'FCD400', keywords: ['FCD 400', '球狀石墨鑄鐵', '延性鑄鐵', '球鐵'],
      note: '樣板先保留 FCD400 牌號；圖面有完整後綴時，以材證為準。',
      states: [state('reference', '查看型錄案例', '可用 FCD400 案例帶入鑄鐵群，繼續篩選螺旋銑孔產品。', [helixCase('castIron', 'p.121')]), unknown()]
    },
    {
      id: 'fcd500', group: 'K', family: '球墨鑄鐵', standard: 'JIS', grade: 'FCD500', keywords: ['FCD 500', '球狀石墨鑄鐵', '延性鑄鐵', '球鐵'],
      note: '請確認完整牌號、實測硬度及有無鑄造硬皮。',
      states: [unknown()]
    },
    {
      id: 'din-gg25', group: 'K', family: '灰口鑄鐵', standard: 'DIN', grade: 'GG25', number: '0.6025', keywords: ['DIN 1691', '灰鑄鐵', 'gray cast iron', 'grey cast iron'],
      note: '可用 DIN 1691 舊圖面的 GG25 或材料編號查找，並確認鑄造表面狀態。',
      states: [unknown()]
    },
    {
      id: 'din-ggg40', group: 'K', family: '球墨鑄鐵', standard: 'DIN', grade: 'GGG40', number: '0.7040', keywords: ['DIN 1693', '球鐵', '延性鑄鐵', 'ductile iron', 'nodular cast iron'],
      note: '依原圖面或材證確認 DIN 1693 的完整牌號及後綴，並記錄加工面狀態。',
      states: [unknown()]
    },
    {
      id: 'al6061', group: 'N', family: '展伸鋁合金', grade: '6061', keywords: ['A6061', 'AL6061', '鋁6061', '鋁材'], defaultState: 'unknown',
      note: '請依材證確認鋁材調質尾碼。可切換至 T6 查看 Nine9 型錄案例。',
      states: [state('t6', 'T6', '型錄的 AL6061T6 案例對應此工件狀態。', [helixCase('aluminium', 'p.125–126')]), state('t651', 'T651', '保留材證上的 T651，待核對相符的產品資料。'), unknown('若圖面只寫 6061，請從材證補確認 T6、T651 或其他調質。')]
    },
    {
      id: 'al7075', group: 'N', family: '展伸鋁合金', grade: '7075', keywords: ['A7075', 'AL7075', '鋁7075', '鋁材'], defaultState: 'unknown',
      note: '7075 有獨立牌號與狀態，可直接用完整材料名稱查找。',
      states: [state('t6', 'T6', '記錄材證中的 T6，供產品資料逐項核對。'), state('t651', 'T651', '記錄材證中的 T651，供產品資料逐項核對。'), unknown('若只知道 7075，請補確認調質尾碼。')]
    },
    {
      id: 'adc12', group: 'N', family: '壓鑄鋁合金', standard: 'JIS', grade: 'ADC12', keywords: ['JIS ADC12', '壓鑄鋁', '鑄鋁'],
      note: '壓鑄鋁牌號獨立列出，工件資料也可記錄加工面有無鑄皮。',
      states: [state('as-cast', '鑄態', '確認加工面為鑄造表面或已加工面。'), unknown()]
    },
    {
      id: 'c1100', group: 'N', family: '純銅', standard: 'JIS', grade: 'C1100', keywords: ['JIS C1100', '紅銅', '紫銅', '電解韌銅'],
      note: '請核對材證的完整狀態尾碼。型錄有 C1100 螺旋銑孔案例。',
      states: [state('reference', '查看型錄案例', '可用 C1100 案例帶入銅材群，再依工件選型。', [helixCase('copper', 'p.125')]), unknown()]
    },
    {
      id: 'c3604', group: 'N', family: '易切削黃銅', standard: 'JIS', grade: 'C3604', keywords: ['JIS C3604', '黃銅', '快削黃銅'],
      note: '黃銅與純銅可分別查找，並各自維護產品配對。',
      states: [unknown()]
    },
    {
      id: 'ti64', group: 'S', family: '鈦合金', grade: 'Ti-6Al-4V', keywords: ['Ti6Al4V', 'TiAl6V4', '鈦6鋁4釩', '鈦六鋁四釩'],
      note: '型錄以 TiAl6V4 標示螺旋銑孔案例，工件實際狀態仍需從材證確認。',
      states: [state('reference', '查看型錄案例', '以型錄案例帶入鈦材群，接著確認孔徑、深度及冷卻方式。', [helixCase('titanium', 'p.125')]), unknown()]
    },
    {
      id: 'inconel-718', group: 'S', family: '鎳基耐熱合金', grade: 'Inconel 718', keywords: ['Alloy 718', 'UNS N07718', '鎳合金'],
      note: '可用牌號查找後再確認熱處理狀態；型錄收錄螺旋銑孔案例。',
      states: [state('reference', '查看型錄案例', '以型錄案例帶入鎳合金群，再確認工件條件。該案例採內冷。', [helixCase('nickel', 'p.125')]), state('aged', '時效處理', '保留時效處理與實測硬度資訊，供產品條件核對。'), unknown()]
    },
    {
      id: 'skd61-hardened', group: 'H', family: '淬硬熱作工具鋼', standard: 'JIS', grade: 'SKD61（淬硬）', keywords: ['SKD61', 'JIS SKD61', '模具鋼', '熱作工具鋼', 'HRC'], defaultState: 'unknown',
      note: '記錄加工處的實測 HRC，依各產品的資料範圍核對。',
      states: [state('lt50', '淬硬且低於 50 HRC', 'Nine9 兩個鑽孔系列的淬硬鋼欄均列 SKD61，條件為低於 50 HRC。', drillRoutes('hardened_lt50')), state('gte50', '50 HRC 以上', '已達 50 HRC 時，請另查明確涵蓋該硬度及工件條件的產品資料。'), unknown('確認已淬硬時，請先補量加工處 HRC。')]
    },
    {
      id: 'd2-hardened', group: 'H', family: '淬硬冷作工具鋼', standard: 'AISI', grade: 'D2（淬硬）', keywords: ['D2', 'AISI D2', '模具鋼', '硬化', 'HRC'],
      note: '查找同一牌號時，先依工件是否已淬硬分流。',
      states: [state('hardened', '已淬硬且硬度已知', '用實測 HRC、加工位置及刀具條件核對產品資料。'), unknown('只有 D2 牌號時，請向材料供應商確認熱處理及實測硬度。')]
    },
    {
      id: 'suj2-hardened', group: 'H', family: '淬硬軸承鋼', standard: 'JIS', grade: 'SUJ2（淬硬）', keywords: ['SUJ2', 'JIS SUJ2', '軸承鋼', 'HRC'],
      note: '備妥加工處的硬度和工件狀態，再核對刀具資料。',
      states: [state('hardened', '已淬硬且硬度已知', '記錄實測硬度及量測位置，供產品配對。'), unknown()]
    },
    {
      id: 'pom', group: 'plastics', family: '聚甲醛', grade: 'POM',
      keywords: ['Acetal', 'Polyoxymethylene', '縮醛', '賽鋼', '赛钢'],
      note: '依供應商規格確認是均聚 POM-H 或共聚 POM-C，並記錄是否有填料。',
      states: [
        unknown('請先確認供應商牌號、POM 類型與填料。'),
        state('homopolymer', 'POM-H（均聚）', '請一併提供完整供應商牌號與填料。'),
        state('copolymer', 'POM-C（共聚）', '請一併提供完整供應商牌號與填料。')
      ]
    },
    {
      id: 'peek', group: 'plastics', family: '聚醚醚酮', grade: 'PEEK',
      keywords: ['Polyetheretherketone', 'PEEK-GF30', 'PEEK-CF30', '玻纖', '玻璃纖維', '碳纖', '碳纖維'],
      note: '依供應商牌號區分未填充與含填料的 PEEK，並記錄填料種類和比例。',
      states: [
        unknown('請先確認供應商牌號與填充規格。'),
        state('unfilled', '未填充', '請提供完整供應商牌號，方便確認產品條件。'),
        state('filled', '含填料或纖維', '請提供玻璃纖維、碳纖維或其他填料的種類與比例。')
      ]
    }
  ];

  window.Nine9Materials = { groups, materials, products };
})();
