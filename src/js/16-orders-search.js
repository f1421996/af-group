/* ---------- orders & links ---------- */
const siteBase=()=>location.origin+location.pathname;
const linkURL=t=>`${siteBase()}?o=${t}`;
/* v83: saved quotes */
function quotesPanel(){const MP=myPage();const L=(S.quotes||[]).filter(z=>!MP||z.page_id===MP);if(!L.length)return '';
  return `<div class="panel" style="margin-bottom:12px"><h2 style="margin:0 0 8px">📝 عروض أسعار محفوظة (${L.length})</h2><div class="tbl"><table><thead><tr><th>العميل</th><th>الصفحة</th><th>الأصناف</th><th>الإجمالي</th><th>التاريخ</th><th></th></tr></thead><tbody>${L.map(z=>`<tr><td><b>${esc(z.cust?.name||'—')}</b>${z.cust?.phone?`<div class="sub"><bdi dir="ltr">${esc(z.cust.phone)}</bdi></div>`:''}</td><td>${PG[z.page_id]?pgTag(z.page_id):''}</td><td class="n">${(z.lines||[]).length} صنف · ${fmt((z.lines||[]).reduce((a,l)=>a+(+l.qty||0),0))} قطعة</td><td class="n"><b>${fmt(z.total)}</b></td><td><span class="sub">${tAgo(z.created_at)}${z.created_name?' · '+esc(z.created_name):''}</span></td><td style="white-space:nowrap"><button class="btn sm pri" data-x="qLoad" data-id="${z.id}">✅ حوّله لفاتورة</button> <button class="btn sm danger" data-x="qDel" data-id="${z.id}">🗑</button></td></tr>`).join('')}</tbody></table></div><p class="hint" style="margin:6px 0 0">"حوّله لفاتورة" بيفتح العرض في "فاتورة جديدة" عشان تراجعه وتحفظه. العرض مش بيخصم من المخزن.</p></div>`}
/* v83: global quick search (Ctrl+K) */
function gsOpen(){if(!ME||ME.role==='maker'||!S.invoices)return;$('#modal').innerHTML=`<div class="mbox" style="max-width:720px"><div class="row" style="justify-content:space-between"><h2>🔍 بحث سريع</h2><button class="btn sm" data-close="1">✕</button></div><input type="search" id="gsQ" placeholder="اسم عميل، رقم موبايل، رقم فاتورة، أو صنف…" style="width:100%;margin-top:8px" autocomplete="off"><div id="gsR" style="margin-top:10px"><p class="sub">اكتب حرفين على الأقل.</p></div></div>`;$('#modal').hidden=false;setTimeout(()=>{const e=$('#gsQ');if(e)e.focus()},50)}
function gsDraw(){const box=$('#gsR'),inp=$('#gsQ');if(!box||!inp)return;const t=norm(inp.value.trim());if(t.length<2){box.innerHTML='<p class="sub">اكتب حرفين على الأقل.</p>';return}
  const MP=myPage(),has=v=>v!=null&&norm(String(v)).includes(t);
  const inv=(S.invoices||[]).filter(i=>(!MP||i.page===MP)&&(has(i.no)||has(i.cust?.name)||has(i.cust?.phone))).sort((a,b)=>b.date.localeCompare(a.date)).slice(0,8);
  const cs=can('customers')?(S.customers||[]).filter(c=>(!MP||c.page===MP)&&(has(c.name)||has(c.phone)||has(c.phone2))).slice(0,8):[];
  const ps=(S.products||[]).filter(p=>has(p.name)||has(p.code)||has(p.brand)).slice(0,10);
  const sec=(ttl,body)=>body?`<h3 style="margin:12px 0 6px">${ttl}</h3><div class="tbl"><table><tbody>${body}</tbody></table></div>`:'';
  const h=sec('الفواتير',inv.map(i=>`<tr class="click" data-inv="${i.id}"><td class="num" dir="ltr" style="text-align:right"><b>${esc(i.no)}</b></td><td>${pgTag(i.page)}</td><td>${esc(i.cust?.name||'')}</td><td><span class="sub">${dshow(i.date)}</span></td><td class="n">${fmt(invNet(i))}</td><td>${i.fulfilled?'<span class="chip ok">اتجهزت</span>':'<span class="chip warn">شغالة</span>'}</td></tr>`).join(''))
   +sec('العملاء',cs.map(c=>{const b=custBal(c);return `<tr><td><b>${esc(c.name)}</b></td><td>${PG[c.page]?pgTag(c.page):''}</td><td><bdi dir="ltr">${esc(c.phone||'')}</bdi></td><td class="n">${b>0.5?`<span class="chip bad">عليه ${fmt(b)}</span>`:'<span class="chip ok">خالص</span>'}</td><td><button class="btn sm" data-x="stmt" data-id="${c.id}">كشف حساب</button></td></tr>`}).join(''))
   +sec('الأصناف',ps.map(p=>`<tr><td><b>${esc(p.name)}</b>${p.code?` <span class="sub">${esc(p.code)}</span>`:''}</td><td>${Object.entries(p.prices||{}).filter(([k,v])=>v!=null&&PG[k]&&(!MP||k===MP)).map(([k,v])=>`${pgTag(k)} ${fmt(v)}`).join(' · ')}</td><td class="n">${can('stock')&&p.track?`<span class="chip ${p.stock<0?'bad':p.stock<8?'warn':'ok'}">فوارغ ${fmt(p.stock)}</span>`:''}</td></tr>`).join(''));
  box.innerHTML=h||'<p class="sub">مفيش نتايج.</p>'}
document.addEventListener('input',e=>{if(e.target&&e.target.id==='gsQ')gsDraw()});
document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&(e.key==='k'||e.key==='K'||e.key==='ن')){e.preventDefault();gsOpen()}});
function vOrders(){
  const MP=myPage();const os=S.orders.filter(o=>!MP||o.page===MP).sort((a,b)=>(a.status==='new'?0:1)-(b.status==='new'?0:1)||b.created.localeCompare(a.created));
  const links=S.links.filter(l=>!MP||l.page===MP);
  const pc=MP?S.customers.filter(c=>c.page===MP):S.customers;
  return `<div class="row" style="justify-content:space-between"><h2>الطلبات</h2></div>
  <p class="hint" style="margin:0">ابعت للعميل لينك الطلب، يختار الأصناف والكميات بنفسه، والطلب يوصلك هنا جاهز تحوّله فاتورة بضغطة.</p>
  ${os.length?os.map(o=>{const tot=o.lines.reduce((a,l)=>a+l.qty*l.price,0),pcs=o.lines.reduce((a,l)=>a+l.qty,0);return `<div class="panel ordercard ${o.status}">
    <div class="row" style="justify-content:space-between"><div><b>${esc(o.cust.name||'—')}</b> ${pgTag(o.page)} <span class="sub num" dir="ltr">#${o.code}</span><div class="sub">${esc(o.cust.phone||'')} · ${esc(o.cust.addr||'')}</div></div>
     <div class="row" style="gap:6px">${o.status==='new'?`<span class="chip warn">جديد</span><button class="btn pri sm" data-x="ordConv" data-id="${o.id}">حوّلها فاتورة</button><button class="btn sm ghost" data-x="ordRej" data-id="${o.id}">رفض</button>`:o.status==='done'?`<span class="chip ok">اتعملت فاتورة</span>`:`<span class="chip">مرفوض</span>`}</div></div>
    <div class="sub" style="margin-top:6px">${new Date(o.created).toLocaleString('ar-EG-u-nu-latn',{dateStyle:'medium',timeStyle:'short'})}${o.note?' · ملاحظة: '+esc(o.note):''}</div>
    <div class="tbl" style="margin-top:8px"><table><tbody>${o.lines.map(l=>`<tr><td>${esc(l.name)}</td><td class="n">${l.qty} × ${fmt(l.price)}</td><td class="n">${fmt(l.qty*l.price)}</td></tr>`).join('')}<tr><td><b>${pcs} قطعة</b></td><td></td><td class="n"><b>${fmt(tot)} ج</b></td></tr></tbody></table></div></div>`}).join(''):'<div class="panel empty">لسه مفيش طلبات. اعمل لينك تحت وابعته للعملاء.</div>'}
  <div class="panel"><h3>لينكات الطلب</h3>
   <div class="row">${MP?'':`<select id="lkP">${PAGES.map(p=>`<option value="${p.id}">${p.short}</option>`).join('')}</select>`}
    <select id="lkC"><option value="">لينك عام (أي عميل)</option>${pc.map(c=>`<option value="${c.id}">${esc(c.name)} · ${PG[c.page].short}</option>`).join('')}</select>
    <input type="text" id="lkL" placeholder="اسم للينك (مثلاً: جروب الفيسبوك)" style="flex:1;min-width:160px"><label class="row" style="gap:4px;font-size:13px"><input type="checkbox" id="lkPinOn" checked> 🔒 برقم سري</label><button class="btn pri" data-x="lkAdd">اعمل لينك</button></div>
   <p class="hint">لينك عميل معيّن بيطلعله أسعاره الخاصة ورصيده وآخر طلب. <b>الرقم السري</b> (4 أرقام) بيحمي اللينك: لو حد تاني شاف اللينك مش هيقدر يفتحه من غير الرقم، و5 محاولات غلط بتقفله نص ساعة. ابعت الرقم للعميل في رسالة لوحده أو قوله في التليفون.</p>
   ${links.length?`<div class="tbl"><table><thead><tr><th>اللينك</th><th>الصفحة</th><th>العميل</th><th>طلبات</th><th></th></tr></thead><tbody>${links.map(l=>`<tr style="${l.active?'':'opacity:.5'}"><td><b>${esc(l.label||'بدون اسم')}</b><div class="sub" dir="ltr" style="text-align:right;word-break:break-all">${esc(linkURL(l.token))}</div></td><td>${pgTag(l.page)}</td><td>${l.custId?esc(cust(l.custId)?.name||''):'<span class="sub">عام</span>'}${l.pin?`<div class="sub">🔒 الرقم السري: <b dir="ltr">${esc(l.pin)}</b></div>`:''}</td><td class="n">${S.orders.filter(o=>o.token===l.token).length}</td>
    <td><div class="row" style="gap:6px"><button class="btn sm" data-x="lkCopy" data-id="${l.token}">نسخ</button>${l.custId&&cust(l.custId)?.phone?`<button class="btn sm" data-x="lkWA" data-id="${l.token}">واتساب</button>`:''}<button class="btn sm ghost" data-x="lkTog" data-id="${l.token}">${l.active?'إيقاف':'تشغيل'}</button></div></td></tr>`).join('')}</tbody></table></div>`:''}
  </div>`;
}
function convertOrder(id){
  const o=S.orders.find(x=>x.id===id);if(!o)return;
  newDraft(o.page);D.fromOrder=o.id;
  D.cust={id:o.custId&&cust(o.custId)?o.custId:null,name:o.cust.name||'',phone:o.cust.phone||'',phone2:'',addr:o.cust.addr||''};linkCust('parse');
  D.lines=o.lines.filter(l=>prod(l.product_id)).map(l=>({pid:l.product_id,raw:l.name,qty:l.qty,price:l.price,auto:false,how:'exact',sugg:[]}));
  go('new');toast('الطلب اتحط في فاتورة. راجعه واحفظ');
}
