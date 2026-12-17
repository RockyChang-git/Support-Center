/* 取自 Nine9 原廠 CAD Drawings 的 STEP 旋轉包絡。網頁僅按需載入當前料號的本機網格。 */
(() => {
  'use strict';
  const files = new Map([
    ['99321-010-1320',219], ['99321-012-1525',220], ['99321-016-2030',221],
    ['99321-020-2540',222], ['99321-025-3050',223], ['99321-025-4265',224],
    ['99323-010-1320',225], ['99323-012-1525',226], ['99323-016-2030',227],
    ['99323-020-2540',228], ['99323-025-3050',229]
  ]);
  const base = new URL('models/', document.currentScript.src);
  const cache = new Map();
  const key = part => String(part || '').replace(/^00-/, '');
  window.helixCADLink = part => {
    const id = files.get(key(part));
    return id ? 'https://nine9.jic-tools.com.tw/download.php?func=dl&d_id=' + id : null;
  };

  // 展開 N9C1 索引，統一成工作區 WebGL 既有的 XYZ、法線 XYZ 及材質排列。
  function decode(bytes) {
    if (bytes.byteLength < 12) return null;
    const header = new DataView(bytes);
    const count = header.getUint32(4, true);
    const length = header.getUint32(8, true);
    if (header.getUint32(0) !== 0x4e394331 || !count || count > 65535 ||
        !length || length > 300000 || length % 3 || bytes.byteLength !== 12 + count*20 + length*2) return null;
    const xyz = new Float32Array(bytes, 12, count * 3);
    const attr = new Int16Array(bytes, 12 + count * 12, count * 4);
    const index = new Uint16Array(bytes, 12 + count * 20, length);
    const result = new Float32Array(length * 7);
    for (let i = 0; i < length; i++) {
      const id = index[i];
      if (id >= count) return null;
      const a = id * 3, b = id * 4, k = i * 7;
      result[k] = xyz[a];
      result[k+1] = xyz[a+1];
      result[k+2] = xyz[a+2];
      result[k+3] = attr[b] / 32767;
      result[k+4] = attr[b+1] / 32767;
      result[k+5] = attr[b+2] / 32767;
      result[k+6] = attr[b+3];
    }
    return result;
  }

  // 重複調整參數時共用下載與解碼工作。失敗不快取，讓下次切換時可重試。
  window.loadHelixCAD = async part => {
    const id = key(part);
    if (!files.has(id)) return null;
    if (!cache.has(id)) {
      const request = fetch(new URL(id + '.bin', base))
        .then(response => response.ok ? response.arrayBuffer() : null)
        .then(bytes => bytes && decode(bytes))
        .catch(() => null);
      if (cache.size >= 3) cache.delete(cache.keys().next().value);
      cache.set(id, request);
      const mesh = await request;
      if (!mesh && cache.get(id) === request) cache.delete(id);
      return mesh;
    }
    return cache.get(id);
  };
})();
