/* ---------- INVOICES LIST ---------- */
let fPage='all',fQ='',fPay='',fMon='';
function vInvoices(){
  if(fPay==='cancelled')return vCancelled();
  const MP=myPage();const l=S.invoices.filter(i=>(MP?i.page===MP:(fPage==='all'||i.page===fPage))&&(!fQ||norm(i.cust.name).includes(norm(fQ))||i.cust.phone.includes(fQ)||i.no.toLowerCase().includes(fQ.toLowerCase()))).filter(i=>!fPay||(fPay==='due'?invDue(i)>0:invDue(i)<=0)).filter(i=>!fMon||i.date.slice(0,7)===fMon).sort((a,b)=>b.date.localeCompare(a.date)||b.no.localeCompare(a.no));
  return `<div class="row" style="justify-content:space-between"><h2>الفواتير</h2><div class="row"><select id="fPage" ${MP?'hidden':''}><option value="all">كل الصفحات</option>${PAGES.map(p=>`<option value="${p.id}" ${fPage===p.id?'selected':''}>${p.short}</option>`).join('')}</select><select id="fMon"><option value="">كل الشهور</option>${monthsList().map(m=>`<option value="${m}" ${fMon===m?'selected':''}>${monthName(m)}</option>`).join('')}</select><select id="fPay"><option value="">كل الفواتير</option><option value="due" ${fPay==='due'?'selected':''}>عليها فلوس</option><option value="paid" ${fPay==='paid'?'selected':''}>مدفوعة</option>${['owner','billing'].includes(role)?`<option value="cancelled" ${fPay==='cancelled'?'selected':''}>الملغية (${S.cancelled.length})</option>`:''}</select><input type="search" id="fQ" placeholder="اسم العميل أو الرقم" value="${esc(fQ)}"></div></div>
  <div class="tbl scroll"><table><thead><tr><th>الرقم</th><th>الصفحة</th><th>العميل</th><th>التاريخ</th><th class="n">قطع</th><th class="n">الإجمالي</th><th>الدفع</th>${can('profit')?'<th class="n">الربح</th>':''}${['owner','billing'].includes(role)?'<th></th>':''}</tr></thead><tbody>
  ${l.length?l.map(i=>`<tr class="click" data-inv="${i.id}"><td class="num" dir="ltr" style="text-align:right">${esc(i.no)}</td><td>${pgTag(i.page)}</td><td>${esc(i.cust.name)}</td><td class="num">${dshow(i.date)}</td><td class="n">${invPcs(i)}</td><td class="n">${fmt(invNet(i))}</td><td>${payChip(i)}${i.fulfilled?'':(()=>{const P=invPct(i);return P.d?` <span class="chip warn">بيتجهز ${P.pct}%</span>`:' <span class="chip">مستنية تجهيز</span>'})()}</td>${can('profit')?`<td class="n">${fmt(invProfit(i).p)}</td>`:''}${['owner','billing'].includes(role)?`<td><button class="btn sm danger" data-x="cnQuick" data-id="${i.id}">إلغاء</button></td>`:''}</tr>`).join(''):`<tr><td colspan="9" class="empty">مفيش فواتير</td></tr>`}
  </tbody></table></div>`;
}

/* ---------- CUSTOMERS ---------- */
let cPage='ol',editC=null;
function vCustomers(){
  if(myPage())cPage=myPage();const l=S.customers.filter(c=>c.page===cPage);
  return `<div class="row" style="justify-content:space-between"><h2>العملاء</h2><button class="btn pri" data-newcust="1">+ عميل جديد</button></div>
  <div class="pages" ${myPage()?'hidden':''}>${PAGES.map(p=>`<button class="pbtn ${p.id===cPage?'on':''}" style="--pc:var(--p-${p.id})" data-cpage="${p.id}"><b class="pg" style="--pc:var(--p-${p.id})">${p.short}</b><small>${S.customers.filter(c=>c.page===p.id).length} عميل</small></button>`).join('')}</div>
  <p class="hint" style="margin:0">كل صفحة ليها عملاءها. العميل "المميز" ليه أسعار خاصة بتتحط لوحدها في الفاتورة.</p>
  ${fuAlert()}
  <div class="tbl"><table><thead><tr><th>العميل</th><th>الهاتف</th><th>النوع</th><th class="n">فواتير</th><th class="n">مشترياته</th><th class="n">الرصيد</th><th></th></tr></thead><tbody>
  ${l.length?l.map(c=>{const iv=S.invoices.filter(i=>i.custId===c.id);return `<tr><td><b>${esc(c.name)}</b><div class="sub">${esc(c.addr)}</div></td><td class="num" dir="ltr" style="text-align:right">${esc(c.phone)}</td><td>${c.type==='vip'?`<span class="chip acc">مميز · ${Object.keys(c.special||{}).length} سعر خاص</span>`:'<span class="chip">استندر</span>'} ${c.weekly?'<span class="chip">أسبوعي</span>':''}</td><td class="n">${iv.length}</td><td class="n">${fmt(iv.reduce((a,i)=>a+invNet(i),0))}</td><td class="n">${(()=>{const b=custBal(c);return b>0?`<b style="color:var(--bad)">عليه ${fmt(b)}</b>`:b<0?`<span style="color:var(--ok)">ليه ${fmt(-b)}</span>`:'<span class="sub">0</span>'})()}</td><td><div class="row" style="gap:6px"><button class="btn sm" data-x="stmt" data-id="${c.id}">كشف حساب</button><button class="btn sm" data-editc="${c.id}">تعديل</button></div></td></tr>`}).join(''):'<tr><td colspan="7" class="empty">مفيش عملاء للصفحة دي لسه</td></tr>'}
  </tbody></table></div>`;
}
function custModal(id,page){
  const c=id?cust(id):{id:'',page:page||cPage,name:'',phone:'',phone2:'',addr:'',type:'std',weekly:false,special:{}};
  editC=JSON.parse(JSON.stringify(c));
  drawCust();
}
function drawCust(){
  const c=editC;const sp=Object.entries(c.special||{});
  $('#modal').innerHTML=`<div class="mbox"><div class="row" style="justify-content:space-between"><h2>${c.id?'تعديل عميل':'عميل جديد'}</h2><button class="btn sm" data-close="1">إغلاق</button></div>
  <div class="row"><div class="field"><label for="cn">الاسم</label><input type="text" id="cn" value="${esc(c.name)}"></div><div class="field"><label for="cpg">الصفحة</label><select id="cpg" ${myPage()?'disabled':''}>${PAGES.filter(p=>!myPage()||p.id===myPage()).map(p=>`<option value="${p.id}" ${p.id===c.page?'selected':''}>${p.short}</option>`).join('')}</select></div></div>
  <div class="row"><div class="field"><label for="cph">رقم الهاتف</label><input type="tel" id="cph" value="${esc(c.phone)}"></div><div class="field"><label for="cph2">رقم إضافي</label><input type="tel" id="cph2" value="${esc(c.phone2)}"></div></div>
  <div class="field"><label for="cad">العنوان</label><input type="text" id="cad" value="${esc(c.addr)}"></div>
  <div class="row"><div class="field"><label for="cty">نوع العميل</label><select id="cty"><option value="std" ${c.type==='std'?'selected':''}>استندر (أسعار الصفحة)</option><option value="vip" ${c.type==='vip'?'selected':''} ${can('prices')?'':'disabled'}>مميز (ليه أسعار خاصة)</option></select></div>
  <label class="row" style="gap:6px;margin-top:18px"><input type="checkbox" id="cwk" ${c.weekly?'checked':''}> بياخد فاتورة كل أسبوع</label></div>
  ${c.type==='vip'&&can('prices')?`<div class="panel" style="background:var(--surface2)"><h3>الأسعار الخاصة</h3>
    <div class="row"><input type="search" id="spN" list="plist2" placeholder="الصنف" style="flex:2;min-width:160px"><datalist id="plist2">${S.products.map(p=>`<option value="${esc(p.name)}"></option>`).join('')}</datalist><input type="number" id="spP" placeholder="السعر" style="width:100px"><button class="btn" id="spAdd">إضافة</button></div>
    ${sp.length?`<div class="tbl" style="margin-top:10px"><table><thead><tr><th>الصنف</th><th class="n">سعر الصفحة</th><th class="n">سعره الخاص</th><th></th></tr></thead><tbody>${sp.map(([pid,v])=>{const p=prod(pid);if(!p)return'';const base=p.prices[c.page]??p.prices.ol;return `<tr><td>${esc(p.name)}</td><td class="n">${fmt(base)}</td><td class="n"><input type="number" value="${v}" data-spv="${pid}"></td><td><button class="btn sm danger" data-spdel="${pid}">✕</button></td></tr>`}).join('')}</tbody></table></div>`:'<p class="hint">ضيف الأصناف اللي ليها سعر مختلف للعميل ده. الباقي بياخد سعر الصفحة.</p>'}
  </div>`:''}
  <div class="row" style="justify-content:space-between">${c.id&&role==='owner'?(S.invoices.some(i=>i.custId===c.id)?'<span class="hint">العميل ليه فواتير، فمينفعش يتمسح</span>':'<button class="btn danger" id="cDel">امسح العميل</button>'):'<span></span>'}<button class="btn pri" id="cSave">حفظ</button></div></div>`;
  $('#modal').hidden=false;
}
function readCust(){const c=editC;c.name=$('#cn').value.trim();c.page=$('#cpg').value;c.phone=$('#cph').value.trim();c.phone2=$('#cph2').value.trim();c.addr=$('#cad').value.trim();c.type=$('#cty').value;c.weekly=$('#cwk').checked;document.querySelectorAll('[data-spv]').forEach(i=>c.special[i.dataset.spv]=+i.value)}

/* ---------- PRODUCTS ---------- */
let qP='',bP='all',showHid=false;
function vProducts(){
  const brands=[...new Set(S.products.map(p=>p.brand))];
  const MPG=myPage(),PGS=MPG?PAGES.filter(p=>p.id===MPG):PAGES,stk=can('stock');
  const l=S.products.filter(p=>(bP==='all'||p.brand===bP)&&(!qP||norm(p.name).includes(norm(qP))||p.code.toLowerCase().includes(qP.toLowerCase()))&&(!MPG||(p.inPl!==false&&(p.prices[MPG]??p.prices.ol)!=null)));
  const ed=can('prices');
  const cell=(p,k)=>ed?`<input type="number" data-pp="${p.id}:${k}" value="${p.prices[k]??''}" placeholder="${k==='ol'?'':fmt(p.prices.ol??0)}">`:(p.prices[k]!=null?fmt(p.prices[k]):MPG?`<b>${fmt(p.prices.ol??0)}</b>`:`<span class="sub">${fmt(p.prices.ol??0)}</span>`);
  return `<div class="row" style="justify-content:space-between"><h2>الأصناف والأسعار</h2><div class="row"><select id="bP"><option value="all">كل الماركات</option>${brands.map(b=>`<option ${b===bP?'selected':''}>${esc(b)}</option>`).join('')}</select><input type="search" id="qP" placeholder="ابحث" value="${esc(qP)}"></div></div>
  <p class="hint" style="margin:0">${MPG?`${l.length} صنف بأسعار صفحتك (سعر القايمة). أسعار الكميات من زرار القايمة تحت.`:`${S.products.length} صنف. سعر أوت ليت هو الاستندر. لو خانة صفحة فاضية بتاخد سعر أوت ليت لحد ما تحط سعرها.${can('cost')?' التكلفة تقدر تدخّلها هنا وقت ما تحب.':''}`}</p>
  ${MPG?`<div class="row">${tierOpts()}<button class="btn pri" data-x="plPrint">🧾 قايمة الأسعار PDF</button></div>`:''}
  ${ed?`<div class="row"><select id="plP">${PAGES.map(p=>`<option value="${p.id}">${p.short}</option>`).join('')}</select>${tierOpts()}<button class="btn" data-x="plPrint">🧾 قايمة أسعار الصفحة PDF</button></div>${role==='owner'?tierCfg():''}`:''}
  ${ed?`<div class="addbar" style="margin:0"><div class="field" style="flex:2 1 200px"><label for="npN">صنف جديد</label><input type="text" id="npN" placeholder="اسم الصنف"></div><div class="field" style="flex:1 1 140px"><label for="npB">الماركة</label><input type="text" id="npB" list="blist" placeholder="اختياري"><datalist id="blist">${brands.map(b=>`<option value="${esc(b)}"></option>`).join('')}</datalist></div><div class="field" style="flex:0 0 120px"><label for="npP">سعر أوت ليت</label><input type="number" id="npP" min="0"></div><button class="btn pri" id="npAdd" style="align-self:flex-end">إضافة</button></div>`:''}
  ${ed&&(S.allProducts||[]).some(p=>p.hidden)?`<div class="row"><button class="btn sm ghost" data-x="hidTog">${showHid?'إخفاء':'عرض'} الأصناف المخفية (${S.allProducts.filter(p=>p.hidden).length})</button></div>`:''}
  ${showHid&&ed?`<div class="panel"><h3 style="margin:0 0 8px">الأصناف المخفية</h3>${S.allProducts.filter(p=>p.hidden).map(p=>`<div class="row" style="justify-content:space-between;padding:4px 0"><span>${esc(p.name)} <span class="sub">${esc(p.brand)}</span></span><button class="btn sm" data-x="pRestore" data-id="${p.id}">رجّعه</button></div>`).join('')}</div>`:''}
  <div class="tbl scroll"><table><thead><tr><th>الكود</th><th>الصنف</th>${PGS.map(p=>`<th>${MPG?'السعر':`<span class="pg" style="--pc:var(--p-${p.id})">${p.short}</span>`}</th>`).join('')}${can('cost')?'<th>التكلفة</th>':''}${stk?'<th class="n">المخزن</th>':''}${ed?'<th title="لو مش متعلّم، الصنف بيتباع بالطلب ومش بيتخصم من المخزن">متتبع</th><th title="لو مش متعلّم، الصنف مش بيتطبع في قايمة الأسعار اللي بتتبعت للعملاء. بيفضل شغال عادي في الفواتير والمخزن">في القايمة</th>':''}</tr></thead><tbody>
  ${l.map(p=>`<tr><td class="sub num">${p.code}</td><td><b>${esc(p.name)}</b>${ed?` <button class="btn sm ghost" data-x="pEdit" data-id="${p.id}" title="تعديل اسم الصنف" aria-label="تعديل اسم الصنف">✎</button>`:''}<div class="sub">${esc(p.brand)}</div></td>${PGS.map(pg=>`<td>${cell(p,pg.id)}</td>`).join('')}${can('cost')?`<td><input type="number" data-pc="${p.id}" value="${p.cost??''}" placeholder="ناقصة" style="${p.cost==null?'border-color:var(--warn)':''}"></td>`:''}${stk?`<td class="n">${p.track?p.stock:'<span class="sub">بالطلب</span>'}</td>`:''}${ed?`<td><input type="checkbox" data-trk="${p.id}" ${p.track?'checked':''} aria-label="متتبع في المخزن"></td><td><input type="checkbox" data-ipl="${p.id}" ${p.inPl!==false?'checked':''} aria-label="يظهر في قايمة الأسعار"></td>`:''}</tr>`).join('')}
  </tbody></table></div>`;
}
