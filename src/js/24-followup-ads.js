/* ---------- FOLLOW-UP (عملاء غابوا) ---------- */
let fuAll=false,fuPg='';
function fuList(){
  const MP=myPage();const by={};S.invoices.forEach(i=>{if(i.custId)(by[i.custId]??=[]).push(i)});
  const recent=new Set((S.followups||[]).filter(f=>ageD(String(f.created_at).slice(0,10))<7).map(f=>f.customer_id));
  return S.customers.filter(c=>(!MP||c.page===MP)&&(MP||!fuPg||c.page===fuPg)).map(c=>{const iv=(by[c.id]||[]).sort((a,b)=>a.date.localeCompare(b.date));if(!iv.length)return null;
    const last=iv[iv.length-1],ago=ageD(last.date),n=iv.length;const avg=n>1?Math.round((new Date(last.date)-new Date(iv[0].date))/864e5/(n-1)):null;
    let why=null;if(n>1&&avg>0&&ago>=10&&ago>Math.max(avg*1.5,avg+5))why='late';else if(n===1&&ago>=30)why='once';
    if(!why)return null;const tot=iv.reduce((a,i)=>a+invNet(i),0);const fu=(S.followups||[]).filter(f=>f.customer_id===c.id).sort((a,b)=>b.created_at.localeCompare(a.created_at))[0];
    return {c,iv,last,ago,n,avg,why,tot,fu,hidden:recent.has(c.id)}}).filter(Boolean).filter(x=>fuAll||!x.hidden).sort((a,b)=>b.tot-a.tot);
}
/* ---------- "customers to contact today": the system picks who and why, and writes the message; the user sends it ---------- */
const CALLK={ready:['✅ أوردره جاهز','ok'],tier:['💰 قرّب من سعر أقل','acc'],late:['⏰ غاب عن عادته','warn'],fresh:['✨ أصناف ماجربهاش','']};
function callMsg(k,x){const c=x.c,pg=PG[c.page]?.name||'',hi=`أهلاً ${c.name} 👋\nمعاك ${pg}.`;
  const pr=pid=>fmt(priceFor(S,c.page,c,pid).price);
  if(k==='ready')return `${hi}\nأوردرك رقم ${x.no} جاهز ✅ (${fmt(x.pcs)} قطعة)\n\nتحب نشحنه إمتى؟ ولو فيه أي تعديل في العنوان عرّفنا 🙏`;
  if(k==='tier')return `${hi}\nآخر طلب ليك كان ${fmt(x.pcs)} قطعة.\nلو طلبك الجاي وصل ${fmt(x.need)} قطعة (يعني ${fmt(x.need-x.pcs)} قطعة زيادة بس)، سعر القطعة بينزل في أغلب الأصناف 💰\nوالعدد بيتحسب على إجمالي الفاتورة، يعني تشكّل من أي أصناف.\n\nتحب أبعتلك قايمة أسعار الكمية دي؟`;
  if(k==='fresh')return `${hi}\nفيه أصناف ماشية كويس جداً عندنا الفترة دي ولسه مجربتهاش:\n`+x.items.map(p=>`• ${p.name} — ${pr(p.id)} ج`).join('\n')+`\n\nتحب نضيفلك منهم على طلبك الجاي؟ ولو عايز تجرب كمية صغيرة الأول مفيش مشكلة 🙏`;
  const ls=x.last.lines.filter(l=>l.pid).slice(0,6);
  return `${hi}\nبقالنا فترة مسمعناش منك وحبينا نطمن عليك.\nآخر طلب ليك كان:\n`+ls.map(l=>`• ${l.name} × ${l.qty} — النهارده بـ ${pr(l.pid)} ج`).join('\n')+`\n\nتحب نجهزلك نفس الطلب أو نغيّر فيه؟ ابعتلنا "تمام" ونبدأ على طول 🙏`}
function todayCalls(){try{const MP=myPage();if(!MP)return [];
  const fuAge={};(S.followups||[]).forEach(f=>{const a=ageD(String(f.created_at).slice(0,10));if(fuAge[f.customer_id]==null||a<fuAge[f.customer_id])fuAge[f.customer_id]=a});
  const by={};S.invoices.forEach(i=>{if(i.custId&&i.page===MP)(by[i.custId]??=[]).push(i)});
  const out=[],used=new Set(),add=(k,c,o)=>{if(used.has(c.id))return;used.add(c.id);const x={k,c,...o};x.msg=callMsg(k,x);out.push(x)};
  // 1) finished orders that were not handed over yet
  (S.queue||[]).filter(i=>!i.done&&i.page===MP&&invPct(i).pct>=100).forEach(i=>{const inv=S.invoices.find(v=>v.id===i.id),c=inv&&inv.custId&&cust(inv.custId);if(!c||(fuAge[c.id]!=null&&fuAge[c.id]<1))return;add('ready',c,{no:i.no,pcs:invPct(i).t,sub:`${i.no} · ${fmt(invPct(i).t)} قطعة`})});
  // 2) late customers; if their last order was close to the next tier, lead with that instead
  const T=S.tiers||[];
  fuList().forEach(x=>{const pcs=invPcs(x.last),t=tierOf(pcs),nx=t&&T.find(y=>y.no===t.no+1),vip=x.c.type==='vip'&&Object.keys(x.c.special||{}).length>0;
    if(nx&&!vip&&pcs>=12&&pcs>=nx.min_qty*.6)add('tier',x.c,{pcs,need:nx.min_qty,sub:`آخر طلب ${fmt(pcs)} قطعة من ${x.ago} يوم · فاضل ${fmt(nx.min_qty-pcs)} للسعر الأقل`});
    else add('late',x.c,{last:x.last,sub:`آخر طلب من ${x.ago} يوم${x.avg?` · عادته كل ${x.avg} يوم`:''}`})});
  // 3) active customers who never tried the page's best sellers (at most 3 a day)
  const from=ld(new Date(Date.now()-90*864e5)),sold={};S.invoices.forEach(i=>{if(i.page!==MP||i.date<from)return;i.lines.forEach(l=>{if(l.pid)sold[l.pid]=(sold[l.pid]||0)+l.qty})});
  const best=Object.entries(sold).sort((a,b)=>b[1]-a[1]).map(([id])=>prod(id)).filter(p=>p&&p.inPl!==false&&(p.prices[MP]??p.prices.ol)!=null).slice(0,25);
  let n=0;S.customers.filter(c=>c.page===MP&&by[c.id]&&!used.has(c.id)&&!(fuAge[c.id]<7)).map(c=>{const iv=by[c.id],last=iv.slice().sort((a,b)=>b.date.localeCompare(a.date))[0];return {c,ago:ageD(last.date),tot:iv.reduce((a,i)=>a+invPcs(i),0),had:new Set(iv.flatMap(i=>i.lines.map(l=>l.pid)))}})
    .filter(x=>x.ago>=7).sort((a,b)=>b.tot-a.tot).forEach(x=>{if(n>=3)return;const items=best.filter(p=>!x.had.has(p.id)).slice(0,3);if(items.length<3)return;n++;add('fresh',x.c,{items,sub:`آخر طلب من ${x.ago} يوم · ${items.map(p=>p.name).join('، ')}`})});
  const ord={ready:0,tier:1,late:2,fresh:3};return out.sort((a,b)=>ord[a.k]-ord[b.k]).slice(0,8)}catch(e){return []}}
function callsPanel(){const L=todayCalls();if(!L.length)return '';
  return `<div class="panel" style="border-inline-start:4px solid var(--accent)"><h3 style="margin:0">📲 عملاء تكلمهم النهارده <span class="cnt">${L.length}</span></h3><p class="hint" style="margin:6px 0 4px">الرسالة جاهزة لكل عميل. دوس "ابعت" تتفتح في واتساب، راجعها وعدّل اللي تحبه قبل ما تبعتها.</p>
   ${L.map(x=>{const wa=(n=>n.length>=11?n:'')(waNum(x.c.phone));return `<div class="tcr"><div class="tch"><div><b>${esc(x.c.name)}</b> <span class="chip ${CALLK[x.k][1]}">${CALLK[x.k][0]}</span><div class="sub">${esc(x.sub||'')}</div></div>
     <div class="row" style="gap:4px;flex-wrap:nowrap">${wa?`<a class="btn sm pri" target="_blank" rel="noopener" href="https://wa.me/${wa}?text=${encodeURIComponent(x.msg)}">📲 ابعت</a>`:'<span class="sub">مفيش رقم</span>'}<button class="btn sm" data-x="fuDone" data-id="${x.c.id}">✓ اتواصلت</button></div></div>
     <details><summary>شوف الرسالة</summary><div class="tcm">${esc(x.msg)}</div></details></div>`}).join('')}</div>`}
function fuMsg(x){const ls=x.last.lines.slice(0,6);const pg=PG[x.c.page]?.name||'';
  return `أهلاً ${x.c.name} 👋 وحشتنا!\nده ${pg}. آخر طلب ليك كان:\n`+ls.map(l=>`• ${l.name} × ${l.qty} — النهارده بـ ${fmt(priceFor(S,x.c.page,x.c,l.pid).price)} ج`).join('\n')+`\n\nتحب نجهزلك نفس الطلب؟ ابعتلنا "تمام" ونبدأ على طول 🙏`}
let wkaAll=false;
function weakAlert(){
  if(role!=='owner'||!can('profit'))return '';const m=today().slice(0,7),M={};
  S.invoices.forEach(i=>{if(!i.date.startsWith(m))return;i.lines.forEach(l=>{if(!l.pid||l.cost==null)return;const x=(M[l.pid]??={pid:l.pid,q:0,pf:0,s:0});x.q+=l.qty;x.pf+=l.qty*(l.price-l.cost);x.s+=l.qty*l.price})});
  const L=Object.values(M).filter(x=>x.q>=10&&x.pf/x.q<25).map(x=>({...x,ppp:x.pf/x.q,gap:x.q*(PF_T-x.pf/x.q)})).sort((a,b)=>b.gap-a.gap);
  if(!L.length)return '';const sh=wkaAll?L:L.slice(0,4);
  return `<div class="panel wkal"><div class="row" style="justify-content:space-between"><h3 style="margin:0">📉 أصناف ربحها ضعيف الشهر ده (${L.length})</h3></div>
   <p class="hint" style="margin:4px 0 6px">ربح القطعة أقل من 25 ج. الهدف ${PF_T} ج.</p>
   ${sh.map(x=>{const p=prod(x.pid)||{};return `<div class="wkline"><span><b>${esc(p.name||'')}</b> <small class="sub">${x.q} قطعة</small><br><small>${x.ppp<0?'خسارة في القطعة':'ربح القطعة'} <b style="color:var(--${x.ppp<0?'bad':'warn'})">${fmt(Math.abs(Math.round(x.ppp)))} ج</b> · فاضل للهدف <b>${fmt(Math.round(PF_T-x.ppp))} ج</b></small></span><button class="btn sm" data-x="wkaGo" data-id="${p.id}">عدّل السعر</button></div>`}).join('')}
   ${L.length>4?`<button class="btn sm ghost" data-x="wkaAll" style="margin-top:6px">${wkaAll?'أقل':`عرض الكل (${L.length})`}</button>`:''}</div>`}
function fuAlert(){
  if(!can('customers'))return '';const sv=fuPg,sa=fuAll;fuPg='';fuAll=false;let L;try{L=fuList().filter(x=>x.why==='late')}finally{fuPg=sv;fuAll=sa}
  if(!L.length)return '';const MP=myPage();
  return `<div class="panel fual"><div class="row" style="justify-content:space-between"><h3 style="margin:0">⏰ عملاء متأخرين عن عادتهم (${L.length})</h3><button class="btn sm ghost" data-tab="follow">عرض الكل ←</button></div>
  ${L.slice(0,3).map(x=>{const wa=(n=>n.length>=11?n:'')(waNum(x.c.phone));return `<div class="fuline"><span><b>${esc(x.c.name)}</b> ${MP?'':pgTag(x.c.page)} <span class="sub">متأخر ${x.ago-x.avg} يوم · عادته كل ${x.avg} يوم · اشترى بـ ${fmt(x.tot)} ج</span></span><span class="row" style="gap:4px;flex-wrap:nowrap">${wa?`<a class="btn sm pri" target="_blank" rel="noopener" href="https://wa.me/${wa}?text=${encodeURIComponent(fuMsg(x))}" data-fuwa="${x.c.id}">📲 كلّمه</a>`:''}<button class="btn sm" data-x="fuDone" data-id="${x.c.id}">✓ اتواصلت</button></span></div>`}).join('')}</div>`;
}
function vFollow(){
  const MP=myPage();const L=fuList();const late=L.filter(x=>x.why==='late'),once=L.filter(x=>x.why==='once');
  const k=(t,v,sub,c)=>`<div class="panel kpi"><small>${t}</small><b class="num" ${c?`style="color:${c}"`:''}>${v}</b><span>${sub||''}</span></div>`;
  const row=x=>{const wa=(n=>n.length>=11?n:'')(waNum(x.c.phone));return `<tr><td><b>${esc(x.c.name)}</b> ${MP?'':pgTag(x.c.page)}<div class="sub">${x.last.lines.slice(0,3).map(l=>esc(l.name)+' × '+l.qty).join('، ')}${x.last.lines.length>3?' …':''}</div>${x.fu?`<div class="sub" style="color:var(--ok)">✓ اتواصل معاه ${ageD(String(x.fu.created_at).slice(0,10))} يوم فاتوا${x.fu.note?' · '+esc(x.fu.note):''}</div>`:''}</td>
    <td class="n">${x.why==='late'?`كل <b>${x.avg}</b> يوم`:'<span class="chip">مرة واحدة</span>'}</td><td class="n"><span class="chip ${x.ago>=60?'bad':'warn'}">${x.ago} يوم</span></td><td class="n hide-sm">${fmt(x.tot)}<div class="sub">${x.n} طلب</div></td>
    <td><div class="row" style="gap:4px;flex-wrap:nowrap">${wa?`<a class="btn sm pri" target="_blank" rel="noopener" href="https://wa.me/${wa}?text=${encodeURIComponent(fuMsg(x))}" data-fuwa="${x.c.id}">📲 كلّمه</a>`:'<span class="sub">مفيش رقم</span>'}<button class="btn sm" data-x="fuDone" data-id="${x.c.id}">✓ اتواصلت</button></div></td></tr>`};
  const tbl=(t,arr,h)=>arr.length?`<div class="panel"><h3>${t} (${arr.length})</h3><p class="hint">${h}</p><div class="tbl"><table><thead><tr><th>العميل</th><th class="n">عادته</th><th class="n">آخر طلب من</th><th class="n hide-sm">اشترى بـ</th><th></th></tr></thead><tbody>${arr.map(row).join('')}</tbody></table></div></div>`:'';
  return `<div class="row" style="justify-content:space-between"><h2>🔁 عملاء غابوا</h2><div class="row">${MP?'':`<select id="fuPg"><option value="">كل الصفحات</option>${PAGES.map(p=>`<option value="${p.id}" ${fuPg===p.id?'selected':''}>${p.short}</option>`).join('')}</select>`}<label class="row" style="gap:4px"><input type="checkbox" id="fuAll" ${fuAll?'checked':''}> اعرض اللي اتكلموا</label></div></div>
  <div class="grid g4">${k('متأخرين عن عادتهم',late.length,'عميل',late.length?'var(--warn)':'')}${k('اشتروا مرة ومرجعوش',once.length,'عميل')}${k('مشترياتهم قبل كده',fmt(L.reduce((a,x)=>a+x.tot,0))+' ج','الفلوس اللي ممكن ترجع')}${k('اتكلموا الأسبوع ده',new Set((S.followups||[]).filter(f=>ageD(String(f.created_at).slice(0,10))<7).map(f=>f.customer_id)).size,'عميل','var(--ok)')}</div>
  <p class="hint" style="margin:0">السيستم بيحسب كل عميل بيطلب كل قد إيه، ويطلّعلك اللي اتأخر عن عادته. "📲 كلّمه" بتفتح واتساب برسالة فيها آخر طلب ليه بأسعار النهارده. بعد ما تكلمه دوس "✓ اتواصلت" فيختفي أسبوع.</p>
  ${tbl('⏰ متأخرين عن عادتهم',late,'العميل ده كان بيطلب بانتظام واتأخر. دول أسهل مبيعات ترجعلك.')}
  ${tbl('👋 اشتروا مرة ومرجعوش',once,'جربوك مرة من أكتر من شهر. رسالة حلوة ممكن تحولهم لعملاء دايمين.')}
  ${!L.length?'<div class="panel empty">كل عملاءك ماشيين على عادتهم 👌</div>':''}`;
}
/* ---------- ADS (الإعلانات لكل صفحة) ---------- */
let adsPer='';
function vAds(){
  if(!adsPer)adsPer=today().slice(0,7);
  const [f,t]=adsPer==='w'?[ld(new Date(Date.now()-6*864e5)),today()]:periodRange(adsPer);
  const s=stats(f,t);const ads=S.expenses.filter(e=>!e.void&&e.category==='إعلانات'&&e.date>=f&&e.date<=t);
  const sp={};ads.forEach(e=>{const k=e.page||'_';sp[k]=(sp[k]||0)+e.amount});
  const rows=PAGES.map(pg=>{const a=s.pageA[pg.id]||{sales:0,profit:0,n:0};const spend=sp[pg.id]||0;return {pg,n:a.n,sales:a.sales,profit:a.profit,spend,roas:spend?a.sales/spend:null,cpo:spend&&a.n?spend/a.n:null,net:a.profit-spend}});
  const T={n:rows.reduce((a,r)=>a+r.n,0),sales:rows.reduce((a,r)=>a+r.sales,0),profit:rows.reduce((a,r)=>a+r.profit,0),spend:Object.values(sp).reduce((a,v)=>a+v,0)};
  const k=(t,v,sub,c)=>`<div class="panel kpi"><small>${t}</small><b class="num" ${c?`style="color:${c}"`:''}>${v}</b><span>${sub||''}</span></div>`;
  const mopts=(()=>{const o=[`<option value="w" ${adsPer==='w'?'selected':''}>آخر 7 أيام</option>`];const d=new Date();for(let i=0;i<12;i++){const x=new Date(d.getFullYear(),d.getMonth()-i,1);const ym=x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0');o.push(`<option value="${ym}" ${adsPer===ym?'selected':''}>${monthName(ym)}</option>`)}return o.join('')})();
  return `<div class="row" style="justify-content:space-between"><h2>📣 الإعلانات</h2><select id="adsPer">${mopts}</select></div>
  <div class="grid g4">${k('صرف الإعلانات',fmt(T.spend)+' ج',`${ads.length} مرة`)}${k('ROAS',T.spend?(T.sales/T.spend).toFixed(1)+'x':'—','المبيعات ÷ الإعلانات',T.spend&&T.sales/T.spend<3?'var(--bad)':'var(--ok)')}${k('تكلفة الأوردر',T.spend&&T.n?fmt(Math.round(T.spend/T.n))+' ج':'—',`${T.n} فاتورة`)}${k('صافي بعد الإعلانات',fmt(Math.round(T.profit-T.spend))+' ج','الربح − الإعلانات',T.profit-T.spend<0?'var(--bad)':'var(--ok)')}</div>
  <div class="panel"><h3>سجّل صرف إعلانات</h3><div class="row"><select id="adP">${PAGES.map(p=>`<option value="${p.id}">${p.short}</option>`).join('')}<option value="">عام (كل الصفحات)</option></select><input type="date" id="adD" value="${today()}"><input type="number" id="adA" min="0" placeholder="المبلغ" style="width:120px"><select id="adM">${Object.entries(METHODS).map(([k2,v])=>`<option value="${k2}" ${k2==='bank'?'selected':''}>${v}</option>`).join('')}</select><input type="text" id="adN" placeholder="ميتا / تيك توك…" style="width:140px"><button class="btn pri" data-x="adsAdd">سجّل</button></div>
   <p class="hint">بيتسجل كمصروف "إعلانات" على الصفحة، فبيتخصم من الخزنة وبيدخل في صافي الربح لوحده. سجّل كل يوم أو كل أسبوع من مدير الإعلانات.</p></div>
  <div class="panel"><h3>كل صفحة جابت إيه</h3><div class="tbl"><table><thead><tr><th>الصفحة</th><th class="n">فواتير</th><th class="n">مبيعات</th><th class="n">ربح قبل الإعلانات</th><th class="n">الإعلانات</th><th class="n">ROAS</th><th class="n">تكلفة الأوردر</th><th class="n">الصافي</th></tr></thead><tbody>
   ${rows.map(r=>`<tr><td>${pgTag(r.pg.id)}</td><td class="n">${r.n}</td><td class="n">${fmt(r.sales)}</td><td class="n">${fmt(Math.round(r.profit))}</td><td class="n">${r.spend?fmt(r.spend):'—'}</td><td class="n">${r.roas==null?'—':`<span class="chip ${r.roas<3?'bad':r.roas<5?'warn':'ok'}">${r.roas.toFixed(1)}x</span>`}</td><td class="n">${r.cpo==null?'—':fmt(Math.round(r.cpo))}</td><td class="n"><b style="color:${r.net<0?'var(--bad)':'var(--ok)'}">${fmt(Math.round(r.net))}</b></td></tr>`).join('')}
   ${sp._?`<tr><td><span class="sub">إعلانات عامة</span></td><td></td><td></td><td></td><td class="n">${fmt(sp._)}</td><td></td><td></td><td class="n"><b style="color:var(--bad)">−${fmt(sp._)}</b></td></tr>`:''}
   </tbody></table></div><p class="hint">ROAS أقل من 3x أحمر (غالبًا خسران بعد التكلفة)، من 3 لـ 5 أصفر، فوق 5 أخضر. الربح محسوب بالتكلفة الحقيقية (زيت + فارغ) للأصناف اللي ليها تكلفة.</p></div>
  ${ads.length?`<details class="panel"><summary><b>سجل الصرف (${ads.length})</b></summary><div class="tbl" style="margin-top:8px"><table><tbody>${[...ads].sort((a,b)=>b.date.localeCompare(a.date)).map(e=>`<tr><td class="num">${dshow(e.date)}</td><td>${e.page?pgTag(e.page):'<span class="sub">عام</span>'}</td><td class="n">${fmt(e.amount)}</td><td class="sub">${esc(e.note||'')}</td><td><button class="btn sm ghost" data-x="adsVoid" data-id="${e.id}">إلغاء</button></td></tr>`).join('')}</tbody></table></div></details>`:''}`;
}