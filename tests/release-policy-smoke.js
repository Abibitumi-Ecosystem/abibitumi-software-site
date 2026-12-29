const assert=require('node:assert/strict');
const {releaseAction,sourceLink}=require('../dist/release-policy');
const catalog=require('../dist/catalog.json');
let passes=0;
function check(name,fn){fn();passes++;console.log('PASS '+name);}
const catalogProduct=(delivery,releaseStatus='stable')=>({releaseStatus,delivery});
check('four existing stable products retained',()=>assert.equal(catalog.filter(x=>x.releaseStatus==='stable').length,4));
check('unverified product delivery suppressed',()=>catalog.forEach(x=>assert.equal(releaseAction(x).url,null)));
check('unverified source link suppressed',()=>catalog.forEach(x=>assert.equal(sourceLink(x),null)));
check('missing release status denied',()=>assert.equal(releaseAction({}).url,null));
check('prerelease denied even with verified delivery',()=>assert.equal(releaseAction(catalogProduct({status:'paid',accessVerified:true,url:'/purchase/example'},'rc')).url,null));
check('explicit same-site free route allowed',()=>assert.equal(releaseAction(catalogProduct({status:'free',accessVerified:true,url:'/downloads/example'})).url,'/downloads/example'));
check('explicit same-site paid route allowed',()=>assert.equal(releaseAction(catalogProduct({status:'paid',accessVerified:true,url:'/purchase/example'})).label,'View purchase options'));
check('unverified paid route denied',()=>assert.equal(releaseAction(catalogProduct({status:'paid',url:'/purchase/example'})).url,null));
check('raw external link denied',()=>assert.equal(releaseAction(catalogProduct({status:'free',accessVerified:true,url:'https://example.invalid/a.zip'})).url,null));
check('scheme-relative route denied',()=>assert.equal(releaseAction(catalogProduct({status:'paid',accessVerified:true,url:'//example.invalid/payment'})).url,null));
check('javascript route denied',()=>assert.equal(releaseAction(catalogProduct({status:'paid',accessVerified:true,url:'javascript:alert(1)'})).url,null));
check('explicit public GitHub source link allowed',()=>assert.equal(sourceLink({sourcePublic:true,repository:'https://github.com/owner/repo'}),'https://github.com/owner/repo'));
check('normalized dot-segment network-path references denied',()=>{
  for(const url of ['/a/..//evil.example','/a/%2e%2e//evil.example','/a/../..//evil.example/x','/a/..///evil.example/x']) {
    assert.equal(releaseAction(catalogProduct({status:'paid',accessVerified:true,url})).url,null,url);
  }
});
check('safe normalized route and query preserved',()=>assert.equal(releaseAction(catalogProduct({status:'paid',accessVerified:true,url:'/purchase/a/../example?plan=annual'})).url,'/purchase/example?plan=annual'));
console.log(passes+' checks passed');
