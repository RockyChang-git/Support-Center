/* 用意：三個視圖共用刀具中心座標。播放速度為示意，並非控制器實際時間。 */
const pathPreview=(()=>{
  'use strict';
  const $=id=>document.getElementById(id);
  const attr=(id,key,value)=>$(id).setAttribute(key,value);
  const setPath=(id,d)=>attr(id,'d',d);
  const move=(id,x,y,extra='')=>attr(id,'transform','translate('+x+' '+y+') '+extra);
  const hide=(id,hidden)=>$(id).style.display=hidden?'none':'';
  const round=value=>Number(value.toFixed(4));
  const size=value=>Number(value.toFixed(3));
  // 遇到多位小數時只壓縮過長標註，避免手機畫面數字跑出框外。
  function dimensionText(id,prefix,number){
    const label=$(id);
    label.textContent=prefix+' '+size(number);
    label.removeAttribute('textLength');
    if(label.textContent.length>6){
      label.setAttribute('lengthAdjust','spacingAndGlyphs');
      label.setAttribute('textLength','96');
    }
  }
  const range=$('progress');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let g, plan=false, t=0, speed=1, frame=0, zoom=1, last;

  function geometry(){
    // 優先維持孔和刀具直徑比例，極深孔限制縱向高度，尺寸文字保留原值。
    const {diameter,depth,dc,series}=g;
    g.w=125;
    g.h=Math.min(202,Math.max(78,depth*2*g.w/diameter));
    g.radiusPx=g.w*(1-dc/diameter);
    g.rows=Math.min(g.turns,16);
    const {w,h}=g;
    g.scale=2*w*dc/diameter/100;
    const priorDiameter=window.currentMode==='Mode3'?$('preBore3').valueAsNumber:
      window.currentMode==='Mode2'&&$('passes').children[1].getAttribute('aria-pressed')==='true'&&$('depthDia1').valueAsNumber>depth?$('machiningDia1').valueAsNumber:0;
    const inner=priorDiameter>0&&priorDiameter<diameter?w*priorDiameter/diameter:0;
    const floor=h+39;
    const bore=inner?'H'+inner+'V'+floor+'H219V0Z M-219 0V'+floor+'H-'+inner+'V'+h+'H-'+w+'V0Z':'H-'+w+'V0H-219V'+floor+'H219V0Z';
    setPath('work','M'+w+' 0V'+h+bore);
    setPath('volume','M-'+w+' 0H'+w+'V'+h+'H-'+w+'Z');
    setPath('axis','M0 -153V'+(floor+14));
    setPath('extLines','M-'+w+' '+h+'v92M'+w+' '+h+'v92M219 0H302M'+w+' '+h+'H302');
    setPath('dims','M-'+w+' '+(h+78)+'h'+2*w+' M282 0v'+h);
    move('widthEdit',0,h+78);
    move('depthEdit',282,h/2);
    dimensionText('widthText','Ø',diameter);
    dimensionText('depthText','L',depth);
    $('sceneTitle').textContent=tr(plan?'top':'cutaway')+' · Ø '+diameter+' × '+depth+' mm';
    $('planD').textContent='Ø '+size(diameter);
    $('radius').textContent='R '+size(g.radius)+' mm';
    attr('orbit','r',145*(1-dc/diameter));
    // 兩側刻度標示每圈下降量，大於 16 圈時簡化刻度。
    const marks=[];
    for(let i=1;i<g.rows;i++){
      const y=round(h*i/g.rows);
      const len=i%5===0?22:11;
      marks.push('M-'+w+' '+y+'h'+len+'M'+w+' '+y+'h-'+len);
    }
    setPath('travel',marks.join(''));
    for(const [id,key] of [['widthEdit','diameter'],['depthEdit','depth']]){
      const label=tr(key)+' '+size(g[key])+' mm';
      attr(id,'aria-label',label);
    }
  }

  function seek(progress){
    t=Math.min(1,Math.max(0,progress));
    range.value=t*100;
    range.style.setProperty('--pct',t*100+'%');
    $('percent').value=Math.round(t*100)+'%';
    if(!g)return;
    const p=motion?.sample(t);
    if(p)lineReadout(p);
    if(!$('scene').hidden&&p){
      engine.render(p,t,zoom,showPath);
      return;
    }
    const angle=t*g.rows*Math.PI*2;
    const x=p?p.x*2*g.w/g.diameter:g.radiusPx*Math.cos(angle);
    const y=p?-p.z*g.h/g.depth:t*g.h;
    move('tool',x,y,'scale('+g.scale+')');
    move('readout',0,Math.max(-160,y));
    setPath('pointer','M-229 0H'+x);
    attr('tip','cx',x);
    $('zReadout').textContent='Z '+(num('zsurface')+(p?p.z:-t*g.depth)).toFixed(2).replace('-','−');
    attr('done','height',p&&['retract','center','finish'].includes(p.phase)?g.h:Math.min(g.h,Math.max(0,y)));
    const radius=145*(1-g.dc/g.diameter);
    const px=p?p.x*290/g.diameter:radius*Math.cos(angle),py=p?-p.y*290/g.diameter:-radius*Math.sin(angle);
    move('endFace',px,py,'scale('+(145*g.dc/g.diameter/100)+')');
    move('planTip',px,py);
  }

  function button(){
    $('toggle').querySelector('use').setAttribute('href',frame?'#pause':'#play');
    $('toggle').title=tr(frame?'pause':'start');
    attr('toggle','aria-label',$('toggle').title);
  }
  function stop(){
    cancelAnimationFrame(frame);
    frame=0;
    button();
  }
  function animate(now){
    if(!g)return stop();
    const elapsed=now-last;
    if(!reduced.matches||elapsed>=420){
      last=now;
      seek(t+elapsed*speed/Math.max(3800,motion?(g.turns+2)*1000:g.rows*1050));
    }
    if(t>=1)stop();
    else frame=requestAnimationFrame(animate);
  }
  $('toggle').onclick=()=>{
    if(frame)return stop();
    if(!g)return;
    if(t>=1)seek(0);
    last=performance.now();
    frame=requestAnimationFrame(animate);
    button();
  };
  $('speedControl').onclick=()=>{
    speed=speed===1 ? 2 : speed===2 ? .5 : 1;
    $('speedControl').textContent=speed+'×';
  };
  $('rewind').onclick=()=>{stop();seek(0);};
  range.oninput=()=>{stop();seek(range.valueAsNumber/100);};
  const projections=[...$('projection').children];
  let view=0, engine, motion, config, prior, showPath=true, unavailable=false;
  // 可直接分享目前頁面上的 CAD 檢視或剖開工件範例，預設保持完整工件。
  const query=new URLSearchParams(location.search);
  const startAt=Number(query.get('progress'));
  if(startAt>0&&startAt<=100)t=startAt/100;
  if(query.get('model')==='cad')$('model').value='cad';
  if(query.get('cutaway')==='1')attr('slice','aria-pressed',true);
  let activeLine=-1;
  const num=id=>Number($(id).value);
  const coords=n=>n.toFixed(2).replace(/^-0\.00$/,'0.00');
  const lang=(zh,en,ja)=>({'zh-TW':zh,en,ja})[NINE9_I18N.language]||en;

  // 畫布、兩個投影與進度條使用相同的插補結果。生成後只跟隨最新且相符的工序。
  function buildMotion(){
    activeLine=-1;
    closeBlocks();
    $('blocks').replaceChildren();
    const pass=window.currentMode==='Mode2'&&$('passes').lastElementChild.getAttribute('aria-pressed')==='true'?2:1;
    config={geometry:g,x:num('x'),y:num('y'),surface:num('zsurface'),safe:num('zsafe'),
      mode:window.currentMode,pass,toolNumber:num('toolNo'),feed:num('vf'),code:$('result').value};
    prior=config.mode==='Mode3'?{diameter:num('preBore3')}:
      config.mode==='Mode2'&&pass===2?{diameter:num('machiningDia1'),depth:num('depthDia1')}:null;
    motion=g?HelixMotion.build(config):null;
    $('inspectLine').hidden=!motion;
    $('simulate').hidden=!motion?.fromCode;
    $('inspectToggle').dataset.output=String(!!motion?.fromCode);
  }
  function commandAt(i){return motion.lines[i].split('(',1)[0].trim();}
  function closeBlocks(){
    $('blocks').hidden=true;
    $('inspectToggle').setAttribute('aria-expanded','false');
  }
  $('inspectToggle').onclick=()=>{
    if(!motion||!$('blocks').hidden)return closeBlocks();
    stop();
    if(!$('blocks').children.length){
      const frag=document.createDocumentFragment();
      motion.lines.forEach((_,i)=>{
        const at=motion.progressAt(i);
        if(at==null)return;
        const b=document.createElement('button');
        b.type='button';b.dataset.line=i;
        b.textContent=(motion.fromCode?'L':'')+(i+1)+'   '+commandAt(i);
        b.onclick=()=>{seek(at);closeBlocks();$('inspectToggle').focus({preventScroll:true});};
        frag.append(b);
      });
      $('blocks').append(frag);
    }
    $('blocks').hidden=false;
    $('inspectToggle').setAttribute('aria-expanded','true');
    const selected=$('blocks').querySelector('[data-line="'+activeLine+'"]');
    if(selected){
      $('blocks').querySelector('[aria-current]')?.removeAttribute('aria-current');
      selected.setAttribute('aria-current','true');
      $('blocks').scrollTop=selected.offsetTop-$('blocks').clientHeight*.4;
      selected.focus({preventScroll:true});
    }
  };
  $('inspectLine').onkeydown=e=>{
    if($('blocks').hidden)return;
    if(e.key==='Escape'){e.preventDefault();closeBlocks();$('inspectToggle').focus({preventScroll:true});}
    const next=e.key==='ArrowUp'?e.target.previousElementSibling:e.key==='ArrowDown'?e.target.nextElementSibling:null;
    if(next){e.preventDefault();next.focus();}
  };
  document.addEventListener('pointerdown',e=>{if(!e.target.closest('#inspectLine'))closeBlocks();});
  $('inspectLine').addEventListener('focusout',e=>{if(e.relatedTarget&&!$('inspectLine').contains(e.relatedTarget))closeBlocks();});
  function lineReadout(p){
    if(p.lineNum!==activeLine){
      activeLine=p.lineNum;
      $('lineNumber').textContent=motion.fromCode?'NC · L'+(activeLine+1):lang('預覽','Preview','プレビュー');
      $('command').textContent=commandAt(activeLine);
    }
    $('position').textContent='X '+coords(p.x+config.x)+'   Y '+coords(p.y+config.y)+'   Z '+coords(p.z+config.surface);
  }
  function sceneFailure(){
    unavailable=true;
    view=1;
    refreshScene();
    seek(t);
  }
  function refreshScene(){
    const part=(getSelectedPartNo()||'').replace(/^00-/,'');
    if(view===0&&motion&&!unavailable){
      try{
        if(!engine)engine=HelixScene.create($('solid'),$('linework'),sceneFailure);
        if(engine)engine.bind(g,motion,prior,part);
        else unavailable=true;
      }catch(e){console.warn('3D preview',e);unavailable=true;}
    }
    const limited=g&&!motion;
    $('isoView').disabled=!!(unavailable||limited);
    const use3d=view===0&&!unavailable&&!limited;
    plan=view===2;
    projections.forEach((btn,i)=>btn.setAttribute('aria-pressed',i===(use3d?0:plan?2:1)));
    $('scene').hidden=!use3d||!g;
    $('drawingArea').hidden=use3d||!g;
    $('sceneTools').hidden=!use3d||!g;
    $('guides').hidden=use3d||!g;
    $('model').hidden=!use3d||!g;
    hide('planView',!plan);hide('sectionView',plan);
    const link=window.helixCADLink?.(part);
    // 刀具已選、孔徑尚未填好或裝置只有 2D 時也能下載原圖。
    $('modelTools').hidden=!link&&$('model').hidden;
    $('units').hidden=!!link||use3d||!g;
    $('downloadCad').hidden=!link;
    if(link)$('downloadCad').href=link;
    if(!use3d||!g)engine?.hide();
    if(g)geometry();
    // 依實際可用的投影說明降階顯示與簡化圈數。
    $('pitchNote').hidden=!g;
    if(g){
      let note=tr('note')+' '+round(g.actualPitch)+' mm';
      if(limited)note=lang('簡圖 · 僅示意螺旋段','Simplified · helix only','簡易表示 · らせんのみ');
      else if(unavailable)note=lang('3D 無法使用，已切換至 2D','3D unavailable · 2D view','3D 非対応のため 2D 表示');
      else if(!use3d&&g.turns>16)note+=' · '+tr('compressed');
      $('pitchNote').textContent=note;
    }
  }
  projections.forEach((btn,i)=>btn.onclick=()=>{
    const changed=(i===0)!==(view===0);view=i;
    refreshScene();
    if(changed)setZoom(1);
    if($('scene').hidden||!changed)seek(t);
  });
  $('orbitReset').onclick=()=>{engine?.reset();setZoom(1);};
  $('slice').onclick=()=>{
    attr('slice','aria-pressed',$('slice').getAttribute('aria-pressed')!=='true');
    seek(t);
  };
  $('trace').onclick=()=>{
    showPath=!showPath;
    attr('trace','aria-pressed',showPath);
    seek(t);
  };
  $('model').onchange=()=>engine?.selectModel();
  $('simulate').onclick=()=>{
    if(!motion?.fromCode)return;
    $('pathTab').click();seek(0);$('toggle').click();$('toggle').focus({preventScroll:true});
  };
  // 由 studio.js 在共用產生器完成寫入後呼叫，避免讀到前一次的程式。
  function syncCode(){
    if(!config||config.code===$('result').value)return;
    stop();buildMotion();refreshScene();seek(0);
  }
  $('guides').onclick=()=>{
    const off=$('plot').classList.toggle('no-dims');
    attr('guides','aria-pressed',!off);
  };
  function setZoom(z){
    zoom=Math.min(2.5,Math.max(.75,z));
    $('fit').textContent=Math.round(zoom*100)+'%';
    $('minusZoom').disabled=zoom<=.75;
    $('plusZoom').disabled=zoom>=2.5;
    if(!$('scene').hidden){seek(t);return;}
    const area=$('drawingArea');
    const svg=$('plot');
    svg.style.width=svg.style.height=zoom*100+'%';
    svg.style.margin=zoom<1?'auto':'0';
    area.scrollLeft=(area.scrollWidth-area.clientWidth)/2;
    area.scrollTop=(area.scrollHeight-area.clientHeight)/2;
  }
  $('minusZoom').onclick=()=>setZoom(zoom-.25);
  $('plusZoom').onclick=()=>setZoom(zoom+.25);
  $('fit').onclick=()=>setZoom(1);
  // 尺寸輸入框依標註的位置開啟，放大預覽也使用同一份實際欄位。
  const editor=$('dimensionEditor'), value=$('editValue');
  let target;
  for(const [name,field] of [['widthEdit','machiningDia'],['depthEdit','depthDia']]){
    const dim=$(name);
    dim.onkeydown=e=>{
      if(e.key==='Enter'||e.key===' '){e.preventDefault();dim.onclick();}
    };
    dim.onclick=()=>{
      stop();
      const index=currentMode==='Mode3'?3:currentMode==='Mode2'&&$('passes').lastElementChild.getAttribute('aria-pressed')==='true'?2:1;
      target=$(field+index);
      $('editLabel').textContent=[...target.labels[0].children].map(child=>child.textContent).join(' ');
      // 只對第一段套用原始刀具資料表的孔徑範圍，其他模式由產生器檢查。
      const limit=target.id==='machiningDia1'&&PART_TO_DRILL_RANGE[getSelectedPartNo()];
      value.min=limit?limit.Dmin:'0';
      value.setCustomValidity('');
      value.max=limit?limit.Dmax:'';
      $('editRange').hidden=!limit;
      $('editRange').textContent=limit?tr('limits')+' Ø'+limit.Dmin+'–'+limit.Dmax+' mm':'';
      value.value=target.value;
      const rect=dim.getBoundingClientRect();
      editor.showModal();
      const x=rect.left+(rect.width-editor.offsetWidth)/2;
      const y=rect.bottom+editor.offsetHeight+8<innerHeight?rect.bottom:rect.top-editor.offsetHeight;
      editor.style.left=Math.max(8,Math.min(x,innerWidth-editor.offsetWidth-8))+'px';
      editor.style.top=Math.max(8,Math.min(y,innerHeight-editor.offsetHeight-8))+'px';
      value.focus();
      value.select();
    };
  }
  $('cancelEdit').onclick=()=>editor.close();
  value.oninput=()=>value.setCustomValidity(value.valueAsNumber<=0?tr('valueError'):'');
  editor.onclick=e=>{if(e.target===editor)editor.close();};
  editor.querySelector('form').onsubmit=e=>{
    e.preventDefault();
    editor.close();
    if(target.valueAsNumber===value.valueAsNumber)return;
    target.value=value.value;
    target.dispatchEvent(new Event('input',{bubbles:true}));
  };
  reduced.addEventListener('change',stop);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
  function bind(input,keep){
    stop();
    g=input;
    buildMotion();
    $('noGeometry').hidden=!!g;
    for(const control of [range,$('toggle'),$('rewind'),$('speedControl')])control.disabled=!g;
    refreshScene();
    seek(g?t>=1&&!keep?0:t:0);
  }
  return {bind,stop,syncCode};
})();
