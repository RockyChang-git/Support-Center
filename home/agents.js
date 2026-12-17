/* 三個虛擬游標分工排字、掃描及對準刀刃。動畫只附加到既有內容，結束或中斷即還原。 */
(() => {
  'use strict';
  const hero = document.querySelector('.hero-layout');
  const layer = hero.querySelector('.assembly');
  const replay = hero.querySelector('.replay');
  const stage = hero.querySelector('.stage-image-link');
  const mark = hero.querySelector('.registration');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const site = window.NINE9_I18N;
  const effects = [];
  const duration = 2850;
  // 對準各產品的刀尖或加工接觸點，座標以主圖顯示區為準。
  const focal = {
    x060:[.13,.65], thread:[.72,.66], 'nc-spot':[.11,.54], ace:[.62,.70],
    power:[.06,.70], chamfer:[.57,.54], ninebore:[.07,.54], center:[.48,.51],
    helix:[.08,.67], deburring:[.50,.62], drill:[.14,.77], micro:[.48,.58],
    ergo:[.37,.19], swiss:[.25,.70]
  };
  const compact = matchMedia('(max-width: 700px)');
  const mobileFocal = {thread:[.67,.65], ace:[.53,.68], center:[.42,.53], micro:[.5,.57]};
  let layoutWidth;
  function focusPoint(shot) {
    const [fx,fy] = (compact.matches && mobileFocal[shot]) || focal[shot] || [.5,.5];
    const base = hero.getBoundingClientRect();
    const r = stage.getBoundingClientRect();
    return [r.x - base.x + fx * r.width, r.y - base.y + fy * r.height];
  }
  function placeMark([x,y]) {
    mark.getAnimations().forEach(animation => animation.cancel());
    mark.style.left = x + 'px';
    mark.style.top = y + 'px';
  }
  // 換圖時準星沿兩張照片的切削點移動，快速連按只顯示最後一次定位。
  stage.addEventListener('nine9:shot', ({detail}) => {
    if (reduce.matches || document.hidden || !mark.animate || !layer.hidden) return;
    const [x,y] = focusPoint(detail.from);
    const dest = focusPoint(detail.to);
    placeMark(dest);
    mark.animate([
      {transform:'translate('+(x-dest[0])+'px,'+(y-dest[1])+'px) scale(.65)',opacity:0},
      {offset:.16,opacity:.65},
      {offset:.54,transform:'scale(1.4)',opacity:.95},
      {offset:.71,transform:'scale(.81)',opacity:1},
      {transform:'scale(.81)',opacity:0}
    ], {duration:1120});
  });
  function play(element, frames, options = {}) {
    const effect = element.animate(frames, { duration, easing: 'linear', fill: 'both', ...options });
    effects.push(effect);
    return effect;
  }
  function label() {
    const word = site.translate(layer.hidden ? 'Replay intro' : 'Skip intro');
    replay.querySelector('span').textContent = word;
    replay.title = word;
  }
  function signal(running) {
    document.dispatchEvent(new CustomEvent('nine9:intro', { detail: running }));
  }
  function finish() {
    if (layer.hidden) return;
    layer.hidden = true;
    for (const effect of effects.splice(0)) effect.cancel();
    label();
    signal(false);
  }

  function start() {
    if (reduce.matches || !layer.hidden || !hero.animate) return;
    const rect = hero.getBoundingClientRect();
    layoutWidth = rect.width;
    const local = el => {
      const r = el.getBoundingClientRect();
      return {x:r.x - rect.x, y:r.y - rect.y, w:r.width, h:r.height};
    };
    const lines = [...hero.querySelectorAll('h1 span')];
    const [first, last] = lines.map(local);
    const area = local(stage);
    const shot = stage.querySelector('[data-shot]:not([aria-hidden])').dataset.shot;
    const point = focusPoint(shot);
    const guide = layer.querySelector('.guide');
    const scan = layer.querySelector('.scan');
    const source = [area.x + .48 * area.w, area.y + .37 * area.h];
    layer.hidden = false;
    label();
    signal(true);

    function cursor(selector, route) {
      const moves = route.map(([offset, x, y, opacity = 1]) => ({
        offset, opacity, transform: 'translate(' + Math.min(x, rect.width - 105) + 'px,' + y + 'px)',
        easing: 'cubic-bezier(.25,.7,.2,1)'
      }));
      return play(layer.querySelector(selector), moves);
    }
    // 文字直接以目前語系的行寬逐段揭露，讀屏和頁面排版都不會跟著逐字跳動。
    lines.forEach((line, i) => play(line, [
      {clipPath:'inset(0 100% 0 0)',opacity:.45}, {clipPath:'inset(-15% -5% -15% 0)',opacity:1}
    ], {duration:490,delay:300 + i * 430,easing:'steps(' + line.textContent.length + ',end)'}));
    const base = last.y + last.h;
    Object.assign(guide.style, {left:last.x+'px',top:base+'px',width:last.w+'px'});
    play(guide, [{opacity:0,transform:'scaleX(0)'},{opacity:1,offset:.18},{transform:'scaleX(1)',offset:.62},{opacity:0,transform:'scaleX(1)'}],
      {delay:735,duration:1100});
    const lead = cursor('.agent-1', [[0,...source,0],[.12,first.x,first.y + first.h],
      [.28,first.x + first.w,first.y + first.h],[.33,last.x,base],[.5,last.x+last.w,base],
      [.76,last.x + last.w + 10,base - 12],[.92,point[0],point[1],0],[1,...point,0]]);
    lead.onfinish = finish;

    // 藍色掃描線與照片同速還原，綠色十字線在交會處收束。
    const t = 610, sweep = 1390;
    const ease = 'cubic-bezier(.24,.65,.25,1)';
    Object.assign(scan.style, {left:area.x+'px',top:area.y+'px',width:area.w+'px'});
    play(scan,[{transform:'translateY(0)',opacity:0},{opacity:1,offset:.12},{opacity:1,offset:.81},
      {transform:'translateY('+area.h+'px)',opacity:0}],{duration:sweep,delay:t,easing:ease});
    play(stage,[{clipPath:'inset(-12% -60% 100% -25%)',opacity:.5},
      {clipPath:'inset(-12% -60% -12% -25%)',opacity:1}],{duration:sweep,delay:t,easing:ease});
    const dx = area.x + .84 * area.w;
    cursor('.agent-2', [[0,...source,0],[.21,dx,area.y+10],[.64,dx,area.y + area.h * .79],
      [.81,dx-16,area.y + area.h * .76],[1,dx+24,area.y + area.h * .68,0]]);
    placeMark(point);
    play(mark,[{transform:'scale(2.6)',opacity:0},{transform:'scale(.9)',opacity:1,offset:.48},
      {transform:'scale(1)',opacity:1,offset:.72},{transform:'scale(.6)',opacity:0}],
      {delay:1450,duration:1170});
    cursor('.agent-3',[[0,...source,0],[.15,area.x+area.w*.3,area.y+area.h*.49],
      [.38,point[0]+52,point[1]-40],[.62,...point],[.83,...point],[1,point[0]-20,point[1]-25,0]]);
  }

  function preference() {
    replay.hidden = reduce.matches || !hero.animate;
    if (replay.hidden) {
      finish();
      mark.getAnimations?.().forEach(animation => animation.cancel());
    }
  }
  preference();
  label();
  replay.addEventListener('click', () => layer.hidden ? start() : finish());
  document.addEventListener('keydown', e => { if (e.key === 'Escape') finish(); });
  hero.addEventListener('pointerdown', e => { if (!replay.contains(e.target)) finish(); });
  hero.addEventListener('focusin', e => { if (e.target !== replay) finish(); });
  document.addEventListener('nine9:languagechange', () => { finish(); label(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) finish(); });
  // 行動裝置載入時的網址列伸縮也會觸發 resize，只有版面重新分欄才需要取消開場。
  window.addEventListener('resize', () => {
    if (!layer.hidden && hero.getBoundingClientRect().width !== layoutWidth) finish();
  });
  reduce.addEventListener('change', preference);
  // 共用字典於 DOMContentLoaded 翻譯文案，等翻譯後再量文字及刀尖位置。
  document.addEventListener('DOMContentLoaded', () => {
    if (!location.hash && !document.hidden) start();
  }, {once: true});
})();
