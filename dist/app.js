"use strict";
const products = [
  {id:"flat",name:"Flat White",category:"Hot coffee",price:360,milk:true,size:true,description:"Double espresso, silky steamed milk, beautifully balanced.",image:"flat.webp"},
  {id:"espresso",name:"Double Espresso",category:"Hot coffee",price:240,milk:false,size:false,description:"A rich, concentrated shot with a smooth, lingering finish.",image:"espresso.webp"},
  {id:"iced",name:"Iced Latte",category:"Cold drinks",price:420,milk:true,size:true,description:"Our espresso poured over ice and your choice of milk.",image:"iced.webp"},
  {id:"matcha",name:"Iced Matcha",category:"Cold drinks",price:480,milk:true,size:true,description:"Smooth matcha, cold milk and a refreshing earthy finish.",image:"matcha.webp"},
  {id:"croissant",name:"Butter Croissant",category:"Bakery",price:290,milk:false,size:false,description:"Golden, flaky layers with a soft buttery centre.",image:"croissant.webp"},
  {id:"bun",name:"Cinnamon Bun",category:"Bakery",price:340,milk:false,size:false,description:"A soft cinnamon swirl finished with a light vanilla glaze.",image:"bun.webp"}
];
const $ = selector => document.querySelector(selector);
const money = amount => new Intl.NumberFormat("en-IE",{style:"currency",currency:"EUR"}).format(amount/100);
const el = (tag, cls, content) => {
  const node=document.createElement(tag); if(cls) node.className=cls;
  if(content !== undefined) node.textContent=content; return node;
};
const getProduct = id => products.find(p=>p.id===id);
const isDrink = p => p.category!=="Bakery";
const STORE="morning-bean-v1";
let saved;
try { saved=JSON.parse(localStorage.getItem(STORE)||"{}"); } catch { saved={}; }
function validCart(value){
  if(!Array.isArray(value))return [];
  return value.filter(x=>{
    const p=getProduct(x?.id);
    return p && Number.isInteger(x.qty) && x.qty>=1 && x.qty<=25 &&
      (p.size?["Regular","Large"].includes(x.size):x.size==="Standard") &&
      (p.milk?["Whole","Oat","Almond"].includes(x.milk):x.milk==="None");
  }).map(x=>({id:x.id,size:x.size,milk:x.milk,qty:x.qty}));
}
let cart=validCart(saved?.cart), stamps=Number.isSafeInteger(saved?.stamps)&&saved.stamps>=0?Math.min(saved.stamps,100000):0;
function save(){try{localStorage.setItem(STORE,JSON.stringify({cart,stamps}));}catch{/* Session remains functional without persistence. */}}
const linePrice = line => getProduct(line.id).price+(line.size==="Large"?70:0)+(["Oat","Almond"].includes(line.milk)?40:0);
const key = line => [line.id,line.size,line.milk].join("|");
let activeFilter="All";
function renderProducts(){
  const view=products.filter(p=>activeFilter==="All"||p.category===activeFilter);
  $("#results-count").textContent=view.length+" items";
  $("#products").replaceChildren(...view.map(p=>{
    const card=el("article","product-card");
    const thumb=el("div","product-thumb");const image=el("img");image.src="assets/"+p.image;image.alt=p.name;image.loading="lazy";thumb.append(image);
    const info=el("div","product-info");
    const bottom=el("div","product-bottom");const add=el("button","add","Add to order");add.type="button";add.setAttribute("aria-label","Add "+p.name+" to order");add.addEventListener("click",()=>openProduct(p,add));
    bottom.append(el("span","price",money(p.price)),add);
    info.append(el("p","product-type",p.category),el("h3","",p.name),el("p","product-description",p.description),bottom);card.append(thumb,info);return card;
  }));
}
document.querySelectorAll("[data-filter]").forEach(button=>button.addEventListener("click",()=>{
  activeFilter=button.dataset.filter;document.querySelectorAll("[data-filter]").forEach(b=>b.setAttribute("aria-pressed",String(b===button)));renderProducts();
}));
renderProducts();
function renderRewards(){
  $("#stamps").replaceChildren(...Array.from({length:8},(_,i)=>{
    const filled=stamps>=8||i<stamps;const stamp=el("span","stamp"+(filled?" filled":""),filled?"✳":String(i+1));
    stamp.setAttribute("aria-label","Stamp "+(i+1)+(filled?", earned":", not earned"));return stamp;
  }));
  const rewards=Math.floor(stamps/8);
  $("#reward-status").textContent=rewards?rewards+" free "+(rewards===1?"drink":"drinks")+" ready":stamps+" of 8 stamps";
  $("#reward-message").textContent=rewards?"Redeem at checkout.":(stamps===0?"Your first cup awaits.":(8-stamps)+" to your next free drink.");
}
function renderBag(){const count=cart.reduce((n,x)=>n+x.qty,0);$("#cart-count").textContent=count;$("#order-item-count").textContent="("+count+")";document.querySelector("[data-cart]").setAttribute("aria-label","Open order, "+count+" items");}
renderRewards();renderBag();
let toastTimer;
function notify(message){const toast=$("#toast");toast.textContent=message;toast.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>toast.hidden=true,2400);}
const productDialog=$("#product-dialog"), cartDialog=$("#cart-dialog"), productForm=$("#product-form");
let selectedProduct, quantity=1, productTrigger, cartTrigger;
function selectedLine(){
  const form=new FormData(productForm);
  return {id:selectedProduct.id,size:selectedProduct.size?form.get("size"):"Standard",milk:selectedProduct.milk?form.get("milk"):"None",qty:quantity};
}
function renderProductPrice(){
  $("#product-qty").textContent=quantity;$("#qty-minus").disabled=quantity<=1;$("#qty-plus").disabled=quantity>=25;$("#product-price").textContent=money(linePrice(selectedLine())*quantity);
}
function openProduct(p,trigger){
  selectedProduct=p;productTrigger=trigger;quantity=1;productForm.reset();
  $("#product-image").src="assets/"+p.image;$("#product-image").alt=p.name;$("#product-category").textContent=p.category;$("#product-title").textContent=p.name;$("#product-description").textContent=p.description;
  $("#size-options").hidden=!p.size;$("#milk-options").hidden=!p.milk;renderProductPrice();productDialog.showModal();
}
productForm.addEventListener("change",renderProductPrice);
$("#qty-minus").addEventListener("click",()=>{quantity=Math.max(1,quantity-1);renderProductPrice();});
$("#qty-plus").addEventListener("click",()=>{quantity=Math.min(25,quantity+1);renderProductPrice();});
productForm.addEventListener("submit",event=>{
  event.preventDefault();const line=selectedLine(),existing=cart.find(x=>key(x)===key(line));
  if(existing){if(existing.qty+line.qty>25){notify("Maximum 25 of the same item per order.");return;} existing.qty+=line.qty;}else cart.push(line);
  save();renderBag();productDialog.close();notify(line.qty+" × "+selectedProduct.name+" added to your order");
});
function eligibleReward(){return stamps>=8&&cart.some(line=>isDrink(getProduct(line.id)));}
function totals(){
  const sub=cart.reduce((n,line)=>n+linePrice(line)*line.qty,0);
  const free=eligibleReward()&&$("#redeem-reward").checked?Math.min(...cart.filter(line=>isDrink(getProduct(line.id))).map(line=>linePrice(line))):0;
  return {sub,free,total:sub-free,drinks:cart.filter(line=>isDrink(getProduct(line.id))).reduce((n,line)=>n+line.qty,0)};
}
function updateTotals(){
  const t=totals();$("#subtotal").textContent=money(t.sub);$("#discount-row").hidden=!t.free;$("#discount").textContent="−"+money(t.free);$("#total").textContent=money(t.total);
}
function changeCart(k,delta){
  const line=cart.find(x=>key(x)===k);if(!line)return;
  if(delta===0||line.qty+delta<1)cart=cart.filter(x=>key(x)!==k);else line.qty=Math.min(25,line.qty+delta);
  save();renderBag();renderCart();
}
function renderCart(){
  const items=$("#cart-items");items.replaceChildren(...cart.map(line=>{
    const p=getProduct(line.id),k=key(line),row=el("article","cart-line"),image=el("img");image.src="assets/"+p.image;image.alt="";
    const middle=el("div");const options=[p.size?line.size:null,p.milk?(line.milk==="Whole"?"Whole milk":line.milk+" milk"):null].filter(Boolean).join(" · ");
    const q=el("div","quantity");const minus=el("button","","−"),plus=el("button","","+");minus.type=plus.type="button";minus.setAttribute("aria-label","Decrease "+p.name);plus.setAttribute("aria-label","Increase "+p.name);plus.disabled=line.qty>=25;minus.addEventListener("click",()=>changeCart(k,-1));plus.addEventListener("click",()=>changeCart(k,1));q.append(minus,el("span","",line.qty),plus);
    middle.append(el("h3","",p.name),el("p","",options||"Standard"),q);
    const end=el("div","cart-price",money(linePrice(line)*line.qty));const remove=el("button","remove","Remove");remove.type="button";remove.setAttribute("aria-label","Remove "+p.name);remove.addEventListener("click",()=>changeCart(k,0));end.append(remove);row.append(image,middle,end);return row;
  }));
  $("#cart-empty").hidden=cart.length>0;$("#checkout-form").hidden=cart.length===0;
  $("#redeem-box").hidden=!eligibleReward();if(!eligibleReward())$("#redeem-reward").checked=false;
  updateTotals();
}
function pickupOptions(){
  const select=$("#pickup-time");select.replaceChildren();
  const now=new Date(),format=new Intl.DateTimeFormat("en-GB",{weekday:"short",day:"numeric",month:"short",hour:"2-digit",minute:"2-digit",hour12:false});
  for(let day=0;day<3;day++){
    const date=new Date(now);date.setDate(date.getDate()+day);const weekend=[0,6].includes(date.getDay());
    const opening=weekend?8:7,closing=weekend?17:18;
    for(let hour=opening;hour<closing;hour++)for(const minute of [0,30]){
      const slot=new Date(date);slot.setHours(hour,minute,0,0);if(slot.getTime()<now.getTime()+15*60000)continue;
      const option=el("option","",format.format(slot));option.value=slot.toISOString();select.append(option);
    }
  }
}
function openCart(trigger){
  cartTrigger=trigger;closeNav();$("#cart-content").hidden=false;$("#order-success").hidden=true;$("#checkout-form").reset();$("#checkout-error").textContent="";pickupOptions();renderCart();cartDialog.showModal();
}
document.querySelectorAll("[data-cart]").forEach(button=>button.addEventListener("click",()=>openCart(button)));
$("#redeem-reward").addEventListener("change",updateTotals);
$("#back-to-menu").addEventListener("click",()=>{cartDialog.close();location.hash="menu";});
$("#checkout-form").addEventListener("submit",event=>{
  event.preventDefault();if(!cart.length)return;const name=$("#pickup-name").value.trim(),time=$("#pickup-time");
  if(!name){$("#checkout-error").textContent="Please enter your first name.";return;}
  if(!time.value||new Date(time.value).getTime()<=Date.now()){pickupOptions();$("#checkout-error").textContent="Please choose a future pickup time.";return;}
  const t=totals(),earned=Math.max(0,t.drinks-(t.free?1:0));
  if(t.free)stamps-=8;stamps+=earned;save();const reference="MB-"+Math.random().toString(36).slice(2,7).toUpperCase();
  $("#success-copy").textContent="Thanks, "+name+". Your demo preorder is ready to preview.";
  const details=[["Order",reference],["Pickup",time.selectedOptions[0].textContent],["Items",cart.reduce((n,line)=>n+line.qty,0)],["Total",money(t.total)]];
  $("#success-details").replaceChildren(...details.map(([label,value])=>{const div=el("div");div.append(el("dt","",label),el("dd","",String(value)));return div;}));
  $("#success-stamps").textContent=earned?"You earned "+earned+" new loyalty "+(earned===1?"stamp.":"stamps."):"Your loyalty card is up to date.";
  cart=[];save();renderRewards();renderBag();$("#cart-content").hidden=true;$("#order-success").hidden=false;$("#success-done").focus();
});
$("#success-done").addEventListener("click",()=>cartDialog.close());
document.querySelectorAll("[data-close]").forEach(button=>button.addEventListener("click",()=>$("#"+button.dataset.close).close()));
for(const dialog of [productDialog,cartDialog]){
  dialog.addEventListener("click",event=>{if(event.target===dialog)dialog.close();});
}
productDialog.addEventListener("close",()=>productTrigger?.focus());
cartDialog.addEventListener("close",()=>cartTrigger?.focus());
const mobileToggle=$(".mobile-toggle"),nav=$("#nav");
function closeNav(){nav.classList.remove("open");mobileToggle.setAttribute("aria-expanded","false");mobileToggle.setAttribute("aria-label","Open navigation");}
mobileToggle.addEventListener("click",()=>{const open=!nav.classList.contains("open");nav.classList.toggle("open",open);mobileToggle.setAttribute("aria-expanded",String(open));mobileToggle.setAttribute("aria-label",open?"Close navigation":"Open navigation");});
nav.addEventListener("click",event=>{if(event.target.closest("a"))closeNav();});
document.addEventListener("keydown",event=>{if(event.key==="Escape")closeNav();});
