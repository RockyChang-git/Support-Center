/* NineSwiss 選型資料取自 DM／DL 專冊。相同夾持介面才能配對，尺寸欄不延伸成加工極限。 */
(() => {
  window.NINE9_CATALOG_PRODUCTS ||= [];
  const catalog = "https://nine9.jic-tools.com.tw/upload_files/download/catalog/NineSwiss/NineSwiss_Modular_Head_Turning_Tool_Holder_System_for_Swiss_Type_Machine_JIC.pdf";
  const chineseCatalog = "https://www.nine9tool.com/upload/download/2603200937520000002.pdf";
  const olderCatalog = "https://www.youngcuttingtools.nl/wp-content/uploads/2025/10/Brochure-NineSwiss1.pdf#page=4";
  const productOverview = "https://nine9.jic-tools.com.tw/NineSwiss_Turning_Tool_System.htm";

  // 專冊 PDF 第 3–5 頁的搭配圖與規格表。刀桿為車削／切斷共用 DM12 介面。
  const dmHolders = [
    { model: "DM12-1216R-85H", order: "C530021", shank: "方柄 12 × 16 mm", length: 85 },
    { model: "DM12-1616R-85H", order: "C620018", shank: "方柄 16 × 16 mm", length: 85 },
    { model: "SL20-DM12-56H", order: "C590120", shank: "圓柄 Ø20 mm", length: 56 }
  ];
  const dmHeads = [
    { operation: "外徑車削", model: "DM12-SVJBR-0625-11", order: "C530022", insert: "VBGT110304", geometry: "型錄 θ 93°" },
    { operation: "外徑車削", model: "DM12-SVJCR-0625-11", order: "C560069", insert: "VCGT110304", geometry: "型錄 θ 93°" },
    { operation: "外徑車削", model: "DM12-SCJCR-0625-09", order: "C560070", insert: "CCGT09T304", geometry: "型錄 θ 95°" },
    { operation: "外徑車削", model: "DM12-SDJCR-0625-11", order: "C530023", insert: "DCMT11T304", geometry: "型錄 θ 93°" },
    { operation: "切斷", model: "DM12-C1SCR02125", order: "C500149", insert: "N9C1020N0002-NC2032", geometry: "型錄 Cut dia. 25 mm，鋼用", material: "steel" },
    { operation: "切斷", model: "DM12-C1SCR02125", order: "C500149", insert: "N9C1020N0002-XP9001", geometry: "型錄 Cut dia. 25 mm，鋁、銅用", material: "al-cu" }
  ];
  const dmRows = dmHeads.flatMap(head => dmHolders.map(holder => ({
    operation: head.operation,
    shank: holder.shank,
    insert: head.insert,
    // 僅切斷有原廠明列用途，不將車削 ISO 刀片型號當成材質。
    ...(head.material ? {material:head.material} : {}),
    head: `${head.model}（${head.order}）`,
    holder: `${holder.model}（${holder.order}）`,
    length: holder.length,
    geometry: head.geometry,
    source: "NineSwiss 專冊 PDF 第 3–5 頁，切斷料號另核中文版 p10"
  })));

  // 專冊 PDF 第 6 頁每個 DL 夾持尺寸有兩種刀座外徑。Ød、L1 只提供型錄原欄查詢。
  const dlDimensions = [
    { fit: 6, code: "0500", diameter: 5, length1: 32.7, length2: 10, length: 70 },
    { fit: 6, code: "0550", diameter: 5.5, length1: 34.5, length2: 10, length: 70 },
    { fit: 6, code: "0600", diameter: 6, length1: 36.2, length2: 10, length: 70 },
    { fit: 6, code: "0650", diameter: 6.5, length1: 38, length2: 10, length: 70 },
    { fit: 8, code: "0700", diameter: 7, length1: 42.8, length2: 12, length: 85 },
    { fit: 8, code: "0750", diameter: 7.5, length1: 44.6, length2: 12, length: 85 },
    { fit: 8, code: "0800", diameter: 8, length1: 46, length2: 12, length: 85 },
    { fit: 10, code: "0900", diameter: 9, length1: 52, length2: 14, length: 85 },
    { fit: 10, code: "1000", diameter: 10, length1: 55, length2: 14, length: 88 }
  ];
  // 202609 英文專冊 p.6 上表為刀片固定螺絲，下表為刀座球端螺絲，扭力不可互換。
  const dlGroups = {
    6: { fitCode: "06", insertCode: "03", screw: "NS-16030，0.4 N·m", insertKey: "NK-T6", holderL1: 12, holderL2: 10 },
    8: { fitCode: "08", insertCode: "04", screw: "NS-20036，0.6 N·m", insertKey: "NK-T6", holderL1: 14, holderL2: 12 },
    10: { fitCode: "10", insertCode: "06", screw: "NS-25045，0.9 N·m", insertKey: "NK-T7", holderL1: 15, holderL2: 14 }
  };
  const dlHolder = {length:80, screw:"NS-60060", thread:"M6", torque:"6.0 N·m", key:"NK-LW3"};
  const dlRows = dlDimensions.flatMap(bar => [20, 22].map(holderDiameter => {
    const group = dlGroups[bar.fit];
    const series = `DL${group.fitCode}`;
    const insert = `CC…${group.insertCode}`;
    const barOrder = `00-99862-${series}-${bar.code}W`;
    const model = `${series}-${bar.code}W-${String(bar.length).padStart(3, "0")}L-CC${group.insertCode}`;
    return {
      holderDiameter,
      fit: bar.fit,
      diameter: bar.diameter,
      bar: `${model}（${barOrder}）`,
      holder: `SL${holderDiameter}-${series}-80L（00-99860-${series}-${holderDiameter}）`,
      insert,
      interface: series,
      lengths: bar.code === "0500" ? `L1 32.7（待核對）／L2 ${bar.length2}／L ${bar.length}` : `L1 ${bar.length1}／L2 ${bar.length2}／L ${bar.length}`,
      screw: group.screw,
      insertKey: group.insertKey,
      holderSpecs: {...dlHolder, length1:group.holderL1, length2:group.holderL2, a:holderDiameter === 20 ? 19 : 21},
      source: "NineSwiss 專冊 PDF 6（202609）"
    };
  }));

  window.NINE9_CATALOG_PRODUCTS.push({
    id: "nine-swiss-turning",
    category: "turning",
    name: "NineSwiss DM12 · External turning & parting",
    summary: "依外徑車削或切斷用途查找 DM12 刀頭、刀片與方柄／圓柄刀桿。",
    image: "../../img/turning.png",
    resource: "../../Products/NineSwissTurning/index.html",
    sources: [
      { label: "Jimmore NineSwiss 專冊 PDF 第 3–5 頁（202609）", url: `${catalog}#page=3` },
      { label: "Nine9 新產品手冊 p10–11", url: `${chineseCatalog}#page=2` },
      { label: "Jimmore NineSwiss 產品頁", url: productOverview }
    ],
    flow: [
      "選擇外徑車削或切斷，並確認機台刀位支援的方柄或圓柄。",
      "依刀片型號比對對應刀頭與 DM12 刀桿，核對完整刀具的安裝空間。",
      "核對材料、硬度、工件直徑、刀片牌號與工況，再套用原廠提供的切削條件。"
    ],
    fields: [
      { key: "operation", label: "工法" },
      { key: "shank", label: "機台刀位" },
      { key: "insert", label: "刀片型號" }
    ],
    columns: [
      { key: "operation", label: "工法" },
      { key: "head", label: "刀頭" },
      { key: "insert", label: "刀片型號" },
      { key: "holder", label: "DM12 刀桿" },
      { key: "shank", label: "刀桿尺寸" },
      { key: "length", label: "刀桿 L（mm）" },
      { key: "geometry", label: "型錄規格" },
      { key: "source", label: "來源" }
    ],
    rows: dmRows,
    notes: [
      "樣板涵蓋專冊明列的 4 個車刀頭、1 個切斷刀頭及 3 個刀桿。切斷刀片的用途只顯示原廠手冊已有區分的鋼與鋁、銅。",
      "原廠產品頁另列車牙與切槽用途，專冊目前未提供可直接完成這兩類加工選型的料號和搭配表。",
      "型錄 θ 是刀頭規格。切斷欄的 25 mm 依原表標示為 Cut dia.，可用直徑與工況邊界須原廠確認。"
    ],
  }, {
    id: "nine-swiss-boring",
    category: "turning",
    name: "NineSwiss DL · Internal turning",
    summary: "以 DL 搪孔桿的型錄 Ød、夾持尺寸與機台刀座柄徑查找同系列組合。",
    image: "../../img/turning.png",
    resource: "../../Products/NineSwissBoring/index.html",
    sources: [
      { label: "Jimmore NineSwiss 專冊 PDF 第 6 頁（202609）", url: `${catalog}#page=6` },
      { label: "Jimmore NineSwiss 產品頁", url: productOverview },
      { label: "202509 NineSwiss 專冊 PDF 第 4 頁（經銷商備份，供比對）", url: olderCatalog }
    ],
    flow: [
      "確認機台可裝的刀座柄徑是 Ø20 或 Ø22 mm。",
      "查詢 DL06／DL08／DL10 的型錄 Ød 與夾持尺寸，刀座與刀桿須為同一 DL 介面。",
      "確認孔徑、加工深度、刀片完整型號與機台空間，再依原廠回覆判斷施工條件。"
    ],
    fields: [
      { key: "holderDiameter", label: "刀座柄徑", unit: "mm", type: "number" },
      { key: "fit", label: "搪孔桿夾持直徑", unit: "mm", type: "number" },
      { key: "diameter", label: "型錄 Ød", unit: "mm", type: "number" }
    ],
    columns: [
      { key: "diameter", label: "型錄 Ød（mm）" },
      { key: "fit", label: "搪孔桿夾持直徑（mm）" },
      { key: "bar", label: "搪孔桿" },
      { key: "holder", label: "刀座" },
      { key: "holderDiameter", label: "刀座柄徑（mm）" },
      { key: "insert", label: "刀片座型" },
      { key: "lengths", label: "型錄長度（mm）" },
      { key: "screw", label: "刀片螺絲／扭力" },
      { key: "source", label: "來源" }
    ],
    rows: dlRows,
    notes: [
      "專冊列 9 支 DL 搪孔桿和 6 個刀座。樣板以同一 DL06、DL08 或 DL10 介面配對，分別對應 CC…03、CC…04、CC…06 刀片座型。",
      "DL 刀座採兩顆球端螺絲定位。請分別核對 p.6 刀桿與刀座兩張表的螺絲、扭力及扳手。",
      "Ød 可用於比對型錄原欄，實際可做孔徑、深度與 L1 的關係仍待確認。DL06-0500W 的 L1 在 202609 版為 32.7 mm，202509 版為 22.7 mm。",
      "刀片座型僅用來識別介面。原廠確認完整刀片料號、牌號與工件條件後，才能帶入切削值。"
    ]
  });
})();
