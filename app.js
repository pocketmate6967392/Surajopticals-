const cfg=window.SHOP_CONFIG, products=window.PRODUCTS;
let active=0, cart=[];
const $=id=>document.getElementById(id);
const money=n=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:0}).format(n||0);
const priceKnown=n=>Number(n)>0;
function lensList(){return cfg.lensOptions||[]}
function selectedLens(){return lensList().find(x=>x.id===$('lensSelect').value)||lensList()[0]}
function productTotal(p,l){return (Number(p.price)||0)+(Number(l?.price)||0)}
function priceText(p,l){return priceKnown(p.price)?money(productTotal(p,l)):'Price to be confirmed'}
function renderProduct(){
 const p=products[active];$('productImage').src=p.image;$('productImage').alt=p.name;$('productName').textContent=p.name;$('productCategory').textContent=p.category;$('productDescription').textContent=p.description;$('productCount').textContent=String(active+1).padStart(2,'0')+' / '+String(products.length).padStart(2,'0');
 $('framePrice').textContent=priceKnown(p.price)?money(p.price):'Price to be confirmed';
 $('lensSelect').innerHTML=lensList().map(l=>`<option value="${l.id}">${l.name} — ${money(l.price)}</option>`).join('');
 updateProductPrice();
 $('dots').innerHTML=products.map((_,i)=>`<button class="dot ${i===active?'active':''}" aria-label="Frame ${i+1}" data-index="${i}"></button>`).join('');
 document.querySelectorAll('.dot').forEach(b=>b.onclick=()=>changeProduct(Number(b.dataset.index)));
 $('thumbs').innerHTML=products.map((x,i)=>`<button class="thumb ${i===active?'active':''}" data-index="${i}" aria-label="${x.name}"><img src="${x.image}" alt=""></button>`).join('');
 document.querySelectorAll('.thumb').forEach(b=>b.onclick=()=>changeProduct(Number(b.dataset.index)));
}
function updateProductPrice(){const p=products[active],l=selectedLens();$('lensPrice').textContent=money(l?.price||0);$('productTotal').textContent=priceText(p,l)}
function changeProduct(i){active=(i+products.length)%products.length;const im=$('productImage');im.style.opacity='.25';setTimeout(()=>{renderProduct();im.style.opacity='1'},100)}
$('prevProduct').onclick=()=>changeProduct(active-1);$('nextProduct').onclick=()=>changeProduct(active+1);$('lensSelect').onchange=updateProductPrice;
let startX=0,startY=0,originX=0,dragging=false,rotation=0;
const image=$('productImage');
image.addEventListener('pointerdown',e=>{startX=e.clientX;startY=e.clientY;originX=e.clientX;dragging=true;image.setPointerCapture(e.pointerId)});
image.addEventListener('pointermove',e=>{if(!dragging)return;let dx=e.clientX-startX;rotation=Math.max(-18,Math.min(18,rotation+dx*.08));image.style.transform=`perspective(900px) rotateY(${rotation}deg) rotateX(${Math.max(-5,Math.min(5,(e.clientY-startY)*.025))}deg) scale(1.015)`;startX=e.clientX;startY=e.clientY});
image.addEventListener('pointerup',e=>{if(!dragging)return;dragging=false;let dx=e.clientX-originX;image.style.transform='perspective(900px) rotateY(0deg) rotateX(0deg)';if(Math.abs(dx)>65)changeProduct(active+(dx<0?1:-1));});
image.addEventListener('pointercancel',()=>{dragging=false;image.style.transform='none'});
function addCurrent(){const p=products[active],l=selectedLens();cart.push({id:Date.now()+Math.random(),product:p,lens:l});renderCart();openCart()}
$('addToCart').onclick=addCurrent;
function openCart(){$('overlay').classList.add('open');$('cartDrawer').classList.add('open')}
function closeCart(){$('overlay').classList.remove('open');$('cartDrawer').classList.remove('open')}
$('openCart').onclick=openCart;$('closeCart').onclick=closeCart;$('overlay').onclick=closeCart;
function renderCart(){
 $('cartCount').textContent=cart.length;$('drawerCount').textContent='('+cart.length+')';
 if(!cart.length){$('cartItems').innerHTML='<div class="empty">Your bag is waiting for a frame.</div>';$('cartTotal').textContent='—';return}
 $('cartItems').innerHTML=cart.map(item=>`<div class="cart-item"><img src="${item.product.image}" alt="${item.product.name}"><div><h4>${item.product.name}</h4><p>${item.lens.name}</p><p>${priceText(item.product,item.lens)}</p><button class="remove" data-id="${item.id}">Remove</button></div><strong>${priceText(item.product,item.lens)}</strong></div>`).join('');
 document.querySelectorAll('.remove').forEach(b=>b.onclick=()=>{cart=cart.filter(x=>String(x.id)!==b.dataset.id);renderCart()});
 const known=cart.every(x=>priceKnown(x.product.price));$('cartTotal').textContent=known?money(cart.reduce((s,x)=>s+productTotal(x.product,x.lens),0)):'Final total to be confirmed by shop';
}
function orderMessage(){
 const name=$('customerName').value.trim(),phone=$('customerPhone').value.trim(),address=$('customerAddress').value.trim(),note=$('customerNote').value.trim();
 if(!cart.length){alert('Please add at least one frame to your cart.');return null}
 if(!name||!phone||!address){alert('Please enter your name, contact number and full address.');return null}
 if(!/^[+0-9 ()-]{8,18}$/.test(phone)){alert('Please enter a valid contact number.');return null}
 let totalKnown=cart.every(x=>priceKnown(x.product.price));
 let lines=[`NEW ORDER — ${cfg.shopName}`,`Customer: ${name}`,`Contact: ${phone}`,`Address: ${address}`,'','ORDER ITEMS:'];
 cart.forEach((x,i)=>{lines.push(`${i+1}. ${x.product.name}`);lines.push(`   Lens / cut: ${x.lens.name}`);lines.push(`   Frame + lens price: ${priceText(x.product,x.lens)}`);lines.push(`   Product photo: ${location.href.replace(/[^/]*$/,'')+x.product.image}`)});
 lines.push('',`Cart total: ${totalKnown?money(cart.reduce((s,x)=>s+productTotal(x.product,x.lens),0)):'To be confirmed by shop'}`);
 if(note)lines.push(`Customer note: ${note}`);
 lines.push('Please confirm availability, final price and order details.');
 return lines.join('\n');
}
$('placeOrder').onclick=async()=>{
 const msg=orderMessage();if(!msg)return;
 const number=(cfg.whatsappNumber||'').replace(/\D/g,'');
 if(number.length<10||number.includes('X')){alert('Please set the shop WhatsApp number in config.js before taking orders.');return}
 const files=[];
 if(navigator.canShare&&navigator.share){
   try{
    for(const item of cart){const response=await fetch(item.product.image);const blob=await response.blob();const file=new File([blob],item.product.image.split('/').pop(),{type:blob.type||'image/jpeg'});files.push(file)}
    if(files.length&&navigator.canShare({files})){
      await navigator.share({title:`Order for ${cfg.shopName}`,text:msg,files});
      return;
    }
   }catch(e){if(e.name==='AbortError')return;}
 }
 window.open(`https://wa.me/${number}?text=${encodeURIComponent(msg)}`,'_blank');
};
renderProduct();renderCart();
