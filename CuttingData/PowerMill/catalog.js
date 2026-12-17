/* Power Mill 初篩與詳細頁共用同一份正式選型資料，僅供查表。
 * 來源 Nine9 Power Mill p142–147，三份 JSON 的 schema_version 均為 1.0，
 * 2026-11-18 複核。原始檔的 status 和 source_file 是整理當時的出處紀錄。
 */
(() => {
  'use strict';

  const commonJS = typeof module !== 'undefined' && module.exports;

  async function load() {
    if (commonJS) {
      return build(require('./product-data.json'), require('./cutting-data.json'), require('./recommendation-coverage.json'));
    }
    const files = ['product-data', 'cutting-data', 'recommendation-coverage'];
    const data = await Promise.all(files.map(async file => {
      const response = await fetch(`/CuttingData/PowerMill/${file}.json`);
      if (!response.ok) throw new Error(`無法讀取 Power Mill 型錄 ${file}（${response.status}）`);
      return response.json();
    }));
    return build(...data);
  }

  // 刀片鎖固組在 A 表按整張表標示，在 C 表則逐列標示。
  // 從產品表保留實際存在的半徑，包含尚無切削資料的 A06 / NC2032。
  function physicalInserts(series) {
    const byFamily = new Map();
    for (const group of series) {
      for (const table of group.insert_tables) {
        for (const row of table.rows) {
          const id = (row.assembly_id ?? table.assembly_id).replace(/^assembly-/, '').toUpperCase();
          if (!byFamily.has(id)) byFamily.set(id, []);
          for (const variant of row.variants ?? [row]) {
            byFamily.get(id).push({
              part: row.part_no, sku: row.sku ?? null, grade: variant.grade_code, radius: row.Re_mm
            });
          }
        }
      }
    }
    return byFamily;
  }

  function build(product, cutting, coverage) {
    const tables = [...cutting.series_A.tables, ...cutting.series_C.tables];
    const physical = physicalInserts(product.series);
    const byPart = new Map();
    const options = new Map();

    for (const family of coverage.families) {
      const inserts = physical.get(family.id);
      if (!inserts) throw new Error(`缺少 ${family.id} 刀片表`);
      const radii = [...new Set(inserts.map(insert => insert.radius))];
      const materials = family.material_rows.map(match => {
        // A06、A10 同頁，各自從第 1 列起算。ISO 及材料英文名稱都不能單獨當作鍵。
        const { printed_page: page, section, source_row: line } = match.cutting_source;
        const table = tables.find(t => t.source.printed_page === page && t.source.section === section);
        const row = table?.rows.find(r => r.source_row === line);
        if (!row || row.iso_material_group !== match.iso_material_group ||
            row.work_material !== match.material_as_printed) {
          throw new Error(`${family.id} 切削表第 ${page} 頁第 ${line} 列無法核對`);
        }
        const sample = row.sample_code_JIS;
        const id = sample ?? 'malleable';
        const iso = row.iso_material_group;
        const name = (row.work_material_normalized ?? row.work_material)
          .replace(/ (Steel|Iron|Cast)\b/g, word => word.toLowerCase());
        // SCM440 在 A 表是低合金鋼，C 表是合金鋼。初篩合併選項，詳細頁保留原表分類。
        if (!options.has(id)) options.set(id, { id, iso, name: id === 'SCM440' ? 'Alloy steel' : name, sample });
        const grades = row.insert_grades;
        return {
          id, iso, name, sample, page, grades,
          inserts: inserts.filter(insert => grades.includes(insert.grade) &&
            match.matching_physical_inserts.some(i => i.part_no === insert.part &&
              i.grade_code === insert.grade && i.Re_mm === insert.radius)),
          vc: row.Vc_m_per_min, fz: row.fz_mm_per_tooth,
          ap1: row.diagram_1_Ap_mm ?? row.Ap_mm ?? null,
          ap2: row.diagram_2_Ap_mm ?? null, ae2: row.diagram_2_Ae_mm ?? null
        };
      });
      for (const holder of family.holder_records) {
        byPart.set(holder.part_no, { family: family.id, radii, inserts, materials });
      }
    }

    // 同刀徑、同 Type 也可能是不同 Z 或 L 的刀體，依完整料號連回家族。
    const holders = product.series.flatMap(series => series.holder_tables.flatMap(table =>
      table.rows.map(row => {
        const details = byPart.get(row.part_no);
        if (!details) throw new Error(`無法核對刀體 ${row.part_no} 的刀片家族`);
        return {
          part: row.part_no, type: row.type, series: series.id,
          mount: table.mounting === 'screw_fit' ? 'screw' : 'shank',
          diameter: row.D_mm, connection: row.d_h6_mm ?? row.M, length: row.L_mm,
          teeth: row.Z, angle: row.ramp_angle_deg, ap: row.Ap_mm ?? null,
          page: table.source.printed_page, ...details
        };
      })
    ));
    return { holders, materials: [...options.values()], cutting };
  }

  // 不同尺寸家族的牌號不可共用。初篩與詳頁均先對照實體刀片，再按使用者選的 Rₑ 縮小範圍。
  function insertOptions(holder, material, radius) {
    const row = holder?.materials.find(m => m.id === material);
    const source = material ? row?.inserts : holder?.inserts;
    const inserts = (source || []).filter(i => !radius || Number(i.radius) === Number(radius));
    const grades = [...new Set(inserts.map(i => i.grade))];
    return {row, inserts, grades};
  }

  function filter(holders, { series, mount, diameter, material, radius, search } = {}) {
    const query = String(search ?? '').trim().toUpperCase();
    const matchesSize = (value, target) => target == null || target === '' || Number(value) === Number(target);
    return holders.filter(holder => {
      if ((series && holder.series !== series) || (mount && holder.mount !== mount) ||
          !matchesSize(holder.diameter, diameter)) return false;
      if (query && ![holder.part, holder.type, holder.family].some(s => s.toUpperCase().includes(query))) return false;
      // 已選材料時，半徑和牌號必須同時落在該列的交集，不能借用其他材料的刀片。
      if (material) return insertOptions(holder, material, radius).inserts.length > 0;
      return holder.radii.some(value => matchesSize(value, radius));
    });
  }

  const catalog = { load, build, filter, insertOptions };
  if (commonJS) module.exports = catalog;
  else window.MillCatalog = catalog;
})();
