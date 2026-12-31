// The actual storefront renderer must preserve exact minor units and fail closed
// on unexpected commerce metadata; no network or real purchasing is exercised.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const policy=require('../dist/release-policy');
const catalog=require('../dist/catalog.json');
const elements=new Map();
function element(id){
  if(!elements.has(id))elements.set(id,{textContent:'',innerHTML:'',hidden:false,
    addEventListener(){},querySelector(){return element(id+':child');},querySelectorAll(){return [];},close(){}});
  return elements.get(id);
}
const context=vm.createContext({
  AbibitumiReleasePolicy:policy,document:{getElementById:element,querySelectorAll(){return [];}},
  window:{matchMedia(){return {matches:true};}},location:{hash:''},
  fetch(){return new Promise(()=>{});}
});
vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/app.js'),'utf8'),context);
function call(name,...args){context.testArgs=args;return vm.runInContext(name+'(...testArgs)',context);}
function valid(plans){
  return {releaseStatus:'stable',slug:'test',name:'Test support',
    pricing:{status:'planned',currency:'USD',term:'annual-manual',serviceScope:'official_updates_support',license:'GPL',notice:'Annual updates',plans}};
}
function plan(id,siteCount,amountMinor){return {id,siteCount,amountMinor,purchasable:false};}
const checks=[];
function check(label,test){checks.push([label,test]);}
const p=valid([plan('ten',10,32000),plan('one',1,24999),plan('three',3,28001)]);
check('24999 minor units render exact US$249.99, never rounded up',()=>assert.match(call('plannedPrice',p),/US\$249\.99/));
check('From price is minimum regardless of plan array ordering',()=>assert(!call('plannedPrice',p).includes('$320')));
check('fractional cents in plan cards remain exact',()=>{const html=call('planMarkup',p);assert.match(html,/US\$280\.01/);assert.match(html,/US\$249\.99/);});
check('same exact selected amount and preview-only notice',()=>{element('selectedPlan').textContent='';call('previewPlan',p,'one');assert.match(element('selectedPlan').textContent,/US\$249\.99\/year/);assert.match(element('selectedPlanDetail').textContent,/No payment collected/);});
check('existing 12 approved whole-dollar prices and all preview actions remain unchanged',()=>{
  for(const product of catalog){const html=call('planMarkup',product);
    for(const item of product.pricing.plans){assert(html.includes('US$'+(item.amountMinor/100)));assert(html.includes(item.id));assert.equal(item.purchasable,false);}
    assert.equal(policy.releaseAction(product).url,null);
  }
});

check('selected-plan inquiry opens only the official support mailbox with native plan identity, not payment',()=>{call('previewPlan',p,'ten');const href=element('selectedPlanInquiry').href;assert(href.startsWith('mailto:support@abibitumi.com?'));assert(decodeURIComponent(href).includes('Plan: ten'));assert(decodeURIComponent(href).includes('Supported sites: 10'));assert(!href.includes('checkout'));});
const cases=[
  ['non-annual term',p=>p.pricing.term='monthly-auto'],
  ['wrong paid service scope',p=>p.pricing.serviceScope='software_license'],
  ['purchasable plan',p=>p.pricing.plans[0].purchasable=true],
  ['missing purchase gate',p=>delete p.pricing.plans[0].purchasable],
  ['fractional minor units',p=>p.pricing.plans[0].amountMinor=4999.5],
  ['negative price',p=>p.pricing.plans[0].amountMinor=-1],
  ['string price',p=>p.pricing.plans[0].amountMinor='4999'],
  ['zero price',p=>p.pricing.plans[0].amountMinor=0],
  ['duplicate plan ID',p=>p.pricing.plans[1].id=p.pricing.plans[0].id],
  ['duplicate site scope',p=>p.pricing.plans[1].siteCount=p.pricing.plans[0].siteCount],
  ['invalid site scope',p=>p.pricing.plans[0].siteCount=0],
  ['missing terms notice',p=>delete p.pricing.notice],
  ['nonstable release',p=>p.releaseStatus='rc'],
  ['empty plan list',p=>p.pricing.plans=[]],
  ['missing plans',p=>delete p.pricing.plans],
];
for(const [label,mutate] of cases){
  check(label+' fails closed: no amount, preview buttons or selected-plan mutation',()=>{
    const q=JSON.parse(JSON.stringify(p));mutate(q);
    assert.equal(call('plannedPrice',q),'');
    assert.equal(call('planMarkup',q),'');
    element('selectedPlan').textContent='UNCHANGED';context.location.hash='';
    call('previewPlan',q,'ten');
    assert.equal(element('selectedPlan').textContent,'UNCHANGED');
    assert.equal(context.location.hash,'');
  });
}
let failed=0;
for(const [name,test] of checks){try{test();console.log('PASS '+name);}catch(error){failed++;console.log('FAIL '+name+': '+error.message.split('\n')[0]);}}
console.log(checks.length+' checks, '+failed+' failures');
process.exitCode=failed?1:0;
