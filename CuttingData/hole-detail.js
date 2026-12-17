/* 孔加工詳細工具。快選僅回填既有欄位，計算、驗證和分享網址仍由各自的 app.js 處理。 */
(() => {
  'use strict';
  const page = document.querySelector('main[data-hole-detail]');
  if (!page) return;
  const kind = page.dataset.holeDetail;
  const helix = kind === 'helix';
  const boring = kind === 'boring';
  const byId = id => document.getElementById(id);
  const diameter = byId(helix ? 'holeDiameter' : 'diameter');
  const depth = byId(helix ? 'holeDepth' : 'depth');
  const element = (tag, cls, text) => {
    const node = document.createElement(tag);
    node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  };
  function button(label, action) {
    const node = element('button', 'hole-choice', label);
    node.type = 'button';
    node.addEventListener('click', action);
    return node;
  }
  window.NINE9_I18N?.register({
    'Setup shortcuts':['設定區段導覽','設定項目に移動'],
    'Hole size':['孔尺寸','穴寸法'],
    'Drills':['鑽頭','ドリル'],
    'Bars':['搪刀','バー'],
    'Drawing':['尺寸圖','寸法図'],
    'Outputs':['結果','結果'],
    'Cutter':['銑刀','カッタ'],
    'Cutting':['切削','切削'],
    'Catalog diameters':['型錄刀徑','カタログ刃径'],
    'Choose a drill diameter. T is the listed drilling depth in mm.':['選取刀徑即可填入孔徑。T 為型錄鑽孔深度，單位 mm。','刃径を選ぶと穴径に反映されます。T はカタログの穴あけ深さ（mm）です。'],
    'Coolant setup':['內冷設定','内部給油設定'],
    'Entry setup':['切入條件','食い付き条件'],
    'Clamping shortcuts':['夾持介面快選','取付方式を選択'],
    'Straight shank':['直柄','ストレートシャンク'],
    'Inspect tool position':['查看刀路位置','工具位置を確認'],
    'Start · 0%':['起點 · 0%','始点 · 0%'],
    'Half · 50%':['中點 · 50%','中間 · 50%'],
    'End · 100%':['終點 · 100%','終点 · 100%']
  });

  // 產品程式會因為載入範例、還原網址或更換刀具而主動更新欄位。
  const updates = [];
  const sync = () => updates.forEach(update => update());
  function watch(update) {
    updates.push(update);
    update();
  }
  // 只有狀態真的改變才寫入 DOM，避免每次輸入都重設整張刀徑清單。
  function pressedWhen(item, condition) {
    let previous;
    watch(() => {
      const pressed = condition();
      if (pressed === previous) return;
      item.setAttribute('aria-pressed',String(pressed));
      previous = pressed;
    });
  }
  for (const name of ['input', 'change', 'click']) {
    page.addEventListener(name, () => queueMicrotask(sync));
  }
  // 保留已選的原生單選鈕焦點，避免產品重新產生整個清單後鍵盤操作跳回頁首。
  page.addEventListener('change', event => {
    const radio = event.target;
    if (radio.type !== 'radio' || !['tool', 'barChoice'].includes(radio.name)) return;
    queueMicrotask(() => {
      if (!radio.isConnected) page.querySelector('input[name="' + radio.name + '"]:checked')?.focus({preventScroll:true});
    });
  }, true);
  function jump(target) {
    target.tabIndex = -1;
    target.focus({preventScroll:true});
    target.scrollIntoView({block:'start', behavior:'instant'});
  }
  function sectionNav() {
    const nav = element('nav','hole-nav');
    nav.setAttribute('aria-label','Setup shortcuts');
    nav.setAttribute('data-no-translate','');
    const fields = page.querySelectorAll('.condition-group');
    const steps = helix ? [
      ['Hole size',byId('setupForm')], ['Cutter',fields[1]], ['Cutting',fields[2]], ['Outputs',page.querySelector('.results-panel')]
    ] : [
      ['Hole size',page.querySelector('.job-panel, .filter-panel')],
      [boring ? 'Bars' : 'Drills',byId('optionsTitle').closest('section')],
      ['Drawing',byId(boring ? 'geometryFigure' : 'diagramPanel')],
      ['Outputs',byId(boring ? 'setupPanel' : 'selectedPanel')]
    ];
    steps.forEach(([name,target], index) => {
      target.id ||= 'hole-section-' + index;
      target.classList.add('hole-anchor');
      const link = button(name, () => jump(target));
      link.setAttribute('aria-controls',target.id);
      nav.append(link);
    });
    const summary = element('span','hole-size');
    nav.append(summary);
    const anchor = helix ? page.querySelector('.product-heading') : steps[0][1];
    if (helix) anchor.after(nav);
    else anchor.before(nav);
    watch(() => {
      const size = 'Ø ' + (diameter.value || '—') + ' × ' + (depth.value || '—') + ' mm';
      if (size !== summary.textContent) summary.textContent = size;
    });
  }

  // 兩款鑽頭的原選單已由正式材料表篩選並標出 ISO。只讀取可選的原列，
  // 不讓舊分享網址中已停用或無法識別的材料重新成為快選項目。
  function drillMaterials() {
    if (!window.Nine9Cutting?.materials) return;
    const select = byId('material');
    const items = [];
    for (const option of select.options) {
      if (!option.value || option.hidden || option.disabled) continue;
      const match = option.textContent.trim().match(/^([PMKNSH])\s*·\s*(.+)$/);
      if (match) items.push({value:option.value,iso:match[1],label:match[2]});
    }
    if (!items.length) return;
    const update = window.Nine9Cutting.materials(select,items);
    const group = select.nextElementSibling;
    // 按鈕佔用完整一列，不把材料欄撐成八列；原生選單維持原順序供鍵盤操作。
    page.querySelector('.job-main-fields').after(group);
    let previous = select.value;
    // 原工具監聽 input，快選只送出 change。用值比對避免原生選單重算兩次。
    select.addEventListener('input', () => {previous = select.value;});
    select.addEventListener('change', () => {
      if (previous !== select.value) select.dispatchEvent(new Event('input',{bubbles:true}));
    });
    watch(() => {
      if (previous === select.value) return;
      previous = select.value;
      update();
    });
  }

  // 依型錄 D 分組。T 僅供比對，使用者的實際孔深不因切換刀徑被覆寫。
  function drillSizes(tools) {
    drillMaterials();
    const sizes = new Map();
    for (const {D,T} of tools) {
      if (!Number.isFinite(D)) continue;
      if (!sizes.has(D)) sizes.set(D,new Set());
      if (Number.isFinite(T)) sizes.get(D).add(T);
    }
    const picker = element('details','hole-sizes');
    picker.setAttribute('data-no-translate','');
    const label = element('summary','', 'Catalog diameters');
    const listed = element('span','hole-listed');
    label.append(listed);
    const grid = element('div','hole-size-grid');
    const depthText = D => 'T ' + ([...sizes.get(D)].sort((a,b) => a-b).join(' / ') || '—');
    for (const D of [...sizes.keys()].sort((a,b) => a-b)) {
      const select = button('Ø ' + D, () => {
        diameter.value = D;
        diameter.dispatchEvent(new Event('input',{bubbles:true}));
        picker.open = false;
        depth.focus();
      });
      select.append(element('small','',depthText(D)));
      grid.append(select);
      pressedWhen(select, () => Number(diameter.value) === D);
    }
    watch(() => {
      const D = Number(diameter.value);
      const info = sizes.has(D) ? 'Ø ' + D + ' · ' + depthText(D) + ' mm' : '';
      if (listed.textContent !== info) listed.textContent = info;
    });
    picker.append(label,element('p','field-help','Choose a drill diameter. T is the listed drilling depth in mm.'),grid);
    byId('jobForm').prepend(picker);
    const advanced = page.querySelector('.advanced-settings');
    const spd = kind === 'spd';
    const field = byId(spd ? 'coolant' : 'application');
    const quick = button(spd ? 'Coolant setup' : 'Entry setup', () => {
      advanced.open = true;
      field.focus({preventScroll:true});
      advanced.scrollIntoView({block:'start',behavior:'instant'});
    });
    quick.classList.add('hole-condition');
    quick.setAttribute('aria-controls',field.id);
    advanced.before(quick);
  }
  window.Nine9HoleDetail = {drillSizes};

  // 取原工具的選項值與標籤，連動原始 select 與現有的 change 事件。
  function shortcuts(select, group, name) {
    group.setAttribute('role','group');
    group.setAttribute('data-no-translate','');
    for (const option of select.options) {
      if (!option.value || option.disabled || option.hidden) continue;
      const item = button(name(option), () => {
        if (select.value === option.value) return;
        select.value = option.value;
        select.dispatchEvent(new Event('change',{bubbles:true}));
      });
      pressedWhen(item, () => select.value === option.value);
      group.append(item);
    }
  }
  function clamping() {
    const select = byId('holderId');
    const group = element('div','hole-choices hole-clamping');
    group.setAttribute('aria-label','Clamping shortcuts');
    group.append(element('span','hole-caption','Clamping shortcuts'));
    const labels = Array.from(select.options,o => o.textContent.split(' · ')[0]);
    shortcuts(select,group,option => {
      if (option.value === 'straight_shank') return 'Straight shank';
      const label = labels[option.index];
      return labels.indexOf(label) !== labels.lastIndexOf(label) ? option.textContent : label;
    });
    byId('shankGroup').before(group);
  }
  function motion() {
    const power = byId('power');
    const group = element('div','hole-choices hole-power');
    const label = page.querySelector('label[for="power"]');
    label.id = 'hole-power-label';
    group.setAttribute('aria-labelledby',label.id);
    shortcuts(power,group,option => option.textContent.split(' · ')[0]);
    power.after(group);
    power.hidden = true;
    const slider = byId('progress');
    const controls = element('div','hole-choices hole-playback');
    controls.setAttribute('role','group');
    controls.setAttribute('aria-label','Inspect tool position');
    ['Start · 0%', 'Half · 50%', 'End · 100%'].forEach((name,index) => {
      const step = button(name, () => {
        slider.value = index * 50;
        slider.dispatchEvent(new Event('input',{bubbles:true}));
      });
      step.setAttribute('aria-controls','progress');
      controls.append(step);
      watch(() => {if (step.disabled !== slider.disabled) step.disabled = slider.disabled;});
    });
    slider.after(controls);
  }
  document.addEventListener('DOMContentLoaded', () => {
    sectionNav();
    if (helix) motion();
    if (boring) {
      const workbench = byId('workbench');
      if (!workbench.hidden) clamping();
      else {
        const ready = new MutationObserver(() => {
          if (!workbench.hidden) { ready.disconnect(); clamping(); }
        });
        ready.observe(workbench,{attributes:true,attributeFilter:['hidden']});
      }
    }
  },{once:true});
})();
