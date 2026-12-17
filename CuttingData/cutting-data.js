/**
 * 切削資料首頁的產品清單與導覽。
 * 每筆資料描述卡片文字、圖片、狀態，以及可前往的產品切削資料頁。
 */
const CUTTING_DATA_PRODUCTS = [
  {
    id: "ace-spot-drill",
    name: "ACE Spot Drill",
    category: "Spotting / Chamfering",
    image: "../img/spotting.png",
    status: "Available",
    href: "./AceSpotDrill/index.html",
    summary: "Product preset cutting data for spotting and chamfering.",
    details: [
      "Operation: Spotting / Chamfering",
      "Product selection: SI06 to SI20",
      "Output: RPM, feed, spotting depth, chamfer compensation and Z"
    ]
  },
  // Micro 與 ACE 同屬 Spotting；獨立列在前方，避免埋在刻字產品清單裡。
  {
    id: "micro-spot-drill",
    name: "Micro Spot Drill",
    category: "Micro Spotting",
    image: "../img/spotting.png",
    status: "Available",
    href: "./MicroSpotDrill/index.html",
    summary: "Micro spotting with X060 inserts at 90°, 120° and 142°.",
    details: [
      "Catalog: Micro Spot Drill, printed pages 24–25",
      "Material, angle and nominal spot-diameter selection",
      "Output: RPM, feed, nominal depth and measured-reference Z"
    ]
  },
  {
    id: "chamfer-mill",
    name: "Chamfer Mill",
    category: "Chamfering",
    image: "../img/chamfering.png",
    status: "Preparing",
    href: "../Products/ChamferMill/index.html#cutting-data",
    catalog: "chamfer",
    summary: "Check the selected cutter, insert and catalog dimensions.",
    details: [
      "Front and back chamfers and countersinking",
      "Cutter and insert selection",
      "Catalog diameter range and mounting"
    ]
  },
  {
    id: "corner-rounding-rc",
    name: "Corner Rounding RC Type",
    category: "Corner Rounding",
    image: "../img/chamfering.png",
    status: "Preparing",
    href: "../Products/CornerRoundingRC/index.html#cutting-data",
    catalog: "chamfer",
    summary: "Match the RC radius, insert grade and holder to the catalog.",
    details: [
      "Metric and inch radii",
      "Insert series, grade and work material",
      "Matching holder"
    ]
  },
  {
    id: "corner-rounding-r",
    name: "Corner Rounding R Type",
    category: "Corner Rounding",
    image: "../img/chamfering.png",
    status: "Preparing",
    href: "../Products/CornerRoundingR/index.html#cutting-data",
    catalog: "chamfer",
    summary: "Review the cutting side, radius and holder for this R insert.",
    details: [
      "Front or back radius",
      "Nominal radius and holder",
      "Insert order code"
    ]
  },
  {
    id: "ergo-er",
    name: "Ergo ER Taper-Shank Cutter",
    category: "ER tooling system",
    image: "../img/Ergo.png",
    status: "Preparing",
    href: "../Products/ErgoER/index.html#cutting-data",
    catalog: "ergo",
    summary: "Review the ER interface, cutter and matching nut thread.",
    details: [
      "Cutter application and interface",
      "Nut thread and hardware",
      "Power Mill holder dimensions"
    ]
  },
  {
    id: "icenter",
    name: "i-Center Center Drill",
    category: "Centering",
    image: "../img/centering.png",
    status: "Available",
    href: "./ICenter/index.html",
    actionLabel: "Set Up Center Hole →",
    summary: "Select an i-Center insert and holder, then set center-hole cutting conditions.",
    details: [
      "DIN A, A+B and R forms, with separate ANSI selection",
      "Matching pilot diameter, fixed insert grade and same-IC holder",
      "Output: median speed and feed recommendations, staged cutting and entered-depth Z"
    ]
  },
  {
    id: "mcc-deburring",
    name: "MCC Deburring Mill",
    category: "Deburring",
    image: "../img/deburring.png",
    status: "Preparing",
    href: "../Products/MCCDeburring/index.html#cutting-data",
    catalog: "deburring",
    summary: "Check insert geometry, compatible holders and catalog cutting ranges.",
    details: [
      "Edge and work material",
      "Insert geometry and grade",
      "Holder and catalog cutting ranges"
    ]
  },
  {
    id: "mcc-thread-mill",
    name: "MCC Thread Mill",
    category: "Threading",
    image: "../img/threading.png",
    status: "Available",
    href: "./MCCThreadMill/index.html",
    actionLabel: "Set Up Thread Milling →",
    summary: "Find listed MCC inserts by thread, or look up thread sizes by insert.",
    details: [
      "Internal and external thread selection",
      "Quick Pick 202604: 273 thread entries and 17 insert models",
      "On-site PDF source pages and selection summary"
    ]
  },
  {
    id: "nc-spot-drill",
    name: "NC Spot Drill",
    category: "Spotting / Chamfering",
    image: "../img/spotting.png",
    status: "Available",
    href: "./NCSpotDrill/index.html",
    summary: "Select an NC Spot Drill assembly and calculate cutting conditions.",
    details: [
      "Insert, grade and compatible holder selection",
      "Material cutting values with source references",
      "Spotting, contour chamfering and WSP geometry"
    ]
  },
  {
    id: "n9mtw",
    name: "N9MT-W",
    category: "Engraving",
    image: "../img/engraving.png",
    status: "Available",
    href: "./N9MTW/index.html",
    actionLabel: "Set Up Engraving",
    summary: "Match a 60° or 90° N9MT-W insert and holder, then set engraving speed and feed.",
    details: [
      "Angle, width, depth and material matching",
      "Catalog insert grades and matching holders",
      "Spindle speed, feed rate and Z plunge feed"
    ]
  },
  {
    id: "nc-deburring",
    name: "NC Deburring",
    category: "Deburring",
    image: "../img/deburring.png",
    status: "Preparing",
    href: "../Products/NCDeburring/index.html#cutting-data",
    catalog: "deburring",
    summary: "Check edge access, insert dimensions, holders and catalog cutting ranges.",
    details: [
      "Edge and work material",
      "Hole and insert dimensions",
      "Holder and catalog cutting ranges"
    ]
  },
  {
    id: "nc-helix-drill",
    name: "NC Helix Drill",
    category: "Helical Drilling",
    image: "../img/helix.png",
    status: "Available",
    href: "./NCHelixDrill/index.html",
    actionLabel: "Set Up Hole →",
    summary: "Choose a cutter and calculate single-hole cutting values with interactive motion diagrams.",
    details: [
      "Hole and existing-cutter setup",
      "Catalog presets and labeled intermediate-diameter estimates",
      "RPM, feed, center-path radius, actual Pitch and tool-tip Z"
    ]
  },
  {
    id: "nine-bore",
    name: "NineBore Boring Tool",
    category: "Boring",
    image: "../img/boring.png",
    status: "Available",
    href: "./NineBore/index.html",
    actionLabel: "Set Up Boring →",
    summary: "Choose a boring bar, match the clamping and insert, then calculate cutting conditions.",
    details: [
      "99101 / 99121 straight shanks and 99146 / 99151 holder selection",
      "Material-suitable insert grades and catalog dimension drawings",
      "Output: spindle speed, feed per revolution and feed rate"
    ]
  },
  {
    id: "nine-swiss-boring",
    name: "NineSwiss DL · Internal turning",
    category: "Turning / Lathe",
    image: "../img/turning.png",
    status: "Preparing",
    href: "../Products/NineSwissBoring/index.html#cutting-data",
    catalog: "nineswiss",
    summary: "Check a DL bar, insert and holder for internal turning on a lathe.",
    details: [
      "DL internal turning on a lathe",
      "Bar and holder clamping interface",
      "Catalog dimensions and revision notes"
    ]
  },
  {
    id: "nine-swiss-turning",
    name: "NineSwiss DM12 · External turning & parting",
    category: "Turning / Lathe",
    image: "../img/turning.png",
    status: "Preparing",
    href: "../Products/NineSwissTurning/index.html#cutting-data",
    catalog: "nineswiss",
    summary: "Check a DM12 head, insert and holder for external turning or parting on a lathe.",
    details: [
      "DM12 external turning and parting",
      "Shank and insert compatibility",
      "Head and holder order codes"
    ]
  },
  {
    id: "power-mill",
    name: "Power Mill",
    category: "Milling",
    image: "../img/milling.png",
    status: "Preparing",
    href: "../Products/PowerMill/index.html#cutting-data",
    catalogHref: "./PowerMill/index.html",
    summary: "Select a Power Mill cutter and work material to review catalog data.",
    details: [
      "Shoulder or torus radius milling",
      "Cutter diameter, mounting and insert radius",
      "Catalog cutting ranges by material and insert"
    ]
  },
  {
    id: "super-drill",
    name: "Super Drill",
    category: "Drilling",
    image: "../img/drilling.png",
    status: "Available",
    href: "./SuperDrill/index.html",
    actionLabel: "Set Up Drilling →",
    summary: "Choose a Super Drill holder and insert, then calculate drilling conditions.",
    details: [
      "3D / 4D holder selection by diameter, depth and shank",
      "Material cutting data and catalog dimension drawings",
      "Output: spindle speed, feed per revolution and feed rate"
    ]
  },
  {
    id: "super-power-drill",
    name: "Super Power Drill",
    category: "Drilling",
    image: "../img/drilling.png",
    status: "Available",
    href: "./SuperPowerDrill/index.html",
    actionLabel: "Set Up Drilling →",
    summary: "Choose a Super Power Drill holder and match center and periphery inserts for deep-hole drilling.",
    details: [
      "Holder selection by diameter, drilling depth and shank",
      "Center and periphery grade matching with internal coolant checks",
      "Output: spindle speed, feed per revolution and feed rate"
    ]
  },
  {
    id: "v060",
    name: "V060 / V045",
    category: "Engraving",
    image: "../img/engraving.png",
    status: "Available",
    href: "./V060/index.html",
    actionLabel: "Set Up Engraving",
    summary: "Select a V045 or V060 insert and material-matched W03 or W06 cutting data.",
    details: [
      "45° and 60° insert and holder selection",
      "Separate W03 and W06 material cutting tables",
      "Spindle speed, feed rate and Z plunge feed"
    ]
  },
  {
    id: "w060",
    name: "W060",
    category: "Engraving",
    image: "../img/engraving.png",
    status: "Available",
    href: "./W060/index.html",
    actionLabel: "Set Up Engraving",
    summary: "Select the W060 S101, S102 or S103 insert for thin and shallow engraving.",
    details: [
      "Individual insert width and depth limits",
      "Material cutting ranges and Ø4 mm holder",
      "Spindle speed, feed rate and Z plunge feed"
    ]
  },
  {
    id: "x060",
    name: "X060",
    category: "Engraving",
    image: "../img/engraving.png",
    status: "Available",
    href: "./X060/index.html",
    actionLabel: "Set Up Engraving",
    summary: "Select an X060 angle, tip form and material-matched insert grade for engraving.",
    details: [
      "30°, 45°, 60° and 90° insert selection",
      "Separate radius and radius-angled cutting data",
      "Spindle speed, feed rate and Z plunge feed"
    ]
  }
];

// 將產品資料中的特殊字元編碼，避免插入不安全的 HTML。
function escapeHTML(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

// 依資料完整度區分計算工具、型錄查表和資料待備三種入口。
function productKind(product) {
  if (product.status === "Available" && product.href) return "tool";
  return product.catalog || product.catalogHref ? "catalog" : "pending";
}

function productDestination(product) {
  return productKind(product) === "tool" ? product.href
    : product.catalogHref || "./product.html?product=" + encodeURIComponent(product.id);
}

function renderProductCards(products = CUTTING_DATA_PRODUCTS) {
  const grid = document.getElementById("cuttingProductGrid");
  if (!grid) return;

  grid.innerHTML = products.map(product => {
    const available = productKind(product) === "tool";
    const catalog = productKind(product) === "catalog";
    const destination = productDestination(product);
    // 車削沒有已核定的切削表。NC 去毛邊直接使用型錄轉速，僅換算進給。
    const catalogAction = product.catalog === 'nineswiss' ? 'Manual conversion →'
      : product.id === 'nc-deburring' ? 'Calculate feed →' : 'Calculate speed and feed →';
    return `
    <a
      href="${escapeHTML(destination)}"
      class="cutting-product-card ${available ? "is-available" : catalog ? "is-catalog" : "is-unavailable"}"
      data-product-id="${escapeHTML(product.id)}"
    >
      <img src="${escapeHTML(product.image)}" width="56" height="56" alt="">
      <span>${escapeHTML(product.category)}</span>
      <strong>${escapeHTML(product.name)}</strong>
      <em class="${available ? "is-available" : ""}">${available ? escapeHTML(product.actionLabel || "Open Calculator →") : catalog ? escapeHTML(catalogAction) : "Data being prepared"}</em>
    </a>
  `;
  }).join("");
}

// DOM 完成後建立切削資料產品清單。
document.addEventListener("DOMContentLoaded", () => {
  if (!document.getElementById("applicationList")) renderProductCards();
});
