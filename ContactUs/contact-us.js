/* 聯絡問答只在本頁暫存回答，不上傳個資。確認後由使用者在自己的郵件程式寄出。 */
(() => {
  'use strict';
  const site = window.NINE9_I18N;
  const get = id => document.getElementById(id);
  const main = document.querySelector('.inquiry');
  const form = get('inquiryForm');
  const address = get('recipient').textContent;
  const localeIndex = {'zh-TW':0,en:1,ja:2};
  const words = list => list?.[localeIndex[site.language]] || '';
  const t = key => words(GUIDE_WORDS[key]);
  const topics = Object.keys(INQUIRY_QUESTIONS);
  const steps = ['topic','details','contact','review'];
  const profiles = [
    ['name','text','name',true], ['email','email','email',true],
    ['country','text','country-name',true], ['company','text','organization'], ['phone','tel','tel']
  ].map(([id,kind,autocomplete,required]) => ({id,kind,autocomplete,required,label:GUIDE_WORDS[id]}));
  const regions = ['AU','AT','CA','FR','DE','IN','JP','MY','MX','SG','KR','ES','TW','TH','US','GB','VN'];
  let profile = {};
  let answers = {};
  let topic, page = 0;
  const values = () => page === 2 ? profile : answers[topic];
  const fields = () => page === 2 ? profiles : INQUIRY_QUESTIONS[topic];
  const stepTitle = () => [t('question'),t(topic),t('contactTitle'),t('reviewTitle')][page];

  // 所有使用者文字、目錄和題目都作為純文字輸出，不解析輸入內容中的 HTML。
  function make(tag,cls,text) {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text) el.textContent = text;
    return el;
  }
  function icon(name) {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns,'svg');
    svg.setAttribute('class','gi');
    svg.setAttribute('aria-hidden','true');
    const use = document.createElementNS(ns,'use');
    use.setAttribute('href','#i-' + name);
    svg.append(use);
    return svg;
  }
  function button(cls,text,fn) {
    const b = make('button',cls,text);
    b.type = 'button';
    if (fn) b.addEventListener('click',fn);
    return b;
  }
  function go(n) {
    page = n;
    render();
    get('question').focus({preventScroll:true});
    const rect = get('guide').getBoundingClientRect();
    if (rect.top < 0 || rect.top > 96) get('guide').scrollIntoView({block:'start'});
  }

  // 依工法篩選正式產品系列。合併跨加工重複列，保留不同型號共用的工具頁。
  function options(q) {
    if (q.kind !== 'family' && q.kind !== 'product') return q.options;
    const family = answers[topic].family;
    let names;
    if (q.kind === 'family') names = PRODUCT_FAMILIES.map(f => f.title);
    else {
      const selected = PRODUCT_FAMILIES.filter(f => !family || family === 'unknown' || f.title === family);
      const tools = selected.flatMap(f => f.products).filter(p => p.href.includes('CuttingData/'));
      names = [...new Set(tools.map(p => p.name))].sort((a,b)=>a.localeCompare(b,'en'));
    }
    return [...names.map(id => ({id,text:site.translate(id)})),{id:'unknown', text:t('unknown')}];
  }
  const optionText = o => o.text || words(o.label);
  function visible(q) {
    if (!q.when) return true;
    const selected = answers[topic][q.when.field];
    return q.when.values.some(answer => Array.isArray(selected) ? selected.includes(answer) : selected === answer);
  }
  function answer(q,data) {
    const raw = data[q.id];
    if (!raw) return '';
    const list = options(q);
    if (!list) return raw.trim();
    const selected = Array.isArray(raw) ? raw : [raw];
    return list.filter(o => selected.includes(o.id)).map(optionText).join(site.language === 'en' ? ', ' : '、');
  }
  function pairs(qs,data) {
    return qs.filter(visible).map(q => [words(q.label),answer(q,data)]).filter(pair => pair[1]);
  }
  function details() { return pairs(INQUIRY_QUESTIONS[topic],answers[topic]); }

  function progress() {
    const list = get('steps');
    list.replaceChildren();
    steps.forEach((key,i) => {
      const item = make('li',i < page ? 'done' : '');
      if (page === i) item.setAttribute('aria-current','step');
      const label = i < page ? button('step','',() => go(i)) : make('span','step');
      const n = make('b','',String(i+1));
      if (i < page) n.replaceChildren(icon('check'));
      label.append(n,make('span','',t(key)));
      item.append(label);
      list.append(item);
    });
  }
  function topicsView() {
    const grid = make('div','topics');
    for (const key of topics) {
      const b = button('topic','',() => {
        topic = key;
        answers[topic] ||= {};
        go(1);
      });
      b.dataset.topic = key;
      const symbol = make('span','topic-icon');
      symbol.append(icon(key));
      const txt = make('span','topic-text');
      txt.append(make('strong','',t(key)),make('span','',t(key+'Hint')));
      b.append(symbol,txt,icon('chevron'));
      grid.append(b);
    }
    get('content').append(grid,note(t('how')));
  }
  function note(text) {
    const el = make('p','note');
    el.append(icon('info'),make('span','',text));
    return el;
  }

  // 保留控制項節點，追問出現時不跳焦；隱藏的答案不驗證、不寫入郵件。
  function fillSelect(el,q) {
    el.replaceChildren(new Option(t('choose'),''));
    for (const choice of options(q)) el.add(new Option(optionText(choice),choice.id));
    el.value = values()[q.id] || '';
    if (el.selectedIndex < 0) el.selectedIndex = 0;
  }
  function updateBranches() {
    fields().forEach(q => { get('field-'+q.id).hidden = !visible(q); });
  }
  function update(q,el) {
    const data = values();
    if (q.kind === 'checks') {
      data[q.id] = Array.from(get('field-'+q.id).querySelectorAll('input:checked'),c=>c.value);
    } else data[q.id] = el.value;
    if (q.kind === 'family') {
      const product = fields().find(item => item.kind === 'product');
      if (product) {
        if (!options(product).some(o=>o.id===data.product)) delete data.product;
        fillSelect(get('q-product'),product);
      }
    }
    error(q,'');
    if (q.kind === 'checks' || el.tagName === 'SELECT') updateBranches();
  }
  function field(q) {
    const group = q.kind === 'checks', id = 'q-'+q.id;
    const row = make(group?'fieldset':'div',q.wide?'field wide':'field');
    row.id = 'field-'+q.id;
    const label = make(group?'legend':'label','field-label',words(q.label));
    if (!group) label.htmlFor = id;
    if (q.required) label.append(make('span','asterisk',' *'));
    row.append(label);
    const hint = words(q.hint);
    const describe = (hint?'hint-'+q.id+' ':'')+'error-'+q.id;
    if (group) {
      if (hint) label.append(make('small','',hint));
      const checks = make('div','checks');
      q.options.forEach(o=>{
        const item = make('label','choice');
        const check = make('input','form-check-input');
        check.type = 'checkbox';
        check.name = q.id;
        check.value = o.id;
        check.checked = !!values()[q.id]?.includes(o.id);
        check.addEventListener('change',()=>update(q,check));
        item.append(check,make('span','',optionText(o)));
        checks.append(item);
      });
      row.setAttribute('aria-describedby','error-'+q.id);
      row.append(checks);
    } else {
      const isSelect = ['family','product','select'].includes(q.kind);
      const el = isSelect ? make('select','form-select') : make(q.kind==='textarea'?'textarea':'input','form-control');
      el.id = id;
      el.required = !!q.required;
      el.setAttribute('aria-describedby',describe);
      if (isSelect) fillSelect(el,q);
      else {
        if (q.kind === 'textarea') el.rows = 3;
        else el.type = q.kind;
        if (q.autocomplete) el.autocomplete = q.autocomplete;
        el.value = values()[q.id] || '';
        el.maxLength = q.kind === 'textarea' ? 1600 : 160;
        el.placeholder = words(q.placeholder);
      }
      if (q.id === 'country') {
        const regionsList = make('datalist');
        regionsList.id = 'regions';
        const names = new Intl.DisplayNames([site.language],{type:'region'});
        regions.forEach(country=>regionsList.append(new Option('',names.of(country))));
        el.setAttribute('list','regions');
        el.placeholder = t('countryHint');
        row.append(regionsList);
      }
      el.addEventListener(isSelect?'change':'input',()=>update(q,el));
      row.append(el);
      if (hint) {
        const help = make('small','hint',hint);
        help.id='hint-'+q.id;
        row.append(help);
      }
    }
    const alert = make('div','field-error');
    alert.id = 'error-'+q.id;
    row.append(alert);
    return row;
  }
  function error(q,message) {
    const row = get('field-'+q.id);
    get('error-'+q.id).textContent = message;
    row.querySelectorAll('input,select,textarea').forEach(el=>el.setAttribute('aria-invalid',String(!!message)));
  }
  function valid() {
    let first;
    for (const q of fields().filter(visible)) {
      const el = get('field-'+q.id).querySelector('input,select,textarea');
      // 讀取自動填入的聯絡資料，避免瀏覽器未觸發 input 時漏填。
      if (q.kind !== 'checks') values()[q.id] = el.value;
      let msg = '';
      if (q.required && !answer(q,values())) msg = q.kind==='checks'?t('chooseError'):t('error');
      else if (!el.validity.valid) msg = q.kind==='email'?t('emailError'):t('error');
      error(q,msg);
      if (msg) first ||= el;
    }
    if (first) first.focus();
    return !first;
  }

  function summary() {
    const box = get('summary');
    box.hidden = page !== 2;
    if (box.hidden) return;
    const edit = button('text-btn',t('edit'),()=>go(1));
    box.replaceChildren(edit,make('h2','',t('summary')),make('strong','',t(topic)));
    for (const [key,value] of details()) {
      const p = make('p','');
      p.append(make('small','',key),make('span','',value));
      box.append(p);
    }
  }
  function draft() {
    const tool = INQUIRY_QUESTIONS[topic].find(q=>q.kind==='product');
    const data = answers[topic];
    const series = tool && data.product!=='unknown' ? answer(tool,data) : '';
    const subject = ['Nine9',t(topic),series].filter(Boolean).join(' · ');
    const block = rows => rows.map(([k,v])=>k+' — '+v).join('\r\n');
    const body = [t(topic),block(details()),t('contact'),block(pairs(profiles,profile))].join('\r\n\r\n');
    const href = 'mailto:'+address+'?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body);
    return {subject,body,href};
  }
  function review() {
    const mail = draft();
    const preview = make('div','mail-draft');
    for (const [key,txt] of [['to',address],['subject',mail.subject]]) {
      const line = make('div','mail-line');
      line.append(make('small','',t(key)),make('strong','',txt));
      preview.append(line);
    }
    preview.append(make('div','mail-body',mail.body));
    const consent = make('label','consent');
    const box = make('input','form-check-input');
    box.type = 'checkbox';
    box.id = 'consent';
    box.required = true;
    box.setAttribute('aria-describedby','consent-error');
    box.addEventListener('change',()=>{
      get('consent-error').textContent = '';
      box.removeAttribute('aria-invalid');
    });
    const alert = make('div','field-error');
    alert.id = 'consent-error';
    alert.setAttribute('role','alert');
    consent.append(box,make('span','',t('agree')));
    get('content').append(preview,note(t('attach')),consent,alert);
    if (mail.href.length > 1900) get('content').append(note(t('long')));
  }
  async function copy(value,status,key) {
    try {
      await navigator.clipboard.writeText(value);
      status.textContent = t(key);
    } catch {
      const area = make('textarea','form-control');
      area.readOnly = true;
      area.value = value;
      area.setAttribute('aria-label',t('manual'));
      status.replaceChildren(t('manual'),area);
      area.select();
    }
  }
  function actions() {
    const footer = get('actions');
    footer.replaceChildren();
    if (page === 0) return;
    const back = button('back',t('back'),()=>go(page-1));
    back.prepend(icon('back'));
    footer.append(back);
    if (page === 3) {
      const duplicate = button('copy',t('copy'),()=>{
        const mail = draft();
        copy(mail.subject+'\r\n\r\n'+mail.body,get('status'),'copied');
      });
      duplicate.prepend(icon('copy'));
      footer.append(duplicate);
    }
    const next = button('forward',t(page===3?'open':page===2?'toReview':'next'));
    next.type = 'submit';
    next.append(icon(page===3?'send':'arrow'));
    footer.append(next);
  }
  function render() {
    document.title = t('title')+' | Nine9 Support Center';
    main.querySelectorAll('[data-word]').forEach(el=>{el.textContent=t(el.dataset.word);});
    main.querySelectorAll('.resources a').forEach(el=>{el.href=site.withLanguage(el.href);});
    get('copy-address').setAttribute('aria-label',t('copyAddress'));
    get('copy-address').title = t('copyAddress');
    get('clear-draft').hidden = !topic;
    get('address-status').textContent = get('status').textContent = '';
    progress();
    const content = get('content');
    const heading = make('h2','',stepTitle());
    heading.id = 'question';
    heading.tabIndex = -1;
    content.replaceChildren(heading);
    if (page===0) topicsView();
    else if (page===3) review();
    else {
      const grid = make('div','fields');
      grid.append(...fields().map(field));
      content.append(make('p','need',t('need')),grid);
      updateBranches();
    }
    summary();
    actions();
  }

  form.addEventListener('submit',e=>{
    e.preventDefault();
    if (!page) return;
    if (page < 3) {
      if (valid()) go(page+1);
      return;
    }
    const check = get('consent');
    if (!check.checked) {
      check.setAttribute('aria-invalid','true');
      get('consent-error').textContent = t('agreeError');
      check.focus();
      return;
    }
    // mailto 只交給郵件程式，網頁無法判斷是否真的寄出。
    get('status').textContent = t('sendHint');
    location.href = draft().href;
  });
  get('copy-address').addEventListener('click',()=>copy(address,get('address-status'),'addressCopied'));
  get('clear-draft').addEventListener('click',()=>{
    if (!window.confirm(t('clearConfirm'))) return;
    profile = {};
    answers = {};
    topic = null;
    go(0);
  });
  document.addEventListener('nine9:languagechange',render);
  render();
})();
