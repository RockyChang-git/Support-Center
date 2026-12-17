/* A 系列的兩幅型錄剖面只表示方向，圖形比例不代表實際加工尺寸。 */
(() => {
  'use strict';
  const { esc } = MillView;
  // 依 99802-BC16-14A06、BC16-16A10 與 99805-M08-16A06 實物照區分刀座。
  // 刀體為正投影示意，僅正面刀片露出螺絲。刃數與尺寸仍讀取所選料號。
  function cutter(key, holder, x) {
    const threaded = holder.mount === 'screw', rounded = holder.series === 'C';
    const ref = name => `url(#${key}-${name})`;
    const gradient = (name, colors, axis = '') => `<linearGradient id="${key}-${name}" ${axis}>${colors.map((c,i)=>
      `<stop offset="${i/(colors.length-1)}" stop-color="${c}"/>`).join('')}</linearGradient>`;
    const steel = ['#555e67','#dce5eb','#fafbfb','#a4b0b6','#78828b','#ccd5d9','#686e76'];
    const dark = ['#141b25','#525966','#777d84','#333942','#181e26','#373e46','#10151a'];
    const brass = ['#956328','#e6ad54','#f9db96','#ac792e','#ffe8af','#d79841'];
    const carbide = ['#1b2127','#3a434e','#66707c','#434b58','#1b2633'];
    const flank = threaded && !rounded ? brass : carbide;
    const end = rounded ? 'M-22 25H22V71L15 76L0 73L-15 76L-22 71Z' :
      'M-22 24H22V73L17 77L0 73L-17 77L-22 73Z';
    const face = rounded ? 'M-25.6 61Q-25.6 55 -20 56L-8.8 59Q-6 60 -6 64V73Q-6 78 -10 78.5L-19.8 80.6Q-26 81 -26 74Z' :
      'M-25 52Q-25 50 -23 50.5L-11 54Q-10 54.3 -10 56L-10.6 76L-24.5 80.2Q-26 80.6 -26 79Z';
    const cy = rounded ? 68 : 65.5;
    const inset = threaded ? `
        <path d="M-7 -21H7L9 -19V-3H-9V-19Z" fill="${ref('shaft')}" stroke="#455463" stroke-width=".7"/>
        ${Array.from({length:6},(_,i)=>`<g transform="translate(0 ${i*2.6-18.8})">
          <path d="M-9 0L-10 .8L-9 2.4L9 1.4L10 .5L9 -1Z" fill="url(#${key}-thread)" stroke="#43505a" stroke-width=".3"/>
          <path d="M-9 .5L9 -.4" stroke="white" stroke-opacity=".63" stroke-width=".48"/>
        </g>`).join('')}
        <path d="M-11 -3H11V3H-11Z M-23 3H23V8H-23Z M-20 8H20V24L22 26H-22L-20 24Z" fill="${ref('shaft')}" stroke="#525c69" stroke-width=".7"/>
        <path d="M-11 10H10L13 12V22H-13V12Z" fill="${ref('flat')}" stroke="#596876" stroke-width=".55"/>
        <path d="M-12 21H12M-22 4H22" stroke="#fff" stroke-width=".9" opacity=".8"/>` :
      `<path d="M-23 -19Q-25 -19 -25 -17V17L-22 22V27H22V22L25 17V-17Q25 -19 23 -19Z" fill="${ref('shaft')}" stroke="#29333d" stroke-width=".75"/>
        <path d="M-24 -16H24M-24 17H24" stroke="#e4ebf2" stroke-opacity=".39" stroke-width=".6"/>
        <path d="M-23 19Q0 21 23 19" stroke="#080e17" stroke-width="1.7" fill="none"/>
        <path d="M-22 23H22" stroke="#9ca4af" stroke-width=".65"/>`;

    return `<g data-mill-mount="${threaded?'screw':'shank'}" data-mill-series="${rounded?'C':'A'}" transform="translate(${x} 0)" stroke-linejoin="round">
      <defs>
        ${gradient('shaft', threaded ? steel : dark)}
        ${gradient('crown', threaded ? steel : ['#212b34','#485563','#919da8','#56626f','#263443','#424b55','#17202a'])}
        ${gradient('flute', ['#0a0e15','#263748','#54626c','#141a21','#0d121b'], 'x1=".15" y1="1" x2=".85" y2=".12"')}
        ${gradient('blade',flank,'x1=".12" y1=".15" x2=".68" y2=".94"')}
        ${gradient('rim',threaded ? dark : steel,'x2=".8" y2=".9"')}
        ${gradient('socket',['#0b1015','#222b38','#5e6973','#101620'],'x2="0" y2="1"')}
        ${threaded ? gradient('thread',steel,'x2=".05" y2="1"') + gradient('flat',['#a5b1b6','#f1f4f6','#858d94'],'x2="1" y2=".4"') : ''}
        <pattern id="${key}-satin" width="1.1" height="1.2" patternTransform="rotate(-32)" patternUnits="userSpaceOnUse">
          <path d="M0 0H1.1" stroke="white" stroke-width=".18" opacity=".4"/>
        </pattern>
      </defs>
      ${inset}
      <path d="${end}" fill="${ref('crown')}" stroke="#34404d" stroke-width=".7"/>
      <path d="M-21.6 25H21.6" stroke="#d5e6ed" opacity=".4" stroke-width=".6"/>
      <path d="M-22 51Q-23 36 -13 33C-5 29 1 45 -1 57L-3 74L-22 75Z" fill="${ref('flute')}" stroke="#243343" stroke-width=".8"/>
      <path d="M-21 50Q-22 36 -13 34C-5 31 -3 42 -2 52Q-7 39 -21 50Z" fill="#0a1620" opacity=".69"/>
      <path d="M-21.5 45Q-20 32 -12 33Q-6 33 -3 44" fill="none" stroke="#dde2e7" opacity=".6" stroke-width=".66"/>
      <path d="M-22 52L-8 55L-6 75L-21 77Z" fill="#0b121d"/>
      <path d="M22 34Q8 41 10 57L12 75L22 78Z" fill="${ref('flute')}"/>
      <path d="M22 35Q8 42 10 57L12 75" fill="none" stroke="#b6c2cc" stroke-width=".75"/>
      <path d="${rounded?'M17 60L24 57L26 74Q26 81 20 80L16 78Z':'M17 56L24 52L26 79L24 80L16 77Z'}" fill="${ref('blade')}" stroke="#222f39" stroke-width=".7"/>
      <path d="M18 60L17.5 76L22 78" fill="none" stroke="#c0cad0" opacity=".65" stroke-width=".75"/>
      <path d="${face}" fill="${ref('blade')}" stroke="#151f2d" stroke-width=".9"/>
      <path d="${face}" fill="${ref('satin')}" stroke="#f3f6f9" stroke-width=".45" opacity=".65"/>
      <path d="${rounded?'M-25.3 62V74Q-25 81 -19.7 79.8L-10 78':'M-24.5 52L-25 79L-11 75.3'}" stroke="${threaded&&!rounded?'#ffe1a0':'#dde8ee'}" stroke-width=".72" fill="none"/>
      <g class="mill-torx" transform="translate(${rounded?-16:-18} ${cy}) scale(${rounded?1.1:1})">
        <circle r="5.7" fill="#0d131b" stroke="#aeb5be" stroke-width=".48"/>
        <circle r="5" fill="${ref('rim')}" stroke="#52616b" stroke-width=".35"/>
        <path d="M-.75 -2.9Q0 -4.45 .75 -2.9Q1.3 -1.95 2.5 -2Q4 -2 3.15 -.7Q2.4 0 3.15 .7Q4 2 2.5 2Q1.3 1.95 .75 2.9Q0 4.45 -.75 2.9Q-1.3 1.95 -2.5 2Q-4 2 -3.15 .7Q-2.4 0 -3.15 -.7Q-4 -2 -2.5 -2Q-1.3 -1.95 -.75 -2.9Z" fill="${ref('socket')}" stroke="#0b111b" stroke-width=".35"/>
      </g>
    </g>`;
  }
  function section(n, holder) {
    const side = n === 2;
    const key = 'mill-' + n;
    const x = side ? 129 : 95;
    const y = side ? 41 : 60;
    const profile = side ? 'M18 41H103V81H124V92H18Z' : 'M18 60H69V81H121V60H172V108H18Z';
    return `<svg class="mill-section" viewBox="0 -26 240 146" aria-hidden="true" focusable="false">
      ${hatch(key)}
      <path d="${profile}" fill="url(#${key}-hatch)" stroke="#416988" stroke-width="1.5" stroke-linejoin="round"/>
      ${cutter(key,holder,x)}
      <path d="${side ? 'M103 41H124V81' : 'M69 60H121'}" stroke="#d05622" stroke-width="1.5" stroke-dasharray="3 3" fill="none"/>
      <path d="${side ? 'M103 41V81H124' : 'M69 60V81H121V60'}" stroke="#f05a1a" stroke-width="2.5" fill="none"/>
      <g fill="#005f9e">
        <path d="M${side ? 159 : 176} ${y}H200 M${side ? 158 : 125} 81H200" stroke="#0067ad" stroke-width="1" stroke-dasharray="3 2"/>
        <path d="M191 ${y}V81" stroke="#0067ad" stroke-width="1.6"/>
        <path d="M191 ${y}l-3.5 7h7Z M191 81l-3.5 -7h7Z"/>
        <text x="200" y="${(y+81)/2+5}" font-size="16" font-weight="700">Ap</text>
        ${side ? `<path d="M103 94V114 M124 94V114" stroke="#0067ad"/>
          <path d="M77 106H150" stroke="#0067ad" stroke-width="1.6"/>
          <path d="M103 106l-7 -3.5v7Z M124 106l7 -3.5v7Z"/>
          <text x="155" y="111" font-size="16" font-weight="700">Ae</text>` : ''}
      </g>
    </svg>`;
  }

  function hatch(key) {
    return `<defs>
        <pattern id="${key}-hatch" width="6" height="6" patternUnits="userSpaceOnUse">
          <rect width="6" height="6" fill="#e1effa"/>
          <path d="M-1 1L1 -1M0 6L6 0M5 7L7 5" fill="none" stroke="#aecde6" stroke-width=".85"/>
        </pattern>
      </defs>`;
  }

  // C 系列 p.147 僅表示圓弧刃與工件接觸，未指定工法，不能移用 A 系列圖號或尺寸。
  function radiusCard(row, holder, limit) {
    return `<button class="mill-figure mill-radius mb-3" type="button" data-diagram-zoom aria-haspopup="dialog" title="Enlarge diagram">
      ${heading('C series · ' + MillView.mounting[holder.mount])}
      <svg class="mill-section" viewBox="0 -26 178 138" aria-hidden="true" focusable="false">
        ${hatch('mill-c')}
        <path d="M23 74H66Q66 81 72 81H100V103H23Z" fill="url(#mill-c-hatch)" stroke="#416988" stroke-width="1.5" stroke-linejoin="round"/>
        ${cutter('mill-c',holder,92)}
        <path d="M66 74Q66 81 72 81H100" stroke="#f05a1a" stroke-width="2.4" fill="none"/>
      </svg>
      <span class="n9-zoom-caption">
        <span class="mill-expanded mill-figure-context">${esc(holder.part)} · <span>${esc(MillView.label(row))}</span></span>
        <span class="mill-readings">${value('Ap','Depth of cut · Ap',String(row.ap1).replace('~','–'))}
          ${value('Ae','Width of cut · Ae',limit.operator + ' ' + limit.value,limit.unit)}</span>
      </span>
    </button>`;
  }

  function heading(label) {
    return `<span class="d-flex align-items-center justify-content-between">
          <strong class="n9-diagram-heading">${esc(label)}</strong>
          <svg class="n9-zoom-icon" width="17" height="17" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true">
            <circle cx="6.5" cy="6.5" r="5"/><path d="M10.3 10.3L15 15M4 6.5H9M6.5 4V9"/>
          </svg>
        </span>`;
  }

  const value = (symbol, label, amount, unit = 'mm') => `<span class="mill-reading">
    <span class="mill-symbol">${symbol}</span><span class="mill-expanded">${label}</span> <b>${esc(amount)}</b> ${esc(unit)}</span>`;
  // 數字直接取自目前選定的型錄列，避免兩圖共用錯誤的 Ap。
  function readings(row, n) {
    return `<span class="mill-readings">${value('Ap','Depth of cut · Ap',n === 1 ? row.ap1 : row.ap2)}
      ${n === 2 ? value('Ae','Width of cut · Ae',row.ae2) : ''}</span>`;
  }
  function cards(row, holder) {
    // 放大時沿用這一列的尺寸與工件材料，並可直接切換另一張剖面圖。
    return `<div class="mill-figures mb-2">${[1,2].map(n => `
      <button class="mill-figure" type="button" data-mill-figure="${n}" id="mill-figure-${n}"
          data-diagram-zoom data-diagram-next="mill-figure-${3 - n}" aria-haspopup="dialog" title="Enlarge diagram">
        ${heading("Figure " + n)}
        ${section(n, holder)}
        <span class="n9-zoom-caption">
          <span class="mill-expanded mill-figure-context">${esc(holder.part)} · <span>${esc(MillView.label(row))}</span></span>
          ${readings(row,n)}
        </span>
      </button>`).join('')}</div>`;
  }
  window.MillFigures = { cards, radiusCard };
})();
