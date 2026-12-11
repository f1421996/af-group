/* ---------- CANCELLED & QUOTE ---------- */
function vCancelled(){
  const l=S.cancelled.filter(i=>!fQ||norm(i.cust.name).includes(norm(fQ))||i.no.toLowerCase().includes(fQ.toLowerCase()));
  return `<div class="row" style="justify-content:space-between"><h2>الفواتير الملغية</h2><div class="row"><select id="fPay"><option value="">كل الفواتير</option><option value="due">عليها فلوس</option><option value="paid">مدفوعة</option><option value="cancelled" selected>الملغية (${S.cancelled.length})</option></select><input type="search" id="fQ" placeholder="اسم العميل أو الرقم" value="${esc(fQ)}"></div></div>
  <p class="hint" style="margin:0">الفواتير دي مش داخلة في المبيعات ولا الأرباح ولا حسابات العملاء.${role==='owner'?' تقدر ترجّع أي واحدة لو اتلغت بالغلط.':''}</p>
  <div class="tbl scroll"><table><thead><tr><th>الرقم</th><th>الصفحة</th><th>العميل</th><th>التاريخ</th><th class="n">الإجمالي</th><th>سبب الإلغاء</th><th>اتلغت</th><th></th></tr></thead><tbody>
  ${l.length?l.map(i=>`<tr><td class="num" dir="ltr" style="text-align:right">${esc(i.no)}</td><td>${pgTag(i.page)}</td><td>${esc(i.cust.name)}</td><td class="num">${dshow(i.date)}</td><td class="n">${fmt(i.lines.reduce((a,x)=>a+x.qty*x.price,0)+i.ship)}</td><td><span class="chip bad">${esc(i.reason||'—')}</span></td><td class="sub">${new Date(i.at).toLocaleDateString('ar-EG')}</td><td>${role==='owner'?`<button class="btn sm" data-x="cnUndo" data-id="${i.id}">رجّعها</button>`:''}</td></tr>`).join(''):'<tr><td colspan="8" class="empty">مفيش فواتير ملغية</td></tr>'}
  </tbody></table></div>`;
}
function quoteObj(){return {id:'quote',quote:true,page:D.page,no:'—',date:D.date||today(),cust:{name:D.cust.name||'—',phone:D.cust.phone,phone2:D.cust.phone2,addr:D.cust.addr},ship:+D.ship||0,prev:+D.prev||0,lines:D.lines.filter(l=>l.pid).map(l=>{const p=prod(l.pid);return {pid:l.pid,name:p.name,qty:+l.qty,price:+l.price,cost:p.cost}})}}
function showQuote(){
  const i=quoteObj();const sub=invSub(i),tot=sub+i.ship;let cost=0,miss=0;i.lines.forEach(l=>{if(l.cost==null)miss++;else cost+=l.qty*l.cost});
  $('#modal').innerHTML=`<div class="mbox"><div class="row" style="justify-content:space-between"><div><h2>عرض سعر</h2><div class="sub">${pgTag(i.page)} · ${esc(i.cust.name)} · مش متسجل ومش بيأثر على المخزن</div></div>
   <div class="row"><button class="btn sm" data-x="qSave">💾 احفظ العرض</button><button class="btn sm" data-x="qWA">📲 واتساب</button><button class="btn sm pri" data-x="qPrint">اطبع / PDF</button><button class="btn sm" data-close="1">رجوع للفاتورة</button></div></div>
   <div class="grid g4"><div class="panel kpi"><small>الإجمالي</small><b class="num">${fmt(tot)} ج</b><span>${invPcs(i)} قطعة${i.ship?` · شحن ${fmt(i.ship)}`:''}</span></div>
   ${role==='owner'?`<div class="panel kpi"><small>التكلفة</small><b class="num">${fmt(cost)} ج</b><span>${miss?`${miss} صنف من غير تكلفة`:'كل الأصناف ليها تكلفة'}</span></div><div class="panel kpi"><small>الربح المتوقع</small><b class="num" style="color:${sub-cost<0?'var(--bad)':'var(--ok)'}">${fmt(sub-cost)} ج</b><span>${sub?`هامش ${Math.round((sub-cost)/sub*100)}%`:''}</span></div>`:''}</div>
   <div class="a4wrap" id="a4wrap">${tpl(i)}</div>
   <p class="hint">لو العميل وافق، ارجع للفاتورة واضغط "احفظ الفاتورة".</p></div>`;
  $('#modal').hidden=false;fitA4();
}
document.addEventListener('click',async e=>{
  if(OP)return;const b=e.target.closest('[data-x]');if(!b)return;const x=b.dataset.x,id=b.dataset.id;
  if(x==='cnOpen'){const box=$('#cnBox');box.hidden=!box.hidden;return}
  if(x==='cnQuick'){showInvoice(id);const box=$('#cnBox');if(box){box.hidden=false;box.scrollIntoView({block:'center'})}return}
  if(x==='cnDo'){const r=$('#cnT').value.trim()||$('#cnR').value;if(!r){toast('اكتب سبب الإلغاء');return}
    const ok=await act(()=>q(sb.rpc('cancel_invoice',{p_id:id,p_reason:r})),'اتلغت الفاتورة ورجعت الكميات للمخزن');if(ok){await loadAll();$('#modal').hidden=true;render()}return}
  if(x==='cnUndo'){const ok=await act(()=>q(sb.rpc('restore_invoice',{p_id:id})),'رجعت الفاتورة');if(ok){await loadAll();render()}return}
  if(x==='quote')return showQuote();
  if(x==='qSave'){const i=quoteObj();if(!i.lines.length){toast('ضيف أصناف الأول');return}if(!D.cust.name.trim()){toast('اكتب اسم العميل الأول');return}
    const row={page_id:D.page,customer_id:D.cust.id||null,cust:{name:D.cust.name.trim(),phone:D.cust.phone||'',phone2:D.cust.phone2||'',addr:D.cust.addr||''},lines:D.lines.filter(l=>l.pid).map(l=>({pid:l.pid,name:prod(l.pid)?.name||l.raw||'',qty:+l.qty,price:+l.price,g:(l.g!=null&&l.g!=='')?+l.g:null})),ship:+D.ship||0,total:r2(invSub(i)+i.ship),created_name:ME?.name||null};
    const ok=await act(()=>q(D.fromQuote?sb.from('quotes').update(row).eq('id',D.fromQuote):sb.from('quotes').insert(row)),'اتحفظ عرض السعر · هتلاقيه في "الطلبات"');if(ok===false)return;await loadAll();$('#modal').hidden=true;render();return}
  if(x==='qLoad'){const Q=(S.quotes||[]).find(z=>z.id===id);if(!Q)return;if(D&&D.lines.length&&!confirm('فيه فاتورة مفتوحة مش محفوظة. تستبدلها بعرض السعر؟'))return;
    newDraft(Q.page_id);D.fromQuote=Q.id;D.cust={id:Q.customer_id&&S.customers.some(c=>c.id===Q.customer_id)?Q.customer_id:null,name:Q.cust?.name||'',phone:Q.cust?.phone||'',phone2:Q.cust?.phone2||'',addr:Q.cust?.addr||''};
    D.lines=(Q.lines||[]).map(l=>({pid:prod(l.pid)?l.pid:null,raw:l.name,qty:l.qty,price:l.price,g:l.g??null,g0:l.g??null,auto:false,how:prod(l.pid)?'exact':'none',sugg:[]}));D.ship=+Q.ship||0;go('new');toast('اتحمّل عرض السعر · راجعه واحفظه كفاتورة');return}
  if(x==='qDel'){if(!confirm('تحذف عرض السعر ده؟'))return;const ok=await act(()=>q(sb.from('quotes').update({status:'cancelled'}).eq('id',id)),'اتحذف العرض');if(ok===false)return;await loadAll();render();return}
  if(x==='qPrint'){const i=quoteObj();return printHTML(tpl(i),`عرض سعر - ${i.cust.name.replace(/[\\/:*?"<>|]/g,'')} - ${i.date}`)}
  if(x==='qWA'){const i=quoteObj();const t=`أهلاً ${i.cust.name} 🌸\nده عرض السعر من ${PG[i.page].name}:\n`+i.lines.map(l=>`• ${l.name} × ${l.qty} = ${fmt(l.qty*l.price)}`).join('\n')+(i.ship?`\nالشحن: ${fmt(i.ship)}`:'')+`\nالإجمالي: ${fmt(invSub(i)+i.ship)} ج\nلو تمام نأكد الطلب 🙏`;
    if(i.cust.phone)waOpen(i.cust.phone,t);else window.open('https://wa.me/?text='+encodeURIComponent(t),'_blank');return}
});
