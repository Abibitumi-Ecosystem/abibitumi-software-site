const state={products:[],category:"All",query:"",sort:"featured"};
const el=id=>document.getElementById(id);
const esc=value=>String(value).replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"}[char]));

function deliveryMarkup(product){
  const action=AbibitumiReleasePolicy.releaseAction(product);
  return action.url ? `<a class="download" href="${esc(action.url)}">${esc(action.label)}</a>`
    : `<span class="access-status">${esc(action.label)}</span>`;
}

function card(product){
  return `<article class="product">
    <div class="product-top ${esc(product.slug)}"><span class="icon">${esc(product.icon)}</span><span class="badge">STABLE</span></div>
    <div class="product-body">
      <div class="meta">${esc(product.category)} · v${esc(product.version)}</div>
      <h3>${esc(product.name)}</h3><p>${esc(product.summary)}</p>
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
  <div class="product-actions">${AbibitumiReleasePolicy.sourceLink(product)?`<a href="${esc(AbibitumiReleasePolicy.sourceLink(product))}" target="_blank" rel="noopener">View source ↗</a>`:""}${deliveryMarkup(product)}</div>`;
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
