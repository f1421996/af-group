/* ---------- FULFILLMENT (التجهيز) ---------- */
function ffTot(i){const sub=i.lines.reduce((a,l)=>a+l.qty*(l.price||0),0),ship=+i.ship||0,ret=+i.ret||0,paid=+i.paid||0,tot=r2(sub+ship-ret);return {sub,ship,ret,paid,tot,due:Math.max(0,r2(tot-paid))}}
/* v83: delivery statement — what the customer received / what is ready / what is still pending */
function dlvGroups(i){return {dn:mergeL(i.lines.filter(l=>l.ckAt&&l.dlv)),rd:mergeL(i.lines.filter(l=>l.ckAt&&!l.dlv)),pn:mergeL(i.lines.filter(l=>!l.ckAt))}}
function dlvSlip(i){const G=dlvGroups(i);const sum=a=>a.reduce((t,l)=>t+l.qty,0),val=a=>a.reduce((t,l)=>t+l.qty*l.price,0);
  const tb=(ttl,a,bg)=>a.length?`<h3 style="margin:14px 0 6px;padding:6px 10px;border-radius:6px;background:${bg};font-size:14px">${ttl} — ${a.length} صنف · ${fmt(sum(a))} قطعة · ${fmt(val(a))} ج</h3><table style="width:100%;border-collapse:collapse;font-size:12px"><thead><tr>${['#','الصنف','الكمية','السعر','الإجمالي'].map(h=>`<th style="border:1px solid #bbb;padding:4px;background:#f2f2f2">${h}</th>`).join('')}</tr></thead><tbody>${a.map((l,k)=>`<tr><td style="border:1px solid #ccc;padding:3px 6px;text-align:center">${k+1}</td><td style="border:1px solid #ccc;padding:3px 6px">${esc(l.name)}</td><td style="border:1px solid #ccc;padding:3px 6px;text-align:center">${l.qty}</td><td style="border:1px solid #ccc;padding:3px 6px;text-align:center">${fmt(l.price)}</td><td style="border:1px solid #ccc;padding:3px 6px;text-align:center">${fmt(l.qty*l.price)}</td></tr>`).join('')}</tbody></table>`:'';
  return `<section class="a4 stm"><header><div><h1>${esc(PG[i.page]?.name||'')}</h1><p>كشف استلام · فاتورة رقم <bdi dir="ltr">${esc(i.no)}</bdi> · ${esc(i.cust.name||'')} · <bdi dir="ltr">${dshow(today())}</bdi></p></div></header>
  <p style="margin:10px 0;font-size:13px">إجمالي الأوردر: <b>${fmt(sum(i.lines))}</b> قطعة · اتسلّم <b>${fmt(sum(G.dn))}</b> · جاهز للتسليم <b>${fmt(sum(G.rd))}</b> · لسه بيتجهز <b>${fmt(sum(G.pn))}</b></p>
  ${tb('📦 اتسلّم',G.dn,'#e3f4e6')}${tb('✅ جاهز ومستنّي التسليم',G.rd,'#e6eefc')}${tb('⏳ لسه بيتجهز',G.pn,'#fdeacc')}</section>`}
function dlvText(i){const G=dlvGroups(i);const ls=a=>a.map(l=>`• ${l.name} × ${l.qty}`).join('\n');const sum=a=>a.reduce((t,l)=>t+l.qty,0);
  return `أهلاً ${i.cust.name} 🌸\nمتابعة أوردرك رقم ${i.no} من ${PG[i.page]?.name||''}:`+(G.dn.length?`\n\n📦 اتسلّم (${fmt(sum(G.dn))} قطعة):\n${ls(G.dn)}`:'')+(G.rd.length?`\n\n✅ جاهز للتسليم (${fmt(sum(G.rd))} قطعة):\n${ls(G.rd)}`:'')+(G.pn.length?`\n\n⏳ لسه بيتجهز (${fmt(sum(G.pn))} قطعة):\n${ls(G.pn)}`:'')+`\n\nشكراً لتعاملك معانا 🙏`}
/* v85: per-delivery note (إذن تسليم) — one note per handover; a handover = lines marked delivered together */
function dlvEvents(i){const ks=[...new Set(i.lines.filter(l=>l.ckAt&&l.dlv).map(l=>l.dlv))].sort();return ks.map((k,n)=>{const a=i.lines.filter(l=>l.ckAt&&l.dlv===k);return {k,n:n+1,q:a.reduce((t,l)=>t+l.qty,0),v:a.reduce((t,l)=>t+l.qty*l.price,0)}})}
function dlvNote(i,n){const E=dlvEvents(i),e=E[n-1];if(!e)return '';
  const rows=mergeL(i.lines.filter(l=>l.ckAt&&l.dlv===e.k));
  const before=E.slice(0,n-1).reduce((t,x)=>t+x.v,0),upTo=before+e.v;
  const sub=i.lines.reduce((t,l)=>t+l.qty*(l.price||0),0),ship=+i.ship||0,ret=+i.ret||0,paid=+i.paid||0;
  const tot=r2(sub+ship-ret),due=Math.max(0,r2(tot-paid)),left=Math.max(0,r2(sub-upTo));
  const dt=new Date(e.k).toLocaleDateString('en-CA',{timeZone:'Africa/Cairo'});
  const td='style="border:1px solid #ccc;padding:5px 8px;text-align:center"';
  const sr=(a,b,bold)=>`<tr><td style="padding:3px 8px;text-align:right${bold?';font-weight:bold':''}">${a}</td><td style="padding:3px 8px;text-align:left${bold?';font-weight:bold':''}">${b}</td></tr>`;
  return `<section class="a4 stm"><header><div><h1>${esc(PG[i.page]?.name||'')}</h1><p>إذن تسليم رقم <bdi dir="ltr">${esc(i.no)}-${n}</bdi> · <bdi dir="ltr">${dshow(dt)}</bdi></p><p style="font-size:12px">من أوردر رقم <bdi dir="ltr">${esc(i.no)}</bdi> · تسليم ${n} من ${E.length} لحد دلوقتي</p></div>
  <div class="sb"><b>${esc(i.cust.name||'')}</b>${i.cust.phone?`<span dir="ltr">${esc(i.cust.phone)}</span>`:''}${i.cust.addr?`<span>${esc(i.cust.addr)}</span>`:''}</div></header>
  <table style="width:100%;border-collapse:collapse"><thead><tr><th style="width:36px">#</th><th class="it">الصنف</th><th>الكمية</th><th>السعر</th><th>الإجمالي</th></tr></thead><tbody>${rows.map((l,k)=>`<tr><td ${td}>${k+1}</td><td ${td.replace('center','right')}>${esc(l.name)}</td><td ${td}>${l.qty}</td><td ${td}>${fmt(l.price)}</td><td ${td}>${fmt(l.qty*l.price)}</td></tr>`).join('')}<tr style="background:#f0f0f0;font-weight:bold"><td ${td} colspan="2">إجمالي هذا التسليم</td><td ${td}>${fmt(e.q)}</td><td ${td}></td><td ${td}>${fmt(e.v)} ج</td></tr></tbody></table>
  <table style="width:55%;margin:18px 0 0 auto;font-size:13px;border-collapse:collapse">${before?sr('المسلّم في التسليمات السابقة',fmt(before)+' ج'):''}${sr('إجمالي المسلّم لحد دلوقتي',fmt(upTo)+' ج')}${sr('باقي الأوردر (لسه ما اتسلّمش)',fmt(left)+' ج')}${paid?sr('المدفوع على الأوردر',fmt(paid)+' ج'):''}${sr('المتبقي على العميل (الأوردر كله)',fmt(due)+' ج',true)}</table>
  <div style="display:flex;justify-content:space-between;margin-top:60px;font-size:13px"><span>توقيع المستلم: ____________</span><span>توقيع المسؤول: ____________</span></div></section>`}
function ffSlip(i){const t=ffTot(i);return `<section class="a4 stm"><header><div><h1>${esc(PG[i.page]?.name||'')}</h1><p>فاتورة رقم <bdi dir="ltr">${esc(i.no)}</bdi> · <bdi dir="ltr">${dshow(i.date)}</bdi></p></div>
 <div class="sb"><b>${esc(i.cust||'')}</b>${i.phone?`<span dir="ltr">${esc(i.phone)}</span>`:''}${i.phone2?`<span dir="ltr">${esc(i.phone2)}</span>`:''}${i.addr?`<span>${esc(i.addr)}</span>`:''}</div></header>
 <table><thead><tr><th class="it">الصنف</th><th>الكمية</th><th>السعر</th><th>الإجمالي</th></tr></thead><tbody>${mergeL(i.lines).map(l=>`<tr><td class="it">${esc(l.name)}</td><td>${l.qty}</td><td>${fmt(l.price)}</td><td>${fmt(l.qty*l.price)}</td></tr>`).join('')}</tbody></table>
 <div class="tot">المجموع: ${fmt(t.sub)}${t.ship?` · الشحن: ${fmt(t.ship)}`:''}${t.ret?` · مرتجع: −${fmt(t.ret)}`:''} · الإجمالي: ${fmt(t.tot)}${t.paid?` · مدفوع: ${fmt(t.paid)}`:''}<br>المطلوب تحصيله: <b>${fmt(t.due)} ج.م</b></div></section>`}
function fulfillPlan(){
  const pend=(S.queue||[]).filter(x=>!x.done).sort((a,b)=>a.date.localeCompare(b.date)||a.no.localeCompare(b.no));
  const sk=pid=>{const p=prod(pid);return p&&p.stock_of&&prod(p.stock_of)?p.stock_of:pid};
  const need={};pend.forEach(i=>i.lines.forEach(l=>{const k=sk(l.pid);need[k]=(need[k]||0)+l.qty}));
  const avail={};Object.keys(need).forEach(pid=>{const p=prod(pid);avail[pid]=!p?0:p.track?Math.max(0,p.stock+need[pid]):Math.max(0,p.stock)});
  const left={...avail};
  const inv=pend.map(i=>{const lines=i.lines.map(l=>{const k=sk(l.pid);const a=Math.min(l.qty,left[k]||0);left[k]=(left[k]||0)-a;return {...l,have:a,miss:l.qty-a}});return {...i,lines,ready:lines.every(l=>l.miss<=0)}});
  const shop=Object.keys(need).map(pid=>({pid,p:prod(pid),need:need[pid],have:avail[pid],miss:Math.max(0,need[pid]-avail[pid])})).filter(x=>x.miss>0&&x.p).sort((a,b)=>a.p.name.localeCompare(b.p.name,'ar'));
  return {inv,shop,done:(S.queue||[]).filter(x=>x.done).sort((a,b)=>(b.done_at||'').localeCompare(a.done_at||''))};
}
const shopText=list=>`🛒 مطلوب من السوق · ${dshow(today())}\n`+list.map(x=>`• ${x.p.name} × ${x.miss}`).join('\n')+`\n\nالإجمالي: ${list.reduce((a,x)=>a+x.miss,0)} قطعة`;
let ffBuy=null;
let ffPg='';
const canCk=()=>role==='owner'||role==='stock';
const isCk=l=>l.ck!=null?!!l.ck:!!l.ckAt;
const invPct=i=>{const t=i.lines.reduce((a,l)=>a+ +l.qty,0),d=i.lines.filter(isCk).reduce((a,l)=>a+ +l.qty,0);return {t,d,pct:t?Math.round(d*100/t):0}};
const tAgo=ts=>ts?new Date(ts).toLocaleString('ar-EG-u-nu-latn',{day:'numeric',month:'numeric',hour:'numeric',minute:'2-digit'}):'';
let ffF='',ffQ='',ffExp=null,ffShop=false,ffShowDone=null;
function vFulfill(){
  const f=fulfillPlan();const RO=!canCk(),MP=myPage();
  const inv=f.inv.filter(i=>MP||!ffPg||i.page===ffPg).map(i=>({...i,pg:invPct(i)}));
  const g0=inv.filter(i=>i.pg.d===0),g1=inv.filter(i=>i.pg.d>0&&i.pg.pct<100),g2=inv.filter(i=>i.pg.pct>=100);
  const dn=f.done.filter(i=>MP||!ffPg||i.page===ffPg);
  const noG=i=>i.lines.filter(l=>l.g==null&&!isCk(l)).length;
  const line=(i,l)=>{const c=isCk(l);return `<div class="${c?'cdone':l.miss>0?'m':''}"><span>${RO?(c?'✅':'⬜'):`<button class="ckb ${c?'on':''}" data-x="ck" data-id="${i.id}" data-lid="${l.lid}" aria-label="${c?'إلغاء الصح':'اتعمل'}">${c?'✓':''}</button>`} ${esc(l.name)}${l.track?'':' <small class="chip">بالطلب</small>'}${l.miss>0&&!c?` <em>ناقص ${l.miss}</em>`:''}</span><b>${l.qty} × ${fmt(l.price)}</b><b class="num">${fmt(l.qty*l.price)}</b></div>
      ${!c&&l.cl_by?`<div class="ckby" style="color:var(--accent)">🔧 شغال عليه <b>${esc(l.cl_by)}</b> من ${tAgo(l.cl_at)}${canCk()?` <button class="btn sm ghost" data-x="wkFree" data-lid="${l.lid}">فك الحجز</button>`:''}</div>`:''}
      ${c?`<div class="ckby">✓ جهّزه <b>${esc(l.ck_by||'—')}</b> · ${tAgo(l.ck_at)}${l.g!=null&&!MP?` · ${fmtG(l.g)} جم`:''}</div>`:l.g==null&&!MP?`<div class="mk" style="background:var(--bad-soft)">${role==='owner'?`<label>⚠️ التركيز للقطعة <input type="number" step="0.01" min="0" data-sg="${l.lid}" class="qin" placeholder="جم" aria-label="التركيز"> جم</label><span class="sub">بيتحفظ للعميل ده كمان</span>`:'<span>⚠️ مستني التركيز من المالك. متعبّيش الصنف ده لحد ما يتكتب.</span>'}</div>`:l.g!=null&&!MP?`<div class="mk">${role==='owner'?`<label class="gbig" style="font-size:18px"><input type="number" step="0.01" min="0" data-sg="${l.lid}" value="${l.g}" class="qin" style="width:84px;font-weight:800" aria-label="التركيز"> جم</label>`:`<span class="gbig">${fmtG(l.g)} جم</span>`}<small>للقطعة${l.oil?` · ${esc(l.oil)}`:''}</small><span>زيت السطر: <b>${fmtG(l.qty*l.g)} جم</b></span>${RO?'':`<label>الفعلي <input type="number" step="0.01" min="0" data-fa="${l.lid}" value="${l.g}" class="qin" aria-label="التركيز الفعلي"></label>`}</div>`:''}`};
  const body=i=>{const P=i.pg;const left=i.lines.filter(l=>!isCk(l)).sort((a,b)=>(a.g==null?0:1)-(b.g==null?0:1)),done=i.lines.filter(isCk);const dq=done.reduce((a,l)=>a+ +l.qty,0);const sd=ffShowDone===i.id;const t=ffTot(i);
    const oil=MP?'':(()=>{const o={};left.forEach(l=>{if(l.g!=null){const k=l.oil||'زيت';o[k]=(o[k]||0)+l.qty*l.g}});const ks=Object.keys(o);return ks.length?`<div class="oilbox"><b>🧪 الزيت الباقي:</b>${ks.map(k=>{const m=(S.materials||[]).find(x=>x.name===k);const low=m&&m.stock<o[k];return `<span class="chip ${low?'bad':'acc'}">${esc(k)} · ${fmtG(o[k])} جم${low?` (الرصيد ${fmtG(m.stock)})`:''}</span>`}).join('')}</div>`:''})();
    return `<div class="ffbody">
    ${(i.phone||i.addr)?`<div class="ffcust">${i.phone?`📞 <bdi dir="ltr">${esc(i.phone)}</bdi>${i.phone2?` · <bdi dir="ltr">${esc(i.phone2)}</bdi>`:''}`:''}${i.addr?` · 📍 ${esc(i.addr)}`:''}</div>`:''}
    ${left.length?`<div class="ffh">⬜ فاضل يتعمل (${P.t-P.d} قطعة)</div><div class="fflines">${left.map(l=>line(i,l)).join('')}</div>`:'<div class="ffh ok">✅ كل الأصناف اتعملت</div>'}
    ${done.length?`<button class="ffdn" data-x="ffShowDone" data-id="${i.id}">${sd?'▾':'◂'} ✓ اتعمل ${dq} قطعة (${done.length} صنف)</button>${sd?`<div class="fflines">${done.map(l=>line(i,l)).join('')}</div>`:''}`:''}
    ${oil}
    <div class="fftot"><span>الإجمالي <b>${fmt(t.tot)}</b></span>${t.paid?`<span>مدفوع ${fmt(t.paid)}</span>`:''}<span class="ffcol">المطلوب تحصيله <b>${fmt(t.due)} ج</b></span></div>
    ${ffPick===i.id?ffPickBox(i,P.t-P.d):''}<div class="ffact">${can('stock')&&!MP&&ffPick!==i.id?`<button class="btn ${P.pct>=100?'pri':''}" data-x="ffDone" data-id="${i.id}" data-left="${P.t-P.d}">تأكيد التجهيز ✓</button>`:''}${!MP&&left.some(l=>l.g!=null)?`<button class="btn sm" data-x="ffMake" data-id="${i.id}">🧪 ورقة التصنيع</button>`:''}${MP?'':`<button class="btn sm" data-x="ffPrint" data-id="${i.id}">🖨 طباعة</button>`}${can('invoice')?`<button class="btn sm ghost" data-inv="${i.id}" data-x="ffOpen">الفاتورة</button>`:''}</div></div>`};
  const row=i=>{const P=i.pg,o=ffExp===i.id,ng=MP?0:noG(i),ms=!MP&&!i.ready&&P.pct<100?i.lines.filter(l=>l.miss>0&&!isCk(l)).length:0;
    return `<div class="panel ffcard ffrow ${P.pct>=100?'ok':P.d?'prog':'miss'} ${o?'open':''}" data-fq="${esc(norm((i.cust||'')+' '+i.no))}">
    <button class="ffhead" data-x="ffExp" data-id="${i.id}" aria-expanded="${o}"><div class="ffn"><b>${esc(i.cust||'—')}</b> ${pgTag(i.page)}<div class="sub"><bdi dir="ltr">${esc(i.no)}</bdi> · ${dshow(i.date)}</div></div>
     <div class="ffp"><div class="pgline" style="margin:0"><div class="pgbar"><i style="width:${P.pct}%"></i></div><b>${P.pct}%</b></div><div class="sub">${P.pct>=100?'مستنية تأكيد':`فاضل ${P.t-P.d} من ${P.t}`}</div></div><span class="ffar">${o?'▾':'◂'}</span></button>
    ${ng||ms?`<div class="ffw">${ng?`<span class="chip bad">⚠️ ناقص تركيز ${ng}</span>`:''}${ms?`<span class="chip warn">⏳ ناقص من المخزن ${ms}</span>`:''}</div>`:''}
    ${o?body(i):''}</div>`};
  const list=ffF==='g0'?g0:ffF==='g1'?g1:ffF==='g2'?g2:[...g2,...g1,...g0];
  const fb=(id,t,n,c)=>`<button class="${ffF===id?'on':''}" data-x="ffF" data-id="${id}" ${c?`style="--pc:${c}"`:''}>${t} <b>${n}</b></button>`;
  const wq=ffQ?norm(ffQ):'';
  return `<div class="row" style="justify-content:space-between"><h2>${MP?'متابعة التجهيز':'التجهيز'}</h2><div class="row">${canCk()?'<button class="btn sm" data-tab="make">🧪 تصنيع اليوم</button>':''}<button class="btn sm" id="refresh">↻ تحديث</button></div></div>
  ${RO?`<div class="demo" style="margin:0"><span>${MP?'هنا بتتابع أوردرات صفحتك وهي بتتجهز. أول ما الأوردر يخلص بيوصلك إشعار.':'العرض للمتابعة بس. الصح على الأصناف من المخزن أو المالك.'}</span></div>`:''}
  ${MP?'':`<div class="seg" role="tablist"><button class="${!ffPg?'on':''}" data-ffpg="">كل الصفحات</button>${PAGES.map(pg=>{const n=f.inv.filter(i=>i.page===pg.id).length;return `<button class="${ffPg===pg.id?'on':''}" data-ffpg="${pg.id}" style="--pc:var(--p-${pg.id})"><span class="pg" style="--pc:var(--p-${pg.id})">${esc(pg.short)}</span>${n?` ${n}`:''}</button>`}).join('')}</div>`}
  <div class="seg ffseg">${fb('','الكل',inv.length)}${fb('g2','✅ مستنية تأكيد',g2.length,'var(--ok)')}${fb('g1','🔧 شغالين',g1.length,'var(--warn)')}${fb('g0','⏳ لسه',g0.length,'var(--bad)')}${fb('done','📦 اتجهزت',dn.length)}</div>
  <div class="row ffbar"><input type="text" dir="rtl" id="ffS" placeholder="🔍 اسم العميل أو رقم الفاتورة…" value="${esc(ffQ)}" autocomplete="off" enterkeyhint="search">${!MP&&f.shop.length?`<button class="btn sm ${ffShop?'pri':''}" data-x="ffShop">🛒 ناقص ${f.shop.length} صنف</button>`:''}</div>
  ${ffShop&&!MP&&f.shop.length?`<div class="panel"><div class="row" style="justify-content:space-between"><h3 style="margin:0">🛒 مطلوب من السوق</h3><div class="row"><button class="btn sm" data-x="shopCopy">نسخ</button><button class="btn sm" data-x="shopPrint">اطبع</button><button class="btn sm pri" data-x="shopWA">📲 واتساب</button></div></div>
   <div class="tbl"><table><thead><tr><th>الصنف</th><th class="n hide-sm">المطلوب</th><th class="n hide-sm">الموجود</th><th class="n">الناقص</th><th></th></tr></thead><tbody>
   ${f.shop.map(x=>`<tr><td><b>${esc(x.p.name)}</b> ${x.p.track?'<span class="chip">مخزن · خلص</span>':'<span class="chip acc">بالطلب</span>'}</td><td class="n hide-sm">${x.need}</td><td class="n hide-sm">${x.have}</td><td class="n"><b style="color:var(--bad)">${x.miss}</b></td>
    <td>${!can('stock')?'':ffBuy===x.pid?`<div class="row" style="gap:4px;flex-wrap:nowrap"><input type="number" id="ffQ" value="${x.miss}" min="1" style="width:70px" aria-label="الكمية">${can('purchaseCost')?`<input type="number" id="ffC" placeholder="تكلفة القطعة" style="width:100px" value="${x.p.cost??''}">`:''}<button class="btn sm pri" data-x="ffBuySave" data-id="${x.pid}">سجّل</button><button class="btn sm ghost" data-x="ffBuyX">✕</button></div>`:`<button class="btn sm" data-x="ffBuy" data-id="${x.pid}">اشتريت</button>`}</td></tr>`).join('')}
   </tbody></table></div></div>`:''}
  <div class="panel empty" id="ffQe" ${wq&&ffF!=='done'&&list.length&&!list.some(i=>norm((i.cust||'')+' '+i.no).includes(wq))?'':'hidden'}>مفيش أوردر بالاسم ده</div>
  ${ffF==='done'?(dn.length?`<div class="panel" style="padding:4px 0"><div class="tbl"><table><tbody>${dn.map(i=>`<tr class="ffrow" data-fq="${esc(norm((i.cust||'')+' '+i.no))}" ${wq&&!norm((i.cust||'')+' '+i.no).includes(wq)?'hidden':''}><td><b>${esc(i.cust||'—')}</b> <span class="sub num" dir="ltr">${esc(i.no)}</span></td><td>${pgTag(i.page)}</td><td class="sub">${i.done_at?new Date(i.done_at).toLocaleString('ar-EG',{dateStyle:'short',timeStyle:'short'}):''}</td><td>${can('stock')&&!MP?`<button class="btn sm ghost" data-x="ffUndo" data-id="${i.id}">رجّعها</button>`:''}</td></tr>`).join('')}</tbody></table></div></div>`:'<div class="panel empty">مفيش أوردرات اتجهزت آخر 7 أيام</div>')
   :list.length?`<div class="fflist">${list.map(i=>row(i).replace('<div class="panel ffcard ffrow',`<div ${wq&&!norm((i.cust||'')+' '+i.no).includes(wq)?'hidden':''} class="panel ffcard ffrow`)).join('')}</div>`:`<div class="panel empty">${inv.length?'مفيش أوردرات هنا':'مفيش فواتير مستنية تجهيز 👌'}</div>`}`;
}
function progPanel(){
  const MP=myPage();const pend=(S.queue||[]).filter(x=>!x.done&&(!MP||x.page===MP)).map(i=>({...i,pg:invPct(i)}));
  if(!pend.length)return '';
  const g0=pend.filter(i=>i.pg.d===0).length,g2=pend.filter(i=>i.pg.pct>=100).length,g1=pend.length-g0-g2;
  const L=[...pend].sort((a,b)=>b.pg.pct-a.pg.pct||a.date.localeCompare(b.date)).slice(0,8);
  const byPg=MP?[]:PAGES.map(pg=>{const l=pend.filter(i=>i.page===pg.id);if(!l.length)return '';const t=l.reduce((a,i)=>a+i.pg.t,0),d=l.reduce((a,i)=>a+i.pg.d,0);return `<span class="chip">${pgTag(pg.id)} ${l.length} أوردر · ${t?Math.round(d*100/t):0}%</span>`}).join('');
  return `<div class="panel"><div class="row" style="justify-content:space-between"><h3 style="margin:0">📦 متابعة تجهيز الأوردرات</h3><button class="btn sm" data-tab="fulfill">افتح التجهيز ←</button></div>
   <div class="row" style="gap:6px;margin:8px 0">${(()=>{if(MP)return '';const n=pend.filter(i=>i.lines.some(l=>l.g==null&&!isCk(l))).length;return n?`<button class="chip bad" data-tab="fulfill" style="border:0;cursor:pointer">⚠️ ${n} فاتورة ناقصها تركيز</button>`:''})()}<span class="chip bad">⏳ لسه مبدأتش ${g0}</span><span class="chip warn">🔧 شغالين فيها ${g1}</span><span class="chip ok">✅ خلصت ${g2}</span>${byPg}</div>
   <div class="tbl"><table><tbody>${L.map(i=>`<tr class="click" data-tab="fulfill"><td><b>${esc(i.cust||'—')}</b> ${pgTag(i.page)} <span class="sub num" dir="ltr">${esc(i.no)}</span></td><td style="width:45%"><div class="pgline" style="margin:0"><div class="pgbar"><i style="width:${i.pg.pct}%"></i></div><b>${i.pg.pct}%</b></div></td><td class="sub">${i.pg.pct>=100?'مستنية تأكيد':`فاضل ${i.pg.t-i.pg.d} قطعة`}</td></tr>`).join('')}</tbody></table></div>
   ${pend.length>L.length?`<p class="hint" style="margin:6px 0 0">و ${pend.length-L.length} أوردر كمان في التجهيز.</p>`:''}</div>`;
}