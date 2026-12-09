/* 共用初篩只描述分類及產品類型；產品名稱、可用狀態與詳細資料仍讀 Cutting Data。 */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;root.FINDER_CATALOG=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const categories={
    centering:{title:'Centering',image:'centering.png',intro:'Choose the center-hole form and pilot diameter. Compare listed inserts before setting the cut.',adapter:'verified',product:'icenter',legacy:'/CuttingData/ICenter/index.html'},
    boring:{title:'Boring',image:'boring.png',intro:'Start with the finished hole and depth. Compare boring-bar families, then check the complete assembly.',adapter:'verified',product:'nine-bore',products:['nine-swiss-boring'],legacy:'/CuttingData/NineBore/index.html'},
    helix:{title:'Helical Drilling',image:'helix.png',intro:'Define the hole and coolant. Select a cutter before setting the helical cutting conditions.',adapter:'verified',product:'nc-helix-drill'},
    threading:{title:'Threading',image:'threading.png',intro:'Choose the thread application and size. Compare listed MCC inserts before opening Cutting Data.',adapter:'verified',product:'mcc-thread-mill'},
    chamfering:{title:'Chamfering & Corner Radii',image:'chamfering.png',intro:'Choose the operation, then compare the listed tools for your edge.',adapter:'chamfer',products:['chamfer-mill','corner-rounding-rc','corner-rounding-r']},
    milling:{title:'Milling',image:'milling.png',intro:'Choose a milling product family, then review its available cutting data.',adapter:'directory',products:['power-mill']},
    deburring:{title:'Deburring',image:'deburring.png',intro:'Choose a deburring product family before reviewing the cutting-data requirements.',adapter:'directory',products:['nc-deburring','mcc-deburring']},
    turning:{title:'Turning',image:'turning.png',intro:'Choose external turning or internal boring, then review the NineSwiss product family.',adapter:'directory',products:['nine-swiss-turning','nine-swiss-boring']},
    er:{title:'ER Taper-Shank Cutter',image:'Ergo.png',intro:'Choose the ER taper-shank system before reviewing product-specific cutting data.',adapter:'directory',products:['ergo-er']}
  };
  const applications={turning:[{value:'turning',label:'External turning',ids:['nine-swiss-turning']},{value:'boring',label:'Internal boring',ids:['nine-swiss-boring']}]};
  function createDirectory(key,products){
    const config=categories[key];
    if(!config)throw Error('Unknown machining category');
    const items=products.filter(p=>(config.products||[]).includes(p.id));
    return {
      fields:function(){
        const fields=[];
        if(applications[key])fields.push({id:'application',label:'Application',type:'select',options:[{value:'',label:'All applications'}].concat(applications[key])});
        fields.push({id:'product',label:'Product family',type:'select',options:[{value:'',label:'All listed families'}].concat(items.map(p=>({value:p.id,label:p.name}))),hint:'This selects a product family; dimensions and material compatibility are not verified here.'});
        return fields;
      },
      filter:function(values){
        const errors=[];
        if(values.product&&!items.some(p=>p.id===values.product))errors.push('Choose a listed product family.');
        const app=applications[key]?.find(a=>a.value===values.application);
        if(values.application&&!app)errors.push('Choose a listed application.');
        const selected=errors.length?[]:items.filter(p=>(!values.product||values.product===p.id)&&(!app||app.ids.includes(p.id)));
        return {errors:errors,groups:selected.map(p=>({id:p.id,name:p.name,image:'/img/'+config.image,description:p.summary,status:'review',setups:[{id:p.id,label:p.name,details:[{label:'Cutting data',value:p.status==='Available'?'Available':'Being prepared'},{label:'Scope',value:'Product-type selection only; no dimensional or material match is claimed.'}],href:'/CuttingData/product.html?product='+encodeURIComponent(p.id),actionLabel:'View cutting data status'}]})),note:'Only product types are filtered. Verified dimensions, material pairing and cutting conditions are not yet available for these families.'};
      }
    };
  }
  return {categories:categories,createDirectory:createDirectory};
});
