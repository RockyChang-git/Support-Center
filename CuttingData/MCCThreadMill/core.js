/* 選型僅查詢 Quick Pick 明確列出的配對；不由螺距、刀徑或其他牙規外推。
 * 原廠 MCC Threading Mill.xlsx 的 34 筆刀片逐一對應兩個尾碼。
 * 刀座與訂購碼另按 2025–2026 主型錄 p.95，依序為 -32 / -00。
 * 另八款專用刀片只有表列直徑與牌號，不能從料號猜刀座或有效刃數。 */
const MCC_THREAD_INSERTS = new Map([
  ["R06005-05006", 5, "CR05", "01R2101", "01R2102"],
  ["R06005-05010", 5, "CR05", "01R2103", "01R2104"],
  ["R06007-06810", 6.8, "CR07", "01R2301", "01R2302"],
  ["R06010-08510", 8.5, "CR10", "01R2601", "01R2602"],
  ["R06010-10010", 10, "CR10", "01R2603", "01R2604"],
  ["R05507-06512", 6.56, "CR07", "01R1301", "01R1302"],
  ["R05510-10018", 10, "CR10", "01R1601", "01R1602"],
  ["R05510-09516", 9.5, "CR10", "01R1603", "01R1604"],
  ["R05510-10025", 10, "CR10", "01R1605", "01R1606"],
  ["R06005-05012", 5], ["R06005-05613", 5.6], ["R06007-07216", 7.2],
  ["R06010-09020", 9], ["R06010-09522", 9.5], ["R06010-10024", 10],
  ["R06010-09808", 9.8], ["R06010-10810", 10.8]
].map(([id, diameter, seat, coated, bare]) => [id, { diameter, seat, coated, bare }]));

// 僅用 p.97 下方 55° / 60° thread milling 表，與同頁去毛邊的硬度上限和進給分開。
const MCC_THREAD_MATERIALS = [
  ["carbon", "P", "Carbon steel", 40, 120, 0.013, "NC2032"],
  ["alloy", "P", "Alloy steel", 30, 90, 0.01, "NC2032"],
  ["stainless", "M", "Stainless steel", 30, 80, 0.01, "NC2032"],
  ["cast", "K", "Cast iron", 40, 100, 0.01, "NC2032"],
  ["nonferrous", "N", "Non-ferrous metal", 60, 200, 0.013, "XP9000"],
  ["hardened", "H", "Hardened steel · < 50 HRC", 20, 60, 0.008, "NC2032"]
].map(([id, iso, label, min, max, fz, grade]) => ({ id, iso, label, vc:[min,max], feed:[0.002,fz], grade }));

function normalizeSearch(value) {
  // 原表內外牙混用 1 與 1.0，查詢時統一數值寫法，保留牙系與英制分數。
  return String(value ?? "").toLowerCase().replace(/[×*]/g, "x").replace(/[‐‑−–—]/g, "-").replace(/\s+/g, "")
    .replace(/\d+\.\d+/g, number => String(Number(number)));
}

function createMccSelector(data) {
  const rows = data.rows;
  const inserts = data.inserts;
  const rowMap = new Map(rows.map(row => [row.id, row]));
  const insertMap = new Map(inserts.map(insert => [insert.id, insert]));
  const standardMap = new Map(data.standards.map(standard => [standard.id, standard]));
  return {
    materials: MCC_THREAD_MATERIALS,
    getSeat(insertId) {
      const model = MCC_THREAD_INSERTS.get(insertId);
      return model && model.diameter === insertMap.get(insertId)?.diameter ? model.seat : undefined;
    },
    // 先驗證整組牙規、刀片與實際刀徑，才允許帶出牌號或換算條件。
    getSetup(threadId, insertId, material) {
      const row = rowMap.get(threadId), insert = insertMap.get(insertId);
      const model = MCC_THREAD_INSERTS.get(insertId);
      const stock = MCC_THREAD_MATERIALS.find(item => item.id === material);
      if (!row?.insertIds.includes(insertId) || !insert || !model || model.diameter !== insert.diameter ||
          ![55, 60].includes(standardMap.get(row.standard)?.angle) || !stock) return null;
      const coated = stock.grade === "NC2032";
      const part = insertId + (coated ? "-32" : "-00");
      return {
        part, stock, grade:stock.grade, coating:coated ? "TiAlN" : "Uncoated",
        code:coated ? model.coated : model.bare, seat:model.seat,
        // p.92、95 明列六刃。這是按名義刀徑換算的周刃進給，未做內外圓插補補正。
        calculation:model.seat ? {
          diameter:insert.diameter, teeth:6, vc:stock.vc, feed:stock.feed, feedUnit:"fz",
          source:part + " · " + stock.grade + " · p.97",
          note:"F is the feed at the cutting edge. Apply circular interpolation compensation separately for the tool center."
        } : null
      };
    },
    getRow: id => rowMap.get(id),
    getInsert: id => insertMap.get(id),
    getStandard: id => standardMap.get(id),
    getThreads({ side = "internal", standard = "", insertId = "", query = "" } = {}) {
      const search = normalizeSearch(query);
      return rows.filter(row => row.side === side && (!standard || row.standard === standard)
        && (!insertId || row.insertIds.includes(insertId))
        && (!search || normalizeSearch(`${row.standard} ${row.size}`).includes(search)));
    },
    getInserts({ threadId = "", query = "" } = {}) {
      const row = threadId ? rowMap.get(threadId) : null;
      if (threadId && !row) return [];
      const search = normalizeSearch(query);
      return inserts.filter(insert => (!row || row.insertIds.includes(insert.id))
        && (!search || normalizeSearch(insert.id).includes(search)));
    }
  };
}

if (typeof module !== "undefined") module.exports = { createMccSelector, normalizeSearch };
