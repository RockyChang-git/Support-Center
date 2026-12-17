/* 未完成工具仍有明確的 Cutting Data 目的頁；狀態與待備資料共用首頁產品清單。 */
(async function(){
  'use strict';
  const $=id=>document.getElementById(id),id=new URLSearchParams(location.search).get('product'),product=CUTTING_DATA_PRODUCTS.find(p=>p.id===id);
  // 舊書籤仍保留原料號和條件，只有已知產品能進到對應工具。
  if(product?.catalogHref){
    const query=new URLSearchParams(location.search);
    query.delete('product');
    location.replace(product.catalogHref+(query.size?'?'+query:'')+location.hash);
    return;
  }
  if(!product){$('statusTitle').textContent='Product not found';$('statusNote').textContent='Choose a listed product from Cutting Data.';}
  else{
    document.title=product.name+' | Cutting Data';$('productCrumb').textContent=product.name;$('productTitle').textContent=product.name;$('productSummary').textContent=product.summary;$('productImage').src=product.image;
    if(product.catalog){
      $('productKind').textContent='NINE9 · CATALOG DATA';
      $('productContent').hidden=true;
      $('catalogContent').hidden=false;
      $('resourceLink').href=product.href.split('#')[0];
      window.NINE9_CATALOG.open(product);
    }else{
      const available=product.status==='Available';$('statusTitle').textContent=available?'Cutting tool available':'Cutting data being prepared';
      $('statusNote').textContent=available?'Continue to the product tool to choose the exact setup and cutting conditions.':'The product family is selected. Verified dimensional filters, material pairings and cutting calculations are not yet available here. Review the product resources before confirming a setup.';
      $('productDetails').replaceChildren(...product.details.map(text=>{const li=document.createElement('li');li.textContent=text;return li;}));
      const action=$('productAction');action.hidden=false;action.href=product.href;action.textContent=available?'Open cutting tool':'View product resources';
    }
  }
  async function layout(part){const response=await fetch('/'+part+'/'+part+'.html');if(!response.ok)return;$(part+'-placeholder').innerHTML=await response.text();if(part==='header'){const button=$('mobileMenuBtn'),nav=$('topNav');button?.setAttribute('aria-controls','topNav');button?.setAttribute('aria-expanded','false');button?.addEventListener('click',()=>{const open=nav.classList.toggle('active');button.setAttribute('aria-expanded',String(open));button.setAttribute('aria-label',open?'Close Menu':'Open Menu');});}}
  await Promise.all([layout('header'),layout('footer')]).catch(()=>{});
})();
