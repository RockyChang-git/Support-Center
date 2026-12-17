/* 精密加工剖面的共用材質。尺寸與輪廓由各工具供應，這裡不重新計算刀具幾何。 */
(() => {
  "use strict";
  function defs(key, hatch, marker, arrowSize = 8) {
    return `<defs>
      <linearGradient id="${key}-steel">
        <stop stop-color="#516f87"/><stop offset=".12" stop-color="#94b0c7"/>
        <stop offset=".25" stop-color="#e0edf7"/><stop offset=".43" stop-color="#f9fcff"/>
        <stop offset=".58" stop-color="#c7dcea"/><stop offset=".81" stop-color="#89a6bd"/>
        <stop offset="1" stop-color="#47657c"/>
      </linearGradient>
      <linearGradient id="${key}-bevel" x1="0" y1="0" x2="0" y2="1">
        <stop stop-color="#ffffff" stop-opacity=".35"/><stop offset=".1" stop-color="#ffffff" stop-opacity=".04"/>
        <stop offset=".64" stop-color="#284a63" stop-opacity=".05"/><stop offset="1" stop-color="#35536a" stop-opacity=".34"/>
      </linearGradient>
      <pattern id="${hatch}" width="9" height="9" patternUnits="userSpaceOnUse">
        <rect width="9" height="9" fill="#e1effa"/>
        <path d="M-1 1L1 -1M0 9L9 0M8 10L10 8" fill="none" stroke="#aecde6" stroke-width="1.05"/>
      </pattern>
      <marker id="${marker}" viewBox="0 0 10 10" refX="9.5" refY="5" markerUnits="userSpaceOnUse" markerWidth="${arrowSize}" markerHeight="${arrowSize}" orient="auto-start-reverse">
        <path d="M0 0L10 5L0 10L2 5Z" fill="#0067ad"/>
      </marker>
    </defs>`;
  }

  function workpiece(hatch, path) {
    return `<path class="ps-work" d="${path}" fill="url(#${hatch})" stroke="#416988" stroke-width="1.6" stroke-linejoin="round"/>`;
  }

  // 虛線只表示名義剖面或偏置刀片的包絡，不能視為已知的實體刀具外形。
  function steel(key, path, nominal = false) {
    return `<g class="ps-metal" stroke-linejoin="round"${nominal ? ' opacity=".75"' : ''}>
      <path d="${path}" fill="url(#${key}-steel)"/>
      <path d="${path}" fill="url(#${key}-bevel)" stroke="#3a5973" stroke-width="1.65"${nominal ? ' stroke-dasharray="7 4"' : ''}/>
    </g>`;
  }
  function edge(path, dashed = false) {
    return `<g class="ps-contact" stroke-linejoin="round" fill="none"${dashed?' stroke-dasharray="8 5"':''}>
      <path d="${path}" stroke="#a93a0a" stroke-width="5"/>
      <path d="${path}" stroke="#f05a1a" stroke-width="3.7"/>
      <path d="${path}" stroke="#ffc181" stroke-width="1"/>
    </g>`;
  }
  function point(x,y) {
    return `<circle cx="${x}" cy="${y}" r="6" stroke="#fff" stroke-width="2" fill="#e75010"/>
      <circle cx="${x}" cy="${y}" r="2" fill="#fff"/>`;
  }
  // 組裝外觀參照 Nine9 圖庫中「ACE 刀具+工件_02」、「Micro Spot workpiece-1」、
  // 「NC Spot Drill Photo A4_image」、「i-Center_Dry」及點鑽型錄 p.15。
  // 在負 Y 軸保留獨立側視圖，原始剖面與標註座標不平移，兩者不共用比例尺。
  function box(height, withTool = true, width = 720) {
    const overhead = withTool ? Math.ceil(176 * width / 720) : 0;
    return `0 ${ -overhead } ${width} ${height + overhead}`;
  }
  if (typeof document !== "undefined") {
    document.addEventListener("DOMContentLoaded", () => window.NINE9_I18N?.register({
      "Assembly view · not to scale": ["組裝示意圖・非等比例", "組立図・縮尺なし"]
    }), { once: true });
  }

  const steelBody = ["#475662","#c4d0d7","#f4f8fa","#a2b4c0","#70818e","#45525e","#a2b1ba"];
  const blackBody = ["#0a1017","#79808d","#3e4651","#222b36","#1a202b","#0e1116","#394550"];
  const copper = ["#8d4b2c","#de956b","#ffd0a5","#c97743","#fab079","#b76e43"];
  const gold = ["#734118","#e6a646","#fff1ab","#bd7827","#ffcf72","#b47525"];
  const inset = ["#152332","#435468","#7e8d9d","#27333e","#111b22"];

  // 同一刀具的兩端在局部座標繪製，再繞刀片中心旋轉，避免左右刃形偏差。
  function assembly(key, kind, model, angle, form) {
    const center = kind === "center", micro = kind === "micro", ace = kind === "ace", wsp = kind === "wsp";
    const family = { ace:"ACE Spot Drill", micro:"Micro Spot Drill", center:"i-Center", nc:"NC Spot Drill", wsp:"NC Spot Drill" }[kind];
    const code = String(model || "").replace(/[&<>"']/g, token => ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"}[token]));
    const spec = center ? ({ A:"A", AB:"A+B", R:"R", ANSI:"ANSI" }[form] || "") :
      wsp ? "WSP" : Number.isFinite(angle) ? angle+"°" : "";
    const id = name => key + "-assy-" + name;
    const ref = name => `url(#${id(name)})`;
    const gradient = (name, tones, axis = 'x2="0" y2="1"') => `<linearGradient id="${id(name)}" ${axis}>${tones.map((tone,i) => `<stop offset="${i/(tones.length-1)}" stop-color="${tone}"/>`).join("")}</linearGradient>`;
    const blade = ace || center ? copper : micro || wsp ? ["#2d3441","#475160","#99a1aa","#525c69","#323943"] : gold;
    const metal = ace || center || micro ? steelBody : blackBody;
    const shaft = (length, r, tone = "body") => `<path d="M2 ${4-r}Q2 ${-r} 9 ${-r}H${length}V${r}H9Q2 ${r} 2 ${r-4}Z" fill="${ref(tone)}" stroke="#394758" stroke-width="1"/>
      <path d="M8 ${5-r}H${length}" stroke="white" opacity=".5"/>
      <path d="M8 ${1-r}V${r-1}" stroke="#f0f6fb" stroke-width="1.6" opacity=".45"/>`;
    const face = path => `<path d="${path}" fill="${ref("blade")}" stroke="#442f21" stroke-width="1.55"/>
      <path d="${path}" fill="${ref("grain")}" stroke="#fff4dc" stroke-width="1" opacity=".56"/>`;
    const screw = (x, radius) => `<g class="ps-torx" transform="translate(${x},0) scale(${radius/20})">
      <circle r="21.5" fill="#0c1724" opacity=".7"/>
      <circle r="19.8" fill="${ref("screw")}" stroke="#4f5963" stroke-width="1"/>
      <circle r="17.9" stroke="#f3faff" opacity=".52" fill="none"/>
      <path d="M-3 -11Q0 -17 3 -11Q5 -7 10 -8Q15 -8 13 -3Q9 0 13 3Q15 8 10 8Q5 7 3 11Q0 17 -3 11Q-5 7 -10 8Q-15 8 -13 3Q-9 0 -13 -3Q-15 -8 -10 -8Q-5 -7 -3 -11Z" fill="${ref("socket")}" stroke="#273243" stroke-width="1.3"/>
      <path d="M-10 4Q-4 4 -2 10L2 10Q5 4 10 4" fill="none" stroke="#cfdae2" opacity=".41"/>
    </g>`;
    const pair = (x, shape) => `<g transform="translate(${x},0)">${shape}<g transform="rotate(180)">${shape}</g></g>`;
    let tool;
    if (ace) {
      // SI 系列的紅銅雙端刃、腰部內凹、縱列雙螺絲。角度只改示意端刃，不改計算。
      const start = +(87 - 33 / Math.tan((angle || 90) * Math.PI / 360)).toFixed(2);
      const profile = `M-87 -2L-${start} -35H-15Q0 -21 15 -35H${start}L87 -2V2L${start} 35H15Q0 21 -15 35H-${start}L-87 2Z`;
      tool = `${shaft(160,42)}
        <path d="M136 -42L146 -52H268L283 -37V37L268 52H146L136 42Z" fill="${ref("body")}" stroke="#415568"/>
        <path d="M148 -52V52M151 -51V51" stroke="#fff" opacity=".48"/>
        <path d="M281 -37H186Q160 -31 160 0T186 37H281L273 29V-29Z" fill="${ref("socket")}"/>
        <g transform="translate(259,0)">${face(profile)}</g>
        ${pair(259, `<path d="M87 -2L${start} -35L${start-6} -35L69 -7L87 2Z" fill="${ref("lip")}"/>
          <path d="M85 0L${start} 34M15 -34Q0 -20 -15 -34" stroke="#ffebcd" stroke-width="1.6" fill="none"/>
          <path d="M83 0Q${start} -12 ${start-8} -34" fill="none" stroke="#fff6d8" stroke-width=".9"/>`)}
        ${screw(226,12.5)}${screw(292,12.5)}`;
    } else if (micro) {
      // X060 微小點鑽的扁平刃端與兩側磨刃線；NC 90° 的四方刀片不可套用於此。
      const wing = ({90:17, 120:31, 142:42}[angle] || 17);
      const flat = String(model).includes("W020") ? 3.8 : 1.9;
      const neck = +(63 - (wing - flat) / Math.tan((angle || 90) * Math.PI / 360)).toFixed(2);
      const profile = `M-63 -${flat}L-${neck} -${wing}L-12 -45H12L${neck} -${wing}L63 -${flat}V${flat}L${neck} ${wing}L12 45H-12L-${neck} ${wing}L-63 ${flat}Z`;
      tool = `${shaft(150,51)}
        <path d="M115 -51H267L280 -38V38L267 51H115Z" fill="${ref("gold")}"/>
        <path d="M115 -51H165V51H115Z" fill="${ref("join")}"/>
        <path d="M278 -43L196 -30Q173 -23 173 0T196 30L278 43L230 0Z" fill="#885421"/>
        <path d="M260 -36L226 -15H199Q184 -14 184 0T199 15H226L260 36Z" fill="${ref("socket")}"/>
        <g transform="translate(277,0)">${face(profile)}</g>
        ${pair(277, `<path d="M${neck} -${wing}L63 -${flat}V${flat}L${neck} ${wing}Z" fill="${ref("screw")}" opacity=".76"/>
          <path d="M${neck} -${wing}L${neck} ${wing}" fill="none" stroke="#222833" stroke-width="1.6"/>
          <path d="M13 -44L5 -22H0L5 -44ZM-13 -44L-5 -22L-2 -22L-7 -44Z" fill="#ffffff" opacity=".3"/>`)}
        <circle cx="243" cy="0" r="2.2" fill="#152333" stroke="#a3aeba"/>
        ${screw(277,24)}`;
    } else if (center) {
      // 開槽座內保留另一端導鑽。R 為曲面，A+B 另有外保護錐。
      const taper = form === "AB" ? "L51 -25L61 -10" : form === "R" ? "Q51 -14 63 -10" : "L62 -10";
      const returnTaper = form === "AB" ? "L51 25L45 35" : form === "R" ? "Q51 14 45 35" : "L45 35";
      const nose = `H45${taper}H87L95 0L87 10H62${returnTaper}H14`;
      // 絕對座標同時反轉 X、Y，保留整片刀面連續的反光。
      const opposite = nose.replace(/-?\d+/g, n => String(-Number(n)));
      const profile = `M14 -35${nose}Q0 21 -14 35${opposite}Q0 -21 14 -35Z`;
      tool = `${shaft(282,60)}
        <path d="M82 -60H220Q247 -60 258 -48L279 -34H167Q141 -29 141 0L116 19Q79 -8 82 -60Z" fill="${ref("screw")}"/>
        <path d="M119 -46Q99 -31 119 -21H133V-46Z" fill="${ref("socket")}" stroke="#e3edf4"/>
        <path d="M277 -37H188Q131 -20 131 0T188 37H277Z" stroke="#f6fafc" stroke-width="2" fill="${ref("socket")}"/>
        <g transform="translate(251,0)">${face(profile)}</g>
        ${pair(251, `
          <path d="M0 -29Q8 -29 14 -35M45 -35${taper}H87L95 0" stroke="#fff3d5" stroke-width="1.8" fill="none"/>
          <path d="M95 0L87 10H62${returnTaper}L58 3H87Z" fill="${ref("lip")}"/>
          <path d="M39 34L57 2H91" fill="none" stroke="#fff" opacity=".75"/>`)}
        <circle cx="222" r="2.4" fill="#ffe7ce"/>
        ${screw(251,15)}`;
    } else {
      // 99616 黑色台階桿、銑平刀座。WSP 末端有短的 145° 淺刃；一般款依刀片族區分。
      const v = /^V9MT|P60/.test(code), wide = /^V142/.test(code), triangle = /^N9MT2204/.test(code);
      const x = v ? 280 : 290;
      const profile = wsp ? "M-55 -2L-49.5 -18L-16 -51L0 -55L16 -51L49.5 -18L55 -2V2L49.5 18L16 51L0 55L-16 51L-49.5 18L-55 2Z" :
        wide ? "M-35 0L-15 -58H15L35 0L15 58H-15Z" :
        triangle ? "M-32 -58L57 -6Q67 0 57 6L-32 58Q-40 62 -40 52V-52Q-40 -62 -32 -58Z" :
        v ? "M-64 -2L-3 -38Q0 -40 3 -38L64 -2V2L3 38Q0 40 -3 38L-64 2Z" :
        "M-54 -4L-4 -54Q0 -58 4 -54L54 -4Q58 0 54 4L4 54Q0 58 -4 54L-54 4Q-58 0 -54 -4Z";
      tool = `${shaft(190,60,"body")}
        <path d="M167 -60H188L197 -52H285L310 -26V26L285 52H197L188 60H167Z" fill="${ref("body")}" stroke="#182331"/>
        <path d="M158 -60V60M185 -60V60" stroke="#090e17" stroke-width="5"/>
        <path d="M162 -59V59M189 -58V58" stroke="#8897a5" stroke-width="1.5"/>
        <path d="M190 -15Q204 -45 258 -50L292 -43V43L258 50Q209 46 190 -15Z" fill="${ref("socket")}"/>
        <path d="M205 0Q205 -53 259 -50H288L315 0L288 50H259Q205 48 205 0Z" fill="#48505c" stroke="#647281"/>
        <circle cx="232" r="8" fill="#0e151e"/>
        <g transform="translate(${x},0)">
          ${face(profile)}
          <path d="${profile}" transform="scale(.88)" stroke="${ref("lip")}" stroke-width="7" fill="none"/>
          <path d="${profile}" transform="scale(.95)" stroke="#fff3c8" stroke-width="1.1" opacity=".68" fill="none"/>
          <circle cx="0" cy="31" r="2.4" fill="#2b3033" stroke="#f6ebe0" stroke-width=".7"/>
        </g>
        ${screw(x, wsp ? 23 : 20)}`;
    }

    return `<g class="ps-assembly" data-head="${kind}" transform="scale(${center ? 420/720 : 1})" stroke-linejoin="round">
      <defs>
        ${gradient("body", metal)}
        ${gradient("blade", blade, 'x2=".38" y2="1"')}
        ${gradient("socket", inset)}
        ${gradient("screw", ["#394450","#bccddd","#f4f7fc","#778590","#485665","#d9e6ed"], 'x2=".62" y2=".74"')}
        ${gradient("lip", wsp ? steelBody : ["#834319","#f9c382","#ffebaf","#b36329","#fff6bc","#e39b52"], 'x2=".4" y2="1"')}
        ${micro ? gradient("gold", gold) + `<linearGradient id="${id("join")}"><stop stop-color="#9aaebb"/><stop offset="1" stop-color="#cddbe6" stop-opacity="0"/></linearGradient>` : ""}
        <pattern id="${id("grain")}" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(-32)">
          <path d="M0 0H3" stroke="#fff" stroke-opacity=".29" stroke-width=".8"/>
        </pattern>
      </defs>
      <rect x="8" y="-169" width="704" height="158" rx="12" fill="#eaf4fc"/>
      <g transform="translate(30 -90)" aria-hidden="true">${tool}</g>
      <g fill="#0c2237" font-family="Arial, sans-serif" font-size="23" font-weight="700">
        <text x="408" y="-116">${family} · ${spec}</text>
        <text x="408" y="-81" font-size="${code.length > 23 ? 16 : 19}" fill="#005d9d">${code}</text>
        <text x="408" y="-43" font-weight="400" font-size="17" fill="#3f5e79">Assembly view · not to scale</text>
      </g>
    </g>`;
  }
  const artwork = Object.freeze({defs, workpiece, steel, edge, point, box, assembly});
  if (typeof module !== "undefined" && module.exports) module.exports = artwork;
  else window.Nine9Section = artwork;
})();
