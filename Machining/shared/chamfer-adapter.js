/* 倒角初篩只組合正式產品資料與既有幾何 API；不另存切削條件或計算轉速／進給。 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.CHAMFER_ADAPTER = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const blank = value => value === undefined || value === null || (typeof value === 'string' && ['', 'all'].includes(value.trim()));
  const positive = value => {
    if (blank(value) || !['number', 'string'].includes(typeof value)) return null;
    const number = Number(value);
    return Number.isFinite(number) && number > 0 ? number : null;
  };
  const fmt = value => Number.isFinite(value) ? String(Number(value.toFixed(4))) : 'Not listed';
  const range = (min, max) => `${fmt(min)}–${fmt(max)} mm`;
  const destination = (directory, params) => `/CuttingData/${directory}/index.html?${new URLSearchParams(params)}`;

  function create({ aceData, aceGeometry, ncData, ncCore } = {}) {
    if (typeof aceGeometry?.getChamferGeometry !== 'function' || typeof aceGeometry?.calculateChamfer !== 'function' || typeof aceGeometry?.calculateSpotting !== 'function'
      || typeof ncCore?.calculate !== 'function' || !Array.isArray(ncData?.series)) {
      throw new Error('The verified ACE and NC chamfer sources are unavailable.');
    }
    const operation = aceData?.cuttingData?.operations?.find(item => item.id === 'chamfering');
    if (!operation) throw new Error('The ACE chamfering catalog is unavailable.');
    const materials = [...(ncData.materials || [])];
    for (const [id, item] of Object.entries(operation.materials || {})) {
      if (!materials.some(material => material.id === id)) materials.push({ id, label: item.label || id });
    }
    const records = [];
    for (const size of operation.insertGroups || []) {
      for (const [angle, entry] of Object.entries(size.angles || {})) {
        const geometry = aceGeometry.getChamferGeometry(size.id, Number(angle));
        if (!geometry) continue;
        const materialIds = Object.keys(entry.f || {}).filter(id => operation.materials?.[id]);
        if (materialIds.length) records.push({ id: `ace:${size.id}:${angle}`, product: 'ace', angle: Number(angle), size, geometry, materialIds });
      }
    }
    for (const series of ncData.series) {
      // WSP 與僅支援點鑽的組裝不能借用普通錐面倒角模型。
      if (!series.operations?.includes('chamfering')) continue;
      for (const insert of series.inserts || []) for (const holder of series.holders || []) {
        const materialIds = (insert.materialIds || []).filter(id => materials.some(material => material.id === id));
        if (materialIds.length) records.push({ id: `nc:${series.id}:${insert.id}:${holder.part}`, product: 'nc', angle: Number(series.angle), series, insert, holder, materialIds });
      }
    }
    const angles = [...new Set(records.map(record => record.angle))].filter(Number.isFinite).sort((a, b) => a - b);

    function fields() {
      return [
        { id: 'material', label: 'Workpiece material', type: 'select', options: [{ value: '', label: 'All listed materials' }, ...materials.map(item => ({ value: item.id, label: item.label, iso: item.iso }))] },
        { id: 'angle', label: 'Included point angle α', type: 'select', options: [{ value: '', label: 'All listed angles' }, ...angles.map(value => ({ value: String(value), label: `${value}°` }))], hint: 'This is the insert point angle, rather than the chamfer face angle.' },
        { id: 'width', label: 'Horizontal chamfer width W / C', type: 'number', unit: 'mm', placeholder: 'Optional width', hint: 'At a 90° point angle, W is the equal-leg chamfer size C.' },
        { id: 'diameter', label: 'Contact diameter D', type: 'number', unit: 'mm', placeholder: 'Optional contact diameter' },
        { id: 'reference', label: 'Where D touches the chamfer', type: 'select', options: [{ value: 'upper', label: 'Upper edge · work surface' }, { value: 'middle', label: 'Middle of chamfer' }, { value: 'lower', label: 'Lower edge · original contour' }] }
      ];
    }

    // 單填寬度時，先由產品核心返回的可用接觸直徑範圍找檢查點；不重寫上下限公式。
    function aceCheck(record, width, diameter, reference) {
      if (width === null) {
        if (diameter === null) return { valid: true };
        const result = aceGeometry.calculateSpotting({ size: record.size.id, angle: record.angle, diameter });
        return { valid: result.valid };
      }
      const input = { size: record.size.id, angle: record.angle, c: width, diameter: diameter ?? record.geometry.maxContactDiameter, reference, datum: 'actual' };
      let result = aceGeometry.calculateChamfer(input);
      if (diameter === null && Number.isFinite(result.minD) && Number.isFinite(result.maxD) && result.minD <= result.maxD) {
        result = aceGeometry.calculateChamfer({ ...input, diameter: (result.minD + result.maxD) / 2 });
      }
      return result;
    }

    function ncCheck(record, width, diameter, reference) {
      const minDiameter = record.insert.minDiameter ?? record.series.minDiameter;
      const maxDiameter = record.insert.maxDiameter ?? record.series.maxDiameter;
      if (width === null) return { valid: diameter === null || (Number.isFinite(minDiameter) && Number.isFinite(maxDiameter) && diameter >= minDiameter && diameter <= maxDiameter) };
      const input = { operation: 'chamfering', angle: record.angle, width, diameter: diameter ?? maxDiameter, reference, datum: 'theoretical', minDiameter, maxDiameter, minClearance: 1 };
      let result = ncCore.calculate(input);
      if (diameter === null && Number.isFinite(result.minD) && Number.isFinite(result.maxD) && result.minD <= result.maxD) {
        result = ncCore.calculate({ ...input, diameter: (result.minD + result.maxD) / 2 });
      }
      // 初篩只讀幾何結果；未提供 Vc／f 的切削結果不得成為尺寸推薦或輸出。
      return { ...result, valid: result.geometryValid === true };
    }

    function filter(values = {}) {
      const errors = [];
      const width = positive(values.width), diameter = positive(values.diameter), angle = positive(values.angle);
      const reference = blank(values.reference) ? 'upper' : values.reference;
      if (!blank(values.width) && width === null) errors.push('Enter a chamfer width greater than zero.');
      if (!blank(values.diameter) && diameter === null) errors.push('Enter a contact diameter greater than zero.');
      if (!blank(values.angle) && !angles.includes(angle)) errors.push('Choose a listed included point angle.');
      if (!blank(values.material) && !materials.some(item => item.id === values.material)) errors.push('Choose a listed workpiece material.');
      if (!['upper', 'middle', 'lower'].includes(reference)) errors.push('Choose a valid contact-diameter reference.');
      const note = 'Preselection checks the same listed size, insert, holder, angle and material. Enter width and contact D to check the full chamfer band. NC geometry remains nominal until the assembled tool is measured.';
      if (errors.length) return { groups: [], errors, note };
      const grouped = { ace: [], nc: [] };
      for (const record of records) {
        if (angle !== null && record.angle !== angle) continue;
        if (!blank(values.material) && !record.materialIds.includes(values.material)) continue;
        const check = record.product === 'ace' ? aceCheck(record, width, diameter, reference) : ncCheck(record, width, diameter, reference);
        if (!check.valid) continue;
        const params = { operation: 'chamfering', angle: String(record.angle) };
        if (!blank(values.material)) params.material = values.material;
        if (diameter !== null) params.diameter = String(diameter);
        if (width !== null) params[record.product === 'ace' ? 'chamferC' : 'chamferWidth'] = String(width);
        params.contactReference = reference;
        const details = [];
        if (record.product === 'ace') {
          params.size = record.size.id;
          // ACE 由材料表指定牌號，NC 同材質可能有多個評級，僅列實際刀片的牌號。
          if (params.material) details.push({label:'Recommended grade',value:operation.materials[params.material].grade});
          details.push({ label: 'Modeled contact-diameter band', value: range(record.geometry.minDiameter, record.geometry.maxContactDiameter) }, { label: 'Maximum horizontal width', value: `${fmt(record.geometry.maxC)} mm` });
          if (Number.isFinite(check.minD)) details.push({ label: 'D range at this width', value: range(check.minD, check.maxD) });
          grouped.ace.push({ id: record.id, label: `${record.size.label || record.size.id}-${String(record.angle).padStart(3,'0')} · ${record.angle}°`, details, href: destination('AceSpotDrill', params) });
        } else {
          Object.assign(params, { series: record.series.id, insert: record.insert.id, holder: record.holder.part });
          if (params.material) details.push({label:'Grade',value:record.insert.grade});
          details.push({ label: 'Catalog cutting-diameter band', value: range(record.insert.minDiameter ?? record.series.minDiameter, record.insert.maxDiameter ?? record.series.maxDiameter) }, { label: 'Shank diameter', value: `${fmt(record.holder.shankDiameter)} mm` }, { label: 'Geometry reference', value: 'Nominal model · measure the assembled tool in Cutting Data' });
          if (Number.isFinite(check.minD)) details.push({ label: 'Nominal D range at this width', value: range(check.minD, check.maxD) });
          grouped.nc.push({ id: record.id, label: `${record.insert.part || record.insert.id} · ${record.holder.part} · ${record.angle}°`, details, href: destination('NCSpotDrill', params) });
        }
      }
      const groups = [
        { id: 'ace', name: 'ACE Spot Drill', description: 'Full chamfer-band preselection using the verified ACE size, tip correction and depth model.', image: '/img/spotting.png', setups: grouped.ace },
        { id: 'nc', name: 'NC Spot Drill', description: 'Listed chamfering assemblies. The nominal straight-face and clearance model needs the actual tool reference in the next step.', image: '/img/spotting.png', setups: grouped.nc }
      ].filter(group => group.setups.length);
      return { groups, errors, note };
    }
    return Object.freeze({ fields, filter });
  }
  return Object.freeze({ create });
});
