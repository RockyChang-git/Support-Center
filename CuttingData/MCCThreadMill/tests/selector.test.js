/* 以官方 Quick Pick 202604 的獨立對照案例驗證選型，避免只驗證程式自己的篩選結果。
 * 頁 1–3 為內牙，頁 4–6 為外牙；同規格的多個刀片及跨欄續表不得遺失。
 */
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const data = require("../data.js");
const { createMccSelector, normalizeSearch } = require("../core.js");
const { mccSuggestions } = require("../app.js");
const selector = createMccSelector(data);
const sorted = values => [...values].sort();

test("銑牙表 p.97 六種材料分開核對，不能套用同頁去毛邊的範圍及硬度上限", () => {
  const {calculate} = require("../../calculator.js");
  assert.equal(selector.materials.map(m => m.iso).join(""), "PPMKNH");
  assert.match(selector.materials.find(m => m.id === "hardened").label, /< 50 HRC/);
  for (const [material,min,max,fz] of [
    ["carbon",40,120,0.013],["alloy",30,90,0.01],["stainless",30,80,0.01],
    ["cast",40,100,0.01],["nonferrous",60,200,0.013],["hardened",20,60,0.008]
  ]) {
    const setup = selector.getSetup("internal-m-m6-1","R06005-05010",material);
    const bare = material === "nonferrous";
    assert.equal(setup.part,bare ? "R06005-05010-00" : "R06005-05010-32");
    assert.equal(setup.grade,bare ? "XP9000" : "NC2032");
    assert.equal(setup.code,bare ? "01R2104" : "01R2103");
    assert.equal(setup.seat,"CR05");
    assert.deepEqual(setup.calculation.vc,[min,max]);
    assert.deepEqual(setup.calculation.feed,[0.002,fz]);
    const {rpm,rate} = calculate(setup.calculation,{vc:max,feed:fz});
    assert.equal(rpm,1000 * max / (Math.PI * 5));
    assert.equal(rate,rpm * 6 * fz);
    assert.equal(calculate(setup.calculation,{vc:max + 1,feed:fz}).error,"outside");
    assert.equal(calculate(setup.calculation,{vc:min,feed:0.001}).error,"outside");
  }
});

test("原廠兩種尾碼各 17 款，p.95 僅 9 款基本型能對照訂購碼和刀座", () => {
  const parts = new Set(), codes = new Set(), pending = new Set();
  for (const row of data.rows) for (const id of row.insertIds) for (const mat of ["nonferrous","stainless"]) {
    const setup = selector.getSetup(row.id,id,mat);
    parts.add(setup.part);
    if (setup.code) {
      codes.add(setup.code);
      assert.equal(setup.calculation.diameter, selector.getInsert(id).diameter);
      assert.ok(["CR05","CR07","CR10"].includes(setup.seat));
    } else {
      pending.add(id);
      assert.equal(setup.calculation,null);
      assert.equal(setup.seat,undefined);
    }
  }
  assert.equal(parts.size,34);
  assert.equal(codes.size,18);
  assert.deepEqual(sorted(pending),sorted(["R06005-05012","R06005-05613","R06007-07216","R06010-09020","R06010-09522","R06010-10024","R06010-09808","R06010-10810"]));
  const pt = sourceRow("internal","PT","PT 1/2");
  assert.equal(selector.getSetup(pt.id,"R05510-10025","stainless").code,"01R1605");
  assert.equal(selector.getSetup(pt.id,"R05510-10025","nonferrous").code,"01R1606");
  assert.equal(selector.getSetup(pt.id,"R06005-05010","carbon"),null);
  assert.equal(selector.getSetup(pt.id,"R05510-10025","unknown"),null);
  const catalog = fs.readFileSync(path.join(__dirname,"../sources/MCC-Mill-p092-097.pdf"));
  assert.equal(crypto.createHash("sha256").update(catalog).digest("hex"),"35f80b3fc29ef8192eb9cd4615a89c713f5787fc2288b84c591d00c183272b64");
});

test("輸入其他牙系的規格只提示相同加工面，不預先更換牙系或刀片", () => {
  for (const side of ["internal","external"]) {
    const state = Object.freeze({mode:"thread",side,standard:"M",threadQuery:"1/4-20"});
    const matches = selector.getThreads({...state, query:state.threadQuery});
    assert.equal(matches.length, 0);
    const suggestions = mccSuggestions(selector, state, matches);
    assert.equal(suggestions.length, 1);
    assert.equal(suggestions[0].side, side);
    assert.equal(suggestions[0].standard, "UNC");
    assert.ok(suggestions[0].insertIds.includes(side === "internal" ? "R06005-05012" : "R06010-10010"));
    assert.deepEqual(mccSuggestions(selector, {...state,mode:"insert"}, []), []);
    assert.deepEqual(mccSuggestions(selector, {...state,threadQuery:""}, []), []);
    assert.deepEqual(mccSuggestions(selector, {...state,threadQuery:"M999"}, []), []);
  }
});

test("有同牙系的尺寸時，快選不混入其他牙系", () => {
  const state = {mode:"thread",side:"internal",standard:"UNC",threadQuery:"1/"};
  const rows = selector.getThreads({...state,query:state.threadQuery});
  assert.ok(rows.length > 1);
  assert.deepEqual(mccSuggestions(selector, state, rows), rows);
  assert.deepEqual(mccSuggestions(selector, state, rows.slice(0,1)), []);
});

test("switching application can preserve a metric size written as 1 versus 1.0 in the source", () => {
  assert.equal(normalizeSearch("M6 × 1"), normalizeSearch("M6 × 1.0"));
  const internal = selector.getThreads({ side: "internal", standard: "M", query: "M6x1" })[0];
  const external = selector.getThreads({ side: "external", standard: "M" }).find(row => normalizeSearch(row.size) === normalizeSearch(internal.size));
  assert.ok(external);
  assert.deepEqual(sorted(external.insertIds), sorted(["R06007-06810", "R06010-08510", "R06010-10010"]));
});

// 僅供測試定位來源列：M6 × 1 與 M6 x 1.0 為同一個原表規格。
const canonicalSize = value => String(value).replace(/(\d+)\.0+(?=\D|$)/g, "$1").replace(/[×x]/gi, "x").replace(/\s+/g, "").toUpperCase();
function sourceRow(side, standard, size) {
  const rows = data.rows.filter(row => row.side === side && row.standard === standard && canonicalSize(row.size) === canonicalSize(size));
  assert.equal(rows.length, 1, `Expected one merged source row: ${side}/${standard}/${size}`);
  return rows[0];
}
function assertCandidates(side, standard, size, insertIds, page) {
  const row = sourceRow(side, standard, size);
  assert.deepEqual(sorted(row.insertIds), sorted(insertIds), `${side}/${standard}/${size}`);
  assert.equal(row.page, page, `Wrong source page: ${side}/${standard}/${size}`);
  assert.deepEqual(sorted(selector.getInserts({ threadId: row.id }).map(insert => insert.id)), sorted(insertIds));
}

test("source revision, all eight thread families, both sides and six source pages are retained", () => {
  assert.equal(String(data.source.revision), "202604");
  assert.match(data.source.url, /Quick_Pick_for_MCC_Thread_insert\.pdf$/);
  const standards = ["M", "MF", "UNC", "UNF", "UNEF", "G", "PT", "NPT"];
  assert.deepEqual(sorted(data.standards.map(item => item.id)), sorted(standards));
  for (const side of ["internal", "external"]) {
    assert.deepEqual(sorted(new Set(data.rows.filter(row => row.side === side).map(row => row.standard))), sorted(standards));
  }
  assert.deepEqual(sorted(new Set(data.rows.map(row => row.page))), [1, 2, 3, 4, 5, 6]);
  assert.ok(data.rows.length > 100, "The source contains more than the small metric example tables.");
});

test("customer PDF source stays on site and its bytes match the recorded source checksum", () => {
  // 對客連結必須是單一斜線開頭的站內路徑；外站網址僅保留於維護來源欄位。
  assert.match(data.source.url, /^\/(?!\/)/, "Customer source link must be root-relative.");
  const sourceUrl = new URL(data.source.url, "https://source-check.invalid");
  assert.equal(sourceUrl.origin, "https://source-check.invalid");
  assert.equal(sourceUrl.search, "");
  assert.equal(sourceUrl.hash, "");
  assert.equal(sourceUrl.pathname, "/Products/MCCThreadMill/downloads/Quick_Pick_for_MCC_Thread_insert.pdf");
  assert.equal(data.source.originalUrl, "https://nine9.jic-tools.com.tw/upload_files/download/Quick_Pick_thread_type/Quick_Pick_for_MCC_Thread_insert.pdf");

  const siteRoot = path.resolve(__dirname, "../../..");
  const pdfPath = path.resolve(siteRoot, decodeURIComponent(sourceUrl.pathname).slice(1));
  assert.ok(pdfPath.startsWith(`${siteRoot}${path.sep}`), "Source PDF must resolve inside this site.");
  assert.ok(fs.existsSync(pdfPath), `Missing on-site source PDF: ${pdfPath}`);
  assert.ok(fs.statSync(pdfPath).isFile(), "On-site source must be a file.");
  assert.match(data.source.sha256, /^[a-f\d]{64}$/i, "Source checksum must be a SHA-256 value.");
  const checksum = crypto.createHash("sha256").update(fs.readFileSync(pdfPath)).digest("hex");
  assert.equal(checksum, data.source.sha256.toLowerCase(), "PDF bytes differ from the source used to build the selector.");
});

test("all source keys are unique, candidates are merged, and IDs resolve to positive catalog diameters", () => {
  const recordIds = new Set(), sourceKeys = new Set();
  const insertMap = new Map(data.inserts.map(insert => [insert.id, insert]));
  assert.equal(insertMap.size, 17, "Quick Pick includes 17 distinct insert part numbers.");
  assert.equal(insertMap.size, data.inserts.length);
  for (const insert of data.inserts) assert.ok(Number.isFinite(insert.diameter) && insert.diameter > 0, insert.id);
  for (const row of data.rows) {
    assert.ok(["internal", "external"].includes(row.side), `Unknown thread side ${row.side}`);
    assert.ok(data.standards.some(standard => standard.id === row.standard), `Unknown standard ${row.standard}`);
    assert.ok(typeof row.id === "string" && row.id.length > 0);
    assert.ok(!recordIds.has(row.id), `Duplicate row ID ${row.id}`);
    recordIds.add(row.id);
    const key = [row.side, row.standard, canonicalSize(row.size)].join("|");
    assert.ok(!sourceKeys.has(key), `Duplicate unmerged source row ${key}`);
    sourceKeys.add(key);
    assert.ok(row.insertIds.length > 0, key);
    assert.equal(new Set(row.insertIds).size, row.insertIds.length, `Duplicate candidate ${key}`);
    for (const id of row.insertIds) assert.ok(insertMap.has(id), `Missing insert ${id} for ${key}`);
    assert.ok(row.side === "internal" ? row.page >= 1 && row.page <= 3 : row.page >= 4 && row.page <= 6, `Wrong page/side ${key}`);
  }
});

test("M6 x 1 has distinct internal and external candidates; M8 also changes with side", () => {
  assertCandidates("internal", "M", "M6 x 1", ["R06005-05010"], 2);
  assertCandidates("external", "M", "M6 x 1", ["R06007-06810", "R06010-08510", "R06010-10010"], 5);
  assertCandidates("internal", "M", "M8 x 1.25", ["R06007-06810"], 2);
  assertCandidates("external", "M", "M8 x 1.25", ["R06010-10010"], 5);
});

test("metric fine pitch candidates and bottom-of-column continuation rows match pages 1 and 4", () => {
  assertCandidates("internal", "MF", "MF8 x 0.75", ["R06005-05006"], 1);
  assertCandidates("internal", "MF", "MF8 x 1", ["R06005-05010", "R06007-06810"], 1);
  assertCandidates("internal", "MF", "MF10 x 1.25", ["R06007-06810", "R06010-08510"], 1);
  assertCandidates("internal", "MF", "MF50 x 2", ["R06010-10010"], 1);
  assertCandidates("internal", "MF", "MF80 x 2", ["R06010-10010"], 1);
  assertCandidates("external", "MF", "MF4 x 0.5", ["R06005-05006"], 4);
  assertCandidates("external", "MF", "MF6 x 0.75", ["R06005-05010", "R06007-06810", "R06010-08510"], 4);
  assertCandidates("external", "MF", "MF8 x 1", ["R06007-06810", "R06010-08510", "R06010-10010"], 4);
  assertCandidates("external", "MF", "MF10 x 1.25", ["R06010-10010"], 4);
  assertCandidates("external", "MF", "MF50 x 1.5", ["R06010-10010"], 4);
});

test("UNC dedicated inserts are not replaced with generic pitch-compatible inserts", () => {
  assertCandidates("internal", "UNC", "UNC 1/4-20", ["R06005-05012"], 2);
  assertCandidates("internal", "UNC", "UNC 5/16-18", ["R06005-05613"], 2);
  assertCandidates("internal", "UNC", "UNC 3/8-16", ["R06007-07216"], 2);
  assertCandidates("internal", "UNC", "UNC 7/16-14", ["R06010-09020"], 2);
  assertCandidates("internal", "UNC", "UNC 1/2-13", ["R06010-09522", "R06010-10010"], 2);
  assertCandidates("internal", "UNC", "UNC 9/16-12", ["R06010-10024"], 2);
  assertCandidates("external", "UNC", "UNC 1/4-20", ["R06010-10010"], 5);
});

test("UNF and UNEF retain side-specific multi-candidate merged cells", () => {
  assertCandidates("internal", "UNF", "UNF 1/4-28", ["R06005-05006", "R06005-05010"], 2);
  assertCandidates("external", "UNF", "UNF 1/4-28", ["R06007-06810", "R06010-08510"], 5);
  assertCandidates("internal", "UNEF", "UNEF 1/4-32", ["R06005-05006"], 2);
  assertCandidates("external", "UNEF", "UNEF 1/4-32", ["R06005-05010", "R06007-06810", "R06010-08510"], 6);
  assertCandidates("internal", "UNEF", "UNEF 1 11/16-18", ["R06010-08510", "R06010-10010"], 2);
  assertCandidates("external", "UNEF", "UNEF 1 11/16-18", ["R06010-10010"], 6);
});

test("parallel G and tapered PT/NPT use their own catalog diameters on both sides", () => {
  for (const [side, page] of [["internal", 3], ["external", 6]]) {
    assertCandidates(side, "G", "G (PF) 1/16", ["R05507-06512"], page);
    assertCandidates(side, "G", "G (PF) 1/8", ["R05507-06512"], page);
    assertCandidates(side, "G", "G (PF) 1/4", ["R05510-10018"], page);
    assertCandidates(side, "PT", "PT 1/4", ["R05510-09516"], page);
    assertCandidates(side, "PT", "PT 1/2", ["R05510-10025"], page);
    assertCandidates(side, "NPT", "NPT 1/4", ["R06010-09808"], page);
    assertCandidates(side, "NPT", "NPT 1/2", ["R06010-10810"], page);
  }
  for (const [id, diameter] of [["R05507-06512", 6.56], ["R05510-09516", 9.5], ["R06010-09808", 9.8], ["R06010-10810", 10.8]]) {
    assert.equal(selector.getInsert(id).diameter, diameter);
  }
  assert.equal(selector.getStandard("G").kind, "parallel");
  assert.equal(selector.getStandard("PT").kind, "tapered");
  assert.equal(selector.getStandard("NPT").angle, 60);
});

test("every forward candidate is reverse-searchable and reverse results contain no extra relation", () => {
  for (const row of data.rows) {
    assert.equal(selector.getRow(row.id)?.id, row.id);
    assert.deepEqual(sorted(selector.getInserts({ threadId: row.id }).map(insert => insert.id)), sorted(row.insertIds));
    for (const insertId of row.insertIds) {
      const reverse = selector.getThreads({ side: row.side, standard: row.standard, insertId });
      assert.ok(reverse.some(item => item.id === row.id), `Lost reverse relation ${row.id}/${insertId}`);
      assert.ok(reverse.every(item => item.side === row.side && item.standard === row.standard && item.insertIds.includes(insertId)));
    }
  }
});

test("keyboard-friendly search normalizes spaces and multiplication signs without mixing thread families", () => {
  assert.equal(normalizeSearch("M6 × 1"), normalizeSearch("m6x1"));
  const expected = sourceRow("internal", "M", "M6x1");
  const matches = selector.getThreads({ side: "internal", standard: "M", query: "M6x1" });
  assert.ok(matches.some(row => row.id === expected.id));
  assert.ok(matches.every(row => row.side === "internal" && row.standard === "M"));
  assert.deepEqual(selector.getInserts({ query: "r06005-05010" }).map(insert => insert.id), ["R06005-05010"]);
});

test("unlisted thread sizes and unknown identifiers remain empty instead of extrapolating a match", () => {
  // 空結果表示此版選用表未列出，不能把它解讀為工件一定無法加工。
  assert.equal(selector.getThreads({ side: "internal", standard: "M", query: "M20x2.5" }).length, 0);
  assert.equal(selector.getThreads({ side: "external", standard: "PT", query: "PT 2" }).length, 0);
  assert.equal(selector.getThreads({ side: "internal", insertId: "R-NOT-IN-CATALOG" }).length, 0);
  assert.equal(selector.getInserts({ threadId: "not-a-catalog-row" }).length, 0);
  assert.equal(selector.getInserts({ query: "not-a-catalog-insert" }).length, 0);
  assert.ok(selector.getRow("not-a-catalog-row") == null);
});
