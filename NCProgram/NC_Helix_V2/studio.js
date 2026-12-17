/* 用意：提供編輯快捷鍵與畫布控制，沿用相同 NC 資料、參數事件及輸出。 */
(()=>{
  'use strict';
  const $=id=>document.getElementById(id);
  const labels={
    subtitle:['螺旋鑽孔','Helical drilling','ヘリカル穴あけ'],
    out:['縮小','Zoom out','縮小'],in:['放大','Zoom in','拡大'],fit:['重設縮放','Reset zoom','表示をリセット'],
    speed:['播放速度','Playback speed','再生速度'],dims:['尺寸','Dimensions','寸法'],
    guides:['顯示尺寸','Show dimensions','寸法を表示'],apply:['套用尺寸','Apply dimension','寸法を適用'],
    less:['減少','Decrease','減らす'],more:['增加','Increase','増やす'],
    orbit:['拖曳旋轉，按 Home 還原視角','Drag to rotate, Home to reset','ドラッグで回転、Home でリセット'],
    origin:['還原視角','Reset view','視点をリセット'],
    trace:['刀路','Path','工具経路'],
    slice:['剖開工件','Cutaway','ワーク断面'],
    model:['刀具顯示方式','Cutter display','工具の表示'],
    detail:['刀具示意','Illustrative tool','工具イメージ'],
    cad:['原廠 CAD 包絡','CAD envelope','純正 CAD 包絡形状'],
    download:['下載原廠 STEP','Download original STEP','純正 STEP をダウンロード'],
    jump:['選擇程式行跳到刀位','Jump to a program line','行を選択して移動'],
    replay:['模擬此段','Simulate pass','この工程を再生']
  };
  function localize(){
    const lang={'zh-TW':0,en:1,ja:2}[NINE9_I18N.language];
    document.querySelectorAll('[data-label]').forEach(el=>el.textContent=labels[el.dataset.label][lang]);
    document.querySelectorAll('[data-label-title]').forEach(el=>{
      el.title=labels[el.dataset.labelTitle][lang];
      el.setAttribute('aria-label',el.title);
    });
    document.querySelectorAll('.step').forEach(el=>{
      const name=[...$(el.dataset.input).labels[0].children].map(child=>child.textContent).join(' ');
      el.setAttribute('aria-label',labels[el.dataset.op][lang]+' '+name);
      el.title=el.getAttribute('aria-label');
    });
  }
  // 不限制鍵盤輸入的小數精度，按鈕只調整目前欄位，統一觸發表單原有事件。
  for(const input of document.querySelectorAll('#dimensions input,#cutting input')){
    const step=input.id==='fz' ? .001 : input.id==='vc' ? 1 : .1;
    const parent=input.parentElement;
    parent.classList.add('stepped');
    for(const dir of [-1,1]){
      const b=document.createElement('button');
      b.type='button';
      b.className='step';
      b.dataset.input=input.id;
      b.dataset.op=dir<0?'less':'more';
      b.textContent=dir<0?'−':'+';
      b.onclick=()=>{
        const value=Number(((input.valueAsNumber||0)+step*dir).toFixed(8));
        if(value<=0)return;
        input.value=value;
        input.dispatchEvent(new Event('input',{bubbles:true}));
      };
      parent.append(b);
    }
  }
  // 按鈕沿用首段適用孔徑上下限，直接輸入時仍由原表單檢查。
  const diameter=$('machiningDia1');
  function syncLimits(){
    const range=PART_TO_DRILL_RANGE[getSelectedPartNo()];
    const value=diameter.valueAsNumber;
    const parent=diameter.parentElement;
    parent.querySelector('[data-op="less"]').disabled=Boolean(range&&value-.1<range.Dmin);
    parent.querySelector('[data-op="more"]').disabled=Boolean(range&&value+.1>range.Dmax);
  }
  for(const event of ['input','change'])$('settings').addEventListener(event,syncLimits);
  $('load').addEventListener('click',syncLimits);
  $('matches').addEventListener('click',syncLimits);
  syncLimits();
  // 捲到屬性面板時，手機工具列可一鍵回到刀路，避免往回滑過整份表單。
  const back=$('backToPath');
  const observer=new IntersectionObserver(([entry])=>{
    back.hidden=entry.boundingClientRect.bottom>(entry.rootBounds?.top??110);
  },{rootMargin:'-110px 0px 0px 0px'});
  observer.observe($('drawingArea').closest('.preview-column'));
  back.onclick=()=>{
    $('pathTab').click();
    $('preview').scrollIntoView({block:'start'});
    $('pathTab').focus({preventScroll:true});
  };
  // 切換畫布時把產生的程式帶回視野中，手機及長表單亦然。
  for(const id of ['generateButton','addToolButton','clearButton']){
    $(id).addEventListener('click',pathPreview.syncCode);
  }
  const ensureVisible=()=>{
    const panel=$('preview');
    if(!$('program').hidden&&!$('zoom').open && panel.getBoundingClientRect().top<60)panel.scrollIntoView({block:'start'});
  };
  for(const id of ['generateButton','addToolButton'])$(id).addEventListener('click',()=>{
    if(!$('inputError').hidden)return;
    ensureVisible();
  });
  $('settings').addEventListener('focusin',e=>{
    const id=e.target.id||'';
    $('plot').dataset.focus=id.startsWith('machiningDia')?'width':id.startsWith('depthDia')?'depth':'';
  });
  $('settings').addEventListener('focusout',()=>$('plot').dataset.focus='');
  document.addEventListener('nine9:languagechange',localize);
  localize();
})();
