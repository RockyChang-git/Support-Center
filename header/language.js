/* 頁首片段由不同頁面非同步插入。統一在這裡接線，避免依賴 innerHTML 中不會執行的 script。 */
(() => {
  'use strict';
  const storageKey = 'nine9.language';
  const codes = ['en','zh-TW','ja'];
  const current = new URL(location.href);
  const thread = /\/NCProgram\/Thread_Milling_V2\/(?:index\.html)?$/.test(current.pathname);
  const bilingual = /\/(?:Machining\/Drilling|CuttingData\/(?:NineBore|SuperDrill|SuperPowerDrill))\/(?:index\.html|catalog-notes\.html)?$/.test(current.pathname);
  const normalize = code => code === 'zh' || code === 'zh-Hant' ? 'zh-TW' : codes.includes(code) ? code : '';
  const requested = normalize(current.searchParams.get('lang'));
  let saved;
  try { saved = normalize(localStorage.getItem(storageKey)); } catch { /* 禁用儲存時仍可用網址選語言。 */ }
  let language = requested || saved || 'en';
  function remember(code) {
    try { localStorage.setItem(storageKey, code); } catch { /* 本次切換不依賴儲存權限。 */ }
  }
  // 保留各工具原生的繁中代碼。在其選型腳本之前套用偏好，避免重載兩次。
  const codeForTool = code => thread && code === 'zh-TW' ? 'zh' : code;
  if ((bilingual || thread) && (requested || language === 'zh-TW')) {
    current.searchParams.set('lang',codeForTool(language));
    history.replaceState(history.state,'',current);
  }

  // 全站只管理導覽及語言偏好，頁面本身的文字由對應功能註冊。
  const api = window.NINE9_I18N = {
    get language() { return language; },
    get htmlLanguage() { return language === 'zh-TW' ? 'zh-Hant' : language; },
    withLanguage(href) {
      const url = new URL(href,location.href);
      if (url.origin === location.origin && (language !== 'en' || requested || url.searchParams.has('lang'))) {
        url.searchParams.set('lang',language);
      }
      return url.href;
    }
  };
  const labels = {
    en:['Change language','Language','Technical Support Portal','Products','Cutting Data','NC Program','Contact Us','Global Website','Open menu','Close menu'],
    'zh-TW':['切換語言','語言','技術支援中心','產品','切削資料','NC 程式','聯絡我們','全球官網','開啟選單','關閉選單'],
    ja:['言語を切り替える','言語','テクニカルサポート','製品','切削データ','NCプログラム','お問い合わせ','グローバルサイト','メニューを開く','メニューを閉じる']
  };
  const panelLabels = {
    en: ['Choose language','Navigation','Close'],
    'zh-TW': ['選擇語言','網站導覽','關閉'],
    ja: ['言語を選択','サイトメニュー','閉じる']
  };
  // 兩處代號共用同一個來源，網址和工具仍使用完整的 zh-TW。
  const shortCode = value => value.split('-')[0].toUpperCase();
  function mount(header) {
    const area = header.querySelector('#siteLanguage');
    const button = header.querySelector('#siteLanguageButton');
    const menu = header.querySelector('#siteLanguageMenu');
    const options = [...menu.querySelectorAll('[data-language]')];
    const hamburger = header.querySelector('#mobileMenuBtn');
    const nav = header.querySelector('#topNav');
    const mobile = window.matchMedia('(max-width: 991.98px)');
    const shade = document.createElement('div');
    shade.className = 'menu-shade';
    shade.setAttribute('aria-hidden','true');
    shade.hidden = true;
    header.prepend(shade);
    const codeLabel = document.createElement('span');
    codeLabel.className = 'language-code';
    codeLabel.setAttribute('aria-hidden','true');
    button.append(codeLabel);
    options.forEach(option => { option.dataset.code = shortCode(option.dataset.language); });

    // 保留原本的語言標題與連結，手機版加上可還原焦點的關閉鍵。
    function heading(panel,title,trigger) {
      const row = document.createElement('div');
      row.className = 'menu-heading';
      const close = document.createElement('button');
      close.type = 'button';
      close.className = 'menu-close';
      close.addEventListener('click',() => {
        closePanels();
        trigger.focus({preventScroll:true});
      });
      row.append(title,close);
      panel.prepend(row);
      return close;
    }
    const title = header.querySelector('#siteLanguageLabel');
    const navTitle = document.createElement('span');
    navTitle.className = 'menu-name';
    const closeLang = heading(menu,title,button);
    const closeNav = heading(nav,navTitle,hamburger);
    nav.querySelectorAll('a').forEach(link => {
      if (link.origin === location.origin && link.pathname === location.pathname) {
        link.setAttribute('aria-current','page');
      }
      link.addEventListener('click',closePanels);
    });
    // 各頁已綁定漢堡按鈕，以導覽列的實際狀態同步遮罩，避免重複開關。
    function mobileLabel() {
      const active = nav.classList.contains('active');
      shade.hidden = !mobile.matches || (menu.hidden && !active);
      hamburger.setAttribute('aria-expanded',String(active));
      hamburger.setAttribute('aria-label',labels[language][active ? 9 : 8]);
    }
    function paint() {
      const words = labels[language];
      header.lang = api.htmlLanguage;
      button.title = words[0];
      button.setAttribute('aria-label',words[0]);
      const [chooseLabel,navLabel,closeLabel] = panelLabels[language];
      codeLabel.textContent = shortCode(language);
      title.textContent = mobile.matches ? chooseLabel : words[1];
      navTitle.textContent = navLabel;
      nav.setAttribute('aria-label',navLabel);
      closeLang.setAttribute('aria-label',closeLabel);
      closeNav.setAttribute('aria-label',closeLabel);
      header.querySelector('.logo-sub').textContent = words[2];
      nav.querySelectorAll('a').forEach((link,index) => {
        link.textContent = words[index+3];
        if (link.origin === location.origin) link.href = api.withLanguage(link.href);
      });
      options.forEach(option => option.setAttribute('aria-pressed',String(option.dataset.language === language)));
      mobileLabel();
    }
    function show(open) {
      if (open) nav.classList.remove('active');
      menu.hidden = !open;
      button.setAttribute('aria-expanded',String(open));
      mobileLabel();
    }
    function closePanels() {
      nav.classList.remove('active');
      show(false);
    }
    function choose(code) {
      if (!codes.includes(code)) return;
      show(false);
      button.focus({preventScroll:true});
      remember(code);
      if (code === language) return;
      // 雙語工具本身會將選型寫到專用連結中，優先帶入該網址的刀具與尺寸。
      const nativeLink = document.querySelector('a#languageSwitch,a#languageToggle');
      const url = new URL(location.href);
      if (bilingual && (code === 'zh-TW' || language === 'zh-TW')) {
        if (nativeLink) new URL(nativeLink.href).searchParams.forEach((v,k) => url.searchParams.set(k,v));
        url.searchParams.set('lang',code);
        location.assign(url.href);
        return;
      }
      if (thread && (language === 'zh-TW') !== (code === 'zh-TW')) {
        document.querySelector('button#languageToggle')?.click();
      }
      language = code;
      url.searchParams.set('lang',codeForTool(code));
      history.replaceState(history.state,'',url);
      paint();
      document.dispatchEvent(new CustomEvent('nine9:languagechange',{detail:code}));
    }
    button.addEventListener('click',() => show(menu.hidden));
    options.forEach(option => option.addEventListener('click',() => choose(option.dataset.language)));
    area.addEventListener('keydown',event => {
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        show(true);
        const step = event.key === 'ArrowDown' ? 1 : -1;
        const index = options.indexOf(event.target);
        options[index < 0 ? (step > 0 ? 0 : options.length-1) : (index + step + options.length) % options.length].focus();
      }
    });
    const dismiss = event => {
      if (!menu.hidden && !area.contains(event.target)) show(false);
      if (nav.classList.contains('active') && !nav.contains(event.target) && !hamburger.contains(event.target)) {
        closePanels();
      }
    };
    document.addEventListener('click',dismiss);
    document.addEventListener('focusin',dismiss);
    document.addEventListener('keydown',event => {
      if (event.key !== 'Escape' || (menu.hidden && !nav.classList.contains('active'))) return;
      event.preventDefault();
      const trigger = menu.hidden ? hamburger : button;
      closePanels();
      trigger.focus({preventScroll:true});
    });
    mobile.addEventListener('change',() => {
      closePanels();
      paint();
    });
    new MutationObserver(mobileLabel).observe(nav,{attributes:true,attributeFilter:['class']});
    if (bilingual) {
      const alternate = document.querySelector('a#languageSwitch,a#languageToggle');
      // 詳細工具仍會把孔徑、刀體和刀片寫入原雙語連結，改由地球選單沿用其參數。
      if (alternate && api.translate) alternate.hidden = true;
      alternate?.addEventListener('click',() => remember(language === 'zh-TW' ? 'en' : 'zh-TW'));
    }
    if (thread) document.querySelector('button#languageToggle')?.addEventListener('click',() => {
      language = normalize(new URL(location.href).searchParams.get('lang')) || 'en';
      remember(language);
      paint();
    });
    header.classList.add('menus-ready');
    paint();
    area.hidden = false;
  }
  function init() {
    const container = document.getElementById('header-placeholder');
    if (!container) return;
    const observer = new MutationObserver(connect);
    function connect() {
      const header = container.querySelector('.top-header');
      if (!header?.querySelector('#siteLanguage')) return;
      observer.disconnect();
      mount(header);
    }
    observer.observe(container,{childList:true});
    connect();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',init,{once:true});
  else init();
})();
