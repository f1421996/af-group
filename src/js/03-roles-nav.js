/* ---------- roles ---------- */
let role='owner';
const CAN={owner:{cost:true,profit:true,invoice:true,customers:true,prices:true,stock:true,purchaseCost:true},
  billing:{cost:false,profit:false,invoice:true,customers:true,prices:false,stock:true,purchaseCost:false},
  stock:{cost:false,profit:false,invoice:false,customers:false,prices:false,stock:true,purchaseCost:false},
  page:{cost:false,profit:false,invoice:true,customers:true,prices:false,stock:false,purchaseCost:false},
  maker:{cost:false,profit:false,invoice:false,customers:false,prices:false,stock:false,purchaseCost:false}};
const myPage=()=>role.startsWith('page:')?role.slice(5):null;
const can=k=>CAN[myPage()?'page':role][k];
const myPageLabel=()=>myPage()?'متابعة التجهيز':'التجهيز';
const TABS=[['home','الرئيسية',()=>true],['new','فاتورة جديدة',()=>can('invoice')],['invoices','الفواتير',()=>can('invoice')],['orders','الطلبات',()=>can('invoice')],['fulfill',myPageLabel,()=>can('stock')||!!myPage()],['make','🧪 تصنيع اليوم',()=>['owner','stock'].includes(role)],['prod','📈 الإنتاج',()=>role==='owner'],['collect','💰 التحصيل',()=>can('customers')],['follow','🔁 عملاء غابوا',()=>can('customers'),1],['customers','العملاء',()=>can('customers')],['products','الأصناف والأسعار',()=>true],['stock','المخزن (فوارغ + زيت)',()=>can('stock')],['short','🧾 النواقص',()=>['owner','billing'].includes(role)],['plan','📊 التخطيط',()=>role==='owner'],['cash','الخزنة',()=>role==='owner'],['sup','🚚 الموردين',()=>role==='owner'],['reports','التقارير',()=>role==='owner'],['team','الفريق والحركات',()=>role==='owner'],['earn','💰 أرباحي',()=>!!myPage()||role==='owner']];
let tab='home';
/* v96 (design stage 2): one icon family for the whole navigation instead of mixed emoji */
const NAV_IC={home:'M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',new:'M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8zM14 3v5h5M12 11v6M9 14h6',invoices:'M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8zM14 3v5h5M9 13h6M9 17h6',
 orders:'M3 13l3-8h12l3 8v6a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1zM3 13h5l1 3h6l1-3h5',fulfill:'M3 8l9-5 9 5v8l-9 5-9-5zM3 8l9 5 9-5M12 13v8',deliver:'M3 8l9-5 9 5v8l-9 5-9-5zM3 8l9 5 9-5M12 13v8',
 make:'M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3M7.5 15h9',work:'M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3M7.5 15h9',prod:'M3 17l6-6 4 4 8-8M15 7h6v6',
 collect:'M3 7a2 2 0 0 1 2-2h13v4M3 7v10a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1V10a1 1 0 0 0-1-1H5a2 2 0 0 1-2-2zM17 14h.01',earn:'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM15 9.5c-.5-1-1.6-1.5-3-1.5-1.7 0-3 .8-3 2s1 1.7 3 2 3 .8 3 2-1.300 2-3 2c-1.400 0-2.500-.500-3-1.500M12 6.500V8M12 16v1.500',
 follow:'M4 12a8 8 0 0 1 14-5l2 2M20 4v5h-5M20 12a8 8 0 0 1-14 5l-2-2M4 20v-5h5',customers:'M16 20v-1a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v1M9.5 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM21 20v-1a4 4 0 0 0-3-3.800M15.500 4.200a3.500 3.500 0 0 1 0 6.600',
 products:'M3 12V4a1 1 0 0 1 1-1h8l9 9-9 9zM7.500 7.500h.010',stock:'M3 21V9l9-5 9 5v12M7 21v-8h10v8M7 17h10',short:'M9 4h6v3H9zM9 5H6a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1h-3M9 12h6M9 16h4',
 plan:'M4 20V10M10 20V4M16 20v-7M22 20H2',cash:'M3 6h18v12H3zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6 9v.010M18 15v.010',sup:'M2 6h11v10H2zM13 9h4l4 4v3h-8zM6.500 19a1.500 1.500 0 1 0 0-3 1.500 1.500 0 0 0 0 3zM17.500 19a1.500 1.500 0 1 0 0-3 1.500 1.500 0 0 0 0 3z',
 reports:'M12 3v9h9a9 9 0 1 1-9-9zM15 3.500A9 9 0 0 1 20.500 9H15z',team:'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1'};
const navIc=k=>NAV_IC[k]?`<svg class="ti" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${NAV_IC[k]}"/></svg>`:'';
function nav(){
  const t=role==='maker'?[['work','🧪 شغلي',()=>true]]:role==='stock'?[['work','🧪 شغلي',()=>true],['deliver','📦 التسليم',()=>true],['stock','🏬 المخزن',()=>true],['short','🧾 النواقص',()=>true],['plan','📊 التخطيط',()=>true]]:TABS.filter(x=>x[2]());
  if(!t.find(x=>x[0]===tab)) tab=t[0][0];
  const nPend=(S.queue||[]).filter(x=>!x.done).length;
  const nNew=(S.orders||[]).filter(o=>o.status==='new'&&(!myPage()||o.page===myPage())).length;
  $('#tabs').hidden=t.length<2;
  $('#tabs').innerHTML=t.filter(x=>!x[3]||x[0]===tab).map(([k,l])=>`<a href="#t=${k}" class="${k===tab?'on':''}" data-tab="${k}"><span class="tl">${navIc(k)}${String(typeof l==='function'?l():l).replace(/^[^\p{L}\p{N}]+/u,'')}</span>${k==='orders'&&nNew?` <span class="badge">${nNew}</span>`:''}${k==='fulfill'&&nPend?` <span class="badge">${nPend}</span>`:''}${k==='stock'&&role==='stock'?(()=>{const n=marketList().length;return n?` <span class="badge">${n}</span>`:''})():''}${k==='deliver'?(()=>{const n=(S.queue||[]).filter(i=>!i.done&&invPct(i).pct>=100).length;return n?` <span class="badge">${n}</span>`:''})():''}</a>`).join('');
}
document.addEventListener('click',e=>{const a=e.target.closest('#tabs a[data-tab]');if(!a||e.ctrlKey||e.metaKey||e.shiftKey||e.button)return;e.preventDefault();go(a.dataset.tab)});
/* v84: bottom nav + grouped side nav + "more" sheet */
const NAVG=[['مبيعات',['home','new','invoices','orders','customers','collect','follow']],['تشغيل',['fulfill','make','prod','work','deliver']],['مخزن ومشتريات',['products','stock','short','plan','sup']],['مالية وإدارة',null]];
function navExtra(){try{
  const tb=$('#tabs');const as=[...tb.querySelectorAll('a[data-tab]')];
  if(as.length>6){const used=new Set(),frag=document.createDocumentFragment();
    NAVG.forEach(([name,keys])=>{const L=as.filter(a=>!used.has(a)&&(keys?keys.includes(a.dataset.tab):true));if(!L.length)return;const h=document.createElement('span');h.className='tgrp';h.textContent=name;frag.appendChild(h);L.forEach(a=>{used.add(a);frag.appendChild(a)})});
    tb.innerHTML='';tb.appendChild(frag)}
  if(role==='owner'){const dl=document.createElement('a');dl.href='/decision';dl.className='dclink';dl.textContent='🧮 مركز القرار';$('#tabs').appendChild(dl)}
  const simple=!!(ME&&['maker','stock'].includes(ME.role));const all=!ME?[]:simple?as.map(a=>a.dataset.tab).filter(Boolean):TABS.filter(x=>x[2]()).map(x=>x[0]);
  const bn=$('#bnav'),show=simple?(all.length>1&&all.length<=5):all.length>4;document.body.classList.toggle('hasbnav',show);document.body.classList.toggle('bnav-all',show&&simple);if(!bn)return;if(!show){bn.innerHTML='';bn.style.removeProperty('grid-template-columns');return}
  if(simple){const an0=k=>as.find(a=>a.dataset.tab===k),bd=k=>{const b=an0(k)&&an0(k).querySelector('.badge');return b?`<span class="badge">${esc(b.textContent)}</span>`:''};bn.style.gridTemplateColumns=`repeat(${all.length},minmax(0,1fr))`;const sl={work:'شغلي',deliver:'التسليم',stock:'المخزن',short:'النواقص',plan:'التخطيط'},al=k=>{if(sl[k])return sl[k];const a=an0(k);if(!a)return tabLabel(k);const c=a.cloneNode(true);c.querySelectorAll('.badge').forEach(x=>x.remove());return c.textContent.replace(/^[^\p{L}]+/u,'').replace(/\s*\(.*\)\s*$/,'').trim()||k};bn.innerHTML=all.map(k=>`<button type="button" data-tab="${k}" class="${k===tab?'on':''}"${k===tab?' aria-current="page"':''}>${esc(al(k))}${bd(k)}</button>`).join('');return}
  bn.style.removeProperty('grid-template-columns');
  const pick=['home','new','invoices','fulfill'].filter(k=>all.includes(k));for(const k of all){if(pick.length>=4)break;if(!pick.includes(k))pick.push(k)}
  const LBL={home:'الرئيسية',new:'فاتورة',invoices:'الفواتير'};
  const an=k=>as.find(a=>a.dataset.tab===k);
  const lbl=k=>LBL[k]||tabLabel(k);
  const badge=k=>{const b=an(k)&&an(k).querySelector('.badge');return b?`<span class="badge">${esc(b.textContent)}</span>`:''};
  bn.innerHTML=pick.map(k=>`<button type="button" data-tab="${k}" class="${k===tab?'on':''}"${k===tab?' aria-current="page"':''}>${esc(lbl(k))}${badge(k)}</button>`).join('')+`<button type="button" data-x="moreOpen" class="${pick.includes(tab)?'':'on'}">المزيد</button>`;
}catch(e){console.error(e)}}
function tabLabel(k){const x=TABS.find(z=>z[0]===k);if(!x)return k;const l=typeof x[1]==='function'?x[1]():x[1];return String(l).replace(/^[^\p{L}]+/u,'').trim()}
function moreOpen(){const T=TABS.filter(x=>x[2]()).map(x=>x[0]);const used=new Set();
  const secs=NAVG.map(([name,keys])=>{const L=T.filter(k=>!used.has(k)&&(keys?keys.includes(k):true));L.forEach(k=>used.add(k));return L.length?`<h3 style="margin:14px 0 6px">${name}</h3><div class="moregrid">${L.map(k=>`<button type="button" class="btn${k===tab?' pri':''}" data-tab="${k}">${esc(tabLabel(k))}</button>`).join('')}</div>`:''}).join('');
  const pb=document.getElementById('pushBtn');
  $('#modal').innerHTML=`<div class="mbox" id="moreSheet" style="max-width:520px"><div class="row" style="justify-content:space-between"><h2>القائمة</h2><button class="btn sm" data-close="1">✕</button></div>${secs}
   <h3 style="margin:14px 0 6px">الحساب${ME&&ME.name?' · '+esc(ME.name):''}</h3><div class="moregrid"><button type="button" class="btn" data-x="pxy" data-id="refresh">تحديث البيانات</button>${pb&&!pb.hidden?`<button type="button" class="btn" data-x="pxy" data-id="pushBtn">الإشعارات</button>`:''}<button type="button" class="btn danger" data-x="pxy" data-id="logout">خروج</button></div>${role==='owner'?`<a class="dcard" href="/decision" style="margin-top:14px"><span class="dc-ic" aria-hidden="true">🧮</span><span class="dc-t"><b>مركز القرار</b><small>خطة الشراء والتعبئة</small></span><span class="dc-go" aria-hidden="true">‹</span></a>`:''}</div>`;$('#modal').hidden=false}
document.addEventListener('click',e=>{const b=e.target.closest('[data-x]');if(b){const x=b.dataset.x;
    if(x==='moreOpen'){moreOpen();return}
    if(x==='pxy'){$('#modal').hidden=true;const t=document.getElementById(b.dataset.id);if(t)t.click();return}
    if(x==='custOpen'){if(D){D.custOpen=!D.custOpen;render()}return}}
  if(e.target.closest('#moreSheet [data-tab]'))$('#modal').hidden=true});
{const _nav0=nav;nav=function(){_nav0();navExtra()}}
function go(t){tab=t;render();try{localStorage.setItem(KEY+'-tab',t)}catch(e){};window.scrollTo(0,0)}
function toast(m){const t=$('#toast');t.textContent=m;t.hidden=false;clearTimeout(t._t);t._t=setTimeout(()=>t.hidden=true,Math.min(9000,Math.max(2200,(m+'').length*45)))}
const pgTag=id=>`<span class="pg" style="--pc:var(--p-${id})">${esc(PG[id].short)}</span>`;
