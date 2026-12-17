/* 點鑽、雕刻只共用操作元件。角度、材料代號與實際配對由各自型錄及引擎提供。 */
(() => {
  "use strict";
  window.NINE9_I18N.register({
    "View results": ["查看結果", "結果を表示"],
    "Edit filters": ["調整篩選條件", "条件を変更"],
    "Remove filter": ["移除條件", "条件を解除"],
    "Filters": ["篩選條件", "絞り込み条件"],
    "Try an example": ["試用範例", "加工例を試す"],
    "Check your input": ["請檢查輸入的尺寸", "入力した寸法を確認してください"],
    "Some shared filters could not be applied. Check the fields.": ["連結中有無法套用的篩選條件，請檢查欄位。", "リンク内に適用できない条件があります。入力欄を確認してください。"]
  });
  const byId = id => document.getElementById(id);
  function element(tag, text) {
    const item = document.createElement(tag);
    item.textContent = text;
    return item;
  }

  // 用夾角畫出兩側切線。只示意角度，未假設刀尖底形，也不據此換算寬深。
  function profile(degrees, compound) {
    // WSP 兩側為 90° 倒角，底部另有 145° 點鑽刃，不能畫成單錐角。
    if (compound) return `<svg viewBox="0 0 60 34" width="54" height="31" aria-hidden="true">
      <path d="M3 5 H10 L20 15 L30 18.15 L40 15 L50 5 H57 V31 H3Z" fill="#d7eaf7" stroke="#688ca8"/>
      <path d="M10 5 L20 15 L30 18.15 L40 15 L50 5" fill="none" stroke="#f05a1a" stroke-width="2.6" stroke-linejoin="round"/>
      <path d="M30 1V33" stroke="#507596" stroke-dasharray="2 2"/></svg>`;
    const ratio = Math.tan(degrees * Math.PI / 360);
    const half = Math.min(20, 22 * ratio);
    const y = 5 + half / ratio;
    return `<svg viewBox="0 0 60 34" width="54" height="31" aria-hidden="true">
      <path d="M3 5 H${30-half} L30 ${y} L${30+half} 5 H57 V31 H3Z" fill="#d7eaf7" stroke="#688ca8"/>
      <path d="M${30-half} 5 L30 ${y} L${30+half} 5" fill="none" stroke="#f05a1a" stroke-width="2.6" stroke-linejoin="round"/>
      <path d="M30 1V33" stroke="#507596" stroke-dasharray="2 2"/></svg>`;
  }

  window.mountPrecisionControls = ({materials, form, dimensions, render, examples}) => {
    const choices = {
      angle: [...byId("angle").options].filter(item => item.value).map(item => ({id:item.value, label:item.dataset?.label || item.value+"°", compound:item.dataset?.profile==="wsp"})),
      material: materials
    };
    const keys = [...Object.keys(dimensions), "angle", "material"];
    const summary = byId("activeFilters");
    const target = byId("resultsTitle");
    // 保留 select 作唯一選值，按鈕與分享連結均從原始值同步，翻譯不改料號。
    for (const [key, items] of Object.entries(choices)) {
      const group = byId(key+"Choices");
      const control = byId(key);
      for (const item of items) {
        const button = document.createElement("button");
        button.type = "button";
        button.dataset.value = item.id;
        if (key === "angle") button.innerHTML = profile(Number(item.id), item.compound);
        else {
          const badge = element("b", item.iso);
          badge.dataset.iso = item.iso;
          button.append(badge);
        }
        button.append(element("span", item.label));
        group.append(button);
      }
      group.addEventListener("click", event => {
        const button = event.target.closest("button");
        if (!button) return;
        control.value = control.value === button.dataset.value ? "" : button.dataset.value;
        render();
      });
      byId(key+"Clear").addEventListener("click", () => { control.value = ""; render(); });
    }

    // 範例直接填回原欄位，使用相同查表規則，不替使用者預設切削值。
    const menu = byId("exampleMenu");
    const trigger = menu.querySelector("summary");
    for (const [name, hint, values] of examples) {
      const button = document.createElement("button");
      button.type = "button";
      button.append(element("strong", name), element("span", hint));
      button.addEventListener("click", () => {
        menu.open = false;
        form.reset();
        for (const [id, value] of Object.entries(values)) byId(id).value = value;
        render();
        trigger.focus({preventScroll:true});
        if (matchMedia("(max-width:899.98px)").matches) jump();
      });
      byId("exampleChoices").append(button);
    }
    document.addEventListener("click", event => { if (!menu.contains(event.target)) menu.open = false; });
    menu.addEventListener("keydown", event => {
      if (event.key === "Escape") { menu.open = false; trigger.focus(); }
    });
    menu.addEventListener("focusout", event => {
      if (event.relatedTarget && !menu.contains(event.relatedTarget)) menu.open = false;
    });
    const params = new URLSearchParams(location.search);
    for (const key of keys) {
      const value = params.get(key);
      if (!value) continue;
      const field = byId(key);
      field.value = value;
      if (field.value !== value || params.getAll(key).length > 1) byId("filterWarning").hidden = false;
    }
    form.addEventListener("input", render);
    function jump() {
      const invalid = form.querySelector('input[aria-invalid="true"]');
      const node = invalid || target;
      node.focus({preventScroll:true});
      node.scrollIntoView({block:invalid?"center":"start"});
    }
    form.addEventListener("submit", event => {event.preventDefault(); jump();});
    byId("viewResults").addEventListener("click", jump);
    byId("editFilters").addEventListener("click", () => {
      byId("viewResults").focus({preventScroll:true});
      form.closest(".filter-panel").scrollIntoView({block:"start"});
    });
    summary.addEventListener("click", event => {
      const key = event.target.closest("button")?.dataset.clear;
      if (!keys.includes(key)) return;
      byId(key).value = "";
      render();
      target.focus({preventScroll:true});
    });
    form.addEventListener("reset", () => {byId("filterWarning").hidden = true;});
    return count => {
      byId("viewCount").textContent = count;
      const url = new URL(location.href);
      summary.replaceChildren();
      for (const key of keys) {
        const value = byId(key).value;
        if (choices[key]) {
          byId(key+"Clear").setAttribute("aria-pressed", String(!value));
          for (const button of byId(key+"Choices").children) {
            button.setAttribute("aria-pressed", String(button.dataset.value === value));
          }
        }
        if (!value) { url.searchParams.delete(key); continue; }
        url.searchParams.set(key,value);
        const label = choices[key]?.find(item => item.id === value)?.label || `${dimensions[key]}${value} mm`;
        const chip = document.createElement("button");
        chip.type = "button";
        chip.dataset.clear = key;
        const action = element("span", "Remove filter ");
        action.className = "visually-hidden";
        const close = element("span", "×");
        close.setAttribute("aria-hidden","true");
        chip.append(action, element("span",label),close);
        summary.append(chip);
      }
      if (url.href !== location.href) history.replaceState(history.state,"",url);
    };
  };
})();
