/* ---------- feature click/change handlers (inside the app) ---------- */
document.addEventListener('click',async e=>{
  if(OP)return;const b=e.target.closest('[data-x]');if(!b)return;const x=b.dataset.x,id=b.dataset.id;
  if(x==='invWA')return sendInvoiceWA(id);
  if(x==='invSortTog'){try{localStorage.setItem('af_invsort',invSortOn()?'orig':'fam')}catch(e){}toast(invSortOn()?'الأصناف مجمّعة حسب النوع':'الأصناف بترتيب الكتابة');return showInvoice(id)}
  if(x==='stkCopy'){const i=S.invoices.find(v=>v.id===id);if(i)printHTML(stkCopyHTML(i),'نسخة المخزن - '+i.no);return}
  if(x==='invPay'){const box=$('#invPayBox');box.hidden=!box.hidden;return}
  if(x==='invRet'){const box=$('#invRetBox');box.hidden=!box.hidden;return}
  if(x==='retSave')return saveReturn(id);
  if(x==='stSave'){const ok=await addPayment(stmtCust,+$('#stAmt').value,$('#stMth').value,$('#stNote').value.trim());if(ok){render();showStatement(stmtCust)}return}
  if(x==='stWA'){const c=cust(stmtCust),bal=custBal(c);if(!c.phone){toast('العميل مالوش رقم');return}waOpen(c.phone,bal>0?`أهلاً ${c.name} 🌸\nحبينا نفكّرك إن الرصيد المستحق عند حضرتك ${fmt(bal)} ج.\nلو محتاج كشف الحساب نبعتهولك. شكراً 🙏`:`أهلاً ${c.name} 🌸\nحسابك معانا متسدد بالكامل. شكراً لتعاملك 🙏`);return}
  if(x==='stPrint'){const c=cust(stmtCust);return printHTML(stmtHTML(c),`كشف حساب ${c.name} - ${today()}`)}
  if(x==='gsOpen')return gsOpen();
  if(x==='stmt')return showStatement(id);
  if(x==='earnPDF'){const [pg,ym]=id.split('|');const P=(S.earn?.pages||[]).find(p=>p.page===pg);const m=(P?.closed||[]).find(c=>c.ym===ym);if(!m){toast('مفيش بيانات للشهر ده');return}earnPDF(pg,ym,PG[pg]?.name||'',m.earning,m.pcs);return}
  if(x==='ppSave'){const el=b.closest('.row')?.querySelector('input[id^="pp_"]')||$('#pp_'+id);const raw=el?el.value.trim():'';const v=raw===''?null:+raw;if(v!=null&&!(v>=0)){toast('رقم غلط');return}const ok=await act(()=>q(sb.rpc('set_invoice_page_profit',{p_id:id,p_pc:v})),v==null?'اتشالت':'اتحفظ ربح القطعة');if(ok){const iv=S.invoices.find(x=>x.id===id);if(iv)iv.pp=v;S.earn=await q(sb.rpc('page_earnings')).catch(()=>S.earn);const mo=$('#modal');const open=mo&&!mo.hidden&&iv;render();if(open)showInvoice(iv.id)}return}
  if(x==='closeMonth'){const ym=$('#closeYm').value;if(b.dataset.arm!=='1'){b.dataset.arm='1';b.textContent='تأكيد قفل '+monthName(ym);return}const ok=await act(()=>q(sb.rpc('close_page_month',{p_ym:ym,p_method:$('#closeM').value})),'اتقفل الشهر واتسجلت أرباح الصفحات كمصروف');if(ok){await loadAll();render()}return}
  if(x==='remind'){const c=cust(id);if(!c?.phone){toast('العميل مالوش رقم');return}waOpen(c.phone,`أهلاً ${c.name} 🌸\nنجهزلك أوردر الأسبوع ده من ${PG[c.page].name}؟ ابعتلنا الأصناف والكميات ونجهزهولك على طول.`);return}
  if(x==='owedWA'){const c=cust(id),bal=custBal(c);if(!c?.phone){toast('العميل مالوش رقم');return}waOpen(c.phone,`أهلاً ${c.name} 🌸\nحبينا نفكّرك إن الرصيد المستحق عند حضرتك ${fmt(bal)} ج. شكراً 🙏`);return}
  if(x==='supCopy'||x==='supWA'){const t=supplierText(reorderList());if(x==='supWA'){window.open('https://wa.me/?text='+encodeURIComponent(t),'_blank');return}try{await navigator.clipboard.writeText(t);toast('اتنسخت الطلبية')}catch(_){toast('مقدرتش أنسخ. انسخها يدوي')}return}
  if(x==='countOn'){countMode=true;CNT={};stV='stock';stF='all';stLim=40;cntF=avRows().oil.concat(avRows().emp).some(r=>r.raw<0)?'neg':'all';cntZero=false;return render()}
  if(x==='cntF'){cntF=id==='neg'?'neg':'all';if(cntF==='neg')cntZero=false;stLim=40;return render()}
  if(x==='stGo'){const [v,f]=id.split(':');countMode=false;stV=v;stF=f||'act';if(v==='stock'&&AVF[f])avF=f;stLim=40;qS='';return tab==='stock'?render():go('stock')}
  if(x==='stMore'){stLim+=40;return render()}
  if(x==='qpOn'){qpOn=true;qpSkip=new Set();render();setTimeout(()=>{const n=$('#qpE:not([disabled])')||$('#qpO');if(n)n.focus()},60);return}
  if(x==='qpOff'){qpOn=false;return render()}
  if(x==='qpReset'){qpSkip=new Set();return render()}
  if(x==='qpSkip'){qpSkip.add(id);render();setTimeout(()=>{const n=$('#qpE:not([disabled])')||$('#qpO');if(n)n.focus()},60);return}
  if(x==='qpSave')return qpSave(id);
  if(x==='sgAll'){const v=$('#sgAllV').value;if(v===''){toast('اكتب التركيز الأول');return}const i=S.invoices.find(z=>z.id===id);const L=i.lines.filter(l=>l.lid&&l.grams==null);
    act(async()=>{for(const l of L)await q(sb.rpc('set_line_grams',{p_line:l.lid,p_grams:Math.max(0,+v)}))},`اتثبت ${fmtG(+v)} جم على ${L.length} صنف`).then(async ok=>{if(ok){await loadAll();showInvoice(id);soft()}});return}
  if(x==='recost'){const all=$('#rcP').value==='all';const f=all?null:today().slice(0,7)+'-01';act(()=>q(sb.rpc('recost_lines',{p_from:f,p_to:null})),'').then(async n=>{if(n===false)return;await loadAll();render();toast(`اتعاد حساب ${n||0} سطر بالأسعار الحالية`)});return}
  if(x==='countOff'){countMode=false;return render()}
  if(x==='countSave')return saveCount2();
  if(x==='cntSheet'){printHTML(countSheetHTML(),'ورقة جرد '+today());return}
  if(x==='cntPaste')return cntPasteApply();
  if(x==='avOpen'){const [k2,i2]=id.split(':');return avDetail(k2,i2)}
  if(x==='rfOpen'){RF={};return rfModal()}
  if(x==='rfG'){rfSync();RF.g=id;return rfModal()}
  if(x==='rfSave')return rfSave();
  if(x==='rdOpen'){const [a,g]=id.split('|');return rdDetail(a,g)}
  if(x==='rdSet'){const [a,g]=id.split('|');const v=+$('#rdQ').value;if(!(v>=0))return;const ok=await act(()=>q(sb.rpc('ready_set',{p_product:a,p_grams:+g,p_qty:v})),'اتظبط العدد');if(ok){$('#modal').hidden=true;await loadAll();render()}return}
  if(x==='rpMonth'){rpPer=id;[rpFrom,rpTo]=periodRange(id);render();window.scrollTo({top:0,behavior:'smooth'});return}
  if(x==='weekWA'){window.open('https://wa.me/?text='+encodeURIComponent(weekText()),'_blank');return}
  if(x==='exAdd'){const a=+$('#exA').value;if(!(a>0)){toast('اكتب المبلغ');return}const cat=readCat('exC','exCn');if(!cat){toast('اكتب اسم البند');return}const ok=await act(()=>q(sb.from('expenses').insert({category:cat,amount:a,date:$('#exD').value||today(),page_id:$('#exP').value||null,method:$('#exM')?.value||'cash',note:$('#exN').value.trim()})),'اتسجل المصروف');if(ok){csMode=null;await loadAll();render()}return}
  if(x==='exVoid'){if(b.dataset.arm!=='1'){b.dataset.arm='1';b.textContent='متأكد؟';return}const ok=await act(()=>q(sb.from('expenses').update({void:true}).eq('id',id)),'اتلغى المصروف');if(ok){await loadAll();render()}return}
  if(x==='ordConv')return convertOrder(id);
  if(x==='ordRej'){if(b.dataset.arm!=='1'){b.dataset.arm='1';b.textContent='متأكد؟';return}const ok=await act(()=>q(sb.from('orders').update({status:'rejected'}).eq('id',id)),'اترفض الطلب');if(ok){await loadAll();render()}return}
  if(x==='lkAdd'){const page=myPage()||$('#lkP').value,cid=$('#lkC').value||null;const c=cid&&cust(cid);if(c&&c.page!==page){toast(`العميل ده تبع ${PG[c.page].short}، اختار صفحته`);return}
    const pin=cid&&$('#lkPinOn')?.checked?String(1000+Math.floor(Math.random()*9000)):null;
    const ok=await act(()=>q(sb.from('order_links').insert({page_id:page,customer_id:cid,label:$('#lkL').value.trim()||(c?c.name:'لينك عام'),pin})),pin?`اتعمل اللينك · الرقم السري ${pin}`:'اتعمل اللينك');if(ok){await loadAll();render()}return}
  if(x==='lkCopy'){try{await navigator.clipboard.writeText(linkURL(id));toast('اتنسخ اللينك')}catch(_){toast('مقدرتش أنسخ. انسخه يدوي')}return}
  if(x==='lkWA'){const l=S.links.find(v=>v.token===id),c=cust(l.custId);waOpen(c.phone,`أهلاً ${c.name} 🌸\nده لينك الطلب الخاص بيك من ${PG[l.page].name}، فيه أسعارك الخاصة ورصيدك، وتقدر تختار الأصناف والكميات وتبعت طلبك على طول:\n${linkURL(id)}${l.pin?'\n\n🔒 اللينك محمي برقم سري هبعتهولك في رسالة لوحده. متشاركش اللينك مع حد.':''}`);if(l.pin)setTimeout(()=>toast(`ابعتله الرقم السري ${l.pin} في رسالة تانية`),400);return}
  if(x==='lkTog'){const l=S.links.find(v=>v.token===id);const ok=await act(()=>q(sb.from('order_links').update({active:!l.active}).eq('token',id)),l.active?'اتوقف اللينك':'اتشغل اللينك');if(ok){await loadAll();render()}return}
  if(x==='pEdit')return pEditOpen(id);
  if(x==='pmPick'){const t=prod(id);if(t&&$('#pmT')){$('#pmT').value=t.name;const mb=document.querySelector('[data-x=pMerge]');if(mb){mb.dataset.arm='';mb.textContent='ادمج'}}return}
  if(x==='pMerge'){const p=prod(id);const tn=($('#pmT')?.value||'').trim();const t=S.products.find(z=>z.name===tn&&z.id!==id);if(!p)return;if(!t){toast('اختار الصنف الأساسي من القايمة');return}
    if(t.stock_of){toast(`"${t.name}" مربوط على صنف تاني، اختار الأساسي`);return}
    if(b.dataset.arm!==t.id){b.dataset.arm=t.id;b.textContent=`متأكد؟ "${p.name}" ← "${t.name}"`;return}
    const r=await act(()=>q(sb.rpc('merge_products',{p_keep:t.id,p_old:p.id,p_name:null})));if(!r)return;
    $('#modal').hidden=true;await loadAll();render();toast(`اتدمج "${p.name}" في "${t.name}" · اتنقل ${fmt(+r.qty_moved||0)} قطعة و${fmt(r.lines||0)} سطر فواتير`);return}
  if(x==='peSug'){const r=rcp(b.dataset.src)||{};const m=(S.materials||[]).find(z=>z.id===r.oil);if(m){$('#peM').value=m.name;$('#peO').value=(S.mcost||{})[m.id]??'';}if(r.grams&&!$('#peG').value)$('#peG').value=fmtG(r.grams);if(!$('#peX').value)$('#peX').value=r.extra||15;b.closest('.pesug').remove();return peLive()}
  if(x==='hidTog'){showHid=!showHid;return soft()}
  if(x==='pHide'){const p=prod(id);if(!p)return;if(b.dataset.arm!=='1'){b.dataset.arm='1';b.textContent=`متأكد؟ "${p.name}" هيتشال من القوايم`;return}
    const ok=await act(()=>q(sb.rpc('remove_product',{p_id:p.id})),`اتمسح "${p.name}" (الفواتير القديمة زي ما هي)`);if(ok){$('#modal').hidden=true;await loadAll();render()}return}
  if(x==='pRestore'){const ok=await act(()=>q(sb.rpc('restore_product',{p_id:id})),'اتسترجع الصنف');if(ok){await loadAll();render()}return}
  if(x==='pEditSave')return pEditSave(id);
  if(x==='plPrint'){const page=myPage()||$('#plP')?.value||'ol';const T={ol:'THE OUTLET - Prices',eb:'Imma Bloom - مختارات العطور',mg:'الماجيك - كتالوج الأسعار',rd:'الرضوان - أسعار الجملة',dn:'DINAR - La Collection',el:'ELITE PE - Price List'};const tv=+($('#plT')?.value||0);if(tv){act(()=>q(sb.rpc('tier_pricelist',{p_page:page,p_tier:tv}))).then(R=>{if(!R||!Array.isArray(R))return;if(!R.length){toast('مفيش أصناف ليها سعر في الصفحة دي');return}printHTML(priceListHTML(page,{no:tv,items:R.map(r=>({n:r.name,b:(r.brand||'').trim()||'متنوع',pr:+r.price}))}),`${PG[page].name} - ${tierName(page,tv)}`)});return}return printHTML(priceListHTML(page),T[page]||PG[page].name)}
  if(x==='invPaySave'){const i=S.invoices.find(v=>v.id===id);const ok=await addPayment(i.custId,+$('#ipAmt').value,$('#ipMth').value,$('#ipNote').value.trim(),i.id);if(ok){render();showInvoice(i.id)}return}
});
document.addEventListener('change',e=>{
  if(OP)return;const t=e.target;
  if(t.id==='rpFrom'){rpFrom=t.value;rpPer='custom';return soft()}if(t.id==='rpTo'){rpTo=t.value;rpPer='custom';return soft()}
  if(t.id==='rpPer'){rpPer=t.value;if(rpPer!=='custom')[rpFrom,rpTo]=periodRange(rpPer);return soft()}
  if(t.id==='rpYear'){rpYear=t.value;return soft()}
  if(t.id==='paid'&&D){D.paid=t.value===''?null:Math.max(0,+t.value);return soft()}
});
