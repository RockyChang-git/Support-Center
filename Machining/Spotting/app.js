/* 三條件在同一候選上判斷；結果連結只從白名單產品及原資料產生。 */
(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const escape = value => String(value ?? "").replace(/[&<>"']/g, char => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
  const number = value => Number(Number(value).toFixed(4)).toLocaleString("en-US", {maximumFractionDigits:4});
  const smallScreen = matchMedia("(max-width:575.98px)");
  const products = [
    {id:"ace",name:"ACE Spot Drill",kicker:"REPLACEABLE INSERT",href:"../../CuttingData/AceSpotDrill/index.html"},
    {id:"micro",name:"Micro Spot Drill",kicker:"MICRO SPOTTING",href:"../../CuttingData/MicroSpotDrill/index.html"},
    {id:"nc",name:"NC Spot Drill",kicker:"MULTI-FUNCTION",href:"../../CuttingData/NCSpotDrill/index.html"},
    {id:"wsp",name:"NC Spot Drill · WSP",kicker:"145° + 90°",href:"../../CuttingData/NCSpotDrill/index.html"}
  ];
  let records = SPOTTING_SELECTOR.buildCandidates({aceData:PRODUCT_PAGE_DATA,aceGeometry:{getChamferGeometry,calculateSpotting},ncData:NC_SPOT_DATA,wsp:NC_SPOT_WSP});
  const materials = NC_SPOT_DATA.materials;
  for (const item of materials) $("material").add(new Option(item.label, item.id));
  const sync = window.mountPrecisionControls({
    form:$("filterForm"), materials, dimensions:{diameter:"Ø"}, render,
    examples:[
      ["Micro Spot Drill","Ø0.5 mm · 90°",{diameter:"0.5",angle:"90",material:"stainless"}],
      ["ACE Spot Drill","Ø5 mm · 60°",{diameter:"5",angle:"60",material:"carbonLow"}],
      ["NC Spot Drill","Ø17 mm · 120°",{diameter:"17",angle:"120",material:"carbonHigh"}]
    ]
  });
  window.NINE9_I18N.register({
    "Matching grades":["適用刀片牌號","適合インサート材種"],
    "Best":["最適","最適"],
    "Suitable":["適用","適合"],
    "Possible":["可用","使用可能"],
    "WSP combines a 145° point and a 90° chamfer. Check the thread and tap pre-drill before selecting an insert.":["WSP 結合 145° 點鑽與 90° 倒角。選刀前請核對螺紋規格與攻牙底孔徑。","WSP は 145° のスポット加工と 90° の面取りを組み合わせます。選定前にねじ規格とタップ下穴径をご確認ください。"],
    "Compare spot drills by surface diameter, point angle and material.":["依表面點鑽直徑、刀尖角度及工件材料比較刀具。","表面のスポット径、先端角、被削材から工具を比較します。"],
    "Select a setup to open its cutting data.":["點選刀具組合，查看切削資料。","組み合わせを選ぶと切削データが開きます。"],
    "Tool / insert":["刀具／刀片","工具／インサート"],
    "Diameter range (mm)":["直徑範圍（mm）","直径範囲（mm）"],
    "Check cutting data":["需核對切削值","切削条件を要確認"],
    "Show all setups":["展開全部組合","すべての組み合わせを表示"],
    "Show fewer setups":["收合組合清單","一覧を折りたたむ"]
  });
  const filters = () => ({material:$("material").value,angle:$("angle").value,diameter:$("diameter").value});
  const key = record => JSON.stringify({...record.selection,material:undefined});
  // 同一組裝可能配多種材料；未篩材質時只列一次，但保留可帶進計算器的實際材料配對。
  function uniqueSetups(matches) {
    const sorted = [...matches].sort((a,b)=>Number(b.cuttingAvailable)-Number(a.cuttingAvailable)||a.maxDiameter-b.maxDiameter||b.rank-a.rank||a.angle-b.angle);
    return [...new Map(sorted.map(item=>[key(item),item]).reverse()).values()].sort((a,b)=>a.maxDiameter-b.maxDiameter||a.angle-b.angle||b.rank-a.rank);
  }
  function resultURL(product, record, diameter) {
    const url = new URL(product.href,location.href);
    url.searchParams.set("operation",record.operation||"spotting");
    for(const [name,value] of Object.entries(record.selection)) {
      // 未指定材料時不得把去重時挑到的第一筆材料當成工件條件送出。
      if(name==="material"&&!$("material").value) continue;
      url.searchParams.set(name,name==="material"&&product.id==="micro"?record.sourceMaterialId:value);
    }
    if(diameter) url.searchParams.set("diameter",diameter);
    return url.href;
  }
  // 逐筆列出同一組裝的角度與直徑區間，開區間以 > 標明。
  function cardHTML({product, options}, diameter) {
    const id = escape(product.id);
    const notes = product.id==="micro"
      ? ["Catalog nominal Wmin–Wmax selection. Set speed, feed and the depth / Z reference in the calculator."]
      : [...new Set(options.map(item=>item.geometryNote))];
    const line = item => {
      const range = (item.minDiameterInclusive===false ? "> Ø" : "Ø") + number(item.minDiameter)+"–"+number(item.maxDiameter);
      const rating = $("material").value && NC_SPOT_DATA.ratingLabels[item.rank];
      const limit = $("material").value && item.hardness?.maxExclusive;
      return `<a class="spot-line" href="${escape(resultURL(product,item,diameter))}">
        <span><strong>${escape(item.label)}</strong>${rating?`<small class="text-primary-emphasis">${escape(rating)}</small>`:""}${limit?`<small>HRC &lt; ${escape(limit)}</small>`:""}${!item.cuttingAvailable && $("material").value?'<small>Check cutting data</small>':""}</span>
        <span>${escape(item.angle)}°</span><span>${escape(range)}<span class="spot-unit"> mm</span></span>
        <span class="spot-arrow" aria-hidden="true">→</span><span class="visually-hidden">Get cutting data</span></a>`;
    };
    const grades = $("material").value ? [...new Set(options.map(item=>item.grade).filter(Boolean))] : [];
    const advice = grades.length ? `<div class="n9-recommendation is-compact"><span>${product.id==="ace"?"Recommended grade":"Matching grades"}</span><strong>${escape(grades.join(" · "))}</strong></div>` : "";
    const hasMore = options.length>3;
    const preview = hasMore ? options.slice(0,2) : options;
    const more = hasMore ? `<div id="more-${id}" hidden>${options.slice(2).map(line).join("")}</div>
      <button type="button" class="spot-more" aria-expanded="false" aria-controls="more-${id}">Show all setups</button>` : "";
    return `<details class="finder-card" ${smallScreen.matches?"":"open"} data-product="${id}">
      <summary id="summary-${id}" aria-controls="body-${id}" aria-expanded="${!smallScreen.matches}">
        <span><h3>${escape(product.name)}</h3><span class="spot-type">${escape(product.kicker)}</span></span>
        <span class="match-badge">${options.length} matching ${options.length===1?"setup":"setups"}</span>
        <svg class="mobile-chevron" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M1.646 4.646a.5.5 0 0 1 .708 0L8 10.293l5.646-5.647a.5.5 0 0 1 .708.708l-6 6a.5.5 0 0 1 0-.708"/></svg>
      </summary>
      <div id="body-${id}" class="spot-body">
        ${advice}
        <div class="spot-table-head" aria-hidden="true"><span>Tool / insert</span><span>Point angle</span><span>Diameter range (mm)</span></div>
        ${preview.map(line).join("")}${more}
        <p class="spot-note">${notes.map(note=>`<span>${escape(note)}</span>`).join(" ")}</p>
      </div></details>`;
  }
  // 保留原條件，用相同候選資料解釋原因；範圍有缺口時不可只顯示一個總最小／最大值。
  function showNoMatch(f, diagnosis) {
    const material=f.material?materials.find(item=>item.id===f.material)?.label:"all listed materials";
    const scope=`${material}${f.angle?` at ${f.angle}°`:" across the listed angles"}`;
    const action=$("clearUnmatched");
    let title="No matching tool for this combination.", reason=`No listed setup matches ${scope}.`;
    action.hidden=true;
    delete action.dataset.field;
    if(diagnosis?.reason==="diameter-too-large") {
      title=`Spot diameter Ø${number(diagnosis.diameter)} mm is too large.`;
      reason=`The maximum available spot diameter for ${scope} is Ø${number(diagnosis.maxDiameter)} mm. No listed tool supports Ø${number(diagnosis.diameter)} mm with these selections.`;
    } else if(diagnosis?.reason==="diameter-too-small") {
      title=`Spot diameter Ø${number(diagnosis.diameter)} mm is too small.`;
      reason=`The available ranges for ${scope} start at Ø${number(diagnosis.minDiameter)} mm. No listed tool supports Ø${number(diagnosis.diameter)} mm with these selections.`;
    } else if(diagnosis?.reason==="diameter-gap") {
      title=`Spot diameter Ø${number(diagnosis.diameter)} mm falls between the available ranges.`;
      reason=`No listed tool covers this diameter for ${scope}. The supported ranges are shown below.`;
    } else if(diagnosis?.reason==="boundary-invalid") {
      title=`Spot diameter Ø${number(diagnosis.diameter)} mm is outside the usable cutting section.`;
      reason=`For ${scope}, this boundary does not give a valid cutting depth. Choose a diameter inside one of the available ranges below.`;
    } else if(diagnosis?.reason==="material-angle-unavailable") {
      title=`No ${f.angle}° tool is listed for ${material}.`;
      reason=`The available point angles for this material are ${(diagnosis.availableAngles||[]).map(angle=>`${angle}°`).join(", ")}.`;
      action.dataset.field="angle";
    } else if(diagnosis?.reason==="angle-unavailable") {
      title=`Point angle ${f.angle}° is not available.`;
      reason=`Listed point angles: ${(diagnosis.availableAngles||[]).map(angle=>`${angle}°`).join(", ")}.`;
      action.dataset.field="angle";
    } else if(diagnosis?.reason==="material-unavailable") {
      title=`No tool is listed for ${material}.`;
      reason="There is no confirmed material match in the current selection data.";
      action.dataset.field="material";
    }
    if(["diameter-too-large","diameter-too-small","diameter-gap","boundary-invalid"].includes(diagnosis?.reason)) action.dataset.field="diameter";
    if(action.dataset.field) {
      action.hidden=false;
      action.textContent={diameter:"Clear diameter",angle:"Clear angle",material:"Clear material"}[action.dataset.field];
    }
    $("emptyTitle").textContent=title;
    $("emptyReason").textContent=reason;
    const ranges=diagnosis?.ranges||[];
    $("emptyRanges").hidden=!ranges.length;
    $("emptyRanges").textContent=ranges.length?`Available ranges: ${ranges.map(range=>`${range.minDiameterInclusive?"":"above "}Ø${number(range.minDiameter)}–${number(range.maxDiameter)} mm`).join("; ")}${ranges.some(range=>!range.minDiameterInclusive)?" (open lower limits are excluded)":""}.`:"";
  }
  function render() {
    const f=filters(), input=$("diameter"), invalid=input.validity.badInput || (input.value!==""&&(!Number.isFinite(Number(input.value))||Number(input.value)<=0));
    input.classList.toggle("is-invalid",invalid);input.setAttribute("aria-invalid",String(invalid));$("diameterError").hidden=!invalid;
    const matches=invalid?[]:SPOTTING_SELECTOR.filterCandidates(records,f);
    const groups=products.map(product=>({product,options:uniqueSetups(matches.filter(item=>item.productId===product.id))})).filter(item=>item.options.length);
    $("resultCount").textContent=`${groups.length} product ${groups.length===1?"family":"families"} match`;
    sync(groups.length);
    $("spotGuide").textContent = invalid ? "Check your input" : "Select a setup to open its cutting data.";
    $("spotGuide").hidden = !groups.length && !invalid;
    $("emptyState").hidden=Boolean(groups.length)||invalid;
    if(!groups.length&&!invalid) showNoMatch(f,SPOTTING_SELECTOR.explainNoMatch(records,f));
    $("productResults").innerHTML=groups.map(group => cardHTML(group, f.diameter)).join("");
    for (const card of $("productResults").querySelectorAll("details")) {
      const more=card.querySelector(".spot-more");
      more?.addEventListener("click",()=>{
        const rows=$(more.getAttribute("aria-controls"));
        rows.hidden=!rows.hidden;
        more.setAttribute("aria-expanded",String(!rows.hidden));
        more.textContent=rows.hidden?"Show all setups":"Show fewer setups";
        if(rows.hidden) card.querySelector("summary").scrollIntoView({block:"nearest"});
      });
      // 手機共用同一份 HTML：原生 details 保留鍵盤語意，且同時最多展開一張。
      card.addEventListener("toggle",()=>{card.querySelector("summary").setAttribute("aria-expanded",String(card.open));if(card.open&&smallScreen.matches) for(const other of $("productResults").querySelectorAll("details")) if(other!==card) other.open=false;});
    }
  }
  function reset() {$("filterForm").reset();render();}
  $("resetFilters").addEventListener("click",reset);$("resetEmpty").addEventListener("click",reset);smallScreen.addEventListener("change",render);
  $("clearUnmatched").addEventListener("click",()=>{const field=$("clearUnmatched").dataset.field;if(!["material","angle","diameter"].includes(field))return;$(field).value="";render();(field==="diameter"?$(field):$(field+"Clear")).focus();});
  render();
  // Micro 的正式名義選型資料由其產品目錄維護，篩選器不另抄產品範圍。
  fetch("../../CuttingData/MicroSpotDrill/filter-contract.json").then(response=>{if(!response.ok)throw Error("Micro catalog not available");return response.json();}).then(data=>{
    records.push(...SPOTTING_SELECTOR.buildMicroCandidates(data));
    $("microStatus").textContent="Micro: local catalog pp. 24–25. Wmin–Wmax are nominal selection limits. The calculator checks insert / grade, spindle speed, feed and the selected depth / Z reference.";render();
  }).catch(()=>{$("microStatus").textContent="Micro catalog data could not be loaded. Results currently cover ACE and NC only.";});
  async function loadLayout(part){const response=await fetch(`../../${part}/${part}.html`);if(!response.ok)return;$(`${part}-placeholder`).innerHTML=await response.text();if(part==="header"){const button=$("mobileMenuBtn"),nav=$("topNav");if(!button||!nav)return;button.setAttribute("aria-controls","topNav");button.setAttribute("aria-expanded","false");button.addEventListener("click",()=>{const open=nav.classList.toggle("active");button.setAttribute("aria-expanded",String(open));button.setAttribute("aria-label",open?"Close Menu":"Open Menu");});}}
  Promise.all([loadLayout("header"),loadLayout("footer")]).catch(()=>{});
})();
