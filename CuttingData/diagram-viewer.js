/* 共用加工圖檢視器。每次開啟才讀取最新剖面與譯文，不重跑產品計算。 */
(() => {
  'use strict';
  const requested = location.hash === '#machining-diagram';
  const strings = {
    en: ['Machining diagram', 'Close diagram', 'Zoom out', 'Zoom in', 'Fit to window', 'Schematic only. Not to scale.', 'Drag to pan'],
    'zh-TW': ['加工示意圖', '關閉示意圖', '縮小', '放大', '符合視窗大小', '示意圖未按實際比例繪製。', '拖曳移動圖面'],
    ja: ['加工模式図', '図を閉じる', '縮小', '拡大', '全体を表示', '模式図です。実際の縮尺とは異なります。', 'ドラッグして移動']
  };

  // 複製漸層、斜線、標註箭頭等參照時，連同 ID 一起換名，避免兩張圖互相取用。
  function copyDrawing(source) {
    const svg = source.cloneNode(true);
    const elements = [svg, ...svg.querySelectorAll('*')];
    const names = new Map();
    for (const el of elements) {
      if (!el.id) continue;
      const id = 'n9-zoom-' + names.size;
      names.set(el.id, id);
      el.id = id;
    }
    for (const el of elements) {
      for (const attr of [...el.attributes]) {
        const value = attr.value;
        let next = value.replace(/url\(["']?#([^"')]+)["']?\)/g, (all,id) => names.has(id) ? 'url(#' + names.get(id) + ')' : all);
        if (attr.localName === 'href' && value.startsWith('#') && names.has(value.slice(1))) next = '#' + names.get(value.slice(1));
        if (/^aria-(labelledby|describedby)$/.test(attr.name)) next = value.split(/\s+/).map(id => names.get(id) || id).join(' ');
        if (value !== next) attr.value = next;
      }
    }
    svg.removeAttribute('aria-hidden');
    return svg;
  }

  const scales = [1, 1.5, 2, 3, 4];
  let viewer, pane, drawing, source, step = 0, drag;
  function resize(zoom = step) {
    if (!viewer?.open) return;
    const midX = (pane.scrollLeft + pane.clientWidth / 2) / (pane.scrollWidth || 1);
    const midY = (pane.scrollTop + pane.clientHeight / 2) / (pane.scrollHeight || 1);
    step = Math.max(0,Math.min(scales.length - 1,zoom));
    viewer.querySelector('[data-scale="-1"]').disabled = step === 0;
    viewer.querySelector('[data-scale="1"]').disabled = step === scales.length - 1;
    viewer.querySelector('output').textContent = scales[step] * 100 + '%';
    viewer.querySelector('.n9-pan-hint').hidden = step === 0;
    pane.classList.toggle('n9-can-pan', step > 0);
    const box = drawing.viewBox.baseVal;
    const ratio = box.height > 0 ? box.width / box.height : 1.8;
    // 初始依可用高度與寬度等比縮放，手機橫放也保留標題和操作列。
    const fit = Math.min(viewer.clientWidth, Math.max(128,window.innerHeight * .6) * ratio);
    drawing.style.setProperty('width',Math.round(fit * scales[step]) + 'px','important');
    pane.scrollLeft = midX * pane.scrollWidth - pane.clientWidth / 2;
    pane.scrollTop = midY * pane.scrollHeight - pane.clientHeight / 2;
  }

  function createViewer() {
    viewer = document.createElement('dialog');
    viewer.className = 'n9-diagram-dialog';
    viewer.setAttribute('aria-labelledby','n9-zoom-title');
    viewer.setAttribute('aria-describedby','n9-zoom-info');
    viewer.innerHTML = `<div class="n9-dialog-top">
      <h2 id="n9-zoom-title" aria-live="polite"></h2>
      <button type="button" data-switch hidden></button>
      <button type="button" data-close autofocus>
        <svg viewBox="0 0 16 16" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M3 3l10 10M3 13L13 3"/></svg>
      </button>
    </div>
    <div class="n9-zoom-pane" role="region" tabindex="0"></div>
    <div class="n9-dialog-bottom">
      <p id="n9-zoom-info" aria-live="polite"></p>
      <div class="n9-zoom-actions">
        <div class="n9-scale-controls">
          <button type="button" data-scale="-1">−</button>
          <button type="button" data-scale="0"><output aria-live="polite"></output></button>
          <button type="button" data-scale="1">+</button>
        </div>
        <span class="n9-pan-hint" hidden></span>
        <small></small>
      </div>
    </div>`;
    pane = viewer.querySelector('.n9-zoom-pane');
    document.body.append(viewer);
    viewer.addEventListener('click', e => {
      if (e.target.closest('[data-close]')) return viewer.close();
      if (e.target.closest('[data-switch]')) {
        const next = document.getElementById(source.dataset.diagramNext);
        if (next) open(next);
        return;
      }
      if (e.target === viewer) {
        const r = viewer.getBoundingClientRect();
        if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) viewer.close();
      }
      const control = e.target.closest('[data-scale]');
      if (control) resize(control.dataset.scale === '0' ? 0 : step + Number(control.dataset.scale));
    });
    viewer.addEventListener('keydown', e => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (['+', '=', '-', '0'].includes(e.key)) {
        e.preventDefault();
        resize(e.key === '0' ? 0 : step + (e.key === '-' ? -1 : 1));
      }
    });
    viewer.addEventListener('close', () => {
      pane.replaceChildren();
      drag = drawing = null;
      if (source?.isConnected) source.focus({preventScroll:true});
      source = null;
    });
    // 觸控沿用瀏覽器原生平移與縮放，滑鼠可拖曳，鍵盤可用方向鍵捲動。
    pane.addEventListener('pointerdown', e => {
      if (!step || e.pointerType !== 'mouse' || e.button !== 0) return;
      drag = { x: e.clientX + pane.scrollLeft, y: e.clientY + pane.scrollTop };
      pane.setPointerCapture(e.pointerId);
      e.preventDefault();
    });
    pane.addEventListener('pointermove', e => {
      if (!drag) return;
      pane.scrollLeft = drag.x - e.clientX;
      pane.scrollTop = drag.y - e.clientY;
    });
    pane.addEventListener('lostpointercapture', () => { drag = null; });
    window.addEventListener('resize', () => resize());
  }

  function open(trigger) {
    const target = trigger.dataset.diagramZoom ? document.getElementById(trigger.dataset.diagramZoom) : trigger;
    const svg = target?.matches('svg') ? target : target?.querySelector('svg:not(.n9-zoom-icon)');
    if (!svg) return;
    if (!viewer) createViewer();
    source = trigger;
    const lang = document.documentElement.lang;
    const words = strings[lang.startsWith('zh') ? 'zh-TW' : lang.startsWith('ja') ? 'ja' : 'en'];
    const figure = target.closest('figure');
    const heading = target.querySelector('.n9-diagram-heading') || figure?.querySelector('.n9-diagram-heading') || target.closest('section')?.querySelector('h2');
    const title = heading?.textContent.trim() || words[0];
    viewer.querySelector('h2').textContent = title;
    viewer.querySelector('small').textContent = words[5];
    viewer.querySelector('.n9-pan-hint').textContent = words[6];
    const info = viewer.querySelector('#n9-zoom-info');
    const caption = target.querySelector('.n9-diagram-caption') || figure?.querySelector('.n9-diagram-caption');
    // 成對剖面圖可帶入詳頁的型錄讀值，換圖時一併更新材料和尺寸。
    const expanded = target.querySelector('.n9-zoom-caption');
    if (expanded) info.replaceChildren(...expanded.cloneNode(true).childNodes);
    else info.textContent = caption?.innerText.trim().replace(/\s*\n\s*/g,' · ') || '';
    info.hidden = !info.textContent;
    const toggle = viewer.querySelector('[data-switch]');
    const next = trigger.dataset.diagramNext && document.getElementById(trigger.dataset.diagramNext);
    toggle.hidden = !next;
    if (next) {
      const label = next.querySelector('.n9-diagram-heading').textContent.trim();
      toggle.textContent = lang.startsWith('ja') ? label + ' に切替' : (lang.startsWith('zh') ? '切換至' : 'Switch to ') + label;
    }
    for (const [index, selector] of ['[data-close]', '[data-scale="-1"]', '[data-scale="1"]', '[data-scale="0"]'].entries()) {
      const button = viewer.querySelector(selector);
      button.title = words[index+1];
      button.setAttribute('aria-label',button.title);
    }
    pane.setAttribute('aria-label', title);
    drawing = copyDrawing(svg);
    if (!drawing.getAttribute('aria-labelledby') && !drawing.getAttribute('aria-label')) drawing.setAttribute('aria-label',title);
    drawing.setAttribute('role','img');
    pane.replaceChildren(drawing);
    if (!viewer.open) viewer.showModal();
    resize(0);
  }
  document.addEventListener('click', e => {
    const target = e.target.closest('[data-diagram-zoom]');
    if (target && !target.disabled && !viewer?.open) open(target);
  });
  // 從實測清單進入時等到正式刀具選取和翻譯完成；直接進詳頁則不攔截操作。
  function showLinkedDrawing() {
    const main = document.querySelector('main');
    if (!main) return;
    let frame;
    const observe = new MutationObserver(schedule);
    function schedule() {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const trigger = Array.from(main.querySelectorAll('button[data-diagram-zoom]'))
          .find(el => !el.disabled && el.getClientRects().length && el.querySelector('svg'));
        if (!trigger) return;
        observe.disconnect();
        if (location.hash === '#machining-diagram') history.replaceState(history.state, '', location.pathname + location.search);
        trigger.scrollIntoView({block:'center',behavior:'instant'});
        trigger.focus({preventScroll:true});
        trigger.click();
      });
    }
    observe.observe(main,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden']});
    schedule();
    // 舊連結或待補資料頁沒有圖面時，不在使用者後續選刀時突然彈出。
    const stop = () => { observe.disconnect(); cancelAnimationFrame(frame); };
    document.addEventListener('pointerdown',stop,{once:true});
    document.addEventListener('keydown',stop,{once:true});
    window.addEventListener('pagehide',stop,{once:true});
  }
  if (requested) document.addEventListener('DOMContentLoaded',showLinkedDrawing,{once:true});
})();
