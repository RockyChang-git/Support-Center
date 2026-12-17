(() => {
  "use strict";

  const { groups, materials, products } = window.Nine9Materials;
  const englishData = window.Nine9MaterialsEnglish;
  const locale = window.Nine9MaterialFinderLocale;
  const initialParams = new URLSearchParams(window.location.search);
  const byId = id => document.getElementById(id);
  const search = byId("materialQuery");
  const groupButtons = byId("groupButtons");
  const list = byId("materialList");
  const panel = byId("selectionPanel");
  const desktopDetail = byId("desktopDetail");
  const condition = byId("materialState");
  const standardFilter = byId("standardFilter");
  const onlyAvailable = byId("onlyAvailable");
  const moreResults = byId("moreResults");
  const suggestions = byId("searchSuggestions");
  const languageLinks = document.querySelectorAll(".locale-nav [data-language]");
  const narrow = window.matchMedia("(max-width: 767.98px)");
  const pageSize = 7;
  let language = /^(en|ja)(?:-|$)/i.test(initialParams.get("lang") ?? window.NINE9_I18N?.language ?? "") ? "en" : "zh-TW";
  let group = "all";
  let selectedId = null;
  let showingAll = false;
  let displayedMaterials = [];

  const escapeHTML = value => String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");

  const chevronRight = '<svg class="row-chevron row-chevron-right" viewBox="0 0 16 16" fill="currentColor" width="15" height="15" aria-hidden="true"><path fill-rule="evenodd" d="M4.646 1.646a.5.5 0 0 1 .708 0l6 6a.5.5 0 0 1 0 .708l-6 6a.5.5 0 0 1-.708-.708L10.293 8 4.646 2.354a.5.5 0 0 1 0-.708"/></svg>';
  const chevronDown = '<svg class="row-chevron row-chevron-down" viewBox="0 0 16 16" fill="currentColor" width="15" height="15" aria-hidden="true"><path fill-rule="evenodd" d="M1.646 4.646a.5.5 0 0 1 .708 0L8 10.293l5.646-5.647a.5.5 0 0 1 .708.708l-6 6a.5.5 0 0 1-.708 0l-6-6a.5.5 0 0 1 0-.708"/></svg>';
  const arrow = '<svg viewBox="0 0 16 16" fill="currentColor" width="15" height="15" aria-hidden="true"><path fill-rule="evenodd" d="M1 8a.5.5 0 0 1 .5-.5h11.793l-3.147-3.146a.5.5 0 0 1 .708-.708l4 4a.5.5 0 0 1 0 .708l-4 4a.5.5 0 0 1-.708-.708L13.293 8.5H1.5A.5.5 0 0 1 1 8"/></svg>';

  // 統一全半形、牌號分隔符與常見異體字；索引只納入名稱、查找詞與已列的工件狀態。
  const normalize = value => value.normalize("NFKC").toLowerCase().replaceAll("銹", "鏽").replace(/[^\p{L}\p{N}]+/gu, "");
  const hasTools = material => material.states.some(state => state.tools.length);
  const isCaseHandoff = route => route.mode === "case";
  const standardFamilies = { JIS: ["JIS"], us: ["AISI", "SAE"], EN: ["EN"], DIN: ["DIN"] };
  const browseGroups = [{ id: "all", subtitle: "", showCode: false }, ...groups];
  const groupById = Object.fromEntries(groups.map(item => [item.id, item]));
  const english = () => language === "en";
  const messages = () => locale.messages[language];
  const groupCopy = item => english() ? englishData.groups[item.id] ?? item : item;
  const materialCopy = material => english() ? englishData.materials[material.id] ?? material : material;
  const stateCopy = (material, state) => english() ? englishData.materials[material.id]?.states[state.id] ?? state : state;
  const referenceFor = material => material.reference ?? groupById[material.group].reference;
  const specification = material => [material.standard, material.number].filter(Boolean).join(" · ");
  const groupCode = item => item.showCode === false ? "" : item.id;

  // 牌號原文保留，英文只翻譯既有紀錄中的狀態附註。
  const englishGrade = grade => grade.replace(/（退火）$/u, " (annealed)").replace(/（淬硬）$/u, " (hardened)");
  const displayedGrade = material => english() ? englishGrade(material.grade) : material.grade;

  const standardParam = initialParams.get("standard");
  const initialStandard = standardParam?.toLowerCase() === "us" ? "us" : standardParam?.toUpperCase();
  if (Object.hasOwn(standardFamilies, initialStandard)) standardFilter.value = initialStandard;

  // 同一組索引同時搜尋中英文名稱，切換語言後仍能保留原輸入與篩選結果。
  const searchable = materials.map(material => {
    const grade = normalize(material.grade);
    const translated = englishData.materials[material.id];
    const translatedGroup = englishData.groups[material.group];
    // 同一規格的材料編號可支援原文查找；跨規格牌號各自有紀錄與選型依據。
    const designations = [
      material.grade, material.number, englishGrade(material.grade),
      material.standard && `${material.standard} ${material.grade}`,
      material.standard && material.number && `${material.standard} ${material.number}`
    ].filter(Boolean).map(normalize);
    const aliases = [...material.keywords.map(normalize), ...(translated?.keywords ?? []).map(normalize), ...designations.slice(1)];
    const spellings = [grade, ...aliases.filter(alias => alias.includes(grade))];
    const states = material.states.flatMap(state => [state.label, translated?.states[state.id]?.label]).filter(Boolean).map(normalize);
    const names = [material.standard, material.family, groupById[material.group].name, translated?.family, translatedGroup?.name];
    const fields = [grade, ...aliases, ...names.filter(Boolean).map(normalize), ...states,
      ...states.flatMap(state => spellings.map(spelling => `${spelling}${state}`))
    ];
    return { material, grade, designations, aliases, fields };
  });

  const staticText = [["data-i18n", null], ["data-i18n-label", "aria-label"],
    ["data-i18n-placeholder", "placeholder"], ["data-i18n-alt", "alt"]].flatMap(([marker, attribute]) =>
    [...document.querySelectorAll(`[${marker}]`)].map(element => ({
      element, attribute, key: element.getAttribute(marker), original: attribute ? element.getAttribute(attribute) : element.textContent
    }))
  );

  function urlForLanguage(nextLanguage) {
    const url = new URL(window.location.href);
    url.searchParams.set("lang", nextLanguage);
    if (standardFilter.value) url.searchParams.set("standard", standardFilter.value);
    else url.searchParams.delete("standard");
    return url;
  }

  function syncLanguageLinks() {
    for (const link of languageLinks) {
      link.href = urlForLanguage(link.dataset.language).href;
      if (link.dataset.language === language) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    }
  }

  function syncShareableUrl() {
    if (window.location.protocol !== "file:") history.replaceState(history.state, "", urlForLanguage(window.NINE9_I18N?.language ?? language));
    syncLanguageLinks();
  }

  function translatePage() {
    document.documentElement.lang = english() ? "en" : "zh-Hant";
    document.title = messages().title;
    for (const { element, attribute, key, original } of staticText) {
      const text = english() ? locale.english[key] : original;
      if (attribute) element.setAttribute(attribute, text);
      else element.textContent = text;
    }
  }

  function searchRank(entry, term, words) {
    if (entry.grade === term) return 0;
    if (entry.aliases.includes(term)) return 1;
    if (entry.fields.includes(term)) return 2;
    if (entry.fields.some(field => field.startsWith(term))) return 3;
    if (entry.fields.some(field => field.includes(term))) return 4;
    // 多詞可分別命中同一筆材料，如「退火 D2」。單字元尾碼須隨完整牌號比對，如 316 L。
    if (words.length > 1 && words.every(word => word.length > 1 && entry.fields.some(field => field.includes(word)))) return 5;
    return -1;
  }

  function findMaterials(query, term) {
    if (!term) return materials;
    const words = query.split(/\s+/u).map(normalize).filter(Boolean);
    return searchable.map(entry => ({ material: entry.material, rank: searchRank(entry, term, words) }))
      .filter(result => result.rank >= 0)
      .sort((first, second) => first.rank - second.rank)
      .map(result => result.material);
  }

  function renderGroupCode(code) {
    return code ? `<span class="group-code">${escapeHTML(code)}</span>` : "";
  }

  function renderGroups() {
    groupButtons.innerHTML = browseGroups.map(item => {
      const count = item.id === "all" ? materials.length : materials.filter(material => material.group === item.id).length;
      const code = groupCode(item);
      const { name = messages().allMaterials, subtitle } = groupCopy(item);
      return `<button type="button" class="group-button iso-material-color" data-group="${escapeHTML(item.id)}" data-iso="${escapeHTML(code)}" title="${escapeHTML(subtitle)}" aria-controls="materialList" aria-pressed="${item.id === group}">
        ${renderGroupCode(code)}<span class="group-button-text">${escapeHTML(name)}</span><span class="group-count" aria-hidden="true">${count}</span>
      </button>`;
    }).join("");
  }

  function renderMaterial(material) {
    const materialGroup = groupById[material.group];
    const code = groupCode(materialGroup);
    const available = hasTools(material);
    const direct = material.states.some(state => state.tools.some(route => !isCaseHandoff(route)));
    const copy = messages();
    let status = referenceFor(material) ? copy.referenceOnly : copy.pending;
    if (available) status = direct ? copy.direct : copy.caseFilter;
    const subtitle = [specification(material), materialCopy(material).family].filter(Boolean).join(" · ");
    return `<li class="material-row"><button type="button" class="material-choice iso-material-color" data-material="${escapeHTML(material.id)}" data-iso="${escapeHTML(code)}" aria-controls="selectionPanel" aria-expanded="false">
      ${renderGroupCode(code)}
      <span class="row-labels"><strong class="row-grade">${escapeHTML(displayedGrade(material))}</strong><span class="row-family">${escapeHTML(subtitle)}</span></span>
      <span class="row-availability${available ? " has-tools" : ""}">${escapeHTML(status)}</span>${chevronRight}${chevronDown}
    </button></li>`;
  }

  function renderSuggestions(term, results) {
    const exact = results.length === 1 && normalize(results[0].grade) === term;
    const show = Boolean(term && results.length && !exact);
    suggestions.hidden = !show;
    byId("quickSearchExamples").hidden = show;
    suggestions.innerHTML = show ? `<span>${escapeHTML(messages().viewGrades)}</span>${results.slice(0, 4).map(material => {
      const label = [material.standard, displayedGrade(material), material.number].filter(Boolean).join(" · ");
      return `<button type="button" data-suggested-material="${escapeHTML(material.id)}">${escapeHTML(label)}</button>`;
    }).join("")}` : "";
  }

  function renderSearchScope(term, results, allMatches, exactOutside) {
    const copy = messages();
    const scope = [];
    if (group !== "all") scope.push(groupCopy(groupById[group]).name);
    if (standardFilter.value) scope.push(standardFilter.selectedOptions[0].textContent);
    if (onlyAvailable.checked) scope.push(copy.supportedScope);
    const outsideScope = allMatches.length > results.length;
    byId("searchScope").hidden = !scope.length || (!term && results.length > 0);
    byId("searchScopeText").textContent = outsideScope
      ? copy.outsideScope(scope, allMatches.length)
      : copy.scope(scope);
    if (exactOutside) {
      byId("searchScopeText").textContent = copy.exactOutside(displayedGrade(exactOutside));
    }
    byId("expandSearch").hidden = !outsideScope;
    byId("emptyResults").hidden = results.length !== 0 || outsideScope;
  }

  function renderResults({ refreshDetail = false } = {}) {
    // 更新清單前先移出面板，讓同一份狀態下拉選單能在桌機與手機之間共用。
    desktopDetail.append(panel);
    const query = search.value;
    const term = normalize(query);
    const allMatches = findMaterials(query, term);
    const selectedStandards = standardFamilies[standardFilter.value];
    const results = allMatches.filter(material => (
      (group === "all" || material.group === group) &&
      (!selectedStandards || selectedStandards.includes(material.standard)) &&
      (!onlyAvailable.checked || hasTools(material))
    ));
    // 同一寫法可能屬於兩個規格。任一筆完整牌號仍在範圍內，就保留正常選型流程。
    const exact = term ? searchable.filter(entry => entry.designations.includes(term)) : [];
    const exactOutside = exact.some(entry => results.includes(entry.material)) ? null : exact[0]?.material;
    displayedMaterials = showingAll ? results : results.slice(0, pageSize);
    list.innerHTML = displayedMaterials.map(renderMaterial).join("");
    byId("resultsCount").textContent = messages().resultCount(results.length);
    byId("clearQuery").hidden = !query;
    renderSearchScope(term, results, allMatches, exactOutside);
    renderSuggestions(term, exactOutside ? [] : results);
    moreResults.hidden = showingAll || results.length <= pageSize;
    moreResults.textContent = moreResults.hidden ? "" : messages().more(results.length - pageSize);
    for (const button of groupButtons.querySelectorAll("[data-group]")) {
      button.setAttribute("aria-pressed", String(button.dataset.group === group));
    }

    const selected = displayedMaterials.find(material => material.id === selectedId);
    if (selected) {
      if (refreshDetail) selectMaterial(selected, true);
      else placeDetail();
    } else {
      // 完整牌號被篩掉時，仍可自行查看其他結果，避免預先開啟近似牌號的選型資料。
      selectMaterial(narrow.matches || exactOutside ? null : displayedMaterials[0]);
    }
  }

  function placeDetail() {
    let target = desktopDetail;
    for (const button of list.querySelectorAll("[data-material]")) {
      const isSelected = button.dataset.material === selectedId;
      button.setAttribute("aria-expanded", String(isSelected));
      if (isSelected && narrow.matches) target = button.parentElement;
    }
    if (panel.parentElement !== target) target.append(panel);
    panel.hidden = !selectedId;
  }

  function selectMaterial(material, preserveCondition = false) {
    selectedId = material?.id ?? null;
    if (material) {
      const materialGroup = groupById[material.group];
      const code = groupCode(materialGroup);
      const copy = materialCopy(material);
      const initialState = preserveCondition ? condition.value : material.defaultState;
      byId("detailMeta").dataset.iso = code;
      byId("detailCode").textContent = code;
      byId("detailCode").hidden = !code;
      byId("detailFamily").textContent = `${groupCopy(materialGroup).name} / ${copy.family}`;
      const spec = specification(material);
      byId("detailStandard").textContent = spec;
      byId("detailStandard").hidden = !spec;
      byId("gradeTitle").textContent = displayedGrade(material);
      byId("materialNote").textContent = copy.note;
      condition.replaceChildren(...material.states.map(state => new Option(stateCopy(material, state).label, state.id)));
      if (initialState) condition.value = initialState;
      updateCondition(material);
    }
    placeDetail();
  }

  function renderToolLink(route, copy) {
    const product = products[route.product];
    const params = new URLSearchParams(route.query);
    if (params.has("lang")) params.set("lang", language);
    const href = params.size ? `${product.href}?${params}` : product.href;
    const action = isCaseHandoff(route) ? messages().openFinder : messages().openTool;
    const operation = english() ? englishData.products[route.product]?.operation ?? product.operation : product.operation;
    const note = copy?.note ?? route.note;
    return `<li><a class="tool-link" href="${escapeHTML(href)}">
      <img src="${escapeHTML(product.image)}" alt="" width="72" height="52" loading="lazy">
      <span class="tool-copy"><span class="tool-operation">${escapeHTML(operation)}</span><strong class="tool-name">${escapeHTML(product.name)}</strong>
      ${note ? `<span class="tool-note">${escapeHTML(note)}</span>` : ""}</span>
      <span class="tool-action">${escapeHTML(action)}${arrow}</span>
    </a></li>`;
  }

  // 各刀具只帶入已確認的材料群 ID；詳細切削條件由原有工具依加工設定處理。
  function updateCondition(material) {
    const state = material.states.find(item => item.id === condition.value);
    const translatedState = stateCopy(material, state);
    const copy = messages();
    byId("stateNote").textContent = translatedState.note;
    const target = byId("toolLinks");
    if (state.tools.length) {
      const summary = state.tools.every(isCaseHandoff) ? copy.caseSummary : copy.toolSummary;
      target.innerHTML = `<p class="tool-summary">${escapeHTML(summary)}</p><ul class="tool-list">${state.tools.map((route, index) => renderToolLink(route, translatedState.tools?.[index])).join("")}</ul>`;
    } else {
      const localizedGroup = groupCopy(groupById[material.group]);
      const supportDetails = localizedGroup.supportDetails ?? copy.supportDetails;
      const reference = referenceFor(material);
      const localizedReference = (material.reference ? materialCopy(material).reference : localizedGroup.reference) ?? reference;
      const referenceHref = english() ? reference?.englishHref ?? reference?.href : reference?.href;
      // 材料族的型錄參考與驗證後可交接的刀具入口分開，篩選也只計算後者。
      const catalogLink = reference ? `<div class="catalog-reference">
        <p>${escapeHTML(localizedReference.note)}</p>
        <a href="${escapeHTML(referenceHref)}">${escapeHTML(localizedReference.label)} ${arrow}</a>
      </div>` : "";
      target.innerHTML = `<div class="pending-tools">
        <strong>${escapeHTML(copy.pendingTitle)}</strong>
        <p>${escapeHTML(supportDetails)}</p>
        <a class="secondary-action" href="../../ContactUs/index.html">${escapeHTML(copy.contactSupport)}</a>
      </div>${catalogLink}`;
    }
  }

  function changeFilters() {
    showingAll = false;
    renderResults();
  }

  function changeQuery() {
    // 改查新牌號時重新選取首筆，避免從 C45E 改查 C45 仍停在前一筆的刀具入口。
    selectedId = null;
    changeFilters();
  }

  function setSearch(value) {
    search.value = value;
    group = "all";
    const hadStandard = Boolean(standardFilter.value);
    standardFilter.value = "";
    onlyAvailable.checked = false;
    if (hadStandard) syncShareableUrl();
    changeQuery();
    search.focus();
  }

  search.addEventListener("input", event => {
    if (!event.isComposing) changeQuery();
  });
  search.addEventListener("compositionend", changeQuery);
  standardFilter.addEventListener("change", () => {
    syncShareableUrl();
    changeFilters();
  });
  onlyAvailable.addEventListener("change", changeFilters);
  byId("clearQuery").addEventListener("click", () => {
    search.value = "";
    changeQuery();
    search.focus();
  });
  byId("resetFilters").addEventListener("click", () => setSearch(""));
  byId("expandSearch").addEventListener("click", () => setSearch(search.value));
  suggestions.addEventListener("click", event => {
    const button = event.target.closest("[data-suggested-material]");
    if (!button) return;
    const material = displayedMaterials.find(item => item.id === button.dataset.suggestedMaterial);
    if (selectedId !== material.id) selectMaterial(material);
    list.querySelector(`[data-material="${CSS.escape(material.id)}"]`).focus();
  });
  for (const example of document.querySelectorAll("[data-example]")) {
    example.addEventListener("click", () => setSearch(example.textContent.trim()));
  }
  // 材料頁保留原有中英文資料，日文介面沿用英文內容。切換時保留篩選與選取狀態。
  function changeLanguage(next) {
    if (next === language) return;
    language = next;
    syncShareableUrl();
    translatePage();
    renderGroups();
    renderResults({ refreshDetail: true });
  }
  document.addEventListener("nine9:languagechange", event => {
    changeLanguage(event.detail === "zh-TW" ? "zh-TW" : "en");
  });
  for (const link of languageLinks) {
    link.addEventListener("click", event => {
      if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const target = document.querySelector(`#siteLanguageMenu [data-language="${link.dataset.language}"]`);
      if (target && window.NINE9_I18N?.language !== link.dataset.language) target.click();
      else changeLanguage(link.dataset.language);
    });
  }
  groupButtons.addEventListener("click", event => {
    const button = event.target.closest("[data-group]");
    if (!button) return;
    group = button.dataset.group;
    changeFilters();
  });
  moreResults.addEventListener("click", () => {
    showingAll = true;
    renderResults();
    list.children[pageSize]?.querySelector("button").focus();
  });
  list.addEventListener("click", event => {
    const button = event.target.closest("[data-material]");
    if (!button) return;
    const material = displayedMaterials.find(item => item.id === button.dataset.material);
    if (selectedId === material.id) {
      if (narrow.matches) selectMaterial(null);
    } else {
      selectMaterial(material);
    }
  });
  condition.addEventListener("change", () => {
    updateCondition(displayedMaterials.find(material => material.id === selectedId));
  });
  narrow.addEventListener("change", renderResults);

  // 以站點根目錄啟動 HTTP 預覽時，沿用正式頁首與頁尾。直接開啟 HTML 也可操作材料清單。
  async function loadSharedLayout(part) {
    const target = byId(`${part}-placeholder`);
    const response = await fetch(`../../${part}/${part}.html`);
    if (!response.ok) return;
    target.innerHTML = await response.text();
    if (part !== "header") return;
    const logo = target.querySelector(".logo-wrap img");
    logo?.addEventListener("error", () => {
      logo.src = "../../assets/images/jimmore-nine9-logo.png";
    }, { once: true });
    const button = byId("mobileMenuBtn");
    const nav = byId("topNav");
    if (!button || !nav) return;
    button.setAttribute("aria-controls", nav.id);
    button.setAttribute("aria-expanded", "false");
    button.addEventListener("click", () => {
      button.setAttribute("aria-expanded", String(nav.classList.toggle("active")));
    });
  }

  translatePage();
  syncLanguageLinks();
  renderGroups();
  renderResults();
  if (window.location.protocol !== "file:") {
    for (const part of ["header", "footer"]) loadSharedLayout(part).catch(error => console.warn(error));
  }
})();
