/* 共用顯示格式，頁面僅透過已知欄位還原篩選條件。 */
window.MillView = (() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const esc = text => String(text ?? '').replace(/[&<>"']/g, symbol => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[symbol]);
  const operation = { A: '90° shoulder milling', C: 'Torus radius milling' };
  const mounting = { shank: 'Cylindrical shank', screw: 'Screw-fit head' };
  const connection = holder => holder.mount === 'shank' ? 'Ø' + holder.connection : holder.connection.replace('x', '×');
  const label = row => [row.iso, row.name, row.sample].filter(Boolean).join(' · ');
  const uniqueNumbers = list => [...new Set(list)].sort((a,b) => Number(a) - Number(b));
  // 分享網址可能把 R1.0 簡寫為 1，還原為選項的原始字串；不接受非十進位格式。
  const radiusValue = (radii, value) => /^\d+(?:\.\d+)?$/.test(value || '')
    ? radii.find(r => Number(r) === Number(value)) || '' : '';
  const filters = ['series', 'diameter', 'mount', 'material', 'radius', 'search'];
  const path = (base, values) => {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(values)) {
      if (value != null && value !== '') params.set(key, value);
    }
    return params.size ? base + '?' + params.toString() : base;
  };
  const options = (field, items, value = '') => {
    field.replaceChildren(...items.map(([id, text]) => new Option(text, id)));
    if (items.some(([id]) => id === value)) field.value = value;
  };
  const pdf = page => `/CuttingData/PowerMill/sources/12_Power%20Mill_p142-147.pdf#page=${Number(page)-141}`;

  /* 以型錄原圖對照刀體類型。用 SVG viewBox 選取原圖範圍，不改寫檔案。 */
  const boxes = {
    A: { shank: ['488 411 337 61', '102 410 350 95'], screw: ['573 848 190 77', '123 841 218 108'] },
    C: { shank: ['526 426 300 55', '103 423 367 89'], screw: ['559 699 176 78', '116 699 201 87'] }
  };
  function picture(holder, drawing = false) {
    const box = boxes[holder.series][holder.mount][Number(drawing)];
    const text = `${holder.series} series · ${mounting[holder.mount]} · ${drawing ? 'dimension drawing' : 'catalog photo'}`;
    return `<svg class="${drawing ? 'holder-drawing' : 'holder-photo'}" role="img" aria-label="${esc(text)}"
      viewBox="${box}" xmlns="http://www.w3.org/2000/svg" overflow="hidden">
      <image width="923" height="1313" href="/CuttingData/PowerMill/images/page-${holder.page-141}.png"/>
    </svg>`;
  }
  async function start(render) {
    try {
      const data = await MillCatalog.load();
      render(data);
      byId('loading').hidden = true;
      byId('workspace').hidden = false;
    } catch (error) {
      console.error(error);
      const loading = byId('loading');
      loading.setAttribute('role','alert');
      loading.innerHTML = `Unable to load the Power Mill catalog. <a href="">Try again</a> or
        <a href="${pdf(142)}">open the original catalog</a>.`;
    }
  }
  return { byId, esc, operation, mounting, connection, label, uniqueNumbers, radiusValue, filters, path, options, pdf, picture, start };
})();
