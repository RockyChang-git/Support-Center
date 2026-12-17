/* Machining帶入只接受原表ID；牙規的內外牙、牙系與刀片須為同一筆已列配對。 */
function readMccInitialQuery(search, data, selector) {
  const params = new URLSearchParams(search);
  const keys = ["mode", "side", "standard", "threadId", "insertId", "material", "grade"];
  const result = { present: keys.some(key => params.has(key)), values: {}, invalid: [] };
  for (const [key, allowed] of [["mode", ["thread", "insert"]], ["side", ["internal", "external"]], ["standard", data.standards.map(item => item.id)]]) if (params.has(key)) {
    result.values[key] = allowed.includes(params.get(key)) ? params.get(key) : "";
    if (!allowed.includes(params.get(key))) result.invalid.push(key);
  }
  const row = params.has("threadId") ? data.rows.find(item => item.id === params.get("threadId")) : null;
  if (params.has("threadId")) {
    const compatible = row && (!params.has("side") || row.side === result.values.side) && (!params.has("standard") || row.standard === result.values.standard);
    result.values.threadId = compatible ? row.id : "";
    if (!compatible) result.invalid.push("threadId");
    if (compatible && !params.has("side")) result.values.side = row.side;
    if (compatible && !params.has("standard")) result.values.standard = row.standard;
  }
  if (params.has("insertId")) {
    const insert = data.inserts.find(item => item.id === params.get("insertId"));
    const compatible = insert && (!row || (result.values.threadId && row.insertIds.includes(insert.id)));
    result.values.insertId = compatible ? insert.id : "";
    if (!compatible) result.invalid.push("insertId");
  }
  if (params.has("standard") && result.values.standard && !data.rows.some(item => item.standard === result.values.standard && item.side === (result.values.side || "internal"))) {
    result.values.standard = "";
    result.invalid.push("standard");
  }
  if (params.has("material") || params.has("grade")) {
    // 使用同一份正式對照表驗證分享連結。舊連結若帶入矛盾的牌號，不套用其他材料替代。
    selector ||= (typeof createMccSelector === "function" ? createMccSelector : require("./core.js").createMccSelector)(data);
    const stock = selector.materials.find(item => item.id === params.get("material"));
    result.values.material = stock?.id || "";
    if (!stock) result.invalid.push("material");
    if (params.has("grade") && (!stock || params.get("grade") !== stock.grade)) result.invalid.push("grade");
  }
  return result;
}
// 目前牙系無結果時，另外找同一加工面的牙規，不自動更換標準或反轉內外牙。
function mccSuggestions(selector, state, visibleThreads) {
  const query = state.threadQuery.trim();
  if (state.mode !== "thread" || !query || visibleThreads.length === 1) return [];
  return visibleThreads.length ? visibleThreads : selector.getThreads({side:state.side,query});
}

/* 只畫已配對的加工面、刀片直徑及牙型角。以簡化牙距和斜度區分平行牙、錐牙，不推算底孔或干涉。 */
function renderMccProfile(side, standard, insert) {
  const internal = side === "internal";
  const title = internal ? "Internal thread" : "External thread";
  const angle = Number(standard.angle), diameter = Number(insert.diameter);
  if (!(angle > 0 && angle < 180 && diameter > 0 && Number.isFinite(diameter))) return "";
  const slope = Math.tan(angle * Math.PI / 360);
  const taper = standard.kind === "tapered" ? 4 : 0;
  const center = internal ? 99 : 111;
  function flank(edge, sign, end) {
    const shift = y => edge + sign * taper * (80 - y) / 56;
    const teeth = Array.from({length:7}, (_, index) => {
      const y = 32 + index * 16, offset = 9 * slope;
      return `L${shift(y - offset)} ${y - offset}L${shift(y) + sign * 9} ${y}L${shift(y + offset)} ${y + offset}`;
    }).join("");
    return `M${end} 24H${shift(24)}${teeth}L${shift(136)} 136H${end}`;
  }
  const detailY = 75, a = 48 * slope, r = 27 * slope;
  // 依原廠 PT Threading 的縮徑刀頸與薄碟周刃描繪。兩側刃尖仍對齊牙底，橘色保留給牙型。
  const upper = 80 - 13 * slope, lower = 80 + 13 * slope;
  return `<title id="applicationDiagramTitle">${title} insert selection</title><desc id="applicationDiagramDescription">${title} application schematic. Blue is the workpiece and orange is the selected insert. This drawing does not calculate clearance or depth.</desc>
    <defs>
      <pattern id="mccHatch" width="6" height="6" patternUnits="userSpaceOnUse">
        <rect width="6" height="6" fill="#e1effa"/><path d="M-1 1L1 -1M0 6L6 0M5 7L7 5" stroke="#aecde6" stroke-width=".9"/>
      </pattern>
      <linearGradient id="mccSteel">
        <stop stop-color="#57636e"/><stop offset=".16" stop-color="#aab3bc"/>
        <stop offset=".42" stop-color="#89959e"/><stop offset=".8" stop-color="#eaf0f6"/><stop offset="1" stop-color="#97a4af"/>
      </linearGradient>
      <linearGradient id="mccDisc">
        <stop stop-color="#3b4753"/><stop offset=".22" stop-color="#e4ebf2"/><stop offset=".42" stop-color="#778795"/>
        <stop offset=".49" stop-color="#fff"/><stop offset=".57" stop-color="#697684"/><stop offset=".69" stop-color="#dce3e9"/>
        <stop offset=".86" stop-color="#4c5864"/><stop offset="1" stop-color="#adb7c0"/>
      </linearGradient>
      <marker id="mccArrow" viewBox="0 0 6 6" refX="6" refY="3" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M6 3L0 0v6z" fill="#0067ad"/></marker>
    </defs>
    <g fill="url(#mccHatch)" stroke="#527793" stroke-width="1.4" stroke-linejoin="round">
      <path d="${internal ? flank(45,-1,7) + flank(128,1,164) : flank(82,-1,7)}"/>
    </g>
    <g transform="translate(${center} 0)">
      <path d="M-28 6H28V19L24 33V64Q0 66 -24 64V33L-28 19Z" fill="url(#mccSteel)" stroke="#455766"/>
      <path d="M-28 19Q0 21 28 19L24 33Q0 35 -24 33Z" fill="#1e2936" opacity=".39"/>
      <path d="M-24 33Q0 35 24 33" fill="none" stroke="#fff" opacity=".75"/>
      <path d="M-24 64Q0 66 24 64V89Q0 94 -24 89Z" fill="url(#mccDisc)" stroke="#364652"/>
      <path d="M-38 80L-25 ${upper}L-19 75L-22 89L-25 ${lower}ZM38 80L25 ${upper}L20 75L23 89L25 ${lower}Z" fill="#596675" stroke="#374451"/>
      <path d="M-38 80L-25 ${upper}L-19 75ZM38 80L25 ${upper}L20 75Z" fill="#d1dae3"/>
      <path d="M-11 76Q-4 71 6 75L-1 86L-16 85ZM13 75L22 73L30 83L19 86Z" fill="url(#mccSteel)" stroke="#56626f"/>
      <path d="M-16 85L-1 86L5 91L-10 90ZM13 75L19 86L13 90Z" fill="#35404e"/>
      <path d="M-25 ${upper}L-38 80L-25 ${lower}M25 ${upper}L38 80L25 ${lower}" fill="none" stroke="#f05a1a" stroke-width="2" stroke-linejoin="round"/>
      <path d="M0 94V128" stroke="#64849d" stroke-dasharray="7 3 1 3"/>
      <path d="M-38 85V123M38 85V123" stroke="#0067ad"/>
      <path d="M-38 116H38" stroke="#0067ad" stroke-width="1.3" marker-start="url(#mccArrow)" marker-end="url(#mccArrow)"/>
    </g>
    <circle cx="${internal ? 137 : 73}" cy="80" r="10" fill="none" stroke="#0067ad" stroke-dasharray="3 2"/>
    <path d="M${internal ? '145 74L177 58' : '77 89L103 103H155L182 95'}" fill="none" stroke="#0067ad" stroke-dasharray="3 3"/>
    <circle cx="216" cy="75" r="43" fill="#fff" stroke="#96bbd6" stroke-width="1.5"/>
    <path d="M193 ${detailY - a}L241 75L193 ${detailY + a}Z" fill="#ffeadb"/>
    <path d="M193 ${detailY - a}L241 75L193 ${detailY + a}" stroke="#f05a1a" stroke-width="3" fill="none" stroke-linejoin="round"/>
    <path d="M214 ${detailY - r}Q206 75 214 ${detailY + r}" fill="none" stroke="#0067ad" stroke-width="1.2" marker-start="url(#mccArrow)" marker-end="url(#mccArrow)"/>
    <g text-anchor="middle" font-family="Arial,sans-serif" font-weight="bold" font-size="17" fill="#0067ad">
      <text x="${center}" y="158">ØD ${Number(diameter.toFixed(2))} mm</text>
      <text x="216" y="142">${angle}°</text>
    </g>`;
}
if (typeof module === "object" && module.exports) module.exports = { readMccInitialQuery, mccSuggestions, renderMccProfile };

/* UI 僅呈現型錄確切配對；純查詢集中在 core.js，未核對的切削數據不預填。 */
if (typeof document !== "undefined") (() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const selector = createMccSelector(MCC_QUICK_PICK);
  // 由目前站點解析網址，讓預覽、正式網域與複製內容都指向同一份站內 PDF。
  const sourceURL = new URL(MCC_QUICK_PICK.source.url, window.location.href);
  const escapeHTML = value => String(value ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#039;");
  const numberText = value => String(Number(value.toFixed(2)));
  const state = { mode: "thread", side: "internal", standard: "M", threadId: "", insertId: "R06005-05010", chosenInsert: "", threadQuery: "", insertQuery: "", reverseQuery: "", material:"", limit: 12 };
  const cuttingURL = new URL("./sources/MCC-Mill-p092-097.pdf#page=6", window.location.href);
  $("material").innerHTML = '<option value="">Choose a work material</option>' + selector.materials.map(item =>
    `<option value="${escapeHTML(item.id)}">${escapeHTML(item.label)}</option>`).join("");
  const syncMaterials = window.Nine9Cutting.materials($("material"),
    selector.materials.map(({id,iso,label}) => ({value:id,iso,label})));
  let visibleThreads = [];
  let copyText = "";
  let initialQueryIssues = [];
  let initialized = false;

  // 只保存目前有效的完整配對。切換刀片、材料或重設時，不沿用舊牌號或他種牙規的查詢參數。
  function syncSelectionLink(row, insert) {
    if (!initialized || !window.history?.replaceState) return;
    const url = new URL(window.location.href);
    for (const key of ["mode","side","standard","threadId","insertId","material","grade"]) url.searchParams.delete(key);
    if (row && insert) {
      const params = {mode:state.mode, side:row.side, standard:row.standard, threadId:row.id, insertId:insert.id, material:state.material};
      for (const [key,value] of Object.entries(params)) if (value) url.searchParams.set(key,value);
    }
    if (url.href !== window.location.href) window.history.replaceState(window.history.state,"",url);
  }

  function setOptions(field, entries, selected, emptyLabel) {
    field.innerHTML = entries.length ? entries.map(([value, label]) => `<option value="${escapeHTML(value)}">${escapeHTML(label)}</option>`).join("") : `<option value="">${escapeHTML(emptyLabel)}</option>`;
    field.disabled = !entries.length;
    field.value = entries.some(([value]) => value === selected) ? selected : initialQueryIssues.length ? "" : entries[0]?.[0] || "";
    return field.value;
  }

  // 改用可直接點選的牙系按鈕。輸入搜尋詞不重建按鈕，保留鍵盤焦點。
  function showStandards(entries) {
    const host = $("standardChoices");
    const signature = JSON.stringify(entries.map(entry => entry[0]));
    if (host.dataset.signature !== signature) {
      host.dataset.signature = signature;
      host.innerHTML = entries.map(([value,label]) =>
        `<button type="button" data-standard="${escapeHTML(value)}" title="${escapeHTML(label)}">${escapeHTML(value || label)}</button>`
      ).join("");
    }
    for (const button of host.children) button.setAttribute("aria-pressed", String(state.standard === button.dataset.standard));
    const standard = selector.getStandard(state.standard);
    $("standardName").textContent = standard?.label || "";
    $("standardHint").textContent = standard ? `${standard.angle}° · ${standard.kind === "tapered" ? "Tapered thread" : "Parallel thread"}` : "Shows this insert’s listed thread standards.";
  }

  // 只顯示同一加工面已列出的尺寸，其他牙系的結果須由使用者明確點選後才切換。
  function suggestSizes() {
    const options = initialQueryIssues.length ? [] : mccSuggestions(selector,state,visibleThreads);
    const other = Boolean(options.length && !visibleThreads.length);
    $("sizeSuggestions").hidden = !options.length;
    $("threadSelect").parentElement.hidden = other;
    if (!options.length) return false;
    $("suggestionTitle").textContent = other ? "Other matching standards" : "Choose a listed size";
    $("sizeChoices").innerHTML = options.map(row =>
      `<button type="button" data-size="${escapeHTML(row.id)}" aria-pressed="${row.id === state.threadId}">${escapeHTML(row.size)}</button>`
    ).join("");
    return other;
  }

  function updateFilters() {
    $("material").value = state.material;
    syncMaterials();
    const reverse = state.mode === "insert";
    $("threadFields").hidden = reverse;
    $("insertFields").hidden = !reverse;
    $("reverseThreadFilter").hidden = !reverse;
    $("standardLabel").textContent = `${reverse ? "03" : "02"} · Thread standard`;
    document.querySelectorAll("[data-mode]").forEach(button => button.setAttribute("aria-pressed", String(button.dataset.mode === state.mode)));
    document.querySelectorAll("[data-side]").forEach(button => button.setAttribute("aria-pressed", String(button.dataset.side === state.side)));

    if (reverse) {
      const options = selector.getInserts({ query: state.insertQuery });
      state.insertId = setOptions($("insertSelect"), options.map(insert => [insert.id, `${insert.id} · Ø${numberText(insert.diameter)} mm`]), state.insertId, "No listed insert");
    }
    const standards = reverse && !state.insertId ? [] : MCC_QUICK_PICK.standards.filter(standard => selector.getThreads({ side: state.side, standard: standard.id, insertId: reverse ? state.insertId : "" }).length);
    const standardEntries = standards.map(standard => [standard.id, standard.label]);
    if (reverse) standardEntries.unshift(["", "All listed standards"]);
    if (!initialQueryIssues.length && !standardEntries.some(([id]) => id === state.standard)) state.standard = standardEntries[0]?.[0] || "";
    showStandards(standardEntries);

    visibleThreads = reverse && !state.insertId ? [] : selector.getThreads({ side: state.side, standard: state.standard, insertId: reverse ? state.insertId : "", query: reverse ? state.reverseQuery : state.threadQuery });
    if (!reverse) {
      state.threadId = setOptions($("threadSelect"), visibleThreads.map(row => [row.id, row.size]), state.threadId, "No size listed for this search");
      const inserts = selector.getInserts({ threadId: state.threadId || "__none__" });
      if (!initialQueryIssues.length && !inserts.some(insert => insert.id === state.chosenInsert)) state.chosenInsert = inserts.length === 1 ? inserts[0].id : "";
    } else {
      if (!initialQueryIssues.length && !visibleThreads.some(row => row.id === state.threadId)) state.threadId = visibleThreads.length === 1 ? visibleThreads[0].id : "";
    }
  }

  // 共用 p.96 原始表，僅以 p.95 有明確對應的刀座比對，刀桿長度不可當成容許牙深。
  function renderHolders(seat) {
    const product = window.NINE9_CATALOG_PRODUCTS?.find(item => item.id === "mcc-deburring");
    const rows = product?.tables.find(table => table.columns[0] === "刀桿座")?.rows.filter(row => row[0] === seat) || [];
    $("holderList").hidden = !rows.length;
    $("holderSeat").textContent = seat || "";
    $("holderRows").innerHTML = rows.map(([,code,part,shank,d,d1,l1,l2,l]) =>
      `<li><strong>${escapeHTML(part)} · ${escapeHTML(code)}</strong><span>${shank === "鋼" ? "Steel shank" : "Carbide shank"}</span>
        <span>${escapeHTML(`Ød ${d} · Ød1 ${d1} · L1 ${l1} · L2 ${l2} · L ${l} mm`)}</span></li>`).join("");
  }

  // 未確認專用刀片的刃數與刀座時只顯示系列範圍，切換材料會同步清除舊計算值。
  function renderCutting(row, insert) {
    const setup = selector.getSetup(row.id,insert.id,state.material);
    const recommendation = $("recommendation");
    const pending = "Confirm the holder, order code and flute count for this insert. The values are for the thread milling family only.";
    const direction = row.standard === "PT"
      ? "55° PT is an exception. Confirm the cutting direction with Nine9."
      : "Nine9 recommends upward and outward thread milling. Check tool reach and clearance.";
    $("threadDirection").textContent = direction;
    renderHolders(selector.getSeat(insert.id));
    window.Nine9Cutting.mount($("threadCalculator"),setup?.calculation);
    recommendation.classList.toggle("is-pending",Boolean(state.material && !setup?.calculation));
    if (!setup) {
      recommendation.innerHTML = state.material ? '<strong>Pending manufacturer confirmation</strong>' :
        '<a href="#material">Choose a work material</a><span>View the grade and cutting ranges.</span>';
      return [direction];
    }
    const {stock, part, grade, coating, code, seat} = setup;
    const vc = `Vc ${stock.vc.join("–")} m/min`;
    const fz = `fz ${stock.feed.join("–")} mm/tooth`;
    recommendation.innerHTML = `<span>${setup.calculation ? "Recommended grade" : "Series grade · confirm this insert"}</span><strong>${escapeHTML(grade)}</strong>
      <span>${escapeHTML(part)}</span><span>${escapeHTML(coating)}</span>
      ${code ? `<span>${escapeHTML(code)} · ${escapeHTML(seat)}</span>` : ""}
      <small><span>${escapeHTML(stock.label)}</span> · ${escapeHTML(vc)} · <span>${escapeHTML(fz)}</span>
        <a href="./sources/MCC-Mill-p092-097.pdf#page=6" target="_blank" rel="noopener">MCC Mill · p. 97 ↗</a></small>
      ${setup.calculation ? "" : `<small>${escapeHTML(pending)}</small>`}`;
    return [stock.label, `${part} · ${grade}`, coating, code ? `${code} · ${seat} · Z = 6` : pending,
      vc, fz, direction, cuttingURL.href];
  }

  function renderDetail() {
    const row = selector.getRow(state.threadId);
    const insert = selector.getInsert(state.mode === "thread" ? state.chosenInsert : state.insertId);
    const valid = Boolean(row && insert && row.insertIds.includes(insert.id));
    $("selectionDetail").hidden = !valid;
    $("copyFeedback").textContent = "";
    copyText = "";
    if (!valid) {
      syncSelectionLink();
      $("recommendation").replaceChildren();
      $("threadCalculator").replaceChildren();
      return;
    }
    syncSelectionLink(row,insert);
    const standard = selector.getStandard(row.standard);
    const side = state.side === "internal" ? "Internal" : "External";
    $("selectedModel").textContent = insert.id;
    $("selectedThread").textContent = `${side} thread · ${row.size}`;
    $("selectedDiameter").textContent = `Ø${numberText(insert.diameter)} mm`;
    $("selectedForm").textContent = `${standard.angle}° · ${standard.kind === "tapered" ? "Tapered" : "Parallel"}`;
    const pageURL = new URL(sourceURL.href);
    pageURL.hash = `page=${row.page}`;
    $("rowSourceLink").href = pageURL.href;
    $("rowSourceLink").textContent = `Quick Pick · p. ${row.page} ↗`;
    $("applicationHeading").textContent = side + " thread";
    $("applicationCaption").textContent = `${row.size} · ${insert.id} · ØD ${numberText(insert.diameter)} mm`;
    $("applicationDiagram").innerHTML = renderMccProfile(row.side, standard, insert);
    const cutting = renderCutting(row, insert);
    copyText = [`MCC Thread Mill | Quick Pick selection`, `${side} thread: ${row.size}`, `Insert: ${insert.id} | ØD: ${numberText(insert.diameter)} mm`, `${standard.angle}° ${standard.kind} thread`, ...cutting, `Source: ${MCC_QUICK_PICK.source.title}, ${MCC_QUICK_PICK.source.revision}, p. ${row.page}`, pageURL.href].join("\n");
  }

  function renderResults({ restoring = false } = {}) {
    if (!restoring) initialQueryIssues = [];
    const otherStandards = suggestSizes();
    if (initialQueryIssues.length) {
      $("resultCount").textContent = "0 restored matches";
      $("resultContext").textContent = `The supplied ${[...new Set(initialQueryIssues)].join(", ")} could not be matched to one listed pairing. Choose a listed condition or reset the selection.`;
      $("resultList").innerHTML = "";
      $("emptyState").hidden = false; $("moreButton").hidden = true; $("selectionDetail").hidden = true;
      copyText = "";
      return;
    }
    const reverse = state.mode === "insert";
    const row = selector.getRow(state.threadId);
    const inserts = reverse ? [] : selector.getInserts({ threadId: state.threadId || "__none__" });
    const total = reverse ? visibleThreads.length : inserts.length;
    $("resultsKicker").textContent = reverse ? "REVERSE LOOKUP" : "MATCHED IN QUICK PICK";
    $("resultsTitle").textContent = reverse ? "Listed thread sizes" : "Listed inserts";
    $("resultCount").textContent = `${total} ${reverse ? (total === 1 ? "size" : "sizes") : (total === 1 ? "insert" : "inserts")}`;
    const side = state.side === "internal" ? "Internal" : "External";
    $("resultContext").textContent = reverse ? `${side} thread · ${state.insertId || "No insert selected"}. Choose a listed size to inspect the pairing.` : row ? `${side} thread · ${row.size}. ${total > 1 ? "Select an insert to inspect this pairing." : "One insert is listed for this specification."}` : `${side} thread · no matching size in this edition.`;
    if (otherStandards) $("resultContext").textContent = "This size is listed under a different standard. Select a suggested size to see the matching inserts.";
    $("emptyState").hidden = total > 0 || otherStandards;
    $("backToList").hidden = !reverse || total < 4;
    $("moreButton").hidden = !reverse || total <= state.limit;
    if (reverse) {
      $("moreButton").textContent = `Show more sizes (${Math.min(state.limit, total)} of ${total})`;
      $("resultList").innerHTML = visibleThreads.slice(0, state.limit).map(item => `<button type="button" class="thread-choice" data-row="${escapeHTML(item.id)}" aria-pressed="${item.id === state.threadId}"><strong>${escapeHTML(item.size)}</strong><span>${escapeHTML(item.standard)} · p. ${item.page}</span><span aria-hidden="true">→</span></button>`).join("");
    } else {
      $("resultList").innerHTML = inserts.map(insert => {
        const setup = selector.getSetup(row.id,insert.id,state.material);
        return `<button type="button" class="insert-choice" data-insert="${escapeHTML(insert.id)}" aria-pressed="${insert.id === state.chosenInsert}"><span><strong>${escapeHTML(insert.id)}</strong>
          ${setup ? `<small class="fw-bold text-primary">${escapeHTML(setup.part)} · ${escapeHTML(setup.grade)}</small>${setup.calculation ? "" : "<small>Pending manufacturer confirmation</small>"}` : ""}
          <small>${insert.id === state.chosenInsert ? "Selected" : "Listed candidate"} · Quick Pick p. ${row.page}</small></span><span class="insert-diameter">Ø${numberText(insert.diameter)} <span>mm</span></span></button>`;
      }).join("");
    }
    renderDetail();
  }

  function render({ restoring = false } = {}) { if (!restoring) initialQueryIssues = []; updateFilters(); renderResults({ restoring }); }
  function reset() {
    state.material = "";
    Object.assign(state, { mode: "thread", side: "internal", standard: "M", threadId: MCC_QUICK_PICK.rows.find(row => row.side === "internal" && row.standard === "M" && normalizeSearch(row.size) === "m6x1")?.id || "", insertId: "R06005-05010", chosenInsert: "", threadQuery: "", insertQuery: "", reverseQuery: "", limit: 12 });
    ["threadSearch", "insertSearch", "reverseThreadSearch"].forEach(id => { $(id).value = ""; });
    render();
  }

  document.querySelectorAll("[data-mode]").forEach(button => button.addEventListener("click", () => {
    if (state.mode === button.dataset.mode) return;
    if (state.mode === "thread" && state.chosenInsert) state.insertId = state.chosenInsert;
    state.mode = button.dataset.mode;
    state.standard = state.mode === "insert" ? "" : selector.getRow(state.threadId)?.standard || "M";
    if (state.mode === "thread") state.chosenInsert = state.insertId;
    state.threadQuery = state.insertQuery = state.reverseQuery = "";
    ["threadSearch", "insertSearch", "reverseThreadSearch"].forEach(id => { $(id).value = ""; });
    state.limit = 12;
    render();
  }));
  document.querySelectorAll("[data-side]").forEach(button => button.addEventListener("click", () => {
    const previous = selector.getRow(state.threadId);
    state.side = button.dataset.side;
    state.threadId = selector.getThreads({ side: state.side, standard: state.standard }).find(row => normalizeSearch(row.size) === normalizeSearch(previous?.size))?.id || "";
    state.chosenInsert = "";
    state.limit = 12;
    render();
  }));
  $("standardChoices").addEventListener("click", event => {
    const button = event.target.closest("button[data-standard]");
    if (!button || (button.dataset.standard === state.standard && !initialQueryIssues.length)) return;
    state.standard = button.dataset.standard;
    state.threadId = state.chosenInsert = "";
    state.limit = 12;
    // 選擇其他牙系時移除舊牙系的尺寸搜尋，反查仍保留刀片型號。
    $("threadSearch").value = state.threadQuery = "";
    $("reverseThreadSearch").value = state.reverseQuery = "";
    render();
  });
  $("sizeChoices").addEventListener("click", event => {
    const row = selector.getRow(event.target.closest("button[data-size]")?.dataset.size);
    if (!row || row.side !== state.side) return;
    state.standard = row.standard;
    state.threadId = row.id;
    state.chosenInsert = "";
    $("threadSearch").value = state.threadQuery = "";
    render();
    $("threadSelect").focus({preventScroll:true});
  });
  $("threadSelect").addEventListener("change", event => { state.threadId = event.target.value; state.chosenInsert = ""; render(); });
  $("material").addEventListener("change", event => {
    state.material = event.target.value;
    initialQueryIssues = initialQueryIssues.filter(key => !["material","grade"].includes(key));
    renderResults({restoring:true});
  });
  $("insertSelect").addEventListener("change", event => { state.insertId = event.target.value; state.threadId = ""; state.limit = 12; render(); });
  [["threadSearch", "threadQuery"], ["insertSearch", "insertQuery"], ["reverseThreadSearch", "reverseQuery"]].forEach(([id, key]) => $(id).addEventListener("input", event => { state[key] = event.target.value; state.limit = 12; render(); }));
  $("resultList").addEventListener("click", event => {
    const button = event.target.closest("button[data-insert],button[data-row]");
    if (!button) return;
    if (button.dataset.insert) state.chosenInsert = button.dataset.insert;
    else state.threadId = button.dataset.row;
    renderResults();
    // 反查清單可能很長，點選後直接抵達完整規格；短清單則保持原焦點。
    if (!$("selectionDetail").hidden && (state.mode === "insert" || window.matchMedia("(max-width: 991.98px)").matches)) {
      $("detailTitle").focus({preventScroll:true});
      $("selectionDetail").scrollIntoView({block:"start"});
    } else {
      $("resultList").querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});
    }
  });
  $("moreButton").addEventListener("click", () => { state.limit += 12; renderResults(); });
  $("resetButton").addEventListener("click", reset);
  $("copyButton").addEventListener("click", async () => {
    if (!copyText) return;
    const snapshot = copyText;
    // 複製當下才翻譯文字，切換語言後不用重新計算，也不更動型號與來源網址。
    const translate = window.NINE9_I18N?.translate;
    const localized = translate ? snapshot.split("\n").map(line => /^https?:/.test(line) ? line : translate(line)).join("\n") : snapshot;
    try { await navigator.clipboard.writeText(localized); if (copyText === snapshot) $("copyFeedback").textContent = "Selection copied."; }
    catch { $("copyFeedback").textContent = "Copy is unavailable. You can select the displayed values."; }
  });
  $("sourceLink").href = sourceURL.href;
  $("sourceRevision").textContent = `${MCC_QUICK_PICK.source.revision.slice(0, 4)}.${MCC_QUICK_PICK.source.revision.slice(4)}`;
  $("sourceCount").textContent = `${MCC_QUICK_PICK.rows.length} thread entries · ${MCC_QUICK_PICK.inserts.length} insert models`;
  reset();
  const initialQuery = readMccInitialQuery(location.search, MCC_QUICK_PICK, selector);
  if (initialQuery.present) {
    Object.assign(state, initialQuery.values);
    if (Object.hasOwn(initialQuery.values, "insertId")) state.chosenInsert = initialQuery.values.insertId;
    initialQueryIssues = initialQuery.invalid;
    render({ restoring: true });
  }
  initialized = true;

  // 全站共用頁首頁尾；本頁只補齊手機選單狀態，不建立另一份 Header。
  async function loadLayout(part) {
    const response = await fetch(`../../${part}/${part}.html`);
    if (!response.ok) throw new Error(`Unable to load ${part}.`);
    $(`${part}-placeholder`).innerHTML = await response.text();
    if (part !== "header") return;
    const button = $("mobileMenuBtn"), nav = $("topNav");
    if (!button || !nav) return;
    button.setAttribute("aria-controls", "topNav");
    button.setAttribute("aria-expanded", "false");
    button.addEventListener("click", () => {
      const expanded = nav.classList.toggle("active");
      button.setAttribute("aria-expanded", String(expanded));
      button.setAttribute("aria-label", expanded ? "Close Menu" : "Open Menu");
    });
  }
  Promise.all([loadLayout("header"), loadLayout("footer")]).catch(error => console.warn(error.message));
})();
