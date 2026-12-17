/* 加工用途和切削資料共用產品入口。目錄只管理顯示條件，不參與選刀計算。 */
(() => {
  'use strict';
  const api = window.NINE9_I18N;
  api.register({
    'Browse by workpiece material': ['依工件材料查找','被削材から探す（英語）'],
    'Search products': ['搜尋產品','製品を検索'],
    'Search product or application': ['搜尋產品名稱或加工用途','製品名・加工用途で検索'],
    'Machining application': ['加工用途','加工用途'],
    'All applications': ['全部用途','すべての用途'],
    'Product options': ['產品資料類型','製品データの種類'],
    'All': ['全部','すべて'],
    'Setup tools': ['選型與計算','選定・計算'],
    'Catalog tools': ['型錄與換算','カタログ・換算'],
    'Calculate speed and feed →': ['計算轉速與進給 →','回転速度・送りを計算 →'],
    'Calculate feed →': ['計算進給 →','送り速度を計算 →'],
    'Manual conversion →': ['手動換算 →','手動換算 →'],
    'Open tool finder': ['前往加工初篩','工具を絞り込む'],
    'No products match these filters.': ['沒有符合目前條件的產品。','条件に一致する製品がありません。'],
    'Show all products': ['顯示全部產品','すべての製品を表示']
  });

  // 產品識別只取正式路徑與共用型錄的 product，進入時再帶回該用途的 operation。
  function destinationKey(href) {
    const url = new URL(href,location.href);
    return url.pathname + '#' + (url.searchParams.get('product') || '');
  }
  const productIndex = new Map(CUTTING_DATA_PRODUCTS.map(p => [destinationKey(productDestination(p)),p]));
  const groups = PRODUCT_FAMILIES.map(family => {
    const products = [];
    for (const item of family.products) {
      // 排除只通往產品資源的連結，例如雕刻分類中 NC Spot Drill 的補充資料。
      const product = productIndex.get(destinationKey(item.href));
      if (product) products.push({...product,href:item.href, image:family.image});
    }
    return {id:family.href.split('/').at(-2), title:family.title, href:family.href, products};
  });
  groups.unshift({id:'',title:'All applications',href:'../nine9/products.html',products:CUTTING_DATA_PRODUCTS});

  // 先建立三語索引，切換語系時保留已輸入的搜尋詞、分類和結果。
  const normalize = value => value.normalize('NFKC').toLowerCase().replace(/[\s./·_–-]/g,'');
  const index = new Map(CUTTING_DATA_PRODUCTS.map(p => {
    const names = groups.slice(1).filter(g => g.products.some(item => item.id === p.id)).map(g => g.title);
    return [p.id, [p.name,p.category,p.id,...names].flatMap(api.searchTerms).map(normalize)];
  }));
  function matches(product,kind,query) {
    return (kind === 'all' || kind === productKind(product)) &&
      query.trim().split(/\s+/).every(term => index.get(product.id).some(name => name.includes(normalize(term))));
  }

  document.addEventListener('DOMContentLoaded',() => {
    const byId = id => document.getElementById(id);
    const search = byId('productSearch'), reset = byId('directoryReset');
    const menu = byId('applicationMenu'), list = byId('applicationList');
    const types = [...document.querySelectorAll('[data-kind]')];
    const params = new URLSearchParams(location.search);
    let group = groups.find(g => g.id === params.get('application')) || groups[0];
    let kind = types.find(b => b.dataset.kind === params.get('kind'))?.dataset.kind || 'all';
    search.value = (params.get('q') || '').slice(0,search.maxLength);

    list.innerHTML = groups.map(g => `<button type="button" data-group="${escapeHTML(g.id)}">
      <span>${escapeHTML(g.title)}</span><b>${g.products.length}</b></button>`).join('');
    function render() {
      const filtered = group.products.filter(p => matches(p,kind,search.value));
      // 各用途的數字預告目前搜尋及資料類型下的筆數。保留零筆分類供改選及清除。
      for (const [i,button] of [...list.children].entries()) {
        button.setAttribute('aria-pressed',String(button.dataset.group === group.id));
        button.lastElementChild.textContent = groups[i].products.filter(p => matches(p,kind,search.value)).length;
      }
      for (const button of types) button.setAttribute('aria-pressed',String(button.dataset.kind === kind));
      menu.firstElementChild.textContent = group.title;
      byId('productTitle').firstElementChild.textContent = group.id ? group.title : 'Product Options';
      byId('productCount').textContent = filtered.length;
      const link = byId('finderLink');
      link.href = group.href;
      link.textContent = group.id ? 'Open tool finder' : 'Products by Application';
      byId('directoryEmpty').hidden = filtered.length > 0;
      reset.hidden = !group.id && !search.value && kind === 'all';
      renderProductCards(filtered);

      // 回上一頁時恢復清單，同時保留站台的語言與其他網址參數。
      const url = new URL(location.href);
      for (const [key,value] of Object.entries({application:group.id,kind:kind === 'all' ? '' : kind,q:search.value})) {
        if (value) url.searchParams.set(key,value);
        else url.searchParams.delete(key);
      }
      if (url.href !== location.href) history.replaceState(history.state,'',url);
    }
    function closeMenu() {
      if (menu.getAttribute('aria-expanded') === 'true') {
        menu.setAttribute('aria-expanded','false');
        menu.focus({preventScroll:true});
      }
    }
    menu.addEventListener('click',() => menu.setAttribute('aria-expanded',String(menu.getAttribute('aria-expanded') !== 'true')));
    list.parentElement.addEventListener('keydown',event => { if (event.key === 'Escape') closeMenu(); });
    list.addEventListener('click',event => {
      const button = event.target.closest('[data-group]');
      if (!button) return;
      group = groups.find(g => g.id === button.dataset.group);
      closeMenu();
      render();
    });
    types.forEach(button => button.addEventListener('click',() => {
      kind = button.dataset.kind;
      render();
    }));
    search.addEventListener('input',event => { if (!event.isComposing) render(); });
    search.addEventListener('compositionend',render);
    for (const button of [reset,byId('directoryEmpty').querySelector('button')]) {
      button.addEventListener('click',() => {
        group = groups[0];
        kind = 'all';
        search.value = '';
        menu.setAttribute('aria-expanded','false');
        render();
        search.focus();
      });
    }
    render();
  });
})();
