/* 雕刻尺寸示意：需求、刀片規格與刀柄尺寸分開；不由寬/深反推精確槽形。 */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.EngravingDiagrams = api;
})(typeof window !== "undefined" ? window : globalThis, function () {
  "use strict";
  let renderCount = 0;
  const escapeXML = value => String(value ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#39;");
  const numeric = value => value !== null && value !== undefined && value !== "" && Number.isFinite(Number(value)) ? Number(value) : null;
  const format = value => numeric(value) === null ? "型錄未列" : String(Number(Number(value).toFixed(4)));
  const mm = value => numeric(value) === null ? "型錄未列" : `${format(value)} mm`;
  const positive = value => numeric(value) !== null && Number(value) > 0 ? Number(value) : null;
  const formNames = { radius_angled: "圓角 V 形／小平底", radius: "圓弧底", angled: "角形刀尖" };

  function text(x, y, value, className = "label", extra = "") {
    return `<text x="${x}" y="${y}" class="egdraw-${className}" ${extra}>${escapeXML(value)}</text>`;
  }

  function horizontalDimension(x1, x2, y, label, marker) {
    return `<path d="M${x1} ${y - 13}V${y + 13}M${x2} ${y - 13}V${y + 13}" class="egdraw-extension"/><path d="M${x1} ${y}H${x2}" class="egdraw-dimension" marker-start="url(#${marker})" marker-end="url(#${marker})"/>${text((x1 + x2) / 2, y - 10, label, "dimension-text", 'text-anchor="middle"')}`;
  }

  function verticalDimension(x, y1, y2, label, marker) {
    return `<path d="M${x - 12} ${y1}H${x + 12}M${x - 12} ${y2}H${x + 12}" class="egdraw-extension"/><path d="M${x} ${y1}V${y2}" class="egdraw-dimension" marker-start="url(#${marker})" marker-end="url(#${marker})"/><text x="${x + 23}" y="${(y1 + y2) / 2}" class="egdraw-dimension-text" transform="rotate(-90 ${x + 23} ${(y1 + y2) / 2})" text-anchor="middle">${escapeXML(label)}</text>`;
  }

  // 各系列原始向量分別取自型錄；錨點是原圖座標比例，避免把尺寸線畫到刀片外緣。
  const holderFigures = {
    X060: { file: "x060-holder-outline.svg", page: 71, box: [140.7, 12.8], shank: [0, 1], legacyPlacement: true },
    V045: { file: "v045-holder-outline.svg", page: 75, box: [142.8, 14.4], shank: [.0810416667, .8931944444], tip: .0019257703, tail: .9968277311 },
    V060: { file: "v060-holder-outline.svg", page: 76, box: [142.8, 14.42], shank: [.0812066574, .8922330097], tip: .0019327731, tail: .9968347339 },
    "V060-04": { file: "v060-04-holder-outline.svg", page: 76, box: [69.7, 18.2], shank: [.2348681319, .7716263736], front: [.1214340659, .8615989011], step: .5796499283, tip: .0045624103, tail: .9959311334 },
    W060: { file: "w060-holder-outline.svg", page: 77, box: [102.3, 10.5], shank: [.0294770740, .9697614397] },
    "N9MT-W": { file: "n9mtw-holder-outline.svg", page: 78, box: [153.1, 19.6], shank: [.0582104119, .9208162269] }
  };

  function catalogFigure(insert, holder, familyHint, state) {
    const holderPart = holder?.part_number || holder?.partNumber || holder?.id || "";
    let family = holder?.family || insert?.family || familyHint || "";
    if (family === "N9MTW") family = "N9MT-W";
    if (!insert && !holder && family === "V060" && Number(state.angle) === 45) family = "V045";
    const source = holderFigures[holderPart === "00-99619-V060-04" ? "V060-04" : family];
    if (!source) return null;
    // 小台階柄保留原圖比例、縮短顯示寬度；一般刀柄維持相同可讀範圍。
    const height = source.legacyPlacement ? 51 : Math.min(76, 583 * source.box[1] / source.box[0]);
    const width = source.legacyPlacement ? 583 : height * source.box[0] / source.box[1];
    return { ...source, family, width, height, x: 364.5 - width / 2, y: source.legacyPlacement ? 93 : 126 - height / 2 };
  }


  // 同一個刀頭會同時出現在縮圖、完整尺寸圖與放大圖。漸層及拉絲紋必須各有獨立的 ID。
  const metalGradient = id => (name, colors, axis = '') => `<linearGradient id="${id}-${name}" ${axis}>
      ${colors.map((color,i) => `<stop offset="${i/(colors.length-1)}" stop-color="${color}"/>`).join('')}
    </linearGradient>`;
  function screwFinish(id, rotation) {
    const gradient = metalGradient(id);
    return `
        ${gradient('screw',['#6e7883','#fcfdff','#c7cbd0','#65686b','#dbe3ed'],'x2=".75" y2=".85"')}
        ${gradient('socket',['#0a0d13','#262a33','#494f5a','#16191d'],'x2=".7" y2="1"')}
        <pattern id="${id}-brush" width="2" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(${rotation})">
          <path d="M0 0V4M1.25 0V4" stroke="#fff" stroke-width=".3" opacity=".36"/>
          <path d="M.6 0V4" stroke="#0e1521" stroke-width=".3" opacity=".35"/>
        </pattern>`;
  }
  function torx(id) {
    return `
        <circle r="21.3" fill="#242732"/>
        <circle r="19.8" fill="url(#${id}-screw)" stroke="#ebf0f5" stroke-width=".65"/>
        <circle r="16.9" fill="none" stroke="#4e5155" stroke-width=".5" opacity=".7"/>
        <path d="M-2.8 -11Q0 -16 2.8 -11Q4.2 -7.4 8 -7.9Q14 -8.1 11.2 -2.9Q8.4 0 11.2 2.9Q14 8.1 8 7.9Q4.2 7.4 2.8 11Q0 16 -2.8 11Q-4.2 7.4 -8 7.9Q-14 8.1 -11.2 2.9Q-8.4 0 -11.2 -2.9Q-14 -8.1 -8 -7.9Q-4.2 -7.4 -2.8 -11Z"
          fill="url(#${id}-socket)" stroke="#d6d9de" stroke-width="1.1"/>`;
  }

  // 依 X060 Series 的正面實物照重建刀座、雙端刃及鎖付螺絲。
  // 01X0207 的 90° 僅在兩端的短刃；外形以螺絲為原點，座標為示意比例，非製造尺寸。
  // 各欄為刃端高度、刀面終點、磨刃起點、肩部半寬。以原廠正面照 01X0140 / 0021 / 0063 / 0207 比對。
  const x060Profiles = {
    30: {reach:70, face:42, neck:48, shoulder:13},
    45: {reach:68, face:40, neck:45, shoulder:18},
    60: {reach:66, face:40, neck:45, shoulder:18},
    90: {reach:57, face:33, neck:41, shoulder:22.5}
  };
  function x060Head(id, angle, round, holder, grade) {
    const wide = Number(holder?.shank_diameter?.value) === 8;
    const bright = grade === 'XP9001';
    const {reach, face, neck, shoulder} = x060Profiles[angle || 60];
    const center = 154 - reach;
    const seat = wide ? ['#141721','#626572','#30313b','#171922','#565967','#22232d']
      : ['#8a4c16','#ffdf99','#e3a145','#ad661f','#f5bf60','#9c5314'];
    const carbide = bright ? ['#716d68','#aca89f','#e0dcd1','#aaa69d','#807d78']
      : grade === 'NC2035' ? ['#30374b','#515872','#939cb3','#5b6279','#2b3042']
      : ['#343b48','#596576','#9ca6b3','#727d8d','#353d4b'];
    const gradient = metalGradient(id);

    // 兩端以同一條磨刃輪廓旋轉 180°。左側入刀處的剖面也沿用這條刃線。
    const slope = Math.tan((angle || 60) * Math.PI / 360);
    const widthAt = d => +(round ? 2.5 + (d-2)*slope : 1 + d*slope).toFixed(2);
    const tip = round ? `L-2.5 ${reach-2} Q-2 ${reach} 0 ${reach} T2.5 ${reach-2}` : `L-1 ${reach}H1`;
    const edge = d => `M${-widthAt(d)} ${reach-d} ${tip} L${widthAt(d)} ${reach-d}`;
    const w = widthAt(reach-neck);
    const end = `
      <path d="M${-shoulder} ${face}L${-w} ${neck}H${w}L${shoulder} ${face}Z" fill="url(#${id}-land)"/>
      <path d="${edge(reach-neck)}Z" fill="url(#${id}-tip)" stroke="#465367" stroke-width=".55"/>
      <path d="M${-w} ${neck}H${w}" stroke="#fafcff" stroke-width=".85"/>`;
    const body = `M-35 -9L-${shoulder} -${face}H${shoulder}
      ${angle === 30 ? 'L16 -35L22 -34' : ''}L35 -9V9L${shoulder} ${face}H${-shoulder}
      ${angle === 30 ? 'L-16 35L-22 34' : ''}L-35 9Z`;
    return `<g class="eg-x060" transform="translate(84 ${center})">
      <defs>
        ${gradient('seat',seat)}
        ${gradient('pocket',wide ? ['#07080d','#343643','#080a0d'] : ['#341c0b','#855127','#321707'],'x2=".1" y2="1"')}
        ${gradient('face',carbide,'x1="0" y1="0.3" x2="1" y2=".6"')}
        ${gradient('land',['#3d4555','#adb4c0','#4b5564','#b5bec9'],'x2="0" y2="1"')}
        ${gradient('tip',bright ? ['#d2d0cd','#fff','#a6a6a6'] : ['#aeb8c7','#7a879b','#4c5669'],'x2=".35" y2="1"')}
        ${screwFinish(id,13)}
      </defs>
      <path d="${edge(10)}H74V${reach+25}H-74V${reach-10}Z" stroke="#456b86" stroke-width="1.4" fill="url(#${id}-hatch)"/>
      <path d="M0 ${reach+3}V${reach+30}" stroke="#597991" stroke-dasharray="6 3 2 3"/>
      <g transform="scale(${wide ? 1.32 : 1} 1)">
        <path d="M-36 ${5-center}H36V-6Q36 -3 33 -2L14 17H-14L-33 -2Q-36 -3 -36 -6Z"
          fill="url(#${id}-seat)" stroke="${wide ? '#101722' : '#915720'}" stroke-width=".8"/>
        <path d="M-35 -5L-27 -57Q-25 -76 0 -76Q25 -76 27 -57L35 -5Z"
          fill="${wide ? '#31313a' : '#cc8c39'}" stroke="${wide ? '#777982' : '#f8cb77'}" stroke-width="1"/>
        <path d="M-35 -5L-15 -41V-60Q-15 -73 0 -73Q15 -73 15 -60V-41L35 -5Z"
          fill="url(#${id}-pocket)" stroke="${wide ? '#16171d' : '#784114'}" stroke-width="1.1"/>
      </g>
      <g stroke-linejoin="round">
        <path d="${body}" fill="url(#${id}-face)" stroke="#303945" stroke-width="1.15"/>
        <path d="${body}" fill="url(#${id}-brush)" opacity=".31"/>
        ${end}<g transform="rotate(180)">${end}</g>
        ${angle !== 90 || bright ? `<circle cy="${angle === 90 ? -26 : -33}" r="4.1" fill="#202530" stroke="#bcc4cf" stroke-width=".7"/>` : ''}
        <path d="M-34 -9L-18 -5.6M-34 9L-18 5.6M34 -9L18 -5.6M34 9L18 5.6" stroke="#edf1f6" stroke-width="2.5"/>
        ${torx(id)}
      </g>
      <path d="${edge(10)}" fill="none" stroke="#f05a1a" stroke-width="2.4" stroke-linejoin="round"/>
      ${angle ? `<path d="M${widthAt(12)+2} ${reach-12}L39 ${reach-25}H73" fill="none" stroke="#0067ad" stroke-width="1.2"/>
        <text x="54" y="${reach-29}" font-weight="700" font-size="18" fill="#005f9e" text-anchor="middle">${angle}°</text>` : ''}
    </g>`;
  }

  // V 與 W 共用雙端夾持方式。V045、V060 是不同長寬比的菱形，W060 有一段平行腰身。
  // 以正面照的螺絲中心為原點，刀尖朝下。剖面的接觸線與刀片取自同一段輪廓。
  function doubleEnded(profile, reach, slope, flat) {
    const waist = profile === 'w060' ? 13 : 0;
    const width = flat + (reach-waist)*slope;
    const outline = `M${-width} ${waist}L${-flat} ${reach}H${flat}L${width} ${waist}V${-waist}L${flat} ${-reach}H${-flat}L${-width} ${-waist}Z`;
    const seatWidth = profile === 'w060' ? 25 : 30;
    return {width, outline, seatWidth};
  }

  // N9MT080201W 的四個刀尖由同一輪廓轉位，夾角只作用在伸出八角形刀面的短刃上。
  function fourPoint(reach, slope, flat) {
    const w = flat + 10*slope;
    // 以相同的局部座標畫四個磨面，漸層的方向隨刃口旋轉。
    const land = `M${-w} 42L${-flat} ${reach}H${flat}L${w} 42Q${w+1} 40 ${w+4} 40H20L25 38L29 34Q11 34 -20 40H${-w-4}Q${-w-1} 40 ${-w} 42Z`;
    // 每一段自刀尖右側經過左肩，到達下一刃。共用輪廓以維持四個刃口角度一致。
    const rotations = [(x,y)=>[x,y], (x,y)=>[-y,x], (x,y)=>[-x,-y], (x,y)=>[y,-x]];
    const outline = `M${flat} ${reach}` + rotations.map(rotate => {
      const p = (x,y) => rotate(x,y).join(' ');
      return `L${p(-flat,reach)}L${p(-w,42)}Q${p(-w-1,40)} ${p(-w-4,40)}
        L${p(-20,40)}L${p(-25,38)}L${p(-38,25)}L${p(-40,20)}L${p(-40,w+4)}
        Q${p(-40,w+1)} ${p(-42,w)}L${p(-reach,flat)}`;
    }).join('') + 'Z';
    return {width:40, outline, seatWidth:50, land};
  }

  function engravingHead(id, family, angle, slope, holder, insert) {
    const four = family === 'N9MT-W' || family === 'N9MTW';
    const parallel = family === 'W060';
    const slim = family === 'V045' || (family === 'V060' && angle === 45);
    const profile = four ? 'n9mtw' : parallel ? 'w060' : slim ? 'v045' : 'v060';
    const gold = ['NC40','NC2071','NC9031'].includes(insert?.grade);
    const shortGrind = (insert?.part_base || insert?.partBase || '').endsWith('W03');
    const reach = four ? 52 : parallel ? 65 : slim ? 68 : 59;
    const center = 154 - reach;
    const flat = four ? .4 : shortGrind ? .6 : 1.1;
    const widthAt = d => flat + d*slope;
    const contact = `M${-widthAt(10)} ${reach-10}L${-flat} ${reach}H${flat}L${widthAt(10)} ${reach-10}`;
    const {width, outline, seatWidth, land} = four ? fourPoint(reach,slope,flat) : doubleEnded(profile,reach,slope,flat);
    const step = (holder?.part_number || holder?.partNumber) === '00-99619-V060-04';
    const wide = !four && Number(holder?.shank_diameter?.value) === 8;
    const shank = wide ? 40 : seatWidth;
    const top = 5-center;
    const gradient = metalGradient(id);
    const ground = gold ? ['#9d632e','#ffdf94','#efbd70','#a6652e'] : ['#333742','#9ca4b1','#e3e8f1','#585d6c'];
    const face = gold ? ['#b57b38','#ebbe7b','#ffda97','#d3994b'] :
      parallel ? ['#22262b','#505459','#35373b','#1e2023'] : ['#292e36','#636a77','#a2a8b3','#474d59'];
    const tip = shortGrind
      ? `M${-widthAt(15)} ${reach-15}L${-flat} ${reach}H${flat}L${widthAt(15)} ${reach-15}Z`
      : `M${flat} ${reach}Q${width*.42} ${reach*.33} ${width} 0Z`;
    const relief = `<path d="${tip}" fill="url(#${id}-grind)" stroke="${gold ? '#bd823c' : '#464e5d'}" stroke-width=".5"/>`;
    const ends = four ? [0,90,180,270].map(turn => `<path transform="rotate(${turn})" d="${land}" fill="url(#${id}-grind)"/>`).join('') :
      parallel ? '' : `${relief}<g transform="rotate(180)">${relief}</g>
        <circle cy="${-.6*reach}" r="3.85" fill="url(#${id}-pocket)" stroke="${gold ? '#90521a' : '#2c303e'}" stroke-width=".7"/>`;
    const screwScale = four ? 1.34 : parallel ? .85 : .87;
    return `<g class="eg-${profile}" transform="translate(84 ${center})" stroke-linejoin="round">
      <defs>
        ${gradient('seat',['#10141c','#4e5260','#2e323a','#676a73','#151923','#333743'])}
        ${gradient('pocket',['#0a0d12','#34363f','#07080a'],'x2=".2" y2="1"')}
        ${gradient('face',face,'x2=".45" y2="1"')}
        ${gradient('grind',ground,'x2=".2" y2="1"')}
        ${screwFinish(id,parallel ? -41 : 100)}
      </defs>
      <path d="${contact}H74V${reach+25}H-74V${reach-10}Z" stroke="#456b86" stroke-width="1.4" fill="url(#${id}-hatch)"/>
      <path d="M0 ${reach+3}V${reach+30}" stroke="#597991" stroke-dasharray="6 3 2 3"/>
      <path d="${step ? `M-20 ${top}H20V${top+12}L30 ${top+18}` : `M${-shank} ${top}H${shank}`}
        V-7L${shank-8} 5H${8-shank}L${-shank} -7${step ? `V${top+18}L-20 ${top+12}` : ''}Z" fill="url(#${id}-seat)" stroke="#1d2128"/>
      <path d="M${-seatWidth} -10L${6-seatWidth} ${-reach+7}Q0 ${-reach-17} ${seatWidth-6} ${-reach+7}L${seatWidth} -10Z" fill="#444750" stroke="#828894" stroke-width=".8"/>
      <path d="${four ? 'M-44 -6L-36 -42H-14Q0 -70 14 -42H36L44 -6Z' :
        `M${-seatWidth} -7L-10 ${-reach+9}Q0 ${-reach-20} 10 ${-reach+9}L${seatWidth} -7Z`}" fill="url(#${id}-pocket)"/>
      <path d="${outline}" fill="url(#${id}-face)" stroke="${gold ? '#945821' : '#252a35'}" stroke-width="1.15"/>
      ${ends}
      <path d="${outline}" fill="url(#${id}-brush)" opacity="${parallel ? .9 : .36}"/>
      <g transform="scale(${screwScale})">${torx(id)}</g>
      <path d="${contact}" fill="none" stroke="#f05a1a" stroke-width="2.4"/>
      ${angle ? `<path d="M${widthAt(10)+3} ${reach-10}L44 ${reach-17}H74" fill="none" stroke="#0067ad" stroke-width="1.2"/>
        <text x="58" y="${reach-21}" font-weight="700" font-size="17" fill="#005f9e" text-anchor="middle">${angle}°</text>` : ''}
    </g>`;
  }

  // 左圖為刀尖與工件接觸，右圖是同一底形的局部剖面。僅角度取自規格，
  // 刀尖圓弧、平底和溝深按可讀性示意，禁止用使用者 W/t 推算另一個尺寸。
  function engravingSection({family, insert, holder, state = {}}) {
    const series = insert?.family || holder?.family || family;
    const raw = Number(insert?.angle_deg ?? insert?.angle ?? state.angle);
    // 尚未指定刀片時僅顯示系列示意。排除其他系列舊網址的角度，以免把 V060 畫成 90°。
    const angles = {X060:[30,45,60,90], V045:[45], V060:[45,60], W060:[60], N9MTW:[60,90], 'N9MT-W':[60,90]};
    const allowed = Object.hasOwn(angles,series) ? angles[series] : [];
    const angle = allowed.includes(raw) ? raw : null;
    const figureAngle = angle || (series === 'V045' ? 45 : 60);
    const form = insert?.form || state.form;
    const id = 'eg-profile-' + (++renderCount);
    const slope = Math.tan(figureAngle * Math.PI / 360);
    const radius = form === 'radius', eased = form === 'radius_angled';
    const base = radius ? 14 : eased ? 8 : 3;
    const half = depth => +(base + slope * (depth - (radius ? 9 : eased ? 3 : 0))).toFixed(2);
    const edge = (cx, bottom, depth) => {
      const left = cx - half(depth), right = cx + half(depth);
      const root = radius ? `L${cx-14} ${bottom-9} Q${cx-10} ${bottom} ${cx} ${bottom} T${cx+14} ${bottom-9}` :
        eased ? `L${cx-8} ${bottom-3} Q${cx-7} ${bottom} ${cx-4} ${bottom} H${cx+4} Q${cx+7} ${bottom} ${cx+8} ${bottom-3}` :
        `L${cx-3} ${bottom}H${cx+3}`;
      return `M${left} ${bottom-depth} ${root} L${right} ${bottom-depth}`;
    };
    const work = (cx, bottom, depth, x0, x1) => `
      <path d="${edge(cx,bottom,depth)}H${x1}V179H${x0}V${bottom-depth}Z"
        fill="url(#${id}-hatch)" stroke="#446a85" stroke-width="1.45"/>
      <path d="${edge(cx,bottom,depth)}" stroke="#ee5316" stroke-width="2.8" fill="none" stroke-linejoin="round"/>`;
    const a = 282 - half(68), b = 282 + half(68);
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 194" aria-hidden="true" class="eg-profile">
      <defs>
        <pattern id="${id}-hatch" width="7" height="7" patternUnits="userSpaceOnUse">
          <rect width="7" height="7" fill="#dfedfa"/>
          <path d="M-1 1L1 -1M0 7L7 0M6 8L8 6" stroke="#abcce7" fill="none" stroke-width="1"/>
        </pattern>
      </defs>
      <path d="M177 13V181" stroke="#c3dbef" stroke-dasharray="3 4"/>
      ${series === 'X060' ? x060Head(id,angle,radius,holder,insert?.grade) : engravingHead(id,series,angle,slope,holder,insert)}
      <path d="M282 62V183" stroke="#597991" stroke-width="1.15" stroke-dasharray="9 4 2 4"/>
      ${work(282,151,68,192,370)}
      <g fill="none" stroke="#0067ad">
        <path d="M${a} 79V37M${b} 79V37M375 83H401M${282+base+3} 151H401" stroke-dasharray="4 3"/>
        <path d="M${a} 46H${b} M390 83V151" stroke-width="1.8"/>
      </g>
      <g fill="#0067ad" font-size="21" font-weight="700" text-anchor="middle">
        <path d="M${a} 46l9 -4v8Z M${b} 46l-9 -4v8Z M390 83l-4 9h8Z M390 151l-4 -9h8Z"/>
        <text x="282" y="32">W</text><text x="405" y="124">t</text>
      </g>
    </svg>`;
  }

  function render(options = {}, holderOnly = false) {
    const insert = options.insert || null;
    const holder = options.holder || null;
    const state = options.state || {};
    const limits = insert?.engraving_limits_mm || insert?.limits || {};
    const dimensions = insert?.insert_dimensions_mm || insert?.dimensions || {};
    const angle = insert?.angle_deg ?? insert?.angle;
    const part = insert?.part_base || insert?.partBase || "請先選擇刀片";
    const holderPart = holder?.part_number || holder?.partNumber || holder?.id || "請先選擇刀柄";
    const form = insert?.form || "radius_angled";
    const length = holder?.length_L_mm ?? holder?.length;
    const L1 = holder?.length_L1_mm ?? holder?.L1;
    // p76的V060-04：前頭Ø6、後端Ø4；L1是台階到尾端的後段，不是前端頸長。
    const steppedShank = holderPart === "00-99619-V060-04";
    const figure = catalogFigure(insert, holder, options.family, state);
    const rearStepX = figure?.step !== undefined ? figure.x + figure.width * figure.step : 422;
    const rearTop = figure ? figure.y + figure.height * figure.shank[0] : steppedShank ? 102 : 93;
    const rearBottom = figure ? figure.y + figure.height * figure.shank[1] : steppedShank ? 135 : 144;
    const tipX = figure ? figure.x + figure.width * (figure.tip || 0) : 73;
    const tailX = figure ? figure.x + figure.width * (figure.tail ?? 1) : 656;
    const frontLabelX = figure?.front ? rearStepX - Math.min(32, figure.width * .08) : 280;
    const shank = holder?.shank_diameter;
    const shankLabel = shank && numeric(shank.value) !== null ? `Ø${format(shank.value)} ${shank.unit === "inch" ? "inch" : "mm"}` : holder?.shankLabel || "柄徑待選";
    const width = positive(state.width);
    const depth = positive(state.depth);
    const radius = dimensions.Re;
    const tolerance = insert?.Re_tolerance_mm;
    const radiusLabel = numeric(radius) === null ? "型錄未列" : `${format(radius)}${numeric(tolerance) === null ? "" : ` ± ${format(tolerance)}`} mm`;
    const seq = ++renderCount;
    const titleId = `eg-drawing-title-${seq}`;
    const descId = `eg-drawing-description-${seq}`;
    const marker = `eg-drawing-arrow-${seq}`;
    const title = insert ? `${part} 刀片與刀柄尺寸示意` : `${figure ? `${figure.family} ` : ""}雕刻刀尺寸待選`;
    const description = [
      "非比例外形與槽形示意，不進行精確寬深換算。",
      ...(figure ? [`刀柄組裝外形直接取自型錄p${figure.page}原始向量線圖。`] : []),
      width === null ? "需求線寬未指定。" : `需求線寬 ${format(width)} mm。`,
      depth === null ? "需求深度未指定。" : `需求深度 ${format(depth)} mm。`,
      insert ? `刀片 ${part}，${format(angle)}度，${formNames[form] || "依型錄"}。` : "請選擇刀片查看實際規格。",
      holder ? `刀柄 ${holderPart}，總長 ${mm(length)}，柄徑 ${shankLabel}。` : "刀柄待選。"
    ].join(" ");

    return `<svg xmlns="http://www.w3.org/2000/svg" class="engraving-dimension-drawing" ${holderOnly ? 'aria-hidden="true"' : ''} viewBox="${holderOnly ? '0 53 760 172' : '0 0 760 490'}" role="img" aria-labelledby="${titleId} ${descId}">
      <title id="${titleId}">${escapeXML(title)}</title><desc id="${descId}">${escapeXML(description)}</desc>
      <defs><marker id="${marker}" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M10 5L0 1V9Z" fill="#0067ad"/></marker></defs>
      <style>.egdraw-label{font:16px Arial,"Microsoft JhengHei",sans-serif;fill:#0c2237}.egdraw-small{font:14px Arial,"Microsoft JhengHei",sans-serif;fill:#5c7488}.egdraw-heading{font:700 17px Arial,"Microsoft JhengHei",sans-serif;fill:#0c2237}.egdraw-value{font:700 16px Arial,"Microsoft JhengHei",sans-serif;fill:#0c2237}.egdraw-dimension-text{font:16px Arial,"Microsoft JhengHei",sans-serif;fill:#0067ad}.egdraw-dimension{fill:none;stroke:#0067ad;stroke-width:1.4}.egdraw-extension{fill:none;stroke:#7a9bb2;stroke-width:1}.egdraw-tool{fill:#e7f0f7;stroke:#0c2237;stroke-width:1.7}.egdraw-axis{stroke:#7897ad;stroke-width:1;stroke-dasharray:9 5 2 5}</style>
      ${holderOnly ? "" : `${text(26, 26, figure ? "刀柄尺寸 · 型錄線圖" : "刀柄尺寸 · 外形非比例示意", "heading")}
      ${text(26, 51, holderPart, "small")}`}
      <!-- 各系列直接使用各自原圖；V060小台階柄有獨立圖檔及尺寸錨點。 -->
      ${figure ? `<image href="../Engraving/assets/${figure.file}" x="${figure.x}" y="${figure.y}" width="${figure.width}" height="${figure.height}" preserveAspectRatio="none"/>` : `
      <path d="${steppedShank ? `M73 106H136L164 93H${rearStepX}V102H650Q656 102 656 109V128Q656 135 650 135H${rearStepX}V144H164L136 131H73Z` : "M73 106H136L164 93H650Q656 93 656 100V137Q656 144 650 144H164L136 131H73Z"}" class="egdraw-tool"/>
      <path d="M165 94V144M639 ${rearTop + 1}V${rearBottom}" fill="none" stroke="#8aa5ba" stroke-width="1.3"/>
      <path d="M55 119H675" class="egdraw-axis"/>
      <path d="M77 106L97 109L94 130L74 127Z" fill="#f9b16d" stroke="#0c2237" stroke-width="1.4"/><circle cx="85" cy="118" r="4" fill="#0c2237"/>
      `}
      ${steppedShank ? `${text(frontLabelX, 79, "前頭 Ø6 mm", "dimension-text", 'text-anchor="middle"')}<path d="M${frontLabelX} 83V${figure?.front ? figure.y + figure.height * figure.front[0] : 93}" class="egdraw-extension"/>` : ""}
      ${holder ? horizontalDimension(tipX, tailX, steppedShank ? 207 : 192, `總長 ${mm(length)}`, marker) : text(365, 196, "選定刀柄後顯示實際總長", "small", 'text-anchor="middle"')}
      ${holder ? verticalDimension(tailX + 35, rearTop, rearBottom, shankLabel, marker) : ""}
      ${steppedShank && numeric(L1) !== null ? horizontalDimension(rearStepX, tailX, 178, `後段 ${mm(L1)}`, marker) : ""}
      ${holderOnly ? "" : `<path d="M26 224H733" stroke="#d6e5ef" stroke-width="1"/>
      ${text(26, 253, "工件刻槽 · 形狀示意", "heading")}
      ${engravingSection(options).replace('<svg ', '<svg x="22" y="257" width="430" height="163" ')}
      ${text(126,434,width === null ? '線寬未指定' : `需求 W ${format(width)} mm`, 'dimension-text', 'text-anchor="middle"')}
      ${text(335,434,depth === null ? '深度未指定' : `需求 t ${format(depth)} mm`, 'dimension-text', 'text-anchor="middle"')}
      ${text(509, 254, insert ? `${format(angle)}° · ${formNames[form] || "依型錄底型"}` : "刀片規格待選", "heading")}
      ${text(509, 287, part, "small")}
      ${text(509, 321, "最小刻線寬", "small")}${text(733, 321, mm(limits.Wmin), "value", 'text-anchor="end"')}
      ${text(509, 354, "最大刻線寬", "small")}${text(733, 354, mm(limits.Wmax), "value", 'text-anchor="end"')}
      ${text(509, 387, "最大雕刻深度", "small")}${text(733, 387, mm(limits.Tmax), "value", 'text-anchor="end"')}
      ${text(509, 420, "刀尖圓角 Re", "small")}${text(733, 420, radiusLabel, "value", 'text-anchor="end"')}
      ${text(26, 465, "需求尺寸與型錄規格分開顯示；示意圖不代表精確槽形或實際突出長度。", "small")}`}
    </svg>`;
  }


  // 行動版將 W、t 與刀桿尺寸移出 SVG，以可換行文字呈現。不能單從輸入值承諾精確槽形。
  function cards(options) {
    const { insert, holder, state = {} } = options;
    const amount = (symbol, value) => `<span><b>${symbol}</b> ${positive(value) === null ? '—' : mm(value)}</span>`;
    const part = insert?.part_base || insert?.partBase;
    const shank = holder?.shank_diameter;
    const form = formNames[insert?.form] || '依型錄底型';
    const holderName = holder?.part_number || holder?.partNumber || holder?.id;
    return `<button type="button" class="n9-diagram" data-diagram-zoom aria-haspopup="dialog">
      <span class="n9-diagram-heading">刻槽剖面</span>
      ${engravingSection(options)}
      <span class="n9-diagram-caption">
        <span class="eg-section-values">${amount('W',state.width)} ${amount('t',state.depth)}</span>
        <span class="eg-section-id">${part ? `${escapeXML(part)} · ${form}` : '刀片規格待選'}</span>
      </span>
    </button>
    <button type="button" class="n9-diagram mt-3" data-diagram-zoom aria-haspopup="dialog">
      <span class="n9-diagram-heading">刀柄尺寸 · 型錄線圖</span>
      ${render(options,true)}
      <span class="n9-diagram-caption">
        ${holder ? `<span class="eg-section-values">${amount('L',holder.length_L_mm ?? holder.length)}
          ${shank ? `<span>Ø${format(shank.value)} ${shank.unit === 'inch' ? 'inch' : 'mm'}</span>` : ''}
          ${holderName === '00-99619-V060-04' ? amount('L1',holder.length_L1_mm ?? holder.L1) : ''}</span>` : ''}
        <span class="eg-section-id">${escapeXML(holderName || '請先選擇刀柄')}</span>
      </span>
    </button>`;
  }

  return Object.freeze({ render, cards });
});
