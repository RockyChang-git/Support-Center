/* NC Helix 單孔運動示意：俯視維持刀具／孔徑比例，側視說明中心運動與刀尖 Z。
 * 本圖不模擬刀片刃形、刀桿干涉、孔底形狀或實際加工後的表面。
 */
const HELIX_DIAGRAMS = (() => {
  "use strict";
  const color = { blue: "#0067ad", orange: "#f05a1a", ink: "#0c2237", muted: "#5c7183", line: "#a8c4d7" };
  const finite = value => typeof value === "number" && Number.isFinite(value);
  const textNumber = value => String(Number(value.toFixed(3)));
  const coordinate = value => Number(value.toFixed(3));
  const clampProgress = value => finite(value) ? Math.max(0, Math.min(100, value)) / 100 : 0;

  function validGeometry(input) {
    return input && [input.diameter, input.dc, input.depth].every(value => finite(value) && value > 0)
      && input.diameter > input.dc;
  }

  function frame(id, title, description, body) {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 340" role="img" aria-labelledby="${id}Title ${id}Description" style="display:block;width:100%;height:auto;font-family:Arial,sans-serif">
      <title id="${id}Title">${title}</title><desc id="${id}Description">${description}</desc>
      ${body}
    </svg>`;
  }

  function placeholder(id, label) {
    return frame(id, label, "Enter a valid hole diameter, cutter diameter and depth to display the machining geometry.", `<rect x="20" y="25" width="460" height="285" rx="12" fill="#f2f8fc"/>
      <circle cx="250" cy="134" r="52" fill="none" stroke="${color.line}" stroke-width="2" stroke-dasharray="5 6"/>
      <path d="M238 134h24m-12-12v24" stroke="${color.line}" stroke-width="2"/>
      <text x="250" y="224" text-anchor="middle" font-size="16" fill="${color.muted}">Set valid geometry and Pitch.</text>`);
  }

  function definitions(id) {
    return `<defs>
      <pattern id="${id}Hatch" width="7" height="7" patternUnits="userSpaceOnUse">
        <rect width="7" height="7" fill="#e1effa"/>
        <path d="M-1 1L1 -1M0 7L7 0M6 8L8 6" stroke="#aecde6" stroke-width="1"/>
      </pattern>
      <linearGradient id="${id}Steel">
        <stop stop-color="#505965"/><stop offset=".16" stop-color="#b2b7be"/><stop offset=".33" stop-color="#fdfbf6"/>
        <stop offset=".62" stop-color="#86898b"/><stop offset=".8" stop-color="#e1e0dc"/><stop offset="1" stop-color="#656974"/>
      </linearGradient>
      <linearGradient id="${id}Edge" x2=".8" y2="1">
        <stop stop-color="#252a32"/><stop offset=".4" stop-color="#697482"/><stop offset=".72" stop-color="#39434c"/><stop offset="1" stop-color="#202833"/>
      </linearGradient>
      <linearGradient id="${id}Pocket" x1=".15" y1=".3" x2=".75" y2=".8">
        <stop stop-color="#3f4248"/><stop offset=".38" stop-color="#999b9c"/><stop offset=".58" stop-color="#f8f7f1"/><stop offset="1" stop-color="#777e85"/>
      </linearGradient>
      <marker id="${id}Arrow" viewBox="0 0 6 6" refX="3" refY="3" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M6 3L0 0v6z" fill="${color.blue}"/></marker>
    </defs>`;
  }

  function cross(x, y, stroke, size = 5) {
    return `<path d="M${coordinate(x - size)} ${coordinate(y)}h${size * 2}M${coordinate(x)} ${coordinate(y - size)}v${size * 2}" stroke="${stroke}" stroke-width="1.6"/>`;
  }

  // 原廠 NC Helix Drill Photo_image 的方形 N9MX 刀片有斷屑齒及中央螺絲。
  // 側視與俯視旁的外形圖使用同一刀頭。刃口亮線只畫在工件接觸端。
  function cutterHead(id) {
    return `<g stroke="#505764" stroke-width="1" stroke-linejoin="round">
      <path d="M3 0H97V50L91 52H7L3 48Z" fill="url(#${id}Steel)"/>
      <path d="M3 1Q42 -1 46 21L43 52H9L3 48Z" fill="url(#${id}Pocket)"/>
      <path d="M97 0Q50 2 51 26V51H89L97 43Z" fill="url(#${id}Pocket)"/>
      <path d="M52 25Q68 9 97 8V51H53Z" fill="#c4c5c5" stroke="#8c9298"/>
      <ellipse cx="48" cy="16" rx="4" ry="5" fill="#343b41" stroke="#fdfcf8"/>
      <path d="M2 39L21 40V55H0V47L3 46Z" fill="url(#${id}Edge)"/>
      <path d="M59 19H98L100 54H61Z" fill="url(#${id}Edge)" stroke="#1b1c23"/>
      <path d="M62 22H96L97 51H64Z" fill="none" stroke="#b4bbc4"/>
      <path d="M62 21L68 25L74 21L80 25L86 21L92 25L96 21M63 51L69 47L75 51L81 47L87 51L93 47L97 51"
        fill="none" stroke="#161e28" stroke-width="2"/>
      <circle cx="80" cy="36" r="10" fill="url(#${id}Pocket)" stroke="#232930" stroke-width="1.8"/>
      <path d="M80 29L82 33L86 32L84 36L86 40L82 39L80 43L78 39L74 40L76 36L74 32L78 33Z" fill="#2c333a"/>
      <path d="M0 55H21M61 55H100" stroke="${color.orange}" stroke-width="2.6"/>
    </g>`;
  }

  // 將 99321 直柄螺旋槽與 99323 螺紋刀頭分開呈現。左側外形獨立於右側等比例公轉圖。
  function cutterPortrait(id, series) {
    if (series !== "99321" && series !== "99323") return "";
    const threaded = series === "99323";
    const grooves = Array.from({length:5}, (_,i) => `<g transform="translate(0 ${45+i*20})">
      <path d="M4 0Q44 3 96 22V29Q42 9 4 7Z" fill="url(#${id}Pocket)" stroke="#646770"/>
      <path d="M5 0Q44 3 95 22" fill="none" stroke="#fcfcfb" stroke-width="1.5"/>
    </g>`).join('');
    const threads = Array.from({length:7}, (_,i) => `<path d="M32 ${i*6}l34 -4 3 4-35 5Z" fill="url(#${id}Steel)" stroke="#62636b"/>`).join('');
    return `<g transform="translate(19 ${threaded ? 78 : 36}) scale(.94)">
      ${threaded ? `<g transform="translate(0 5)">${threads}</g>
        <path d="M31 46H69V67H96V114H4V67H31Z" fill="url(#${id}Steel)" stroke="#545864"/>
        <path d="M5 70H95" stroke="white"/>
        <path d="M23 114Q67 71 78 86T54 114" fill="url(#${id}Pocket)" stroke="#787a7e"/>` :
        `<path d="M8 0H92V4L96 9V153H4V9L8 4Z" fill="url(#${id}Steel)" stroke="#656977"/>
        <path d="M5 9H95" stroke="#636671"/>${grooves}`}
      <g transform="translate(0 ${threaded ? 114 : 153})">${cutterHead(id)}</g>
    </g>
    <text x="66" y="260" font-size="17" font-weight="bold" text-anchor="middle" fill="${color.ink}">${series}</text>
    <path d="M125 36V263" stroke="#bed2e1" stroke-dasharray="4 4"/>`;
  }

  function renderTop(input) {
    const id = "helixTop";
    if (!validGeometry(input)) return placeholder(id, "Helical milling top view");
    const { diameter, dc } = input;
    const progress = clampProgress(input.progress);
    const turns = finite(input.turns) && input.turns > 0 ? input.turns : 1;
    // SVG 的 Y 軸朝下，使用負角度讓俯視刀具中心依逆時針方向公轉。
    const angle = -Math.PI * 2 * ((turns * progress) % 1);
    const cx = 250, cy = 145, holeRadius = 90;
    const radius = (diameter - dc) / 2, cutterRatio = dc / diameter;
    const orbitRadius = holeRadius * (1 - cutterRatio), cutterRadius = holeRadius * cutterRatio;
    const tx = cx + Math.cos(angle) * orbitRadius, ty = cy + Math.sin(angle) * orbitRadius;
    // 只示意刀具中心公轉；刃口符號保持固定，不把公轉速度冒充主軸自轉。
    const cutterRotation = 0;
    const rightOrbit = cx + orbitRadius;
    return frame(id, "Counterclockwise helical milling top view", `Hole diameter ${textNumber(diameter)} mm. Cutter diameter ${textNumber(dc)} mm. The cutter center follows a counterclockwise circular path with radius ${textNumber(radius)} mm.`, `${definitions(id)}
      ${cutterPortrait(id,input.series)}
      <path d="M140 145a110 110 0 1 0 220 0a110 110 0 1 0-220 0M160 145a90 90 0 1 1 180 0a90 90 0 1 1-180 0" fill="url(#${id}Hatch)" fill-rule="evenodd" stroke="${color.line}"/>
      <circle cx="${cx}" cy="${cy}" r="${holeRadius}" fill="#f7fcff" stroke="${color.blue}" stroke-width="1.5"/>
      <path d="M160 55V25m180 30V25M160 29H340" fill="none" stroke="${color.blue}" stroke-width="1" marker-start="none"/>
      <path d="M160 29H340" stroke="${color.blue}" marker-start="url(#${id}Arrow)" marker-end="url(#${id}Arrow)"/>
      <text x="250" y="18" text-anchor="middle" font-size="16" fill="${color.ink}">Hole Ø${textNumber(diameter)} mm</text>
      <path d="M${cx} 47v196M152 ${cy}h196" stroke="${color.line}" stroke-dasharray="3 5" stroke-width="1"/>
      <path d="M365 112A120 120 0 0 0 321 48" fill="none" stroke="${color.blue}" stroke-width="2.3" marker-end="url(#${id}Arrow)"/>
      <g transform="translate(${coordinate(tx)} ${coordinate(ty)}) rotate(${coordinate(cutterRotation)})">
        <circle r="${coordinate(cutterRadius)}" fill="url(#${id}Steel)" stroke="#466782" stroke-width="1.8"/>
        <g transform="scale(${coordinate(cutterRadius / 100)})">
          ${[0,180].map(a => `<g transform="rotate(${a})">
            <path d="M-99 -10Q-87 -68 -24 -95Q4 -80 20 -55Q-9 -15 -34 -7Z" fill="url(#${id}Pocket)" stroke="#59656f" stroke-width="2"/>
            <path d="M-99 -8L-37 -16L-35 10L-96 21Z" fill="url(#${id}Edge)" stroke="#222f3a" stroke-width="2"/>
            <path d="M-98 -7L-93 -1L-81 -9L-72 -3L-59 -10L-51 -6L-38 -15" stroke="#dbe4ec" stroke-width="2.2" fill="none"/>
            <circle cx="-29" cy="-44" r="9" fill="#27303a" stroke="#e7edf1" stroke-width="2"/>
          </g>`).join('')}
        </g>
      </g>
      <circle cx="${cx}" cy="${cy}" r="${coordinate(orbitRadius)}" fill="none" stroke="${color.blue}" stroke-width="1.8" stroke-dasharray="5 5"/>
      <path transform="translate(${cx} ${cy}) rotate(${coordinate(angle * 180 / Math.PI)})" d="M89.12 -12.53A90 90 0 0 1 89.12 12.53" stroke="${color.orange}" stroke-width="3.4" stroke-linecap="round" fill="none"/>
      ${cross(cx, cy, color.blue)}${cross(tx, ty, color.orange)}
      <path d="M${cx} 241v26M${coordinate(rightOrbit)} ${cy}v122" stroke="${color.line}" stroke-dasharray="3 4"/>
      <path d="M${cx} 263H${coordinate(rightOrbit)}" stroke="${color.blue}" stroke-width="1.2" marker-start="url(#${id}Arrow)" marker-end="url(#${id}Arrow)"/>
      <text x="250" y="289" text-anchor="middle" font-size="17" font-weight="700" fill="${color.blue}">Center orbit R ${textNumber(radius)} mm</text>
      <circle cx="98" cy="317" r="5" fill="none" stroke="${color.orange}" stroke-width="2"/>
      <text x="111" y="322" font-size="15" fill="#b54412">Cutter ØDc ${textNumber(dc)} mm</text>
      <path d="M306 317h22" stroke="${color.blue}" stroke-width="1.6" stroke-dasharray="4 3"/>
      <text x="336" y="322" font-size="15" fill="${color.muted}">Center path</text>`);
  }

  function renderSection(input) {
    const id = "helixSection";
    if (!validGeometry(input) || !finite(input.actualPitch) || input.actualPitch <= 0 || !finite(input.turns) || input.turns <= 0) return placeholder(id, "Helical milling side view");
    const { diameter, dc, depth, actualPitch, turns } = input;
    const progress = clampProgress(input.progress);
    const cx = 230, surface = 76, target = 245;
    const orbitRadius = 85 * (1 - dc / diameter);
    const toolWidth = 170 * (dc / diameter), shownTurns = Math.min(turns, 20);
    // 圈數多時僅畫代表性投影，避免線條密成色塊；實際 P 與圈數仍用真值標示。
    const drawPath = end => {
      const count = Math.max(2, Math.ceil(shownTurns * 48 * end));
      return Array.from({ length: count + 1 }, (_, index) => {
        const t = end * index / count;
        return `${index ? "L" : "M"}${coordinate(cx + Math.cos(Math.PI * 2 * shownTurns * t) * orbitRadius)} ${coordinate(surface + (target - surface) * t)}`;
      }).join(" ");
    };
    const tx = cx + Math.cos(Math.PI * 2 * shownTurns * progress) * orbitRadius;
    const tip = surface + (target - surface) * progress;
    const left = tx - toolWidth / 2;
    const p = textNumber(actualPitch), currentZ = textNumber(-depth * progress);
    return frame(id, "Helical milling side view", `Illustrative projection of the cutter-center helix. Total depth ${textNumber(depth)} mm, ${textNumber(turns)} orbits, actual descent ${p} mm per orbit. Tool-tip position Z ${currentZ} mm. Holder reach and the finished hole bottom are not represented.`, `${definitions(id)}
      <text x="38" y="24" font-size="15" fill="${color.muted}">Side projection · motion schematic</text>
      <text x="462" y="24" text-anchor="end" font-size="16" font-weight="700" fill="${color.blue}">P ${p} mm / orbit</text>
      <path d="M38 ${surface}h107v194H38zM315 ${surface}h100v194H315z" fill="url(#${id}Hatch)" stroke="${color.line}"/>
      <path d="M145 ${surface}V270M315 ${surface}V270" stroke="${color.blue}" stroke-width="1.5"/>
      <path d="M38 ${surface}H415" stroke="${color.line}" stroke-dasharray="4 4"/>
      <text x="16" y="65" font-size="14" fill="${color.muted}">Work surface · Z0</text>
      <path d="M${cx} 85V270" stroke="${color.line}" stroke-dasharray="4 5"/>
      <path d="${drawPath(1)}" fill="none" stroke="#bad2e3" stroke-width="1.7"/>
      ${progress > 0 ? `<path d="${drawPath(progress)}" fill="none" stroke="${color.blue}" stroke-width="2"/>` : ""}
      <g transform="translate(${coordinate(left)} ${coordinate(tip - 45)}) scale(${coordinate(toolWidth / 100)} ${45/55})">
        ${cutterHead(id)}
      </g>
      ${cross(tx, tip, color.orange, 4)}
      <path d="M321 ${target}h121M420 ${surface}h22M435 ${surface}V${target}" fill="none" stroke="${color.blue}" stroke-width="1.1"/>
      <path d="M435 ${surface}V${target}" stroke="${color.blue}" marker-start="url(#${id}Arrow)" marker-end="url(#${id}Arrow)"/>
      <text x="457" y="${coordinate((surface + target) / 2)}" text-anchor="middle" transform="rotate(-90 457 ${coordinate((surface + target) / 2)})" font-size="16" fill="${color.blue}">L ${textNumber(depth)} mm</text>
      <path d="M145 ${target}H415" stroke="${color.line}" stroke-dasharray="4 5"/>
      <text x="230" y="294" text-anchor="middle" font-size="17" font-weight="700" fill="#b54412">Tool-tip Z ${currentZ} mm</text>
      <text x="230" y="320" text-anchor="middle" font-size="14" fill="${color.muted}">${turns > 20 ? `20 coils shown · actual ${textNumber(turns)} orbits · holder not shown` : `${textNumber(turns)} orbits · holder and bottom geometry not shown`}</text>`);
  }

  return { renderTop, renderSection };
})();

if (typeof module !== "undefined") module.exports = HELIX_DIAGRAMS;
