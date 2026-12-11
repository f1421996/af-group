/* ---------- NEW INVOICE (single simple screen) ---------- */
let D=null;
function newDraft(page='ol'){if(myPage())page=myPage();D={paid:null,fromOrder:null,page,cust:{id:null,name:'',phone:'',phone2:'',addr:''},lines:[],ship:0,prev:0,date:today(),paste:false,pasteText:''}}
const dCust=()=>D.cust.id?cust(D.cust.id):null;
function autoPrice(pid){return priceFor(S,D.page,dCust(),pid)}
const baseP=pid=>{const p=prod(pid);return p?(p.prices[D.page]??p.prices.ol??null):null};
function vipSug(c,pid){if(!c||c.type!=='vip')return null;const b=baseP(pid);if(!(b>0))return null;
  const R=Object.entries(c.special||{}).map(([id,v])=>{const bb=baseP(id);return bb>0&&v>0?{r:v/bb,bb}:null}).filter(Boolean);if(!R.length)return null;
  let near=R.filter(x=>Math.abs(x.bb-b)/b<=.15);if(near.length<3)near=R;const rs=near.map(x=>x.r).sort((a,b2)=>a-b2),med=rs[Math.floor(rs.length/2)];
  return Math.round(b*med/5)*5}
const isFirstVip=(c,pid)=>!!(c&&c.type==='vip'&&pid&&(c.special||{})[pid]==null);
function refreshAuto(){D.lines.forEach(l=>{if(l.pid&&l.auto)l.price=autoPrice(l.pid).price})}
function linkCust(by){
  const c=D.cust,ph=(c.phone||'').replace(/\D/g,'');
  const pageC=S.customers.filter(x=>x.page===D.page);
  let f=null;
  if(by!=='name'&&ph.length>=10)f=pageC.find(x=>x.phone.replace(/\D/g,'')===ph||(x.phone2||'').replace(/\D/g,'')===ph);
  if(!f&&c.name.trim())f=pageC.find(x=>norm(x.name)===norm(c.name));
  if(f){D.cust={id:f.id,name:f.name,phone:c.phone||f.phone,phone2:c.phone2||f.phone2||'',addr:c.addr||f.addr}}
  else D.cust.id=null;
  refreshAuto();
}
function repeatLast(cid){
  const c=cust(cid);const l=S.invoices.filter(i=>i.custId===cid).sort((a,b)=>b.date.localeCompare(a.date))[0];
  newDraft(c.page);D.cust={id:c.id,name:c.name,phone:c.phone,phone2:c.phone2||'',addr:c.addr};
  if(l){D.lines=l.lines.filter(x=>prod(x.pid)).map(x=>({pid:x.pid,raw:'',qty:x.qty,price:autoPrice(x.pid).price,auto:true,how:'exact',sugg:[]}));D.ship=l.ship||0}
  go('new');toast(l?'اتنسخت آخر فاتورة بالأسعار الحالية':'العميل ده مالوش فواتير قبل كده');
}
function suggest(q){const t=tight(q);if(t.length<2)return[];return pIndex().map(x=>({p:x.p,s:dice(t,x.t)+(x.t.includes(t.slice(0,4))?.15:0)})).filter(x=>x.s>=.38).sort((a,b)=>b.s-a.s).slice(0,3).map(x=>x.p.id)}
function setLineText(l,txt){const _pp=l.pid;setLineText0(l,txt);if(l.pid!==_pp){l.g=null;l.g0=null}}
function setLineText0(l,txt){
  txt=txt.trim();l.raw=txt;
  const ex=S.products.find(p=>p.name===txt);
  const m=ex?{p:ex,how:'exact'}:matchProduct(txt,true);
  if(m){l.pid=m.p.id;l.how=m.how;l.sugg=m.how==='fuzzy'?suggest(txt).filter(x=>x!==m.p.id):[];if(l.auto||l.price==null){l.auto=true;l.price=autoPrice(l.pid).price}}
  else{l.pid=null;l.how='none';l.sugg=suggest(txt)}
}
function invWhy(){const bad=D.lines.filter(l=>!l.pid).length,noPrice=D.lines.filter(l=>l.pid&&!(+l.price>0)).length;
  return !D.cust.name.trim()?'اكتب اسم العميل':!D.lines.length?'ضيف صنف واحد على الأقل':bad?`فيه ${bad} صنف مش متسجل: اختار الصح أو سجّله صنف جديد`:noPrice?'فيه صنف من غير سعر':''}
const oldQty=pid=>{const i=D.editId&&S.invoices.find(x=>x.id===D.editId);return i?i.lines.filter(l=>l.pid===pid).reduce((a,l)=>a+l.qty,0):0};
const PF_T=40;let pfOpen=null;
function pfParts(pid,g){const r=rcp(pid);if(r&&r.oil){const oc=(S.mcost||{})[r.oil],ec=r.empty?(S.mcost||{})[r.empty]:(prod(pid)||{}).cost;if(oc==null||g==null||ec==null)return null;return {oc,ec,ex:r.extra||0,g,oil:g*oc}}if(!r)return null;const pc=(prod(pid)||{}).cost;return pc==null?null:{fixed:pc}}
function pfVal(l){const p=l.pid&&prod(l.pid);if(!p||!(+l.price>0))return null;const uc=unitCostOf(l.pid,lineG(l));return uc==null?null:r2(+l.price-uc)}
const pfCls=v=>v==null?'na':v<0?'bad':v<PF_T?'mid':'ok';
const pfTxt=v=>v==null?'؟':(v<0?'−':'+')+fmt(Math.round(Math.abs(v)));
function pfChip(l,i){if(!can('profit')||!l.pid||!prod(l.pid))return '';const v=pfVal(l);return `<button type="button" class="pfc ${pfCls(v)} ${pfOpen===i?'on':''}" data-x="pfx" data-id="${i}" id="pf${i}" title="ربح القطعة">${pfTxt(v)}</button>`}
function pfRow(l,i){const g=lineG(l),P=pfParts(l.pid,g),cols=canG()?6:5;let body;
  if(!P){const r=rcp(l.pid);body=`<span>⚪ مفيش تكلفة للصنف ده: ${!r?'مفيش وصفة زيت متسجلة':g==null?'التركيز مش مكتوب':'سعر الزيت أو الفارغ ناقص'}.</span>`}
  else{const uc=P.fixed!=null?P.fixed:P.oil+P.ec+P.ex,v=r2((+l.price||0)-uc);
    const parts=P.fixed!=null?`تكلفة ثابتة ${fmt(P.fixed)}`:`زيت ${fmtG(g)} جم × ${fmt(P.oc)} = ${fmt(r2(P.oil))} + فارغ ${fmt(P.ec)}${P.ex?` + كحول وسلوفان ${fmt(P.ex)}`:''}`;
    const tp=Math.ceil(uc+PF_T),tg=P.fixed==null&&P.oc>0?Math.floor(((+l.price||0)-PF_T-P.ec-P.ex)/P.oc*2)/2:null;
    body=`<div><b>تكلفة القطعة ${fmt(r2(uc))} ج</b> <span class="sub">(${parts})</span></div><div>ربح القطعة <b class="pft ${pfCls(v)}">${pfTxt(v)} ج</b> · ربح السطر <b>${fmt(Math.round(v*l.qty))} ج</b></div>
    ${v<PF_T?`<div class="row" style="gap:6px;margin-top:6px"><span class="sub">عشان توصل ${PF_T} ج:</span><button class="btn sm" data-x="pfSetP" data-id="${i}" data-v="${tp}">السعر ${fmt(tp)} ج</button>${tg!=null&&tg>0&&tg<g?`<button class="btn sm" data-x="pfSetG" data-id="${i}" data-v="${tg}">التركيز ${fmtG(tg)} جم</button>`:''}</div>`:''}`}
  return `<tr class="pfrow"><td colspan="${cols}">${body}</td></tr>`}
function pfSum(){let pr=0,pc=0,miss=0;const bad=[];D.lines.forEach((l,i)=>{const v=pfVal(l);if(v==null){if(l.pid)miss+=+l.qty;return}pr+=v*l.qty;pc+=+l.qty;if(v<0)bad.push(i)});const avg=pc?pr/pc:null;
  return `<div class="prof pfs ${pfCls(avg)}" id="pfSum"><small>ربح القطعة</small><b class="num" style="font-size:15px;color:inherit">${avg==null?'—':`<bdi dir="ltr">${pfTxt(avg)}</bdi> ج`}</b><span class="sub">الربح ${fmt(Math.round(pr))}${miss?` · ${miss} قطعة من غير تكلفة`:''}</span>${bad.length?`<button type="button" class="btn sm pfbad" data-x="pfJump" data-id="${bad[0]}">⚠️ ${bad.length} ${bad.length>1?'أصناف خسرانة':'صنف خسران'}</button>`:''}</div>`}
function pfLive(i){const l=D&&D.lines[i];if(!l)return;const c=$('#pf'+i);if(c){const v=pfVal(l);c.className=`pfc ${pfCls(v)} ${pfOpen===i?'on':''}`;c.textContent=pfTxt(v)}const s0=$('#pfSum');if(s0)s0.outerHTML=pfSum()}
function vNew(){
  if(!D) newDraft();
  const c=dCust();
  const pcs=D.lines.reduce((a,l)=>a+ +l.qty,0), sub=D.lines.reduce((a,l)=>a+(+l.qty)*(+l.price||0),0);
  let prof=0,miss=0;D.lines.forEach(l=>{const p=l.pid&&prod(l.pid);const uc=p?unitCostOf(l.pid,lineG(l)):null;if(uc==null)miss++;else prof+=l.qty*(l.price-uc)});
  const bad=D.lines.filter(l=>!l.pid).length, noPrice=D.lines.filter(l=>l.pid&&!(+l.price>0)).length;
  const why=invWhy();const _w=!D.cust.name.trim()?'اكتب اسم العميل':!D.lines.length?'ضيف صنف واحد على الأقل':bad?`فيه ${bad} صنف مش متسجل: اختار الصح أو سجّله صنف جديد`:noPrice?'فيه صنف من غير سعر':'';
  const pc=S.customers.filter(x=>x.page===D.page);
  const MS=draftShort();
  const rowFor=(l,i)=>{
    const p=l.pid&&prod(l.pid);const ap=p?autoPrice(l.pid):null;const uc=p?unitCostOf(l.pid,lineG(l)):null;
    let tag='';
    if(!p) tag=`<span class="chip bad">مش في القايمة</span>`;
    else if(l.how==='fuzzy') tag=`<span class="chip warn">اتأكد: كان مكتوب "${esc(l.raw)}"</span>`;
    else if(l.how==='alias'&&l.raw) tag=`<span class="chip ok" title="السيستم اتعلم الاسم ده قبل كده">🧠 "${esc(l.raw)}"</span>`;
    if(p&&isFirstVip(c,l.pid)){const sp=vipSug(c,l.pid);tag+=`<span class="chip warn">🆕 أول مرة للعميل</span>${sp&&sp!==+l.price?`<button class="btn sm" data-x="vipSug" data-id="${i}" data-v="${sp}">سعره المقترح ${fmt(sp)}</button>`:''}`}
    if(p){ if(l.tier&&+l.price===l.tp) tag+=`<span class="chip ok">🏷 ${esc(tierName(D.page,l.tier))}${+l.price<ap.price?` · القايمة ${fmt(ap.price)}`:''}</span>`; else if(!l.auto&&+l.price!==ap.price) tag+=`<span class="chip">سعر مكتوب يدوي · سعره ${fmt(ap.price)}</span>`; else if(ap.cls) tag+=`<span class="chip ${ap.cls}">${ap.src}</span>`;
      const ms=MS&&MS.L[i];
      if(ms&&(ms.e||ms.o)) tag+=(ms.e?`<span class="chip bad">⛔ ناقص ${fmt(ms.e)} فارغة</span>`:'')+(ms.o?`<span class="chip bad">⛔ ناقص ${shGk(ms.o)} زيت</span>`:'');
      else if(ms&&ms.full) tag+=`<span class="chip ok">✅ خامته موجودة</span>`;
      else if(can('stock')&&p.track) tag+=`<span class="chip">فوارغ ${fmt(Math.max(0,p.stock))}</span>`; }
    const sug=!p||l.how==='fuzzy'?`<div class="row sugg">${l.sugg.length?`<span class="sub">تقصد:</span>${l.sugg.map(id=>`<button class="btn sm" data-sug="${i}:${id}">${esc(prod(id).name)}</button>`).join('')}`:''}${!p&&role==='owner'?`<button class="btn sm pri" data-newp="${i}">+ سجّله صنف جديد</button>`:''}</div>`:'';
    return `<tr class="${!p?'needfix':''}"><td class="pcell"><input class="cellin" list="plist" value="${esc(p?p.name:l.raw)}" data-ln="${i}" aria-label="الصنف"><div class="row" style="gap:5px;margin-top:4px">${tag}</div>${sug}</td>
      <td data-l="الكمية"><div class="qstep"><button type="button" data-qs="${i}:1" aria-label="زوّد">+</button><input type="number" min="1" inputmode="numeric" value="${l.qty}" data-lq="${i}" aria-label="الكمية" class="qin"><button type="button" data-qs="${i}:-1" aria-label="قلّل" ${l.qty<=1?'disabled':''}>−</button></div></td>
      <td data-l="السعر"><input type="number" min="0" inputmode="decimal" value="${l.price??''}" placeholder="السعر" data-lp="${i}" aria-label="السعر" class="qin">${pfChip(l,i)}</td>
      ${canG()?`<td data-l="جرام/قطعة">${p?`<input type="number" step="0.01" min="0" inputmode="decimal" value="${lineG(l)??''}" placeholder="جم" data-lg="${i}" aria-label="التركيز بالجرام" class="qin gin ${l.g!=null?'ex':''}"><div class="sub">${lineG(l)!=null?fmtG(l.qty*lineG(l))+' جم':''}</div>`:'<span class="sub">—</span>'}</td>`:''}
      <td class="n" data-l="الإجمالي"><b>${fmt((+l.qty)*(+l.price||0))}</b></td><td><button class="btn sm ghost" data-ldel="${i}" aria-label="شيل الصنف">✕</button></td></tr>${pfOpen===i&&p?pfRow(l,i):''}`;
  };
  const tot=r2(sub+ +D.ship+(+D.prev||0)),pd=D.editId?null:(D.paid??tot),due=D.editId?0:r2(tot-pd);
  const payTxt=D.editId?'تعديل الدفع':!D.lines.length?'':pd>=tot?`دفع كله · ${METHODS[D.payMethod||'cash']}`:pd===0?'آجل كله':`دفع ${fmt(pd)} · ${METHODS[D.payMethod||'cash']}`;
  const extra=[+D.ship?`شحن ${fmt(D.ship)}`:'',+D.prev?`رصيد سابق ${fmt(D.prev)}`:'',D.date!==today()?`بتاريخ ${dshow(D.date)}`:''].filter(Boolean).join(' · ');
  const showP2=D.showP2||!!(D.cust.phone2||'').trim();
  return `<div class="inv">
  ${D.editId?`<div class="demo" style="margin:0;background:var(--accent-soft);color:var(--accent)"><span>بتعدّل الفاتورة <b dir="ltr">${esc(S.invoices.find(x=>x.id===D.editId)?.no)}</b>. التعديل هيظبط المخزن لوحده.</span><button class="btn sm" id="cancelEdit">إلغاء التعديل</button></div>`:''}
  <div class="invhead"><h2>${D.editId?'تعديل فاتورة':'فاتورة جديدة'}</h2><span class="invno num" dir="ltr">${(()=>{const o=D.editId&&S.invoices.find(x=>x.id===D.editId);return o&&o.page===D.page?o.no:PG[D.page].prefix+S.next[D.page]})()}</span>${D.paste?'':'<button class="btn sm" id="pasteOpen">📋 لصق أوردر</button>'}</div>
  <div class="seg" role="tablist">${PAGES.filter(p=>!myPage()||p.id===myPage()).map(p=>`<button role="tab" class="${p.id===D.page?'on':''}" style="--pc:var(--p-${p.id})" data-page="${p.id}"><span class="pg" style="--pc:var(--p-${p.id})">${esc(p.short)}</span></button>`).join('')}</div>

  ${D.paste?`<div class="panel"><div class="row" style="justify-content:space-between"><h3 style="margin:0">الصق الأوردر</h3><button class="btn sm ghost" id="pasteClose">قفل</button></div>
    <textarea id="pasteTxt" rows="7" style="margin-top:10px" placeholder="الصق الأوردر هنا زي ما هو. مثال:
10- سوفاج 220ج
5- وان مليون
احمد محمد الغردقة 01012345678">${esc(D.pasteText)}</textarea>
    <div class="row" style="margin-top:8px"><button class="btn pri" id="parseBtn">املا الفاتورة</button><span class="hint">بيفهم الكمية في أول السطر أو آخره، والسعر لو جنبه ج أو جنيه.</span></div></div>`:''}

  <section class="panel isec"><div class="ihead"><h3>العميل${c&&!D.custOpen?` · <span style="font-weight:600">${esc(D.cust.name)}</span>${D.cust.phone?` <bdi dir="ltr" class="sub" style="font-weight:400">${esc(D.cust.phone)}</bdi>`:''}`:''}</h3>${c?`<button type="button" class="btn sm ghost" data-x="custOpen">${D.custOpen?'طيّ':'تعديل'}</button>`:''}
    ${c?`<div class="row" style="gap:6px"><span class="chip acc">${c.type==='vip'?'مميز · أسعار خاصة':'عميل مسجل'}</span>${(()=>{if(D.editId)return '';const bl=custBal(c);return bl>0?`<span class="chip bad">عليه ${fmt(bl)} ج قديم</span>`:bl<0?`<span class="chip ok">ليه ${fmt(-bl)} ج</span>`:''})()}${S.invoices.some(i=>i.custId===c.id)?`<button class="btn sm" data-repeat="${c.id}">كرر آخر فاتورة</button>`:''}</div>`:D.cust.name.trim()?`<span class="chip">عميل جديد</span>`:''}</div>
    <div class="cgrid" ${c&&!D.custOpen?'hidden':''}>
      <div class="field"><label for="cuN">الاسم</label><input type="text" id="cuN" list="clist" value="${esc(D.cust.name)}" placeholder="اكتب أو اختار عميل" autocomplete="off"><datalist id="clist">${pc.map(x=>`<option value="${esc(x.name)}"></option>`).join('')}</datalist></div>
      <div class="field"><label for="cuP">الهاتف</label><input type="tel" id="cuP" value="${esc(D.cust.phone)}" dir="ltr" style="text-align:right">${showP2?'':'<button type="button" class="linkbtn" id="addP2">+ رقم تاني</button>'}</div>
      ${showP2?`<div class="field"><label for="cuP2">رقم إضافي</label><input type="tel" id="cuP2" value="${esc(D.cust.phone2)}" dir="ltr" style="text-align:right"></div>`:''}
      <div class="field wide"><label for="cuA">العنوان</label><input type="text" id="cuA" value="${esc(D.cust.addr)}"></div>
    </div>
    ${c&&c.type==='vip'&&can('prices')?`<label class="row spsave" style="gap:6px;margin-top:10px"><input type="checkbox" id="saveSp" ${D.saveSpecial!==false?'checked':''}> احفظ أسعار الفاتورة كأسعار خاصة ليه${(()=>{const n=D.lines.filter(l=>isFirstVip(c,l.pid)).length;return n?` <span class="chip warn">${n} صنف أول مرة</span>`:''})()}</label>`:''}
  </section>

  <section class="panel isec"><div class="ihead"><h3>الأصناف${D.lines.length?` <span class="cnt">${D.lines.length}</span>`:''}</h3></div>
    <div class="addbar">
      <div class="acwrap"><input id="pSearch" type="search" placeholder="🔍 اكتب اسم الصنف واختاره…" autocomplete="off" role="combobox" aria-label="ضيف صنف" aria-autocomplete="list" aria-controls="acList"><div id="acList" class="aclist" role="listbox" hidden></div></div>
      <div class="field af"><label for="pQty">الكمية</label><input type="number" id="pQty" min="1" value="1" class="qin"></div>
      <div class="field af"><label for="pPrice">السعر</label><input type="number" id="pPrice" min="0" placeholder="تلقائي" class="qin"></div>
      <button class="btn pri" id="addLine">إضافة</button>
    </div>
    ${MS&&MS.n?`<div class="mwarn" role="status"><b>⚠️ ${MS.n} صنف من ${D.lines.length} خامته ناقصة</b> · ${fmt(MS.pcs)} قطعة مش هتتعمل دلوقت<small>الفاتورة هتتحفظ عادي. الأصناف دي هتستنى لحد ما الخامة تتشترى، فبلّغ العميل إن التسليم ممكن يتأخر.</small></div>`:''}
    ${tierBar(pcs)}
    ${D.lines.length?`<div class="tbl lines"><table><thead><tr><th>الصنف</th><th style="width:120px">الكمية</th><th style="width:104px">السعر</th>${canG()?'<th style="width:96px">جرام/قطعة</th>':''}<th class="n" style="width:90px">الإجمالي</th><th style="width:44px"></th></tr></thead><tbody>
      ${D.lines.map(rowFor).join('')}
    </tbody></table></div>`:`<p class="hint iempty">اكتب جزء من اسم الصنف، اختاره بالأسهم أو الماوس، و Enter يضيفه ويرجعك للبحث تاني. السعر بيتحط لوحده.</p>`}
    ${canG()&&D.lines.length?gPanel():''}
    <datalist id="plist">${S.products.map(p=>`<option value="${esc(p.name)}"></option>`).join('')}</datalist>
  </section>

  <div class="sumbar ${D.payOpen?'open':''}">
    ${D.payOpen?`<div class="paypanel">
      <div class="field"><label for="ship">الشحن</label><input type="number" id="ship" min="0" value="${D.ship}" class="qin"></div>
      <div class="field"><label for="prev">رصيد سابق (قديم)</label><input type="number" id="prev" min="0" value="${D.prev||''}" placeholder="0" class="qin"></div>
      ${D.editId?editPaidBox(tot):`<div class="field pfield"><label for="paid">المدفوع دلوقتي</label><div class="row" style="gap:4px;flex-wrap:nowrap"><button class="btn sm ${pd>=tot?'pri':''}" id="payAll">دفع كله</button><button class="btn sm ${D.paid===0?'pri':''}" id="payNone">آجل كله</button><input type="number" id="paid" min="0" value="${pd}" class="qin"><select id="payM">${Object.entries(METHODS).map(([k,v])=>`<option value="${k}" ${(D.payMethod||'cash')===k?'selected':''}>${v}</option>`).join('')}</select></div></div>`}
      <div class="field"><label for="idate">التاريخ</label><input type="date" id="idate" value="${D.date}"></div>
      ${can('profit')&&D.lines.length?pfSum():''}
      <div class="row pact">${D.lines.length&&D.lines.every(l=>l.pid)?'<button class="btn sm" data-x="quote">عرض سعر</button>':''}<button class="btn sm ghost" id="clearD">امسح الفاتورة</button></div>
    </div>`:''}
    <div class="sumrow">
      <button type="button" class="sumtog" id="payTog" aria-expanded="${!!D.payOpen}">
        <span class="stot"><small>المطلوب</small><b class="num">${fmt(tot)} ج</b></span>
        <span class="smeta"><span>${pcs} قطعة${payTxt?' · '+payTxt:''}</span>${due>0?`<span class="sdue">آجل ${fmt(due)} ج</span>`:''}${extra?`<span>${extra}</span>`:''}</span>
        <span class="scar" aria-hidden="true">${D.payOpen?'▾':'▴'}</span>
      </button>
      <div class="ssave">${why?`<span class="swhy">${why}</span>`:''}<button class="btn pri big ${why?'soft':''}" id="saveInv">${D.editId?'احفظ التعديل':'احفظ الفاتورة'}</button></div>
    </div>
  </div></div>`;
}
/* Advisory only: which draft lines cannot be made from what is free right now. Never blocks saving.
   Free empties = product stock (already net of open orders). Free oil = on the shelf − reserved for open orders.
   While editing, the invoice's own old lines are added back so it is not counted against itself. */
function draftShort(){
  if(!D||!D.lines.length||!can('stock'))return null;
  const hasOil=(S.materials||[]).some(m=>m.kind==='oil');
  const ek=pid=>{const p=prod(pid);return p?(p.stock_of||p.id):pid};
  const fe={},fo={},po=hasOil?pendOil():{};
  const old=D.editId?S.invoices.find(x=>x.id===D.editId):null;
  const be={},bo={};if(old)old.lines.forEach(l=>{if(!l.pid)return;const k=ek(l.pid);be[k]=(be[k]||0)+l.qty;const r=rcp(l.pid),g=l.ga??l.grams;if(r&&r.oil&&g!=null)bo[r.oil]=(bo[r.oil]||0)+l.qty*g});
  const L=[];let n=0,pcs=0;
  D.lines.forEach((l,i)=>{const p=l.pid&&prod(l.pid);const o={e:0,o:0,full:false};L[i]=o;if(!p)return;const q=+l.qty||0;let cant=0,ce=false,co=false;
    if(p.track){const k=ek(p.id);if(fe[k]==null)fe[k]=Math.max(0,(prod(k)||p).stock+(be[k]||0));const use=Math.min(q,fe[k]);o.e=q-use;fe[k]-=use;cant=o.e;ce=true}
    const r=rcp(p.id),g=lineG(l);
    if(hasOil&&r&&r.oil&&g>0){const m=S.materials.find(x=>x.id===r.oil);if(m){if(fo[m.id]==null)fo[m.id]=Math.max(0,Math.max(0,m.stock)-(po[m.id]||0)+(bo[m.id]||0));const need=q*g,use=Math.min(need,fo[m.id]);o.o=Math.round((need-use)*10)/10;fo[m.id]-=use;if(o.o>0)cant=Math.max(cant,Math.min(q,Math.ceil(o.o/g)));co=true}}
    o.full=ce&&co;if(o.e||o.o){n++;pcs+=cant}});
  return {L,n,pcs};
}
const invPays=id=>S.payments.filter(p=>p.invId===id&&!p.void);
function editPaidBox(total){
  total=r2(total);const cur=r2(invPays(D.editId).reduce((a,p)=>a+p.amount,0));const v=D.paid==null?cur:D.paid;const due=r2(total-v);
  return `<div class="field pfield"><label for="paid">المدفوع على الفاتورة</label><div class="row" style="gap:4px;margin-bottom:4px"><button class="btn sm ${v>=total?'pri':''}" id="payAll">دفع كله</button><button class="btn sm ${v===0?'pri':''}" id="payNone">آجل كله</button></div>
   <div class="row" style="gap:4px;flex-wrap:nowrap"><input type="number" id="paid" min="0" value="${v}" class="qin"><select id="payM" style="padding:5px 6px">${Object.entries(METHODS).map(([k,m])=>`<option value="${k}" ${(D.payMethod||'cash')===k?'selected':''}>${m}</option>`).join('')}</select></div>
   ${v!==cur?`<small class="sub">كان ${fmt(cur)} · ${v>cur?`هتتسجل دفعة ${fmt(r2(v-cur))}`:`هيتلغي ${fmt(r2(cur-v))} من المدفوع`}</small>`:''}${due>0?`<small class="sub">آجل <b class="num" style="color:var(--bad);font-size:15px">${fmt(due)}</b></small>`:''}</div>`;
}
let acItems=[],acI=0;
function searchProducts(q){
  const n=norm(q);if(!n)return[];const toks=n.split(' ');const t=n.replace(/\s/g,'');
  const L=pIndex();
  let r=L.filter(x=>toks.every(k=>x.n.includes(k))||x.t.includes(t));
  const al=(S.alias||{})[t];if(al&&prod(al)&&!r.find(x=>x.p.id===al))r.unshift({p:prod(al),n:'',t:''});
  if(!r.length&&t.length>=3)r=L.map(x=>({...x,s:dice(t,x.t)})).filter(x=>x.s>=.45).sort((a,b)=>b.s-a.s);
  else r.sort((a,b)=>((b.n.startsWith(n))-(a.n.startsWith(n)))||(a.n.length-b.n.length));
  return r.slice(0,8).map(x=>x.p);
}
function drawAC(){
  const box=$('#acList');if(!box)return;const q=$('#pSearch').value;
  acItems=q.trim()?searchProducts(q):[];if(acI>=acItems.length)acI=0;
  if(!q.trim()){box.hidden=true;$('#pPrice').placeholder='تلقائي';return}
  box.innerHTML=acItems.length?acItems.map((p,i)=>{const ap=autoPrice(p.id);return `<button type="button" class="acitem ${i===acI?'on':''}" data-ac="${p.id}" role="option" aria-selected="${i===acI}"><span><b>${esc(p.name)}</b><small>${esc(p.brand)}${p.track&&can('stock')?(p.stock>0?` · فوارغ ${fmt(p.stock)}`:' · <span style="color:var(--bad)">⛔ فوارغه خلصانة</span>'):''}</small></span><span class="acp"><b class="num">${fmt(ap.price)}</b><small>${ap.src}</small></span></button>`}).join('')
    :`<div class="acnone">مفيش صنف بالاسم ده. اضغط Enter وتقدر تسجّله صنف جديد.</div>`;
  box.hidden=false;
  $('#pPrice').placeholder=acItems[acI]?fmt(autoPrice(acItems[acI].id).price):'تلقائي';
  box.querySelector('.on')?.scrollIntoView({block:'nearest'});
}
function pickAC(pid){
  const q=Math.max(1,+$('#pQty').value||1);const pv=$('#pPrice').value;const p=prod(pid);
  learn($('#pSearch').value,pid);
  const ex=D.lines.find(x=>x.pid===pid);
  if(ex){ex.qty=+ex.qty+q;if(pv!==''){ex.price=+pv;ex.auto=false}}
  else D.lines.push({pid,raw:p.name,qty:q,price:pv===''?autoPrice(pid).price:+pv,auto:pv==='',how:'exact',sugg:[]});
  acItems=[];acI=0;$('#pSearch').value='';$('#pPrice').value='';render();toast(`${p.name} · ${q} × ${fmt(D.lines.find(x=>x.pid===pid).price)}`);setTimeout(()=>$('#pSearch')?.focus(),0);
}
function addLine(){
  const txt=$('#pSearch').value.trim();if(!txt){$('#pSearch').focus();return}
  if(acItems.length) return pickAC(acItems[acI].id);
  const q=Math.max(1,+$('#pQty').value||1);const pv=$('#pPrice').value;
  const l={pid:null,raw:'',qty:q,price:pv===''?null:+pv,auto:pv==='',how:'none',sugg:[]};
  setLineText(l,txt);
  const ex=l.pid&&D.lines.find(x=>x.pid===l.pid);
  if(ex){ex.qty=+ex.qty+q;if(pv!==''){ex.price=+pv;ex.auto=false}}else D.lines.push(l);
  $('#pSearch').value='';$('#pPrice').value='';render();setTimeout(()=>$('#pSearch')?.focus(),0);
}
async function createProduct(name,brand,price,page){
  const code='N'+Date.now().toString(36).toUpperCase().slice(-6);
  const p=await q(sb.from('products').insert({code,brand:brand||'أصناف جديدة',name}).select('id').single());
  const rows=[{product_id:p.id,page_id:'ol',price}];if(page&&page!=='ol')rows.push({product_id:p.id,page_id:page,price});
  await q(sb.from('product_prices').insert(rows));
  return p.id;
}
async function newProductFromLine(i){
  const l=D.lines[i];const name=(l.raw||'').trim();
  if(role!=='owner'){toast('إضافة صنف جديد من المالك بس. اختار صنف من القايمة أو اطلب من المالك يضيفه');return}
  if(!(+l.price>0)){toast('اكتب سعر الصنف الأول وبعدين سجّله');return}
  if(name.length<2){toast('اكتب اسم الصنف');return}
  if(!simGuard(name))return;
  const id=await act(()=>createProduct(name,null,+l.price,D.page));if(!id)return;
  await loadAll();l.pid=id;l.how='exact';l.sugg=[];l.auto=false;render();toast(`اتسجل "${name}" صنف جديد بسعر ${fmt(l.price)}`);
}
function editInvoice(id){
  const i=S.invoices.find(x=>x.id===id);if(!i)return;
  newDraft(i.page);D.editId=i.id;D.date=i.date;D.ship=i.ship||0;D.prev=i.prev||0;
  D.cust={id:cust(i.custId)?i.custId:null,name:i.cust.name,phone:i.cust.phone,phone2:i.cust.phone2||'',addr:i.cust.addr};
  D.lines=i.lines.map(l=>({pid:prod(l.pid)?l.pid:null,raw:l.name,qty:l.qty,price:l.price,g0:l.grams??null,auto:false,how:prod(l.pid)?'exact':'none',sugg:[]}));
  $('#modal').hidden=true;go('new');toast(`بتعدّل الفاتورة ${i.no}`);
}
let saving=false;
async function saveInvoice(){
  if(saving)return;saving=true;
  const f=D.cust;
  const payload={p_id:D.editId||null,p_page:D.page,p_date:D.date||today(),
    p_cust:{id:D.cust.id||null,name:f.name.trim(),phone:f.phone.trim(),phone2:f.phone2.trim(),addr:f.addr.trim()},
    p_lines:D.lines.map(l=>({product_id:l.pid,qty:+l.qty,price:+l.price,grams:(canG()&&l.g!=null&&l.g!=='')?+l.g:undefined})),p_ship:+D.ship||0};
  const wasEdit=!!D.editId;
  const oldPrev=wasEdit?(S.invoices.find(x=>x.id===D.editId)?.prev||0):0;const total=r2(D.lines.reduce((a,l)=>a+(+l.qty)*(+l.price),0)+(+D.ship||0)+(+D.prev||0));const paid=wasEdit?0:r2(Math.min(D.paid??total,total));const editCur=wasEdit?r2(invPays(D.editId).reduce((a,p)=>a+p.amount,0)):0;const editTarget=wasEdit&&D.paid!=null?r2(Math.min(D.paid,total)):editCur;const editInv=D.editId;const method=D.payMethod||'cash';const fromOrder=D.fromOrder;
  const r=await act(()=>q(sb.rpc('save_invoice',payload)));
  saving=false;if(!r)return;
  if(D.fromQuote){try{await q(sb.from('quotes').update({status:'converted',invoice_id:r.id}).eq('id',D.fromQuote))}catch(e){logErr('quiet',e,'05.1')}}
  if((S.ready||[]).some(x=>x.qty>0&&D.lines.some(l=>l.pid===x.pid))){try{const n=await q(sb.rpc('ready_alloc',{p_inv:r.id}));if(+n>0)window.afRdy=+n}catch(e){logErr('quiet',e,'05.2')}}
  if((+D.prev||0)>0||oldPrev>0){try{await q(sb.rpc('set_invoice_prev',{p_id:r.id,p_amount:+D.prev||0}))}catch(e){toast('الفاتورة اتحفظت بس الرصيد السابق متسجلش: '+errMsg(e))}}
  try{D.lines.forEach(l=>{if(l.pid&&l.raw&&tight(l.raw)!==tight(prod(l.pid)?.name||''))learn(l.raw,l.pid)})}catch(e){}
  const vc=dCust();if(vc&&vc.type==='vip'&&can('prices')&&D.saveSpecial!==false){const up=[];const seen=new Set();D.lines.forEach(l=>{if(!l.pid||seen.has(l.pid)||!(+l.price>0))return;seen.add(l.pid);if((vc.special||{})[l.pid]!==+l.price)up.push({customer_id:vc.id,product_id:l.pid,price:+l.price})});
    if(up.length){try{await q(sb.from('customer_prices').upsert(up));window.afSpN=up.length}catch(e){toast('الفاتورة اتحفظت بس الأسعار الخاصة متسجلتش: '+errMsg(e))}}}
  if(paid>0){try{await q(sb.from('payments').insert({customer_id:r.customer_id,invoice_id:r.id,amount:paid,method}))}catch(e){toast('الفاتورة اتحفظت بس الدفعة متسجلتش: '+errMsg(e))}}
  if(wasEdit&&editTarget!==editCur){try{
    if(editTarget>editCur){await q(sb.from('payments').insert({customer_id:r.customer_id,invoice_id:r.id,amount:r2(editTarget-editCur),method,note:'اتسجلت من تعديل الفاتورة'}))}
    else if(role!=='owner'){toast('تقليل المدفوع للمالك بس. الفاتورة اتحفظت من غير ما المدفوع يتغير')}
    else{let need=r2(editCur-editTarget),voided=0;const ps=invPays(editInv).sort((a,b)=>(b.date||'').localeCompare(a.date||''));
      for(const p of ps){if(voided>=need)break;await q(sb.from('payments').update({void:true,note:((p.note||'')+' (اتلغت من تعديل الفاتورة)').trim()}).eq('id',p.id));voided=r2(voided+p.amount)}
      const back=r2(voided-need);if(back>0)await q(sb.from('payments').insert({customer_id:r.customer_id,invoice_id:r.id,amount:back,method,note:'باقي دفعة بعد تعديل الفاتورة'}))}
  }catch(e){toast('الفاتورة اتحفظت بس المدفوع متعدلش: '+errMsg(e))}}
  if(fromOrder){try{await q(sb.from('orders').update({status:'done',invoice_id:r.id}).eq('id',fromOrder))}catch(e){logErr('quiet',e,'05.3')}}
  await loadAll();newDraft(D.page);render();showInvoice(r.id);
  const dueNew=!wasEdit?(S.invoices.find(x=>x.id===r.id)||{}).due:null;
  toast((wasEdit?'اتحفظ التعديل':'اتحفظت الفاتورة')+(dueNew?` · ⏱ معاد التسليم المتوقع ${dshow(dueNew)}`:'')+(window.afShortN?` · ${window.afShortN} صنف ناقص اتضاف لقايمة مطلوب من السوق`:'')+(window.afSpN?` · اتحفظ ${window.afSpN} سعر خاص للعميل`:'')+(window.afRdy?` · 🧴 ${window.afRdy} قطعة اتسحبت من الجاهز`:''));window.afShortN=0;window.afSpN=0;window.afRdy=0;
}
