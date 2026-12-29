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
  return {releaseAction,sourceLink};
});
