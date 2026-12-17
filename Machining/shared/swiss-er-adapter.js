/* 由正式型錄逐列篩選 NineSwiss 與 Ergo，保留原始列號供產品頁還原組裝。 */
(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.SWISS_ER_ADAPTER = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const option = (value, label = value) => ({ value: String(value), label: String(label) });
  const detail = (label, value) => ({ label, value: String(value) });
  const model = part => part.split('（')[0];
  const order = part => part.match(/（([^）]+)）$/)?.[1] || part;
  const shank = row => row.shank.replace('方柄', 'Rectangular').replace('圓柄', 'Round');
  const selected = value => value !== undefined && value !== null && value !== '';

  function select(id, label, options, hint) {
    const unique = new Map(options.map(item => [item.value, item]));
    return { id, label, type: 'select', options: [option('', 'All listed options'), ...unique.values()], hint };
  }

  function dimensions(rows, key) {
    return [...new Set(rows.map(row => row[key]).filter(Number.isFinite))]
      .sort((a, b) => a - b).map(d => option(d, 'Ø' + d + ' mm'));
  }

  function catalogGroup(product, description, selections, describe) {
    const setups = [];
    product.rows.forEach((row, index) => {
      const match = describe(row);
      if (!match) return;
      const { keys, ...setup } = match;
      const params = new URLSearchParams({ product: product.id, row: String(index), ...selections, ...keys });
      setups.push({
        id: product.id + '-' + index,
        ...setup,
        href: '/CuttingData/product.html?' + params,
        actionLabel: 'View catalog data'
      });
    });
    return {
      id: product.id, name: product.name, image: product.image.replace(/^\.\.\/\.\.\//, '/'),
      status: 'catalog', description, setups
    };
  }

  // 只帶入畫面上可選的條件，避免切換工法後沿用另一類型的尺寸。
  function adapter(fields, match, clearDependent) {
    return {
      fields, clearDependent,
      filter(values = {}) {
        const selections = {};
        const errors = [];
        for (const field of fields(values)) {
          if (!selected(values[field.id])) continue;
          const value = String(values[field.id]);
          if (!field.options.some(entry => entry.value === value)) {
            errors.push('Choose a listed option for ' + field.label + '.');
          } else if (field.id !== 'product') {
            selections[field.id] = value;
          }
        }
        if (selected(values.material) && !selections.material && !errors.length) errors.push('Check the selections above.');
        if (errors.length) return { groups: [], errors, note: 'Check the selections above.' };
        const { groups, note } = match(selections, values.product);
        return { groups: groups.filter(group => group.setups.length), errors, note };
      }
    };
  }

  function legacyProduct(values, products) {
    if (!selected(values.product)) return [];
    return [select('product', 'Product family', products.map(item => option(item.id, item.name)))];
  }

  // DL 的 boring 是車床內孔工法，和 DM 同屬 Turning，不在一般搪孔分類使用。
  function swiss(products) {
    const dm = products.find(product => product.id === 'nine-swiss-turning');
    const dl = products.find(product => product.id === 'nine-swiss-boring');
    if (!dl || !dm) throw new Error('NineSwiss catalog data is required.');
    // DL 介面與刀片座型在專冊 p.6 一一對應，保留原有 dlFit 網址及欄位，避免同一選項重複操作。
    const dlFields = values => [
      select('dlHolder', 'DL holder shank ØD', dimensions(dl.rows, 'holderDiameter')),
      select('dlFit', 'DL clamping Ø / insert seat', dl.rows.map(row => option(row.fit, row.interface+' · Ø'+row.fit+' mm · '+row.insert))),
      select('dlDiameter', 'DL catalog Ød', dimensions(dl.rows.filter(row => !values.dlFit || row.fit===Number(values.dlFit)), 'diameter'),
        'Select the printed bar dimension. The permitted hole diameter and depth still need confirmation.')
    ];
    const operationFor = row => row.operation === '切斷' ? 'parting' : 'turning';

    function fields(values = {}) {
      const result = legacyProduct(values, [dm, dl]);
      result.push(select('application', 'Lathe operation', [
        option('turning', 'External turning · DM12'), option('parting', 'Parting · DM12'),
        option('boring', 'Internal turning · DL')
      ]));
      if (values.application !== 'boring' && values.product !== dl.id) {
        const rows = dm.rows.filter(row => !values.application || operationFor(row) === values.application);
        if (values.application === 'parting') result.push(select('material', 'Workpiece material', [
          {...option('steel','Steel'),iso:'P'}, {...option('al-cu','Aluminum and copper'),iso:'N'}
        ]));
        result.push(
          select('dmShank', 'DM12 machine shank', rows.map(row => option(model(row.holder), shank(row)))),
          select('dmInsert', 'DM12 insert', rows.filter(row => !values.material || row.material === values.material).map(row => option(row.insert)))
        );
      }
      if ((!values.application || values.application === 'boring') && values.product !== dm.id) result.push(...dlFields(values));
      return result;
    }

    function match(filters, product) {
      const groups = [];
      const { application, dmShank, dmInsert, dlHolder, dlFit, dlDiameter } = filters;
      if (product !== dl.id && application !== 'boring' && !dlHolder && !dlFit && !dlDiameter) {
        groups.push(catalogGroup(dm, 'DM12 modular heads and shanks for external turning and parting on a lathe.', filters, row => {
          const operation = operationFor(row);
          if (application && application !== operation) return null;
          if (filters.material && filters.material !== row.material) return null;
          if (dmShank && dmShank !== model(row.holder)) return null;
          if (dmInsert && dmInsert !== row.insert) return null;
          return {
            keys: {
              op: operation === 'parting' ? 'part' : 'turn',
              tool: order(row.head), insert: row.insert, holder: order(row.holder)
            },
            label: model(row.head) + ' · ' + row.insert + ' · ' + model(row.holder),
            details: [
              detail('Operation', operation === 'parting' ? 'Parting' : 'External turning'),
              detail('Head', model(row.head)), detail('Insert', row.insert),
              ...(filters.material ? [detail('Recommended grade',row.insert.split('-').at(-1))] : []),
              detail('Shank', shank(row)), detail('Holder length', row.length + ' mm')
            ]
          };
        }));
      }
      if (product !== dm.id && (!application || application === 'boring') && !dmShank && !dmInsert) {
        groups.push(catalogGroup(dl, 'DL bars and matching holders for internal turning on a lathe.', filters, row => {
          if (dlHolder && Number(dlHolder) !== row.holderDiameter) return null;
          if (dlFit && Number(dlFit) !== row.fit) return null;
          if (dlDiameter && Number(dlDiameter) !== row.diameter) return null;
          return {
            keys: { op: 'bore', tool: order(row.bar), insert: row.insert, holder: order(row.holder) },
            label: model(row.bar) + ' · ' + model(row.holder),
            details: [
              detail('Catalog Ød', row.diameter + ' mm'), detail('Bar clamping Ø', row.fit + ' mm'),
              detail('Holder shank ØD', row.holderDiameter + ' mm'), detail('Insert seat', row.insert)
            ]
          };
        }));
      }
      return {
        groups,
        note: application === 'boring' ? 'DL lists insert seats only. Confirm the full insert code and grade for your material.'
          : application === 'turning' ? 'DM12 lists ISO inserts for external turning. Confirm the grade and chipbreaker for your material.'
          : application === 'parting' ? 'The handbook lists parting inserts for steel and for aluminum or copper only. Confirm cutting conditions separately.'
          : 'Catalog matches identify tool assemblies. Verify installation clearance, workpiece limits and cutting conditions separately.'
      };
    }
    function clearDependent(values, changedField) {
      // 手動切換材料時解除不符的刀片條件，保留原機台刀桿。
      if (changedField === 'material' && values.material && values.dmInsert &&
          !dm.rows.some(row => row.insert === values.dmInsert && row.material === values.material)) delete values.dmInsert;
      // 手動換座型只清掉不相容的 Ød，不換掉使用者指定的機台刀座柄徑。
      if (changedField === 'dlFit' && values.dlFit && values.dlDiameter &&
          !dl.rows.some(row => row.fit===Number(values.dlFit) && row.diameter===Number(values.dlDiameter))) delete values.dlDiameter;
      // 未指定工法時，選入一組介面就清掉另一系統的條件，避免把兩種刀具當成同一個組裝。
      if (values[changedField] && !values.application && !values.product) {
        const other = changedField.startsWith('dm') ? ['dlHolder','dlFit','dlDiameter']
          : changedField.startsWith('dl') ? ['dmShank','dmInsert'] : [];
        for (const field of other) delete values[field];
      }
      if (!['application', 'product'].includes(changedField)) return values;
      if (changedField === 'product') delete values.application;
      if (values.application !== 'parting') delete values.material;
      if (changedField === 'application' && values.application && values.product) {
        const compatible = values.application === 'boring' ? dl.id : dm.id;
        if (values.product !== compatible) delete values.product;
      }
      // 只在使用者切換工法時清掉不適用的欄位，直接開啟網址仍須核對原選擇。
      const active = fields(values);
      for (const key of ['dmInsert', 'dmShank', 'dlHolder', 'dlFit', 'dlDiameter']) {
        const field = active.find(item => item.id === key);
        if (!field?.options.some(item => item.value === String(values[key]))) delete values[key];
      }
      return values;
    }
    return adapter(fields, match, clearDependent);
  }

  function ergo(products) {
    const er = products.find(product => product.id === 'ergo-er');
    if (!er) throw new Error('Ergo catalog data is required.');
    // 一個基本刀柄可能支援多種工法；這裡只篩選型錄明列的刀柄與螺帽介面。
    const applications = [
      ['icenter', 'i-Center · Center drilling / spotting / countersinking', 'i-Center'],
      ['x060', 'X060 · Micro spotting / engraving / deburring', 'X060'],
      ['multi', 'Spotting / chamfering', '多功能'],
      ['chamfer', '45° Chamfer Mill', '45°'],
      ['power', 'Power Mill · Shoulder milling', 'Power Mill']
    ];
    const nuts = er.tables[0].rows.map(([taper, thread, kit, pin]) => ({
      taper, thread, kit, pin
    }));
    const controls = [
      select('erApplication', 'Application / cutter', applications.map(([id, label]) => option(id, label))),
      select('taper', 'Machine interface', er.fields.find(field => field.key === 'taper').options.map(size => option(size))),
      select('nut', 'Nut thread', nuts.map(item => option(item.thread)),
        'Check the machine thread and pitch before choosing a nut.'),
      select('erDiameter', 'Power Mill cutter Ø', dimensions(er.rows, 'diameter'),
        'Only Power Mill holders have this cutter diameter in the table.')
    ];
    // Ergo 專表 p.111 僅對應 Power Mill。同一列所有牌號平列，無首選順序。
    const materialRows = er.tables[1].rows;
    const labels = { '碳鋼':['P','Carbon Steel'], '高合金鋼':['P','High-alloy steel'], '不鏽鋼':['M','Stainless steel'], '非鐵金屬':['N','Non-ferrous metal'] };
    function fields(values = {}) {
      const result = legacyProduct(values, [er]).concat(controls);
      if (values.erApplication === 'power') result.push(select('material','Workpiece material',materialRows.map(([name],i) =>
        ({...option(i,labels[name][1]),iso:labels[name][0]}))));
      return result;
    }
    function match(filters) {
      const { erApplication, taper, nut, erDiameter } = filters;
      const setups = catalogGroup(er, 'Ergo integrated ER taper-shank cutters and basic holders.', filters, row => {
        const application = applications.find(([, , prefix]) => row.operation.startsWith(prefix));
        if (!application || (erApplication && application[0] !== erApplication)) return null;
        if (taper && taper !== row.taper) return null;
        if (erDiameter && Number(erDiameter) !== row.diameter) return null;
        const hardware = nuts.filter(item => item.taper === row.taper && (!nut || item.thread === nut));
        if (nut && !hardware.length) return null;
        const details = [
          detail('Application', application[1]), detail('Interface', row.taper),
          detail('Nut thread', hardware.map(item => item.thread).join(' / '))
        ];
        if (nut) details.push(detail('Nut set', hardware[0].kit), detail('Pin', hardware[0].pin));
        if (row.diameter) details.push(detail('Cutter Ø', row.diameter + ' mm'));
        if (row.teeth) details.push(detail('Teeth', row.teeth));
        if (filters.material) details.push(detail('Listed grades',materialRows[Number(filters.material)].at(-1).replaceAll('、',' / ')));
        return { keys: { part: row.part }, label: row.part + ' · ' + row.code, details };
      });
      return {
        groups: [setups],
        note: filters.material ? 'Page 111 lists grade options without priority. Confirm the insert for this ER holder.'
          : erApplication && erApplication !== 'power' ? 'Only holder and nut compatibility is listed. Confirm the insert grade for this operation.'
          : 'Check the exact holder, machine interface and nut thread. Confirm insert and cutting limits for the selected assembly.'
      };
    }
    function clearDependent(values, changedField) {
      if (changedField === 'erApplication') {
        if (values.erApplication !== 'power') delete values.material;
        const application = applications.find(([id]) => id === values.erApplication);
        if (application && application[0] !== 'power') {
          delete values.erDiameter;
          const tapers = er.rows.filter(row => row.operation.startsWith(application[2])).map(row => row.taper);
          if (!tapers.includes(values.taper)) delete values.taper;
          if (!nuts.some(item => tapers.includes(item.taper) && item.thread === values.nut)) delete values.nut;
        }
      }
      if (changedField === 'taper' && values.taper) {
        if (!nuts.some(item => item.taper === values.taper && item.thread === values.nut)) delete values.nut;
        if (!er.rows.some(row => row.taper === values.taper && row.diameter === Number(values.erDiameter))) {
          delete values.erDiameter;
        }
      }
      return values;
    }
    return adapter(fields, match, clearDependent);
  }

  function create(key, products) {
    if (key === 'er') return ergo(products);
    if (key === 'turning') return swiss(products);
    throw new Error('Unknown NineSwiss or Ergo application.');
  }

  return { create };
});
