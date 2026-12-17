/* 使用實際圖面與型錄計算結果，確認 SVG 放大後仍能獨立解析材質與尺寸標記。 */
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { calculateSpotting, calculateChamfer } = require("../chamfer-geometry.js");

function checkSection(source) {
  assert.doesNotMatch(source, /undefined|NaN|Infinity/);
  assert.equal(source.match(/class="ps-assembly"/g)?.length, 1);
  assert.match(source, /Assembly view · not to scale/);
  for (const token of ["<pattern", "<linearGradient", "ps-work", "ps-metal", "#f05a1a", 'marker-end="url(#']) {
    assert.ok(source.includes(token), token);
  }
  const ids = Array.from(source.matchAll(/ id="([^"]+)"/g), match => match[1]);
  assert.equal(new Set(ids).size, ids.length);
  for (const [,ref] of source.matchAll(/url\(#([^)]+)\)/g)) assert.ok(ids.includes(ref), ref);
  return ids;
}

// 只載入兩個繪圖函式，無須模擬產品選單或將整個計算器掛到測試頁面。
function ace() {
  const code = fs.readFileSync(path.join(__dirname, "../app.js"), "utf8");
  const fields = {};
  const ctx = { window: { Nine9Section: require("../../precision-section.js") },
    $: id => fields[id] ||= { setAttribute(name, value) { this[name] = value; } }, numberText: (n,d) => String(Number(n.toFixed(d))) };
  vm.runInNewContext(code.slice(code.indexOf("function renderSpottingDiagram"), code.indexOf("function renderChamferSetup")), ctx);
  return { fields, ...ctx };
}

test("ACE spotting keeps catalog tip correction and separate theoretical datum", () => {
  const { fields, renderSpottingDiagram } = ace();
  for (const angle of [60, 90, 120, 142]) {
    const result = calculateSpotting({ size: "SI06", angle, diameter: 4 });
    renderSpottingDiagram(result);
    const svg = fields.spottingDiagram.innerHTML;
    assert.equal(fields.spottingDiagram.viewBox, "0 -176 720 586");
    assert.equal(svg.match(/class="ps-torx"/g).length, 2);
    checkSection(svg);
    assert.ok(svg.includes(`Catalog tip correction ℓ = ${result.geometry.tipCorrection} mm`));
    assert.ok(svg.includes(`Z target ${Number(result.z.toFixed(4))} mm`));
    assert.match(svg, /Theoretical point/);
  }
  renderSpottingDiagram(calculateSpotting({ size: "SI06", angle: 90, diameter: 200 }));
  assert.doesNotMatch(fields.spottingDiagram.innerHTML, /ps-metal|ps-contact|ps-assembly/);
  assert.equal(fields.spottingDiagram.viewBox, "0 0 720 410");
});

test("The paired view changes with the insert, independently of the section scale", () => {
  const art = require("../../precision-section.js");
  const profile = (...args) => {
    const svg = art.assembly("test", ...args);
    assert.equal(svg.match(/class="ps-torx"/g).length, args[0] === "ace" ? 2 : 1);
    return svg.match(/<path d="([^"]+)" fill="url\(#test-assy-blade\)"/)[1];
  };
  const count = cases => new Set(cases.map(args => profile(...args))).size;
  assert.equal(count([60,90,120,142].map(angle => ["ace","",angle])), 4);
  assert.equal(count(require("../../MicroSpotDrill/data.json").inserts.map(insert => ["micro",insert.id,insert.includedAngleDeg])), 4);
  assert.equal(count([["nc","N9MT11T3CT-NC40",90],["nc","V9MT0802CT-NC2071",60],
    ["nc","V1420803-NC2071",142],["nc","N9MT220408CT-NC40",90],["wsp","N9MT0802M06C-NC2033"]]), 5);
  assert.equal(count(["A","AB","R"].map(form => ["center","",null,form])), 3);
  assert.doesNotMatch(art.assembly("test", "nc", "<script>alert(1)</script>",90), /<script/);
});

test("The assembly caption is registered before the three-language page pass", () => {
  const entries = {};
  const context = { document: { addEventListener(name, fn) { assert.equal(name, "DOMContentLoaded"); fn(); } },
    window: { NINE9_I18N: { register: map => Object.assign(entries, map) } } };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, "../../precision-section.js"), "utf8"), context);
  const caption = "Assembly view · not to scale";
  assert.ok(context.window.Nine9Section.assembly("abc","nc","",90).includes(caption));
  assert.match(entries[caption][0], /組裝/);
  assert.match(entries[caption][1], /組立図/);
});

test("ACE chamfer contact moves along the same cut while R and Z stay fixed, with unique SVG IDs across modes", () => {
  const { fields, renderSpottingDiagram, renderChamferDiagram } = ace();
  renderSpottingDiagram(calculateSpotting({ size: "SI06", angle: 90, diameter: 4 }));
  const spotIds = checkSection(fields.spottingDiagram.innerHTML);
  let prev = -1;
  for (const [reference, diameter] of [["upper",5.5], ["middle",5], ["lower",4.5]]) {
    renderChamferDiagram(calculateChamfer({ size: "SI06", angle: 90, c: .5, diameter, reference, datum: "actual" }));
    const svg = fields.chamferDiagram.innerHTML;
    assert.ok(checkSection(svg).every(id => !spotIds.includes(id)));
    assert.match(svg, /R 2\.25 mm/);
    assert.match(svg, /Z -2\.4 mm/);
    const contactY = Number(svg.match(/<circle cx="[^"]+" cy="([^"]+)" r="6"/)[1]);
    assert.ok(contactY > prev);
    prev = contactY;
  }
});

test("NC, WSP, Micro and i-Center sections keep their own marker, pattern and gradient references", () => {
  const nc = require("../../NCSpotDrill/diagrams.js");
  const spot = { geometryValid: true, valid: true, angle: 90, diameter: 6, depth: 3,
    theoreticalDepth: 3, z: -3, datum: "theoretical", tipOffset: 0 };
  checkSection(nc.renderSpotting(spot));
  checkSection(nc.renderChamfer({ ...spot, width: .4, height: .4, upperDiameter: 6,
    lowerDiameter: 5.2, radius: 2.6, reference: "upper" }));
  const wsp = require("../../NCSpotDrill/wsp.js");
  checkSection(wsp.renderSection(wsp.calculate({ variantId: "m6", materialId: "carbonSteel", diameter: 6.3, vc: 225, feed: .1 })));
  const micro = require("../../MicroSpotDrill/diagrams.js");
  const data = require("../../MicroSpotDrill/data.json");
  for (const insert of data.inserts) checkSection(micro.renderSection({ insert, diameter: .5 }));
  const center = require("../../ICenter/diagrams.js");
  for (const insert of require("../../ICenter/data.json").insert_inventory.items) {
    checkSection(center.renderSection({ insert, depth: 3 }));
  }
});
