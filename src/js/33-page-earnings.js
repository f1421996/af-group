/* ---------- page earnings (نسبة من المبيعات، يقفلها المالك) ---------- */
function earnPDF(pgId,ym,name,earning,pcs){
  printHTML(`<section class="a4 stm"><header><div><h1>كشف أرباح</h1><p>${esc(name)} · <bdi dir="ltr">${dshow(today())}</bdi></p></div></header>
   <table><thead><tr><th>الشهر</th><th class="n">عدد القطع</th><th class="n">ربحك</th></tr></thead><tbody><tr><td>${monthName(ym)}</td><td class="n">${fmt(pcs)}</td><td class="n"><b>${fmt(earning)} ج</b></td></tr></tbody></table>
   <div class="tot">ربح ${monthName(ym)}: <b>${fmt(earning)} ج</b></div></section>`,`أرباح ${name} ${ym}`);
}
let earnYm=null,earnLd={};
const ymAdd=(ym,k)=>{const [y,m]=ym.split('-').map(Number);const d=new Date(y,m-1+k,1);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')};
async function loadEarnDet(ym){if(earnLd[ym])return;earnLd[ym]=1;try{(S.earnDet??={})[ym]=(await q(sb.rpc('page_earn_detail',{p_page:myPage(),p_ym:ym})))||[]}catch(e){(S.earnDet??={})[ym]=[];toast(errMsg(e))}soft()}
function earnDetBox(e,pg){const cur=e.current_ym,ms=[0,-1,-2,-3].map(k=>ymAdd(cur,k));if(!earnYm||!ms.includes(earnYm))earnYm=ms[1];
  const D=(S.earnDet||{})[earnYm];if(D===undefined)loadEarnDet(earnYm);
  const cl=(pg.closed||[]).find(c=>c.ym===earnYm);const tot=(D||[]).reduce((a,x)=>a+(x.earn||0),0),pcs=(D||[]).reduce((a,x)=>a+(+x.pcs||0),0),pend=(D||[]).filter(x=>x.earn==null).length;
  return `<div class="panel"><div class="row" style="justify-content:space-between"><h3 style="margin:0">📊 تقرير أرباحي بالتفصيل</h3>${D&&D.length?`<button class="btn sm" data-x="earnDetPDF">🧾 PDF</button>`:''}</div>
   <div class="tmc" style="margin-top:8px">${ms.map(m=>`<button class="${earnYm===m?'on':''}" data-x="earnYm" data-id="${m}">${monthName(m)}${m===cur?' (الحالي)':''}</button>`).join('')}</div>
   ${D===undefined?'<div class="empty">جاري التحميل…</div>':!D.length?'<div class="empty">مفيش فواتير في الشهر ده</div>':`
   <div class="dk-row" style="margin:8px 0"><div class="dk ok"><div class="dk-h"><span class="dk-i">💰</span><small>ربح ${monthName(earnYm)}</small></div><b class="num">${fmt(cl?cl.earning:tot)} ج</b><div class="dk-s">${fmt(pcs)} قطعة · ${D.length} فاتورة${cl?' · 🔒 مقفول':''}</div></div>${pend?`<div class="dk warn"><div class="dk-h"><span class="dk-i">⏳</span><small>لسه ربحها ما اتحددش</small></div><b class="num">${pend}</b><div class="dk-s">فاتورة</div></div>`:''}</div>
   <div class="tbl" style="border:0"><table><thead><tr><th>الفاتورة</th><th>العميل</th><th class="n">قطع</th><th class="n">ربح القطعة</th><th class="n">ربحك</th></tr></thead><tbody>
   ${D.map(x=>`<tr><td><bdi dir="ltr" class="num" style="white-space:nowrap">${esc(x.no)}</bdi><div class="sub" style="white-space:nowrap">${dshow(x.date)}</div></td><td>${esc(x.cust||'')}</td><td class="n">${fmt(+x.pcs)}</td><td class="n">${x.pp==null?'—':fmt(+x.pp)}</td><td class="n">${x.earn==null?'<span class="chip warn">لسه</span>':`<b style="color:var(--ok)">${fmt(x.earn)}</b>`}</td></tr>`).join('')}
   <tr><td colspan="2"><b>الإجمالي</b></td><td class="n"><b>${fmt(pcs)}</b></td><td></td><td class="n"><b style="color:var(--ok)">${fmt(tot)} ج</b></td></tr></tbody></table></div>
   ${cl&&Math.round(cl.earning)!==Math.round(tot)?`<p class="hint">الرقم النهائي اللي اتقفل بيه الشهر: <b>${fmt(cl.earning)} ج</b></p>`:''}`}</div>`}
function earnDetPDF(){const D=(S.earnDet||{})[earnYm]||[],nm=PG[myPage()]?.name||'';const tot=D.reduce((a,x)=>a+(x.earn||0),0),pcs=D.reduce((a,x)=>a+(+x.pcs||0),0);
  printHTML(`<section class="a4 stm"><header><div><h1>تقرير أرباح · ${monthName(earnYm)}</h1><p>${esc(nm)} · <bdi dir="ltr">${dshow(today())}</bdi></p></div></header>
   <table><thead><tr><th>الفاتورة</th><th>التاريخ</th><th>العميل</th><th class="n">قطع</th><th class="n">ربح القطعة</th><th class="n">الربح</th></tr></thead><tbody>
   ${D.map(x=>`<tr><td><bdi dir="ltr">${esc(x.no)}</bdi></td><td>${dshow(x.date)}</td><td>${esc(x.cust||'')}</td><td class="n">${fmt(+x.pcs)}</td><td class="n">${x.pp==null?'—':fmt(+x.pp)}</td><td class="n">${x.earn==null?'لسه':fmt(x.earn)}</td></tr>`).join('')}</tbody></table>
   <div class="tot">${fmt(pcs)} قطعة · الإجمالي: <b>${fmt(tot)} ج</b></div></section>`,`تقرير أرباح ${nm} ${earnYm}`)}
const sharePage=pg=>!!(S.earn&&S.earn.pages&&S.earn.pages.some(x=>x.page===pg));
function vEarn(){
  const e=S.earn;
  if(!e||!e.pages)return `<h2>💰 أرباحي</h2><div class="empty">مفيش بيانات دلوقتي، جرّب تحديث.</div>`;
  const cur=e.current_ym, owner=role==='owner';
  if(!owner){
    const pg=e.pages[0]||{};const closed=pg.closed||[];
    return `<div class="row" style="justify-content:space-between"><h2>💰 أرباحي</h2></div>
     <div class="dk-row"><div class="dk hero"><div class="dk-h"><span class="dk-i">📈</span><small>ربحك الشهر ده · ${monthName(cur)}</small></div><b class="num">${fmt(pg.live_earning||0)} ج</b><div class="dk-s">بيتجمّع من الفواتير أول بأول</div></div></div>
     <p class="hint">ده ربحك للشهر الحالي وبيزيد مع كل فاتورة بيتحدد ربحها. لما المالك يقفل الشهر بيتثبّت رقمه النهائي وتلاقيه تحت.</p>
     <div class="panel"><div class="row" style="justify-content:space-between"><h3 style="margin:0">الشهور المقفولة</h3>${closed.length?`<button class="btn sm" data-x="earnPDF" data-id="${pg.page}|${closed[0].ym}">🧾 PDF آخر شهر</button>`:''}</div>
      ${closed.length?`<div class="tbl" style="border:0;margin-top:8px"><table><thead><tr><th>الشهر</th><th class="n">قطع</th><th class="n">ربحك</th><th></th></tr></thead><tbody>
       ${closed.map(m=>`<tr><td>${monthName(m.ym)}</td><td class="n">${fmt(m.pcs)}</td><td class="n"><b style="color:var(--ok)">${fmt(m.earning)} ج</b></td><td><button class="btn sm" data-x="earnPDF" data-id="${pg.page}|${m.ym}">🧾</button></td></tr>`).join('')}
       </tbody></table></div>`:'<div class="empty">لسه مفيش شهور مقفولة</div>'}</div>${earnDetBox(e,pg)}`;
  }
  // owner
  const now=new Date();const opts=[];for(let i=0;i<6;i++){const d=new Date(now.getFullYear(),now.getMonth()-i,1);opts.push(ld(d).slice(0,7))}
  const totLive=e.pages.reduce((a,p)=>a+(p.live_earning||0),0);
  const totPend=e.pages.reduce((a,p)=>a+(p.pending||0),0);
  // this month's invoices needing / having a per-piece value
  const monthInv=S.invoices.filter(i=>(i.date||'').slice(0,7)===cur&&sharePage(i.page)).sort((a,b)=>(a.pp!=null)-(b.pp!=null)||b.date.localeCompare(a.date));
  const invRow=i=>{const pcs=invPcs(i)-invRetPcs(i);const earn=i.pp!=null?Math.round(i.pp*pcs):null;return `<tr class="${i.pp==null?'':''}"><td>${pgTag(i.page)}</td><td class="num" dir="ltr" style="text-align:right">${esc(i.no)}</td><td class="sub">${esc(i.cust.name)}</td><td class="n">${fmt(pcs)}</td>
    <td><div class="row" style="gap:6px"><input type="number" min="0" step="0.5" id="pp_${i.id}" value="${i.pp??''}" placeholder="ربح القطعة" style="width:100px"><button class="btn sm" data-x="ppSave" data-id="${i.id}">حفظ</button></div></td>
    <td class="n">${earn!=null?`<b style="color:var(--ok)">${fmt(earn)}</b>`:'<span class="chip warn">محتاجة</span>'}</td></tr>`};
  return `<div class="row" style="justify-content:space-between"><h2>💰 أرباح الصفحات</h2></div>
   <p class="hint">لكل فاتورة اكتب ربح القطعة للصفحة (أوت ليت والرضوان بتوعك، ربحهم كله ليك فمش ظاهرين هنا). السيستم بيضربه في عدد القطع ويجمّعه. الفاتورة اللي متحطّش لها رقم ما بتتحسبش. الصفحة بتشوف الإجمالي بس من غير التكلفة.</p>
   <div class="dk-row">
     <div class="dk ok"><div class="dk-h"><span class="dk-i">💰</span><small>إجمالي ربح الصفحات · ${monthName(cur)}</small></div><b class="num">${fmt(totLive)} ج</b><div class="dk-s">الشهر الحالي لحد دلوقتي</div></div>
     ${totPend?`<div class="dk warn"><div class="dk-h"><span class="dk-i">⚠️</span><small>فواتير ناقصة الربح</small></div><b class="num">${totPend}</b><div class="dk-s">محتاجة تكتب ربح قطعتها</div></div>`:''}
   </div>
   <div class="panel"><div class="row" style="justify-content:space-between;flex-wrap:wrap;gap:8px"><h3 style="margin:0">قفل الشهر</h3>
     <div class="row" style="gap:6px"><select id="closeYm">${opts.map(m=>`<option value="${m}" ${m===opts[1]?'selected':''}>${monthName(m)}</option>`).join('')}</select><select id="closeM" aria-label="هتدفع منين">${Object.entries(METHODS).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select><button class="btn pri" data-x="closeMonth">🔒 اقفل الشهر وادفع</button></div></div>
     <p class="hint" style="margin:6px 0 0">بيثبّت ربح كل صفحة ويظهره لها، وبيسجله <b>مصروف "أرباح الصفحات"</b> على كل صفحة بتاريخ آخر يوم في الشهر، ويخصمه من الخزنة اللي تختارها. كده صافيك في الرئيسية والتقارير بيبقى بعد أرباح الصفحات. لو قفلته تاني بيتعدّل نفس المصروف، مش بيتكرر.</p></div>
   <div class="panel"><h3>ملخص الصفحات · ${monthName(cur)}</h3>
    <div class="tbl" style="border:0;margin-top:8px"><table><thead><tr><th>الصفحة</th><th class="n">ربحها الحالي</th><th class="n">فواتير ناقصة</th><th class="n">آخر شهر مقفول</th></tr></thead><tbody>
    ${e.pages.map(p=>{const last=(p.closed||[])[0];return `<tr><td>${pgTag(p.page)}</td><td class="n"><b style="color:var(--ok)">${fmt(p.live_earning)}</b></td><td class="n">${p.pending?`<span class="chip warn">${p.pending}</span>`:'<span class="sub">0</span>'}</td><td class="n">${last?`${fmt(last.earning)} <span class="sub">(${monthName(last.ym)})</span>`:'<span class="sub">—</span>'}</td></tr>`}).join('')}
    </tbody></table></div></div>
   <div class="panel"><h3>فواتير ${monthName(cur)} · اكتب ربح القطعة</h3>
    ${monthInv.length?`<div class="tbl" style="border:0;margin-top:8px"><table><thead><tr><th>الصفحة</th><th>رقم</th><th>العميل</th><th class="n">قطع</th><th>ربح القطعة</th><th class="n">ربح الصفحة</th></tr></thead><tbody>
     ${monthInv.map(invRow).join('')}</tbody></table></div>`:'<div class="empty">مفيش فواتير الشهر ده</div>'}</div>`;
}
