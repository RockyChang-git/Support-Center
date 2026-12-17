/* 點鑽、中心鑽和雕刻工具共用的操作介面。原工具仍負責篩選、計算和分享參數。 */
(() => {
  "use strict";
  const page = document.querySelector("main[data-precision]");
  if (!page) return;
  const find = selector => page.querySelector(selector);
  const engraving = page.dataset.precision === "engraving";
  window.NINE9_I18N?.register({
    "e.g. 0.5": ["例如 0.5", "例 0.5"],
    "Setup sections": ["快速前往設定區", "設定項目に移動"],
    "Setup": ["條件", "条件"],
    "Tool": ["刀具", "工具"],
    "Diagram": ["圖面", "図面"],
    "Results": ["結果", "結果"],
    "Review inputs": ["前往需修正的欄位", "入力内容を確認"],
    "Enlarge drawing": ["放大圖面", "図面を拡大"]
  });
  function button(label, className) {
    const el = document.createElement("button");
    el.type = "button";
    el.className = className;
    el.textContent = label;
    return el;
  }

  // 雕刻條件與刀具選型放在同一欄，桌機可在調整寬深時同時查看切削結果。
  if (engraving) find(".tool-panel").before(find(".job-panel"));

  // 不寫入網址雜湊，保留原有的設定分享連結。ACE 切換加工方式後重新取得可見的圖。
  const sections = [
    ["Setup", () => find(".job-panel, form.surface"), "M2 5h5m4 0h7M2 15h9m4 0h3M7 3h4v4H7zM11 13h4v4h-4z"],
    ["Tool", () => find(".tool-panel") || page.querySelectorAll(".condition-group")[1], "M5 2h10v6H5zM3 8h14M7 8v7l3 3 3-3V8M7 13l6-3"],
    ["Diagram", () => find(".diagram-panel, figure.surface:not([hidden])"), "M2 2h16v16H2zM5 5l5 10 5-10M5 10h10"],
    ["Results", () => find(".result-panel, .cutting-panel"), "M3 2v15h15M7 13V9m4 4V5m4 8V7"]
  ];
  const nav = document.createElement("nav");
  nav.className = "pd-jumps";
  nav.setAttribute("aria-label", "Setup sections");
  sections.forEach(([title, target, iconPath]) => {
    const jump = button(title, "pd-jump");
    const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    icon.setAttribute("aria-hidden", "true");
    icon.setAttribute("viewBox", "0 0 20 20");
    const path = document.createElementNS(icon.namespaceURI, "path");
    path.setAttribute("d", iconPath);
    icon.append(path);
    jump.prepend(icon);
    jump.addEventListener("click", () => {
      const panel = target();
      if (!panel || panel.closest("[hidden]")) return;
      panel.tabIndex = -1;
      panel.focus({preventScroll: true});
      panel.scrollIntoView({block: "start"});
    });
    nav.append(jump);
  });
  find("header").after(nav);
  const workspace = find("#workspace");
  if (workspace) {
    const reflectLoading = () => { nav.hidden = workspace.hidden; sync(); };
    new MutationObserver(reflectLoading).observe(workspace, {attributes: true, attributeFilter: ["hidden"]});
    nav.hidden = workspace.hidden;
  }

  // 選項來自原生下拉選單。選項多時保留原生操作，避免擠壓型號、材料與尺寸。
  function addChoices(select) {
    const label = find('label[for="' + select.id + '"]');
    if (!label) return;
    const group = document.createElement("div");
    group.className = "pd-choices";
    group.setAttribute("role", "group");
    label.id ||= "pd-label-" + select.id;
    group.setAttribute("aria-labelledby", label.id);
    group.setAttribute("translate", "no");
    select.after(group);
    let last = "";
    function reflect() {
      const choices = Array.from(select.options).filter(option => !option.hidden);
      const useButtons = !select.disabled && !select.hidden && choices.some(option => option.selected) &&
        choices.length >= 2 && choices.length <= 4;
      select.classList.toggle("pd-native", useButtons);
      group.hidden = !useButtons;
      if (!useButtons) return;
      group.setAttribute("aria-invalid", select.getAttribute("aria-invalid") || "false");
      const description = select.getAttribute("aria-describedby");
      if (description) group.setAttribute("aria-describedby", description);
      const key = JSON.stringify(choices.map(option => [option.value, option.label]));
      if (last !== key) {
        const hadFocus = group.contains(document.activeElement);
        last = key;
        group.replaceChildren(...choices.map(option => {
          const choice = button(option.label, "pd-choice");
          choice.addEventListener("click", () => {
            if (select.disabled || select.value === option.value) return;
            select.value = option.value;
            select.dispatchEvent(new Event("change", {bubbles: true}));
          });
          return choice;
        }));
        if (hadFocus) group.children[choices.findIndex(opt => opt.selected)]?.focus({preventScroll: true});
      }
      choices.forEach((option, i) => {
        const choice = group.children[i];
        choice.disabled = option.disabled;
        choice.setAttribute("aria-pressed", String(option.selected));
      });
    }
    // 原工具會在材料、工法切換和範例載入時重建選項，翻譯器也會更新文字。
    new MutationObserver(reflect).observe(select, {
      subtree: true, childList: true, characterData: true,
      attributes: true, attributeFilter: ["disabled", "hidden", "selected", "label", "aria-invalid", "aria-describedby"]
    });
    reflect();
    return reflect;
  }
  const refresh = Array.from(page.querySelectorAll("select:is(#operation, #angle, #standard, #form, #insertSize)"), addChoices);
  // 點鑽及中心鑽依原有色標寫入 ISO。雕刻取各系列 cutting-data.json 的「ISO · 材料名」。
  // 僅讀取現有選項，略過未列入型錄的分享網址選項，不跨系列補入其他材料。
  const material = find("#material");
  if (material && window.Nine9Cutting?.materials) {
    let refreshMaterial;
    let previous = "";
    function attachMaterials() {
      const items = [];
      for (const option of material.options) {
        if (!option.value || option.hidden || option.disabled) continue;
        const entry = engraving && /^([PMKNSH])\s*·\s*(.+)$/.exec(option.label.trim());
        const iso = entry ? entry[1] : option.dataset.iso;
        if (/^[PMKNSH]$/.test(iso)) items.push({value:option.value, iso, label:entry ? entry[2] : option.label});
      }
      const key = JSON.stringify(items);
      if (key !== previous && (items.length || previous)) {
        previous = key;
        refreshMaterial = window.Nine9Cutting.materials(material, items);
      }
      refreshMaterial?.();
    }
    new MutationObserver(attachMaterials).observe(material, {childList:true, subtree:true, characterData:true});
    attachMaterials();
    // 載入範例與重設會直接寫入 select.value，沒有原生 change 事件。
    refresh.push(() => refreshMaterial?.());
    page.addEventListener("reset", sync);
  }
  function sync() { queueMicrotask(() => refresh.forEach(update => update?.())); }
  page.addEventListener("change", sync);
  page.addEventListener("click", sync);
  // 以 Enter 查料號也會直接改變標準或角度，沒有原生 change 事件。
  find("#partLookup")?.addEventListener("keydown", event => { if (event.key === "Enter") sync(); });
  document.addEventListener("nine9:languagechange", sync);
  document.addEventListener("DOMContentLoaded", sync);

  // 利用原計算器標出的錯誤定位，避免在共用介面重做各產品的輸入規則。
  function firstIssue() {
    if (engraving) return find("#jobErrors:not([hidden])") ? find("#jobForm input") : null;
    const bad = find('form :is(input,select)[aria-invalid="true"]:enabled:not([hidden], [hidden] *)');
    return bad?.classList.contains("pd-native") ? bad.nextElementSibling.querySelector("button:enabled") : bad;
  }
  const review = button("Review inputs", "pd-zoom pd-review");
  find("#copyButton").before(review);
  review.addEventListener("click", () => {
    const field = firstIssue();
    field?.focus({preventScroll: true});
    field?.scrollIntoView({block: "center"});
  });
  function reflectIssues() {
    review.hidden = !firstIssue();
    nav.children[2].disabled = !sections[2][1]();
  }
  for (const panel of page.querySelectorAll("form, figure.surface, #jobErrors")) {
    new MutationObserver(reflectIssues).observe(panel, {
      attributes: true, subtree: true, attributeFilter: ["hidden", "aria-invalid", "disabled"]
    });
  }
  reflectIssues();

  // 雕刻已有獨立放大圖。其餘工具共用檢視器，標題按鈕與圖面皆可用鍵盤操作。
  if (engraving || typeof HTMLDialogElement === "undefined") return;
  for (const figure of page.querySelectorAll("figure.surface")) {
    const drawing = figure.querySelector("#diagramCanvas, svg");
    if (!drawing) continue;
    const heading = figure.querySelector("h2");
    heading.classList.add("n9-diagram-heading");
    figure.querySelector("figcaption")?.classList.add("n9-diagram-caption");
    const zoom = button("Enlarge drawing", "pd-zoom");
    zoom.setAttribute("aria-haspopup", "dialog");
    zoom.dataset.diagramZoom = drawing.id;
    heading.parentElement.append(zoom);

    // ACE 原地更新 SVG。其他產品會替換圖面，i-Center 的尺寸表則留在按鈕外。
    function attachDrawing() {
      const svg = drawing.matches("svg") ? drawing : drawing.querySelector("svg");
      zoom.disabled = !svg;
      if (!svg || svg.parentElement.classList.contains("pd-drawing")) return;
      const target = button("", "pd-drawing n9-diagram");
      target.dataset.diagramZoom = drawing.id;
      target.setAttribute("aria-label", "Enlarge drawing");
      target.setAttribute("aria-haspopup", "dialog");
      const description = svg.getAttribute("aria-labelledby");
      if (description) target.setAttribute("aria-describedby", description);
      svg.replaceWith(target);
      target.append(svg);
    }
    attachDrawing();
    if (drawing.id === "diagramCanvas") new MutationObserver(attachDrawing).observe(drawing, {childList: true});
  }
})();
