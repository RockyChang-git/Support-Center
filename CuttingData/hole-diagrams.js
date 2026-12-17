/* 鑽孔及搪孔的加工示意與原廠刀具尺寸圖分開。只呈現選型結果，不推算刀尖補正或裝夾餘量。 */
(() => {
  'use strict';

  const words = {
    'Drilling depth and cutting edges': ['鑽孔深度與內外刃', '穴あけ深さと内外周刃'],
    'Drilling depth and pilot insert': ['鑽孔深度與中心刀片', '穴あけ深さとセンターインサート'],
    'Boring diameter and radial stock': ['搪孔直徑與單邊餘量', 'ボーリング径と片側の取り代'],
    'D is the target diameter. h is the requested depth, excluding any tool-tip correction.': ['D 為目標孔徑，h 為需求深度，圖中未計刀尖補正。', 'D は目標穴径、h は指定深さです。刃先補正は図に含みません。'],
    'Catalog drilling depth': ['型錄可鑽深度', 'カタログ記載の穴あけ深さ'],
    'D is the finished diameter. Enter the pre-bore diameter d₀ to see radial stock Ae.': ['D 為完成孔徑。輸入預孔直徑 d₀ 即可顯示單邊餘量 Ae。', 'D は仕上がり径です。下穴径 d₀ を入力すると片側の取り代 Ae を表示します。'],
    'D is the finished diameter. The orange band shows the radial stock.': ['D 為完成孔徑，橘色環帶為單邊加工餘量。', 'D は仕上がり径です。オレンジ色の帯は片側の取り代を示します。'],
    'Schematic only.': ['僅供示意。', '模式図です。']
  };
  if (typeof window !== 'undefined') window.NINE9_I18N?.register?.(words);

  const positive = value => Number.isFinite(value) && value > 0;
  const mm = value => positive(value) ? Number(value.toPrecision(10)) + ' mm' : '—';
  // 實物的霧面鋼柄、拋光排屑槽與硬質合金刃面各有自己的反光方向。橘線只標示切削邊。
  const metal = (id, tones, direction = '') => `<linearGradient id="${id}" ${direction}>
    ${tones.map((tone, index) => `<stop offset="${index/(tones.length-1)}" stop-color="${tone}"/>`).join('')}
  </linearGradient>`;
  const defs = `<defs>
    <pattern id="holeStock" width="7" height="7" patternUnits="userSpaceOnUse">
      <rect width="7" height="7" fill="#e1effa"/>
      <path d="M-1 1L1 -1M0 7L7 0M6 8L8 6" stroke="#aecde6" stroke-width=".95"/>
    </pattern>
    <pattern id="holeGrind" width="4" height="2" patternUnits="userSpaceOnUse">
      <path d="M0 .5H4" stroke="#293d51" opacity=".14" stroke-width=".4"/>
    </pattern>
    ${metal('holeSteel',['#606971','#dce4ea','#fffefa','#adb9bf','#606e77','#a3aeb5','#48545c'])}
    ${metal('holeCone',['#74818b','#abb8bf','#edf1f2','#fdfeff','#b9c3c6','#6d7d83','#3e4c53'],'x1="0" y1=".3" x2="1" y2=".6"')}
    ${metal('holeFlute',['#293743','#52606b','#b7c3ca','#f4f9fa','#9ca9b1','#54616a'],'x1=".05" y1=".55" x2=".8" y2=".88"')}
    ${metal('holePocket',['#23303c','#55616b','#9aa9ae','#e4ebed'],'x2=".9" y2=".45"')}
    ${metal('holeCarbide',['#202834','#59636f','#28323e','#515c66'],'x2=".8" y2=".9"')}
    ${metal('holeGold',['#88511a','#e3ac4e','#fff0a5','#ffd373','#bc751b','#e9ab43'],'x2=".8" y2=".95"')}
    ${metal('holeScale',['#161b22','#394149','#505961','#181d24','#343941','#121519'])}
    ${metal('holeScrew',['#3a454e','#afb7bb','#eef1ec','#798795','#cfd8e0'],'x2="1" y2=".7"')}
    <marker id="holeArrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M0 1L8 4L0 7Z" fill="#0067ad"/>
    </marker>
  </defs>`;

  function screw(x,y,r) {
    return `<g transform="translate(${x} ${y}) scale(${r/10})" stroke="none">
      <circle r="10.6" fill="#1c222a"/>
      <circle r="9" fill="url(#holeScrew)"/>
      <path d="M-1.7 -5.25Q0 -8.4 1.7 -5.25Q2.5 -3.9 4 -4Q7.4 -4.3 5.6 -1.4Q4.7 0 5.6 1.4Q7.4 4.3 4 4Q2.5 3.9 1.7 5.25Q0 8.4 -1.7 5.25Q-2.5 3.9 -4 4Q-7.4 4.3 -5.6 1.4Q-4.7 0 -5.6 -1.4Q-7.4 -4.3 -4 -4Q-2.5 -3.9 -1.7 -5.25Z" fill="#293038"/>
    </g>`;
  }

  // Super Drill 原廠圖 p.136 為寬淺斜槽，外刃正面可見螺絲，內刃位在另一側。
  function superDrill() {
    return `<g stroke="#475860" stroke-width="1" stroke-linejoin="round">
      <path d="M59 5H171V19H59Z" fill="url(#holeSteel)"/>
      <path d="M91 5H144L145 16H90Z" fill="#a3afb3" stroke="#69777b"/>
      <path d="M44 26H186L163 49H67Z" fill="url(#holeCone)"/>
      <path d="M44 15H186V26H44Z" fill="url(#holeSteel)"/>
      <path d="M44 17H186M64 45H166" stroke="#fff" opacity=".7"/>
      <path d="M67 49H163V143L151 149H120L111 144H68L67 140Z" fill="url(#holeSteel)"/>
      <path d="M67 49H163V142H67Z" fill="url(#holeGrind)" stroke="none"/>
      <path d="M67 88L119 38Q130 29 138 38Q142 44 134 54L67 122Z" fill="url(#holeFlute)" stroke="#7e8b91"/>
      <path d="M68 122L135 53" stroke="#e1e6e9"/>
      <path d="M163 66V114Q143 119 128 144L115 138Q114 120 126 105Z" fill="url(#holeFlute)"/>
      <path d="M163 67Q148 88 127 106" stroke="#f9fbfd" fill="none"/>
      <path d="M67 117L84 109L93 125L92 144H67Z" fill="#bdc6c9"/>
      <path d="M89 132L119 137L116 152H82L82 138Z" fill="url(#holeCarbide)" stroke="#1c2634"/>
      <path d="M84 150H116M84 149L89 135" stroke="#96a1a9" fill="none"/>
      <path d="M117 144V129Q120 111 133 107L158 112L163 130V147Z" fill="url(#holePocket)"/>
      <ellipse cx="106" cy="125" rx="4.6" ry="5.4" fill="#222932" stroke="#d2dcde"/>
      <path d="M121 122L129 104L144 100" fill="none" stroke="#e0e6eb"/>
      <g transform="translate(147 133)">
        <rect x="-19" y="-19" width="38" height="38" rx="3.2" fill="url(#holeCarbide)" stroke="#19212c"/>
        <rect x="-16" y="-16" width="32" height="32" rx="3" fill="none" stroke="#acb8c1"/>
        <rect x="-13.8" y="-13.8" width="27.6" height="27.6" rx="2.6" fill="#697784" stroke="#243242" stroke-width="1.8"/>
        ${screw(0,0,9.4)}
      </g>
      <path d="M82 152H116M128 152H164Q166 152 166 150V145" fill="none" stroke="#f05a1a" stroke-width="2.4"/>
    </g>`;
  }

  // SPD 的外刃數由所選刀體決定，CD6 / CD8 是中央定心刀片，不與外刃共用方片外形。
  function outerInsert(x) {
    return `<g transform="translate(${x} 143)">
      <rect x="-10" y="-11" width="20" height="20" rx="2" fill="url(#holeCarbide)" stroke="#19222c"/>
      <rect x="-8" y="-9" width="16" height="16" rx="1.6" fill="none" stroke="#93a0ab"/>
      ${screw(0,-1,5)}
      <path d="M-9 9H9" stroke="#f05a1a" stroke-width="2.4"/>
    </g>`;
  }

  function superPowerDrill(tool) {
    const largePilot = tool.centerModel === '99307-CD8';
    return `<g stroke="#44565f" stroke-width="1" stroke-linejoin="round">
      <path d="M58 5H172V19H58Z" fill="url(#holeSteel)"/>
      <path d="M47 19H183V35H47Z" fill="url(#holeSteel)"/>
      <path d="M47 33H183V39L162 43H68L47 39Z" fill="#414f56"/>
      <path d="M68 38H162V143L150 149H72L68 145Z" fill="url(#holeSteel)"/>
      <path d="M68 38H162V143H68Z" fill="url(#holeGrind)" stroke="none"/>
      <path d="M162 46Q149 55 123 86L93 121L112 147H136Q134 118 162 86Z" fill="url(#holeFlute)"/>
      <path d="M162 47Q149 55 123 86L93 121M162 86Q136 117 136 137" fill="none" stroke="#e4edf3"/>
      <path d="M68 97L90 47Q94 35 83 38L68 41Z" fill="url(#holePocket)"/>
      <path d="M111 116L131 105L146 125L142 147L104 148L93 123Z" fill="url(#holePocket)"/>
      <path d="M68 124L79 114L96 121L101 149H74L68 144Z" fill="url(#holeCone)"/>
      <path d="M138 125L154 116L162 122V144L140 146Z" fill="#bcc5cc"/>
      <ellipse cx="89" cy="121" rx="3" ry="4" fill="#313941" stroke="#fff"/>
      <g transform="translate(115 165) scale(${largePilot ? 1.09 : .96} 1)">
        <path d="M-11 -43H9L14 -37L15 -10L0 0L-16 -11L-14 -37Z" fill="url(#holeGold)" stroke="#8b561b"/>
        <path d="M-14 -26Q-10 -17 15 -14L15 -10L0 0L-16 -11Z" fill="url(#holeGold)" stroke="#ab6b14"/>
        <path d="M-15 -11Q-5 -11 0 -1L8 -12L-10 -18Z" fill="#ffe5a3" stroke="#bc7b1e"/>
        ${screw(0,-32,7.1)}
        <path d="M-15 -11L0 0L15 -10" fill="none" stroke="#ef5c17" stroke-width="2"/>
      </g>
      ${tool.peripheryQty === 2 ? outerInsert(74) : ''}${outerInsert(156)}
    </g>`;
  }

  // 99101 / 99121 為可微調直柄；另按原廠外形區分 99146 大徑刀頭及 99151 直桿。
  function boringBar(tool) {
    const dial = ['99101','99121'].includes(tool.series);
    const wide = tool.series === '99146' && /A$/.test(tool.id || '');
    const plain = tool.series === '99151';
    const scale = Array.from({length:25}, (_, i) => `M${55+i*5} 25v${i%4===0 ? -10 : -5}`).join('');
    return `<g stroke="#414d5a" stroke-width="1" stroke-linejoin="round">
      ${plain ? '' : `
        <path d="M69 5H161V22H69Z" fill="url(#holeSteel)"/>
        ${dial ? '<path d="M81 5H140L142 10H79Z" fill="#b5c0c7" stroke="#667781"/>' : ''}
        <path d="M51 25H179V34L${wide ? 142 : 151} 54H${wide ? 88 : 99}Z" fill="url(#holeCone)"/>
        <rect x="51" y="12" width="128" height="14" fill="${dial?'url(#holeScale)':'url(#holeSteel)'}"/>
        <path d="M52 26H178M52 34H178" stroke="#606971"/>
        ${dial ? `<path d="${scale}" stroke="#f0f4f6"/>
          <path d="M115 27V34" stroke="#1e242a" stroke-width="1.6"/>
          <circle cx="151" cy="30" r="3" fill="#2c343a" stroke="#e9f0f5"/>` : ''}
      `}
      ${wide ? `<path d="M88 54H142V124L159 135V147H70V135L88 124Z" fill="url(#holeSteel)"/>
          <path d="M70 136L87 124H114L112 148H73Z" fill="url(#holePocket)"/>
          <path d="M70 140L84 147H105L110 143L116 147H159V150H70Z" fill="#777c7e"/>` :
        `<path d="M99 ${plain ? 6 : 54}H151V119L160 135V148H99Z" fill="url(#holeSteel)"/>
          <path d="M99 104Q111 90 125 93Q147 97 151 119L160 135V148H99Z" fill="url(#holePocket)"/>
          <path d="M99 120L151 119L159 133V148H99Z" fill="#c2c5c7" stroke="#757d82"/>`}
      <path d="M131 122L161 119L166 152L134 148Z" fill="url(#${plain ? 'holeCarbide' : 'holeGold'})" stroke="${plain ? '#19212c' : '#77542d'}"/>
      <path d="M133 124L159 121L163 149L136 146Z" fill="none" stroke="${plain ? '#acb8c1' : '#f6dc94'}"/>
      ${screw(148,135,9)}
      <path d="M164 142L166 152L156 151" fill="none" stroke="#f05a1a" stroke-width="2.6"/>
    </g>`;
  }
  // 剖面中的 h 是需求深度。右側端視圖的 d₀ 與 Ae 僅於核心計算確認預孔有效時標註。
  function section({tool, diameter, depth, ae, prebore}) {
    const boring = tool.family !== 'sd' && tool.family !== 'spd';
    const stock = boring && positive(ae) && positive(prebore) && prebore < diameter;
    const title = boring ? 'Boring diameter and radial stock' :
      tool.family === 'spd' ? 'Drilling depth and pilot insert' : 'Drilling depth and cutting edges';
    const caption = !boring ? 'D is the target diameter. h is the requested depth, excluding any tool-tip correction.' :
      stock ? 'D is the finished diameter. The orange band shows the radial stock.' :
      'D is the finished diameter. Enter the pre-bore diameter d₀ to see radial stock Ae.';
    return `<span class="n9-diagram-heading"><strong>${title}</strong></span>
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 412 218" aria-hidden="true" focusable="false" style="display:block;width:100%;height:auto">
        ${defs}
        <g fill="url(#holeStock)" stroke="#759ab5" stroke-width="1.3">
          <path d="M15 58H64V172H15M196 58H166V172H196"/>
          <circle cx="326" cy="101" r="72"/>
        </g>
        <path d="M64 58V172M166 58V172" stroke="#406989" stroke-width="2"/>
        <circle cx="326" cy="101" r="51" fill="#f9fcff" stroke="#406989" stroke-width="2"/>
        ${stock ? `<circle cx="326" cy="101" r="44" stroke="#f58a4b" stroke-width="13" fill="none"/>
          <circle cx="326" cy="101" r="37.5" stroke="#a74010" stroke-dasharray="4 3" fill="none"/>` : ''}
        ${boring ? boringBar(tool) : tool.family === 'spd' ? superPowerDrill(tool) : superDrill()}
        <g fill="none" stroke="#6687a1" stroke-width="1" stroke-dasharray="9 4 2 4">
          <path d="M115 2V5M115 167V180M248 101H405M326 21V180"/>
        </g>
        <g fill="none" stroke="#0067ad" stroke-width="1.3">
          <path d="M166 58H218M166 152H218M64 172V193M166 172V193"/>
          <path d="M210 58V152" marker-start="url(#holeArrow)" marker-end="url(#holeArrow)"/>
          <path d="M64 186H166" marker-start="url(#holeArrow)" marker-end="url(#holeArrow)"/>
          <path d="M28 16V49" stroke-width="2" marker-end="url(#holeArrow)"/>
          ${stock ? `<path d="M289 101H363" marker-start="url(#holeArrow)" marker-end="url(#holeArrow)"/>
            <path d="M357 132L384 159V178" marker-start="url(#holeArrow)"/>` :
            `<path d="M275 101H377" marker-start="url(#holeArrow)" marker-end="url(#holeArrow)"/>`}
        </g>
        <g text-anchor="middle" font-family="Arial,sans-serif" font-size="16" font-weight="bold" fill="#0067ad">
          <text x="115" y="209">ØD ${mm(diameter)}</text>
          <text transform="translate(233 105) rotate(-90)">h ${mm(depth)}</text>
          <text x="326" y="91" font-size="15" stroke="white" stroke-width="3" paint-order="stroke">${stock ? 'd₀' : 'D'}</text>
          ${stock ? `<text x="326" y="194">Ae ${mm(ae)}</text>` : ''}
        </g>
      </svg>
      <span class="n9-diagram-caption">
        <span class="d-block fw-bold">ØD ${mm(diameter)} · h ${mm(depth)}${stock ? ` · d₀ ${mm(prebore)} · Ae ${mm(ae)}` : ''}${!boring && positive(tool.T) ? ` · <span>Catalog drilling depth</span> T ${mm(tool.T)}` : ''}</span>
        <span>${caption}</span> <span>Schematic only.</span>
      </span>`;
  }

  function render(host, values) {
    if (!host) return;
    host.hidden = !values.tool || !positive(values.diameter) || !positive(values.depth);
    host.innerHTML = host.hidden ? '' : section(values);
  }
  if (typeof window !== 'undefined') window.Nine9HoleDiagrams = {render};
  if (typeof module !== 'undefined') module.exports = {render};
})();
