/* 加工初篩適配層：只呼叫 Cutting Data 正式選型核心，不計算轉速、進給或刀路。
 * 所有條件必須命中同一個實體候選；帶入網址只包含已選需求與來源料號。
 */
(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.VERIFIED_ADAPTERS = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const blank = value => value === undefined || value === null || (typeof value === 'string' && value.trim() === '');
  const value = input => blank(input) ? '' : String(input).trim();
  const positive = input => !blank(input) && ['number', 'string'].includes(typeof input) && Number.isFinite(Number(input)) && Number(input) > 0;
  const fmt = number => Number.isFinite(Number(number)) ? String(Number(Number(number).toFixed(6))) : '—';
  const option = (value, label) => ({ value: String(value), label: String(label) });
  // ISO 色標沿用各產品正式材料資料，與選型條件值分開。
  const stock = item => ({...option(item.id, item.label), iso:item.iso});
  const all = label => option('', label || 'All listed options');
  const select = (id, label, entries, hint) => ({id, label, type:'select', options:entries, ...(hint ? {hint} : {})});
  const numeric = (id, label, hint) => ({id, label, type:'number', unit:'mm', placeholder:'Enter a positive value', ...(hint ? {hint} : {})});
  const text = (id, label, placeholder) => ({id, label, type:'text', placeholder});
  const image = name => '/img/' + name + '.png';
  const detail = (label, value) => ({label, value:String(value)});
  function url(directory, params) {
    const search = new URLSearchParams();
    for (const [key, item] of Object.entries(params)) if (!blank(item)) search.set(key, String(item));
    return '/CuttingData/' + directory + '/index.html' + (search.size ? '?' + search : '');
  }
  function errorsForNumbers(input, keys) {
    return keys.filter(key => !blank(input[key]) && !positive(input[key])).map(key => key + ' must be a finite number greater than zero.');
  }
  function invalidChoice(input, key, choices, label) {
    return !blank(input[key]) && !choices.map(item => String(typeof item === 'object' ? item.value ?? item.id : item)).includes(value(input[key])) ? [(label || key) + ' is not a listed option.'] : [];
  }
  function grouped(items, meta, makeSetup) {
    const groups = new Map();
    for (const item of items) {
      const group = meta(item);
      if (!groups.has(group.id)) groups.set(group.id, {...group, setups:[]});
      groups.get(group.id).setups.push(makeSetup(item));
    }
    return [...groups.values()];
  }
  function result(groups, errors, note) { return {groups:errors.length ? [] : groups, errors, note}; }

  function centering(sources) {
    const {core, data} = sources;
    if (!core?.findInserts || !core?.cuttingFor || !data?.insert_inventory) throw Error('i-Center catalog and selection core are required.');
    const materials = core.materials(data);
    const forms = [option('A','A · 60° straight cone'), option('AB','A+B · protective countersink'), option('R','R · radius seating')];
    const familyForms = {'DIN332 Form A':'A','DIN332 Form A+B':'AB','DIN332 Form R':'R'};
    function errors(input) {
      return [...errorsForNumbers(input,['pilotDiameter']), ...invalidChoice(input,'standard',['DIN','ANSI'],'Standard'),
        ...(input.standard === 'ANSI' ? [] : invalidChoice(input,'form',forms,'Hole form')), ...invalidChoice(input,'material',materials,'Material')];
    }
    return Object.freeze({
      fields(input = {}) {
        const standard = ['DIN','ANSI'].includes(input.standard) ? input.standard : '';
        const form = standard === 'ANSI' ? '' : forms.some(item => item.value === input.form) ? input.form : '';
        const inserts = core.findInserts(data,{standard,form});
        const diameters = [...new Set(inserts.map(item => item.dimensions.d1))].sort((a,b)=>a-b);
        return [select('standard','Center-hole standard',[all('All listed standards'),option('DIN','DIN 332'),option('ANSI','ANSI · 60°')]),
          ...(standard === 'ANSI' ? [] : [select('form','Hole form',[all('All listed forms'),...forms])]),
          select('pilotDiameter','Pilot diameter d1',[all('All catalog pilot diameters'),...diameters.map(d=>option(d,'Ø' + fmt(d) + ' mm'))],'Uses the exact catalog pilot d1, not the outer countersink diameter.'),
          select('material','Workpiece material',[all('All listed materials'),...materials.map(stock)],'Check grade applications on p. 55 and IC/d1 cutting ranges on p. 67.')];
      },
      filter(input = {}) {
        const invalid = errors(input);
        if (invalid.length) return result([],invalid,'Correct the inputs to continue.');
        const standard = value(input.standard), form = standard === 'ANSI' ? '' : value(input.form), material = value(input.material);
        const rows = core.findInserts(data,{standard,form,diameter:input.pilotDiameter,materialId:material}).filter(insert => !material || core.cuttingFor(data,insert.id,material).row);
        const groups = grouped(rows,insert=>({id:insert.family,name:'i-Center · ' + insert.family,description:'Compare the catalog pilot and IC interface; choose the matching holder in Cutting Data.',image:image('centering')}),insert=>({
          id:insert.id,label:insert.parts_no + ' · IC' + insert.ic + ' · Ø' + fmt(insert.dimensions.d1) + ' mm',
          details:[detail('Pilot d1','Ø' + fmt(insert.dimensions.d1) + ' mm'),detail('IC interface','IC' + insert.ic),detail('Grade',insert.grade_code),...(material?[detail('Applicability',core.gradeListed(data,insert.id,material)?'Catalog p. 55':'Pending manufacturer confirmation')]:[]),detail('Catalog','p. ' + insert.source.printed_page)],
          href:url('ICenter',{standard:insert.family === 'ANSI 60°' ? 'ANSI' : 'DIN',form:familyForms[insert.family],pilotDiameter:insert.dimensions.d1,insertId:insert.id,material})
        }));
        const note=material ? 'Results have a matching IC/d1 cutting row. Confirm grades not listed for this material on p. 55.' : 'Browse exact catalog inserts. Add a material to check whether a matching IC/d1 cutting-table row is available.';
        return result(groups,[],material==='M-stainless'?core.stainlessNotice:note);
      }
    });
  }

  function boring(sources) {
    const {core} = sources;
    if (!core?.normalize || !core?.find || !core?.applicableInserts) throw Error('NineBore catalog and selection core are required.');
    const model = sources.model || core.normalize(sources.inventory,sources.clamping,sources.cutting,sources.confirmed);
    const names = {'99101':'Adjustable straight shank','99121':'Fine-adjustment straight shank','99146':'Quick-change boring bar','99151':'Deep-hole boring bar'};
    return Object.freeze({
      fields() { return [numeric('diameter','Finished hole diameter D'),numeric('depth','Required boring depth','Matched against the catalog L1; clamping and actual assembly remain separate checks.'),select('material','Workpiece material',[all('All listed materials'),...model.materials.map(stock)])]; },
      filter(input = {}) {
        const errors = [...errorsForNumbers(input,['diameter','depth']),...invalidChoice(input,'material',model.materials,'Material')];
        if (errors.length) return result([],errors,'Correct the inputs to continue.');
        const material = value(input.material);
        const found = core.find(model,{diameter:input.diameter,depth:input.depth,material,clamping:'unknown'});
        // 有材質時，至少有同支刀桿明列適材的實體刀片；不把 family wildcard 當確認配對。
        // 只交接一般加工明列且唯一的實體配對；多個合適牌號保留給使用者選擇。
        const pairings = new Map();
        const candidates = found.candidates.filter(candidate => {
          if (!material) return true;
          const options = core.applicableInserts(model,candidate,material)
            .filter(insert=>insert.materialSuitable === true && insert.exactGeometry);
          pairings.set(candidate.id,options.filter(insert=>insert.recommended));
          return options.length > 0;
        });
        const groups = grouped(candidates,item=>({id:item.bar.series,name:'NineBore · ' + item.bar.series,description:names[item.bar.series],image:image('boring')}),item=>({
          id:item.id,label:item.bar.partsNo + ' · Ø' + fmt(item.bar.minD) + '–' + fmt(item.bar.maxD) + ' mm · L1 ' + fmt(item.bar.l1) + ' mm',
          details:[detail('Adjustable hole Ø',fmt(item.bar.minD) + '–' + fmt(item.bar.maxD) + ' mm'),detail('Catalog L1',fmt(item.bar.l1) + ' mm'),detail('Assembly','Choose the actual holder / shank and insert in Cutting Data.'),detail('Catalog','p. ' + item.bar.sourcePage),
            ...(material?[detail('Matching inserts',pairings.get(item.id).map(i=>i.parts+' · '+i.grade).join(' / ') || 'Pending manufacturer confirmation')]:[])],
          href:url('NineBore',{diameter:value(input.diameter),depth:value(input.depth),material,bar:item.id,...(['99101','99121'].includes(item.bar.series)?{holderId:'straight_shank'}:{}),
            ...(pairings.get(item.id)?.length===1 ? {insertId:pairings.get(item.id)[0].id} : {})})
        }));
        const note = !candidates.length ? found.candidates.length && material ? 'No confirmed physical insert / material pairing is listed for these dimensional candidates. Change the material or check the catalog in Cutting Data.' : found.diagnosis?.message : 'This is a diameter, catalog-depth and listed-material preselection; it does not confirm clamping, assembly speed or cutting values.';
        return result(groups,found.errors || [],material && candidates.length ?
          'Inserts shown for regular cutting. Confirm the cutting condition and holder in Cutting Data.' : note || 'No listed bar matches these inputs.');
      }
    });
  }

  function helix(sources) {
    const {core,data} = sources;
    if (!core?.getCandidates || !core?.getSuggestedPresets || !data?.tools) throw Error('NC Helix catalog and selection core are required.');
    const coolantOptions=[option('internal','Through coolant'),option('external','External coolant')];
    return Object.freeze({
      fields() { return [numeric('diameter','Finished hole diameter D'),numeric('depth','Required tool-tip depth L'),select('material','Workpiece material',[all('All listed materials'),...data.materials.map(stock)]),select('coolant','Coolant available',[all('All listed coolant routes'),...coolantOptions])]; },
      filter(input = {}) {
        const errors=[...errorsForNumbers(input,['diameter','depth']),...invalidChoice(input,'material',data.materials,'Material'),...invalidChoice(input,'coolant',coolantOptions,'Coolant')];
        if (errors.length) return result([],errors,'Correct the inputs to continue.');
        const material=value(input.material), coolant=value(input.coolant);
        // 空白僅供探索；以每支實體刀的原範圍端點呼叫核心，不將這些端點帶入網址或冒充客戶需求。
        const tools=data.tools.filter(tool=>core.getCandidates([tool],{diameter:blank(input.diameter)?tool.dmin:input.diameter,depth:blank(input.depth)?tool.maxDepth:input.depth,coolant:coolant||'all'}).length && (!material || (blank(input.diameter) ? tool.table.some(row=>core.getCatalogPresets ? core.getCatalogPresets(tool,material,row.diameter) : row.values?.[material]) : core.getSuggestedPresets(tool,material,input.diameter))));
        const groups=grouped(tools,tool=>({id:tool.series,name:'NC Helix Drill · ' + tool.series,description:tool.coolant==='internal'?'Screw-fit cutter · through coolant':'Cylindrical shank · external coolant',image:image('helix')}),tool=>({
          id:tool.id,label:tool.id + ' · cutter Ø' + fmt(tool.dc) + ' mm',
          details:[detail('Hole range','Ø' + fmt(tool.dmin) + '–' + fmt(tool.dmax) + ' mm'),detail('Catalog maximum depth',fmt(tool.maxDepth) + ' mm'),detail('Insert',tool.insert),
            ...(material?[detail('Grade',core.materialRow(tool,material,input.diameter)?.grade || 'Pending manufacturer confirmation')]:[])],
          href:url('NCHelixDrill',{diameter:value(input.diameter),depth:value(input.depth),material,coolant:coolant||tool.coolant,tool:tool.id})
        }));
        return result(groups,[],blank(input.diameter)||blank(input.depth)?'Browse listed cutters. Enter hole diameter and depth to complete the dimensional preselection.':
          material ? 'The grade follows the selected cutter and material. Confirm reach, active teeth and cutting values in Cutting Data.' : 'Dimensional preselection only. Confirm actual reach, active teeth and cutting values in Cutting Data.');
      }
    });
  }

  function threading(sources) {
    const {core,data}=sources;
    if (!core?.createMccSelector || !data?.rows || !data?.inserts) throw Error('MCC Quick Pick catalog and selection core are required.');
    const selector=core.createMccSelector(data);
    const sides=[option('internal','Internal thread'),option('external','External thread')];
    return Object.freeze({
      fields() { return [select('side','Thread application',[all('Internal and external threads'),...sides]),select('standard','Thread family',[all('All listed thread families'),...data.standards.map(item=>option(item.id,item.label))]),text('query','Thread size / designation','For example M6 × 1 or 1/4-20'),
        select('material','Workpiece material',[all('All listed materials'),...selector.materials.map(stock)])]; },
      filter(input = {}) {
        const material=value(input.material);
        const errors=[...invalidChoice(input,'side',sides,'Thread application'),...invalidChoice(input,'standard',data.standards,'Thread family'),
          ...invalidChoice(input,'material',selector.materials,'Material')];
        if (errors.length) return result([],errors,'Correct the inputs to continue.');
        const rows=(blank(input.side)?['internal','external']:[input.side]).flatMap(side=>selector.getThreads({side,standard:value(input.standard),query:value(input.query)}));
        // 保留 Quick Pick 基本型號交接。完整料號和牌號由切削頁的同一資料表重新核對。
        const candidates=rows.flatMap(row=>selector.getInserts({threadId:row.id}).map(insert=>({
          row,insert,setup:material ? selector.getSetup(row.id,insert.id,material) : null
        }))).filter(item=>!material || item.setup);
        const groups=grouped(candidates,item=>({id:item.row.side + ':' + item.row.standard,name:'MCC · ' + selector.getStandard(item.row.standard).label + ' · ' + item.row.side,description:'Exact Quick Pick thread / insert pairs; no pitch-only extrapolation.',image:image('threading')}),item=>({
          id:item.row.id + ':' + item.insert.id,label:item.row.size + ' · ' + (item.setup?.part || item.insert.id),
          details:[detail('Application',item.row.side==='internal'?'Internal thread':'External thread'),detail('Thread',item.row.size),detail('Insert',item.setup?.part || item.insert.id),detail('Insert diameter','Ø' + fmt(item.insert.diameter) + ' mm'),detail('Quick Pick source','p. ' + item.row.page),
            ...(item.setup ? [detail(item.setup.calculation?'Recommended grade':'Series grade',item.setup.grade)] : [])],
          href:url('MCCThreadMill',{mode:'thread',side:item.row.side,standard:item.row.standard,threadId:item.row.id,insertId:item.insert.id,material})
        }));
        return result(groups,[],material ? 'Grades follow the 55° and 60° thread milling table on p. 97. Check the holder and reach in Cutting Data.' :
          'Choose a material to see the insert grade. Unlisted holder combinations need manufacturer confirmation.');
      }
    });
  }

  const factories={centering,boring,helix,threading};
  return Object.freeze({create(category,sources){if(!Object.hasOwn(factories,category))throw Error('Unsupported verified finder category: ' + category);return factories[category](sources||{});}});
});
