/* 倒角與圓角初篩。ACE／NC 使用原本的幾何核心，另三個系列直接讀正式型錄列。 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.EDGE_ADAPTER = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const mill = 'chamfer-mill';
  const rc = 'corner-rounding-rc';
  const round = 'corner-rounding-r';
  // 色標只負責分組，材料與牌號逐一讀正式型錄的對應表。
  const materialIso = new Map([
    ['低碳鋼 C < 0.3%','P'], ['碳鋼 C > 0.3%','P'], ['低合金鋼 C < 0.3%','P'], ['非鐵金屬','N'],
    ['碳鋼','P'], ['合金鋼','P'], ['高合金鋼','P'], ['不鏽鋼','M'], ['鑄鐵','K'],
    ['鋁及鋁合金 Si < 12%','N'], ['鑄鋁合金 Si > 12%','N'], ['銅、銅合金與鑄銅合金','N'],
    ['鈦及鈦合金','S'], ['淬硬鋼 < HRC 50','H']
  ]);
  const operations = [
    { value: '', label: 'All operations', families: ['ace', 'nc', mill, rc, round] },
    { value: 'chamfering', label: 'Front chamfering', families: ['ace', 'nc', mill] },
    { value: 'back-chamfering', label: 'Back chamfering · 45°', families: [mill] },
    { value: 'countersink', label: 'Countersinking · 90°', families: [mill] },
    { value: 'rounding', label: 'Corner rounding', families: [rc, round] }
  ];
  const translations = new Map([
    ['低碳鋼 C < 0.3%', 'Carbon steel · C < 0.3%'], ['碳鋼 C > 0.3%', 'Carbon steel · C > 0.3%'],
    ['低合金鋼 C < 0.3%', 'Low-alloy steel · C < 0.3%'], ['非鐵金屬', 'Non-ferrous metal'],
    ['偏置細頸直柄', 'Offset neck · straight shank'], ['標準直柄', 'Standard straight shank'],
    ['Screw-Fit 螺牙刀頭', 'Screw-Fit'], ['正面圓角', 'Front'], ['背面圓角', 'Back'],
    ['碳鋼', 'Carbon steel'], ['合金鋼', 'Alloy steel'], ['高合金鋼', 'High-alloy steel'],
    ['不鏽鋼', 'Stainless steel'], ['鑄鐵', 'Cast iron'], ['鈦及鈦合金', 'Titanium and titanium alloys'],
    ['鋁及鋁合金 Si < 12%', 'Aluminum and alloys · Si < 12%'], ['鑄鋁合金 Si > 12%', 'Cast aluminum · Si > 12%'],
    ['銅、銅合金與鑄銅合金', 'Copper and copper alloys'], ['淬硬鋼 < HRC 50', 'Hardened steel · < HRC 50']
  ]);
  const present = value => value != null && value !== '';
  const option = (value, label = translations.get(value) || String(value)) => ({ value: String(value), label });
  const select = (id, label, options, hint) => ({ id, label, type: 'select', options, hint });
  const detail = (label, value) => ({ label, value: String(value) });

  function choices(id, label, values) {
    return select(id, label, [option('', 'All listed'), ...Array.from(new Set(values), value => option(value))]);
  }

  function create(core, products) {
    const catalog = new Map(products.map(product => [product.id, product]));
    const names = new Map([['ace', 'ACE Spot Drill'], ['nc', 'NC Spot Drill']]);
    for (const id of [mill, rc, round]) {
      const product = catalog.get(id);
      if (!product?.rows?.length) throw new Error('Missing edge catalog: ' + id);
      names.set(id, product.name);
    }
    const application = select('application', 'Application', operations.map(item => option(item.value, item.label)));
    const operationFor = values => operations.find(item => item.value === (values.application ?? ''));
    const millTable = mount => catalog.get(mill).tables[{'偏置細頸直柄':0, '標準直柄':1}[mount]];
    function materialField(id, mount) {
      const sheets = mount ? [millTable(mount)] : catalog.get(id).tables;
      const labels = new Set(sheets.flatMap(table => table.rows.map(line => line[0])));
      return select(id === rc ? 'rcMaterial' : 'material', 'Workpiece material', [option('', 'All listed'),
        ...Array.from(labels, name => ({...option(name), iso:materialIso.get(name)}))]);
    }

    // 切換工法後，舊產品、直徑基準和卡片選擇都可能已失效。其他分類的共用狀態留給主程式處理。
    function clearDependent(values, changedField) {
      if (changedField === 'unit') {
        delete values.radius;
        delete values.series;
        delete values.holder;
        delete values.insert;
      } else if (changedField === 'rcMaterial' && values.rcMaterial) {
        // 更換材料時保留幾何及刀桿，只清除不相容的舊牌號。分享網址不自動改選。
        const line = catalog.get(rc).tables[0].rows.find(item => item[0] === values.rcMaterial);
        if (!line?.[3].split('、').includes(values.grade)) delete values.grade;
      } else if (changedField === 'mount') {
        if (values.mount && !millTable(values.mount)?.rows.some(line => line[0] === values.material)) delete values.material;
      } else if (changedField === 'application' || changedField === 'product') {
        if (changedField === 'application') delete values.product;
        const filters = ['material', 'angle', 'width', 'diameter', 'reference', 'mount', 'insert',
          'side', 'unit', 'radius', 'series', 'grade', 'rcMaterial', 'holder'];
        for (const key of filters) delete values[key];
      } else return false;
      for (const key of Object.keys(values)) if (key.startsWith('pick_')) delete values[key];
      return true;
    }

    function millFields(values) {
      const rows = catalog.get(mill).rows;
      return [
        choices('mount', 'Mounting', rows.map(row => row.mount)),
        ...(!values.mount || millTable(values.mount) ? [materialField(mill, values.mount)] : []),
        { id: 'diameter', label: 'Catalog diameter ØC', type: 'number', unit: 'mm', placeholder: 'Optional diameter',
          hint: 'Compares ØCmin–ØCmax only. Confirm through-hole access and clearance separately.' },
        choices('insert', 'Insert model', rows.map(row => row.insert))
      ];
    }

    function roundingFields(values, families) {
      const rows = families.flatMap(id => catalog.get(id).rows);
      const fields = [];
      if (families.includes(round)) {
        fields.push(select('side', 'Machining side', [option('', 'All listed'), option('front', 'Front · R Type'), option('back', 'Back · R Type')],
          families.includes(rc) ? 'Only R Type lists a separate front and back dimension table. Leave this open to include RC Type.' : undefined));
      }
      if (families.includes(rc)) {
        fields.push(select('unit', 'Radius units', [option('', 'All units'), option('mm'), option('in', 'Inches')]));
      }
      if (values.product === round) {
        fields.push({ id: 'radius', label: 'Nominal corner radius R', type: 'number', unit: 'mm', placeholder: 'Exact catalog radius' });
        fields.push(materialField(round));
      } else {
        const radii = rows.map(row => typeof row.radius === 'number' ? row.radius.toFixed(1) + ' mm' : row.radius);
        fields.push(choices('radius', 'Nominal corner radius R', radii.filter(r => !values.unit || r.endsWith(' ' + values.unit))));
      }
      if (values.product === rc) {
        const grades = catalog.get(rc).tables[0].rows.find(line => line[0] === values.rcMaterial)?.[3].split('、');
        fields.push(choices('series', 'Insert series', rows.map(row => row.series)),
          choices('grade', 'Insert grade', rows.map(row => row.grade).filter(grade => !grades || grades.includes(grade))),
          materialField(rc));
      }
      fields.push(choices('holder', 'Holder', rows.map(row => row.holder)));
      return fields;
    }

    function fields(values = {}) {
      const operation = operationFor(values);
      if (!operation) return [application];
      const list = [application];
      if (operation.families.length > 1 || (values.product && !operation.families.includes(values.product))) {
        list.push(select('product', 'Product family', [option('', 'All listed families'),
          ...operation.families.map(id => option(id, names.get(id)))],
        'Choose a family for its specific catalog filters.'));
      }
      if (values.product && !operation.families.includes(values.product)) return list;
      if (operation.families.length === 1 || values.product === mill) return list.concat(millFields(values));
      if (operation.value === 'rounding' || [rc, round].includes(values.product)) {
        return list.concat(roundingFields(values, values.product ? [values.product] : [rc, round]));
      }
      return list.concat(core.fields(values));
    }

    function setup(product, row, index, values, recommendation) {
      const params = new URLSearchParams({ product: product.id, row: String(index) });
      if (values.application) params.set('application', values.application);
      for (const field of product.fields) {
        const value = field.key === 'diameter' ? values.diameter : row[field.key];
        if (present(value)) params.set(field.key, value);
      }
      if (product.id === rc && values.rcMaterial) params.set('material', values.rcMaterial);
      if (product.id !== rc && values.material) params.set('material', values.material);
      const details = [];
      if (recommendation) details.push(detail('Recommended grade', recommendation));
      if (product.id === mill) {
        details.push(detail('Catalog ØC', row.diameter.join('–') + ' mm'),
          detail('Mounting', translations.get(row.mount) || row.mount), detail('Shank / thread × L', row.size));
      } else {
        details.push(detail('Radius', product.id === rc ? row.radius : row.radius + ' mm'));
        if (product.id === round) details.push(detail('Machining side', translations.get(row.side)));
        details.push(detail('Insert order code', row.orderCode));
      }
      details.push(detail('Catalog', row.page));
      const label = [row.insert, row.grade, row.holder, translations.get(row.side)].filter(Boolean).join(' · ');
      return { id: product.id + ':' + index, label, details,
        href: '/CuttingData/product.html?' + params, actionLabel: 'View catalog data' };
    }

    // 先保留型錄原始索引再做篩選，詳細頁可依 row 還原同一組刀片／刀桿。
    function catalogGroup(id, values) {
      const product = catalog.get(id);
      const setups = [];
      const material = id === rc && values.rcMaterial && product.tables[0].rows.find(row => row[0] === values.rcMaterial);
      const grades = material ? material[3].split('、') : [];
      product.rows.forEach((row, index) => {
        let recommendation;
        if (id === mill) {
          if (values.mount && values.mount !== row.mount) return;
          if (values.material) {
            recommendation = millTable(row.mount)?.rows.find(line => line[0] === values.material)?.at(-1);
            if (!recommendation) return;
          }
          if (values.insert && values.insert !== row.insert) return;
          if (present(values.diameter) && (Number(values.diameter) < row.diameter[0] || Number(values.diameter) > row.diameter[1])) return;
        } else {
          if (values.holder && values.holder !== row.holder) return;
          const side = row.side === '背面圓角' ? 'back' : row.side === '正面圓角' ? 'front' : '';
          if (values.side && values.side !== side) return;
          if (id === rc) {
            if (values.unit && !row.radius.endsWith(' ' + values.unit)) return;
            if (values.radius && values.radius !== row.radius) return;
            if (values.series && values.series !== row.series) return;
            if (values.grade && values.grade !== row.grade) return;
            if (values.rcMaterial && !grades.includes(row.grade)) return;
          } else {
            if (values.unit === 'in') return;
            if (values.material) {
              const grade = row.insert.split('-').at(-1);
              if (!product.tables[0].rows.some(line => line[0] === values.material && line[3].split('、').includes(grade))) return;
              if (row.teeth === 1 && side === 'front') recommendation = grade;
            }
            if (present(values.radius) && Number(String(values.radius).replace(/ mm$/, '')) !== row.radius) return;
          }
        }
        setups.push(setup(product, row, index, values, recommendation));
      });
      const descriptions = {
        [mill]: 'Browse listed bodies and inserts. Check access and interference for the selected operation.',
        [rc]: 'Corner rounding by exact catalog radius, grade and compatible holder.',
        [round]: 'Front and back corner rounding with separate holder dimensions for each side.'
      };
      return { id, name: product.name, image: '/img/chamfering.png', status: 'catalog', description: descriptions[id], setups };
    }

    function filter(values = {}) {
      const operation = operationFor(values);
      if (!operation) return { groups: [], errors: ['Choose a listed application.'] };
      if (values.product && !operation.families.includes(values.product)) {
        return { groups: [], errors: ['Choose a family listed for this application.'] };
      }
      const families = values.product ? [values.product] : operation.families;
      const useCore = families.includes('ace') || families.includes('nc');
      const result = useCore ? core.filter(values) : { groups: [], errors: [], note: '' };
      if (result.errors.length) return result;
      const groups = result.groups.filter(group => families.includes(group.id));
      // 原有的接觸直徑、W 和頂角只套用於 ACE／NC，不能把其他系列當成通過同一套尺寸檢查。
      if (useCore && (values.product || ['material', 'angle', 'width', 'diameter', 'reference'].some(key => present(values[key])))) {
        return { ...result, groups };
      }
      const inputs = useCore ? { application: values.application } : values;
      if (!useCore) {
        const errors = [];
        const active = fields(values);
        // 不把 ACE／NC 材料或其他圓角系列的舊網址當成目前產品的有效配對。
        if (['material','rcMaterial'].some(key => present(values[key]) && !active.some(field => field.id === key))) {
          errors.push('Choose a listed value for Workpiece material.');
        }
        for (const field of active) {
          const value = values[field.id];
          if (!present(value)) continue;
          if (field.type === 'select' && !field.options.some(item => item.value === value)) errors.push('Choose a listed value for ' + field.label + '.');
          if (field.type === 'number' && (!['number', 'string'].includes(typeof value) || !Number.isFinite(Number(value)) || Number(value) <= 0)) {
            errors.push('Enter a positive value for ' + field.label + '.');
          }
        }
        if (errors.length) return { groups: [], errors };
      }
      for (const id of families.filter(id => [mill, rc, round].includes(id))) {
        const group = catalogGroup(id, inputs);
        if (group.setups.length) groups.push(group);
      }
      const note = values.mount === 'Screw-Fit 螺牙刀頭'
        ? 'Screw-Fit grades require confirmation. The material tables on p.91 cover straight shanks only.'
        : values.product === round
        ? 'Page 53 lists R inserts for steel and cast iron. Confirm back rounding and four-tooth setups separately.'
        : useCore
        ? 'Choose a product family to filter its catalog. Point angle, width and contact diameter apply to ACE and NC Spot Drill only.'
        : 'Catalog matches only. Check access, assembly and cutting conditions in the product data.';
      return { groups, errors: [], note };
    }

    return Object.freeze({ fields, filter, clearDependent });
  }
  return Object.freeze({ create });
});
