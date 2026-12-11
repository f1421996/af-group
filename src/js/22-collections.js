/* ---------- COLLECTIONS (التحصيل) ---------- */
let colMin=0,colPg='';
const ageD=d=>Math.max(0,Math.round((new Date(today())-new Date(d))/864e5));
function colList(){
  const MP=myPage();
  return S.customers.filter(c=>(!MP||c.page===MP)&&(MP||!colPg||c.page===colPg)).map(c=>{const bal=custBal(c);if(bal<=0.5)return null;
    const due=S.invoices.filter(i=>i.custId===c.id&&invDue(i)>0.5).sort((a,b)=>a.date.localeCompare(b.date));
    const lastPay=S.payments.filter(p=>p.custId===c.id&&!p.void).sort((a,b)=>b.date.localeCompare(a.date))[0];
    return {c,bal,due,age:due.length?ageD(due[0].date):0,lastPay}}).filter(Boolean).filter(x=>x.age>=colMin).sort((a,b)=>b.age-a.age||b.bal-a.bal);
}
function colMsg(x){const pg=PG[x.c.page]?.name||'';return `أهلاً ${x.c.name} 👋\nده تذكير بحسابك مع ${pg}:\n`+x.due.map(i=>`• فاتورة ${i.no} (${dshow(i.date)}): ${fmt(invDue(i))} ج`).join('\n')+`\n\nالإجمالي المطلوب: ${fmt(x.bal)} ج\nلو حوّلت ابعتلنا صورة التحويل. شكراً ليك 🙏`}
function vCollect(){
  const MP=myPage();const L=colList();const all=S.customers.filter(c=>!MP||c.page===MP).map(c=>({c,b:custBal(c)})).filter(x=>x.b>0.5);
  const tot=all.reduce((a,x)=>a+x.b,0);
  const agedSum=d=>S.invoices.filter(i=>(!MP||i.page===MP)&&invDue(i)>0.5&&ageD(i.date)>=d).reduce((a,i)=>a+invDue(i),0);
  const k=(t,v,sub,c)=>`<div class="panel kpi"><small>${t}</small><b class="num" ${c?`style="color:${c}"`:''}>${v}</b><span>${sub||''}</span></div>`;
  return `<div class="row" style="justify-content:space-between"><h2>💰 التحصيل</h2><div class="row">${MP?'':`<select id="colPg"><option value="">كل الصفحات</option>${PAGES.map(p=>`<option value="${p.id}" ${colPg===p.id?'selected':''}>${p.short}</option>`).join('')}</select>`}<select id="colMin"><option value="0" ${colMin==0?'selected':''}>كل المتأخر</option><option value="3" ${colMin==3?'selected':''}>أكتر من 3 أيام</option><option value="7" ${colMin==7?'selected':''}>أكتر من أسبوع</option><option value="14" ${colMin==14?'selected':''}>أكتر من أسبوعين</option><option value="30" ${colMin==30?'selected':''}>أكتر من شهر</option></select></div></div>
  <div class="grid g4">${k('فلوس برّه',fmt(tot)+' ج',`${all.length} عميل`,tot?'var(--bad)':'')}${k('متأخر أكتر من أسبوع',fmt(agedSum(7))+' ج','',agedSum(7)?'var(--warn)':'')}${k('متأخر أكتر من شهر',fmt(agedSum(30))+' ج','',agedSum(30)?'var(--bad)':'')}${k('اتحصّل الشهر ده',fmt(S.payments.filter(p=>!p.void&&p.date.slice(0,7)===today().slice(0,7)&&(!MP||(cust(p.custId)||{}).page===MP)).reduce((a,p)=>a+p.amount,0))+' ج')}</div>
  <p class="hint" style="margin:0">مرتبين بالأقدم. "📲 فكّره" بيفتح واتساب برسالة جاهزة فيها الفواتير والمبلغ. لما يدفع سجّل الدفعة من كشف الحساب.</p>
  ${L.length?`<div class="tbl"><table><thead><tr><th>العميل</th><th class="n">عليه</th><th class="n">من</th><th class="hide-sm">فواتير</th><th class="hide-sm">آخر دفعة</th><th></th></tr></thead><tbody>
  ${L.map(x=>{const wa=(x=>x.length>=11?x:"")(waNum(x.c.phone));return `<tr><td><b>${esc(x.c.name)}</b> ${MP?'':pgTag(x.c.page)}<div class="sub" dir="ltr" style="text-align:right">${esc(x.c.phone||'')}</div></td><td class="n"><b style="color:var(--bad)">${fmt(x.bal)}</b></td><td class="n"><span class="chip ${x.age>=30?'bad':x.age>=7?'warn':''}">${x.age} يوم</span></td><td class="hide-sm sub">${x.due.map(i=>esc(i.no)).join('، ')}</td><td class="hide-sm sub">${x.lastPay?`${fmt(x.lastPay.amount)} · ${dshow(x.lastPay.date)}`:'ولا مرة'}</td>
   <td><div class="row" style="gap:4px;flex-wrap:nowrap">${wa?`<a class="btn sm pri" target="_blank" rel="noopener" href="https://wa.me/${wa}?text=${encodeURIComponent(colMsg(x))}">📲 فكّره</a>`:'<span class="sub">مفيش رقم</span>'}<button class="btn sm" data-x="stmt" data-id="${x.c.id}">كشف حساب</button></div></td></tr>`}).join('')}</tbody></table></div>`:'<div class="panel empty">مفيش فلوس متأخرة 👌</div>'}`;
}
function lowPanel(full){
  const L=S.low||[];if(!L.length)return '';const crit=L.filter(x=>x.days<3);
  const rows=(full?L:L.slice(0,6));
  return `<div class="panel" style="border-inline-start:4px solid ${crit.length?'var(--bad)':'var(--warn)'}"><div class="row" style="justify-content:space-between"><h3 style="margin:0">⚠️ قرب يخلص (${L.length})</h3><div class="row">${full?`<button class="btn sm pri" data-x="lowWA">📲 طلبية للمورد</button>`:'<button class="btn sm" data-tab="stock">المخزن ←</button>'}</div></div>
   <p class="hint">على حسب الاستهلاك في آخر 30 يوم. "اطلب" = كمية تكفي شهر. ${crit.length?`<b style="color:var(--bad)">${crit.length} حاجة هتخلص خلال 3 أيام.</b> وبيوصلك إشعار كل يوم الساعة 10 الصبح.`:''}</p>
   <div class="tbl"><table><thead><tr><th>الصنف</th><th class="n">الرصيد</th><th class="n">في اليوم</th><th class="n">يكفي</th><th class="n">اطلب</th></tr></thead><tbody>${rows.map(x=>`<tr><td>${x.kind==='oil'?'🧪 زيت ':'🍶 فارغ '}<b>${esc(x.name)}</b></td><td class="n">${x.kind==='oil'?kgS(x.stock):x.stock}</td><td class="n">${x.kind==='oil'?fmtG(x.rate)+' جم':fmtG(x.rate)}</td><td class="n"><span class="chip ${x.days<3?'bad':'warn'}">${x.days<=0?'خلص':fmtG(x.days)+' يوم'}</span></td><td class="n"><b>${x.kind==='oil'?kgS(x.need):x.need}</b></td></tr>`).join('')}</tbody></table></div>${!full&&L.length>rows.length?`<p class="hint" style="margin:6px 0 0">و ${L.length-rows.length} كمان في المخزن.</p>`:''}</div>`;
}
const lowText=()=>`🛒 طلبية · ${dshow(today())}\n`+(S.low||[]).map(x=>`• ${x.kind==='oil'?'زيت ':''}${x.name}: ${x.kind==='oil'?kgS(x.need):x.need+' فارغ'}`).join('\n');
function dailyPanel(){
  const d=(S.daily||[])[0];if(!d)return '';const x=d.data||{};
  return `<details class="panel"><summary><b>📊 آخر تقرير يومي</b> · <span class="sub">${dshow(d.day)}</span> · مبيعات <b>${pv(fmt(x.sales))}</b> · ربح <b>${pv(fmt(x.profit))}</b></summary>
   <div class="row" style="gap:6px;margin-top:8px"><span class="chip">${x.invoices} فاتورة · ${fmt(x.pieces)} قطعة</span><span class="chip ok">اتحصّل ${fmt(x.received)}</span><span class="chip bad">برّه ${fmt(x.outstanding)}</span><span class="chip warn">مستني تجهيز ${x.pending}${x.not_started?` (${x.not_started} مبدأتش)`:''}</span>${x.expenses?`<span class="chip">مصاريف ${fmt(x.expenses)}</span>`:''}${x.complaints?`<span class="chip bad">${x.complaints} شكوى</span>`:''}${x.miss_cost?`<span class="chip warn">${x.miss_cost} سطر من غير تكلفة</span>`:''}</div>
   ${(S.daily||[]).length>1?`<div class="tbl" style="margin-top:8px"><table><thead><tr><th>اليوم</th><th class="n">مبيعات</th><th class="n">ربح</th><th class="n">اتحصّل</th><th class="n">برّه</th></tr></thead><tbody>${S.daily.map(r=>`<tr><td class="num">${dshow(r.day)}</td><td class="n">${fmt(r.data.sales)}</td><td class="n">${fmt(r.data.profit)}</td><td class="n">${fmt(r.data.received)}</td><td class="n">${fmt(r.data.outstanding)}</td></tr>`).join('')}</tbody></table></div>`:''}
   <p class="hint" style="margin:6px 0 0">التقرير بيتعمل لوحده كل يوم الساعة 11 بالليل وبيوصلك إشعار بيه.</p></details>`;
}
let BK=null;
async function loadBackups(){try{const {data,error}=await sb.storage.from('backups').list('',{limit:60,sortBy:{column:'name',order:'desc'}});if(error)throw error;BK=data||[]}catch(e){BK=[]}if(tab==='team')soft()}
function backupPanel(){
  if(BK===null){loadBackups();return '<div class="panel"><h3>🗄 النسخ الاحتياطية الأوتوماتيك</h3><div class="sub">جاري التحميل…</div></div>'}
  return `<div class="panel"><h3>🗄 النسخ الاحتياطية الأوتوماتيك</h3><p class="hint">كل يوم الساعة 12:30 بالليل السيستم بياخد نسخة كاملة من كل البيانات ويحفظها 30 يوم. محدش يقدر يوصلها غيرك.</p>
   ${BK.length?`<div class="tbl"><table><tbody>${BK.filter(f=>f.name.endsWith('.json')).map(f=>`<tr><td class="num">${esc(f.name.replace('backup-','').replace('.json',''))}</td><td class="sub">${f.metadata?.size?fmt(f.metadata.size/1024)+' KB':''}</td><td><button class="btn sm" data-x="bkDl" data-id="${esc(f.name)}">⬇ تنزيل</button></td></tr>`).join('')}</tbody></table></div>`:'<div class="empty">أول نسخة هتتعمل الليلة.</div>'}</div>`;
}