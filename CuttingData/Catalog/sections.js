/* 詳頁加工剖面只說明接觸位置。線稿採固定比例；讀值直接使用已選型錄列，不由圖面反推尺寸。 */
(() => {
  'use strict';
  const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({
    '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
  })[ch]);
  const line = (d, color = '#40617a', width = 1.2, dash = '') =>
    `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}"${dash ? ` stroke-dasharray="${dash}"` : ''}/>`;
  const axis = d => line(d, '#355675', 1, '9 3 2 3');
  const before = d => line(d, '#cb5718', 1.3, '3 3');
  const face = d => line(d, '#f05a1a', 3);
  const blue = '#0067ad';
  const label = (x,y,text) => text ? `<text x="${x}" y="${y}" fill="#005990" paint-order="stroke" stroke="#f4faff" stroke-width="3" font-family="Arial,sans-serif" font-size="15" font-weight="700" text-anchor="middle">${esc(text)}</text>` : '';
  const height = (x, top, bottom, text, dx = 19) =>
    line(`M${x} ${top}V${bottom}`,blue,1.6) +
    `<path d="M${x} ${top}l-3 6h6Z M${x} ${bottom}l-3 -6h6Z" fill="${blue}"/>` +
    label(x+dx,(top+bottom)/2+5,text);
  const width = (left, right, y, text) =>
    line(`M${left-18} ${y}H${right+18}`,blue,1.6) +
    `<path d="M${left} ${y}l-7 3v-6Z M${right} ${y}l7 3v-6Z" fill="${blue}"/>` +
    label(right+34,y+5,text);
  const group = (...cards) => `<div class="catalog-sections">${cards.join('')}</div>`;

  // 分開處理車削紋、磨削面與塗層；橘色線只標記工件上的接觸區。
  const finishes = {
    silver: ['#545963','#cfd2dc','#fafafa','#c3c6cd','#90939d','#676b75','#bdc3cb'],
    black: ['#0d1017','#3f424c','#6b6d76','#292d35','#101219','#333743'],
    recess: ['#0a0c11','#262830','#606573','#1e2129','#121620'],
    socket: ['#161923','#525763','#181b22','#080a10'],
    screw: ['#707782','#f8faff','#b4b7bd','#5d6169','#ced4df'],
    gold: ['#ab6b1b','#f4bb5d','#fff1bb','#edb85d','#b27223','#f9d28a'],
    copper: ['#713b25','#d69571','#f2c7af','#c38c70','#895345'],
    cobalt: ['#282c38','#525870','#939eb3','#646e80','#292f41'],
    ground: ['#303849','#a1acc4','#d2d9e7','#687588','#424a58'],
    brass: ['#894510','#ffd87b','#cd812c','#a9621a','#f3c875','#99601e']
  };
  function surface(d, fill, stroke = '#303646', weight = .85) {
    return `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${weight}"/>`;
  }
  function screw(paint,x,y,r,dark=false) {
    return `<g transform="translate(${x} ${y}) scale(${r/10})">
      <circle r="11" fill="#090d15" stroke="#ffffff" stroke-opacity=".55" stroke-width=".9"/>
      <circle r="9.5" fill="${paint(dark?'black':'screw')}" stroke="#26272c" stroke-width=".6"/>
      ${line('M-8.5 0A8.5 8.5 0 0 1 5 -6.9',dark?'#92969b':'#fff',.85)}
      ${surface('M-1.6 -5.5Q0 -8 1.6 -5.5Q2.3 -3.9 4.1 -4Q7.4 -4 5.7 -1.4Q4.8 0 5.7 1.4Q7.4 4 4.1 4Q2.3 3.9 1.6 5.5Q0 8 -1.6 5.5Q-2.3 3.9 -4.1 4Q-7.4 4 -5.7 1.4Q-4.8 0 -5.7 -1.4Q-7.4 -4 -4.1 -4Q-2.3 -3.9 -1.6 -5.5Z',paint('socket'),'#101117',.7)}
      ${line('M-5 2.8Q-2.6 2.6 -1 5M2.3 -3.5L4.9 -3','#82868e',.8)}
    </g>`;
  }

  // 同頁有兩張圖時各自保有填色 ID，並可由共用檢視器獨立放大。
  function diagram(id, title, captions, draw) {
    const key = 'cat-' + id;
    const stock = d => `<path d="${d}" fill="url(#${key}-hatch)" stroke="#486d8b" stroke-width="1.4"/>`;
    const steel = d => `<path d="${d}" fill="url(#${key}-steel)" stroke="#36566d" stroke-width="1.4"/>`;
    const horizontal = id === 'bore';
    // 每張圖僅帶入當前刀體有使用的漸層，避免雙面剖面與放大視窗取用彼此的 ID。
    const layers = new Map();
    function paint(name) {
      const colors = finishes[name];
      const axis = ['silver','black','brass'].includes(name) ? '' : ' x1=".12" y1="0" x2=".82" y2="1"';
      if (!layers.has(name)) layers.set(name,`<linearGradient id="${key}-${name}"${axis}>
        ${colors.map((color,i)=>`<stop offset="${i/(colors.length-1)}" stop-color="${color}"/>`).join('')}
      </linearGradient>`);
      return `url(#${key}-${name})`;
    }
    const drawing = draw(stock,steel,paint);
    return `<button type="button" class="n9-diagram" data-diagram-zoom aria-haspopup="dialog">
      <span class="n9-diagram-heading"><strong>${esc(title)}</strong></span>
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 260 140" aria-hidden="true" focusable="false" stroke-linejoin="round" stroke-linecap="round">
        <defs>
          <pattern id="${key}-hatch" width="6" height="6" patternUnits="userSpaceOnUse">
            <rect width="6" height="6" fill="#e1effa"/>
            ${line('M-1 1L1 -1M0 6L6 0M5 7L7 5','#aecde6',.85)}
          </pattern>
          ${drawing.includes(`url(#${key}-steel)`) ? `<linearGradient id="${key}-steel"${horizontal?' x2="0" y2="1"':''}>
            <stop stop-color="#5d7e98"/><stop offset=".24" stop-color="#c5d9e8"/>
            <stop offset=".44" stop-color="#f4faff"/><stop offset=".78" stop-color="#9cb5c8"/><stop offset="1" stop-color="#557189"/>
          </linearGradient>` : ''}
          ${[...layers.values()].join('')}
        </defs>
        ${drawing}
      </svg>
      <span class="n9-diagram-caption">${captions.filter(Boolean).map(s=>`<span>${esc(s)}</span>`).join('')}</span>
    </button>`;
  }

  // ER 錐柄為一體式刀柄。側孔和縮頸位置依 Ergo 系列照，與直柄或螺牙頭分開。
  function erBody(paint, y) {
    return `<g data-shank="er">
      ${surface(`M114 5H158L164 30Q164 34 152 38V${y}H120V38Q108 34 108 30Z`,paint('silver'))}
      ${line('M109 30Q136 33 163 30M120 38Q136 40 152 38','#555a65',.8)}
      ${line('M112 32Q136 35 160 32','#f8f8ff',1.1)}
      <ellipse cx="150" cy="18.5" rx="5.6" ry="6.8" fill="${paint('recess')}" stroke="#eceef4" stroke-width=".8"/>
      <ellipse cx="149" cy="18" rx="4.4" ry="5.8" fill="#101218"/>
      ${line('M111 21H88L80 14H66',blue)}${label(51,19,'ER')}
    </g>`;
  }

  // C10 正視只看得到一片完整 N9GX 與對側的刃帶。細頸單刃不畫第二片。
  function chamferHead(paint, back, row, er) {
    const slim = row.teeth === 1, dark = row.teeth === 2;
    const threaded = row.mount === 'Screw-Fit 螺牙刀頭';
    const blade = paint(dark?'cobalt':'gold');
    const neck = er ? erBody(paint,back ? 85 : 49) :
      surface(`M115 5H157V21Q157 26 ${slim?145:153} 30V${back?85:43}H${slim?130:119}V30Q115 26 115 21Z`,paint('silver')) +
      line('M116 21H156','#f6f7ff',.9) + (threaded ? line('M115 15H157M115 18H157','#3b3e4b') : '');
    const profile = slim ? 'M116 36Q134 32 148 41L153 50V72L143 77H119L103 58Z' :
      'M105 34Q136 31 167 34L177 47V67L163 77H109L95 63V48Z';
    return `<g data-head="n9gx" data-teeth="${esc(row.teeth)}">${neck}
      <g transform="${back?'translate(0 148) scale(1 -1)':'translate(0 0)'}">
        ${surface(profile,paint('silver'))}
        ${surface('M104 48L116 36Q139 36 142 48L137 63L119 78L110 72Z',paint('recess'))}
        ${slim?'':surface('M156 39Q148 43 149 56L160 75L175 70V46Z',paint('recess'))+
          surface('M162 39L171 38L183 58L168 77L160 76L172 58Z',blade)+
          line('M172 40L181 58L168 75','#f7efe4',1)}
        ${row.teeth>2 ? surface('M133 63L140 60L150 77H141Z',blade) : ''}
        ${surface('M89 58L112 35L135 58L112 81Z',blade,dark?'#21232b':'#7e4815')}
        ${line('M92 58L112 38L132 58L112 78Z',dark?'#bdc9e0':'#fff2bf',1.25)}
        ${line('M96 58L112 42L128 58','#282431',.65)}
        ${screw(paint,112,58,6.6,true)}
      </g></g>`;
  }

  // RC 刀片與柄同軸、上下兩端各有一對凹弧。R 刀片偏裝在柄側，四個尖端間為內凹弧。
  function roundingHead(paint, rc, row, back) {
    const gold = paint(row.grade==='XP9000'?'ground':'gold');
    if (rc) return `<g data-head="n9mt-rc">
      ${surface('M89 -14H151V53L143 61H98L89 53Z',paint(row.series==='N9MT05T1RC'?'silver':'black'))}
      ${surface('M93 47V9L104 -2H136L147 9V47Z',paint('recess'))}
      ${surface('M89 58A23 23 0 0 1 112 81L116 85Q120 89 124 85L128 81A23 23 0 0 1 151 58V36A23 23 0 0 1 128 13L124 9Q120 5 116 9L112 13A23 23 0 0 1 89 36Z',gold,'#755222')}
      ${line('M91 56Q110 56 114 80L120 85L126 80Q130 56 149 56 M91 38Q110 38 114 14L120 9L126 14Q130 38 149 38','#fff5cb',1.3)}
      ${line('M90 47H150','#815122',.55)}
      <circle cx="143" cy="50" r="1.45" fill="#473d33" stroke="#ffeab7" stroke-width=".55"/>
      ${screw(paint,120,47,10.7)}
    </g>`;
    const multi = row.teeth === 4;
    return `<g data-head="n9mt-r" data-teeth="${esc(row.teeth)}">
      ${surface(`M120 5H176V${back?107:67}L168 ${back?115:75}H120Z`,paint('black'))}
      <g transform="${back?'translate(0 148) scale(1 -1)':'translate(0 0)'}">
        ${surface('M115 38L139 24Q158 30 151 49L132 74H114Z',paint('recess'))}
        ${multi ? surface('M165 31L178 27Q179 50 198 52V58Q180 60 178 81L166 78L169 54Z',gold,'#895119') : ''}
        ${surface('M89 58A23 23 0 0 1 112 81H118A23 23 0 0 1 141 58V52A23 23 0 0 1 118 29H112A23 23 0 0 1 89 52Z',gold,'#80521b')}
        ${line('M91 56Q111 58 114 79H116Q119 58 139 56 M91 54Q111 52 114 31H116Q119 52 139 54','#fff1c2',1.2)}
        ${screw(paint,115,55,8.6)}
      </g></g>`;
  }

  // MCC 實物為軸向鎖付的多刃圓盤，不使用旁鎖螺絲。頂點相同，60° 與 90° 分別保留各自的刃角。
  function mccHead(paint,row,rise,back) {
    const end = 58+rise, start = 58-rise;
    const insert = paint(row.grade === 'XP9000'?'silver':'cobalt');
    const y = back ? 148-start : start;
    return `<g data-head="mcc">
      ${surface(`M103 5H245V12Q235 18 235 29V${y}H113V29Q113 18 103 12Z`,paint('silver'))}
      ${line(`M114 ${y-3}Q174 ${y-1} 234 ${y-3}`,'#4b4c56',1.2)}
      <g transform="${back?'translate(0 148) scale(1 -1)':'translate(0 0)'}">
        ${surface(`M89 58L112 ${start}H236L259 58L236 ${end}H112Z`,insert)}
        ${[0,1,2].map(n=>{
          const x=112+n*45;
          return surface(`M${x} ${start}L${x+4} 58L${x} ${end}L${x+31} ${end}L${x+44} 58L${x+31} ${start}Z`,insert) +
            surface(`M${x+31} ${start}L${x+44} 58L${x+31} ${end}L${x+39} 58Z`,paint('ground')) +
            line(`M${x+5} 58L${x+39} 58`,'#dadfe8',1.2);
        }).join('')}
        ${line('M90 58H112M245 58H258','#e2e7fa',1.3)}
      </g></g>`;
  }

  function edgeProfile(back, kind, row, er=false) {
    return (stock,steel,paint) => {
      const rc=kind==='corner-rounding-rc', round=rc||kind==='corner-rounding-r', mcc=kind==='mcc';
      const angle=mcc ? row.angle : '45°';
      const rise=angle==='60°'?13.28:23;
      const cut=round?'M89 58A23 23 0 0 1 112 81':`M89 58L112 ${58+rise}`;
      const mirror=back?'translate(0 148) scale(1 -1)':'translate(0 0)';
      const x=mcc?174:rc?120:round?148:136;
      const tool=round?roundingHead(paint,rc,row,back):mcc?mccHead(paint,row,rise,back):chamferHead(paint,back,row,er);
      const leader=round ? line('M51 100H70L105.3 64.7M84 81H94M89 76V86',blue,1.45)
          + `<path fill="${blue}" d="M105.3 64.7l-8 3 5 5Z"/>`
        : line(`M51 100H70L100.5 ${58+rise/2}`,blue,1.45)
          + `<path fill="${blue}" d="M100.5 ${58+rise/2}l-8 3 5 5Z"/>`;
      const arc=angle==='60°'?'M102.86 50A16 16 0 0 1 102.86 66':'M100.31 46.69A16 16 0 0 1 100.31 69.31';
      const transform=mcc?'translate(-2 4) scale(.95)':rc?'translate(51 18) scale(.91)':'translate(26 0)';
      return `<g transform="${transform}">
        <g transform="${mirror}">${stock(`${cut}V123H18V58Z`)}${before(`M89 58H112V${58+rise}`)}</g>
        ${tool}${axis(`M${x} ${back?118:94}V130`)}
        <g transform="${mirror}">${face(cut)}${mcc?line(arc,blue,1.5):''}${leader}</g>
        ${label(37,back?53:105,round?'R':angle)}</g>`;
    };
  }

  // 沉頭時切削圓由 N9GX 方片的 45° 刃掃出，孔底虛線表示夾角延長線。
  function countersink(paint,row) {
    const dark=row.teeth===2;
    const shank=row.teeth===1?'M116 5H156V23L144 34V51H125V34L116 23Z':'M114 5H158V24L154 29V57H118V29L114 24Z';
    return `<g data-head="n9gx-sink">
      ${surface(shank,paint('silver'))}
      ${surface('M111 40H161Q166 40 166 48V69L148 84H124L106 69V48Q106 40 111 40Z',paint('silver'))}
      ${line('M112 42H160M117 23H154','#fff',1)}
      ${surface('M106 75L120 61L134 75L120 89Z',paint(dark?'cobalt':'gold'))}
      ${line('M109 75L120 64L131 75L120 86Z','#f8e5bd',1)}
      ${screw(paint,120,75,4.5,true)}
      ${row.teeth>1?surface('M150 77L162 64L166 75L152 89L148 84Z',paint(dark?'ground':'gold')):''}
      ${line('M119 88L136 105L153 88',blue,1,'3 2')}
    </g>`;
  }

  // X060A T3 的雙尖與 T6 的上圓肩、單側長磨面各自繪製。ER 未選刀片時不預填刃數。
  function pointHead(paint,mode,row,tip,shoulder) {
    const nc=mode==='nc', six=nc && row.flutes.startsWith('6');
    const center=mode==='center', ic=center||mode==='spot';
    const head=nc?(six?'x060-t6':'x060-t3'):ic?'ic10':mode==='multi'?row.part.split('-').at(-1):'x060';
    const finish=ic?'copper':row.grade==='XP9001'?'silver':'cobalt';
    const seat=nc ? surface('M102 5H170V58Q170 61 161 67H111Q102 61 102 58Z',paint('brass'),'#874614') : erBody(paint,58);
    const top=nc?5:32;
    const crown=six?'M106 47L119 27Q136 8 153 27L166 47':
      nc?'M106 47L119 27L136 8L153 27L166 47':
      ic?'M106 47L126 38L131 23L136 19L141 23L146 38L166 47':
      head==='V060'?'M106 47L122 42L136 18L150 42L166 47':
      mode==='multi'?'M106 47V44L136 15L166 44V47':
        'M106 47L124 33L136 22L148 33L166 47';
    const edge=center?'M106 75L128 97V111L136 117L144 111V97L166 75':
      `M106 ${shoulder}L136 ${tip}L166 ${shoulder}`;
    const lower=ic?'V63Q157 68 166 75':'V'+shoulder;
    const faceColor=paint(finish);
    const marks=nc?Array.from({length:six?2:3},(_,i)=>line(`M108 ${51+i*4}l10 1M164 ${51+i*4}l-10 1`,'#f2f8ff',1.65)).join(''):'';
    return `<g data-head="${esc(head)}">
      ${seat}
      ${surface(`M104 53V${top+11}Q136 ${top-4} 168 ${top+11}V53L154 67H118Z`,paint(nc?'brass':'silver'))}
      ${surface(`M106 57L121 ${top+10}Q136 ${top-5} 151 ${top+10}L166 57Z`,paint('recess'))}
      ${surface(`${crown}${lower}H106Z`,faceColor)}
      ${ic?line('M107 48Q133 48 133 25M165 47Q149 47 141 31','#fbd8bd',1.4):''}
      ${mode==='multi'?line('M109 49L121 50M109 61L121 60M163 49L151 50M163 61L151 60','#dbe3f2',1.45):''}
      ${surface(edge+'Z',faceColor,ic?'#78402c':'#303843')}
      ${ic?surface('M106 75Q127 77 128 97L136 105L130 86L117 75Z',paint('copper'),'#a16647'):
        surface(`M106 ${shoulder}L${six?127:114} ${shoulder-3}L136 ${tip}Z`,paint('ground'),'#6f7887',.5)}
      ${six ? surface(`M136 ${tip}L166 ${shoulder}L149 ${shoulder}Z`,paint('recess')):''}
      ${line(`M107 ${shoulder}H165`,ic?'#ffd9be':'#f0f6ff',1)}
      ${nc?line(six?'M119 29Q136 10 153 29':'M120 28L136 10L151 28','#dae2f1',1.35):''}
      ${marks}${screw(paint,136,55,10)}
    </g>`;
  }

  // 沉頭、細孔去毛邊與刻線的孔底幾何不同。NC 的 T 只取刀片列，不能當作工件 C 或孔深。
  function pointProfile(mode, row, angle) {
    return (stock,steel,paint) => {
      const sink = mode === 'sink' || mode === 'nc' || mode === 'deburr';
      const center = mode === 'center';
      const engraving = mode === 'engrave';
      const narrow = angle === '60°';
      const tip = narrow ? 119 : 105;
      const shoulder = narrow ? 67 : 75;
      const gap = center ? 8 : sink ? 17 : 0;
      const contact = tip - (tip-shoulder)*gap/30;
      const top = mode === 'micro' ? 91 : shoulder + 4;
      const spread = 30*(tip-top)/(tip-shoulder);
      const cut = `M${136-spread} ${top}L${136-gap} ${contact}`;
      const pilot = center ? 'V111L136 117L144 111V97' : `H${136+gap}`;
      const half = stock(`M22 ${top}H${136-spread}L${136-gap} ${contact}V126H22Z`);
      const block = sink ? half + `<g transform="translate(272 0) scale(-1 1)">${half}</g>`
        : stock(`${cut}${pilot}L${136+spread} ${top}H240V126H22V${top}Z`);
      return block + (mode==='sink'?countersink(paint,row):pointHead(paint,mode,row,tip,shoulder)) +
        face(cut) + `<g transform="translate(272 0) scale(-1 1)">${face(cut)}</g>` +
        (center ? face('M128 97V111L136 117L144 111V97') : '') +
        axis(`M136 ${center?120:tip+3}V134`) +
        (angle ? line(narrow ? 'M127 103.4A18 18 0 0 1 145 103.4' : 'M123.27 92.27A18 18 0 0 1 148.73 92.27',blue,1.5) +
          line(`M207 49H181L159 ${shoulder+8}`,blue,1.4) +
          `<path d="M159 ${shoulder+8}l8 -3 -5 -5Z" fill="${blue}"/>` + label(223,54,angle)
          : sink ? line('M119 110V127M153 110V127',blue,1,'3 2') + width(119,153,120,'Ø')
          : line(`M169 ${top}H209M164 ${contact}H209`,blue,1,'3 2') + height(200,top,contact,engraving?'t':'')) +
        (engraving ? line('M110 82V125M162 82V125',blue,1,'3 2') + width(110,162,118,'W') : '');
    };
  }

  function edge(id, operation, title, row, diameter) {
    const round = id !== 'chamfer-mill';
    const reverse = operation === 'reverse' || operation === 'back';
    const radius = id === 'corner-rounding-rc' ? row.radius : row.radius+' mm';
    const data = round ? 'R '+radius : 'ØC '+(diameter || row.diameter.join('–'))+' mm';
    return group(diagram(id+'-'+operation,title,[row.holder+' · '+row.insert,data],
      operation === 'sink' ? pointProfile('sink',row,'90°') : edgeProfile(reverse,id,row)));
  }

  function deburr(nc, row, side, holder) {
    if (nc && side !== 'front') return '';
    const notes = [row.insert + (holder ? ' · '+holder : ''),
      nc ? 'T '+row.depth.join('–')+' mm' : row.holder+' · ØD '+row.diameter+' mm'];
    return group(...(side === 'both' ? ['front','back'] : [side]).map(pos =>
      diagram((nc?'nc-':'mcc-')+pos, pos === 'front' ? 'Front edge deburring' : 'Back edge deburring',
        notes, nc ? pointProfile('nc',row,row.angle) : edgeProfile(pos==='back','mcc',row))));
  }

  // CC、DC、VB／VC 的菱形刃角分別為 80°、55°、35°。從切削點往右上展開，刃角不當成刀桿主偏角。
  function swissTip(paint, x, y, angle, length) {
    const rad = Math.PI/180, tilt = angle === 80 ? 5 : 3;
    const dx = a => length*Math.cos(a*rad), dy = a => -length*Math.sin(a*rad);
    const a = dx(tilt), b = dy(tilt), c = dx(tilt+angle), d = dy(tilt+angle);
    const fmt = n => Number(n.toFixed(2));
    const cx = fmt((a+c)/2), cy = fmt((b+d)/2);
    const outline = `M0 0L${fmt(a)} ${fmt(b)}L${fmt(a+c)} ${fmt(b+d)}L${fmt(c)} ${fmt(d)}Z`;
    return `<g data-tip-angle="${angle}" transform="translate(${x} ${y})">
      ${surface(outline,paint('cobalt'),'#10151f',1)}
      <g transform="translate(${cx} ${cy}) scale(.84) translate(${-cx} ${-cy})">
        ${surface(outline,paint('ground'),'#d6dfed',.72)}
      </g>
      ${screw(paint,cx,cy,fmt(length*Math.sin(angle*rad)*.32),true)}
    </g>`;
  }

  // DL 專冊 p.6。刀座兩個球端止付螺絲與前端 CC 刀片鎖付分開，刀座始終在工件外。
  function swissBar(paint, row) {
    const r = row?.holderDiameter === 22 ? 25 : 23;
    const fit = row?.fit || 6, neck = fit === 10 ? 10 : fit === 8 ? 9 : 7;
    const spacing = fit === 6 ? 21 : fit === 8 ? 25 : 29;
    const lock = x => `<g transform="translate(${x} 99)">
      <circle r="7.5" fill="${paint('recess')}" stroke="#f5f7ff" stroke-width=".85"/>
      <circle r="6" fill="${paint('screw')}" stroke="#3a3e49" stroke-width=".6"/>
      ${surface('M-4 0L-2 -3.46H2L4 0L2 3.46H-2Z',paint('socket'))}
    </g>`;
    return `<g data-head="dl">
      <g transform="translate(104 99) rotate(-90)">
        ${surface(`M${-neck} 0H${neck}V76H${-neck}Z`,paint('silver'))}
        ${line(`M${-neck+2} 63H${neck-2}`,'#272c38',1.6)}
      </g>
      ${surface(`M104 ${99-neck}H118Q129 ${99-neck} 142 99Q130 ${99+neck} 121 ${99+neck}L105 110Z`,paint('silver'))}
      ${surface('M104 95H116Q125 97 122 107L108 110H102Z',paint('recess'))}
      ${swissTip(paint,103,113,80,fit===6?13:fit===8?15:17)}
      <g transform="translate(173 99) rotate(-90)">
        ${surface(`M${4-r} 0H${r-4}L${r} 4V77H${-r}V4Z`,paint('silver'))}
        ${line(`M${-r} 4H${r}M${-r} 74H${r}`,'#4a505d',.95)}
        ${line(`M${1-r} 5H${r-1}M${1-r} 75H${r-1}`,'#fbfcff',.8)}
      </g>
      ${lock(189)}${lock(189+spacing)}
    </g>`;
  }

  // DM12 的圓柄與方柄共用前端金色 M5 夾緊螺絲，切斷時刀座高於工件上緣。
  function swissShank(paint, round, part) {
    const y = part ? 8 : 11, h = part ? 16 : 31;
    const body = round
      ? `<g transform="translate(156 ${y}) rotate(-90)">
          ${surface(`M-${h} 0H0V91L-2 94H${2-h}L-${h} 91Z`,paint('silver'))}
          ${line(`M0 89H-${h}`,'#545963',.8)}
        </g>`
      : surface(`M156 ${y}H250V${y+h}H156Z`,'#a5a4a7') +
        surface(`M156 ${y}H250L247 ${y+4}H156Z`,'#dedddd','#747680',.6) +
        line(`M157 ${y+h-2}H249`,'#74777f',1.8) +
        surface(`M208 ${y}V${y-3}Q215 ${y-7} 222 ${y-3}V${y}Z`,paint('black'));
    return `<g data-shank="${round?'round':'square'}">
      ${body}
      ${surface(`M161 ${y}Q162 ${y-6} 169 ${y-6}Q176 ${y-6} 177 ${y}Z`,paint('gold'),'#825124')}
      ${line(`M166 ${y-5}H172`,'#61401e',1.6)}
      ${line(`M158 ${y+1}H186`,'#fbfcff',.8)}
    </g>`;
  }

  function swissHead(paint, code, part) {
    // 專冊封面、p.1–2 的 C1SCR 切斷刀以金屬開縫夾持長條刃，不在刀片上加鎖付螺絲。
    if (part) return `<g data-head="c1scr">
      ${surface('M100 24L119 6H148V3H156V26H124L122 42H110L108 26H100Z',paint('silver'))}
      ${surface('M100 24L119 6H128L110 24Z',paint('ground'))}
      ${surface('M109 26H123L121 44H111Z',paint('recess'))}
      ${line('M128 6V18H151M128 18L122 27','#282c32',1.8)}
      ${screw(paint,138,17,5.9,true)}
      <g data-blade="n9c1">
        ${surface('M110 29L114 26H122V53L126 62H106L110 53Z',paint(code.endsWith('XP9001')?'ground':'cobalt'))}
        ${surface('M110 53H122L126 62L120 58H112L106 62Z',paint('ground'))}
        ${line('M112 31V51M109 60L113 57H119L123 60','#edf4ff',.95)}
      </g>
    </g>`;
    const cc = code.startsWith('CCGT'), dc = code.startsWith('DCMT');
    const profile = cc ? 'M99 44L100 22L122 8H156V44H146L134 40L114 44Z' :
      dc ? 'M100 44L119 8H156V44H146L134 41L115 46Z' : 'M100 44L143 8H156V44H146L138 41L113 46Z';
    return `<g data-head="dm12">
      ${surface(profile,'#a2a1a3')}
      ${line(cc?'M101 23L123 9H155':dc?'M101 44L120 9H155':'M102 44L144 9H155','#f7f4ed',1.5)}
      ${surface(cc?'M99 44L100 27L124 25Q130 28 121 40L117 45Z':
        dc?'M101 43L108 28L137 25Q141 29 126 42L117 46Z':
          'M101 44L116 32L140 29Q147 30 138 36L120 46Z',paint('recess'))}
      ${surface('M145 25L152 24L154 26V40L152 42H145Z',paint('silver'))}
      ${swissTip(paint,96,50,cc?80:dc?55:35,cc?20:dc?23:25)}
    </g>`;
  }

  // 縱向剖面標示當下切削圓。D 對應工件外徑、切斷剩餘直徑或內孔徑，與刀座尺寸分開。
  function turning(op, tool, insertCode, holder) {
    const bore = op.id === 'bore', part = op.id === 'part';
    const top = bore ? 45 : part ? 62 : 50;
    const x = bore ? 55 : part ? 74 : 153;
    const shape = bore ? 'M18 18H162V45H18Z M18 113H162V133H18Z'
      : part ? 'M18 29H105V62H127V29H208V129H127V96H105V129H18Z'
        : 'M18 29H96V50H208V108H96V129H18Z';
    const contact = bore ? 'M103 45H162M103 113H162' : part ? 'M105 62H127M105 96H127' : 'M96 50H208M96 108H208';
    // 呼叫端傳入訂購碼，由同一份型錄還原柄型，不另建料號表。
    const row = op.data?.rows?.find(item => item.holder.endsWith('（'+holder+'）'));
    const round = /^SL/.test(row?.holder || holder);
    return group(diagram(op.id,op.name,[tool+' · '+insertCode, holder],(stock,steel,paint)=>{
      const body = bore ? swissBar(paint,row) : swissShank(paint,round,part) + swissHead(paint,insertCode,part);
      return stock(shape) + body + face(contact) + axis(bore ? 'M9 79H164' : 'M9 79H247') +
        (part ? line('M68 62H105M68 96H105',blue,1,'3 2') : '') +
        height(x,top,158-top,'D',part ? -15 : 15);
    }));
  }
  // ER 肩銑的兩組 Ap/Ae 僅取自 ER 型錄 p111。未選材料時只顯示刀徑，避免混入標準刀體的條件。
  function milling(mode) {
    return (stock,steel,paint) => {
      const slot = mode === 'figure1', faceMill = mode === 'face', showD = mode === 'mill';
      const blank = slot ? 'M20 74H107V95H165V74H236V118H20Z' :
        faceMill ? 'M20 95H212V118H20Z' : 'M20 49H107V95H132V107H20Z';
      const cut = slot ? 'M107 74V95H165V74' : faceMill ? 'M96 95H176' : 'M107 49V95H132';
      const blade = faceMill ? surface('M79 78L96 61L113 78L96 95Z',paint('cobalt'))+
        line('M82 78L96 64L110 78L96 92Z','#d1d4e0')+screw(paint,96,78,5.4,true) :
        surface('M107 94L108 69Q108 67 110 67L123 69L124 93Q124 95 122 95H108Z',paint('gold'),'#8e561b')+
        line('M109 92L110 70L122 71','#fff2bd')+screw(paint,116,81,5.2,true);
      return stock(blank) + erBody(paint,56) +
        surface(faceMill ? 'M114 42H158V54L187 70V83L174 91H98L85 83V70L114 54Z' :
          'M116 39H156L162 47V85L156 91H116L110 85V47Z',paint('silver')) +
        line(faceMill ? 'M114 54H158M85 70H187':'M110 47H162M111 53H161') +
        `<g data-head="${faceMill?'n9gx-face':'a9gt'}">
          ${surface(faceMill?'M87 76Q90 50 121 69L105 90Z':'M110 84V57Q130 55 131 92H114Z',paint('recess'))}
          ${surface(faceMill?'M179 62L193 78L176 95L171 90L182 77L172 67Z':'M159 68L164 67L165 95H158Z',paint(faceMill?'cobalt':'gold'))}
          ${blade}<ellipse cx="144" cy="63" rx="3.2" ry="4.2" fill="${paint('recess')}" stroke="#eceff4" stroke-width=".65"/>
        </g>` +
        face(cut) + axis('M136 98V111') +
        (faceMill ? '' : before(slot?'M107 74H165':'M107 49H132V95')) +
        (showD ? line('M107 99V127M165 99V127',blue,1,'3 2') + width(107,165,120,'Ø') :
          faceMill ? line('M212 58H197L186 85',blue,1.5) +
            `<path fill="${blue}" d="M186 85l-1 -8 7 3Z"/>` + label(230,63,'45°')
          : line(`M168 ${slot?74:49}H212M168 95H212`,blue,1,'3 2') +
            height(202,slot?74:49,95,'Ap') +
            (slot ? '' : line('M107 99V130M132 99V130',blue,1,'3 2') + width(107,132,122,'Ae')));
    };
  }

  function ergo(use, title, row, material) {
    const base = row.taper+' · '+row.part + (row.diameter ? ' · Ø'+row.diameter+' mm' : '');
    if (use === 'mill' && material) {
      const [,,,ap1,ap2,ae] = material;
      return group(
        diagram('er-slot','Fig. 1',[base,`Ap ${ap1} mm`],milling('figure1')),
        diagram('er-shoulder','Fig. 2',[base,`Ap ${ap2} mm · Ae ${ae} mm`],milling('figure2')));
    }
    if (use === 'chamfer') return group(
      diagram('er-front','45° front chamfer',[base],edgeProfile(false,'chamfer-mill',row,true)),
      diagram('er-back','45° back chamfer',[base],edgeProfile(true,'chamfer-mill',row,true)));
    if (['mill','face'].includes(use)) return group(diagram('er-'+use,title,[base],milling(use)));
    // ER 夾持的 X060 和 i-Center 未選實裝刀片，不預設角度或刃數。
    const angle = use === 'multi' ? ({V060:'60°',610:'90°',614:'90°'})[row.part.split('-').at(-1)] : '';
    return group(diagram('er-'+use,title,[base],pointProfile(use,row,angle)));
  }

  window.Nine9Sections = {edge, deburr, turning, ergo};
})();
