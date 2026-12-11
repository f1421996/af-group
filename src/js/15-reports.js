/* ---------- reports (owner) ---------- */
let rpFrom=null,rpTo=null,rpPer=null,rpYear=null;
function monthStart(d=new Date()){return ld(new Date(d.getFullYear(),d.getMonth(),1))}
function stats(from,to){
  const inv=S.invoices.filter(i=>i.date>=from&&i.date<=to);
  const rets=S.returns.filter(r=>r.date>=from&&r.date<=to);
  let sales=0,cogs=0,miss=0,ship=0,pcs=0,sk=0,missS=0;const prodA={},pageA={},custA={};
  const addP=(pid,name,qty,rev,cost,page,cid)=>{const a=prodA[pid]??={name,qty:0,sales:0,profit:0,known:true};a.qty+=qty;a.sales+=rev;if(cost==null)a.known=false;else a.profit+=rev-cost;
    const g=pageA[page]??={sales:0,profit:0,n:0};g.sales+=rev;if(cost!=null)g.profit+=rev-cost;
    if(cid){const c=custA[cid]??={sales:0,profit:0,pcs:0,g:0,gq:0,unk:0,n:new Set()};c.sales+=rev;c.pcs+=qty;if(cost!=null)c.profit+=rev-cost;else c.unk++}};
  inv.forEach(i=>{ship+=+i.ship||0;(pageA[i.page]??={sales:0,profit:0,n:0}).n++;i.lines.forEach(l=>{const rev=l.qty*l.price,cost=l.cost==null?null:l.qty*l.cost;sales+=rev;pcs+=l.qty;if(cost==null){miss++;missS+=rev}else{cogs+=cost;sk+=rev}addP(l.pid,l.name,l.qty,rev,cost,i.page,i.custId);if(i.custId&&custA[i.custId]){const c=custA[i.custId];c.n.add(i.id);if(l.grams!=null){c.g+=l.qty*(l.ga??l.grams);c.gq+=l.qty}}})});
  rets.forEach(r=>r.lines.forEach(l=>{const rev=l.qty*l.price,cost=l.cost==null?null:l.qty*l.cost;sales-=rev;pcs-=l.qty;if(cost!=null){cogs-=cost;sk-=rev}else missS-=rev;addP(l.pid,l.name,-l.qty,-rev,cost==null?null:-cost,r.page,r.custId)}));
  const exp=S.expenses.filter(e=>!e.void&&e.date>=from&&e.date<=to);const expT=exp.reduce((a,e)=>a+e.amount,0);
  const gross=sk-cogs;return {inv,sales,sk,missS,cogs,gross,exp,expT,net:gross-expT,ship,pcs,miss,prodA,pageA,custA};
}
function delta(cur,prev){if(!prev)return '';const p=Math.round((cur-prev)/Math.abs(prev)*100);return `<span class="chip ${p>=0?'ok':'bad'}">${p>=0?'▲':'▼'} ${Math.abs(p)}%</span>`}
function vReports(){
  if(!rpPer){rpPer=today().slice(0,7);[rpFrom,rpTo]=periodRange(rpPer)}
  rpYear=rpYear||today().slice(0,4);
  const s=stats(rpFrom,rpTo);let [pFrom,pTo]=prevRange(rpPer,rpFrom,rpTo);
  const partial=rpTo>today()&&rpFrom<=today();if(partial){const n=Math.round((new Date(today())-new Date(rpFrom))/864e5);const e=new Date(pFrom);e.setDate(e.getDate()+n);if(ld(e)<pTo)pTo=ld(e)}
  const p=stats(pFrom,pTo);
  const prods=Object.entries(s.prodA).map(([id,a])=>({id,...a,margin:a.sales>0?a.profit/a.sales*100:0}));
  const top=prods.filter(x=>x.known).sort((a,b)=>b.profit-a.profit).slice(0,10);
  const weak=prods.filter(x=>x.known&&x.sales>0).sort((a,b)=>a.margin-b.margin).slice(0,10);
  const custs=Object.entries(s.custA).map(([id,a])=>({c:cust(id),...a,m:a.sales>0?a.profit/a.sales*100:0})).filter(x=>x.c).sort((a,b)=>b.profit-a.profit);
  const k=(t,v,sub,d)=>`<div class="panel kpi"><small>${t}</small><b class="num">${v}</b><span>${sub||''} ${d||''}</span></div>`;
  return `<div class="row" style="justify-content:space-between"><h2>التقارير</h2>
   <div class="row"><select id="rpPer" aria-label="الفترة">${periodOptions(rpPer,true)}</select>
   ${rpPer==='custom'?`<input type="date" id="rpFrom" value="${rpFrom}"><span class="sub">لـ</span><input type="date" id="rpTo" value="${rpTo}">`:''}<button class="btn sm" data-x="weekWA">📲 ملخص الأسبوع على واتساب</button></div></div>
  <div class="grid g4">
   ${k('صافي المبيعات',fmt(s.sales)+' ج',`${s.inv.length} فاتورة · ${fmt(s.pcs)} قطعة`,delta(s.sales,p.sales))}
   ${k('مجمل الربح',fmt(s.gross)+' ج',s.sk?`هامش ${Math.round(s.gross/s.sk*100)}%`+(s.missS>0?` · على ${Math.round(s.sk/s.sales*100)}% من المبيعات`:''):'',delta(s.gross,p.gross))}
   ${k('المصاريف',fmt(s.expT)+' ج',`${s.exp.length} بند`,'')}
   ${k('صافي الربح الحقيقي',fmt(s.net)+' ج','بعد المصاريف',delta(s.net,p.net))}
  </div>
  ${s.miss?`<p class="hint" style="margin:0;color:var(--warn)">⚠️ فيه ${s.miss} سطر (مبيعاتهم ${fmt(s.missS)} ج) من غير تكلفة، ومش داخلين في الربح لحد ما تكمّل سعر الزيت والفارغ والتركيز. الربح الحقيقي أعلى من الرقم ده بربح السطور دي.</p>`:''}
  <p class="hint" style="margin:0"><b>${periodLabel(rpPer)}</b> (${dshow(rpFrom)} لـ ${dshow(rpTo>today()?today():rpTo)}). المقارنة مع ${/^\d{4}-\d{2}$/.test(rpPer)?(partial?'نفس الأيام من الشهر اللي قبله':'الشهر اللي قبله'):/^y/.test(rpPer)?(partial?'نفس الفترة من السنة اللي قبلها':'السنة اللي قبلها'):'نفس المدة اللي قبلها'} (${dshow(pFrom)} لـ ${dshow(pTo)}). الشحن المحصّل في الفترة: ${fmt(s.ship)} ج (مش داخل في المبيعات).</p>
  <div class="grid g2">
   <div class="panel"><h3>أكتر 10 أصناف بتكسبك</h3>${rpTable(top,['الصنف','قطع','مبيعات','ربح','هامش'],x=>[esc(x.name),fmt(x.qty),fmt(x.sales),fmt(x.profit),Math.round(x.margin)+'%'])}</div>
   <div class="panel"><h3>أصناف هامشها ضعيف</h3>${rpTable(weak,['الصنف','قطع','مبيعات','ربح','هامش'],x=>[esc(x.name),fmt(x.qty),fmt(x.sales),fmt(x.profit),`<span class="chip ${x.margin<10?'bad':x.margin<20?'warn':''}">${Math.round(x.margin)}%</span>`])}</div>
   <div class="panel"><h3>الصفحات</h3>${rpTable(PAGES.map(pg=>({pg,...(s.pageA[pg.id]||{sales:0,profit:0,n:0})})),['الصفحة','فواتير','مبيعات','ربح','مصاريفها','الصافي بعد المصاريف'],x=>{const ex=s.exp.filter(e=>e.page===x.pg.id).reduce((a,e)=>a+e.amount,0);return [pgTag(x.pg.id),x.n,fmt(x.sales),fmt(x.profit),ex?fmt(ex):'—',`<b style="color:${x.profit-ex<0?'var(--bad)':'var(--ok)'}">${fmt(x.profit-ex)}</b>`]})}${(()=>{const g=s.exp.filter(e=>!e.page).reduce((a,e)=>a+e.amount,0);return g?`<p class="hint" style="margin:8px 0 0">مصاريف عامة مش على صفحة: ${fmt(g)} ج (بتتخصم من صافي الربح الكلي بس).</p>`:''})()}</div>
   <div class="panel"><h3>ربح العملاء بالتكلفة الحقيقية (زيت + فارغ)</h3><p class="hint">مرتبين بالربح. الهامش الأحمر = أقل من 15%: العميل ده بياخد تركيز عالي أو سعر قليل. (${custs.length} عميل في الفترة)</p>
    ${rpTable(custs.slice(0,40),['العميل','الصفحة','فواتير','قطع','مبيعات','ربح','هامش','متوسط التركيز'],x=>[`${esc(x.c.name)}${x.unk?' <span class="chip warn" title="فيه أصناف من غير تكلفة">ناقص تكلفة</span>':''}`,pgTag(x.c.page),x.n.size,fmt(x.pcs),fmt(x.sales),`<b>${fmt(x.profit)}</b>`,`<span class="chip ${x.m<15?'bad':x.m<30?'warn':'ok'}">${Math.round(x.m)}%</span>`,x.gq?fmtG(x.g/x.gq)+' جم':'—'])}</div>
  </div>
  <div class="panel"><div class="row" style="justify-content:space-between"><h3 style="margin:0">ملخص سنة ${rpYear} شهر بشهر</h3><select id="rpYear">${yearsList().map(y=>`<option ${y===rpYear?'selected':''}>${y}</option>`).join('')}</select></div>
   ${(()=>{const rows=MONTHS.map((n,i)=>{const m=`${rpYear}-${String(i+1).padStart(2,'0')}`;const [f,t]=periodRange(m);const x=stats(f,t);return {m,n,x}});const T=rows.reduce((a,r)=>({sales:a.sales+r.x.sales,gross:a.gross+r.x.gross,exp:a.exp+r.x.expT,net:a.net+r.x.net,n:a.n+r.x.inv.length,pcs:a.pcs+r.x.pcs}),{sales:0,gross:0,exp:0,net:0,n:0,pcs:0});const cur=today().slice(0,7);
    return `<div class="tbl" style="margin-top:10px"><table><thead><tr><th>الشهر</th><th class="n">فواتير</th><th class="n">قطع</th><th class="n">صافي المبيعات</th><th class="n">مجمل الربح</th><th class="n">المصاريف</th><th class="n">صافي الربح</th></tr></thead><tbody>
    ${rows.map(r=>`<tr class="${r.m>cur&&!r.x.inv.length?'future':'click'}" ${r.m>cur&&!r.x.inv.length?'':`data-x="rpMonth" data-id="${r.m}"`} style="${r.m===rpPer?'background:var(--accent-soft)':''}"><td><b>${r.n}</b></td><td class="n">${r.x.inv.length||''}</td><td class="n">${r.x.pcs?fmt(r.x.pcs):''}</td><td class="n">${r.x.sales?fmt(r.x.sales):''}</td><td class="n">${r.x.gross?fmt(r.x.gross):''}</td><td class="n">${r.x.expT?fmt(r.x.expT):''}</td><td class="n"><b style="color:${r.x.net<0?'var(--bad)':'inherit'}">${r.x.net?fmt(r.x.net):''}</b></td></tr>`).join('')}
    <tr style="background:var(--surface2)"><td><b>إجمالي السنة</b></td><td class="n"><b>${T.n}</b></td><td class="n"><b>${fmt(T.pcs)}</b></td><td class="n"><b>${fmt(T.sales)}</b></td><td class="n"><b>${fmt(T.gross)}</b></td><td class="n"><b>${fmt(T.exp)}</b></td><td class="n"><b>${fmt(T.net)}</b></td></tr></tbody></table></div><p class="hint" style="margin:6px 0 0">اضغط على أي شهر عشان تشوف تفاصيله فوق.</p>`})()}
  </div>
  <div class="panel"><h3>المصاريف (${periodLabel(rpPer)})</h3>
   ${expForm()}
   ${s.exp.length?`<div class="tbl" style="margin-top:10px"><table><thead><tr><th>التاريخ</th><th>البند</th><th>الصفحة</th><th>ملاحظة</th><th class="n">المبلغ</th><th></th></tr></thead><tbody>${s.exp.sort((a,b)=>b.date.localeCompare(a.date)).map(e=>`<tr><td class="num">${dshow(e.date)}</td><td>${esc(e.category)}</td><td>${e.page?pgTag(e.page):'<span class="sub">الكل</span>'}</td><td class="sub">${esc(e.note)}</td><td class="n">${fmt(e.amount)}</td><td><button class="btn sm ghost" data-x="exVoid" data-id="${e.id}" aria-label="إلغاء">✕</button></td></tr>`).join('')}</tbody></table></div>`:'<p class="hint">مفيش مصاريف في الفترة دي.</p>'}
   ${s.exp.length?`<div class="row" style="margin-top:8px;gap:6px">${catList().map(c=>{const t=s.exp.filter(e=>e.category===c).reduce((a,e)=>a+e.amount,0);return t?`<span class="chip">${c}: ${fmt(t)}</span>`:''}).join('')}</div>`:''}
  </div>`;
}
function rpTable(rows,heads,cells){if(!rows.length)return '<p class="hint">مفيش بيانات في الفترة دي.</p>';return `<div class="tbl" style="border:0"><table><thead><tr>${heads.map((h,i)=>`<th class="${i?'n':''}">${h}</th>`).join('')}</tr></thead><tbody>${rows.map(x=>`<tr>${cells(x).map((c,i)=>`<td class="${i?'n':''}">${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`}
function weekText(){const s=stats(weekStart(),today());const best=Object.values(s.pageA);const bp=PAGES.map(p=>({p,v:(s.pageA[p.id]||{}).sales||0})).sort((a,b)=>b.v-a.v)[0];
  const ro=reorderList().slice(0,5);const owed=S.customers.map(custBal).filter(b=>b>0).reduce((a,b)=>a+b,0);
  return `📊 ملخص الأسبوع (${dshow(weekStart())} – ${dshow(today())})\n\nالمبيعات: ${fmt(s.sales)} ج\nالفواتير: ${s.inv.length} · القطع: ${fmt(s.pcs)}\nمجمل الربح: ${fmt(s.gross)} ج\nالمصاريف: ${fmt(s.expT)} ج\nصافي الربح: ${fmt(s.net)} ج\n`+(bp&&bp.v?`أحسن صفحة: ${bp.p.short} (${fmt(bp.v)} ج)\n`:'')+`فلوس عند العملاء: ${fmt(owed)} ج`+(ro.length?`\n\n⚠️ أصناف محتاجة تتطلب:\n`+ro.map(x=>`• ${x.p.name} (باقي ${Math.max(0,x.p.stock)}، اطلب ${x.need})`).join('\n'):'')}
