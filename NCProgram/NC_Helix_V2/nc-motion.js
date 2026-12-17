/* 將本頁單一工序交給 CNC GCode Tools。保留原始行號，座標以孔心和工件表面為基準。 */
window.HelixMotion = (() => {
  'use strict';
  // 上游每圈至多細分 64 段。過大的預覽交由簡圖處理，勿截斷程式。
  const maxTurns = 256;
  const mm = n => n.toFixed(3);
  const command = line => line.split('(', 1)[0].trim();

  // 未輸出時只預覽當前工序，沿用 NC 產生器的座標精度及平均分圈結果。
  // 此陣列僅供繪圖，不寫回程式、不加入換刀碼或套用機台補償。
  function draft(g, x, y, surface, safe, feed) {
    const f = feed > 0 ? ' F' + feed.toFixed(1) : '';
    const arc = 'G03 I' + mm(-g.radius);
    const lines = [
      'G00 Z' + mm(surface + 2),
      'G01 X' + mm(x + g.radius) + ' Z' + mm(surface) + f
    ];
    for (let i = 1; i <= g.turns; i++) {
      const z = surface - (i === g.turns ? g.depth : i * g.actualPitch);
      lines.push(arc + ' Z' + mm(z) + f);
    }
    lines.push(arc + f, 'G01 X' + mm(x) + ' Y' + mm(y) + f, 'G00 Z' + mm(safe));
    return lines;
  }

  // 同一檔案可追加多次。僅連動最後一次產生的工序，避免更改參數後對到舊刀路。
  function locate(lines, preview, mode, pass, g, x, y, toolNumber) {
    const label = mode === 'Mode2' ? mode + '_Step' + pass : mode;
    const start = lines.lastIndexOf('(--- ' + label + ' ---)');
    if (start < 0) return -1;
    const end = lines.indexOf('(=== End ===)', start);
    if (end < 0 || end !== lines.lastIndexOf('(=== End ===)')) return -1;
    const head = lines.lastIndexOf('(=== NC Helix Drill / ' + mode + ' ===)', start);
    if (head < 0 || !lines[head + 2]?.startsWith('(Tool Dc=' + mm(g.dc) + ' mm,')) return -1;
    if (g.series && !lines[head + 1]?.startsWith('(PartNo: 00-' + g.series + '-')) return -1;
    if (!lines[head + 3]?.trim().endsWith(' G00 X' + mm(x) + ' Y' + mm(y))) return -1;
    if (Number(lines[head + 4]?.match(/^G43 H(\d+) /)?.[1]) !== Number(toolNumber)) return -1;
    const first = start + 2;
    if (first + preview.length > end) return -1;
    return preview.every((line, i) => command(lines[first + i]) === line) ? first : -1;
  }

  function build({ geometry:g, code='', x=0, y=0, surface=0, safe=20, feed=0,
                   mode='Mode1', pass=1, toolNumber=99 }) {
    if (typeof GCodeParser === 'undefined' || !g || !Number.isInteger(g.turns) ||
        g.turns < 1 || g.turns > maxTurns || !(g.radius >= 0.0005 && g.depth > 0) ||
        ![g.radius, g.depth, g.actualPitch, g.dc, x, y, surface, safe].every(Number.isFinite)) return null;
    const preview = draft(g, x, y, surface, safe, Number(feed));
    const output = code ? code.split(/\r?\n/) : [];
    const matched = output.length ? locate(output, preview, mode, pass, g, x, y, toolNumber) : -1;
    const fromCode = matched >= 0;
    const first = fromCode ? matched : 1;
    const lines = fromCode ? output : ['G00 X' + mm(x) + ' Y' + mm(y), ...preview];
    const parser = new GCodeParser();
    parser.toolNumber = parser.currentTool = Number(toolNumber);
    // 上游解析器預設 G17/G21/G90。把共同原點平移一次，避免重複平移圓弧共用的端點。
    parser.g92 = { x:-Number(mm(x)), y:-Number(mm(y)), z:-Number(mm(surface)) };
    if (!fromCode) parser.parseLine(lines[0], 0);
    parser.parseLine(lines[first].trim(), first);
    parser.segments.length = 0; // 從已定位的 Z+2 開始，省略未指定起點的空移。

    // 每圈用一個時間單位插值。另分配兩個單位給進刀、清底、回中心與退刀。
    // 這是視覺播放時間，不變更 NC 進給和加工時間。
    const segments = parser.segments;
    const total = g.turns + 2;
    const starts = new Map();
    let elapsed = 0;
    for (let i = 1; i < preview.length; i++) {
      const lineNum = first + i;
      const begin = segments.length;
      parser.parseLine(lines[lineNum].trim(), lineNum);
      const count = segments.length - begin;
      if (!count) continue;
      const [phase, weight] = i === 1 ? ['enter', 0.4] :
        i <= g.turns + 1 ? ['helix', 1] : i === g.turns + 2 ? ['finish', 1] :
        i === g.turns + 3 ? ['center', 0.25] : ['retract', 0.35];
      starts.set(lineNum, elapsed / total);
      for (let j = 0; j < count; j++) {
        const seg = segments[begin + j];
        seg.phase = phase;
        seg.t0 = (elapsed + weight * j / count) / total;
        seg.t1 = (elapsed + weight * (j + 1) / count) / total;
      }
      elapsed += weight;
    }
    if (!segments.length) return null;
    segments[segments.length - 1].t1 = 1;

    // 隨機跳轉或逐幀播放共用二分搜尋，並傳回去料引擎所需的段號及段內比例。
    function sample(t) {
      t = Math.max(0, Math.min(1, t));
      let lo = 0, hi = segments.length - 1;
      while (lo < hi) {
        const mid = (lo + hi) >>> 1;
        if (segments[mid].t1 <= t) lo = mid + 1;
        else hi = mid;
      }
      const { start, end, t0, t1, phase, lineNum } = segments[lo];
      const u = (t - t0) / (t1 - t0);
      return {
        x:start.x + (end.x - start.x) * u,
        y:start.y + (end.y - start.y) * u,
        z:start.z + (end.z - start.z) * u,
        index:lo, u, lineNum, phase
      };
    }
    const progressAt = lineNum => starts.get(lineNum) ?? null;
    return { segments, sample, lines, fromCode, progressAt, toolNumber:parser.toolNumber };
  }
  return Object.freeze({ build, maxTurns });
})();
