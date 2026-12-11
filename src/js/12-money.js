/* =====================================================================
   FEATURES v2: payments, returns, WhatsApp, reorder, stocktake,
   reports & expenses, below-cost guard, order links, price list
   ===================================================================== */
const METHODS={cash:'كاش',vodafone:'فودافون كاش',instapay:'إنستا باي',bank:'تحويل بنكي',other:'أخرى'};
const EXP_CATS=['إعلانات','شحن','مرتبات','إيجار','تغليف','مشتريات متنوعة','أخرى'];
const r2=n=>Math.round((+n||0)*100)/100;

/* ---------- money helpers ---------- */
const retsOf=i=>S.returns.filter(r=>r.invId===i.id);
const invRet=i=>retsOf(i).reduce((a,r)=>a+r.lines.reduce((b,l)=>b+l.qty*l.price,0),0);
const invRetPcs=i=>retsOf(i).reduce((a,r)=>a+r.lines.reduce((b,l)=>b+l.qty,0),0);
const invSales=i=>invSub(i)-invRet(i);
const invNet=i=>r2(invTot(i)-invRet(i));
let ALLOC=null,ALLOCK=null;
function allocAll(){ALLOC={};const byC={};S.invoices.forEach(i=>{const k=i.custId&&S.customers.some(c=>c.id===i.custId)?i.custId:null;if(k)(byC[k]??=[]).push(i);else ALLOC[i.id]=r2(Math.min(invOwed(i),S.payments.filter(p=>p.invId===i.id&&!p.void).reduce((a,p)=>a+p.amount,0)))});
  for(const [cid,invs] of Object.entries(byC)){let pool=S.payments.filter(p=>p.custId===cid&&!p.void).reduce((a,p)=>a+p.amount,0);
    invs.sort((a,b)=>a.date.localeCompare(b.date)||a.no.localeCompare(b.no)).forEach(i=>{const n=invOwed(i);const a=Math.max(0,Math.min(pool,n));ALLOC[i.id]=r2(a);pool=r2(pool-a)})}}
function invPaid(i){const k=S.invoices.length+':'+S.payments.length+':'+S.returns.length+':'+lastLoad;if(ALLOCK!==k||!ALLOC){allocAll();ALLOCK=k}return ALLOC[i.id]||0}
const invOwed=i=>r2(invNet(i)+ +(i.prev||0));
const invDue=i=>r2(invOwed(i)-invPaid(i));
function payChip(i){const d=invDue(i),pd=invPaid(i);return d<=0?'<span class="chip ok">مدفوعة</span>':pd>0?`<span class="chip warn">باقي ${fmt(d)}</span>`:`<span class="chip bad">آجل ${fmt(d)}</span>`}
function custBal(c){const inv=S.invoices.filter(i=>i.custId===c.id);return r2(inv.reduce((a,i)=>a+invOwed(i),0)-S.payments.filter(p=>p.custId===c.id&&!p.void).reduce((a,p)=>a+p.amount,0))}
const visCustomers=()=>S.customers.filter(c=>!myPage()||c.page===myPage());

/* ---------- WhatsApp ---------- */
function waNum(ph){let d=(ph||'').replace(/\D/g,'');if(d.startsWith('00'))d=d.slice(2);if(d.startsWith('0'))d='2'+d;if(d.length===10&&d.startsWith('1'))d='20'+d;return d}
function waOpen(phone,text){const n=waNum(phone);const url=`https://wa.me/${n}?text=${encodeURIComponent(text)}`;const w=window.open(url,'_blank');if(!w)location.href=url}
function invText(i){
  const due=invDue(i);
  return `أهلاً ${i.cust.name} 🌸\nدي فاتورتك من ${PG[i.page].name}\nرقم: ${i.no}\nالتاريخ: ${dshow(i.date)}\nعدد القطع: ${invPcs(i)}\nالإجمالي: ${fmt(invNet(i))} ج`+(+i.prev>0?`\nرصيد سابق: ${fmt(i.prev)} ج`:'')+(due>0&&invPaid(i)>0?`\nالمدفوع: ${fmt(invPaid(i))} ج`:'')+(due>0?`\nالمتبقي: ${fmt(due)} ج`:'')+`\nشكراً لتعاملك معانا 🙏`;
}
async function invImage(i){
  try{await lib('h2c')}catch(e){return null}
  const box=document.createElement('div');box.style.cssText='position:fixed;left:-10000px;top:0;width:794px;background:#fff';box.innerHTML=tpl(i);document.body.appendChild(box);
  try{await (document.fonts?.ready||Promise.resolve());const c=await html2canvas(box.firstElementChild,{scale:2,backgroundColor:'#ffffff',useCORS:true});
    return await new Promise(res=>c.toBlob(b=>res(b),'image/png'))}catch(e){console.error(e);return null}finally{box.remove()}
}
async function sendInvoiceWA(id){
  const i=S.invoices.find(x=>x.id===id);if(!i)return;
  if(!i.cust.phone){toast('العميل مالوش رقم تليفون');return}
  const text=invText(i);spin(true);
  let blob=null;try{blob=await invImage(i)}finally{spin(false)}
  const fname=`${i.cust.name.replace(/[\\/:*?"<>|]/g,'')} - ${i.date}.png`;
  if(blob){const file=new File([blob],fname,{type:'image/png'});
    if(navigator.canShare&&navigator.canShare({files:[file]})){try{await navigator.share({files:[file],text});return}catch(e){if(e.name==='AbortError')return}}
    const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=fname;document.body.appendChild(a);a.click();a.remove();
    toast('اتنزلت صورة الفاتورة. ابعتها في الشات اللي هيفتح');
  }
  waOpen(i.cust.phone,text);
}

/* ---------- payments ---------- */
let dupPayArm='';
function dupPay(custId,amount,invId){const now=Date.now();return (S.payments||[]).find(p=>!p.void&&r2(p.amount)===r2(amount)&&(invId?p.invId===invId:p.custId===custId)&&p.at&&now-new Date(p.at).getTime()<3600e3)}
async function addPayment(custId,amount,method,note,invId){
  amount=r2(amount);if(!(amount>0)){toast('اكتب مبلغ صحيح');return false}
  const c=cust(custId);if(!c){toast('العميل مش موجود');return false}
  {const dp=dupPay(custId,amount,invId),dk=custId+'|'+amount+'|'+(invId||'');
   if(dp&&dupPayArm!==dk){dupPayArm=dk;const mins=Math.max(1,Math.round((Date.now()-new Date(dp.at).getTime())/60000));toast(`⚠️ في دفعة بنفس المبلغ ${fmt(amount)} ج اتسجلت من ${mins} دقيقة على نفس ${invId?'الفاتورة':'العميل'}. لو دي دفعة تانية فعلًا دوس سجّل تاني`);return false}
   dupPayArm=''}
  let rows=[];
  if(invId){rows=[{customer_id:custId,invoice_id:invId,amount,method,note}]}
  else{ // allocate to oldest unpaid invoices
    let left=amount;const inv=S.invoices.filter(i=>i.custId===custId&&invDue(i)>0).sort((a,b)=>a.date.localeCompare(b.date));
    for(const i of inv){if(left<=0)break;const a=Math.min(left,invDue(i));rows.push({customer_id:custId,invoice_id:i.id,amount:r2(a),method,note});left=r2(left-a)}
    if(left>0)rows.push({customer_id:custId,invoice_id:null,amount:left,method,note:note||'رصيد مقدم'});
  }
  const ok=await act(()=>q(sb.from('payments').insert(rows)));if(!ok)return false;
  await loadAll();toast(`اتسجلت دفعة ${fmt(amount)} ج`);return true;
}
function payForm(prefix,def){return `<div class="row payform" style="gap:6px"><input type="number" id="${prefix}Amt" value="${def>0?def:''}" placeholder="المبلغ" style="width:120px"><select id="${prefix}Mth">${Object.entries(METHODS).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select><input type="text" id="${prefix}Note" placeholder="ملاحظة (اختياري)" style="flex:1;min-width:120px"><button class="btn pri sm" data-x="${prefix}Save">سجّل الدفعة</button></div>`}

/* ---------- customer statement ---------- */
let stmtCust=null;
function stmtRows(c){
  const ev=[];
  S.invoices.filter(i=>i.custId===c.id).forEach(i=>{ev.push({date:i.date,t:'فاتورة '+i.no+(+i.prev>0?` (شامل رصيد سابق ${fmt(i.prev)})`:''),deb:invTot(i)+ +(i.prev||0),cr:0,k:'i'+i.id,inv:i.id});retsOf(i).forEach(r=>ev.push({date:r.date,t:'مرتجع من '+i.no,deb:0,cr:r.lines.reduce((a,l)=>a+l.qty*l.price,0),k:'r'+r.id}))});
  S.payments.filter(p=>p.custId===c.id&&!p.void).forEach(p=>ev.push({date:p.date,t:'دفعة '+(METHODS[p.method]||'')+(p.note?' · '+p.note:''),deb:0,cr:p.amount,k:'p'+p.id}));
  ev.sort((a,b)=>a.date.localeCompare(b.date)||(a.deb?-1:1));let bal=0;ev.forEach(e=>{bal=r2(bal+e.deb-e.cr);e.bal=bal});return ev;
}
function showStatement(cid){
  const c=cust(cid);if(!c)return;stmtCust=cid;const ev=stmtRows(c),bal=custBal(c);
  $('#modal').innerHTML=`<div class="mbox"><div class="row" style="justify-content:space-between"><div><h2>كشف حساب ${esc(c.name)}</h2><div class="sub">${pgTag(c.page)} · ${esc(c.phone)}</div></div><button class="btn sm" data-close="1">إغلاق</button></div>
   <div class="grid g4"><div class="panel kpi"><small>إجمالي المشتريات</small><b class="num">${fmt(S.invoices.filter(i=>i.custId===c.id).reduce((a,i)=>a+invNet(i),0))}</b></div><div class="panel kpi"><small>المدفوع</small><b class="num">${fmt(S.payments.filter(p=>p.custId===c.id&&!p.void).reduce((a,p)=>a+p.amount,0))}</b></div><div class="panel kpi" style="${bal>0?'border-color:var(--bad)':''}"><small>${bal>0?'عليه':bal<0?'ليه رصيد':'الرصيد'}</small><b class="num" style="color:${bal>0?'var(--bad)':'var(--ok)'}">${fmt(Math.abs(bal))} ج</b></div></div>
   <div class="panel" style="background:var(--surface2)"><h3>سجّل دفعة</h3>${payForm('st',bal)}<p class="hint" style="margin:6px 0 0">الدفعة بتتوزع لوحدها على أقدم الفواتير اللي عليها فلوس.</p></div>
   <div class="row"><button class="btn" data-x="stWA">📲 ابعتله الرصيد على واتساب</button><button class="btn" data-x="stPrint">اطبع / PDF</button></div>
   <div class="tbl scroll"><table><thead><tr><th>التاريخ</th><th>البيان</th><th class="n">عليه</th><th class="n">دفع</th><th class="n">الرصيد</th></tr></thead><tbody>
   ${ev.length?ev.map(e=>`<tr ${e.inv?`class="click" data-inv="${e.inv}"`:''}><td class="num">${dshow(e.date)}</td><td>${esc(e.t)}</td><td class="n">${e.deb?fmt(e.deb):''}</td><td class="n">${e.cr?fmt(e.cr):''}</td><td class="n"><b>${fmt(e.bal)}</b></td></tr>`).join(''):'<tr><td colspan="5" class="empty">مفيش حركات</td></tr>'}
   </tbody></table></div></div>`;
  $('#modal').hidden=false;
}
function stmtHTML(c){const ev=stmtRows(c),bal=custBal(c);
  return `<section class="a4 stm"><header><div><h1>كشف حساب</h1><p>${esc(PG[c.page].name)}</p></div><div class="sb"><b>${esc(c.name)}</b><span>${esc(c.phone)}</span><span><bdi dir="ltr">${dshow(today())}</bdi></span></div></header>
  <table><thead><tr><th>التاريخ</th><th class="it">البيان</th><th>عليه</th><th>دفع</th><th>الرصيد</th></tr></thead><tbody>${ev.map(e=>`<tr><td>${dshow(e.date)}</td><td class="it">${esc(e.t)}</td><td>${e.deb?fmt(e.deb):''}</td><td>${e.cr?fmt(e.cr):''}</td><td><b>${fmt(e.bal)}</b></td></tr>`).join('')}</tbody></table>
  <div class="tot">${bal>0?'المستحق':bal<0?'رصيد للعميل':'الرصيد'}: <b>${fmt(Math.abs(bal))} ج.م</b></div></section>`}

function loadJS(src){return new Promise((res,rej)=>{if(document.querySelector(`script[src="${src}"]`)&&window.jspdf)return res();const e=document.createElement('script');e.src=src;e.onload=res;e.onerror=rej;document.head.appendChild(e)})}
async function slipPDF(i){
  const name=`${(i.cust||'فاتورة').replace(/[\\/:*?"<>|]/g,'')} - ${String(i.no).replace(/\//g,'-')}.pdf`;
  spin(true);const box=document.createElement('div');box.style.cssText='position:fixed;left:-10000px;top:0;width:794px;background:#fff;color:#000;color-scheme:light';box.innerHTML=ffSlip(i);document.body.appendChild(box);
  try{
    if(!window.jspdf)await loadJS('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js');
    await lib('h2c');
    if(!window.html2canvas||!window.jspdf)throw new Error('lib');
    await (document.fonts?.ready||Promise.resolve());
    const c=await html2canvas(box.firstElementChild,{scale:2,backgroundColor:'#ffffff',useCORS:true});
    const pdf=new window.jspdf.jsPDF({unit:'mm',format:'a4'});const W=210,H=c.height*W/c.width,PH=297;
    if(H<=PH*1.06)pdf.addImage(c.toDataURL('image/jpeg',.92),'JPEG',0,0,H>PH?W*PH/H:W,Math.min(H,PH));
    else{const ph=Math.floor(c.width*PH/W);for(let y=0,k=0;y<c.height;y+=ph,k++){const cc=document.createElement('canvas');cc.width=c.width;cc.height=Math.min(ph,c.height-y);const g=cc.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,cc.width,cc.height);g.drawImage(c,0,-y);if(k)pdf.addPage();pdf.addImage(cc.toDataURL('image/jpeg',.92),'JPEG',0,0,W,cc.height*W/c.width)}}
    const blob=pdf.output('blob');const file=new File([blob],name,{type:'application/pdf'});
    if(navigator.canShare&&navigator.canShare({files:[file]})){try{await navigator.share({files:[file],title:name});return}catch(e){if(e&&e.name==='AbortError')return}}
    const u=URL.createObjectURL(blob);const a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000);toast('اتحفظت الفاتورة PDF');
  }catch(e){console.error(e);toast('مقدرتش أعمل PDF، هفتحلك الطباعة');printHTML(ffSlip(i),(i.cust||'فاتورة')+' - '+i.no)}
  finally{box.remove();spin(false)}
}
let prOld=null;function printHTML(html,title){$('#printArea').innerHTML=html;if(prOld==null)prOld=document.title;document.title=title;setTimeout(()=>window.print(),300)}
window.addEventListener('afterprint',()=>{if(prOld!=null){document.title=prOld;prOld=null}});

/* ---------- returns ---------- */
function returnForm(i){
  const already={};retsOf(i).forEach(r=>r.lines.forEach(l=>already[l.pid]=(already[l.pid]||0)+l.qty));
  return `<div class="panel" id="retBox" style="background:var(--surface2)"><h3>مرتجع من الفاتورة</h3>
   <div class="tbl"><table><thead><tr><th>الصنف</th><th class="n">اتباع</th><th class="n">اترجع قبل كده</th><th style="width:110px">يرجع</th></tr></thead><tbody>
   ${i.lines.map(l=>{const max=l.qty-(already[l.pid]||0);return `<tr><td>${esc(l.name)}</td><td class="n">${l.qty}</td><td class="n">${already[l.pid]||0}</td><td><input type="number" min="0" max="${max}" data-ret="${l.pid}" placeholder="0" ${max<=0?'disabled':''} style="width:90px"></td></tr>`}).join('')}
   </tbody></table></div>
   <div class="row" style="margin-top:8px"><input type="text" id="retNote" placeholder="السبب (اختياري)" style="flex:1"><button class="btn pri" data-x="retSave" data-id="${i.id}">سجّل المرتجع</button></div>
   <p class="hint" style="margin:6px 0 0">الكمية بترجع للمخزن، وقيمتها بتتخصم من حساب العميل.</p></div>`;
}
async function saveReturn(invId){
  const lines=[...document.querySelectorAll('[data-ret]')].map(x=>({product_id:x.dataset.ret,qty:+x.value||0})).filter(x=>x.qty>0);
  if(!lines.length){toast('اكتب كمية المرتجع');return}
  const ok=await act(()=>q(sb.rpc('save_return',{p_invoice:invId,p_lines:lines,p_note:$('#retNote').value.trim()})));if(!ok)return;
  await loadAll();render();showInvoice(invId);toast('اتسجل المرتجع ورجعت الكميات للمخزن');
}
