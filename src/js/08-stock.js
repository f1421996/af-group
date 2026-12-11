/* ---------- STOCK ---------- */
let qS='';
let stV=null,stF='act',stLim=40,qpOn=false,qpSkip=new Set(),CNT={};
const soldMap=()=>{const M={};S.invoices.forEach(i=>i.lines.forEach(l=>{if(!l.pid)return;const m=(M[l.pid]??={q:0,s:0});m.q+=l.qty;m.s+=l.qty*l.price}));return M};
const missE=p=>p.cost==null&&!(rcp(p.id)||{}).empty;
const missO=p=>{const m=oilOf(p.id);return !m||(S.mcost||{})[m.id]==null};
const missP=p=>missE(p)||missO(p);
function qpList(){const sm=soldMap();return S.products.filter(p=>missP(p)&&!qpSkip.has(p.id)).sort((a,b)=>((sm[b.id]||{}).s||0)-((sm[a.id]||{}).s||0)||a.name.localeCompare(b.name,'ar'))}
function qpBox(){
  const L=qpList(),tot=S.products.filter(missP).length,done=S.products.length-tot;
  if(!L.length)return `<div class="panel" id="qpBox" style="border-inline-start:4px solid var(--ok)"><h3 style="margin:0">⚡ تسعير سريع</h3><p class="hint" style="margin:6px 0 0">${tot?`فاضل ${tot} صنف إنت اتخطيتهم. <button class="btn sm" data-x="qpReset">ارجعلهم</button>`:'كل الأصناف ليها سعر فارغ وسعر زيت 👌'}</p><button class="btn sm" data-x="qpOff" style="margin-top:6px">اقفل</button></div>`;
  const p=L[0],r=rcp(p.id)||{},m=oilOf(p.id),oc=m?(S.mcost||{})[m.id]:null,sm=soldMap()[p.id],g=gOf(p.id);
  return `<div class="panel qp" id="qpBox"><div class="row" style="justify-content:space-between"><h3 style="margin:0">⚡ تسعير سريع</h3><div class="row"><span class="sub">خلصت ${done} من ${S.products.length}</span><button class="btn sm ghost" data-x="qpOff">✕ اقفل</button></div></div>
   <div class="pgline" style="margin:8px 0"><div class="pgbar"><i style="width:${Math.round(done/S.products.length*100)}%"></i></div><b>${Math.round(done/S.products.length*100)}%</b><span class="sub">فاضل ${tot}</span></div>
   <div class="qpname"><b>${esc(p.name)}</b> <span class="sub">${esc(p.brand||'')}</span>${sm?`<span class="chip ok">اتباع ${sm.q} قطعة · ${fmt(sm.s)} ج</span>`:'<span class="chip">لسه ما اتباعش</span>'}</div>
   <div class="qpf">
    <label>سعر الفارغ (للقطعة)<input type="number" id="qpE" min="0" step="0.01" value="${p.cost??''}" ${r.empty?'disabled title="الفارغ متسعّر من الخامات"':''} placeholder="${missE(p)?'ناقص':''}" class="${missE(p)?'miss':''}"></label>
    <label>سعر جرام الزيت<input type="number" id="qpO" min="0" step="0.0001" value="${oc??''}" placeholder="${oc==null?'ناقص':''}" class="${oc==null?'miss':''}"><small class="sub" id="qpK">${oc!=null?'الكيلو = '+fmt(oc*1000)+' ج':'اكتب سعر الجرام (الكيلو ÷ 1000)'}</small></label>
    <label>كحول&amp;سلوفان <span class="sub">(تكلفة القطعة)</span><input type="number" id="qpX" min="0" step="0.01" value="${r.extra||''}" placeholder="0"></label>
   </div>
   <div class="row" style="justify-content:space-between;margin-top:10px"><span class="sub" id="qpC">${g?`تكلفة القطعة على ${fmtG(g)} جم ≈ <b>${(()=>{const c=unitCostOf(p.id,g);return c!=null?fmt(c)+' ج':'—'})()}</b>`:'التكلفة بتتحسب على تركيز كل فاتورة'}</span>
    <div class="row"><button class="btn" data-x="qpSkip" data-id="${p.id}">تخطّى</button><button class="btn pri" data-x="qpSave" data-id="${p.id}">احفظ ← اللي بعده</button></div></div>
   <p class="hint" style="margin:6px 0 0">Enter = احفظ واللي بعده. اللي بتسيبه فاضي مش بيتغيّر. الأصناف اللي اتباعت بتيجي الأول.</p></div>`;
}
async function qpSave(pid){
  const p=prod(pid);if(!p)return;const r=rcp(pid)||{};
  const e=$('#qpE'),o=$('#qpO'),x=$('#qpX');
  const ev=e&&!e.disabled&&e.value!==''?Math.max(0,+e.value):null,ov=o.value!==''?Math.max(0,+o.value):null,xv=x.value!==''?Math.max(0,+x.value):(r.extra||0);
  const m=oilOf(pid),oc=m?(S.mcost||{})[m.id]:null;
  const ok=await act(async()=>{
    if(ev!=null&&ev!==p.cost)await q(sb.from('product_costs').upsert({product_id:pid,cost:ev}));
    if(ov!=null&&ov!==oc)await q(sb.rpc('set_oil_cost',{p_product:pid,p_cost:ov}));
    if(xv!==(r.extra||0)){const r2=rcp(pid)||{};await q(sb.rpc('set_recipe',{p_product:pid,p_oil:r2.oil||null,p_grams:r2.grams??null,p_empty:r2.empty||null,p_extra:xv}))}
  });if(!ok)return;
  await loadAll();const still=S.products.find(z=>z.id===pid);if(still&&missP(still))qpSkip.add(pid);
  render();toast(`اتحفظ ${p.name}`);setTimeout(()=>{const n=$('#qpE:not([disabled])')||$('#qpO');if(n)n.focus()},60);
}
function stStats(){
  const sm=soldMap(),own=can('cost');
  const miss=S.products.filter(missP),missSold=miss.filter(p=>sm[p.id]);
  const neg=S.products.filter(p=>p.stock<0||(oilOf(p.id)||{}).stock<0);
  const val=own?S.products.reduce((a,p)=>a+Math.max(0,p.stock)*(p.cost||0),0)+(S.materials||[]).reduce((a,m)=>a+Math.max(0,m.stock)*((S.mcost||{})[m.id]||0),0):0;
  return {sm,miss,missSold,neg,val};
}
function vStock(){
  const own=can('cost'),cnt=countMode&&['owner','stock'].includes(role);
  if(!stV||(stV==='prices'&&!own))stV='stock';if(cnt)stV='stock';
  const st=stStats(),L=S.low||[];
  const k=(t,v,sub,c,go)=>`<button class="panel kpi stk" data-x="stGo" data-id="${go}" ${c?`style="border-inline-start:4px solid ${c}"`:''}><small>${t}</small><b class="num">${v}</b><span>${sub}</span></button>`;
  const head=`<div class="row" style="justify-content:space-between"><div class="row" style="gap:8px"><h2>${role==='stock'?'🏬 المخزن':'المخزن'}</h2>${dupBtn()}</div>${['owner','stock'].includes(role)?(cnt?'<div class="row"><button class="btn" data-x="countOff">إلغاء الجرد</button><button class="btn pri" data-x="countSave">احفظ الجرد</button></div>':'<div class="row" style="gap:6px"><button class="btn" data-x="cntSheet">🖨 ورقة جرد</button><button class="btn" data-x="countOn">📋 جرد</button></div>'):''}</div>
   ${cnt?'':(()=>{const R=avRows(),av=R.oil.filter(x=>x.have>0).length+R.emp.filter(x=>x.have>0).length,sh=R.oil.concat(R.emp).filter(x=>x.av<0).length;return `<div class="grid stkpi" style="grid-template-columns:repeat(auto-fit,minmax(150px,1fr))">${k('أصناف متاحة',av,`${R.oil.filter(x=>x.have>0).length} زيت · ${R.emp.filter(x=>x.have>0).length} فارغ`,'var(--ok)','stock:have')}${k('🔴 ناقص للأوردرات',sh,sh?'لازم تتطلب من المورد':'كله مكفي 👌',sh?'var(--bad)':'var(--ok)','stock:short')}${own?k('قيمة المخزن',pv(fmt(st.val))+' ج','زيوت + فوارغ بسعر التكلفة','','stock:have'):''}</div>`})()}
   ${cnt?'':`<div class="seg" role="tablist"><button class="${stV==='stock'?'on':''}" data-stv="stock">📦 المتاح</button><button class="${stV==='today'?'on':''}" data-stv="today">📥 توريد ومطلوب${marketList().length?` <b class="bad-t">${marketList().length}</b>`:''}</button>${own?`<button class="${stV==='prices'?'on':''}" data-stv="prices">💰 الأسعار</button>`:''}</div>`}`;
  if(stV==='today'){
    if(RCV)return head+rcvBox();
    const pur=[...S.purchases].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,12);const ro=L.length?[]:reorderList();
    return head+marketPanel()+lowPanel(true)+(ro.length?`<div class="panel"><div class="row" style="justify-content:space-between"><h3 style="margin:0">اقتراح الشراء</h3><button class="btn sm pri" data-x="supWA">📲 ابعتها للمورد</button></div><div class="tbl" style="margin-top:8px"><table><tbody>${ro.map(x=>`<tr><td><b>${esc(x.p.name)}</b><div class="sub">باقي ${x.p.stock} · يخلص خلال ${Math.max(0,Math.floor(x.days))} يوم</div></td><td class="n"><b>اطلب ${x.need}</b></td></tr>`).join('')}</tbody></table></div></div>`:'')+
    `<div class="panel" style="border-inline-start:4px solid var(--accent)"><div class="row" style="justify-content:space-between"><div><h3 style="margin:0">📥 استلام شحنة</h3><p class="hint" style="margin:4px 0 0">جالك فوارغ من المورد؟ سجّلها كلها مرة واحدة، والصق لستته من واتساب.</p></div><button class="btn pri" data-x="rcvOn">ابدأ الاستلام</button></div></div><div class="panel"><h3>➕ سجّل توريد (صنف واحد أو زيت)</h3>
     <div class="row"><input type="search" id="buyN" list="plist3" placeholder="اكتب اسم الصنف" style="flex:2;min-width:180px" autocomplete="off"><datalist id="plist3">${S.products.map(p=>`<option value="${esc(p.name)}"></option>`).join('')}</datalist>
     <div class="seg" style="flex:0 0 auto;padding:3px"><button class="on" data-buyk="emp" type="button">🍶 فوارغ</button><button data-buyk="oil" type="button">🧪 زيت</button></div><select id="buyK" hidden aria-label="نوع الشراء"><option value="emp">فوارغ (عدد)</option><option value="oil">زيت</option></select></div>
     <div class="row" style="margin-top:8px"><input type="number" id="buyQ" placeholder="العدد" min="0" step="0.01" style="width:110px"><select id="buyU" hidden aria-label="الوحدة"><option value="kg">كجم</option><option value="g">جم</option></select>${can('purchaseCost')?'<input type="number" id="buyC" placeholder="سعر الفارغ للقطعة" style="width:150px"><select id="buyM" aria-label="اتدفع منين">'+Object.entries(METHODS).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')+'<option value="credit">آجل على المورد</option></select>'+((S.suppliers||[]).filter(x=>x.active).length?'<select id="buySup" aria-label="المورد"><option value="">— من غير مورد —</option>'+S.suppliers.filter(x=>x.active).map(x=>`<option value="${x.id}">${esc(x.name)}</option>`).join('')+'</select>':''):''}<button class="btn pri" id="buyAdd">سجّل</button></div>
     <p class="hint">${can('purchaseCost')?'الزيت: الكمية بالكيلو أو الجرام + إجمالي اللي دفعته، والسيستم يحسب سعر الجرام لوحده.':'الزيت بالكيلو أو الجرام.'}</p>
     ${pur.length?`<details><summary class="sub">آخر التوريدات (${pur.length})</summary><div class="tbl" style="margin-top:6px"><table><tbody>${pur.map(x=>`<tr><td class="num">${dshow(x.date)}</td><td>${esc(x.product)}</td><td class="n">+${x.qty}</td>${can('cost')?`<td class="n">${x.cost!=null?fmt(x.cost):'—'}</td>`:''}<td class="sub">${esc(x.by)}</td></tr>`).join('')}</tbody></table></div></details>`:''}</div>`;
  }
  const sm=st.sm,lowIds=new Set(L.map(x=>x.pid).filter(Boolean));
  const fl={act:['الشغالين',p=>sm[p.id]||p.stock!==0||(oilOf(p.id)||{}).stock],all:['الكل',()=>true]};
  if(stV==='prices'){fl.miss=['ناقص سعر',missP]}else{fl.neg=['بالسالب',p=>p.stock<0||(oilOf(p.id)||{}).stock<0];fl.low=['قرب يخلص',p=>{const m=oilOf(p.id);return lowIds.has(p.id)||(S.low||[]).some(x=>x.name===p.name)||(p.stock>0&&p.stock<5)}]}
  if(!fl[stF])stF='act';
  if(stF==='act'&&!S.products.some(fl.act[1]))stF='all';
  const l=S.products.filter(p=>fl[stF][1](p)&&(!qS||norm(p.name).includes(norm(qS))||norm(p.brand||'').includes(norm(qS)))).sort((a,b)=>((sm[b.id]||{}).q||0)-((sm[a.id]||{}).q||0)||a.name.localeCompare(b.name,'ar'));
  const shown=l.slice(0,stLim);
  const bar=`<div class="row stbar"><div class="row" style="gap:6px">${Object.entries(fl).map(([k2,[t,f]])=>`<button class="chip ${stF===k2?'on':''}" data-stf="${k2}">${t} <b>${S.products.filter(f).length}</b></button>`).join('')}</div><input type="search" id="qS" placeholder="ابحث بالاسم أو الماركة" value="${esc(qS)}" style="flex:1;min-width:160px;max-width:300px"></div>`;
  const more=l.length>shown.length?`<button class="btn" data-x="stMore" style="width:100%;margin-top:8px">عرض ${Math.min(40,l.length-shown.length)} كمان (فاضل ${l.length-shown.length})</button>`:'';
  if(stV==='prices'){
    return head+(qpOn?qpBox():`<div class="panel" style="border-inline-start:4px solid var(--accent)"><div class="row" style="justify-content:space-between"><div><h3 style="margin:0">⚡ تسعير سريع</h3><p class="hint" style="margin:4px 0 0">بيجيبلك الأصناف الناقصة واحد واحد، تكتب السعر وتدوس Enter. ${st.missSold.length?`ابدأ بالـ<b>${st.missSold.length}</b> اللي اتباعوا عشان الربح يتحسب صح.`:''}</p></div><button class="btn pri" data-x="qpOn" ${st.miss.length?'':'disabled'}>ابدأ (${st.miss.length} ناقص)</button></div></div>`)+bar+
    `<div class="tbl"><table><thead><tr><th>الصنف</th><th>سعر الفارغ</th><th>سعر جرام الزيت</th><th>كحول&amp;سلوفان</th><th>تركيز افتراضي</th><th class="n">تكلفة القطعة</th></tr></thead><tbody>
    ${shown.map(p=>{const r=rcp(p.id)||{},m=oilOf(p.id),oc=m?S.mcost[m.id]:null,g=gOf(p.id),uc=g?unitCostOf(p.id,g):null;
     return `<tr><td><b>${esc(p.name)}</b><div class="sub">${esc(p.brand||'')}${sm[p.id]?` · اتباع ${sm[p.id].q}`:''}</div></td>
     <td><input type="number" min="0" step="0.01" data-pc="${p.id}" value="${p.cost??''}" placeholder="ناقص" style="width:90px;${missE(p)?'border-color:var(--warn)':''}" aria-label="سعر الفارغ"></td>
     <td><input type="number" min="0" step="0.0001" data-oc="${p.id}" value="${oc??''}" placeholder="ناقص" style="width:90px;${oc==null?'border-color:var(--warn)':''}" aria-label="سعر جرام الزيت">${oc!=null?`<div class="sub">كيلو ${fmt(oc*1000)}</div>`:''}</td>
     <td>${p.size_ml!=null?`<span class="sub" title="كحول على حجم ${fmtG(p.size_ml)} ملي + سلوفان">تلقائي ${(()=>{const x=alcX(p.id,gOf(p.id)||7.5);return x!=null?fmt(x):'—'})()} ج<br>${fmtG(p.size_ml)} ملي</span>`:`<input type="number" min="0" step="0.01" data-xc="${p.id}" value="${r.extra||''}" placeholder="0" style="width:70px" aria-label="كحول وسلوفان">`}</td>
     <td><input type="number" min="0" step="0.01" data-conc="${p.id}" value="${r.grams??''}" placeholder="${avgG(p.id)?fmtG(avgG(p.id)):'جم'}" style="width:72px" aria-label="تركيز افتراضي"></td>
     <td class="n">${uc!=null?`<b>${fmt(uc)}</b>${!r.grams?`<div class="sub">على ${fmtG(g)} جم</div>`:''}`:'<span class="sub">—</span>'}</td></tr>`}).join('')||'<tr><td colspan="6" class="empty">مفيش أصناف هنا 👌</td></tr>'}
    </tbody></table></div>${more}
    <div class="panel" style="margin-top:10px"><b>🧪 الكحول والسلوفان (بيتحسبوا لوحدهم على حجم كل إزازة)</b><div class="row" style="gap:10px;margin-top:8px;flex-wrap:wrap"><label class="sub">سعر لتر الكحول<input type="number" min="0" step="0.5" data-cs="alcohol_liter" value="${CS().alcohol_liter}" style="width:90px"></label><label class="sub">السلوفان للقطعة<input type="number" min="0" step="0.25" data-cs="cellophane" value="${CS().cellophane}" style="width:80px"></label><label class="sub">كثافة الزيت<input type="number" min="0.5" max="1.5" step="0.01" data-cs="oil_density" value="${CS().oil_density}" style="width:80px"></label></div><p class="hint" style="margin:6px 0 0">الكحول = (حجم الإزازة − حجم الزيت) × سعر الملي. مثال 100 ملي و7.5 جم: ${(()=>{const c=CS();const x=Math.max(0,100-7.5/(+c.oil_density||0.95))*(+c.alcohol_liter||0)/1000;return fmt(x)+' + '+fmt(+c.cellophane||0)+' = '+fmt(x+(+c.cellophane||0))})()} ج. البوكسات والشنط بتفضل على المبلغ اللي مكتوب يدوي.</p></div>
    <div class="panel" style="margin-top:10px"><div class="row" style="justify-content:space-between"><div><b>🔄 إعادة حساب تكلفة الفواتير</b><p class="hint" style="margin:4px 0 0">تكلفة كل فاتورة بتتثبت وقت ما تتعمل، عشان لما سعر الزيت يتغير بعدين أرباحك القديمة ما تتغيرش. لو عدّلت سعر غلط ومحتاج الفواتير تتحسب بالسعر الجديد، دوس هنا.</p></div>
     <div class="row"><select id="rcP"><option value="m">فواتير الشهر ده</option><option value="all">كل الفواتير</option></select><button class="btn" data-x="recost">أعد الحساب</button></div></div></div>
    <p class="hint">التركيز الافتراضي اختياري: بيتكتب لوحده في الفاتورة لو العميل ملوش تركيز قبل كده، وإنت تغيّره براحتك. لو سايبه فاضي التكلفة بتتحسب على تركيز كل فاتورة.</p>`;
  }
  if(stV==='stock')return avView(head,cnt);
  const po=pendOil();
  return head+(cnt?'<div class="demo" style="margin:0"><span>وضع الجرد: اكتب العدد اللي على الرف للأصناف اللي عدّيتها بس، وسيب الباقي فاضي. تقدر تدوّر وتفلتر واللي كتبته مش بيضيع. في الآخر دوس "احفظ الجرد".</span></div>':'')+bar+
   `<div class="stl">${shown.map(p=>{const m=oilOf(p.id),cp=capOf(p,po),c=CNT[p.id]||{};
    return `<div class="stc ${p.stock<0||(m&&m.stock<0)?'neg':''}"><div class="stn"><b>${esc(p.name)}</b><span class="sub">${esc(p.brand||'')}${sm[p.id]?` · اتباع ${sm[p.id].q}`:''}</span></div>
     <div class="stv"><div><small>🍶 فوارغ</small><b class="${p.stock<0?'bad-t':p.stock<5?'warn-t':''}">${p.stock}</b></div><div><small>🧪 زيت</small><b class="${m&&m.stock<0?'bad-t':''}">${m?kgS(m.stock):'—'}</b>${m&&po[m.id]?`<small>محجوز ${kgS(po[m.id])}</small>`:''}</div><div><small>يكفي يعمل</small><b class="${cp==null?'':cp<5?'bad-t':cp<15?'warn-t':'ok-t'}">${cp==null?'—':cp}</b></div></div>
     ${cnt?`<div class="stin"><label>فوارغ فعلي<input type="number" min="0" inputmode="numeric" data-cnt="${p.id}" value="${c.e??''}" placeholder="${p.stock}"></label><label>زيت فعلي (جم)<input type="number" min="0" step="0.1" inputmode="decimal" data-ocnt="${p.id}" value="${c.o??''}" placeholder="${m?fmtG(m.stock):'—'}"></label></div>`:''}</div>`}).join('')||'<div class="panel empty">مفيش أصناف هنا 👌</div>'}</div>${more}`;
}
/* ---------- v56: المتاح (simple stock) ---------- */
let stK='oil',avF='have',avOpen=null,cntZero=false,cntF='all';
const cntCode=(k,n)=>n==null?'':(k==='oil'?'Z':'F')+n;
function useMaps(){
  const from=ld(new Date(Date.now()-30*864e5)),o={},e={};
  S.invoices.forEach(i=>{if(i.date<from)return;i.lines.forEach(l=>{if(!l.pid)return;e[l.pid]=(e[l.pid]||0)+l.qty;const r=rcp(l.pid),g=l.ga??l.grams;if(r&&r.oil&&g!=null)o[r.oil]=(o[r.oil]||0)+l.qty*g})});
  return {o,e};
}
const resEmp=()=>{const o={};(S.queue||[]).filter(x=>!x.done).forEach(i=>i.lines.forEach(l=>{if(l.pid&&!isCk(l))o[l.pid]=(o[l.pid]||0)+l.qty}));return o};
function avRows(){
  const U=useMaps(),po=pendOil(),re=resEmp(),R={oil:[],emp:[]};
  const byOil={};S.products.forEach(p=>{const r=rcp(p.id);if(r&&r.oil)(byOil[r.oil]??=[]).push(p.name)});
  (S.materials||[]).filter(m=>m.kind==='oil').forEach(m=>{const res=po[m.id]||0,raw=m.stock,have=Math.max(0,raw),av=have-res,rate=(U.o[m.id]||0)/30;
    R.oil.push({k:'oil',id:m.id,no:m.cnt_no,name:m.name,sub:(byOil[m.id]||[]).filter(n=>norm(n)!==norm(m.name.replace(/^زيت /,''))).slice(0,3).join(' · '),raw,have,res,av,rate,days:rate>0?av/rate:null,u:U.o[m.id]||0})});
  const grp={};S.products.forEach(p=>{if(p.stock_of)(grp[p.stock_of]??=[]).push(p)});
  S.products.filter(p=>p.track&&!p.stock_of).forEach(p=>{const al=grp[p.id]||[],res=(re[p.id]||0)+al.reduce((t,a)=>t+(re[a.id]||0),0),u=(U.e[p.id]||0)+al.reduce((t,a)=>t+(U.e[a.id]||0),0),raw=p.stock+res,have=Math.max(0,raw),av=have-res,rate=u/30;
    R.emp.push({k:'emp',id:p.id,no:p.cnt_no,name:p.name,sub:al.length?'نفس الفارغ: '+al.map(a=>a.name).join(' · '):(p.brand||''),raw,have,res,av,rate,days:rate>0?av/rate:null,u})});
  R.oil.concat(R.emp).forEach(x=>x.st=x.av<0?'bad':(x.have<=0?'out':(x.days!=null&&x.days<7?'warn':'ok')));
  return R;
}
const avQ=(x,v)=>x.k==='oil'?kgS(v):fmt(v);
const AVF={have:['عندي منه',x=>x.have>0],short:['🔴 ناقص للأوردرات',x=>x.av<0],warn:['🟡 قرب يخلص',x=>x.st==='warn'],out:['خلص',x=>x.have<=0&&x.res<=0],all:['الكل',()=>true]};
function avView(head,cnt){
  if(cnt&&stK==='rdy')stK='oil';const R=avRows(),L0=R[stK]||R.oil;if(cnt)avF='all';if(!AVF[avF])avF='have';
  const NEG=R.oil.concat(R.emp).filter(x=>x.raw<0),cKey=x=>(x.k==='oil'?'o:':'e:')+x.id,cHas=x=>{const v=(CNT[cKey(x)]||{}).v;return v!=null&&v!==''};
  if(cnt&&cntF==='neg'&&!NEG.length)cntF='all';
  const L=L0.filter(cnt&&cntF==='neg'?x=>x.raw<0:AVF[avF][1]).filter(x=>!qS||norm(x.name).includes(norm(qS))||norm(x.sub).includes(norm(qS))||cntCode(x.k,x.no).toLowerCase()===qS.trim().toLowerCase()||String(x.no)===qS.trim())
    .sort(cnt?(a,b)=>(a.no||1e9)-(b.no||1e9):avF==='short'?(a,b)=>a.av-b.av:(a,b)=>b.u-a.u||a.name.localeCompare(b.name,'ar'));
  const shown=L.slice(0,cnt?Math.max(stLim,120):stLim);
  const tabs=`<div class="seg avk" role="tablist"><button class="${stK==='oil'?'on':''}" data-avk="oil">🧪 زيوت <b>${R.oil.filter(x=>x.have>0).length}</b></button><button class="${stK==='emp'?'on':''}" data-avk="emp">🍶 فوارغ <b>${R.emp.filter(x=>x.have>0).length}</b></button><button class="${stK==='rdy'?'on':''}" data-avk="rdy">🧴 جاهز <b>${(S.ready||[]).filter(x=>x.qty>0).length}</b></button></div>`;
  if(stK==='rdy'&&!cnt)return readyView(head+tabs,cnt);
  const chips=cnt?'':`<div class="row" style="gap:6px;flex-wrap:wrap">${Object.entries(AVF).map(([k,[t,f]])=>`<button class="chip ${avF===k?'on':''}" data-avf="${k}">${t} <b>${L0.filter(f).length}</b></button>`).join('')}</div>`;
  const bar=`<div class="row stbar">${chips}<input type="search" id="qS" placeholder="ابحث بالاسم أو الكود" value="${esc(qS)}" style="flex:1;min-width:160px;max-width:300px"></div>`;
  const more=L.length>shown.length?`<button class="btn" data-x="stMore" style="width:100%;margin-top:8px">عرض ${Math.min(40,L.length-shown.length)} كمان (فاضل ${L.length-shown.length})</button>`:'';
  const dot={ok:'🟢',warn:'🟡',bad:'🔴',out:'⚪'};
  const cntBox=cnt?`<div class="panel" style="border-inline-start:4px solid var(--accent)"><b>📋 وضع الجرد</b><p class="hint" style="margin:4px 0 8px">اكتب الموجود على الرف: الزيت بالجرام صافي (من غير الإزازة)، والفوارغ بالعدد. اللي محجوز للأوردرات السيستم بيحسبه لوحده. تقدر تنقل من الورقة بسرعة: كل سطر <b dir="ltr">Z12 450</b> أو <b dir="ltr">F33 20</b>.</p>
    ${cntF==='neg'?'':`<textarea id="cntPaste" rows="3" placeholder="Z12 450&#10;F33 20" dir="ltr" style="width:100%"></textarea>`}<div class="row" style="justify-content:space-between;margin-top:6px">${cntF==='neg'?'<span></span>':'<button class="btn sm" data-x="cntPaste">نقل الأرقام ↓</button>'}<span class="sub" id="cntInfo">${Object.values(CNT).filter(v=>v.v!=null&&v.v!=='').length} صنف مكتوب</span></div>
    ${cntF==='neg'?'':`<label class="row" style="gap:6px;margin-top:8px"><input type="checkbox" id="cntZero" ${cntZero?'checked':''}> <span>أي زيت أو فارغ <b>ما اتكتبش</b> يبقى رصيده صفر (جرد كامل)</span></label>`}
    ${NEG.length?`<div class="cnf"><button class="${cntF==='neg'?'on':''}" data-x="cntF" data-id="neg">🔴 اللي بالسالب بس (${NEG.length})</button><button class="${cntF==='all'?'on':''}" data-x="cntF" data-id="all">كل الأصناف</button></div>
    ${cntF==='neg'?`<p class="hint" style="margin:8px 0 0">دول ${NEG.length} صنف السيستم شايف رصيدهم أقل من صفر (${R.oil.filter(x=>x.raw<0).length} زيت · ${R.emp.filter(x=>x.raw<0).length} فارغ). عدّ الموجود فعلاً على الرف واكتبه، ولو مفيش اكتب 0. اتكتب <b>${NEG.filter(cHas).length}</b> من <b>${NEG.length}</b>.</p><div class="cnp"><i style="width:${Math.round(NEG.filter(cHas).length/NEG.length*100)}%"></i></div>`:''}`:''}</div>`:'';
  const rows=shown.map(x=>{const key=(x.k==='oil'?'o:':'e:')+x.id,c=CNT[key]||{};
    return `<div class="avr ${x.st}${cnt&&cHas(x)?' cdone':''}" ${cnt?'':`data-x="avOpen" data-id="${x.k}:${x.id}"`}><div class="avn"><span class="avc">${cntCode(x.k,x.no)}</span><div><b>${cnt&&cHas(x)?'✅':dot[x.st]} ${esc(x.name.replace(/^زيت /,''))}</b>${cnt&&x.raw<0?`<div class="avneg">السيستم شايف ${avQ(x,x.raw)}${x.res?` · محجوز للأوردرات ${avQ(x,x.res)}`:''}</div>`:x.sub?`<div class="sub">${esc(x.sub)}</div>`:''}</div></div>
     ${cnt?`<label class="avin"><small>${x.k==='oil'?'جرام':'عدد'}</small><input type="number" min="0" step="${x.k==='oil'?'0.1':'1'}" inputmode="decimal" data-cnt="${key}" value="${c.v??''}" placeholder="${x.have>0?fmtG(x.have):'0'}"></label>`
     :`<div class="avq"><div><small>عندي</small><b>${x.have>0?avQ(x,x.have):'—'}</b></div><div><small>محجوز</small><b>${x.res?avQ(x,x.res):'—'}</b></div><div class="avm"><small>المتاح</small><b>${x.av<0?'ناقص '+avQ(x,-x.av):avQ(x,x.av)}</b></div></div>`}</div>`}).join('');
  return head+tabs+cntBox+bar+`<div class="avl">${rows||'<div class="panel empty">مفيش أصناف هنا 👌</div>'}</div>${more}`;
}
function avDetail(k,id){
  const R=avRows(),x=R[k==='oil'?'oil':'emp'].find(r=>r.id===id);if(!x)return;
  const own=can('cost');
  const buys=k==='oil'?(S.supInvLines||[]).filter(l=>l.material_id===id).map(l=>{const v=(S.supInv||[]).find(i=>i.id===l.invoice_id)||{};return {d:v.date,who:((S.suppliers||[]).find(s=>s.id===v.supplier_id)||{}).name||'',q:kgS(l.unit==='kg'?l.qty*1000:l.qty),c:l.qty?l.net_total/(l.unit==='kg'?l.qty:l.qty/1000):null}}).sort((a,b)=>(b.d||'').localeCompare(a.d||'')).slice(0,6)
    :(S.purchases||[]).filter(p=>p.product===x.name).slice(0,6).map(p=>({d:p.date,who:p.by||'',q:p.qty,c:p.cost}));
  const ords=[];(S.queue||[]).filter(i=>!i.done).forEach(i=>{let q=0;i.lines.forEach(l=>{if(isCk(l))return;if(k==='oil'){if(l.oid===id&&l.g!=null)q+=l.qty*l.g}else if(l.pid===id)q+=l.qty});if(q)ords.push({no:i.no,c:i.cust,q})});
  const prods=k==='oil'?S.products.filter(p=>(rcp(p.id)||{}).oil===id).map(p=>p.name):[];
  $('#modal').innerHTML=`<div class="mbox" style="max-width:560px"><div class="row" style="justify-content:space-between"><div><h2 style="margin:0">${esc(x.name)}</h2><div class="sub">كود الجرد <b dir="ltr">${cntCode(x.k,x.no)}</b>${prods.length?' · '+esc(prods.join(' · ')):''}</div></div><button class="btn" data-close="1">إغلاق</button></div>
   <div class="avq" style="margin:12px 0"><div><small>عندي</small><b>${avQ(x,x.have)}</b></div><div><small>محجوز للأوردرات</small><b>${avQ(x,x.res)}</b></div><div class="avm ${x.st}"><small>المتاح</small><b>${x.av<0?'ناقص '+avQ(x,-x.av):avQ(x,x.av)}</b></div></div>
   ${x.raw<0?`<p class="hint" style="color:var(--warn)">⚠️ رصيده في السيستم كان بالسالب (${avQ(x,x.raw)}) لأن دخوله ما اتسجلش. هيتظبط مع الجرد.</p>`:''}<div class="row" style="gap:6px;flex-wrap:wrap"><span class="chip">استهلاك آخر 30 يوم: <b>${avQ(x,x.u)}</b></span><span class="chip ${x.st==='warn'||x.st==='bad'?'warn':''}">${x.days==null?'مفيش سحب الشهر ده':x.days<=0?'مش مكفي':'يكفي حوالي '+Math.floor(x.days)+' يوم'}</span></div>
   ${ords.length?`<h3 style="margin:14px 0 6px">محجوز لـ</h3><div class="tbl"><table><tbody>${ords.map(o=>`<tr><td>${esc(o.c||'—')} <span class="sub" dir="ltr">${esc(o.no)}</span></td><td class="n"><b>${avQ(x,o.q)}</b></td></tr>`).join('')}</tbody></table></div>`:''}
   ${buys.length?`<h3 style="margin:14px 0 6px">آخر توريدات</h3><div class="tbl"><table><tbody>${buys.map(b=>`<tr><td class="num">${b.d?dshow(b.d):''}</td><td>${esc(b.who)}</td><td class="n">${k==='oil'?b.q:'+'+b.q}</td>${own?`<td class="n">${b.c!=null?fmt(b.c)+(k==='oil'?' /كجم':''):'—'}</td>`:''}</tr>`).join('')}</tbody></table></div>`:'<p class="hint" style="margin-top:12px">مفيش توريدات متسجلة للصنف ده.</p>'}</div>`;
  $('#modal').hidden=false;
}
function cntPasteApply(){
  const t=($('#cntPaste')||{}).value||'';const R=avRows();let n=0,bad=[];
  AR(t).split(/\r?\n/).map(s=>s.trim()).filter(Boolean).forEach(s=>{const m=s.match(/^([ZzFfزف])?\s*-?\s*(\d+)\s*[:=\-\s]\s*(\d+(?:\.\d+)?)/);if(!m){bad.push(s);return}
    let k=m[1]?(/[Zzز]/.test(m[1])?'oil':'emp'):stK;const no=+m[2];const x=R[k].find(r=>r.no===no);if(!x){bad.push(s);return}
    (CNT[(k==='oil'?'o:':'e:')+x.id]??={}).v=m[3];n++});
  render();toast(`اتنقل ${n} رقم${bad.length?` · ${bad.length} سطر مش مفهوم: ${bad.slice(0,3).join(' | ')}`:''}`);
}
async function saveCount2(){
  const e=[],o=[];Object.entries(CNT).forEach(([k,v])=>{if(v.v==null||v.v==='')return;const [t,id]=k.split(':');(t==='o'?o:e).push({id,counted:+v.v})});
  if(!e.length&&!o.length&&!cntZero){toast('اكتب العدد الفعلي لصنف واحد على الأقل');return}
  if(cntZero&&!confirm(`جرد كامل: كل زيت أو فارغ ما اتكتبش هيتصفّر.\nمكتوب: ${o.length} زيت و ${e.length} فارغ. أكمل؟`))return;
  const r=await act(()=>q(sb.rpc('stock_count',{p_empties:e,p_oils:o,p_zero:cntZero})));if(!r)return;
  countMode=false;CNT={};cntZero=false;await loadAll();render();toast(`اتحفظ الجرد · ${r.oils||0} زيت · ${r.empties||0} فارغ${r.zeroed?` · ${r.zeroed} اتصفّر`:''}`);
}
function marketSheetHTML(){
  const L=marketList(),E=L.filter(x=>!x.isOil),O=L.filter(x=>x.isOil);
  const tb=(t,rows,emp)=>rows.length?`<h2>${t} <small>(${rows.length} صنف)</small></h2><table><thead><tr><th style="width:12%">الكود</th><th>الصنف</th><th style="width:18%">المطلوب</th><th style="width:18%">اتشرى</th><th style="width:7%">✓</th></tr></thead><tbody>${rows.map(x=>{const no=emp?(prod(x.pid)||{}).cnt_no:x.no;return `<tr><td class="c">${no?(emp?'F':'Z')+no:''}</td><td>${esc(emp?x.name:x.name.replace(/^زيت /,''))}${x.track?'':' <small>(بالطلب)</small>'}</td><td class="c"><b>${emp?fmt(x.emp)+' قطعة':kgS(x.oil)}</b></td><td></td><td class="c">☐</td></tr>`}).join('')}</tbody></table>`:'';
  const tE=E.reduce((a,x)=>a+x.emp,0),tO=O.reduce((a,x)=>a+x.oil,0);
  return `<style>.mk{direction:rtl;font-family:'IBM Plex Sans Arabic','Tajawal',sans-serif;color:#000;background:#fff;padding:8mm}.mk h1{font-size:20px;margin:0}.mk .h{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:2px solid #000;padding-bottom:6px;margin-bottom:8px}.mk h2{font-size:16px;margin:12px 0 6px}.mk h2 small{font-weight:400}.mk table{width:100%;border-collapse:collapse;font-size:12.5px}.mk th,.mk td{border:1px solid #777;padding:4px 6px}.mk th{background:#eee;color:#000;font-weight:700}.mk td.c{text-align:center;white-space:nowrap}.mk tr{page-break-inside:avoid}.mk .pb{page-break-before:always}</style>
  <div class="mk"><div class="h"><div><h1>🛒 مطلوب من السوق للأوردرات</h1><div>${E.length?`${E.length} فارغ · ${fmt(tE)} قطعة`:''}${E.length&&O.length?' — ':''}${O.length?`${O.length} زيت · ${kgS(tO)}`:''}</div></div><div>${dshow(today())}</div></div>
  ${tb('الفوارغ',E,true)}${O.length&&E.length?'<div class="pb"></div>':''}${tb('الزيوت',O,false)}</div>`}
function countSheetHTML(){
  const R=avRows(),d=dshow(today());
  const sec=(t,k,L,pb)=>`<div class="cs-sec${pb?' pb':''}"><h2>${t}</h2><div class="cs-cols">${L.slice().sort((a,b)=>(a.no||1e9)-(b.no||1e9)).map(x=>`<div class="cs-r"><span class="cs-c">${cntCode(k,x.no)}</span><span class="cs-n">${esc(x.name.replace(/^زيت /,''))}</span><span class="cs-b"></span></div>`).join('')}</div>
   <div class="cs-extra"><b>أصناف مش موجودة في الورقة:</b>${'<div class="cs-x"><span></span><span></span></div>'.repeat(6)}</div></div>`;
  return `<style>.cs{direction:rtl;font-family:'IBM Plex Sans Arabic','Tajawal',sans-serif;color:#000;background:#fff;padding:8mm 8mm 6mm}.cs h1{font-size:20px;margin:0}.cs .cs-h{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:2px solid #000;padding-bottom:6px;margin-bottom:6px;gap:10px}
   .cs .cs-f{font-size:12px;display:flex;gap:18px}.cs .cs-f span{border-bottom:1px solid #000;min-width:110px;display:inline-block}.cs .cs-note{font-size:11.5px;margin:4px 0 8px;border:1px solid #000;padding:5px 8px;border-radius:4px}
   .cs h2{font-size:15px;margin:8px 0 4px;background:#eee;padding:3px 8px;border:1px solid #000}.cs-cols{column-count:2;column-gap:8mm;column-rule:1px solid #999}
   .cs-r{display:grid;grid-template-columns:38px 1fr 62px;align-items:center;border-bottom:1px solid #bbb;min-height:24px;break-inside:avoid;font-size:11.5px}.cs-c{font-family:Arial,sans-serif;font-weight:700;font-size:12px;direction:ltr;text-align:left}
   .cs-n{padding:0 4px;line-height:1.25}.cs-b{height:19px;border:1.2px solid #000;border-radius:3px;background:#fff}.cs-sec.pb{break-before:page}
   .cs-extra{margin-top:8px;font-size:12px;break-inside:avoid}.cs-x{display:grid;grid-template-columns:1fr 90px;gap:8px;margin-top:6px}.cs-x span{border-bottom:1px solid #000;height:20px}
   @page{size:A4;margin:6mm}</style>
   <div class="cs"><div class="cs-h"><div><h1>ورقة جرد المخزن · الفارس جروب</h1><div style="font-size:11px">${d} · ${R.oil.length} زيت · ${R.emp.length} فارغ</div></div><div class="cs-f"><div>التاريخ: <span></span></div><div>اللي جرد: <span></span></div></div></div>
   <div class="cs-note">✍️ اكتب <b>الرقم بس</b> في المربع جنب الكود. <b>الزيت بالجرام صافي</b> (اطرح وزن الإزازة/الجركن). <b>الفوارغ بالعدد</b>. الصنف اللي مش موجود اكتب <b>0</b>. متكتبش اسم الصنف تاني، الكود كفاية.</div>
   ${sec('🧪 الزيوت · بالجرام','oil',R.oil)}${sec('🍶 الفوارغ · بالعدد','emp',R.emp,1)}</div>`;
}

/* ---------- v58: ready (filled) stock + auto alcohol cost ---------- */
let RF=null;
const CS=()=>S.cset||{alcohol_liter:95,cellophane:4,oil_density:0.95};
const alcX=(pid,g)=>{const p=prod(pid);if(!p||p.size_ml==null||g==null)return null;const c=CS();return Math.max(0,p.size_ml-g/(+c.oil_density||0.95))*(+c.alcohol_liter||0)/1000+(+c.cellophane||0)};
async function loadReady(){
  const own=role==='owner',ok=['owner','stock','billing'].includes(role);
  if(!ok){S.ready=[];return}
  try{
    const [rs,rc,rb,cs]=await Promise.all([all('ready_stock','product_id,grams,qty,updated_at'),own?all('ready_costs','product_id,grams,cost'):[],['owner','stock'].includes(role)?all('ready_batches','*',x=>x.order('made_at',{ascending:false}).limit(300)):[],own?all('cost_settings','k,v'):[]]);
    const ck={};(rc||[]).forEach(x=>ck[x.product_id+':'+(+x.grams)]=x.cost==null?null:+x.cost);
    S.ready=(rs||[]).map(x=>({pid:x.product_id,g:+x.grams,qty:+x.qty,at:x.updated_at,cost:ck[x.product_id+':'+(+x.grams)]??null}));
    S.readyLog=rb||[];if(own&&cs&&cs.length)S.cset=Object.fromEntries(cs.map(x=>[x.k,+x.v]));
  }catch(e){S.ready=S.ready||[]}
}
const readyQty=pid=>(S.ready||[]).filter(r=>r.pid===pid).reduce((a,r)=>a+r.qty,0);
function readyView(head,cnt){
  const own=role==='owner',canFill=['owner','stock'].includes(role);
  const L=(S.ready||[]).filter(r=>r.qty>0||avF==='all').filter(r=>{const p=prod(r.pid);return !qS||(p&&norm(p.name).includes(norm(qS)))}).sort((a,b)=>b.qty-a.qty);
  const val=(S.ready||[]).reduce((a,r)=>a+(r.cost||0)*Math.max(0,r.qty),0),pcs=(S.ready||[]).reduce((a,r)=>a+Math.max(0,r.qty),0);
  const old=(S.ready||[]).filter(r=>r.qty>0&&r.at&&(Date.now()-new Date(r.at))>30*864e5).length;
  const top=`<div class="panel" style="border-inline-start:4px solid var(--accent)"><div class="row" style="justify-content:space-between;gap:8px;flex-wrap:wrap"><div><b>🧴 الجاهز على الرف</b><div class="sub">${fmt(pcs)} قطعة${own?' · قيمتها '+pv(fmt(val))+' ج':''}${old?` · <span style="color:var(--warn)">${old} صنف راكد +30 يوم</span>`:''}</div></div>
    ${canFill?'<button class="btn pri" data-x="rfOpen">➕ تعبئة ستوك</button>':''}</div>
    <p class="hint" style="margin:6px 0 0">أي فاتورة جديدة فيها نفس الصنف بنفس الجرامات بتتسحب من هنا لوحدها وتتعلم "اتعملت". الباقي بينزل للعمال عادي.</p></div>`;
  const bar=`<div class="row stbar"><div class="row" style="gap:6px"><button class="chip ${avF!=='all'?'on':''}" data-avf="have">عندي منه</button><button class="chip ${avF==='all'?'on':''}" data-avf="all">الكل</button></div><input type="search" id="qS" placeholder="ابحث بالاسم" value="${esc(qS)}" style="flex:1;min-width:160px;max-width:300px"></div>`;
  const rows=L.map(r=>{const p=prod(r.pid)||{name:'—'};return `<div class="avr ${r.qty>0?'ok':'out'}" data-x="rdOpen" data-id="${r.pid}|${r.g}"><div class="avn"><span class="avc">${fmtG(r.g)}جم</span><div><b>${esc(p.name)}</b><div class="sub">${r.at?'آخر حركة '+dshow(String(r.at).slice(0,10)):''}</div></div></div>
    <div class="avq"><div><small>على الرف</small><b>${fmt(r.qty)}</b></div><div><small>التركيز</small><b>${fmtG(r.g)} جم</b></div><div class="avm"><small>${own?'تكلفة القطعة':'—'}</small><b>${own&&r.cost!=null?pv(fmt(r.cost)):'—'}</b></div></div></div>`}).join('');
  return head+top+bar+`<div class="avl">${rows||'<div class="panel empty">مفيش ستوك جاهز لسه. أمين المخزن يسجله من "➕ تعبئة ستوك".</div>'}</div>`;
}
function rfModal(){
  const own=role==='owner',f=RF||{};const p=f.pid?prod(f.pid):null;
  const gs=p?[...new Set([(rcp(p.id)||{}).grams,...S.invoices.flatMap(i=>i.lines.filter(l=>l.pid===p.id&&l.grams!=null).map(l=>+l.grams))].filter(x=>x!=null))].sort((a,b)=>a-b).slice(0,6):[];
  const m=p?oilOf(p.id):null,g=+f.g||0,q=+f.q||0;
  const uc=p&&g?unitCostOf(p.id,g):null;
  const warn=[];if(p&&!m)warn.push('الصنف ده ملوش زيت متسجل، ومينفعش يتعبّى.');if(p&&m&&q&&g&&m.stock<q*g)warn.push(`رصيد الزيت ${kgS(m.stock)} أقل من المطلوب ${kgS(q*g)}.`);if(p&&p.track&&q&&p.stock<q)warn.push(`الفوارغ المتاحة ${p.stock} أقل من ${q}.`);
  $('#modal').innerHTML=`<div class="mbox" style="max-width:520px"><div class="row" style="justify-content:space-between"><h2 style="margin:0">➕ تعبئة ستوك جاهز</h2><button class="btn sm" data-close="1">إغلاق</button></div>
   <label class="fl">الصنف<input id="rfN" list="plist3" value="${esc(p?p.name:(f.raw||''))}" placeholder="اكتب اسم الصنف" autocomplete="off"></label><datalist id="plist3">${S.products.map(x=>`<option value="${esc(x.name)}"></option>`).join('')}</datalist>
   <label class="fl">التركيز (جرام زيت في القطعة)<input id="rfG" type="number" min="0" step="0.5" inputmode="decimal" value="${f.g??''}" placeholder="مثلاً 7.5"></label>
   ${gs.length?`<div class="row" style="gap:6px;flex-wrap:wrap">${gs.map(x=>`<button class="chip ${+f.g===x?'on':''}" data-x="rfG" data-id="${x}">${fmtG(x)} جم</button>`).join('')}</div>`:''}
   <label class="fl">العدد<input id="rfQ" type="number" min="1" step="1" inputmode="numeric" value="${f.q??''}"></label>
   <label class="fl">ملاحظة / رقم الرف (اختياري)<input id="rfT" value="${esc(f.note||'')}"></label>
   ${p&&g&&q?`<div class="panel" style="margin-top:8px"><div>هيتخصم: <b>${kgS(q*g)}</b> ${esc(m?m.name:'زيت')}${p.track?` + <b>${q}</b> فارغ`:''}</div>${own?`<div>تكلفة القطعة: <b>${uc!=null?fmt(uc)+' ج':'ناقص سعر'}</b>${uc!=null?` · الإجمالي <b>${fmt(uc*q)} ج</b>`:''}<div class="sub">زيت + فارغ + كحول وسلوفان${alcX(p.id,g)!=null?` (${fmt(alcX(p.id,g))} ج)`:''}</div></div>`:''}</div>`:''}
   ${warn.map(w=>`<p class="hint" style="color:var(--warn)">⚠️ ${w}</p>`).join('')}
   <div class="row" style="justify-content:flex-end;margin-top:10px"><button class="btn pri" data-x="rfSave" ${p&&m&&g>0&&q>0?'':'disabled'}>سجّل التعبئة</button></div></div>`;
  $('#modal').hidden=false;
}
function rfSync(){if(!RF)return;const n=$('#rfN').value.trim();const p=S.products.find(x=>x.name===n)||(()=>{const r=searchProducts(n);return r.length===1&&norm(r[0].name)===norm(n)?r[0]:null})();RF={...RF,raw:n,pid:p?p.id:null,g:$('#rfG').value,q:$('#rfQ').value,note:$('#rfT').value}}
async function rfSave(){rfSync();const f=RF;if(!f||!f.pid||!(+f.g>0)||!(+f.q>0))return;
  const r=await act(()=>q(sb.rpc('ready_fill',{p_product:f.pid,p_grams:+f.g,p_qty:+f.q,p_note:f.note||''})));if(!r)return;
  RF=null;$('#modal').hidden=true;await loadAll();stK='rdy';render();toast(`اتسجل ${f.q} ${prod(f.pid)?.name||''} جاهز (${fmtG(+f.g)} جم)${r.unit_cost!=null?' · القطعة '+fmt(r.unit_cost)+' ج':''}`)}
function rdDetail(pid,g){
  const r=(S.ready||[]).find(x=>x.pid===pid&&x.g===+g);if(!r)return;const p=prod(pid)||{name:''};const can2=['owner','stock'].includes(role);
  const lg=(S.readyLog||[]).filter(b=>b.product_id===pid&&+b.grams===+g).slice(0,15);
  const K={fill:'تعبئة',sale:'بيع',return:'رجع للرف',count:'جرد'};
  $('#modal').innerHTML=`<div class="mbox" style="max-width:520px"><div class="row" style="justify-content:space-between"><div><h2 style="margin:0">🧴 ${esc(p.name)}</h2><div class="sub">${fmtG(r.g)} جم · على الرف ${fmt(r.qty)}${role==='owner'&&r.cost!=null?' · القطعة '+fmt(r.cost)+' ج':''}</div></div><button class="btn sm" data-close="1">إغلاق</button></div>
   ${can2?`<div class="row" style="margin-top:10px;gap:6px"><input id="rdQ" type="number" min="0" value="${r.qty}" style="width:110px" aria-label="العدد الفعلي"><button class="btn" data-x="rdSet" data-id="${pid}|${r.g}">ظبّط العدد (جرد)</button></div>`:''}
   ${lg.length?`<div class="tbl" style="margin-top:10px"><table><tbody>${lg.map(b=>`<tr><td class="num">${dshow(String(b.made_at).slice(0,10))}</td><td>${K[b.kind]||b.kind}</td><td class="n"><b>${+b.qty>0?'+':''}${fmt(+b.qty)}</b></td><td class="sub">${esc(b.made_name||'')}${b.note?' · '+esc(b.note):''}</td></tr>`).join('')}</tbody></table></div>`:''}</div>`;
  $('#modal').hidden=false;
}

async function addPurchase(){
  const bn=$('#buyN').value.trim();const p=S.products.find(x=>x.name===bn)||(()=>{const r=searchProducts(bn);return r.length===1?r[0]:null})();const qy=+$('#buyQ').value;
  if(!p||!(qy>0)){toast('اختار صنف من القايمة واكتب الكمية');return}
  if($('#buyK')&&$('#buyK').value==='oil'){const g=$('#buyU').value==='kg'?qy*1000:qy;const tt=can('purchaseCost')&&$('#buyC').value!==''?+$('#buyC').value:null;
    if($('#buyM')?.value==='credit'&&!$('#buySup')?.value){toast('اختار المورد للشرا الآجل');return}
    const ok=await act(()=>q(sb.rpc('buy_oil',{p_product:p.id,p_qty:g,p_total:tt,p_method:$('#buyM')?.value||'cash'})));if(!ok)return;await supLink(tt,`زيت ${p.name} ${kgS(g)}`);
    $('#buyN').value='';$('#buyQ').value='';if($('#buyC'))$('#buyC').value='';await loadAll();render();toast(`اتضاف ${kgS(g)} زيت ${p.name}`);return}
  const c=can('purchaseCost')&&$('#buyC').value!==''?+$('#buyC').value:null;
  if($('#buyM')?.value==='credit'&&!$('#buySup')?.value){toast('اختار المورد للشرا الآجل');return}
  const ok=await act(()=>q(sb.rpc('add_purchase_m',{p_product:p.id,p_qty:qy,p_cost:c,p_method:$('#buyM')?.value||'cash'})));if(!ok)return;await supLink(c!=null?qy*c:null,`${qy} فارغ ${p.name}`);
  $('#buyN').value='';$('#buyQ').value='';if($('#buyC'))$('#buyC').value='';
  await loadAll();render();toast(`اتضاف ${qy} قطعة ${p.name}`);
}
/* ---------- RECEIVE SHIPMENT (استلام شحنة) ---------- */
let RCV=null;
const rcvOwn=()=>can('purchaseCost');
function rcvStart(lines){RCV={lines:lines||[],sup:'',method:'cash',date:today(),recost:true,paste:'',busy:false}}
function rcvRes(pid){const r={q:0,nos:[]};(S.queue||[]).filter(x=>!x.done).forEach(i=>{let k=0;i.lines.forEach(l=>{if(l.pid===pid&&!isCk(l))k+=+l.qty});if(k){r.q+=k;r.nos.push(i.no)}});return r}
function rcvLine(raw,qty,cost,pid){
  const l={pid:null,raw:(raw||'').trim(),qty:qty>0?qty:'',cost:cost>0?cost:'',how:'none',sugg:[],nw:false,nb:'',np:''};
  if(pid&&prod(pid)){l.pid=pid;l.how='exact'}
  else if(l.raw){const m=matchProduct(l.raw,false);if(m){l.pid=m.p.id;l.how=m.how}if(!m||m.how==='fuzzy')l.sugg=searchProducts(l.raw).filter(p=>p.id!==l.pid).slice(0,3).map(p=>p.id)}
  if(l.pid&&l.cost===''&&rcvOwn()){const c=prod(l.pid).cost;if(c!=null)l.cost=+c}
  return l;
}
function rcvParse(txt){
  const out=[];
  AR(txt||'').split(/\r?\n/).map(s=>s.replace(/[‎‏]/g,'').trim()).filter(Boolean).forEach(line=>{
    const it=cleanItemText(line);if(!it.name&&it.qty==null)return;
    const toks=(it.name||'').split(' '),nums=toks.filter(x=>/^\d+(\.\d+)?$/.test(x));let words=toks.filter(x=>!/^\d+(\.\d+)?$/.test(x)).join(' ');
    const m=words?matchProduct(words,false):null;const inName=m?norm(m.p.name).split(' '):[];
    let qty=it.qty,price=it.price;
    nums.filter(x=>!inName.includes(x)).forEach(x=>{const v=+x;if(qty==null)qty=v;else if(price==null)price=v});
    if(m&&inName.length)words=toks.filter(x=>!/^\d+(\.\d+)?$/.test(x)||inName.includes(x)).join(' ');
    if(!words)return;
    const l=rcvLine(words,qty,price);const ex=l.pid&&out.find(x=>x.pid===l.pid);
    if(ex){ex.qty=(+ex.qty||0)+(+l.qty||0)}else out.push(l);
  });
  return out;
}
function rcvFlow(i){
  const l=RCV.lines[i],p=l&&prod(l.pid);if(!p)return '';
  const qy=+l.qty||0,st=+p.stock||0,af=st+qy,res=rcvRes(p.id),c=l.cost===''?null:+l.cost,old=p.cost==null?null:+p.cost;
  let h=`<div class="rcfl"><span>متاح دلوقتي</span><b class="${st<0?'bad-t':''}">${st}</b><span class="ar">←</span><span>بعد الاستلام</span><b class="${af<0?'bad-t':'ok-t'}">${af}</b></div>`;
  if(res.q){const nos=res.nos.slice(0,3).join(' · ')+(res.nos.length>3?` +${res.nos.length-3}`:'');
    h+=st<0?(af>=0?`<div class="rcn"><span>✅</span><span>الـ${-st} الناقصين للأوردرات المفتوحة (${esc(nos)}) هيتغطوا من الشحنة دي.</span></div>`:`<div class="rcn bad-t"><span>⚠️</span><span>لسه ناقص ${-af} للأوردرات المفتوحة (${esc(nos)}).</span></div>`)
      :`<div class="rcn sub"><span>📌</span><span>${res.q} قطعة محجوزة لأوردرات مفتوحة (${esc(nos)})، والرف هيبقى عليه ${af+res.q}.</span></div>`}
  if(rcvOwn()&&c!=null&&qy>0){
    if(old!=null&&old>0&&Math.abs(c-old)>=.01){const pc=Math.round(Math.abs(c-old)*100/old);const avg=st>0?r2((st*old+qy*c)/(st+qy)):c;
      h+=`<div class="rcn warn-t"><span>💰</span><span>آخر تكلفة <b>${fmt(old)}</b> ← دلوقتي <b>${fmt(c)}</b> (${c<old?'أرخص':'أغلى'} ${pc}%).${st>0?` التكلفة هتبقى <b>${fmt(avg)}</b> (متوسط مع الـ${st} الموجودين).`:''} ${res.q&&RCV.recost?`وهتتحدث على الـ${res.q} قطعة في الأوردرات المفتوحة،`:''} والفواتير اللي اتقفلت زي ما هي.</span></div>`}
    else if(old==null)h+=`<div class="rcn sub"><span>💰</span><span>أول مرة يتسجل له سعر فارغ: ${fmt(c)}</span></div>`}
  return h;
}
function rcvTotals(){const ok=RCV.lines.filter(l=>(l.pid||l.nw)&&+l.qty>0);return {n:ok.length,pcs:ok.reduce((a,l)=>a+(+l.qty),0),tot:r2(ok.reduce((a,l)=>a+(+l.qty)*(+l.cost||0),0)),bad:RCV.lines.length-ok.length}}
function rcvFoot(){const t=rcvTotals();return `<div class="rctt"><div class="sub">${t.n} صنف · ${t.pcs} قطعة${t.bad?` · <span class="bad-t">${t.bad} محتاج يتظبط</span>`:''}</div>${rcvOwn()?`<b class="num">${fmt(t.tot)} ج</b>`:`<b class="num">${t.pcs} قطعة</b>`}</div><button class="btn pri" data-x="rcvSave" style="min-height:46px;padding-inline:22px" ${t.n&&!t.bad&&!RCV.busy?'':'disabled'}>✓ استلم الشحنة</button>`}
function rcvCard(l,i){
  const p=prod(l.pid),own=rcvOwn();
  const qtyIn=`<label>العدد<input type="number" min="0" inputmode="numeric" data-rq="${i}" value="${l.qty}"></label>`;
  const costIn=own?`<label>سعر الفارغ للقطعة<input type="number" min="0" step="0.01" inputmode="decimal" data-rc="${i}" value="${l.cost}" placeholder="${p&&p.cost!=null?fmt(p.cost):'السعر'}"></label>`:'';
  const del=`<button class="btn sm" data-x="rcvDel" data-id="${i}" aria-label="شيل">✕</button>`;
  const sugg=l.sugg.filter(id=>prod(id)&&id!==l.pid);
  if(p)return `<div class="rcl"><div class="rct"><div><b>${esc(p.name)}</b><div class="sub">${esc(p.brand||'')}${l.how==='alias'?' · <span class="chip">🧠 اتعرف عليه</span>':l.how==='fuzzy'?` · <span class="chip warn">اتأكد: مكتوب "${esc(l.raw)}"</span>`:''}</div></div>${del}</div>
    ${l.how==='fuzzy'&&sugg.length?`<div class="row" style="margin-top:6px;gap:6px"><span class="sub">ولا تقصد:</span>${sugg.map(id=>`<button class="chip" data-x="rcvPick" data-id="${i}:${id}">${esc(prod(id).name)}</button>`).join('')}</div>`:''}
    <div class="rci">${qtyIn}${costIn}</div><div id="rcf${i}">${rcvFlow(i)}</div></div>`;
  return `<div class="rcl new"><div class="rct"><div><b>${esc(l.raw||'صنف')}</b><div class="sub"><span class="chip acc">🆕 مش موجود في الأصناف</span></div></div>${del}</div>
    ${sugg.length?`<div class="rcn"><span>🤔</span><span>تقصد واحد من دول؟</span></div><div class="row" style="margin-top:6px;gap:6px">${sugg.map(id=>`<button class="chip" data-x="rcvPick" data-id="${i}:${id}">${esc(prod(id).name)}</button>`).join('')}</div>`:''}
    <div class="row" style="margin-top:8px;gap:6px"><input type="search" list="rcvDL" data-rs="${i}" placeholder="دوّر على الصنف الصح" style="flex:1;min-width:150px" autocomplete="off">${own?`<button class="chip ${l.nw?'on':''}" data-x="rcvNw" data-id="${i}" style="${l.nw?'background:var(--accent);color:var(--accent-ink);border-color:var(--accent)':''}">➕ اعمله صنف جديد</button>`:''}</div>
    ${l.nw?`<div class="rci"><label>اسم الصنف<input type="text" data-rnn="${i}" value="${esc(l.raw)}"></label><label>الماركة<input type="text" data-rnb="${i}" value="${esc(l.nb)}" placeholder="اختياري"></label><label>سعر البيع (أوت ليت)<input type="number" min="0" data-rnp="${i}" value="${l.np}"></label></div>`:''}
    <div class="rci">${qtyIn}${costIn}</div>${!own&&!sugg.length?'<p class="hint">مش لاقي الصنف؟ المالك بس يقدر يضيف صنف جديد.</p>':''}</div>`;
}
function rcvBox(){
  const own=rcvOwn(),sups=(S.suppliers||[]).filter(x=>x.active),anyRes=RCV.lines.some(l=>l.pid&&rcvRes(l.pid).q);
  const MS={cash:'💵 كاش',vodafone:'📱 فودافون كاش',instapay:'إنستا باي',credit:'🧾 آجل على المورد'};if(!sups.length)delete MS.credit;
  return `<div class="row" style="justify-content:space-between;margin-top:6px"><h3 style="margin:0">📥 استلام شحنة</h3><button class="btn sm" data-x="rcvX">✕ إلغاء</button></div>
  <div class="panel" style="margin-top:10px">
   <div class="row">${own&&sups.length?`<select id="rcvSup" style="flex:1;min-width:150px" aria-label="المورد"><option value="">— من غير مورد —</option>${sups.map(x=>`<option value="${x.id}" ${RCV.sup===x.id?'selected':''}>${esc(x.name)}</option>`).join('')}</select>`:''}<input type="date" id="rcvDate" value="${RCV.date}" max="${today()}" style="width:160px" aria-label="تاريخ الاستلام"></div>
   <details ${RCV.lines.length?'':'open'} style="margin-top:10px"><summary class="sub">📋 الصق لستة المورد من واتساب</summary>
    <textarea id="rcvPaste" class="rcpa" style="margin-top:6px" placeholder="كل صنف في سطر: العدد + الاسم + السعر\nمثال:\n210 يارا بينك 100\n77 سبانش توباكو 105">${esc(RCV.paste)}</textarea>
    <div class="row" style="margin-top:6px"><button class="btn sm pri" data-x="rcvParse">افهم اللستة ✨</button><span class="hint">بيتعرّف على الأسماء حتى لو مكتوبة غلط</span></div></details>
  </div>
  <div class="rc">${RCV.lines.map(rcvCard).join('')}
   <div class="row" style="gap:6px"><input type="search" id="rcvAddN" list="rcvDL" placeholder="➕ ضيف صنف: اكتب اسمه" style="flex:1;min-width:160px" autocomplete="off"><button class="btn" data-x="rcvAdd">ضيف</button></div>
   <datalist id="rcvDL">${S.products.map(p=>`<option value="${esc(p.name)}"></option>`).join('')}</datalist>
   ${own?`<div class="panel"><div class="row"><span class="sub" style="flex:1">اتدفع منين</span><div class="seg" style="padding:3px;flex-wrap:wrap;overflow:visible">${Object.entries(MS).map(([k,v])=>`<button class="${RCV.method===k?'on':''}" data-x="rcvM" data-id="${k}" type="button">${v}</button>`).join('')}</div></div>
    ${RCV.method==='credit'&&!RCV.sup?'<p class="hint bad-t" style="margin:8px 0 0">اختار المورد فوق عشان الآجل يتسجل على حسابه.</p>':RCV.sup?`<p class="hint" style="margin:8px 0 0">${RCV.method==='credit'?'هيتسجل دين على المورد وتسدده بعدين من شاشة الموردين.':'هيتسجل على حساب المورد إنه اتدفع.'}</p>`:''}
    ${anyRes?`<label class="row" style="margin-top:10px;gap:8px;align-items:flex-start"><input type="checkbox" id="rcvRe" ${RCV.recost?'checked':''} style="margin-top:3px"><span>حدّث تكلفة الأوردرات المفتوحة للأصناف دي بالسعر الجديد <span class="sub">(اللي لسه ما اتعملتش. الفواتير المقفولة مش بتتغير)</span></span></label>`:''}</div>`:''}
  </div>
  <div class="rcft" id="rcvFoot">${rcvFoot()}</div>`;
}
function rcvRefresh(i){if(i!=null){const el=$('#rcf'+i);if(el)el.innerHTML=rcvFlow(i)}const f=$('#rcvFoot');if(f)f.innerHTML=rcvFoot()}
async function rcvSave(){
  if(!RCV||RCV.busy)return;const own=rcvOwn();
  const L=RCV.lines.filter(l=>+l.qty>0);
  if(!L.length){toast('ضيف صنف واحد على الأقل بعدد');return}
  const bad=RCV.lines.find(l=>!l.pid&&!l.nw);if(bad){toast(`"${bad.raw}" مش متحدد. اختار الصنف الصح أو اعمله صنف جديد`);return}
  const nb=L.find(l=>l.nw&&(!(l.raw||'').trim()||!(+l.np>0)));if(nb){toast('الصنف الجديد محتاج اسم وسعر بيع');return}
  if(own&&RCV.method==='credit'&&!RCV.sup){toast('اختار المورد للشرا الآجل');return}
  {const nn=L.filter(x=>x.nw&&!x.pid&&!S.products.find(p=>norm(p.name)===norm(x.raw.trim()))).map(x=>x.raw.trim());if(nn.length&&!simGuard(nn))return}
  RCV.busy=true;rcvRefresh();
  try{
    for(const l of L.filter(x=>x.nw&&!x.pid)){
      const nm=l.raw.trim();const dup=S.products.find(p=>norm(p.name)===norm(nm));
      l.pid=dup?dup.id:await createProduct(nm,l.nb.trim()||null,+l.np,'ol');l.nw=false;l.how='exact';
    }
    const items=L.map(l=>({product_id:l.pid,qty:+l.qty,cost:own&&l.cost!==''?+l.cost:null}));
    const r=await act(()=>q(sb.rpc('receive_shipment',{p_items:items,p_method:own?RCV.method:'cash',p_supplier:own&&RCV.sup?RCV.sup:null,p_recost:own&&RCV.recost,p_date:RCV.date||null})));
    if(!r){RCV.busy=false;await loadAll();render();return}
    try{L.forEach(l=>{if(l.raw&&prod(l.pid)&&tight(l.raw)!==tight(prod(l.pid).name))learn(l.raw,l.pid)})}catch(e){}
    RCV=null;await loadAll();render();
    toast(`اتستلمت الشحنة · ${r.items} صنف · ${r.pcs} قطعة${own&&r.total?` · ${fmt(r.total)} ج`:''}${r.recosted?` · اتحدثت تكلفة ${r.recosted} سطر مفتوح`:''}`);
  }catch(e){toast(errMsg(e));RCV&&(RCV.busy=false);await loadAll();render()}
}
function rcvAddName(){const n=$('#rcvAddN');const v=(n?.value||'').trim();if(!v)return;const ex=S.products.find(p=>p.name===v);const l=rcvLine(v,'','',ex?ex.id:null);
  const dup=l.pid&&RCV.lines.findIndex(x=>x.pid===l.pid);if(dup!=null&&dup>=0){toast('الصنف ده موجود في الشحنة، عدّل العدد بتاعه');return}
  RCV.lines.push(l);render();setTimeout(()=>{const els=document.querySelectorAll('[data-rq]');const el=els[els.length-1];if(el){el.focus();el.scrollIntoView({block:'center'})}},50)}
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-x]');if(!b)return;const x=b.dataset.x,id=b.dataset.id;if(!x.startsWith('rcv'))return;
  if(x==='rcvOn'){rcvStart();stV='today';countMode=false;return tab==='stock'?render():go('stock')}
  if(x==='rcvMkt'){rcvStart(marketList().filter(m=>m.emp>0).map(m=>rcvLine(m.name,m.emp,'',m.pid)));stV='today';countMode=false;render();scrollTo(0,0);return}
  if(!RCV)return;
  if(x==='rcvX'){if(RCV.lines.length&&b.dataset.arm!=='1'){b.dataset.arm='1';b.textContent='متأكد؟ هيتمسح اللي كتبته';return}RCV=null;return render()}
  if(x==='rcvParse'){const v=$('#rcvPaste')?.value||'';RCV.paste=v;const add=rcvParse(v);if(!add.length){toast('مش فاهم اللستة. اكتب كل صنف في سطر: العدد والاسم والسعر');return}
    add.forEach(l=>{const ex=l.pid&&RCV.lines.find(x=>x.pid===l.pid);if(ex)ex.qty=(+ex.qty||0)+(+l.qty||0);else RCV.lines.push(l)});RCV.paste='';
    const nf=add.filter(l=>!l.pid).length;render();toast(`اتقرا ${add.length} صنف${nf?` · ${nf} مش متعرف عليه، شوفهم`:''}`);return}
  if(x==='rcvDel'){RCV.lines.splice(+id,1);return render()}
  if(x==='rcvPick'){const [i,pid]=id.split(':');const l=RCV.lines[+i];if(!l||!prod(pid))return;const dup=RCV.lines.findIndex((z,k)=>k!==+i&&z.pid===pid);
    if(dup>=0){RCV.lines[dup].qty=(+RCV.lines[dup].qty||0)+(+l.qty||0);RCV.lines.splice(+i,1);toast('اتجمع مع نفس الصنف');return render()}
    l.pid=pid;l.how='exact';l.nw=false;if(l.cost===''&&rcvOwn()&&prod(pid).cost!=null)l.cost=+prod(pid).cost;return render()}
  if(x==='rcvNw'){const l=RCV.lines[+id];if(l){l.nw=!l.nw}return render()}
  if(x==='rcvAdd')return rcvAddName();
  if(x==='rcvM'){RCV.method=id;return render()}
  if(x==='rcvSave')return rcvSave();
});
document.addEventListener('input',e=>{if(!RCV)return;const t=e.target,d=t.dataset;
  if(d.rq!=null){const l=RCV.lines[+d.rq];if(l){l.qty=t.value===''?'':Math.max(0,+t.value)}return rcvRefresh(+d.rq)}
  if(d.rc!=null){const l=RCV.lines[+d.rc];if(l){l.cost=t.value===''?'':Math.max(0,+t.value)}return rcvRefresh(+d.rc)}
  if(d.rnn!=null){RCV.lines[+d.rnn].raw=t.value;return}
  if(d.rnb!=null){RCV.lines[+d.rnb].nb=t.value;return}
  if(d.rnp!=null){RCV.lines[+d.rnp].np=t.value===''?'':Math.max(0,+t.value);return rcvRefresh()}
  if(t.id==='rcvPaste'){RCV.paste=t.value;return}
});
document.addEventListener('change',e=>{if(!RCV)return;const t=e.target,d=t.dataset;
  if(d.rs!=null){const p=S.products.find(x=>x.name===t.value.trim());if(!p)return;const l=RCV.lines[+d.rs];if(!l)return;
    const dup=RCV.lines.findIndex((z,k)=>k!==+d.rs&&z.pid===p.id);if(dup>=0){RCV.lines[dup].qty=(+RCV.lines[dup].qty||0)+(+l.qty||0);RCV.lines.splice(+d.rs,1);return render()}
    l.pid=p.id;l.how='exact';l.nw=false;if(l.cost===''&&rcvOwn()&&p.cost!=null)l.cost=+p.cost;return render()}
  if(t.id==='rcvSup'){RCV.sup=t.value;return render()}
  if(t.id==='rcvDate'){RCV.date=t.value||today();return}
  if(t.id==='rcvRe'){RCV.recost=t.checked;RCV.lines.forEach((l,i)=>rcvRefresh(i));return}
});
document.addEventListener('keydown',e=>{if(!RCV)return;if(e.key==='Enter'&&e.target.id==='rcvAddN'){e.preventDefault();rcvAddName()}});
