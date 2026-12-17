/* 正式目錄是工法與工具入口的唯一來源。相對網址從目錄頁解析，保留加工參數。 */
const homeCatalog = (() => {
  'use strict';
  const site = window.NINE9_I18N;
  const catalogURL = new URL('/nine9/products.html', location.href);
  const resolve = href => new URL(href, catalogURL);
  const photos = '/assets/home-products/';
  const image = key => photos + (key.includes('.') ? key : key + '.webp');

  // 首頁的照片順序與提示文字；新增的分類未指定照片時仍會顯示目錄圖示。
  const art = {
    Spotting: ['ace', 'Material, point angle and diameter', '材料、刀尖角度與直徑', '被削材・先端角・加工径'],
    Engraving: ['engraving-tools.jpg', 'Line width and depth', '刻線寬度與深度', '彫刻線の幅と深さ'],
    Drilling: ['drilling-workpiece', 'Hole diameter, depth and material', '孔徑、深度與材料', '穴径・穴深さ・被削材'],
    'Chamfering & Corner Radii': ['chamfer', 'Edge profile and size', '倒角角度與圓角半徑', '面取り角度・コーナー半径'],
    Boring: ['ninebore', 'Bore diameter and depth', '搪孔直徑與深度', 'ボーリング径・深さ'],
    Centering: ['center', 'Center hole form and size', '中心孔形式與尺寸', 'センタ穴の形状と寸法'],
    'Helical Drilling': ['helix', 'Hole diameter and toolpath', '孔徑與螺旋刀路', '穴径とヘリカル軌跡'],
    Threading: ['thread', 'Thread type and pitch', '螺紋規格與牙距', 'ねじの種類・ピッチ'],
    Milling: ['power', 'Cutter diameter and mounting', '銑刀直徑與裝夾方式', '工具径・取付方式'],
    Deburring: ['deburring', 'Front and back edges', '正面與背面孔緣', '穴の表裏のエッジ'],
    Turning: ['swiss', 'External, internal and parting', '外徑、內孔與切斷', '外径・内径・突切り'],
    'ER Taper-Shank Cutter': ['ergo-mill', 'ER size and application', 'ER 規格與加工用途', 'ERサイズ・加工用途']
  };
  const order = Object.keys(art);
  const terms = s => site.searchTerms(s).map(normalize);
  function normalize(s) {
    return s.normalize('NFKC').toLowerCase().replace(/[\s./·_–-]/g, '');
  }
  const families = PRODUCT_FAMILIES.map(family => {
    const [shot, note, zh, ja] = art[family.title] || [];
    if (note) site.register({ [note]: [zh, ja] });
    const keywords = terms(family.title);
    if (family.title === 'Spotting') keywords.push('鑽點');
    return { ...family, href: resolve(family.href).href, shot, note, keywords,
      src: shot ? image(shot) : resolve(family.image).href, rank: shot ? order.indexOf(family.title) : order.length };
  });

  // 同一點鑽刀可做倒角。系列清單僅列一次，保留各工法對應的切削入口。
  const byTool = new Map();
  for (const family of families) {
    for (const product of family.products) {
      const url = resolve(product.href);
      if (!url.pathname.startsWith('/CuttingData/')) continue;
      const key = url.pathname + '#' + (url.searchParams.get('product') || '');
      if (!byTool.has(key)) byTool.set(key, {name: product.name, keywords: terms(product.name), uses: []});
      byTool.get(key).uses.push({ family, href: url.href });
    }
  }
  const series = [...byTool.values()].sort((a,b) => a.name.localeCompare(b.name, 'en'));
  families.sort((a,b) => a.rank - b.rank);

  const methods = document.querySelector('#method-list');
  const products = document.querySelector('#series-list');
  const showMethods = document.querySelector('#show-methods');
  const showSeries = document.querySelector('#show-series');
  const search = document.querySelector('#tool-search');
  const empty = document.querySelector('#search-empty');
  let seriesMode = false;

  // 節點只建立一次，搜尋及換語系保留焦點與目前輸入值。
  function entry(list, className, title, note) {
    const li = document.createElement('li');
    const link = document.createElement('a');
    link.className = className;
    const label = document.createElement('strong');
    label.textContent = title;
    const detail = document.createElement('span');
    detail.textContent = note;
    const arrow = document.querySelector('.primary-cta svg').cloneNode(true);
    if (className === 'method-entry') {
      const caption = document.createElement('span');
      caption.className = 'method-copy';
      caption.append(label, detail);
      arrow.classList.add('method-arrow');
      link.append(caption, arrow);
    } else link.append(label, detail, arrow);
    li.append(link);
    list.append(li);
    return link;
  }

  for (const family of families) {
    const link = entry(methods, 'method-entry', family.title, family.note || '');
    const frame = document.createElement('span');
    frame.className = 'method-image';
    // 不支援原圖取景的瀏覽器改在同尺寸背景內選取 DL 欄，避免顯示整張型錄。
    const useBackground = family.shot === 'swiss' && !CSS.supports('object-view-box', 'inset(0)');
    const img = useBackground ? document.createElement('span') : new Image();
    if (useBackground) {
      img.style.backgroundImage = 'url("' + family.src + '")';
    } else {
      img.alt = '';
      img.loading = 'lazy';
      img.decoding = 'async';
      img.src = family.src;
    }
    img.className = family.shot === 'drilling-workpiece' ? 'drill-workpiece' : 'photo-' + family.shot;
    frame.append(img);
    link.prepend(frame);
    family.link = link;
  }
  for (const tool of series) tool.link = entry(products, 'series-entry', tool.name, '');

  function render() {
    const query = search.value.trim().split(/\s+/).map(normalize).filter(Boolean);
    const matches = keywords => query.every(q => keywords.some(name => name.includes(q)));
    const visible = new Set();
    let count = 0;
    for (const tool of series) {
      const uses = tool.uses.filter(({family}) => matches([...tool.keywords, ...family.keywords]));
      tool.link.parentElement.hidden = !uses.length;
      if (!uses.length) continue;
      count++;
      uses.forEach(use => visible.add(use.family));
      tool.link.href = site.withLanguage(uses[0].href);
      tool.link.querySelector('span').textContent = uses.map(use => site.translate(use.family.title)).join(' · ');
    }
    let total = 0;
    for (const family of families) {
      const found = visible.has(family) || matches(family.keywords);
      family.link.parentElement.hidden = !found;
      family.link.href = site.withLanguage(family.href);
      if (found) total++;
    }
    showSeries.querySelector('small').textContent = count;
    showMethods.querySelector('small').textContent = total;
    showSeries.setAttribute('aria-pressed', String(seriesMode));
    showMethods.setAttribute('aria-pressed', String(!seriesMode));
    methods.hidden = seriesMode;
    products.hidden = !seriesMode;
    const results = seriesMode ? count : total;
    empty.hidden = results > 0;
    const language = site.language;
    document.querySelector('#search-count').textContent = language === 'ja' ? results + ' 件' :
      language === 'zh-TW' ? '共 ' + results + ' 筆' : results + ' results';
  }
  function reset() {
    search.value = '';
    render();
  }
  function filter() {
    const q = normalize(search.value);
    if (q && !seriesMode) seriesMode = series.some(tool => tool.keywords.some(name => name.includes(q)));
    render();
  }
  showSeries.addEventListener('click', () => { seriesMode = true; render(); });
  showMethods.addEventListener('click', () => { seriesMode = false; render(); });
  document.querySelector('.primary-cta').addEventListener('click', () => { seriesMode = false; reset(); });
  empty.querySelector('button').addEventListener('click', () => { reset(); search.focus(); });
  search.addEventListener('input', event => { if (!event.isComposing) filter(); });
  search.addEventListener('compositionend', filter);
  document.addEventListener('nine9:languagechange', render);
  render();
  return { image, families, series };
})();
