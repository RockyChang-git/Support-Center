/* 首頁主視覺。從正式目錄取得連結，有特定加工案例時只補入對應的條件。 */
(() => {
  'use strict';
  const site = window.NINE9_I18N;
  const {image, series, families} = homeCatalog;
  const slides = [
    ['x060', 'X060', 'Indexable engraving tool', '可換式刀片雕刻刀', '刃先交換式彫刻工具', 'X060 Engraving Tool'],
    ['thread', 'MCC Thread Mill', 'Indexable thread mill', '可換式刀片螺紋銑刀', '刃先交換式ねじフライス工具'],
    ['nc-spot', 'NC Spot Drill', 'Indexable spot drill', '可換式刀片點鑽刀', '刃先交換式スポットドリル'],
    ['ace', 'ACE Spot Drill', 'Spotting and chamfering', '點鑽與倒角加工', 'スポット加工・面取り'],
    ['power', 'Power Mill', 'Indexable milling cutter', '可換式刀片銑刀', '刃先交換式フライス工具'],
    ['chamfer', 'Chamfering & Corner Radii', 'Chamfering and corner rounding', '倒角與圓角加工', '面取り・コーナーR加工', 'Chamfer & Corner Rounding'],
    ['ninebore', 'NineBore Boring Tool', 'Precision boring system', '精搪孔刀具系統', '精密ボーリングシステム', 'NineBore'],
    ['center', 'i-Center Center Drill', 'Indexable center drill', '可換式刀片中心鑽', '刃先交換式センタードリル', 'i-Center Drill'],
    ['helix', 'NC Helix Drill', 'Helical holemaking tool', '螺旋銑孔刀具', 'ヘリカル穴加工工具'],
    ['deburring', 'MCC Deburring Mill', 'Front and back deburring mill', '正背面去毛邊銑刀', '表裏のバリ取り工具'],
    ['drill', 'Super Power Drill', 'Indexable drill', '可換式刀片鑽孔刀具', '刃先交換式ドリル'],
    ['micro', 'Micro Spot Drill', 'Precision spotting', '微小點鑽加工', '微細スポット加工'],
    ['ergo', 'Ergo ER Taper-Shank Cutter', 'Integrated ER tooling', '一體式 ER 錐柄刀具', '一体型ERテーパシャンク工具', 'Ergo ER'],
    ['swiss', 'NineSwiss DL · Internal turning', 'Internal turning tools', '內孔車削刀具', '内径旋削工具', 'NineSwiss DL']
  ].flatMap(([shot, key, en, zh, ja, name = key]) => {
    const destination = series.find(tool => tool.name === key)?.uses[0].href ||
      families.find(family => family.title === key)?.href;
    if (!destination) return [];
    const url = new URL(destination);
    if (shot === 'power') url.searchParams.set('part','00-99802-BC16-16A10');
    if (shot === 'deburring') url.searchParams.set('side','back');
    const actions = { thread: 'Select thread inserts', ninebore: 'Boring setup',
      chamfer: 'Find chamfer tools', swiss: 'Check DL bars', ergo: 'Select ER tools',
      deburring: 'Select a deburring tool' };
    return [{ shot, name, url, src: image(shot), action: actions[shot] || 'View cutting data',
      note: {en, 'zh-TW': zh, ja} }];
  });
  if (!slides.length) return;

  const stage = document.querySelector('.product-stage');
  const link = stage.querySelector('#stage-image-link');
  const track = stage.querySelector('.stage-track');
  const toggle = stage.querySelector('.rotation-toggle');
  const cta = stage.querySelector('#stage-cta');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const interval = 7000;
  let active = 0, target = 0, request = 0;
  let playing = !reduce.matches, hovering = false, intro = false;
  let timer, started, remaining = interval;
  const buttons = slides.map((slide, i) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.title = slide.name;
    button.addEventListener('click', () => change(i, true));
    track.append(button);
    return button;
  });
  stage.style.setProperty('--interval', interval + 'ms');
  stage.querySelector('.stage-rotation').hidden = false;

  function labels() {
    const item = slides[active];
    const action = site.translate(item.action);
    const n = active + 1;
    const total = slides.length;
    const lang = site.language;
    stage.querySelector('#stage-name').textContent = item.name;
    stage.querySelector('#stage-note').textContent = item.note[lang];
    cta.querySelector('span').textContent = action;
    cta.href = link.href = site.withLanguage(item.url.href);
    for (const a of [cta, link]) a.setAttribute('aria-label', action + ' · ' + item.name);
    const position = stage.querySelector('#stage-position');
    position.textContent = n + ' / ' + total;
    position.setAttribute('aria-label', lang === 'ja' ? '全' + total + '枚中' + n + '枚目' :
      lang === 'zh-TW' ? '第 ' + n + ' 張，共 ' + total + ' 張' : 'Slide ' + n + ' of ' + total);
    buttons.forEach((button, i) => {
      button.setAttribute('aria-pressed', String(i === active));
      button.setAttribute('aria-label', slides[i].name);
    });
    toggle.setAttribute('aria-label', site.translate(playing ? 'Pause slideshow' : 'Play slideshow'));
    toggle.querySelector('use').setAttribute('href', playing ? '#pause-fill' : '#play-fill');
  }

  // 懸停及切到其他分頁，進度線和播放時間一起凍結。按下播放可以直接解除懸停。
  const held = () => hovering || document.hidden || intro;
  function clock(reset = false) {
    if (timer) {
      clearTimeout(timer);
      timer = null;
      remaining = Math.max(0, remaining - (performance.now() - started));
    }
    if (reset) remaining = interval;
    stage.classList.toggle('playing', playing);
    stage.classList.toggle('held', held());
    if (!playing || held()) return;
    const preload = new Image();
    preload.fetchPriority = 'low';
    preload.src = slides[(target + 1) % slides.length].src;
    started = performance.now();
    timer = setTimeout(() => { timer = null; change(target + 1, false); }, remaining);
  }

  function setPlaying(enabled) {
    playing = enabled;
    if (playing) hovering = false;
    labels();
    clock(true);
  }

  // 新圖解碼完成才交疊換圖，圖說和連結同時切換。快速連按只接受最後一次要求。
  async function change(index, manual) {
    if (manual) setPlaying(false);
    target = (index + slides.length) % slides.length;
    const id = ++request;
    if (active === target) return;
    const item = slides[target];
    const photo = new Image();
    photo.src = item.src;
    photo.alt = item.name;
    try { await photo.decode(); }
    catch {
      if (id === request) clock(true);
      return;
    }
    if (id !== request) return;
    if (!manual && (!playing || held())) {
      target = active;
      clock(true);
      return;
    }
    const previous = link.querySelector('.stage-photo-frame:not([aria-hidden])');
    link.querySelector('[aria-hidden]')?.remove();
    const frame = document.createElement('span');
    frame.className = 'stage-photo-frame';
    frame.dataset.shot = item.shot;
    frame.append(photo);
    link.append(frame);
    previous.setAttribute('aria-hidden', 'true');
    if (reduce.matches) previous.remove();
    else {
      const fade = previous.animate([{opacity:1},{opacity:0}], {duration:510, fill:'forwards'});
      fade.onfinish = () => previous.remove();
      frame.animate([{opacity:0, transform:'translateX(1%) scale(1.025)'},{opacity:1,transform:'none'}],
        {duration:730, easing:'cubic-bezier(.22,.68,.36,1)'});
    }
    active = target;
    labels();
    link.dispatchEvent(new CustomEvent('nine9:shot', {
      detail: {from: previous.dataset.shot, to: item.shot}
    }));
    if (manual) stage.querySelector('#stage-announcement').textContent = item.name;
    clock(true);
  }

  toggle.addEventListener('click', () => setPlaying(!playing));
  stage.querySelector('.rotation-next').addEventListener('click', () => change(target + 1, true));
  stage.querySelector('.rotation-prev').addEventListener('click', () => change(target - 1, true));
  stage.addEventListener('focusin', e => { if (e.target !== toggle) setPlaying(false); });
  stage.addEventListener('pointerenter', e => {
    if (e.pointerType === 'mouse') { hovering = true; clock(); }
  });
  stage.addEventListener('pointerleave', e => {
    if (e.pointerType === 'mouse') { hovering = false; clock(); }
  });
  stage.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      change(target + (e.key === 'ArrowRight' ? 1 : -1), true);
    }
  });

  // 僅攔截明確的水平滑動；上下捲動及輕點產品連結維持原生行為。
  let start, swiped = false;
  link.addEventListener('pointerdown', e => {
    swiped = false;
    if (e.isPrimary && e.pointerType !== 'mouse') start = e;
  });
  link.addEventListener('pointercancel', () => { start = null; });
  link.addEventListener('pointerup', e => {
    if (!start || e.pointerId !== start.pointerId) return;
    const dx = e.clientX - start.clientX, dy = e.clientY - start.clientY;
    start = null;
    if (Math.abs(dx) > Math.max(35, 1.5 * Math.abs(dy))) {
      swiped = true;
      change(target + (dx < 0 ? 1 : -1), true);
    }
  });
  link.addEventListener('click', e => { if (swiped && e.detail) e.preventDefault(); });
  document.addEventListener('visibilitychange', () => clock());
  document.addEventListener('nine9:languagechange', labels);
  document.addEventListener('nine9:intro', e => { intro = e.detail; clock(); });
  reduce.addEventListener('change', () => {
    if (!reduce.matches) return;
    link.querySelector('[aria-hidden]')?.remove();
    link.getAnimations({subtree:true}).forEach(animation => animation.cancel());
    setPlaying(false);
  });
  labels();
  clock();
})();
