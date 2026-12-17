/* 型錄頁與銑刀頁共用公制換算。純計算不讀畫面，也不以刀柄尺寸補足缺少的切削直徑。 */
(() => {
  'use strict';
  const positive = n => Number.isFinite(n) && n > 0;
  const validRange = a => Array.isArray(a) && a.length === 2 && positive(a[0]) && positive(a[1]) && a[0] <= a[1];
  const inside = (n,bounds) => n >= bounds[0] && n <= bounds[1];
  function number(value) {
    if (typeof value === 'number') return value;
    const s = String(value ?? '').trim().normalize('NFKC');
    return /^(?:\d+\.?\d*|\.\d+)$/.test(s) ? Number(s) : NaN;
  }
  function range(text) {
    const values = String(text).trim().split(/\s*[~–～]\s*/).map(number);
    if (values.length === 1) values.push(values[0]);
    return validRange(values) ? values : null;
  }

  // f 為每轉，fz 為每刃。型錄直接給 S 時，不以刀片直徑倒推 Vc。
  function calculate(c,v) {
    const manual = c.manual === true;
    const direct = c.rpm !== undefined;
    const unit = c.feedUnit;
    const z = unit === 'fz' ? c.teeth : 1;
    const speeds = direct ? c.rpm : c.vc;
    const speedKey = direct ? 'rpm' : 'vc';
    const fail = (error,field = '') => ({error,field});
    if (!['f','fz'].includes(unit) || !Number.isSafeInteger(z) || z < 1 ||
        (c.turning && (direct || unit !== 'f' || c.diameter !== undefined)) ||
        (direct && c.vc !== undefined) || (manual && (direct || c.vc !== undefined || c.feed !== undefined)) ||
        (!manual && (!validRange(speeds) || !validRange(c.feed))) ||
        (c.diameter !== undefined && !positive(c.diameter)) ||
        (c.vcOptions && (!validRange(c.vc) || !Array.isArray(c.vcOptions) || !c.vcOptions.length || !c.vcOptions.every(n=>positive(n) && inside(n,c.vc))))) {
      return fail('incomplete');
    }
    const d = c.diameter ?? number(v.diameter);
    const speed = number(v[speedKey]);
    const feed = number(v.feed);
    const limited = String(v.limit ?? '').trim() !== '';
    const limit = number(v.limit);
    const entries = [];
    if (!direct && c.diameter == null) entries.push(['diameter',d]);
    entries.push([speedKey,speed],['feed',feed]);
    if (c.requireLimit || c.turning || limited) entries.push(['limit',limit]);
    // 明確錯誤優先顯示，不因另一欄尚未填寫而隱藏。限速不會自動截斷或改寫進給。
    for (const [key,n] of entries) {
      if (String(v[key] ?? '').trim() === '') continue;
      if (!positive(n)) return fail('positive',key);
      if (key === speedKey && !manual && !inside(n,speeds)) return fail('outside',key);
      if (key === 'feed' && !manual && !inside(n,c.feed)) return fail('outside',key);
      if (key === 'vc' && c.vcOptions && !c.vcOptions.includes(n)) return fail('listed',key);
    }
    if (entries.some(([,n]) => !positive(n))) return fail('missing');
    const rpm = direct ? speed : speed * 1000 / (Math.PI * d);
    if (limited && rpm > limit) return fail('limit','limit');
    const factor = v.slot ? c.slotFactor : 1;
    if (!positive(factor) || factor > 1) return fail('incomplete');
    const rate = rpm * z * feed * factor;
    if (![rpm,rate].every(n => positive(n) && n <= Number.MAX_SAFE_INTEGER)) return fail('positive');
    return {rpm,rate};
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = {calculate,range};
    return;
  }
  const escape = value => String(value ?? '').replace(/[&<>"']/g,ch=>({
    '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
  })[ch]);
  const fmt = n => String(Number(n.toFixed(3)) || n.toPrecision(3));
  const errors = {
    incomplete:'The selected catalog row is incomplete.',
    missing:'Complete the required fields to calculate.',
    outside:'Use a value within the displayed catalog range.',
    listed:'Choose one of the listed speeds.',
    positive:'Enter a positive number in each field.',
    limit:'Calculated speed exceeds the confirmed limit. Check the cutting conditions.'
  };

  // 色標只讀取該產品提供的 ISO 分類。保留原下拉供完整料名、鍵盤與既有交接流程使用。
  const controllers = new WeakMap();
  function materials(select,items) {
    if (!select) return () => {};
    controllers.get(select)?.dispose();
    const group = document.createElement('div');
    group.className = 'n9-materials';
    group.setAttribute('role','group');
    group.setAttribute('aria-label','Material shortcuts');
    for (const item of items) {
      const opt = [...select.options].find(option=>option.value === String(item.value));
      if (!opt || opt.disabled) continue;
      const iso = /^[PMKNSH]$/.test(item.iso) ? item.iso : '';
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.dataset.value = opt.value;
      const name = String(item.label || opt.text);
      btn.innerHTML = `<b data-iso="${iso}">${iso || '–'}</b><span>${escape(name)}</span>`;
      // 選單文字若原本就含 ISO，色塊只顯示一次字母，保留完整 JIS 料號翻譯。
      if (iso && name.startsWith(iso + ' · ')) {
        const label = btn.lastElementChild;
        label.translate = false;
        label.dataset.materialName = name;
        label.textContent = (window.NINE9_I18N?.translate(name) || name).slice(4);
      }
      group.append(btn);
    }
    select.after(group);
    const sync = () => {
      for (const btn of group.children) {
        const opt = [...select.options].find(o=>o.value === btn.dataset.value);
        btn.disabled = select.disabled || !opt || opt.disabled;
        btn.setAttribute('aria-pressed',String(select.value === btn.dataset.value));
      }
    };
    group.addEventListener('click',event=>{
      const btn = event.target.closest('button');
      if (!btn || btn.disabled || select.value === btn.dataset.value) return;
      select.value = btn.dataset.value;
      sync();
      select.dispatchEvent(new Event('change',{bubbles:true}));
      // 產品可能整區重繪，回到對應的材料按鈕，避免焦點跳至頁首。
      const next = select.isConnected ? select : document.getElementById(select.id);
      const current = next?.nextElementSibling;
      if (current?.classList.contains('n9-materials')) current.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});
    });
    select.addEventListener('change',sync);
    controllers.set(select,{dispose(){ select.removeEventListener('change',sync); group.remove(); }});
    sync();
    return sync;
  }

  document.addEventListener('nine9:languagechange',()=>{
    for (const label of document.querySelectorAll('.n9-materials [data-material-name]')) {
      label.textContent = window.NINE9_I18N.translate(label.dataset.materialName).replace(/^[PMKNSH] · /,'');
    }
  });

  function mount(host,c) {
    if (!host) return;
    host.replaceChildren();
    if (!c) return;
    const direct = c.rpm !== undefined;
    const key = direct ? 'rpm' : 'vc';
    const speeds = direct ? c.rpm : c.vc;
    const perTooth = c.feedUnit === 'fz';
    const title = c.manual ? 'Manual speed and feed conversion' : 'Speed and feed calculator';
    const fields = [];
    function field(id,label,unit,bounds,choices) {
      const options = choices || (validRange(bounds) ? [...new Set(bounds)] : []);
      const fixed = options.length === 1;
      const hint = choices ? choices.join(' / ') : options.join(' – ');
      fields.push(`<div class="n9-field">
        <label><span>${escape(label)}</span>
          <span class="n9-input"><input inputmode="decimal" autocomplete="off" type="text" maxlength="18"
            data-field="${id}" placeholder="${escape(hint || '—')}" ${fixed ? `value="${options[0]}" readonly` : ''}
            ${id !== 'limit' || c.requireLimit || c.turning ? 'required' : ''}>
            <span>${unit}</span></span>
        </label>
        ${options.length > 1 ? `<div class="n9-values" role="group" aria-label="${escape(label)}">${options.map(n =>
          `<button type="button" data-input="${id}" data-number="${escape(n)}">${escape(n)}</button>`
        ).join('')}</div>` : ''}
      </div>`);
    }
    if (!direct && c.diameter == null) field('diameter',c.turning ? 'Workpiece cutting Ø' : 'Effective cutting Ø','mm');
    field(key,direct ? 'Spindle speed S' : 'Cutting speed Vc',direct ? 'rpm' : 'm/min',speeds,c.vcOptions);
    field('feed',perTooth ? 'Feed per tooth fz' : 'Feed per revolution f',perTooth ? 'mm/tooth' : 'mm/rev',c.feed);
    field('limit',c.requireLimit || c.turning ? 'Confirmed speed limit' : 'Speed limit (optional)','rpm');

    const formula = [
      direct ? '' : 'S = 1000 × Vc / (π × D)',
      'F = S × ' + (perTooth ? 'Z × fz' : 'f')
    ].filter(Boolean).join('　·　');
    const info = [c.source, !direct && c.diameter != null ? 'Ø' + c.diameter + ' mm' : '', perTooth ? 'Z = ' + c.teeth : ''].filter(Boolean);
    host.innerHTML = `<section class="n9-calc" aria-label="${title}">
      <div class="n9-calc-head">
        <div><h3>${title}</h3><p translate="no">${escape(info.join(' · '))}</p></div>
        <button type="button" class="n9-clear">Clear values</button>
      </div>
      ${c.manual ? '<p class="n9-caution">Use verified inputs only. No catalog cutting values are supplied for this setup.</p>' : ''}
      ${c.note ? `<p class="n9-note">${escape(c.note)}</p>` : ''}
      <div class="n9-fields">${fields.join('')}</div>
      ${c.slotFactor ? `<label class="n9-slot"><input type="checkbox" data-slot><span>Slotting · reduce feed</span> <strong>${escape(fmt((1-c.slotFactor)*100))}%</strong></label>` : ''}
      <div class="n9-calc-output" role="status" aria-live="polite" aria-atomic="true">
        <div><span>Spindle speed S</span><strong data-rpm>—</strong> <small>rpm</small></div>
        <div><span>Feed rate F</span><strong data-rate>—</strong> <small>mm/min</small></div>
        <p class="n9-feedback"></p>
      </div>
      <details><summary>Formula and limits</summary><p translate="no">${formula}<span data-factor></span></p>
        <p>${c.turning ? 'Use the actual cutting diameter at one point. This is not a constant surface speed program.' : 'Confirm the tool, workholding and machine limits before use. No path compensation is applied.'}</p>
      </details>
    </section>`;
    const box = host.firstElementChild;
    const inputs = [...box.querySelectorAll('[data-field]')];
    const shortcuts = [...box.querySelectorAll('[data-number]')];
    const slot = box.querySelector('[data-slot]');
    function update() {
      const values = Object.fromEntries(inputs.map(input=>[input.dataset.field,input.value]));
      values.slot = Boolean(slot?.checked);
      const result = calculate(c,values);
      for (const input of inputs) input.setAttribute('aria-invalid',String(result.field === input.dataset.field));
      for (const btn of shortcuts) btn.setAttribute('aria-pressed',String(number(values[btn.dataset.input]) === Number(btn.dataset.number)));
      box.querySelector('[data-factor]').textContent = values.slot ? ' × ' + c.slotFactor : '';
      box.querySelector('[data-rpm]').textContent = result.error ? '—' : fmt(result.rpm);
      box.querySelector('[data-rate]').textContent = result.error ? '—' : fmt(result.rate);
      const status = box.querySelector('.n9-feedback');
      status.classList.toggle('is-error',Boolean(result.error && result.error !== 'missing'));
      status.textContent = result.error ? errors[result.error] : values.slot ? 'Slotting reduction applied.' : 'Calculated values. Verify setup limits before use.';
    }
    box.addEventListener('input',event=>{event.stopPropagation();update();});
    box.addEventListener('change',event=>event.stopPropagation());
    box.addEventListener('click',event=>{
      event.stopPropagation();
      const button = event.target.closest('button');
      if (!button) return;
      if (button.dataset.input) {
        const key = button.dataset.input;
        inputs.find(input=>input.dataset.field===key).value = button.dataset.number;
      } else {
        for (const input of inputs) if (!input.readOnly) input.value = '';
        if (slot) slot.checked = false;
        inputs.find(input=>!input.readOnly)?.focus({preventScroll:true});
      }
      update();
    });
    update();
  }
  window.Nine9Cutting = {mount,materials,calculate,range};
})();
