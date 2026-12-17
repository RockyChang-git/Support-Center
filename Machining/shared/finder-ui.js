/* 分類只決定操作順序、圖示、範例與比對欄位。是否適用一律交由正式 adapter 判斷。 */
(function(root) {
  'use strict';
  const settings = {
    centering:{
      heading:'Matching inserts', visual:'form', art:'centering',
      examples:[['DIN 332 · A+B · Ø2.5 mm',{standard:'DIN',form:'AB',pilotDiameter:'2.5'}],
        ['ANSI · 60° · Ø1.98 mm',{standard:'ANSI',pilotDiameter:'1.98'}]]
    },
    boring:{
      heading:'Matching bars', dimensions:true,
      examples:[['Ø5 × 15 mm',{diameter:'5',depth:'15'}],['Ø8 × 12 mm',{diameter:'8',depth:'12'}]]
    },
    helix:{
      heading:'Matching cutters',dimensions:true,visual:'coolant',art:'helix',
      examples:[['Ø20 × 30 mm · 99321',{diameter:'20',depth:'30',coolant:'external'}],
        ['Ø20 × 50 mm · 99323',{diameter:'20',depth:'50',coolant:'internal'}]]
    },
    threading:{
      heading:'Thread and insert pairs', visual:'side', art:'threading',
      examples:[['M6 × 1 · M',{query:'M6 × 1',standard:'M',side:'internal',material:'stainless'}],['MF 6 × 0.75 · N',{query:'MF 6 × 0.75',standard:'MF',material:'nonferrous'}],['UNC 1/4-20',{query:'1/4-20',standard:'UNC'}]]
    },
    turning:{
      heading:'Matching setups',visual:'application',art:'turning',
      examples:[['DM12 · VBGT110304',{application:'turning',dmInsert:'VBGT110304'}],
        ['DM12 · N · XP9001',{application:'parting',material:'al-cu'}],
        ['DL06 · CC…03 · Ø20 mm',{application:'boring',dlHolder:'20',dlFit:'6'}],
        ['DL08 · CC…04 · Ø22 mm',{application:'boring',dlHolder:'22',dlFit:'8'}]]
    },
    er:{
      heading:'Matching cutters',visual:'erApplication',
      examples:[['i-Center · ER16',{erApplication:'icenter',taper:'ER16'}],
        ['Power Mill · ER16 · Ø10 mm · M',{erApplication:'power',taper:'ER16',erDiameter:'10',material:'2'}]]
    },
    chamfering:{
      heading:'Matching setups',visual:'application',art:'chamfer',
      examples:[['ACE · 90° · C0.5',{application:'chamfering',product:'ace',angle:'90',width:'0.5'}],
        ['Chamfer Mill · 45° · Ø8 mm · SUS304',{application:'back-chamfering',diameter:'8',material:'不鏽鋼'}],
        ['RC · R1.0 mm · M',{application:'rounding',product:'corner-rounding-rc',radius:'1.0 mm',rcMaterial:'不鏽鋼'}],
        ['R · R2.0 mm · K',{application:'rounding',product:'corner-rounding-r',side:'front',radius:'2',material:'鑄鐵'}],
        ['R / RC · R1.0 mm',{application:'rounding',radius:'1.0 mm'}]]
    }
  };
  const erImages = {icenter:'centering',x060:'engraving',multi:'spotting',chamfer:'chamfering',power:'milling'};
  function image(key,id,value) {
    const config=settings[key];
    if (id!==config.visual || !value) return '';
    return key==='er' ? '/img/'+erImages[value]+'.png' : '../shared/operation-images/'+config.art+'-'+value+'.svg';
  }

  // 首層只顯示能直接決定工法的欄位，特殊系列的尺寸改用具名展開區。
  function sections(key,fields,values) {
    const map=new Map(fields.map(f=>[f.id,f])), list=[];
    function take(ids,title='',kind='') {
      const items=ids.map(id=>map.get(id)).filter(Boolean);
      items.forEach(f=>map.delete(f.id));
      if (items.length) list.push({items,title,kind});
    }
    if (key==='threading') take(['side','query','standard']);
    if (key==='helix') take(['coolant']);
    if (settings[key].dimensions) take(['diameter','depth'],'Hole dimensions','dimensions');
    if (key==='turning') {
      take(['application','product']);
      const collapse=!values.application && !values.product;
      take(['material']);
      take(['dmShank','dmInsert'],collapse?'DM12 · Shank and insert':'');
      take(['dlHolder','dlFit','dlDiameter'],collapse?'DL · Bar and holder':'');
    }
    if (key==='chamfering') {
      take(['application','product']);
      if (map.has('angle')) {
        take(['angle','width','diameter','material','reference'],values.product || values.application ? '' : 'ACE / NC · Chamfer geometry');
      } else if (map.has('radius')) {
        take(['side','unit','radius']);
        take(['material','rcMaterial']);
        take(['series','grade','holder'],'More filters');
      } else take(['material']);
    }
    if (key==='er') {
      take(['erApplication','taper']);
      take(['material']);
      if (!values.erApplication || values.erApplication==='power' || values.erDiameter) take(['erDiameter']);
      else map.delete('erDiameter');
    }
    take([...map.keys()]);
    return list;
  }

  // 以型錄原有的欄位名稱配對數據。主料號與配對零件分行，避免長字串在窄螢幕被截斷。
  function columns(key,group) {
    const set=group.setups;
    const field=(label,source=label)=>({label,read:s=>s.details.find(d=>d.label===source)?.value});
    const identity=(label,idx=0,sub)=>({label,read:s=>s.label.split(' · ')[idx],
      sub:sub===undefined ? null : s=>s.label.split(' · ')[sub]});
    const available=(...cols)=>cols.filter(c=>set.some(s=>c.read(s)));
    switch(key) {
      // 刀片本身的牌號可查；IC/d1 對照並不代表該牌號通過材料認證。
      case 'centering':return [identity('Insert'),field('Pilot d1'),field('IC interface'),
        set.some(field('Applicability').read) ? {...field('Grade'),sub:field('Applicability').read} : field('Grade')];
      case 'boring':return [identity('Bar'),field('Adjustable hole Ø'),field('Catalog L1'),
        set.some(field('Matching inserts').read) ? field('Matching inserts') : field('Catalog page','Catalog')];
      case 'helix':return [identity('Cutter',0,1),field('Hole range'),field('Max. depth','Catalog maximum depth'),
        set.every(field('Grade').read) ? {...field('Matching inserts','Insert'),sub:field('Grade').read} : field('Insert')];
      case 'threading':{
        // UNC 與 NPT 的部分刀片只有系列參考值，直接在同列註明未核准的配對。
        const listed=field('Recommended grade').read, reference=field('Series grade').read;
        const grade=s=>listed(s)||reference(s);
        return [field('Thread'),set.every(grade)?{...field('Insert'),sub:grade}:field('Insert'),
          field('Insert diameter'),set.some(reference)
            ? {...field('Quick Pick source'),sub:s=>reference(s)?'Pending manufacturer confirmation':'Catalog p. 95'}
            : field('Quick Pick source')];
      }
      case 'turning':return group.id==='nine-swiss-turning'
        ? available(identity('Head / holder',0,2),field('Insert'),field('Recommended grade'),field('Shank'),field('Holder length'))
        : [identity('Bar / holder',0,1),field('Catalog Ød'),field('Bar clamping Ø'),field('Holder shank ØD'),field('Insert seat')];
      case 'er':return available(identity('Model',0,1),field(set.some(field('Listed grades').read)?'Listed grades':'Application'),field('Interface'),field('Nut thread'),field('Cutter Ø'));
      case 'chamfering':
        if (group.id==='ace') return available(identity('Insert',0,1),field('Recommended grade'),field('Contact Ø','Modeled contact-diameter band'),field('Max. width','Maximum horizontal width'),field('At this width','D range at this width'));
        if (group.id==='nc') return available(identity('Insert / holder',0,1),field('Grade'),identity('Included point angle α',2),field('Cutting Ø','Catalog cutting-diameter band'),field('Shank diameter'),field('At this width','Nominal D range at this width'));
        if (group.id==='chamfer-mill') return available(identity('Insert / holder',0,1),field('Recommended grade'),field('Catalog ØC'),field('Mounting'),field('Shank / thread × L'));
        return available(identity('Insert / holder',0,group.id==='corner-rounding-rc'?2:1),field('Radius'),field('Insert order code'),
          group.id==='corner-rounding-rc'?identity('Insert grade',1):field('Machining side'),field('Recommended grade'));
    }
  }

  function narrow(groups,values) {
    const phrase=String(values.lookup||'').trim().toLowerCase();
    return groups.filter(g=>!values.seriesId || values.seriesId===g.id).map(g=>{
      const setups=g.setups.filter(s=>!phrase || [s.label,...s.details.map(d=>d.value)].some(t=>t.toLowerCase().includes(phrase)));
      const selected=values['pick_'+g.id];
      const index=selected ? setups.findIndex(s=>s.id===selected) : -1;
      if(index>0) setups.unshift(...setups.splice(index,1));
      return {...g,setups};
    }).filter(g=>g.setups.length);
  }
  const api={settings,sections,image,columns,narrow};
  if(typeof module==='object' && module.exports) module.exports=api;
  else root.FINDER_UI=api;
})(globalThis);
