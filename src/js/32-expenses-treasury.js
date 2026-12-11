/* ---------- v7: expenses (treasury button, recurring monthly, per-page net) ---------- */
const EXP_CATS2=['إعلانات','مرتبات','إيجار','شحن','تغليف','مشتريات متنوعة','كهرباء ومياه','نت وتليفونات','عمولات','صيانة','أخرى'];
function catList(){const set=new Set(EXP_CATS2);EXP_CATS.forEach(c=>set.add(c));S.expenses.forEach(e=>e.category&&!e.virtual&&set.add(e.category));(S.recurring||[]).forEach(r=>set.add(r.category));return [...set]}
const catSel=(id,sel)=>`<select id="${id}" aria-label="البند">${catList().map(c=>`<option ${c===sel?'selected':''}>${esc(c)}</option>`).join('')}<option value="__new">＋ بند جديد…</option></select>`;
const methSel=(id,sel)=>`<select id="${id}" aria-label="اتدفع منين">${Object.entries(METHODS).map(([k,v])=>`<option value="${k}" ${k===sel?'selected':''}>${v}</option>`).join('')}</select>`;
const pageSel=(id,sel)=>`<select id="${id}" aria-label="الصفحة"><option value="">كل الصفحات (عام)</option>${PAGES.map(p=>`<option value="${p.id}" ${p.id===sel?'selected':''}>${p.short}</option>`).join('')}</select>`;
const readCat=(sel,inp)=>{const v=$('#'+sel).value;return v==='__new'?$('#'+inp).value.trim():v};
function expForm(){return `<div class="row">${catSel('exC')}<input type="text" id="exCn" placeholder="اسم البند الجديد" hidden style="width:150px"><input type="number" id="exA" placeholder="المبلغ" min="0" style="width:120px"><input type="date" id="exD" value="${today()}">${methSel('exM','cash')}${pageSel('exP')}<input type="text" id="exN" placeholder="ملاحظة (مثلاً: مرتب أحمد)" style="flex:1;min-width:150px"><button class="btn pri" data-x="exAdd">إضافة</button></div>`}
const recPaid=(r,ym)=>S.expenses.some(e=>!e.void&&e.recId===r.id&&e.ym===ym);
function recDue(){const ym=today().slice(0,7);return {ym,list:(S.recurring||[]).filter(r=>r.active&&!recPaid(r,ym))}}
let recEdit=null;
function vRecurring(){
  const {ym,list}=recDue();const rows=(S.recurring||[]).filter(r=>r.active);const E=recEdit&&S.recurring.find(r=>r.id===recEdit);
  const tot=rows.reduce((a,r)=>a+r.amount,0);
  return `<div class="panel"><div class="row" style="justify-content:space-between"><div><h3 style="margin:0">🔁 مصروفات ثابتة كل شهر</h3><p class="sub" style="margin:4px 0 0">مرتبات وإيجار وإنترنت وأي حاجة بتتكرر. سجّلها مرة واحدة، وأول كل شهر بتفكّرك وتسجلها بضغطة${rows.length?` · إجمالي شهري ${fmt(tot)} ج`:''}</p></div>
   ${list.length>1?`<button class="btn pri" data-x="rcPayAll">دفعت الكل (${list.length})</button>`:''}</div>
   ${rows.length?`<div class="tbl" style="margin-top:12px"><table><thead><tr><th>الاسم</th><th>البند</th><th>الصفحة</th><th>من</th><th class="n">المبلغ</th><th>${monthName(ym)}</th><th></th></tr></thead><tbody>
   ${rows.map(r=>{const paid=recPaid(r,ym);return `<tr><td><b>${esc(r.name)}</b></td><td>${esc(r.category)}</td><td>${r.page?pgTag(r.page):'<span class="sub">عام</span>'}</td><td>${METHODS[r.method]||r.method}</td><td class="n">${fmt(r.amount)}</td>
    <td>${paid?'<span class="chip ok">✓ اتدفع</span>':`<button class="btn sm pri" data-x="rcPay" data-id="${r.id}">دفعت</button>`}</td>
    <td style="white-space:nowrap"><button class="btn sm ghost" data-x="rcEdit" data-id="${r.id}">تعديل</button><button class="btn sm ghost" data-x="rcOff" data-id="${r.id}">إيقاف</button></td></tr>`}).join('')}</tbody></table></div>`:'<p class="sub" style="margin:12px 0 0">مفيش مصروفات ثابتة لسه. ضيف أول واحدة من تحت 👇</p>'}
   <div class="row" style="margin-top:12px;padding-top:12px;border-top:1px dashed var(--line)"><b class="sub">${E?'تعديل:':'إضافة:'}</b>
    <input type="text" id="rcN" placeholder="الاسم (مرتب أحمد، إيجار المخزن…)" value="${E?esc(E.name):''}" style="flex:1;min-width:170px">${catSel('rcC',E?.category||'مرتبات')}<input type="text" id="rcCn" placeholder="اسم البند الجديد" hidden style="width:150px">
    <input type="number" id="rcA" placeholder="المبلغ" min="0" value="${E?E.amount:''}" style="width:120px">${methSel('rcM',E?.method||'cash')}${pageSel('rcP',E?.page||'')}
    <button class="btn pri" data-x="rcSave">${E?'حفظ التعديل':'إضافة'}</button>${E?'<button class="btn ghost" data-x="rcCancel">إلغاء</button>':''}</div></div>`;
}
function recBanner(){
  if(role!=='owner')return '';const {ym,list}=recDue();if(!list.length)return '';
  return `<button class="panel newords" data-tab="cash"><b>🔁 ${list.length} مصروف ثابت مستني لشهر ${monthName(ym)}</b><span>${fmt(list.reduce((a,r)=>a+r.amount,0))} ج · اضغط عشان تسجلهم</span></button>`;
}
async function payRecs(list){
  const ym=today().slice(0,7);if(!list.length)return;
  const rows=list.map(r=>({category:r.category,amount:r.amount,date:today(),page_id:r.page||null,method:r.method,note:r.name,rec_id:r.id,ym}));
  const ok=await act(()=>q(sb.from('expenses').insert(rows)),list.length>1?`اتسجل ${list.length} مصروف`:'اتسجل المصروف');
  if(ok){await loadAll();render()}
}
document.addEventListener('click',async e=>{
  if(OP)return;const b=e.target.closest('[data-x]');if(!b)return;const x=b.dataset.x,id=b.dataset.id;
  if(x==='rcPay'){const r=S.recurring.find(r=>r.id===id);if(r)payRecs([r]);return}
  if(x==='rcPayAll'){payRecs(recDue().list);return}
  if(x==='rcEdit'){recEdit=id;render();window.scrollTo({top:document.body.scrollHeight,behavior:'smooth'});return}
  if(x==='rcCancel'){recEdit=null;return render()}
  if(x==='rcOff'){if(b.dataset.arm!=='1'){b.dataset.arm='1';b.textContent='متأكد؟';return}const ok=await act(()=>q(sb.from('recurring_expenses').update({active:false}).eq('id',id)),'اتوقف المصروف الثابت');if(ok){await loadAll();render()}return}
  if(x==='rcSave'){const name=$('#rcN').value.trim(),a=+$('#rcA').value,cat=readCat('rcC','rcCn');
    if(!name){toast('اكتب الاسم');return}if(!(a>0)){toast('اكتب المبلغ');return}if(!cat){toast('اكتب اسم البند');return}
    const row={name,category:cat,amount:a,method:$('#rcM').value,page_id:$('#rcP').value||null};
    const ok=await act(()=>recEdit?q(sb.from('recurring_expenses').update(row).eq('id',recEdit)):q(sb.from('recurring_expenses').insert(row)),recEdit?'اتعدل':'اتضاف المصروف الثابت');
    if(ok){recEdit=null;await loadAll();render()}return}
});
document.addEventListener('change',e=>{const t=e.target;
  if(t.id==='exC'){$('#exCn').hidden=t.value!=='__new';if(t.value==='__new')$('#exCn').focus()}
  if(t.id==='rcC'){$('#rcCn').hidden=t.value!=='__new';if(t.value==='__new')$('#rcCn').focus()}
});

/* ---------- v6: treasury (owner), home chart + top products, customer balance ---------- */
let csPer=null,csM='',csMode=null;
function cashLedger(){
  const L=[],pn=id=>prod(id)?.name||'صنف';
  S.payments.filter(p=>!p.void).forEach(p=>{const c=cust(p.custId);const inv=p.invId&&S.invoices.find(i=>i.id===p.invId);
    L.push({date:p.date,kind:'pay',m:p.method||'cash',amt:p.amount,desc:`دفعة${inv?' فاتورة '+inv.no:''}${c?' · '+c.name:''}${p.note?' · '+p.note:''}`})});
  S.expenses.filter(e=>!e.void&&!e.virtual).forEach(e=>L.push({date:e.date,kind:'exp',m:e.method||'cash',amt:-e.amount,desc:e.category+(e.note?' · '+e.note:'')}));
  (S.assets||[]).filter(a=>!a.void).forEach(a=>L.push({date:a.date,kind:'buy',m:a.method||'cash',amt:-a.cost,desc:'شراء أصل: '+a.name}));
  (S.supMoves||[]).filter(x=>x.kind==='pay'&&!x.auto&&!x.void).forEach(x=>L.push({date:x.date,kind:'buy',m:x.method||'cash',amt:-r2(x.amount),desc:`دفعة لمورد ${((S.suppliers||[]).find(z=>z.id===x.supplier_id)||{}).name||''}${x.note?' · '+x.note:''}`}));
  (S.oilBuys||[]).filter(x=>x.method!=='credit').forEach(x=>L.push({date:x.date,kind:'buy',m:x.method||'cash',amt:-r2(+x.total_cost),desc:`شراء ${kgS(+x.qty)} ${matName(x.material_id)}`}));
  (S.purAll||[]).filter(x=>x.cost!=null&&x.method!=='credit').forEach(x=>L.push({date:x.date,kind:'buy',m:x.method||'cash',amt:-r2(x.qty*x.cost),desc:`شراء ${fmt(x.qty)} × ${pn(x.pid)}`}));
  (S.moves||[]).filter(x=>!x.void).forEach(x=>{
    if(x.kind==='transfer'){L.push({date:x.date,kind:'tr',m:x.method,amt:-x.amount,desc:`تحويل لـ ${METHODS[x.to]||x.to}${x.note?' · '+x.note:''}`,mid:x.id});L.push({date:x.date,kind:'tr',m:x.to,amt:x.amount,desc:`تحويل من ${METHODS[x.method]||x.method}${x.note?' · '+x.note:''}`,mid:x.id})}
    else L.push({date:x.date,kind:x.kind,m:x.method,amt:x.kind==='in'?x.amount:-x.amount,desc:x.note||(x.kind==='in'?'إيداع':'سحب'),mid:x.id,at:x.at})});
  return L.sort((a,b)=>b.date.localeCompare(a.date)||(b.at||'').localeCompare(a.at||''));
}
function ccForm(bal,L){const ks=Object.keys(METHODS).filter(k=>k==='cash'||bal[k]||L.some(x=>x.m===k));const td=today();const todayMv=k=>L.filter(x=>x.date===td&&x.m===k).reduce((a,x)=>a+x.amt,0);
  return `<div class="panel" style="border-inline-start:4px solid var(--accent)"><h3>🔒 تقفيل الخزنة · ${dshow(td)}</h3><p class="sub" style="margin:0 0 8px">عدّ الفلوس اللي معاك فعلًا في كل خزنة واكتبها. السيستم هيقارنها باللي المفروض يكون.</p>
   <div class="tbl" style="border:0"><table><thead><tr><th>الخزنة</th><th class="n">حركة النهارده</th><th class="n">المفروض (السيستم)</th><th class="n">اللي معاك فعلًا</th><th class="n">الفرق</th></tr></thead><tbody>
   ${ks.map(k=>`<tr><td><b>${METHODS[k]}</b></td><td class="n">${fmt(todayMv(k))}</td><td class="n"><b>${fmt(bal[k]||0)}</b></td><td class="n"><input type="text" inputmode="decimal" data-cc="${k}" data-sys="${r2(bal[k]||0)}" placeholder="العدد" style="width:120px"></td><td class="n" id="ccD_${k}">—</td></tr>`).join('')}</tbody></table></div>
   <div class="row" style="gap:8px;flex-wrap:wrap;margin-top:8px"><input type="text" id="ccN" placeholder="ملاحظة (اختياري)" style="flex:1;min-width:160px"><label class="row" style="gap:6px"><input type="checkbox" id="ccAdj" checked> سجّل الفرق كحركة في الخزنة عشان الرصيد يبقى مظبوط</label></div>
   <div class="row" style="margin-top:8px"><button class="btn pri" data-x="ccSave">احفظ التقفيل</button><button class="btn ghost" data-x="csMode" data-id="">إلغاء</button></div></div>`}
function ccHist(){const L=(S.closings||[]).slice(0,40);if(!L.length)return '';const byD={};L.forEach(c=>(byD[c.date]??=[]).push(c));
  return `<div class="panel"><h3>🔒 آخر التقفيلات</h3><div class="tbl" style="border:0"><table><thead><tr><th>اليوم</th><th>الخزنة</th><th class="n">السيستم</th><th class="n">الفعلي</th><th class="n">الفرق</th><th></th></tr></thead><tbody>
  ${Object.entries(byD).slice(0,10).flatMap(([d,cs])=>cs.map((c,i)=>`<tr><td class="num">${i?'':dshow(d)}</td><td>${METHODS[c.method]||c.method}</td><td class="n">${fmt(c.system)}</td><td class="n">${fmt(c.counted)}</td><td class="n"><b style="color:${Math.abs(c.diff)<1?'var(--ok)':'var(--bad)'}">${Math.abs(c.diff)<1?'✓ مظبوط':(c.diff>0?'+':'−')+fmt(Math.abs(c.diff))}</b></td><td class="sub">${c.adjusted?'اتسوّى':''}${c.note?' · '+esc(c.note):''}</td></tr>`)).join('')}</tbody></table></div></div>`}
document.addEventListener('input',e=>{const t=e.target;if(!t.dataset||!t.dataset.cc)return;const k=t.dataset.cc,el=$('#ccD_'+k);if(!el)return;if(t.value.trim()===''){el.textContent='—';el.style.color='';return}const d=r2(+dg(t.value).replace(/[^\d.\-]/g,'')-(+t.dataset.sys));el.textContent=Math.abs(d)<1?'✓ مظبوط':(d>0?'+':'−')+fmt(Math.abs(d))+(d>0?' زيادة':' عجز');el.style.color=Math.abs(d)<1?'var(--ok)':'var(--bad)'});
document.addEventListener('click',async e=>{if(OP)return;const b=e.target.closest('[data-x]');if(!b||b.dataset.x!=='ccSave')return;
  const ins=[...document.querySelectorAll('[data-cc]')].filter(i=>i.value.trim()!=='');if(!ins.length){toast('اكتب المبلغ الفعلي لخزنة واحدة على الأقل');return}
  const note=($('#ccN')?.value||'').trim(),adj=!!$('#ccAdj')?.checked,d=today();
  const rows=ins.map(i=>({date:d,method:i.dataset.cc,system:+i.dataset.sys,counted:r2(+dg(i.value).replace(/[^\d.\-]/g,'')),note,adjusted:false}));
  if(rows.some(r=>!isFinite(r.counted))){toast('في مبلغ مكتوب غلط');return}
  const mv=[];if(adj)rows.forEach(r=>{const df=r2(r.counted-r.system);if(Math.abs(df)>=1){r.adjusted=true;mv.push({kind:df>0?'in':'out',method:r.method,amount:Math.abs(df),date:d,note:`فرق تقفيل ${dshow(d)}${df>0?' (زيادة)':' (عجز)'}${note?' · '+note:''}`})}});
  const ok=await act(async()=>{await q(sb.from('cash_closings').insert(rows));if(mv.length)await q(sb.from('cash_moves').insert(mv))});if(!ok)return;
  const bad=rows.filter(r=>Math.abs(r.counted-r.system)>=1);csMode=null;await loadAll();render();toast(bad.length?`اتقفل · فيه فرق في ${bad.map(r=>METHODS[r.method]).join('، ')}${adj?' واتسجل في الخزنة':''}`:'اتقفل اليوم · كله مظبوط ✓')});
const CK={pay:['دفعة عميل','ok'],exp:['مصروف','bad'],buy:['مشتريات','warn'],in:['إيداع','acc'],out:['سحب','bad'],tr:['تحويل','']};
function vCash(){return vCash0()+vAssets()}
function vCash0(){
  if(!csPer)csPer=today().slice(0,7);
  const L=cashLedger();const bal={};Object.keys(METHODS).forEach(k=>bal[k]=0);L.forEach(x=>bal[x.m]=(bal[x.m]||0)+x.amt);
  const tot=Object.values(bal).reduce((a,b)=>a+b,0);
  const [f,t]=periodRange(csPer);const inP=L.filter(x=>x.date>=f&&x.date<=t&&x.kind!=='tr');
  const pin=inP.filter(x=>x.amt>0).reduce((a,x)=>a+x.amt,0),pout=-inP.filter(x=>x.amt<0).reduce((a,x)=>a+x.amt,0);
  const rows=L.filter(x=>x.date>=f&&x.date<=t&&(!csM||x.m===csM));
  const mopt=(sel,id)=>`<select id="${id}">${Object.entries(METHODS).map(([k,v])=>`<option value="${k}" ${k===sel?'selected':''}>${v}</option>`).join('')}</select>`;
  const ICON={cash:'💵',vodafone:'📱',instapay:'⚡',bank:'🏦',other:'🧾'};
  return `<div class="row" style="justify-content:space-between"><div><h2>الخزنة</h2><p class="sub" style="margin:4px 0 0">رصيد كل خزنة من الدفعات والمصاريف والمشتريات والحركات اليدوية</p></div>
   <div class="row"><button class="btn" data-x="csMode" data-id="close">🔒 تقفيل اليوم</button><button class="btn" data-x="csMode" data-id="exp" style="color:var(--bad);border-color:var(--bad)">− مصروف</button><button class="btn" data-x="csMode" data-id="out" style="color:var(--bad);border-color:var(--bad)">↑ سحب</button><button class="btn" data-x="csMode" data-id="tr">⇄ تحويل</button><button class="btn" data-x="csMode" data-id="in" style="background:#15803d;border-color:#15803d;color:#fff">↓ إيداع</button></div></div>
  ${csMode==='exp'?`<div class="panel"><h3>تسجيل مصروف (بيتخصم من الخزنة اللي تختارها)</h3>${expForm()}<div class="row" style="margin-top:8px"><button class="btn ghost" data-x="csMode" data-id="">إلغاء</button></div></div>`:''}
  ${csMode==='close'?ccForm(bal,L):''}
  ${recBanner()?'':''}${csMode&&csMode!=='exp'&&csMode!=='close'?`<div class="panel"><h3>${{in:'إيداع (رصيد افتتاحي، رأس مال، فلوس دخلت من برة الفواتير)',out:'سحب (مسحوبات شخصية، فلوس خرجت من برة المصاريف)',tr:'تحويل بين خزنتين (مثلاً سحبت من إنستا باي كاش)'}[csMode]}</h3>
   <div class="row"><input type="number" id="csA" placeholder="المبلغ" min="0" style="width:130px">${csMode==='tr'?`<span class="sub">من</span>${mopt('instapay','csF')}<span class="sub">لـ</span>${mopt('cash','csT')}`:mopt('cash','csF')}<input type="date" id="csD" value="${today()}"><input type="text" id="csN" placeholder="ملاحظة" style="flex:1;min-width:140px"><button class="btn pri" data-x="csSave">سجّل</button><button class="btn ghost" data-x="csMode" data-id="">إلغاء</button></div></div>`:''}
  ${(()=>{const d=recDue();return d.list.length?`<div class="panel newords" style="cursor:default"><b>🔁 ${d.list.length} مصروف ثابت مستني لشهر ${monthName(d.ym)} · ${fmt(d.list.reduce((a,r)=>a+r.amount,0))} ج</b><span>سجّلهم من "مصروفات ثابتة" تحت</span></div>`:''})()}
  <div class="panel kpi cash-hero"><small>إجمالي الأرصدة</small><b class="num">${fmt(tot)} ج</b><span><span class="chip ${pin-pout>=0?'ok':'bad'}">${pin-pout>=0?'+':'−'}${fmt(Math.abs(pin-pout))} ${periodLabel(csPer)}</span></span></div>
  <div class="grid g4">${Object.entries(METHODS).filter(([k])=>k==='cash'||bal[k]||L.some(x=>x.m===k)).map(([k,v])=>`<button class="panel kpi cash-m ${csM===k?'on':''}" data-x="csM" data-id="${k}"><small>${ICON[k]||''} ${v}</small><b class="num" style="${bal[k]<0?'color:var(--bad)':''}">${fmt(bal[k])}</b><span>ج.م</span></button>`).join('')}</div>
  <div class="panel"><div class="row" style="justify-content:space-between"><div><h3 style="margin:0">الحركات</h3><p class="sub" style="margin:4px 0 0">داخل ${fmt(pin)} · خارج ${fmt(pout)}</p></div>
   <div class="row"><select id="csPer">${periodOptions(csPer)}</select><select id="csMf"><option value="">كل الخزن</option>${Object.entries(METHODS).map(([k,v])=>`<option value="${k}" ${k===csM?'selected':''}>${v}</option>`).join('')}</select></div></div>
   ${rows.length?`<div class="tbl scroll" style="margin-top:12px"><table><thead><tr><th>التاريخ</th><th>النوع</th><th>الوصف</th><th>الخزنة</th><th class="n">المبلغ</th><th></th></tr></thead><tbody>
   ${rows.slice(0,300).map(x=>`<tr><td><bdi dir="ltr">${dshow(x.date)}</bdi></td><td><span class="chip ${CK[x.kind][1]}">${CK[x.kind][0]}</span></td><td>${esc(x.desc)}</td><td>${METHODS[x.m]||x.m}</td><td class="n" style="color:${x.amt>=0?'var(--ok)':'var(--bad)'};font-weight:700"><bdi dir="ltr">${x.amt>=0?'+':'−'}${fmt(Math.abs(x.amt))}</bdi></td><td>${x.mid?`<button class="btn sm ghost" data-x="csVoid" data-id="${x.mid}">إلغاء</button>`:''}</td></tr>`).join('')}</tbody></table></div>`:`<p class="sub" style="margin:14px 0 0">مفيش حركات في الفترة دي.</p>`}
  </div>
  ${ccHist()}
  ${vRecurring()}
  <p class="hint" style="margin:0">💡 ابدأ بـ <b>إيداع</b> بالفلوس اللي معاك دلوقتي في كل خزنة (رصيد افتتاحي). بعد كده كل دفعة عميل بتزوّد خزنتها لوحدها، وكل مصروف ومشتريات بتكلفة بتنقص منها. المشتريات اللي بيسجلها المخزن من غير تكلفة مش بتتحسب، سجّلها سحب لو دفعتها.</p>`;
}
document.addEventListener('click',async e=>{
  if(OP)return;const b=e.target.closest('[data-x]');if(!b)return;const x=b.dataset.x,id=b.dataset.id;
  if(x==='csMode'){csMode=id||null;render();if(csMode)setTimeout(()=>($('#csA')||$('#exA'))?.focus(),30);return}
  if(x==='csM'){csM=csM===id?'':id;return render()}
  if(x==='csSave'){const a=+$('#csA').value;if(!(a>0)){toast('اكتب المبلغ');return}
    const row={kind:csMode==='tr'?'transfer':csMode,method:$('#csF').value,amount:a,date:$('#csD').value||today(),note:$('#csN').value.trim()};
    if(csMode==='tr'){row.to_method=$('#csT').value;if(row.to_method===row.method){toast('اختار خزنتين مختلفين');return}}
    const ok=await act(()=>q(sb.from('cash_moves').insert(row)),'اتسجلت الحركة');if(ok){csMode=null;await loadAll();render()}return}
  if(x==='csVoid'){if(b.dataset.arm!=='1'){b.dataset.arm='1';b.textContent='متأكد؟';return}const ok=await act(()=>q(sb.from('cash_moves').update({void:true}).eq('id',id)),'اتلغت الحركة');if(ok){await loadAll();render()}return}
});
document.addEventListener('change',e=>{if(OP)return;const t=e.target;
  if(t.id==='csPer'){csPer=t.value;return render()}
  if(t.id==='csMf'){csM=t.value;return render()}
});

/* home: 6-month chart + top products */
function homeExtras(){
  if(role==='stock')return '';
  const MP=myPage(),showP=can('profit');const now=new Date();const ms=[];
  for(let i=5;i>=0;i--){const d=new Date(now.getFullYear(),now.getMonth()-i,1);ms.push(ld(d).slice(0,7))}
  const data=ms.map(m=>{const inv=S.invoices.filter(i=>i.date.slice(0,7)===m&&(!MP||i.page===MP));let p=0;inv.forEach(i=>p+=invProfit(i).p);
    const rs=(S.returns||[]).filter(r=>r.date.slice(0,7)===m&&(!MP||r.page===MP)&&!inv.some(i=>i.id===r.invId));let rv=0;rs.forEach(r=>r.lines.forEach(l=>{rv+=l.qty*l.price;if(l.cost!=null)p-=l.qty*(l.price-l.cost)}));
    return {m,s:inv.reduce((a,i)=>a+invSales(i),0)-rv,p}});
  const W=560,H=200,pl=8,pr=8,pt=16,pb=28;const mx=Math.max(1,...data.map(d=>Math.max(d.s,d.p)));
  const X=i=>pl+i*(W-pl-pr)/5,Y=v=>pt+(H-pt-pb)*(1-Math.max(0,v)/mx);
  const path=k=>data.map((d,i)=>`${i?'L':'M'}${X(i).toFixed(1)},${Y(d[k]).toFixed(1)}`).join(' ');
  const area=k=>path(k)+` L${X(5)},${H-pb} L${X(0)},${H-pb} Z`;
  const svg=`<svg viewBox="0 0 ${W} ${H}" class="hchart" role="img" aria-label="المبيعات${showP?' والأرباح':''} آخر 6 شهور">
   <defs><linearGradient id="gS" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#C9A45C" stop-opacity=".35"/><stop offset="1" stop-color="#C9A45C" stop-opacity="0"/></linearGradient>
   <linearGradient id="gP" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#86C9A0" stop-opacity=".3"/><stop offset="1" stop-color="#86C9A0" stop-opacity="0"/></linearGradient></defs>
   ${[0,.5,1].map(f=>`<line x1="${pl}" x2="${W-pr}" y1="${Y(mx*f)}" y2="${Y(mx*f)}" stroke="var(--line)" stroke-dasharray="3 4"/>`).join('')}
   <path d="${area('s')}" fill="url(#gS)"/><path d="${path('s')}" fill="none" stroke="#C9A45C" stroke-width="2.5" stroke-linejoin="round"/>
   ${showP?`<path d="${area('p')}" fill="url(#gP)"/><path d="${path('p')}" fill="none" stroke="#86C9A0" stroke-width="2.5" stroke-linejoin="round"/>`:''}
   ${data.map((d,i)=>`<circle cx="${X(i)}" cy="${Y(d.s)}" r="3.5" fill="#C9A45C"><title>${monthName(d.m)}: مبيعات ${fmt(d.s)}${showP?' · ربح '+fmt(d.p):''}</title></circle><text x="${X(i)}" y="${H-8}" text-anchor="middle" font-size="11" fill="var(--muted)">${MONTHS[+d.m.slice(5)-1]}</text>`).join('')}
  </svg>`;
  const cur=data[5],prev=data[4];const ch=(a,b)=>b?`<span class="chip ${a>=b?'ok':'bad'}">${a>=b?'▲':'▼'} ${Math.abs(Math.round((a-b)/Math.abs(b)*100))}%</span>`:'';
  // top products in the selected home period
  const agg={};S.invoices.filter(i=>inPeriod(i.date)&&(!MP||i.page===MP)).forEach(i=>i.lines.forEach(l=>{const a=agg[l.pid]??={name:l.name,q:0,s:0,p:0,known:true};a.q+=l.qty;a.s+=l.qty*l.price;if(l.cost==null)a.known=false;else a.p+=l.qty*(l.price-l.cost)}));
  (S.returns||[]).filter(r=>inPeriod(r.date)&&(!MP||r.page===MP)).forEach(r=>r.lines.forEach(l=>{const a=agg[l.pid];if(!a)return;a.q-=l.qty;a.s-=l.qty*l.price;if(l.cost!=null)a.p-=l.qty*(l.price-l.cost)}));
  const key=showP?'p':'q';const top=Object.values(agg).filter(a=>a.q>0).sort((a,b)=>b[key]-a[key]).slice(0,5);const tm=Math.max(1,...top.map(a=>a[key]));
  return `<div class="grid g2">
   <div class="panel"><div class="row" style="justify-content:space-between"><h3 style="margin:0">${showP?'المبيعات والأرباح':'المبيعات'} · آخر 6 شهور</h3>
    <div class="row" style="gap:10px;font-size:12.5px"><span><i class="dot" style="background:#C9A45C"></i> مبيعات</span>${showP?'<span><i class="dot" style="background:#86C9A0"></i> ربح</span>':''}</div></div>
    ${pvLocked()?`<button class="pvchart" data-x="pvOpen" aria-label="الرسم مخفي، اضغط واكتب الـ PIN"><svg viewBox="0 0 560 200" class="hchart pvm" aria-hidden="true"><path d="M8,150 L117,120 L226,135 L335,80 L444,95 L552,40" fill="none" stroke="#C9A45C" stroke-width="3"/><path d="M8,180 L117,165 L226,170 L335,140 L444,150 L552,115" fill="none" stroke="#86C9A0" stroke-width="3"/></svg><span>🔒 مخفي · دوس واكتب الـ PIN</span></button>`:`${svg}<p class="sub" style="margin:4px 0 0">الشهر ده ${fmt(cur.s)} ج ${ch(cur.s,prev.s)} مقارنة بالشهر اللي فات${showP?` · ربح ${fmt(cur.p)} ج`:''}</p>`}</div>
   <div class="panel"><h3>🏆 ${showP?'أعلى 5 أصناف ربح':'أكتر 5 أصناف مبيعاً'} · ${periodLabel(period)}</h3>
    ${top.length?`<div class="topl">${top.map((a,i)=>`<div><div class="row" style="justify-content:space-between"><b>${i+1}. ${esc(a.name)}</b><span class="num">${showP?pv(fmt(a.p)+' ج'):fmt(a.q)+' قطعة'}</span></div><div class="bar" style="--pc:var(--accent)"><i style="width:${Math.max(3,a[key]/tm*100)}%"></i></div><small class="sub">${fmt(a.q)} قطعة · مبيعات ${pv(fmt(a.s)+' ج')}${showP&&!a.known?' · فيه تكلفة ناقصة':''}</small></div>`).join('')}</div>`:'<p class="sub">مفيش مبيعات في الفترة دي.</p>'}
   </div></div>`;
}

