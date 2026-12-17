/* 型錄初篩與詳細頁的共用入口。只依站內清單載入程式，網址不決定檔案路徑。 */
(() => {
  'use strict';
  const groups = {
    chamfer: { view:'chamfering', folder:'Chamfering_Corner_Radii', title:'Chamfering & Corner Radii' },
    deburring: { view:'deburring', folder:'Deburring', title:'Deburring' },
    nineswiss: { view:'turning', folder:'Turning', title:'Turning (Lathe)' },
    ergo: { view:'ergo', folder:'ER_Taper-Shank_Cutter', title:'ER Taper-Shank Cutter' }
  };
  const script = name => new Promise((resolve,reject) => {
    const el = document.createElement('script');
    el.src = '/CuttingData/Catalog/' + name + '.js';
    el.onload = resolve;
    el.onerror = () => reject(new Error('Catalog unavailable: ' + name));
    document.head.append(el);
  });
  async function open(item) {
    const host = document.getElementById('tool-host');
    const query = new URLSearchParams(location.search);
    const mode = item ? 'detail' : 'finder';
    const source = item?.catalog || 'deburring';
    const group = groups[source];
    try {
      if (!group) throw new Error('Unsupported catalog');
      await Promise.all([script(source),script(group.view + '-view')]);
      const products = window.NINE9_CATALOG_PRODUCTS;
      const id = item?.id || query.get('product') || 'nc-deburring';
      const product = products.find(p => p.id === id);
      if (!product || query.getAll('product').length > 1) throw new Error('Unknown product');

      // 只保留該系列產生的參數，避免分享網址覆寫目的產品或選型模式。
      function url(detail, target, values = {}) {
        if (!products.some(p => p.id === target)) throw new Error('Invalid product link');
        const params = new URLSearchParams();
        if (detail || source === 'deburring' || source === 'chamfer') params.set('product',target);
        for (const [name,value] of values instanceof URLSearchParams ? values : Object.entries(values)) {
          if (!['product','mode'].includes(name) && value != null && value !== '') params.set(name,value);
        }
        const path = detail ? '/CuttingData/product.html' : '/Machining/' + group.folder + '/index.html';
        return path + (params.size ? '?' + params.toString() : '');
      }
      const detailUrl = (target,values) => url(true,target,values);
      const finderUrl = (target,values) => url(false,target,values);
      if (item) {
        const link = document.getElementById('finderLink');
        link.href = '/Machining/' + group.folder + '/index.html';
        link.textContent = group.title;
        link.hidden = document.getElementById('finderDivider').hidden = false;
      }
      await window.renderCatalogTool(host,{product,products,mode,query,detailUrl,finderUrl});
    } catch (error) {
      const warning = document.createElement('p');
      warning.className = 'alert alert-warning';
      warning.setAttribute('role','alert');
      warning.textContent = 'Unable to open this selection. Choose a product from the catalog or reload the page.';
      host.replaceChildren(warning);
      console.error(error);
    } finally {
      host.setAttribute('aria-busy','false');
    }
  }
  window.NINE9_CATALOG = {open};
  if (document.body.dataset.finder === 'deburring') open();
})();
