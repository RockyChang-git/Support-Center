/* 產品總覽和加工初篩共用文字。字典欄序為繁中、日文；中文原稿另附英文。 */
(() => {
  'use strict';
  const api = window.NINE9_I18N;
  const words = new Map();
  const patterns = [];
  const normalize = s => s.trim().replace(/\s+/g,' ');
  api.register = (entries, dynamic) => {
    for (const [key,translations] of Object.entries(entries)) words.set(normalize(key),translations);
    if (dynamic) patterns.push(dynamic);
  };
  const families = {
    'Spotting':['點鑽','スポット加工'],
    'Centering':['中心鑽孔','センタ穴加工'],
    'Drilling':['鑽孔','穴あけ'],
    'Boring':['搪孔','ボーリング加工'],
    'Milling':['銑削','フライス加工'],
    'Helical Drilling':['螺旋鑽孔','ヘリカル穴あけ'],
    'Threading':['螺紋加工','ねじ加工'],
    'Engraving':['雕刻','彫刻加工'],
    'Chamfering & Corner Radii':['倒角與圓角','面取り・コーナーR加工'],
    'Deburring':['去毛邊','バリ取り'],
    'Turning':['車削','旋削加工'],
    'ER Taper-Shank Cutter':['ER 錐柄刀具','ERテーパシャンクカッタ']
  };
  api.register({
    ...families,
    'Recommended grade':['建議刀片牌號','推奨インサート材種'],
    'Matching inserts':['符合條件的刀片','適合インサート'],
    'Pending manufacturer confirmation':['待原廠確認','メーカー確認待ち'],
    'Nine9 Tech Center | Products by Application':['Nine9 支援中心｜依加工用途找產品','Nine9 サポートセンター｜加工用途別の製品'],
    'NINE9 PRODUCT GUIDE':['NINE9 產品指南','NINE9 製品ガイド'],
    'Products by Application':['依加工用途找產品','加工用途別の製品'],
    'Products by machining application':['依加工用途分類的產品','加工用途別の製品一覧'],
    'Related Products':['相關產品','関連製品'],
    'NC Spot Drill (product resources)':['NC Spot Drill（產品資料）','NC Spot Drill（製品資料）'],
    'NineSwiss DM12 · External turning & parting':['NineSwiss DM12 · 外徑車削與切斷','NineSwiss DM12 · 外径旋削・突切り'],
    'NineSwiss DL · Internal turning':['NineSwiss DL · 內孔車削','NineSwiss DL · 内径旋削'],
    'Breadcrumb':['導覽路徑','パンくずリスト'],
    'NINE9 · TOOL FINDER':['NINE9 · 刀具選型','NINE9 · 工具選定'],
    'Nine9 · Tool finder':['Nine9 · 刀具選型','Nine9 · 工具選定'],
    'Loading catalog selection data…':['正在載入選型資料…','選定データを読み込んでいます…'],
    'What are you machining?':['加工需求','加工条件を指定'],
    'Reset filters':['重設篩選','条件をリセット'],
    'Reset':['重設','リセット'],
    'Choose any combination. Results update as you go.':['可自由搭配條件，結果會即時更新。','条件を選ぶと、検索結果が更新されます。'],
    'YOUR OPTIONS':['選型結果','選定結果'],
    'Matching products':['符合條件的產品','条件に合う製品'],
    'No listed product matches these conditions.':['查無符合條件的產品。','条件に合う製品がありません。'],
    'No listed setup matches these conditions. Adjust the filters; missing catalog data is not treated as a match.':['沒有符合條件的組合，請調整篩選條件。型錄資料不足的項目不列入結果。','条件に合う組み合わせがありません。条件を変更してください。カタログ情報が不足している製品は除外されます。'],
    'Select a listed setup and continue to its Cutting Data tool.':['請選擇組合，前往切削資料。','組み合わせを選んで切削データに進みます。'],
    'Matching tool / insert':['適用刀具／刀片','対応工具・インサート'],
    'CATALOG DATA':['型錄資料','カタログデータ'],
    'Catalog assembly':['型錄組合','カタログ掲載の組み合わせ'],
    'View catalog data':['查看型錄資料','カタログデータを見る'],
    'Get cutting data':['查看切削資料','切削データを見る'],
    'Selection scope':['選型範圍','選定範囲'],
    'Workpiece material':['工件材料','被削材'],
    'All materials':['所有材料','すべての被削材'],
    'All listed options':['所有選項','すべての選択肢'],
    'Unlisted selection — revise':['清單中無此項目，請重新選擇','一覧にない項目です。選び直してください'],
    'No verified tool link is available.':['尚無已確認的工具連結。','確認済みの工具リンクがありません。'],
    'Catalog selection data could not be loaded. Reload the page to try again.':['無法載入選型資料，請重新整理頁面。','選定データを読み込めませんでした。ページを再読み込みしてください。'],
    'Preselection uses the existing product catalog and selection rules. It does not calculate speed, feed or programmed depth. Choose a listed setup to continue to Cutting Data. Product-type matches with incomplete data are marked for catalog review.':['初篩依據產品型錄與選型規則，轉速、進給及程式深度請到切削資料頁設定。資料不完整的系列會標示需核對型錄。','製品カタログと選定条件に基づく絞り込みです。回転数、送り、プログラム深さは切削データ画面で設定します。情報が不足している製品には要確認と表示します。'],
    'Cutting Data':['切削資料','切削データ'],
    'Nine9 Tech Center | Cutting Data':['Nine9 支援中心｜切削資料','Nine9 サポートセンター｜切削データ'],
    'Select a product':['選擇產品','製品を選択'],
    'Choose a product to find matching inserts or calculate cutting conditions.':['選擇產品以查找適用刀片或計算切削條件。','製品を選び、対応するインサートや切削条件を確認できます。'],
    'Product Options':['產品清單','製品一覧'],
    'Choose a setup tool or view the catalog for your product.':['開啟選型工具或查看產品型錄。','工具の設定またはカタログの確認に進みます。'],
    'Cutting data product selector':['切削資料產品選擇','切削データの製品選択'],
    'Turning / Lathe':['車削／車床','旋削・旋盤用'],
    'Spotting / Chamfering':['點鑽／倒角','スポット加工・面取り'],
    'Micro Spotting':['微小點鑽','微細スポット加工'],
    'Chamfering':['倒角','面取り'],
    'Corner Rounding':['圓角加工','コーナーR加工'],
    'ER tooling system':['ER 刀具系統','ER工具システム'],
    'Open Calculator →':['開啟計算器 →','計算ツールを開く →'],
    'View catalog data →':['查看型錄資料 →','カタログデータを見る →'],
    'Set Up Thread Milling →':['設定螺紋銑削 →','ねじ切り加工を設定 →'],
    'Set Up Engraving':['設定雕刻','彫刻条件を設定'],
    'Set Up Center Hole →':['設定中心孔 →','センタ穴を設定 →'],
    'Set Up Drilling →':['設定鑽孔 →','穴あけ条件を設定 →'],
    'Set Up Hole →':['設定孔加工 →','穴加工を設定 →'],
    'Set Up Boring →':['設定搪孔 →','ボーリング条件を設定 →']
  },(text,lang) => {
    if (lang === 'en') return;
    const zh = lang === 'zh-TW';
    let m;
    if ((m = text.match(/^APPLICATION (\d+)$/))) return '加工用途 ' + m[1];
    if ((m = text.match(/^(\d+) machining applications$/))) return zh ? m[1]+' 種加工用途' : '加工用途 '+m[1]+' 種類';
    if ((m = text.match(/^(\d+) product (?:family|families) (?:match|listed)$/))) return zh ? '共 '+m[1]+' 個產品系列' : '該当する製品は '+m[1]+' シリーズ';
    if ((m = text.match(/^(\d+) listed setups?$/))) return zh ? m[1]+' 種組合' : m[1]+' 通りの組み合わせ';
    if (text.startsWith('View ') && Object.hasOwn(families,text.slice(5))) {
      const family = families[text.slice(5)];
      return zh ? '查看'+family[0] : family[1]+'を見る';
    }
    if (text.endsWith(' | Find a Tool') && Object.hasOwn(families,text.split(' | ')[0])) {
      const family = families[text.split(' | ')[0]];
      return zh ? family[0]+'｜刀具選型' : family[1]+'｜工具選定';
    }
  });

  // 只替換顯示文字。以原始字串為基準，可連續換語系，也可接受選型器重新輸出的內容。
  const original = new WeakMap();
  // 舊雙語工具在資料重繪後也會掃描文字，讓它們跳過目前仍由共用字典管理的譯文。
  api.isTranslated = (node, attr = '') => {
    const saved = original.get(node)?.[attr];
    return Boolean(saved && saved.output !== saved.source &&
      saved.output === (attr ? node.getAttribute(attr) : node.nodeValue));
  };
  const translatable = ['aria-label','aria-description','aria-valuetext','title','placeholder','data-placeholder','alt','label'];
  const protectedText = 'script,style,textarea,code,pre,[translate="no"],[contenteditable="true"]';
  function translate(source) {
    const key = normalize(source);
    if (!key) return source;
    const lang = api.language;
    const value = words.get(key)?.[lang === 'zh-TW' ? 0 : lang === 'ja' ? 1 : 2];
    if (value !== undefined) return value;
    const errors = key.split(/(?<=\.) (?=Choose |Enter |Select )/);
    if (errors.length > 1) return errors.map(translate).join(' ');
    for (const rule of patterns) {
      const result = rule(key,lang);
      if (result !== undefined && result !== null && result !== key) return result;
    }
    return source;
  }
  api.translate = translate;
  // 跨語搜尋參照同一份正式字典，不影響使用者當下的顯示語系。
  api.searchTerms = source => [source, ...(words.get(normalize(source)) || [])].filter(Boolean);
  function update(node,attr) {
    const now = attr ? node.getAttribute(attr) : node.nodeValue;
    if (!now?.trim()) return;
    const state = original.get(node) || {};
    const saved = state[attr];
    const source = saved && saved.output === now ? saved.source : now;
    const translation = translate(source);
    const output = translation === source ? source : source.replace(/\S[\s\S]*\S|\S/,() => translation);
    if (now === output) return;
    state[attr] = {source,output};
    original.set(node,state);
    if (attr) node.setAttribute(attr,output);
    else {
      const option = node.parentElement;
      // HTML 未明列 value 時，選項顯示文字也會成為識別值，須在翻譯前固定。
      if (option?.tagName === 'OPTION' && !option.hasAttribute('value')) option.value = option.value;
      node.nodeValue = output;
    }
  }
  // 型錄查詢會在選刀後重新設定分享連結。略過工具內部使用的語言切換連結與原始 PDF。
  function applyLink(link) {
    if (!link.matches('a[href]:not([href^="#"]):not(#languageSwitch):not(#languageToggle)') ||
        link.origin !== location.origin ||
        !/^\/(?:nine9\/products\.html|(?:Machining|CuttingData)\/.*(?:\.html|\/))$/i.test(link.pathname)) return;
    // 材料查找僅有英、繁中兩版，日語頁面的入口明示將開啟英文版。
    const next = api.language === 'ja' && link.pathname === '/CuttingData/Materials/index.html'
      ? new URL('./Materials/index.html?lang=en', location.origin + '/CuttingData/').href
      : api.withLanguage(link.href);
    if (link.href !== next) link.href = next;
  }
  function visit(root) {
    if (!root.isConnected) return;
    if (root.nodeType === Node.TEXT_NODE) {
      if (!root.parentElement?.closest(protectedText)) update(root,'');
      return;
    }
    if (root.nodeType !== Node.ELEMENT_NODE || root.matches('script,style,textarea,code,pre,[translate="no"]')) return;
    if (root.matches('#tool-host > [lang]')) root.lang = api.htmlLanguage;
    applyLink(root);
    for (const attr of translatable) if (root.hasAttribute(attr)) update(root,attr);
    // 原廠回覆屬於使用者輸入，僅翻譯欄位提示，不變更回答內容。
    if (root.matches('[contenteditable="true"]')) return;
    for (const child of root.childNodes) visit(child);
  }
  function start() {
    const zones = [...document.querySelectorAll('main,body > dialog,body > .mobile-summary,body > .mobile-results,body > .skip-link,head > title')];
    const observer = new MutationObserver(records => {
      for (const record of records) {
        if (record.type === 'attributes' && record.attributeName === 'href') applyLink(record.target);
        else if (record.type === 'attributes') update(record.target,record.attributeName);
        else if (record.type === 'characterData') visit(record.target);
        else record.addedNodes.forEach(visit);
      }
    });
    function apply() {
      document.documentElement.lang = api.htmlLanguage;
      zones.forEach(visit);
    }
    apply();
    for (const root of zones) observer.observe(root,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:[...translatable,'href']});
    document.addEventListener('nine9:languagechange',apply);
  }
  document.addEventListener('DOMContentLoaded',start,{once:true});
})();
