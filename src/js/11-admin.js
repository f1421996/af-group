/* ---------- customers save (cloud) ---------- */
async function saveCustomer(c){
  const row={page_id:c.page,name:c.name,phone:c.phone,phone2:c.phone2,addr:c.addr,type:c.type,weekly:c.weekly};
  const ok=await act(async()=>{
    let id=c.id;
    if(id){await q(sb.from('customers').update(row).eq('id',id))}else{id=(await q(sb.from('customers').insert(row).select('id').single())).id}
    if(can('prices')){
      const old=cust(c.id)?.special||{};const now=c.type==='vip'?c.special:{};
      const del=Object.keys(old).filter(k=>!(k in now));
      if(del.length)await q(sb.from('customer_prices').delete().eq('customer_id',id).in('product_id',del));
      const up=Object.entries(now).map(([pid,price])=>({customer_id:id,product_id:pid,price:+price}));
      if(up.length)await q(sb.from('customer_prices').upsert(up));
    }
    c.id=id;return id;
  });
  if(!ok)return;
  await loadAll();$('#modal').hidden=true;cPage=c.page;
  if(D&&D.cust.id===c.id){D.cust={id:c.id,name:c.name,phone:c.phone,phone2:c.phone2,addr:c.addr};refreshAuto()}
  render();toast('اتحفظ العميل');
}

/* ---------- users (owner) ---------- */
let USERS=null;
const RN={owner:'مالك (كل حاجة)',billing:'حساب الفواتير',stock:'موظف المخزن',maker:'عامل تصنيع',page:'صاحب صفحة'};
async function fnUsers(body){
  async function call(){const {data:{session}}=await sb.auth.getSession();const h=session?{Authorization:'Bearer '+session.access_token}:{};const {data,error}=await sb.functions.invoke('admin-users',{body,headers:h});if(error){let m=error.message;try{const j=await error.context.json();m=j.error||m}catch(e){logErr('quiet',e,'11.1')}const e=new Error(m);e.code=m;throw e}if(data&&data.error){const e=new Error(data.error);e.code=data.error;throw e}return data}
  try{return await call()}catch(e){
    if(e.code==='not_signed_in'){const {data,error}=await sb.auth.refreshSession();if(!error&&data&&data.session){try{return await call()}catch(e2){if(e2.code!=='not_signed_in')throw e2}}toast('الجلسة انتهت، سجّل دخول تاني');try{await sb.auth.signOut()}catch(e){logErr('quiet',e,'11.2')}setTimeout(()=>location.reload(),900);throw new Error('الجلسة انتهت، سجّل دخول تاني')}
    throw e}
}
async function loadUsers(){try{USERS=(await fnUsers({action:'list'})).users}catch(e){USERS=[];toast(errMsg(e))}render()}
function vUsers(){
  if(USERS===null){loadUsers();return '<h2>المستخدمين</h2><div class="empty">جاري التحميل…</div>'}
  const uname=e=>e.endsWith('@pages.local')?e.replace('@pages.local',''):e;
  return `<h2>المستخدمين</h2>
  <div class="panel"><h3>مستخدم جديد</h3>
   <div class="cgrid"><div class="field"><label for="uN">الاسم</label><input type="text" id="uN" placeholder="مثلاً: أحمد المخزن"></div>
   <div class="field"><label for="uU">رقم تليفونه (للدخول)</label><input type="text" id="uU" dir="ltr" inputmode="tel" placeholder="01012345678 أو اسم" autocomplete="off"></div>
   <div class="field"><label for="uP">كلمة السر</label><input type="text" id="uP" dir="ltr" placeholder="6 حروف على الأقل" autocomplete="off"></div>
   <div class="field"><label for="uR">الصلاحية</label><select id="uR"><option value="billing">حساب الفواتير</option><option value="stock">موظف المخزن</option><option value="maker">عامل تصنيع</option><option value="page">صاحب صفحة</option><option value="owner">مالك (كل حاجة)</option></select></div>
   <div class="field" id="uPgF" hidden><label for="uPg">الصفحة</label><select id="uPg">${PAGES.map(p=>`<option value="${p.id}">${p.short}</option>`).join('')}</select></div>
   <div class="field" style="justify-content:flex-end"><button class="btn pri" id="uCreate">إنشاء المستخدم</button></div></div>
   <p class="hint">ابعت لكل واحد اسم الدخول وكلمة السر بتوعه، ويدخل من نفس اللينك.</p></div>
  <div class="tbl"><table><thead><tr><th>الاسم</th><th>اسم الدخول</th><th>الصلاحية</th><th>الحالة</th><th></th></tr></thead><tbody>
  ${USERS.map(u=>`<tr><td><b>${esc(u.name)}</b>${u.id===ME.id?' <span class="chip acc">إنت</span>':''}</td><td dir="ltr" style="text-align:right">${esc(uname(u.email))}</td><td>${RN[u.role]}${u.page_id?' · '+pgTag(u.page_id):''}</td><td>${u.active?'<span class="chip ok">شغال</span>':'<span class="chip bad">موقوف</span>'}</td>
   <td><div class="row" style="gap:6px">${u.id!==ME.id?`<button class="btn sm ${u.active?'danger':''}" data-utoggle="${u.id}">${u.active?'إيقاف':'تشغيل'}</button>`:''}<button class="btn sm" data-upass="${u.id}">كلمة سر جديدة</button></div></td></tr>`).join('')}
  </tbody></table></div>`;
}
async function createUser(){
  const b={action:'create',name:$('#uN').value.trim(),username:normUser($('#uU').value),password:$('#uP').value,role:$('#uR').value,page_id:$('#uPg').value};
  if(!b.name||!b.username||b.password.length<6){toast('كمّل البيانات (كلمة السر 6 حروف على الأقل)');return}
  const r=await act(()=>fnUsers(b));if(!r)return;toast(`اتعمل المستخدم. اسم الدخول: ${b.username}`);USERS=null;render();
}
async function toggleUser(id){const u=USERS.find(x=>x.id===id);const ok=await act(()=>fnUsers({action:'update',id,active:!u.active}),u.active?'اتوقف المستخدم':'اتشغل المستخدم');if(ok){USERS=null;render()}}
async function resetPass(id){
  const box=document.querySelector(`[data-upass="${id}"]`).parentElement;
  if(!box.querySelector('input')){box.insertAdjacentHTML('beforeend','<input type="text" dir="ltr" placeholder="كلمة السر الجديدة" style="width:150px"><button class="btn sm pri" data-upass-save="1">حفظ</button>');box.querySelector('[data-upass-save]').onclick=async()=>{const p=box.querySelector('input').value;if(p.length<6){toast('6 حروف على الأقل');return}const ok=await act(()=>fnUsers({action:'update',id,password:p}),'اتغيرت كلمة السر');if(ok){USERS=null;render()}};}
}

/* ---------- backup (owner) ---------- */
async function backup(){
  try{await lib("xlsx")}catch(e){toast("مكتبة Excel مش اتحملت، اتأكد من النت");return}
  const pn=id=>PG[id]?.short||id;
  const wb=XLSX.utils.book_new();
  const add=(name,rows)=>XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(rows.length?rows:[{'':'فاضي'}]),name);
  add('الفواتير',S.invoices.map(i=>({'الرقم':i.no,'الصفحة':pn(i.page),'التاريخ':i.date,'العميل':i.cust.name,'الهاتف':i.cust.phone,'العنوان':i.cust.addr,'القطع':invPcs(i),'المجموع':invSub(i),'الشحن':i.ship,'الإجمالي':invTot(i),'الربح':invProfit(i).p})));
  add('سطور الفواتير',S.invoices.flatMap(i=>i.lines.map(l=>({'الرقم':i.no,'التاريخ':i.date,'الصنف':l.name,'الكمية':l.qty,'السعر':l.price,'الإجمالي':l.qty*l.price,'التكلفة':l.cost}))));
  add('العملاء',S.customers.map(c=>({'الصفحة':pn(c.page),'الاسم':c.name,'الهاتف':c.phone,'رقم إضافي':c.phone2,'العنوان':c.addr,'النوع':c.type==='vip'?'مميز':'استندر','أسبوعي':c.weekly?'نعم':''})));
  add('الأصناف',S.products.map(p=>({'الكود':p.code,'الماركة':p.brand,'الصنف':p.name,'أوت ليت':p.prices.ol,'إيما بلوم':p.prices.eb,'الماجيك':p.prices.mg,'الرضوان':p.prices.rd,'دينار':p.prices.dn,'التكلفة':p.cost,'المخزن':p.track?p.stock:'بالطلب'})));
  add('الدفعات',S.payments.filter(p=>!p.void).map(p=>({'التاريخ':p.date,'العميل':cust(p.custId)?.name||'','المبلغ':p.amount,'الطريقة':METHODS[p.method]||p.method,'الفاتورة':S.invoices.find(i=>i.id===p.invId)?.no||'','ملاحظة':p.note})));
  add('المرتجعات',S.returns.flatMap(r=>r.lines.map(l=>({'التاريخ':r.date,'الفاتورة':S.invoices.find(i=>i.id===r.invId)?.no||'','الصنف':l.name,'الكمية':l.qty,'السعر':l.price,'السبب':r.note}))));
  add('الخزنة',cashLedger().map(x=>({'التاريخ':x.date,'النوع':CK[x.kind][0],'الوصف':x.desc,'الخزنة':METHODS[x.m]||x.m,'المبلغ':x.amt})));
  add('المصاريف',S.expenses.filter(e=>!e.void).map(e=>({'التاريخ':e.date,'البند':e.category,'المبلغ':e.amount,'الصفحة':e.page?pn(e.page):'الكل','ملاحظة':e.note})));
  add('أرصدة العملاء',S.customers.map(c=>({'الصفحة':pn(c.page),'العميل':c.name,'الهاتف':c.phone,'الرصيد':custBal(c)})).filter(x=>x['الرصيد']!==0));
  XLSX.writeFile(wb,`نسخة احتياطية - ${today()}.xlsx`);toast('اتنزلت النسخة الاحتياطية');
}
