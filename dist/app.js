const state={products:[],category:"All",query:"",sort:"featured"};
const el=id=>document.getElementById(id);
const esc=value=>String(value).replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"}[char]));

function deliveryMarkup(product){
  const action=AbibitumiReleasePolicy.releaseAction(product);
  return action.url ? `<a class="download" href="${esc(action.url)}">${esc(action.label)}</a>`
    : `<span class="access-status">${esc(action.label)}</span>`;
}

function money(minor){return AbibitumiReleasePolicy.formatUsdMinor(minor);}
function plannedPrice(product){const p=AbibitumiReleasePolicy.plannedPricing(product);if(!p)return "";return `<p class="planned-price"><strong>From US${esc(money(p.minAmountMinor))}</strong> / year <span>Planned update &amp; support</span></p>`;}
function planMarkup(product){const p=AbibitumiReleasePolicy.plannedPricing(product);if(!p)return "";return `<section class="plan-options"><h3>Annual update &amp; support plans</h3><p class="license-note">${esc(p.license)}. ${esc(p.notice)}</p><div class="plan-grid">${p.plans.map(plan=>`<button type="button" class="plan" data-plan="${esc(plan.id)}"><span>${esc(plan.siteCount)} site${plan.siteCount===1?"":"s"}</span><strong>US${esc(money(plan.amountMinor))}</strong><small>Preview plan</small></button>`).join("")}</div><p class="fine">Planned annual fee, renewed manually. Purchase not open yet.</p></section>`;}
function licensingInquiryHref(product,plan){const subject="Abibitumi Software licensing inquiry — "+product.name;const body="Product: "+product.name+"\nPlan: "+plan.id+"\nSupported sites: "+plan.siteCount+"\n\nI would like information about availability and official update/support terms.\n";return "mailto:support@abibitumi.com?subject="+encodeURIComponent(subject)+"&body="+encodeURIComponent(body);}
function previewPlan(product,id){const p=AbibitumiReleasePolicy.plannedPricing(product);const plan=p?.plans.find(x=>x.id===id);if(!plan)return;el("selectedPlan").textContent=product.name+" — "+plan.siteCount+" supported site"+(plan.siteCount===1?"":"s")+" — US"+money(plan.amountMinor)+"/year";el("selectedPlanDetail").textContent="Preview only. Official update and support term; manual renewal. No payment collected.";el("selectedPlanInquiry").href=licensingInquiryHref(product,plan);el("details").close();location.hash="checkout";}
function card(product){
  return `<article class="product">
    <div class="product-top ${esc(product.slug)}"><span class="icon">${esc(product.icon)}</span><span class="badge">STABLE</span></div>
    <div class="product-body">
      <div class="meta">${esc(product.category)} · v${esc(product.version)}</div>
      <h3>${esc(product.name)}</h3><p>${esc(product.summary)}</p>
      ${plannedPrice(product)}
      <div class="tags">${product.tags.map(tag=>`<span>${esc(tag)}</span>`).join("")}</div>
      <div class="product-actions">
        <button data-details="${esc(product.slug)}">Details</button>
        ${deliveryMarkup(product)}
      </div>
    </div>
  </article>`;
}

function render(){
  let products=state.products.filter(product=>{
    const haystack=[product.name,product.category,product.summary,...product.tags,...product.features].join(" ").toLowerCase();
    return (state.category==="All"||product.category===state.category)&&haystack.includes(state.query.toLowerCase());
  });
  if(state.sort==="name")products.sort((a,b)=>a.name.localeCompare(b.name));
  if(state.sort==="newest")products.sort((a,b)=>b.date.localeCompare(a.date));
  el("productGrid").innerHTML=products.map(card).join("");
  el("resultCount").textContent=`${products.length} plugin${products.length===1?"":"s"}`;
  el("empty").hidden=products.length!==0;
  document.querySelectorAll("[data-details]").forEach(button=>button.addEventListener("click",()=>showDetails(button.dataset.details)));
}

function showDetails(slug){
  const product=state.products.find(item=>item.slug===slug); if(!product)return;
  el("detailBody").innerHTML=`<span class="kicker">${esc(product.category)}</span><h2>${esc(product.name)}</h2><p>${esc(product.summary)}</p>
  <ul class="detail-list">${product.features.map(feature=>`<li>✓ ${esc(feature)}</li>`).join("")}</ul>
  <p><b>Version:</b> ${esc(product.version)} &nbsp; <b>Released:</b> ${esc(product.date)}</p>
  ${planMarkup(product)}<div class="product-actions">${AbibitumiReleasePolicy.sourceLink(product)?`<a href="${esc(AbibitumiReleasePolicy.sourceLink(product))}" target="_blank" rel="noopener">View source ↗</a>`:""}${deliveryMarkup(product)}</div>`;
  el("detailBody").querySelectorAll("[data-plan]").forEach(button=>button.addEventListener("click",()=>previewPlan(product,button.dataset.plan)));
  el("details").showModal();
}

async function init(){
  try{
    state.products=await fetch("catalog.json").then(response=>{if(!response.ok)throw new Error("Catalog unavailable");return response.json()}).then(products=>products.filter(product=>product.releaseStatus==="stable"));
    const categories=["All",...new Set(state.products.map(product=>product.category))];
    el("filters").innerHTML=categories.map(category=>`<button class="filter ${category==="All"?"active":""}" data-category="${esc(category)}">${esc(category)}</button>`).join("");
    el("pluginCount").textContent=state.products.length;
    document.querySelectorAll("[data-category]").forEach(button=>button.addEventListener("click",()=>{
      state.category=button.dataset.category;document.querySelectorAll(".filter").forEach(item=>item.classList.toggle("active",item===button));render();
    }));
    render();
  }catch(error){el("empty").hidden=false;el("empty").textContent="The catalog could not be loaded. Please refresh the page."}
}
el("search").addEventListener("input",event=>{state.query=event.target.value.trim();render()});
el("sort").addEventListener("change",event=>{state.sort=event.target.value;render()});
el("details").querySelector(".close").addEventListener("click",()=>el("details").close());
el("details").addEventListener("click",event=>{if(event.target===el("details"))el("details").close()});
el("year").textContent=new Date().getFullYear();
init();

/* Progressive decorative motion, no content hidden if JS fails. */
(() => {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  document.documentElement.classList.add('motion-enabled');
  const observed = document.querySelectorAll('.manifesto,.catalog,.commerce,.standards');
  const observer = new IntersectionObserver(entries => entries.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add('entered');
    observer.unobserve(e.target);
  }), {threshold: .12});
  observed.forEach(el => observer.observe(el));
  document.querySelectorAll('a[href^="#"]').forEach(link => link.addEventListener('click', () => {
    const target = document.querySelector(link.getAttribute('href'));
    if (!target) return;
    target.classList.remove('section-transition');
    requestAnimationFrame(() => requestAnimationFrame(() => target.classList.add('section-transition')));
  }));
})();
