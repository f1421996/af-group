/* ---------- TEAM & ACTIVITY (owner) ---------- */
let teamP='month',tU='',tT='',cmpLine=null;
const inTP=ts=>{if(!ts)return false;const d=new Date(ts),n=new Date();if(teamP.startsWith('m:')){const lc=new Date(d.getTime()-d.getTimezoneOffset()*6e4).toISOString().slice(0,7);return lc===teamP.slice(2)}if(teamP==='today')return d.toDateString()===n.toDateString();if(teamP==='week')return n-d<7*864e5;return d.getMonth()===n.getMonth()&&d.getFullYear()===n.getFullYear()};
const uName=id=>(S.profiles||{})[id]?.name||'—';
const ACT_T={inv:'الفواتير',pay:'الفلوس',price:'الأسعار والتكاليف',stock:'المخزن والتصنيع',cust:'العملاء',other:'تاني'};
function actType(a){const x=a.action;if(/^invoice|^fulfilled|^unfulfilled|^returns/.test(x))return 'inv';if(/^payments|^expenses|^cash_moves|^recurring/.test(x))return 'pay';if(/^product_prices|^product_costs|^customer_prices|^material_costs|conc_set/.test(x))return 'price';if(/^line_|^override|oil_|^purchases|^products|complaint/.test(x))return 'stock';if(/^customers|^order/.test(x))return 'cust';return 'other'}
function actText(a){const d=a.detail||{},n=d.new||{},o=d.old||{},pn=id=>prod(id)?.name||'صنف',pg=id=>PG[id]?.short||id||'';
  switch(a.action){
  case 'invoice_create':return `عمل فاتورة <b dir="ltr">${esc(d.no||'')}</b>`;
  case 'invoice_edit':return `عدّل فاتورة <b dir="ltr">${esc(d.no||'')}</b>`;
  case 'invoice_cancel':return `لغى فاتورة <b dir="ltr">${esc(d.no||'')}</b>${d.reason?` · ${esc(d.reason)}`:''}`;
  case 'invoice_restore':return 'رجّع فاتورة ملغية';
  case 'fulfilled':return `أكّد تجهيز فاتورة <b dir="ltr">${esc(d.no||'')}</b>`;
  case 'unfulfilled':return `رجّع فاتورة <b dir="ltr">${esc(d.no||'')}</b> للتجهيز`;
  case 'override_request':return `🔓 طلب سماح: ${esc((d.items||[]).join('، '))}`;
  case 'override_ok':return `🔓 سماح لـ ${esc(d.by||'')} في <b dir="ltr">${esc(d.no||'')}</b>: ${esc(d.item||'')} × ${esc(d.qty??'')} <small class="sub">(${esc(d.why||'')})</small>`;
  case 'override_no':return `✕ رفض سماح لـ ${esc(d.by||'')} في <b dir="ltr">${esc(d.no||'')}</b>: ${esc(d.item||'')} × ${esc(d.qty??'')}`;
  case 'line_blocked_short':return `⛔ اتمنع تعليم <b>${esc(d.item||'')}</b> × ${esc(d.qty??'')}: ${esc(d.why||'')}`;
  case 'line_check':return `جهّز في <b dir="ltr">${esc(d.no||'')}</b>: ${esc((d.items||[]).join('، '))}`;
  case 'line_uncheck':return `لغى صح في <b dir="ltr">${esc(d.no||'')}</b>: ${esc((d.items||[]).join('، '))}`;
  case 'suppliers.insert':return `ضاف مورد ${esc(n.name||'')}`;
  case 'supplier_moves.insert':return `${n.kind==='buy'?'شرا من مورد':'دفعة لمورد'} ${fmt(n.amount)} ج${n.note?' · '+esc(n.note):''}`;
  case 'supplier_moves.update':return n.void&&!o.void?`لغى حركة مورد ${fmt(n.amount)} ج`:'عدّل حركة مورد';
  case 'customer_followups.insert':return 'اتواصل مع عميل غايب';
  case 'line_grams':return `حط تركيز ${esc(d.item||'')} في <b dir="ltr">${esc(d.no||'')}</b>: ${d.old!=null?fmtG(d.old)+' ← ':''}<b>${fmtG(d.grams)} جم</b>`;
  case 'complaint':return `سجّل شكوى على ${esc(d.item||'')} في <b dir="ltr">${esc(d.no||'')}</b>${d.worker?` (جهّزه ${esc(d.worker)})`:''}`;
  case 'oil_purchase':return `اشترى ${kgS(d.qty)} زيت ${esc(d.product||'')}${d.total!=null?` بـ ${fmt(d.total)} ج`:''}`;
  case 'oil_count':return `جرد زيت ${esc(d.product||'')}: ${kgS(d.qty)}`;
  case 'conc_set':return `غيّر التركيز المعتاد لـ ${esc(d.product||'')} إلى ${fmtG(d.grams)} جم`;
  case 'user_create':return 'عمل مستخدم جديد';
  case 'payments.insert':return `سجّل دفعة ${fmt(n.amount)} ج (${METHODS[n.method]||n.method||''})`;
  case 'payments.update':return n.void&&!o.void?`لغى دفعة ${fmt(n.amount)} ج`:`عدّل دفعة ${fmt(n.amount)} ج`;
  case 'expenses.insert':return `سجّل مصروف ${fmt(n.amount)} ج · ${esc(n.category||'')}${n.note?` (${esc(n.note)})`:''}`;
  case 'expenses.update':return n.void&&!o.void?`لغى مصروف ${fmt(n.amount)} ج`:`عدّل مصروف ${fmt(n.amount)} ج`;
  case 'cash_moves.insert':return `حركة خزنة ${fmt(n.amount)} ج${n.note?` · ${esc(n.note)}`:''}`;
  case 'product_prices.insert':case 'product_prices.update':return `سعر ${esc(pn(n.product_id))} في ${pg(n.page_id)}: ${o.price!=null?fmt(o.price)+' ← ':''}<b>${fmt(n.price)}</b>`;
  case 'product_prices.delete':return `شال سعر ${esc(pn(o.product_id))} من ${pg(o.page_id)}`;
  case 'product_costs.insert':case 'product_costs.update':return `سعر فارغ ${esc(pn(n.product_id))}: ${o.cost!=null?fmt(o.cost)+' ← ':''}<b>${n.cost!=null?fmt(n.cost):'—'}</b>`;
  case 'material_costs.update':return `سعر جرام ${esc(matName(n.material_id))}: ${o.cost!=null?o.cost+' ← ':''}<b>${n.cost??'—'}</b>`;
  case 'products.insert':return `ضاف صنف ${esc(n.name||'')}`;
  case 'products.update':return `عدّل صنف ${esc(n.name||'')}${n.track!==o.track?(n.track?' (بقى بيتخصم من المخزن)':' (بقى بالطلب)'):''}`;
  case 'customers.insert':return `ضاف عميل ${esc(n.name||'')} · ${pg(n.page_id)}`;
  case 'customers.update':return n.deleted_at&&!o.deleted_at?`مسح عميل ${esc(n.name||'')}`:`عدّل بيانات عميل ${esc(n.name||'')}`;
  case 'customer_prices.insert':case 'customer_prices.update':return `سعر خاص لعميل · ${esc(pn(n.product_id))}: <b>${fmt(n.price)}</b>`;
  case 'customer_prices.delete':return `شال سعر خاص · ${esc(pn(o.product_id))}`;
  case 'purchases.insert':return `سجّل شراء ${n.qty} ${esc(pn(n.product_id))}${n.cost!=null?` بـ ${fmt(n.cost)} للقطعة`:''}`;
  case 'orders.update':return n.status!==o.status?`غيّر حالة أوردر إلى ${({done:'اتعمله فاتورة',rejected:'مرفوض',new:'جديد'})[n.status]||n.status}`:'عدّل أوردر';
  case 'returns.insert':return 'سجّل مرتجع';
  case 'profiles.update':return `عدّل مستخدم ${esc(n.name||'')}${n.active!==o.active?(n.active?' (فعّله)':' (وقفه)'):''}`;
  case 'order_links.insert':return 'عمل لينك أوردر جديد';
  case 'recurring_expenses.insert':return `ضاف مصروف ثابت ${esc(n.name||'')}`;
  case 'work_assigned':return `وزّع الشغل على العمال: ${(d.workers||[]).map(w=>`${esc(w.name)} ${w.lines} صنف`).join(' · ')}${d.skipped?` · اتساب ${d.skipped}`:''}`;
  case 'work_declined':return `رجّع شغل كان متوزّع عليه: ${esc(d.items||'')}${d.note?` (${esc(d.note)})`:''}`;
  case 'work_unassigned':return `لغى توزيع: ${esc(d.items||'')}`;
  default:return esc(a.action)}
}
function vTeam(){return (role==='owner'?teamMsgPanel():'')+vTeam0()+(role==='owner'?'<div style="height:18px"></div>'+vUsers():'')}
function vTeam0(){
  const lines=S.invoices.flatMap(i=>i.lines.map(l=>({...l,inv:i})));
  const done=lines.filter(l=>l.ckAt&&inTP(l.ckAt));
  const oc=pid=>{const r=rcp(pid);return r&&r.oil?(S.mcost||{})[r.oil]:null};
  const W={};done.forEach(l=>{const w=(W[l.ckBy||'—']??={name:l.ckBy||'—',pcs:0,items:0,inv:new Set(),over:0,overV:0,days:new Set(),oil:0});w.pcs+=l.qty;w.items++;w.inv.add(l.inv.id);w.days.add(String(l.ckAt).slice(0,10));if(l.ga!=null)w.oil+=l.qty*l.ga;
    if(l.ga!=null&&l.grams!=null&&l.ga>l.grams){const g=l.qty*(l.ga-l.grams);w.over+=g;w.overV+=g*(oc(l.pid)||0)}});
  const cm=S.complaints||[];
  Object.values(W).forEach(w=>{w.cmp=cm.filter(c=>c.worker_name===w.name&&inTP(c.created_at)).length});
  cm.filter(c=>inTP(c.created_at)&&c.worker_name&&!W[c.worker_name]).forEach(c=>{W[c.worker_name]={name:c.worker_name,pcs:0,items:0,inv:new Set(),over:0,overV:0,days:new Set(),oil:0,cmp:cm.filter(x=>x.worker_name===c.worker_name&&inTP(x.created_at)).length}});
  const WL=Object.values(W).sort((a,b)=>b.pcs-a.pcs);
  // waste per product
  const P={};lines.filter(l=>l.mat&&l.ga!=null&&l.ckAt&&inTP(l.ckAt)).forEach(l=>{const x=(P[l.pid]??={pid:l.pid,name:l.name,need:0,act:0,cnt:0});x.need+=l.qty*(l.grams??l.ga);x.act+=l.qty*l.ga});
  const oil2p={};Object.entries(S.recipes||{}).forEach(([pid,r])=>{if(r.oil)oil2p[r.oil]=pid});
  (S.mlog||[]).filter(x=>+x.delta<0&&inTP(x.created_at)).forEach(x=>{const pid=oil2p[x.material_id];if(!pid)return;const pp=(P[pid]??={pid,name:prod(pid)?.name||matName(x.material_id),need:0,act:0,cnt:0});pp.cnt+=-x.delta});
  const PL=Object.values(P).map(x=>{const over=Math.max(0,x.act-x.need),tot=over+x.cnt;return {...x,over,tot,val:tot*(oc(x.pid)||0),pct:x.need?over/x.need*100:0}}).filter(x=>x.tot>0||x.need>0).sort((a,b)=>b.val-a.val||b.tot-a.tot);
  const TV=PL.reduce((a,x)=>a+x.val,0),TG=PL.reduce((a,x)=>a+x.tot,0),TN=PL.reduce((a,x)=>a+x.need,0),TA=PL.reduce((a,x)=>a+x.act,0);
  // activity
  const users=[...new Set((S.audit||[]).map(a=>a.user_id))];
  const AL=(S.audit||[]).filter(a=>(!tU||a.user_id===tU)&&(!tT||actType(a)===tT));
  const G=[];AL.forEach(a=>{const g=G[G.length-1];if(g&&g.user_id===a.user_id&&g.action===a.action&&!/^invoice|^line_|complaint/.test(a.action)&&Math.abs(new Date(g.at)-new Date(a.at))<3*60e3){g.n++}else G.push({...a,n:1})});
  const k=(t,v,sub,c)=>`<div class="panel kpi"><small>${t}</small><b class="num" ${c?`style="color:${c}"`:''}>${v}</b><span>${sub||''}</span></div>`;
  return `<div class="row" style="justify-content:space-between"><h2>الفريق والحركات</h2><div class="row"><select id="teamP"><option value="today" ${teamP==='today'?'selected':''}>النهارده</option><option value="week" ${teamP==='week'?'selected':''}>آخر 7 أيام</option><option value="month" ${teamP==='month'?'selected':''}>الشهر ده</option>${(()=>{const o=[];const d=new Date();for(let k=1;k<=12;k++){const x=new Date(d.getFullYear(),d.getMonth()-k,1);const ym=x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0');o.push(`<option value="m:${ym}" ${teamP==='m:'+ym?'selected':''}>${monthName(ym)}</option>`)}return o.join('')})()}</select><button class="btn sm" id="refresh">↻ تحديث</button></div></div>
  <div class="grid g4">${k('قطع اتجهزت',fmt(WL.reduce((a,w)=>a+w.pcs,0)),'في الفترة')}${k('هالك الزيت',fmt(Math.round(TV))+' ج',kgS(Math.round(TG)),TV?'var(--bad)':'')}${k('زيادة التعبئة',TN?fmtG((TA-TN)/TN*100)+'%':'—','فوق المطلوب',TA>TN?'var(--warn)':'')}${k('شكاوى',cm.filter(c=>inTP(c.created_at)).length,`${cm.filter(c=>!c.resolved).length} مفتوحة`,cm.some(c=>!c.resolved)?'var(--bad)':'')}</div>
  <div class="panel"><div class="row" style="justify-content:space-between"><h3 style="margin:0">الموظفين</h3>${WL.length?'<button class="btn sm" data-x="teamXL">⬇ Excel</button>':''}</div>${WL.length?`<div class="tbl"><table><thead><tr><th>الموظف</th><th class="n">قطع جهّزها</th><th class="n">أيام شغل</th><th class="n">متوسط اليوم</th><th class="n">زيت عبّاه</th><th class="n">أصناف</th><th class="n">فواتير</th><th class="n">زيادة تعبئة</th><th class="n">شكاوى</th></tr></thead><tbody>
   ${WL.map((w,ix)=>`<tr><td>${ix===0&&w.pcs?'🥇 ':''}<b>${esc(w.name)}</b></td><td class="n"><b>${fmt(w.pcs)}</b><div class="pgbar" style="max-width:120px;height:6px;margin-top:4px"><i style="width:${Math.round(w.pcs/(WL[0].pcs||1)*100)}%"></i></div></td><td class="n">${w.days.size}</td><td class="n">${w.days.size?Math.round(w.pcs/w.days.size):'—'}</td><td class="n">${w.oil?kgS(w.oil):'—'}</td><td class="n">${w.items}</td><td class="n">${w.inv.size}</td><td class="n">${w.over>=1?`${kgS(Math.round(w.over))}${w.overV>=1?` <span class="sub">(${fmt(Math.round(w.overV))} ج)</span>`:''}`:'—'}</td><td class="n">${w.cmp?`<span class="chip bad">${w.cmp}</span>`:'<span class="chip ok">0</span>'}</td></tr>`).join('')}</tbody></table></div>`:'<div class="empty">مفيش تجهيز متسجل في الفترة دي.</div>'}</div>
  <div class="panel"><h3>الهالك حسب الصنف</h3>${PL.length?`<div class="tbl"><table><thead><tr><th>الصنف</th><th class="n">المطلوب</th><th class="n">اتصرف</th><th class="n">زيادة تعبئة</th><th class="n">نقص جرد</th><th>قيمة الهالك</th></tr></thead><tbody>
   ${PL.map(x=>`<tr><td><b>${esc(x.name)}</b></td><td class="n">${kgS(x.need)}</td><td class="n">${kgS(x.act)}</td><td class="n">${x.over?`${kgS(Math.round(x.over))} <span class="chip ${x.pct>5?'bad':'warn'}">${fmtG(x.pct)}%</span>`:'—'}</td><td class="n">${x.cnt?`<span class="chip bad">${kgS(x.cnt)}</span>`:'—'}</td><td><b>${x.val?fmt(Math.round(x.val))+' ج':'—'}</b></td></tr>`).join('')}</tbody></table></div><p class="hint">🔴 زيادة أكتر من 5% محتاجة مراجعة مع الموظف. نقص الجرد = زيت ناقص من الرف من غير ما يتسجل.</p>`:'<div class="empty">مفيش هالك متسجل في الفترة دي.</div>'}</div>
  <div class="panel"><h3>الشكاوى</h3>${cm.length?`<div class="tbl"><table><thead><tr><th>التاريخ</th><th>الفاتورة</th><th>الصنف</th><th>جهّزه</th><th>الشكوى</th><th>سجّلها</th><th></th></tr></thead><tbody>
   ${[...cm].sort((a,b)=>b.created_at.localeCompare(a.created_at)).map(c=>{const iv=S.invoices.find(i=>i.id===c.invoice_id);const ln=iv&&iv.lines.find(l=>l.lid===c.line_id);return `<tr style="${c.resolved?'opacity:.55':''}"><td class="num">${tAgo(c.created_at)}</td><td class="num" dir="ltr">${iv?esc(iv.no):'—'}</td><td>${esc(ln?ln.name:prod(c.product_id)?.name||'')}</td><td><b>${esc(c.worker_name||'—')}</b></td><td>${esc(c.note||'')}</td><td class="sub">${esc(uName(c.created_by))}</td><td><button class="btn sm ${c.resolved?'ghost':''}" data-x="cmpRes" data-id="${c.id}">${c.resolved?'↩ افتحها':'✓ اتحلت'}</button></td></tr>`}).join('')}</tbody></table></div>`:'<div class="empty">مفيش شكاوى 👌</div>'}</div>
  ${backupPanel()}
  <div class="panel"><div class="row" style="justify-content:space-between"><h3 style="margin:0">سجل الحركات</h3><div class="row"><select id="tU"><option value="">كل المستخدمين</option>${users.map(u=>`<option value="${u}" ${tU===u?'selected':''}>${esc(uName(u))}</option>`).join('')}</select><select id="tT"><option value="">كل الحركات</option>${Object.entries(ACT_T).map(([k,v])=>`<option value="${k}" ${tT===k?'selected':''}>${v}</option>`).join('')}</select></div></div>
   <p class="hint">كل حركة على السيستم بتتسجل من السيرفر نفسه بالاسم والوقت، ومحدش يقدر يعدّلها أو يمسحها. آخر ${(S.audit||[]).length} حركة.</p>
   <div class="tbl scroll"><table><tbody>${G.slice(0,300).map(a=>`<tr><td class="num sub" style="white-space:nowrap">${tAgo(a.at)}</td><td><b>${esc(uName(a.user_id))}</b></td><td>${actText(a)}${a.n>1?` <span class="chip">× ${a.n}</span>`:''}</td><td><span class="chip">${ACT_T[actType(a)]}</span></td></tr>`).join('')||'<tr><td class="empty">مفيش حركات</td></tr>'}</tbody></table></div></div>`;
}
