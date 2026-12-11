/* ---------- public order page (no login) ---------- */
let OP=null;
async function startOrderPage(token){
  $('#boot').hidden=false;$('#login').hidden=true;$('#app').hidden=true;
  let pin='';try{pin=localStorage.getItem('pin-'+token)||''}catch(e){}
  let cat=null;try{cat=await q(sb.rpc('get_order_catalog',{p_token:token,p_pin:pin||null}))}catch(e){logErr('quiet',e,'18.1')}
  if(!cat){$('#boot').textContent='اللينك ده مش شغال. كلّم البائع يبعتلك لينك جديد.';return}
  if(cat.locked){$('#boot').hidden=true;$('#orderApp').hidden=false;return drawPin(token,cat)}
  let cart={};try{cart=JSON.parse(localStorage.getItem('cart-'+token)||'{}')}catch(e){}
  OP={token,pin,cat,cart,q:'',brand:cat.products.some(p=>p.mine)?'__mine':'',step:'shop',done:null,cust:{name:'',phone:'',addr:''},note:'',extra:''};
  document.title=cat.page.name;$('#boot').hidden=true;$('#orderApp').hidden=false;
  document.documentElement.style.setProperty('--pc',({ol:'#111111',eb:'#b5735f',mg:'#1d2b5e',rd:'#1d6a4e',dn:'#1a1a1a',el:'#1f3b73'})[cat.page.id]||'#0d5a53');drawOP();
}
function drawPin(token,g){
  const msg=g.why==='badpin'?`الرقم السري غلط${g.left!=null?` · فاضل ${g.left} محاولات`:''}`:g.why==='locked'?`اتقفل اللينك مؤقتًا بسبب محاولات غلط. جرّب بعد ${g.mins} دقيقة`:'';
  $('#orderApp').innerHTML=`<div class="ophead"><h1>🔒 لينك خاص</h1><p>اكتب الرقم السري اللي وصلك من البائع</p></div>
   <div class="opbody" style="max-width:360px;margin:24px auto;display:flex;flex-direction:column;gap:12px"><input type="tel" inputmode="numeric" id="opPin" maxlength="8" dir="ltr" placeholder="• • • •" style="font-size:28px;text-align:center;letter-spacing:10px" ${g.why==='locked'?'disabled':''}>
   ${msg?`<p style="color:var(--bad);text-align:center;margin:0">${msg}</p>`:''}<button class="btn pri big" id="opPinGo" ${g.why==='locked'?'disabled':''}>دخول</button></div>`;
  const go_=async()=>{const v=$('#opPin').value.trim();if(!v)return;try{localStorage.setItem('pin-'+token,v)}catch(e){}$('#orderApp').hidden=true;$('#boot').hidden=false;startOrderPage(token)};
  $('#opPinGo').onclick=go_;$('#opPin').onkeydown=e=>{if(e.key==='Enter')go_()};setTimeout(()=>$('#opPin')?.focus(),50);
  try{if(g.why==='badpin')localStorage.removeItem('pin-'+token)}catch(e){}
}
function opSave(){try{localStorage.setItem('cart-'+OP.token,JSON.stringify(OP.cart))}catch(e){}}
function drawOP(){
  const c=OP.cat,items=Object.entries(OP.cart).filter(([,q])=>q>0).map(([id,q])=>({p:c.products.find(x=>x.id===id),q})).filter(x=>x.p);
  const tot=items.reduce((a,x)=>a+x.q*x.p.price,0),pcs=items.reduce((a,x)=>a+x.q,0);
  if(OP.done){$('#orderApp').innerHTML=`<div class="ophead"><h1>${esc(c.page.name)}</h1></div><div class="opdone"><div class="ok">✓</div><h2>طلبك وصل</h2><p>رقم الطلب <b dir="ltr">#${esc(OP.done)}</b></p><p class="sub">هنراجع الطلب ونأكدلك الإجمالي والشحن قريب.</p><button class="btn pri big" data-op="again">طلب جديد</button></div>`;return}
  const brands=[...new Set(c.products.map(p=>p.brand))];
  const list=c.products.filter(p=>(!OP.brand||(OP.brand==='__mine'?p.mine:p.brand===OP.brand))&&(!OP.q||norm(p.name+' '+p.brand).includes(norm(OP.q))));
  const bal=c.balance!=null?+c.balance:null;
  $('#orderApp').innerHTML=`<div class="ophead"><h1>${esc(c.page.name)}</h1><p>${c.customer?`أهلاً ${esc(c.customer.name)} · `:''}اختار الأصناف والكميات وابعت طلبك</p>
   ${bal!=null&&Math.abs(bal)>=1?`<div class="opbal ${bal>0?'due':'cr'}">${bal>0?`عليك <b>${fmt(bal)} ج</b>`:`ليك رصيد <b>${fmt(-bal)} ج</b>`}</div>`:''}</div>
  ${OP.step==='shop'?`<div class="opbody"><input type="search" id="opQ" placeholder="🔍 دوّر على عطر…" value="${esc(OP.q)}">
   ${(c.last||[]).length&&!items.length?`<button class="btn big" data-op="reorder" style="width:100%">🔁 اطلب زي آخر مرة (${c.last.length} صنف)</button>`:''}
   <div class="opbrands">${c.products.some(p=>p.mine)?`<button class="${OP.brand==='__mine'?'on':''}" data-op="brand" data-v="__mine">⭐ أصنافي</button>`:''}<button class="${!OP.brand?'on':''}" data-op="brand" data-v="">الكل</button>${brands.map(b=>`<button class="${OP.brand===b?'on':''}" data-op="brand" data-v="${esc(b)}">${esc(b)}</button>`).join('')}</div>
   <div class="oplist">${list.map(p=>{const qn=OP.cart[p.id]||0;return `<div class="opit ${qn?'in':''}"><div><b>${esc(p.name)}</b><small>${esc(p.brand)}${p.mine?' · <span class="opmine">سعرك الخاص</span>':''}</small></div><div class="opp">${fmt(p.price)} ج</div><div class="opq">${qn?`<button data-op="dec" data-v="${p.id}" aria-label="قلل">−</button><input type="number" min="0" value="${qn}" data-opq="${p.id}" aria-label="الكمية"><button data-op="inc" data-v="${p.id}" aria-label="زوّد">+</button>`:`<button class="add" data-op="inc" data-v="${p.id}">إضافة</button>`}</div></div>`}).join('')||'<div class="empty">مفيش نتايج</div>'}</div></div>`
  :`<div class="opbody"><div class="panel"><h3>طلبك</h3>${items.map(x=>`<div class="opsum"><span>${esc(x.p.name)}</span><span>${x.q} × ${fmt(x.p.price)}</span><b>${fmt(x.q*x.p.price)}</b></div>`).join('')}</div>
   <div class="panel" style="display:flex;flex-direction:column;gap:10px"><h3 style="margin:0">بياناتك</h3>
    ${c.customer?`<p class="sub" style="margin:0">${esc(c.customer.name)} · ${esc(c.customer.phone||'')}</p>`:''}
    ${c.customer?'':`<div class="field"><label for="opN">الاسم</label><input type="text" id="opN" value="${esc(OP.cust.name)}"></div>`}
    <div class="field"><label for="opP">رقم الموبايل</label><input type="tel" id="opP" dir="ltr" value="${esc(OP.cust.phone||c.customer?.phone||'')}"></div>
    <div class="field"><label for="opA">العنوان</label><input type="text" id="opA" value="${esc(OP.cust.addr||c.customer?.addr||'')}"></div>
    <div class="field"><label for="opEx">أصناف مش لاقيها في القايمة (اختياري)</label><textarea id="opEx" rows="3" placeholder="اكتب اسم الصنف والعدد، مثال: عطر كذا × 6">${esc(OP.extra)}</textarea></div>
    <div class="field"><label for="opNo">ملاحظات (اختياري)</label><input type="text" id="opNo" value="${esc(OP.note)}"></div></div></div>`}
  <div class="opbar"><div><small>${pcs} قطعة</small><b>${fmt(tot)} ج</b></div>${OP.step==='shop'?`<button class="btn pri big" data-op="next">${pcs?'كمّل الطلب':'كمّل (أو اكتب صنف مش موجود)'}</button>`:`<button class="btn" data-op="back">رجوع</button><button class="btn pri big" data-op="send">ابعت الطلب</button>`}</div>`;
}
async function opSend(){
  const c=OP.cat;OP.cust={name:$('#opN')?.value.trim()||'',phone:$('#opP').value.trim(),addr:$('#opA').value.trim()};OP.note=$('#opNo').value.trim();OP.extra=($('#opEx')?.value||'').trim();
  if(!c.customer&&!OP.cust.name){toast('اكتب اسمك');return}
  if(!c.customer&&OP.cust.phone.replace(/\D/g,'').length<10){toast('اكتب رقم موبايل صحيح');return}
  const lines=Object.entries(OP.cart).filter(([,q])=>q>0).map(([id,q])=>({product_id:id,qty:q}));
  if(!lines.length&&!OP.extra){toast('اختار صنف واحد على الأقل أو اكتب الصنف اللي مش لاقيه');return}
  const note=[OP.extra?'📝 أصناف مش في القايمة: '+OP.extra:'',OP.note].filter(Boolean).join(' · ');
  try{spin(true);const code=await q(sb.rpc('submit_order',{p_token:OP.token,p_cust:OP.cust,p_lines:lines,p_note:note,p_pin:OP.pin||null}));if(String(code||'').startsWith('ERR:'))throw new Error(String(code).slice(4));OP.done=code;OP.cart={};opSave();drawOP()}
  catch(e){if(/pin_required/.test(e.message)){try{localStorage.removeItem('pin-'+OP.token)}catch(_){}toast('الرقم السري اتغير. افتح اللينك تاني');return}toast(/too_many/.test(e.message)?'اتبعت طلبات كتير. جرّب بعد شوية':errMsg(e))}finally{spin(false)}
}
document.addEventListener('click',e=>{
  if(!OP)return;const b=e.target.closest('[data-op]');if(!b)return;const a=b.dataset.op,v=b.dataset.v;
  if(a==='brand'){OP.brand=v;return drawOP()}
  if(a==='inc'){OP.cart[v]=(OP.cart[v]||0)+1;opSave();return drawOP()}
  if(a==='dec'){OP.cart[v]=Math.max(0,(OP.cart[v]||0)-1);if(!OP.cart[v])delete OP.cart[v];opSave();return drawOP()}
  if(a==='reorder'){(OP.cat.last||[]).forEach(x=>{if(OP.cat.products.find(p=>p.id===x.id))OP.cart[x.id]=(OP.cart[x.id]||0)+(+x.qty)});opSave();toast('اتحط آخر طلب في السلة، عدّل الكميات براحتك');return drawOP()}
  if(a==='next'){OP.step='form';window.scrollTo(0,0);return drawOP()}
  if(a==='back'){OP.step='shop';return drawOP()}
  if(a==='send')return opSend();
  if(a==='again'){OP.done=null;OP.step='shop';return drawOP()}
});
document.addEventListener('input',e=>{if(!OP)return;if(e.target.id==='opQ'){OP.q=e.target.value;const pos=e.target.selectionStart;drawOP();const n=$('#opQ');n.focus();try{n.setSelectionRange(pos,pos)}catch(_){}}});
document.addEventListener('change',e=>{if(!OP)return;const t=e.target;if(t.dataset.opq){const n=Math.max(0,Math.floor(+t.value||0));if(n)OP.cart[t.dataset.opq]=n;else delete OP.cart[t.dataset.opq];opSave();drawOP()}});
