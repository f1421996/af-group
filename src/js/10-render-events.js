/* ---------- render & events ---------- */
let ptrDown=false,pendR=false;
addEventListener('pointerdown',()=>{ptrDown=true},true);
['pointerup','pointercancel'].forEach(ev=>addEventListener(ev,()=>setTimeout(()=>{ptrDown=false;if(pendR){pendR=false;render()}},0),true));
function soft(){if(ptrDown){pendR=true;return}setTimeout(()=>{if(ptrDown)pendR=true;else render()},0)}
function focusKey(el){if(!el||el===document.body)return null;if(el.id)return '#'+el.id;for(const k of ['sg','ln','lq','lp','lg','pp','pc','spv','pru','trk','mc','madj','fa','conc','oc','xc','cnt','ocnt']){if(el.dataset&&el.dataset[k]!=null)return `[data-${k}="${el.dataset[k]}"]`}return null}
/* v97: label the cells of wide tables so the phone layout can show them as cards */
function tblCards(root){try{(root||document).querySelectorAll('#main .tbl>table:not(.nocard)').forEach(t=>{
  const th=[...t.querySelectorAll(':scope>thead th')];if(th.length<4||t.querySelector('input,select,textarea')){t.classList.remove('tc');return}
  const L=th.map(h=>h.textContent.trim());t.classList.add('tc');
  t.querySelectorAll(':scope>tbody>tr').forEach(r=>{[...r.children].forEach((d,i)=>{if(d.colSpan>1)return;if(d.dataset.l==null)d.dataset.l=L[i]||'';if((d.textContent||'').trim().length>34&&i>0)d.classList.add('w2')})})})}catch(e){}}
(()=>{let q=0;const run=()=>{q=0;tblCards()};const go=()=>{if(!q)q=requestAnimationFrame(run)};
  const start=()=>{const m=document.getElementById('main');if(!m)return;new MutationObserver(go).observe(m,{childList:true,subtree:true});go()};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start()})();
function render(){{const g=document.getElementById('gsBtn');if(g)g.hidden=!ME||ME.role==='maker'}
  const ae=document.activeElement;const keep=focusKey(ae);
  const keepVal=ae&&(ae.tagName==='INPUT'||ae.tagName==='TEXTAREA')&&['pSearch','pQty','pPrice','pasteTxt','npN','npB','npP','buyN','buyQ','buyC','paid','ship','prev','gAll','ePrice','mbQ','mbT','maN','rcS','rbG','rbX'].includes(ae.id)?{v:ae.value,s:ae.selectionStart}:null;
  nav();
  const an=$('#appname');if(an){const MP=myPage();an.innerHTML=MP?`<i><span style="background:var(--p-${MP})"></span></i>${esc(PG[MP].name)}`:`<i>${PAGES.map(p=>`<span style="background:var(--p-${p.id})"></span>`).join('')}</i>AF Group`}
  $('#who').textContent=ME?ME.name:'';pvBtnSync();
  const v={home:vHome,new:vNew,invoices:vInvoices,orders:()=>quotesPanel()+vOrders(),fulfill:vFulfill,customers:vCustomers,products:vProducts,stock:vStock,collect:vCollect,follow:vFollow,ads:vAds,sup:()=>vSup()+supCmp(),prod:vProd,assets:vAssets,work:vWork,deliver:vDeliver,mats:vMats,make:vMake,team:vTeam,reports:vReports,cash:vCash,users:vUsers,earn:vEarn,short:()=>mopenPanel()+vShort(),plan:vPlan}[tab];
  $('#main').innerHTML=ovrBar()+msgBar()+noteBar()+v();
  if(keep){const el=document.querySelector('#main '+keep)||(keep.startsWith('#')?document.querySelector(keep):null);if(el&&!el.closest('#modal')){if(keepVal){el.value=keepVal.v;try{el.setSelectionRange(keepVal.s,keepVal.s)}catch(_){}}el.focus({preventScroll:true});if(el.id==='pSearch'&&el.value.trim())drawAC()}}
}
document.addEventListener('click',async e=>{
  if(OP)return;const t=e.target.closest('button,tr[data-inv],tr[data-tab]');if(!t||t.dataset.x)return;
  const d=t.dataset;
  if(d.ac) return pickAC(d.ac);
  if(d.print) return printInvoice(d.print);
  if(t.id==='logout'){doLogout();return}
  if(t.id==='refresh'){loadAll().then(()=>{render();toast('اتحدّثت البيانات')}).catch(e=>toast(errMsg(e)));return}
  if(t.id==='backup') return backup();
  if(t.id==='uCreate') return createUser();
  if(d.utoggle) return toggleUser(d.utoggle);
  if(d.upass) return resetPass(d.upass);
  if(d.editinv) return editInvoice(d.editinv);
  if(t.id==='payAll'){D.paid=D.editId?r2(D.lines.reduce((a,l)=>a+(+l.qty)*(+l.price),0)+(+D.ship||0)+(+D.prev||0)):null;return render()}
  if(t.id==='payNone'){D.paid=0;return render()}
  if(t.id==='gAllBtn'){const v=$('#gAll').value;if(v===''){toast('اكتب التركيز الأول');return}D.lines.forEach(l=>{if(l.pid)l.g=Math.max(0,+v)});return render()}
  if(t.id==='cancelEdit'){newDraft(D.page);return render()}
  if(d.wk){wkMode=d.wk;return render()}
  if(d.stv){stV=d.stv;stF='act';stLim=40;qS='';return render()}
  if(d.stf){stF=d.stf;stLim=40;return render()}
  if(d.avk){stK=d.avk;stLim=40;return render()}
  if(d.avf){avF=d.avf;stLim=40;return render()}
  if(d.buyk){$('#buyK').value=d.buyk;$('#buyK').dispatchEvent(new Event('change',{bubbles:true}));t.parentNode.querySelectorAll('button').forEach(z=>z.classList.toggle('on',z===t));return}
  if(d.ffpg!=null){ffPg=d.ffpg;return render()}
  if(d.tab) return go(d.tab);
  if(d.page){if(myPage())return;if(d.page!==D.page){D.page=d.page;D.cust.id=null;linkCust();D.tierNo=null;D.lines.forEach(l=>{delete l.tier;delete l.tp})}return render()}
  if(d.cpage){cPage=d.cpage;return render()}
  if(d.repeat){$('#modal').hidden=true;return repeatLast(d.repeat)}
  if(d.newcust) return custModal(null,cPage);
  if(d.editc) return custModal(d.editc);
  if(d.close){$('#modal').hidden=true;return}
  if(d.ldel!=null){D.lines.splice(+d.ldel,1);return render()}
  if(d.sug){const [i,pid]=d.sug.split(':');const l=D.lines[+i];learn(l.raw,pid);l.pid=pid;l.how='exact';l.sugg=[];if(l.auto||l.price==null){l.auto=true;l.price=autoPrice(pid).price}
    const dup=D.lines.findIndex((x,k)=>k!==+i&&x.pid===pid);if(dup>-1){D.lines[dup].qty=+D.lines[dup].qty+ +l.qty;D.lines.splice(+i,1)}return render()}
  if(d.newp!=null) return newProductFromLine(+d.newp);
  if(d.inv) return showInvoice(d.inv);
  if(d.spdel){readCust();delete editC.special[d.spdel];return drawCust()}
  if(t.id==='cDel'){if(t.dataset.arm!=='1'){t.dataset.arm='1';t.textContent='متأكد؟';return}(async()=>{const ok=await act(()=>q(sb.from('customers').update({deleted_at:new Date().toISOString()}).eq('id',editC.id)));if(!ok)return;await loadAll();$('#modal').hidden=true;render();toast('اتمسح العميل')})();return}
  if(t.id==='spAdd'){readCust();const p=S.products.find(x=>x.name===$('#spN').value.trim());const v=+$('#spP').value;if(!p||!(v>0)){toast('اختار صنف واكتب السعر');return}editC.special[p.id]=v;return drawCust()}
  if(t.id==='cSave'){readCust();const c=editC;if(!c.name){toast('اكتب اسم العميل');return}
    const ph=c.phone.replace(/\D/g,'');const dupC=ph&&S.customers.find(x=>x.id!==c.id&&x.page===c.page&&[x.phone,x.phone2].some(y=>(y||'').replace(/\D/g,'')===ph));
    if(dupC){toast(`الرقم ده متسجل للعميل "${dupC.name}" في نفس الصفحة`);return}
    saveCustomer(c);return}
  if(t.id==='payTog'){D.payOpen=!D.payOpen;return render()}
  if(t.id==='addP2'){D.showP2=true;render();setTimeout(()=>$('#cuP2')?.focus(),0);return}
  if(d.qs&&D){const [i,k]=d.qs.split(':').map(Number);const l=D.lines[i];if(l){l.qty=Math.max(1,(+l.qty||1)+k);render()}return}
  if(t.id==='pasteOpen'){D.paste=true;render();setTimeout(()=>$('#pasteTxt')?.focus(),0);return}
  if(t.id==='pasteClose'){D.paste=false;return render()}
  if(t.id==='parseBtn'){const v=$('#pasteTxt').value;if(!v.trim()){toast('الصق الأوردر الأول');return}return applyParsed(v)}
  if(t.id==='addLine') return addLine();
  if(t.id==='saveInv'){const w=invWhy();if(w){toast(w);return}
    const short=D.lines.filter(l=>{const p=prod(l.pid);return can('stock')&&p.track&&+l.qty>Math.max(0,p.stock)+(D.editId?oldQty(l.pid):0)});
    window.afShortN=short.length;
    if(t.dataset.bc!=='1'){const bc=await belowCost(D.lines);if(bc.length){t.dataset.bc='1';t.dataset.arm='1';t.textContent='تحت التكلفة · احفظ برضه';toast(`فيه ${bc.length} صنف سعره أقل من التكلفة: ${bc.map(id=>prod(id)?.name).join('، ')}`);return}}
    return saveInvoice()}
  if(t.id==='clearD'){if(t.dataset.arm!=='1'){t.dataset.arm='1';t.textContent='متأكد؟';return}newDraft(D.page);return render()}
  if(t.id==='buyAdd') return addPurchase();
  if(t.id==='npAdd'){const n=$('#npN').value.trim(),pr=+$('#npP').value;if(n.length<2||!(pr>0)){toast('اكتب اسم الصنف وسعره');return}
    if(S.products.find(p=>norm(p.name)===norm(n))){toast('الصنف ده موجود قبل كده');return}
    if(!simGuard(n))return;
    (async()=>{const id=await act(()=>createProduct(n,$('#npB').value.trim(),pr,'ol'));if(!id)return;await loadAll();render();toast(`اتضاف "${n}"`)})();return}
  if(t.id==='delInv'){
    if(delArm!==d.id){delArm=d.id;t.textContent='متأكد؟ اضغط تاني';return}
    (async()=>{const ok=await act(()=>q(sb.rpc('remove_invoice',{p_id:d.id})));if(!ok)return;await loadAll();$('#modal').hidden=true;render();toast('اتحذفت الفاتورة ورجعت الكميات للمخزن')})();return}
});
document.addEventListener('mousedown',e=>{if(e.target.closest('#acList'))e.preventDefault()});
document.addEventListener('focusout',e=>{if(e.target.id==='pSearch')setTimeout(()=>{const b=$('#acList');if(b&&document.activeElement?.id!=='pSearch')b.hidden=true},150)});
document.addEventListener('focusin',e=>{if(e.target.id!=='pSearch')return;const r=e.target.getBoundingClientRect();if(r.top>innerHeight*.45)window.scrollBy({top:r.top-innerHeight*.22,behavior:'smooth'});if(e.target.value.trim())drawAC()});
$('#modal').addEventListener('click',e=>{if(e.target.id==='modal')$('#modal').hidden=true});
document.addEventListener('change',e=>{
  const t=e.target,d=t.dataset;
  if(t.id==='period'){period=t.value;return soft()}
  if(t.id==='cuN'){D.cust.name=t.value;linkCust('name');return soft()}
  if(t.id==='cuP'){D.cust.phone=t.value;linkCust('phone');return soft()}
  if(t.id==='cuP2'){D.cust.phone2=t.value;return}
  if(t.id==='cuA'){D.cust.addr=t.value;return}
  if(d.ln!=null){const i=+d.ln,l=D.lines[i];const prevRaw=l.raw,old=l.pid;setLineText(l,t.value);if(l.pid&&prevRaw&&l.pid!==old&&tight(prevRaw)!==tight(prod(l.pid)?.name||''))learn(prevRaw,l.pid);const dup=l.pid?D.lines.findIndex((x,k)=>k!==i&&x.pid===l.pid):-1;if(dup>-1){D.lines[dup].qty=+D.lines[dup].qty+ +l.qty;D.lines.splice(i,1)}return soft()}
  if(d.lq!=null){D.lines[+d.lq].qty=Math.max(1,+t.value||1);return soft()}
  if(d.lp!=null){const l=D.lines[+d.lp];if(t.value===''){l.auto=true;l.price=l.pid?autoPrice(l.pid).price:null}else{l.price=Math.max(0,+t.value);l.auto=false}return soft()}
  if(t.id==='buyK'){document.querySelectorAll('[data-buyk]').forEach(z=>z.classList.toggle('on',z.dataset.buyk===t.value));const oil=t.value==='oil';$('#buyU').hidden=!oil;if($('#buyC'))$('#buyC').placeholder=oil?'إجمالي سعر الزيت':'سعر الفارغ للقطعة';$('#buyQ').placeholder=oil?'الكمية':'العدد';return}
  if(d.conc){const v=t.value===''?null:Math.max(0,+t.value);act(()=>q(sb.rpc('set_conc',{p_product:d.conc,p_grams:v})),'اتحفظ التركيز المعتاد').then(async ok=>{if(ok){await loadAll();soft()}});return}
  if(d.oc){const v=t.value===''?null:Math.max(0,+t.value);act(()=>q(sb.rpc('set_oil_cost',{p_product:d.oc,p_cost:v})),'اتحفظ سعر جرام الزيت').then(async ok=>{if(ok){await loadAll();soft()}});return}
  if(d.xc){const r=rcp(d.xc)||{};const v=t.value===''?0:Math.max(0,+t.value);act(()=>q(sb.rpc('set_recipe',{p_product:d.xc,p_oil:r.oil||null,p_grams:r.grams??null,p_empty:r.empty||null,p_extra:v})),'اتحفظت التكلفة الإضافية').then(ok=>{if(ok){(S.recipes[d.xc]??={oil:null,grams:null,empty:null}).extra=v;soft()}});return}
  if(d.sg){if(t.value===''){return}const v=Math.max(0,+t.value);act(()=>q(sb.rpc('set_line_grams',{p_line:d.sg,p_grams:v})),`اتحفظ التركيز ${fmtG(v)} جم`).then(async ok=>{if(ok){await loadAll();if(d.inv&&!$('#modal').hidden)showInvoice(d.inv);soft()}});return}
  if(d.lg!=null){const l=D.lines[+d.lg];l.g=t.value===''?null:Math.max(0,+t.value);return soft()}
  if(d.mc){const v=t.value===''?null:Math.max(0,+t.value);act(()=>q(sb.rpc('set_material_cost',{p_material:d.mc,p_cost:v})),'اتحفظت التكلفة').then(ok=>{if(ok){S.mcost[d.mc]=v}});return}
  if(d.rc){const tr=t.closest('tr'),g=f=>tr.querySelector(`[data-rf="${f}"]`).value;const oil=g('oil')||null,gr=g('g')===''?null:+g('g'),em=g('empty')||null,ex=g('extra')===''?0:+g('extra');
    act(()=>q(sb.rpc('set_recipe',{p_product:d.rc,p_oil:oil,p_grams:gr,p_empty:em,p_extra:ex})),'اتحفظت التركيبة').then(ok=>{if(ok){S.recipes[d.rc]={oil,grams:gr,empty:em,extra:ex}}});return}
  if(t.id==='uR'){$('#uPgF').hidden=t.value!=='page';return}
  if(t.id==='fuPg'){fuPg=t.value;return soft()}
  if(t.id==='fuAll'){fuAll=t.checked;return soft()}
  if(t.id==='adsPer'){adsPer=t.value;return soft()}
  if(t.id==='colMin'){colMin=+t.value;return soft()}
  if(t.id==='colPg'){colPg=t.value;return soft()}
  if(t.id==='teamP'){teamP=t.value;return soft()}
  if(t.id==='tU'){tU=t.value;return soft()}
  if(t.id==='tT'){tT=t.value;return soft()}
  if(t.id==='rcOnly'){mOnly=t.checked;return soft()}
  if(t.id==='ship'){D.ship=+t.value||0;return soft()}
  if(t.id==='prev'){D.prev=Math.max(0,+t.value||0);return soft()}
  if(t.id==='paid'){D.paid=t.value===''?null:Math.max(0,+t.value);return}
  if(t.id==='idate'){D.date=t.value;return}
  if(t.id==='fPage'){fPage=t.value;return soft()}
  if(t.id==='fPay'){fPay=t.value;return soft()}
  if(t.id==='fMon'){fMon=t.value;return soft()}
  if(t.id==='payM'&&D){D.payMethod=t.value;return}
  if(t.id==='bP'){bP=t.value;return soft()}
  if(t.id==='saveSp'&&D){D.saveSpecial=t.checked;return}
  if(t.id==='cty'){readCust();return drawCust()}
  if(d.pp){const [id,k]=d.pp.split(':');const p=prod(id);if(t.value===''&&k==='ol'){t.value=p.prices.ol??'';return}
    const v=t.value===''?null:+t.value;act(()=>v==null?q(sb.from('product_prices').delete().eq('product_id',id).eq('page_id',k)):q(sb.from('product_prices').upsert({product_id:id,page_id:k,price:v})),'اتحفظ السعر').then(ok=>{if(ok)p.prices[k]=v});return}
  if(d.ipl){const p=prod(d.ipl),v=t.checked;act(()=>q(sb.from('products').update({in_pricelist:v}).eq('id',p.id)),v?'الصنف هيظهر في قايمة الأسعار':'الصنف اتشال من قايمة الأسعار').then(ok=>{if(ok){p.inPl=v}else t.checked=!v});return}
  if(d.trk){const p=prod(d.trk),v=t.checked;act(()=>q(sb.from('products').update({track:v}).eq('id',p.id)),v?'الصنف بيتخصم من المخزن':'الصنف بقى بالطلب ومش بيتخصم').then(ok=>{if(ok){p.track=v;soft()}else t.checked=!v});return}
  if(d.pc){const p=prod(d.pc),v=t.value===''?null:+t.value;act(()=>q(sb.from('product_costs').upsert({product_id:p.id,cost:v})),'اتحفظت التكلفة').then(ok=>{if(ok){p.cost=v;t.style.borderColor=v==null?'var(--warn)':'';if(role==='owner')loadAll().then(soft)}});return}
});
document.addEventListener('input',e=>{
  const t=e.target;
  if(t.id==='pasteTxt'){D.pasteText=t.value;return}
  if(['peO','peG','peE','peX'].includes(t.id))return peLive();
  if(t.id==='peM'){const mm=oilMats().find(z=>z.name===t.value.trim());if(mm){const c=(S.mcost||{})[mm.id];if(c!=null)$('#peO').value=c}return peLive()}
  if(t.id==='ffS'){ffQ=t.value;const q=norm(ffQ);let n=0,all=0;document.querySelectorAll('.ffrow[data-fq]').forEach(c=>{all++;const ok=!q||c.dataset.fq.includes(q);c.hidden=!ok;if(ok)n++});const e2=$('#ffQe');if(e2)e2.hidden=!(q&&all&&!n);return}
  if(t.id==='wkQ'){wkQ=t.value;const q=norm(wkQ);let n=0,all=0;document.querySelectorAll('.wcard.free[data-wn]').forEach(c=>{all++;const ok=!q||c.dataset.wn.includes(q);c.hidden=!ok;if(ok)n++});const lb=$('#wkQn');if(lb)lb.textContent=q?` · ${n} من ${all}`:'';const e2=$('#wkQe');if(e2)e2.hidden=!(q&&!n);return}
  if(t.id==='pSearch'){acI=0;drawAC();return}
  if(t.id==='cuN'){D.cust.name=t.value;return}if(t.id==='cuP'){D.cust.phone=t.value;return}if(t.id==='cuP2'){D.cust.phone2=t.value;return}if(t.id==='cuA'){D.cust.addr=t.value;return}
  if(t.dataset.lp!=null&&D&&t.value!==''){const l=D.lines[+t.dataset.lp];l.price=Math.max(0,+t.value);l.auto=false;pfLive(+t.dataset.lp);return}
  if(t.dataset.lg!=null&&D){const l=D.lines[+t.dataset.lg];l.g=t.value===''?null:Math.max(0,+t.value);pfLive(+t.dataset.lg);return}
  if(t.dataset.lq!=null&&D){D.lines[+t.dataset.lq].qty=Math.max(1,+t.value||1);pfLive(+t.dataset.lq);return}
  if(t.id==='ship'&&D){D.ship=+t.value||0;return}
  if(t.id==='prev'&&D){D.prev=Math.max(0,+t.value||0);return}
  if(t.id==='cntZero'){cntZero=t.checked;return}
  if(t.id==='rfN'||t.id==='rfG'||t.id==='rfQ'){if(t.id==='rfN'&&!S.products.some(x=>x.name===t.value.trim()))return;const pos=t.selectionStart;rfSync();rfModal();const n=$('#'+t.id);if(n){n.focus();try{n.setSelectionRange(pos,pos)}catch(_){}}return}
  if(t.dataset.cs){const k=t.dataset.cs,v=+t.value;if(!(v>=0)||t.value==='')return;(S.cset??={...CS()})[k]=v;clearTimeout(t._cs);t._cs=setTimeout(()=>act(()=>q(sb.from('cost_settings').update({v}).eq('k',k)),'اتحفظ').then(()=>soft()),600);return}
  if(t.dataset.cnt){(CNT[t.dataset.cnt]??={}).v=t.value===''?null:t.value;t.closest('.avr')?.classList.toggle('cdone',t.value!=='');const ci=$('#cntInfo');if(ci)ci.textContent=Object.values(CNT).filter(v=>v.v!=null&&v.v!=='').length+' صنف مكتوب';return}
  if(t.dataset.ocnt){(CNT[t.dataset.ocnt]??={}).o=t.value===''?null:t.value;return}
  if(t.id==='qpO'){const k=$('#qpK');if(k)k.textContent=t.value!==''?'الكيلو = '+fmt(+t.value*1000)+' ج':'';return}
  if(t.id==='rcS'){const pos=t.selectionStart;mQ=t.value;render();const n=$('#rcS');n.focus();try{n.setSelectionRange(pos,pos)}catch(_){}return}
  if(t.id==='fQ'||t.id==='qP'||t.id==='qS'){const pos=t.selectionStart;if(t.id==='fQ')fQ=t.value;if(t.id==='qP')qP=t.value;if(t.id==='qS'){qS=t.value;stLim=40}render();const n=$('#'+t.id);n.focus();try{n.setSelectionRange(pos,pos)}catch(_){}}
});
document.addEventListener('keydown',e=>{
  const id=e.target.id;
  if(id==='pSearch'&&(e.key==='ArrowDown'||e.key==='ArrowUp')&&acItems.length){e.preventDefault();acI=(acI+(e.key==='ArrowDown'?1:-1)+acItems.length)%acItems.length;drawAC();return}
  if(id==='pSearch'&&e.key==='Escape'){$('#acList').hidden=true;return}
  if(e.key==='Enter'&&(id==='pSearch'||id==='pQty'||id==='pPrice')){e.preventDefault();addLine()}
  if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)&&id==='pasteTxt'){e.preventDefault();applyParsed(e.target.value)}
  if(e.key==='Enter'&&['qpE','qpO','qpX'].includes(id)){e.preventDefault();const b=document.querySelector('[data-x=qpSave]');if(b)b.click();return}
  if(e.key==='Escape')$('#modal').hidden=true;
});

