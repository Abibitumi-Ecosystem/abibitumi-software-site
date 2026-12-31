/* A stable release is not proof of public or paid customer delivery. */
(function(root,factory){
  const policy=factory();
  if(typeof module==='object'&&module.exports)module.exports=policy;
  else root.AbibitumiReleasePolicy=policy;
})(typeof globalThis==='object'?globalThis:this,function(){
  function sameSitePath(value){
    if(typeof value!=='string'||!value.startsWith('/')||value.startsWith('//')||value.includes('\\'))return null;
    try{
      const url=new URL(value,'https://catalog.invalid');
      // Dot segments can normalize a relative path into a network-path reference.
      // Validate the returned href as well as the parsed URL's origin.
      return url.origin==='https://catalog.invalid'&&!url.username&&!url.password&&!url.hash
        && url.pathname!=='/'&&!url.pathname.startsWith('//') ? url.pathname+url.search:null;
    }catch{return null;}
  }
  function releaseAction(product){
    if(!product||product.releaseStatus!=='stable')return {label:'Release not verified',url:null};
    const delivery=product.delivery||{};
    const url=delivery.accessVerified===true?sameSitePath(delivery.url):null;
    if(url&&delivery.status==='free')return {label:'Get verified download',url};
    if(url&&delivery.status==='paid')return {label:'View purchase options',url};
    return {label:'Customer access pending',url:null};
  }
  function sourceLink(product){
    if(!product||product.sourcePublic!==true||typeof product.repository!=='string')return null;
    try {
      const url=new URL(product.repository);
      return url.origin==='https://github.com'&&!url.username&&!url.password
        && url.pathname.split('/').filter(Boolean).length===2 ? url.href:null;
    } catch{return null;}
  }
  // Planned support pricing must stay preview-only and must describe the
  // approved annual, manually renewed service, not a software purchase.
  function plannedPricing(product){
    if(!product||product.releaseStatus!=='stable')return null;
    const p=product.pricing;
    if(!p||p.status!=='planned'||p.currency!=='USD'||p.term!=='annual-manual'
      ||p.serviceScope!=='official_updates_support'||typeof p.license!=='string'||!p.license.trim()
      ||typeof p.notice!=='string'||!p.notice.trim()||!Array.isArray(p.plans)||!p.plans.length)return null;
    const ids=new Set(),sites=new Set(),plans=[];
    for(const plan of p.plans){
      if(!plan||typeof plan.id!=='string'||!/^[-a-zA-Z0-9_]{1,128}$/.test(plan.id)
        ||!Number.isSafeInteger(plan.siteCount)||plan.siteCount<1
        ||!Number.isSafeInteger(plan.amountMinor)||plan.amountMinor<1
        ||plan.purchasable!==false||ids.has(plan.id)||sites.has(plan.siteCount))return null;
      ids.add(plan.id);sites.add(plan.siteCount);
      plans.push({id:plan.id,siteCount:plan.siteCount,amountMinor:plan.amountMinor,purchasable:false});
    }
    plans.sort((a,b)=>a.siteCount-b.siteCount);
    return {license:p.license,notice:p.notice,plans,minAmountMinor:plans.reduce((minimum,plan)=>Math.min(minimum,plan.amountMinor),plans[0].amountMinor)};
  }
  function formatUsdMinor(minor){
    if(!Number.isSafeInteger(minor)||minor<1)return null;
    const cents=BigInt(minor),whole=cents/100n,remainder=cents%100n;
    const dollars=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0}).format(whole);
    return remainder===0n?dollars:dollars+'.'+String(remainder).padStart(2,'0');
  }
  return {releaseAction,sourceLink,plannedPricing,formatUsdMinor};
});
