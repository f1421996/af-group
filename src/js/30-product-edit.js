/* ---------- PRODUCT EDIT (name + cost) ---------- */
const oilMats=()=>(S.materials||[]).filter(m=>m.kind==='oil');
function peSuggest(p){
  const w=norm(p.name).split(/\s+/).filter(x=>x.length>2);if(!w.length)return null;
  let best=null,bs=0;S.products.forEach(z=>{if(z.id===p.id)return;const r=rcp(z.id);if(!r||!r.oil||(S.mcost||{})[r.oil]==null)return;const zw=norm(z.name).split(/\s+/);const sc=w.filter(x=>zw.includes(x)).length;if(sc>bs){bs=sc;best=z}});
  return bs?best:null}
function peCostBox(p){
  if(!can('cost'))return '';
  const r=rcp(p.id)||{},m=oilOf(p.id),oc=m?(S.mcost||{})[m.id]:null,emM=!!r.empty;
  const sg=!m||oc==null?peSuggest(p):null,sr=sg?rcp(sg.id):null;
  return `<div class="pecost"><h3>💰 التكلفة</h3>
   ${sg?`<div class="pesug"><span>نفس زيت <b>${esc(sg.name)}</b>؟ <small class="sub">${fmt((S.mcost||{})[sr.oil])} ج/جم${sr.grams?' · '+fmtG(sr.grams)+' جم':''}</small></span><button class="btn sm pri" data-x="peSug" data-src="${sg.id}">أيوه</button></div>`:''}
   <div class="field"><label for="peM">الزيت</label><input type="text" id="peM" list="oilL" value="${esc(m?m.name:'')}" placeholder="دوّر على زيت موجود أو سيبه فاضي"><datalist id="oilL">${oilMats().map(z=>`<option value="${esc(z.name)}"></option>`).join('')}</datalist></div>
   <div class="pegrid">
    <label>سعر جرام الزيت<input type="number" id="peO" min="0" step="0.01" value="${oc??''}" inputmode="decimal" class="${oc==null?'miss':''}"></label>
    <label>التركيز (جم)<input type="number" id="peG" min="0" step="0.5" value="${r.grams!=null?fmtG(r.grams):''}" inputmode="decimal"></label>
    <label>سعر الفارغ<input type="number" id="peE" min="0" step="0.5" value="${emM?((S.mcost||{})[r.empty]??''):(p.cost??'')}" ${emM?'disabled title="الفارغ متسعّر من الخامات"':''} inputmode="decimal" class="${!emM&&p.cost==null?'miss':''}"></label>
    <label>كحول وسلوفان<input type="number" id="peX" min="0" step="0.5" value="${r.oil||r.extra?(r.extra||0):15}" inputmode="decimal"></label>
   </div>
   <div class="pelive" id="peLv"></div></div>`}
function pEditOpen(id){const p=prod(id);if(!p)return;
  $('#modal').innerHTML=`<div class="mbox" data-pid="${p.id}"><div class="row" style="justify-content:space-between"><h2>تعديل الصنف</h2><button class="btn sm" data-close="1">إغلاق</button></div>
  <div class="field"><label for="peN">اسم الصنف</label><input type="text" id="peN" value="${esc(p.name)}"></div>
  <div class="field"><label for="peB">الماركة</label><input type="text" id="peB" value="${esc(p.brand||'')}" list="blist2"><datalist id="blist2">${[...new Set(S.products.map(z=>z.brand))].map(b=>`<option value="${esc(b)}"></option>`).join('')}</datalist></div>
  <label class="row" style="gap:6px;margin:8px 0"><input type="checkbox" id="peL" checked> صحّح الاسم في الفواتير القديمة كمان</label>
  ${peCostBox(p)}
  ${role==='owner'&&!p.stock_of?`<details class="panel pmerge" style="padding:10px;margin:8px 0" ${similarProds(p.name,p.id).length?'open':''}><summary><b>🔗 دمج الصنف ده في صنف تاني</b> <span class="sub">(لو متكرر بإسمين)</span></summary>
   ${(()=>{const L=similarProds(p.name,p.id);return L.length?`<div class="row" style="gap:6px;margin:8px 0;flex-wrap:wrap"><span class="sub">⚠️ أصناف شبهه:</span>${L.map(x=>`<button class="btn sm" data-x="pmPick" data-id="${x.p.id}">${esc(x.p.name)} <span class="sub">(${fmt(Math.max(0,x.p.stock))})</span></button>`).join('')}</div>`:''})()}
   <div class="row" style="gap:6px;flex-wrap:wrap;margin-top:6px"><input type="text" id="pmT" list="pmL" placeholder="الصنف الأساسي اللي هيفضل" style="flex:1;min-width:200px"><datalist id="pmL">${S.products.filter(z=>z.id!==p.id&&!z.stock_of).map(z=>`<option value="${esc(z.name)}"></option>`).join('')}</datalist><button class="btn danger" data-x="pMerge" data-id="${p.id}">ادمج</button></div>
   <p class="hint" style="margin:6px 0 0">"${esc(p.name)}" هيختفي، ورصيده وفواتيره ومشترياته وأسعاره هتتنقل للصنف الأساسي، والاسم في الفواتير هيبقى اسم الأساسي.</p></details>`:''}
  <div class="row" style="justify-content:space-between"><button class="btn danger" data-x="pHide" data-id="${p.id}">🗑 مسح الصنف</button><button class="btn pri" data-x="pEditSave" data-id="${p.id}">حفظ</button></div></div>`;
  $('#modal').hidden=false;peLive();setTimeout(()=>$('#peN')?.focus(),50)}
function peLive(){const box=$('#peLv');if(!box)return;const pid=$('#modal .mbox')?.dataset.pid,p=prod(pid);if(!p)return;
  const v=s=>{const e=$(s);return e&&e.value!==''?+e.value:null};const o=v('#peO'),g=v('#peG'),e=v('#peE'),x=v('#peX')||0;
  const miss=[o==null?'سعر الزيت':'',g==null?'التركيز':'',e==null?'سعر الفارغ':''].filter(Boolean);
  if(miss.length){box.className='pelive na';box.innerHTML=`ناقص: ${miss.join('، ')}`;return}
  const c=g*o+e+x,pr=p.prices.ol,pf=pr!=null?pr-c:null;box.className='pelive '+(pf==null?'':pf<0?'bad':pf<PF_T?'mid':'ok');
  box.innerHTML=`تكلفة القطعة <b>${fmt(c)} ج</b> <small class="sub">(زيت ${fmt(g*o)} + فارغ ${fmt(e)} + ${fmt(x)})</small>${pf!=null?`<br>على سعر أوت ليت ${fmt(pr)}: ${pf>=0?`ربح <b>${fmt(pf)} ج</b>`:`خسارة <b>${fmt(-pf)} ج</b>`}${pf>=0&&pf<PF_T?` <small class="sub">(أقل من هدف ${PF_T})</small>`:''}`:''}`}
async function pEditSave(id){const p=prod(id);if(!p)return;const n=$('#peN').value.trim(),br=$('#peB').value.trim()||p.brand,old=p.name,fix=$('#peL').checked;
  if(n.length<2){toast('اكتب اسم الصنف');return}
  if(S.products.some(z=>z.id!==p.id&&norm(z.name)===norm(n))){toast('فيه صنف تاني بنفس الاسم');return}
  const ren=n!==old||br!==p.brand;
  let cst=null;if($('#peM')){const r=rcp(p.id)||{},m=oilOf(p.id),num=s=>{const e=$(s);return !e||e.disabled||e.value===''?null:Math.max(0,+e.value)};
    const mn=$('#peM').value.trim(),mm=mn?oilMats().find(z=>z.name===mn):null;
    const oilId=mm?mm.id:(mn&&m&&m.name===mn?m.id:(m&&!mn?m.id:null));
    const o=num('#peO'),g=num('#peG'),e=num('#peE'),xv=num('#peX');
    const oc=m?(S.mcost||{})[m.id]:null;
    const chR=oilId!==(r.oil||null)||g!==(r.grams??null)||(xv??0)!==(r.extra||0)||(!r.oil&&!rcp(p.id)&&(o!=null||g!=null));
    if(mn&&!mm&&!(m&&m.name===mn)&&o==null){toast('الزيت ده مش موجود. اكتب سعر الجرام عشان يتعمل زيت جديد');return}
    cst={chR,oilId,g,xv:xv??0,o,chO:o!=null&&(oilId!==(r.oil||null)?(mm?o!==((S.mcost||{})[mm.id]??null):true):o!==oc),e,chE:e!=null&&e!==p.cost}}
  if(!ren&&!(cst&&(cst.chR||cst.chO||cst.chE))){$('#modal').hidden=true;return}
  const ok=await act(async()=>{
    if(ren)await q(sb.rpc('rename_product',{p_id:p.id,p_name:n,p_brand:br,p_fix:fix}));
    if(cst){const r=rcp(p.id)||{};
      if(cst.chR)await q(sb.rpc('set_recipe',{p_product:p.id,p_oil:cst.oilId,p_grams:cst.g,p_empty:r.empty||null,p_extra:cst.xv}));
      if(cst.chO)await q(sb.rpc('set_oil_cost',{p_product:p.id,p_cost:cst.o}));
      if(cst.chE)await q(sb.from('product_costs').upsert({product_id:p.id,cost:cst.e}))}
    return true},`اتحفظ "${n}"`);
  if(ok!==false){$('#modal').hidden=true;await loadAll();render()}}
let wkPartL=null;
async function checkLines(ids,done,actual,msg){if(done){const fr=ids.filter(id=>{const l=(S.queue||[]).flatMap(z=>z.lines).find(z=>z.lid===id);return l&&!l.cl_me});if(fr.length&&!asgWarn(fr))return false}const r=await act(()=>q(sb.rpc('check_lines',{p_lines:ids,p_done:done,p_actual:actual&&Object.keys(actual).length?actual:null})));
  if(r){const sk=(r&&r.skipped)||[];const okN=ids.length-sk.length;if(sk.length)toast(sk.map(x=>x.why==='short'?`⛔ ${x.name}: ناقص — ${x.detail||''}`:`${x.name}: ${x.why==='done'?'اتعمل قبل كده بواسطة':x.why==='claimed'?'محجوز لـ':'مش بتاعك، عمله'} ${x.by||''}`).join(' · '));else if(msg)toast(msg);if(okN||!sk.length){await loadAll();render()}else{await loadAll();render()}}return r}
async function claimLines(ids,on){if(on&&!asgWarn(ids))return;const r=await act(()=>q(sb.rpc('claim_lines',{p_lines:ids,p_on:on})));if(!r)return;const sk=r.skipped||[];
  toast(sk.length?sk.map(x=>`${x.name}: ${x.why==='done'?'اتعمل بواسطة':'محجوز لـ'} ${x.by||''}`).join(' · '):on?'اتحجز باسمك 👍':'اتفك الحجز');await loadAll();render()}
let ffPick=null;
const makersL=()=>Object.values(S.profiles||{}).filter(u=>u.active!==false&&(u.role==='maker'||u.role==='stock'||u.maker)).sort((a,b)=>a.name.localeCompare(b.name,'ar'));
function ffPickBox(i,left){return `<div class="ffpick"><b>مين عمل الـ ${left} قطعة الباقيين؟</b><p class="hint" style="margin:4px 0 8px">عشان إنتاج كل عامل يتحسب صح.</p><div class="row">${makersL().map(u=>`<button class="btn" data-x="ffBy" data-id="${i.id}" data-u="${u.id}">${esc(u.name)}</button>`).join('')}<button class="btn ghost" data-x="ffBy" data-id="${i.id}" data-u="">أنا</button><button class="btn sm ghost" data-x="ffPickX">إلغاء</button></div></div>`}
async function setFulfilled(id,done,actual){const ok=await act(()=>q(sb.rpc('set_fulfilled2',{p_id:id,p_done:done,p_actual:actual&&Object.keys(actual).length?actual:null})),done?'اتعلّمت إنها اتجهزت':'رجعت لقايمة التجهيز');if(ok){await loadAll();render();return true}return false}
document.addEventListener('click',async e=>{
  if(OP)return;const b=e.target.closest('[data-x]');if(!b)return;const x=b.dataset.x,id=b.dataset.id;
  if(x==='wkaAll'){wkaAll=!wkaAll;return soft()}
  if(x==='wkaGo'){const p=prod(id);if(!p)return;qP=p.name;bP='all';tab='products';render();window.scrollTo(0,0);return}
  if(x==='ffPickX'){ffPick=null;return soft()}
  if(x==='ffBy'){const card=b.closest('.ffcard,.ffrow'),ac={};if(card)card.querySelectorAll('[data-fa]').forEach(el=>{if(el.value!=='')ac[el.dataset.fa]=+el.value});const u=b.dataset.u||null;
    const ok=await act(()=>q(sb.rpc('fulfill_as',{p_id:id,p_actual:Object.keys(ac).length?ac:null,p_maker:u})),u?`اتجهزت · اتسجل الإنتاج باسم ${uName(u)}`:'اتعلّمت إنها اتجهزت');if(ok!==false){ffPick=null;await loadAll();render()}return}
  if(x==='ffDone'&&+b.dataset.left>0&&role==='owner'&&makersL().length){ffPick=id;return soft()}
  if(x==='ffDone'){if(+b.dataset.left>0&&b.dataset.arm!=='1'){b.dataset.arm='1';b.textContent=`لسه فاضل ${b.dataset.left} قطعة · أكّد برضه؟`;return}const card=b.closest('.ffcard,.ffrow'),ac={};if(card)card.querySelectorAll('[data-fa]').forEach(el=>{if(el.value!=='')ac[el.dataset.fa]=+el.value});return setFulfilled(id,true,ac)}
  if(x==='ffUndo')return setFulfilled(id,false);
  if(x==='ffPrint'){const i=(S.queue||[]).find(q=>q.id===id);if(!i)return;const t=ffTot(i);
    $('#modal').innerHTML=`<div class="mbox" style="max-width:640px"><div class="row" style="justify-content:space-between;gap:8px;flex-wrap:wrap"><div><h2 style="margin:0">🧾 ${esc(i.cust||'فاتورة')}</h2><div class="sub">${PG[i.page]?pgTag(i.page)+' · ':''}<bdi dir="ltr">${esc(i.no)}</bdi> · ${dshow(i.date)}</div>${i.phone||i.addr?`<div class="sub"><bdi dir="ltr">${esc(i.phone||'')}</bdi>${i.addr?' · '+esc(i.addr):''}</div>`:''}</div><div class="row" style="gap:6px"><button class="btn pri" data-x="ffPrintGo" data-id="${i.id}">🖨 طباعة</button><button class="btn" data-close="1">إغلاق</button></div></div>
    <div class="tbl" style="margin-top:10px;max-height:60vh;overflow:auto"><table><thead><tr><th>الصنف</th><th class="n">الكمية</th><th class="n">السعر</th><th class="n">الإجمالي</th></tr></thead><tbody>${mergeL(i.lines).map(l=>`<tr><td><b>${esc(l.name)}</b></td><td class="n">${l.qty}</td><td class="n">${fmt(l.price)}</td><td class="n">${fmt(l.qty*l.price)}</td></tr>`).join('')}</tbody></table></div>
    <div class="panel" style="margin-top:10px"><div class="row" style="gap:16px;flex-wrap:wrap"><span>القطع <b class="num">${fmt(i.lines.reduce((a,l)=>a+ +l.qty,0))}</b></span><span>المجموع <b class="num">${fmt(t.sub)}</b></span>${t.ship?`<span>الشحن <b class="num">${fmt(t.ship)}</b></span>`:''}${t.ret?`<span>مرتجع <b class="num">−${fmt(t.ret)}</b></span>`:''}${t.paid?`<span>مدفوع <b class="num">${fmt(t.paid)}</b></span>`:''}<span style="font-size:1.1em">المطلوب تحصيله <b class="num" style="color:var(--accent)">${fmt(t.due)} ج</b></span></div></div></div>`;
    $('#modal').hidden=false;return}
  if(x==='ffPrintGo'){const i=(S.queue||[]).find(q=>q.id===id);if(!i)return;$('#modal').hidden=true;if(matchMedia('(pointer:coarse)').matches)return slipPDF(i);printHTML(ffSlip(i),(i.cust||'فاتورة')+' - '+i.no);return}
  if(x==='ffTog'){const ok=await setFulfilled(id,b.dataset.v==='1');if(ok&&S.invoices.find(i=>i.id===id))showInvoice(id);return}
  if(x==='ffOpen')return showInvoice(id);
  if(x==='eBulk'){const v=$('#ePrice').value;if(v===''||+v<0){toast('اكتب سعر الفارغ');return}const sc=$('#eScope').value;
    const ls=S.products.filter(p=>p.track&&(!qS||norm(p.name).includes(norm(qS)))&&(sc==='all'||p.cost==null));if(!ls.length){toast('مفيش أصناف تتطبق عليها');return}
    if(b.dataset.arm!=='1'){b.dataset.arm='1';b.textContent=`متأكد؟ ${ls.length} صنف`;return}
    const ok=await act(()=>q(sb.from('product_costs').upsert(ls.map(p=>({product_id:p.id,cost:+v})))));if(!ok)return;ls.forEach(p=>p.cost=+v);await loadAll();render();toast(`اتحط سعر الفارغ ${fmt(+v)} على ${ls.length} صنف`);return}
  if(x==='wkOil'){wkOil=wkOil===id?null:id;soft();setTimeout(()=>{const i=document.querySelector(`[data-wka="${id}"]`);if(i)i.focus()},50);return}
  if(x==='wkPick'){wkPick=!wkPick;soft();return}
  if(x==='wkOrd'){wkOrd=id||'';wkPick=false;try{localStorage.setItem('af-wkord',wkOrd)}catch(e){};soft();window.scrollTo(0,0);return}
  if(x==='vipSug'){const l=D.lines[+id];if(l){l.price=+b.dataset.v;l.auto=false;soft()}return}
  if(x==='pfx'){const i=+id;pfOpen=pfOpen===i?null:i;soft();return}
  if(x==='pfSetP'){const l=D.lines[+id];l.price=+b.dataset.v;l.auto=false;soft();return}
  if(x==='pfSetG'){const l=D.lines[+id];l.g=+b.dataset.v;soft();return}
  if(x==='pfJump'){pfOpen=+id;soft();setTimeout(()=>$('#pf'+id)?.scrollIntoView({block:'center',behavior:'smooth'}),80);return}
  if(x==='ffExp'){ffExp=ffExp===id?null:id;ffShowDone=null;soft();setTimeout(()=>{const e=document.querySelector(`[data-x=ffExp][data-id="${id}"]`);if(e&&ffExp)e.scrollIntoView({block:'start',behavior:'smooth'})},60);return}
  if(x==='ffShowDone'){ffShowDone=ffShowDone===id?null:id;soft();return}
  if(x==='ffF'){ffF=id||'';ffExp=null;soft();return}
  if(x==='ffShop'){ffShop=!ffShop;soft();return}
  if(x==='wkSec'){wkSec=wkSec===id?'':id;soft();return}
  if(x==='earnYm'){earnYm=id;soft();return}
  if(x==='earnDetPDF'){earnDetPDF();return}
  if(x==='tmAud'){tmAud=id;const t=$('#tmBody')?.value||'';soft();setTimeout(()=>{const e=$('#tmBody');if(e)e.value=t},0);return}
  if(x==='tmPost'){const t=($('#tmBody')?.value||'').trim();if(!t){toast('اكتب الرسالة الأول');return}const r=await act(()=>q(sb.rpc('send_team_msg',{p_body:t,p_aud:tmAud})));if(!r)return;toast(`📨 اتبعتت لـ ${r.n} شخص`);await loadMsgs();render();return}
  if(x==='tmArc'){if(!confirm('تخفي الرسالة دي؟ اللي ما قراهاش مش هتظهرله.'))return;const r=await act(()=>q(sb.rpc('archive_team_msg',{p_id:id})));if(r===false)return;await loadMsgs();render();return}
  if(x==='tmOk'){const r=await act(()=>q(sb.rpc('read_team_msg',{p_id:id})));if(r===false)return;S.msgs=(S.msgs||[]).filter(m=>m.id!==id);tmIss=null;render();return}
  if(x==='tmIss'){tmIss=id;soft();setTimeout(()=>$('#tmR')?.focus(),50);return}
  if(x==='tmIssX'){tmIss=null;soft();return}
  if(x==='tmSend'){const t=($('#tmR')?.value||'').trim();if(!t){toast('اكتب المشكلة');return}const r=await act(()=>q(sb.rpc('read_team_msg',{p_id:id,p_reply:t})));if(r===false)return;S.msgs=(S.msgs||[]).filter(m=>m.id!==id);tmIss=null;toast('💬 اتبعت لفارس');render();return}
  if(x==='wkAsk'){const ids=(b.dataset.lids||'').split(',').filter(Boolean);if(!ids.length)return;const r=await act(()=>q(sb.rpc('request_override',{p_lines:ids})));if(!r)return;toast(r.n?'🔓 اتبعت لفارس، أول ما يوافق تقدر تعمله وتدوس ✓':'الخامة بقت موجودة، اعمله عادي');await loadAll();render();return}
  if(x==='ovOk'||x==='ovNo'){const ids=id==='all'?(S.ovr||[]).map(o=>o.id):[id];const r=await act(()=>q(sb.rpc('decide_override',{p_ids:ids,p_ok:x==='ovOk'})));if(!r)return;toast(x==='ovOk'?`✓ اتسمح (${r.n}) · العامل يقدر يعمله ويعلّمه`:'✕ اترفض');await loadAll();render();return}
  if(x==='wkClaim')return claimLines([b.dataset.lid],true);
  if(x==='wkPlanAll'){wkPlanAll=!wkPlanAll;render();return}
  if(x==='wkNo'){const ids=(b.dataset.lids||'').split(',').filter(Boolean);if(!ids.length||!confirm('ترجّع الصنف ده لفارس يوزّعه على حد تاني؟'))return;const r=await act(()=>q(sb.rpc('unassign_work',{p_lines:ids})));if(r){toast(r.released?'رجع لفارس 👍':'الصنف ده مش متوزّع عليك دلوقتي');await loadAll();render()}return}
  if(x==='wkFree')return claimLines([b.dataset.lid],false);
  if(x==='wkDone'){const lid=b.dataset.lid,inp=document.querySelector(`[data-fa="${lid}"]`),ac={};if(inp&&inp.value!=='')ac[lid]=+inp.value;return checkLines([lid],true,ac,'✓ تمام، اتسجل باسمك')}
  if(x==='wkPart'){wkPartL=wkPartL===b.dataset.lid?null:b.dataset.lid;soft();setTimeout(()=>$('#wkPN')?.focus(),60);return}
  if(x==='wkPartX'){wkPartL=null;return soft()}
  if(x==='wkPartSave'){const lid=b.dataset.lid,ln=(S.queue||[]).flatMap(z=>z.lines).find(l=>l.lid===lid);const n=+($('#wkPN')?.value||0);if(!ln)return;
    if(!(n>0)||n>=ln.qty||n!==Math.floor(n)){toast(n>=ln.qty?'لو خلصت الكمية كلها دوس ✓ خلصت':'اكتب عدد صحيح أقل من '+ln.qty);return}
    const r=await act(()=>q(sb.rpc('split_line',{p_line:lid,p_done:n})));if(!r)return;wkPartL=null;toast(`✓ اتسجل ${n} باسمك · فاضل ${r.left} معاك`);await loadAll();render();return}
  if(x==='wkUndo'){if(b.dataset.arm!=='1'){b.dataset.arm='1';b.textContent='متأكد؟ اضغط تاني';return}const lid=b.dataset.lid;
    const r=await checkLines([lid],false,null,'اترجع');if(r){try{const m=await q(sb.rpc('merge_line',{p_line:lid}));if(m){await loadAll();render()}}catch(e){console.warn(e)}}return}
  if(x==='wkQuick'){const only=new Set((b.dataset.lids||'').split(','));const ids=(S.queue||[]).filter(z=>!z.done).flatMap(z=>z.lines).filter(l=>only.has(l.lid)&&!isCk(l)&&(lineSt(l)==='free'||l.cl_me)).map(l=>l.lid);if(!ids.length)return;if(ids.length>1&&b.dataset.arm!=='1'){const q=(S.queue||[]).flatMap(z=>z.lines).filter(l=>ids.includes(l.lid)).reduce((t,l)=>t+l.qty,0);b.dataset.arm='1';b.textContent=`متأكد؟ ${q} قطعة في ${ids.length} أوردرات`;setTimeout(()=>{if(b.isConnected&&b.dataset.arm==='1'){b.dataset.arm='';b.textContent=`✓ خلصته كله (${q})`}},5000);return}return checkLines(ids,true,null,'✓ تمام، اتسجل باسمك')}
  if(x==='wkClaimAll'){const i=S.queue.find(z=>z.id===id);return claimLines(i.lines.filter(l=>lineSt(l)==='free'&&l.g!=null).map(l=>l.lid),true)}
  if(x==='wkClaimB'||x==='wkFreeB'||x==='wkDoneB'){const only=b.dataset.lids?new Set(b.dataset.lids.split(',')):null;const ls=(S.queue||[]).filter(z=>!z.done).flatMap(z=>z.lines).filter(l=>l.pid===id&&!isCk(l)&&l.g!=null&&(!only||only.has(l.lid)));
    if(x==='wkClaimB')return claimLines(ls.filter(l=>lineSt(l)==='free').map(l=>l.lid),true);
    const mine=ls.filter(l=>l.cl_me);if(x==='wkFreeB')return claimLines(mine.map(l=>l.lid),false);
    const need=mine.reduce((a,l)=>a+l.qty*l.g,0);const inp=document.querySelector(`[data-wka="${id}"]`);const A=inp&&inp.value!==''?+inp.value:need;const sc=need>0?A/need:1;const ac={};mine.forEach(l=>ac[l.lid]=Math.round(l.g*sc*100)/100);
    return checkLines(mine.map(l=>l.lid),true,ac,`✓ اتسجلت الدفعة باسمك${A>need+0.01?` · زيادة ${fmtG(A-need)} جم`:''}`)}
  if(x==='ck'){const lid=b.dataset.lid,on=b.classList.contains('on');
    if(on&&b.dataset.arm!=='1'){b.dataset.arm='1';b.textContent='؟';b.title='اضغط تاني عشان تلغي الصح';toast('اضغط تاني عشان تلغي الصح');return}
    const inp=document.querySelector(`[data-fa="${lid}"]`);const ac={};if(!on&&inp&&inp.value!=='')ac[lid]=+inp.value;
    return checkLines([lid],!on,ac,on?'اتلغى الصح':'✓ اتعلّم إنه اتعمل')}
  if(x==='mkDone'){const B=makeBatches().find(z=>z.pid===id);if(!B)return;
    if((B.oilShort>0||B.empShort>0)&&b.dataset.arm!=='1'){b.dataset.arm='1';b.textContent='الرصيد مش مكفي · سجّل برضه؟';return}
    const inp=document.querySelector(`[data-mka="${id}"]`);const A=inp&&inp.value!==''?+inp.value:B.need;const sc=B.need>0?A/B.need:1;const ac={};
    const ok=B.lids.filter(l=>l.g!=null&&!l.cl),skip=B.lids.length-ok.length;if(!ok.length){toast('كل السطور دي يا ناقصها تركيز يا عامل ماسكها');return}
    ok.forEach(l=>{ac[l.lid]=Math.round(l.g*sc*100)/100});
    if(skip)toast(`اتسابت ${skip} سطر (ناقص تركيز أو عامل ماسكه)`);
    return checkLines(ok.map(l=>l.lid),true,ac,`اتعبّت ${ok.reduce((a,l)=>a+l.qty,0)} قطعة ${B.name}${A>B.need+0.01?` · زيادة ${fmtG(A-B.need)} جم`:''}`)}
  if(x==='teamXL'){try{await lib('xlsx')}catch(e){toast('مكتبة Excel مش اتحملت');return}const lines=S.invoices.flatMap(i=>i.lines.map(l=>({...l,inv:i}))).filter(l=>l.ckAt&&inTP(l.ckAt));
    const rows=lines.map(l=>({'التاريخ':String(l.ckAt).slice(0,10),'الوقت':new Date(l.ckAt).toLocaleTimeString('ar-EG-u-nu-latn'),'الموظف':l.ckBy||'','الفاتورة':l.inv.no,'الصفحة':PG[l.inv.page]?.short||'','العميل':l.inv.cust.name,'الصنف':l.name,'الكمية':l.qty,'التركيز جم':l.grams??'','الفعلي جم':l.ga??'','زيت السطر جم':l.ga!=null?l.qty*l.ga:''}));
    const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(rows),'الشغل');const sel=$('#teamP');XLSX.writeFile(wb,`انتاجية العمال - ${sel?sel.options[sel.selectedIndex].text:''}.xlsx`);return}
  if(x==='fuDone'){const ok=await act(()=>q(sb.from('customer_followups').insert({customer_id:id})),'اتسجل إنك اتواصلت · هيختفي أسبوع');if(ok){await loadAll();render()}return}
  if(x==='adsAdd'){const a=+$('#adA').value;if(!(a>0)){toast('اكتب المبلغ');return}const ok=await act(()=>q(sb.from('expenses').insert({category:'إعلانات',amount:a,date:$('#adD').value||today(),page_id:$('#adP').value||null,method:$('#adM').value||'bank',note:$('#adN').value.trim()})),'اتسجل صرف الإعلانات');if(ok){await loadAll();render()}return}
  if(x==='adsVoid'){if(b.dataset.arm!=='1'){b.dataset.arm='1';b.textContent='متأكد؟';return}const ok=await act(()=>q(sb.from('expenses').update({void:true}).eq('id',id)),'اتلغى');if(ok){await loadAll();render()}return}
  if(x==='faAdd'){const n=$('#faN').value.trim(),c=+($('#faC').value||0);if(n.length<2){toast('اكتب اسم الأصل');return}if(!(c>0)){toast('اكتب التكلفة');return}
    const ok=await act(()=>q(sb.from('fixed_assets').insert({name:n,cost:c,date:$('#faD').value||today(),method:$('#faM').value,life_months:(+$('#faL').value||5)*12,note:$('#faNo').value.trim()||null})),'اتسجل الأصل واتخصم من الخزنة');if(ok){await loadAll();render()}return}
  if(x==='faVoid'){if(b.dataset.arm!=='1'){b.dataset.arm='1';b.textContent='متأكد؟';return}const ok=await act(()=>q(sb.from('fixed_assets').update({void:true}).eq('id',id)),'اتلغى الأصل');if(ok){await loadAll();render()}return}
  if(x==='siNew'){siStart(id);return}
  if(x==='siAdd'){SI.lines.push({name:'',qty:'',unit:'kg',price:''});siDraw();return}
  if(x==='siSug'){const i=+b.dataset.i,p=prod(b.dataset.id);if(!SI||!SI.lines[i]||!p)return;Object.assign(SI.lines[i],{name:'فارغ '+p.name,unit:'pc',how:'manual'});SI._arm='';const inp=document.querySelector(`[data-si=name][data-i="${i}"]`);if(inp)inp.value='فارغ '+p.name;const u=document.querySelector(`[data-si=unit][data-i="${i}"]`);if(u)u.value='pc';siRefresh();return}
  if(x==='siRm'){SI.lines.splice(+b.dataset.i,1);if(!SI.lines.length)SI.lines.push({name:'',qty:'',unit:'kg',price:''});siDraw();return}
  if(x==='siSave')return siSave();
  if(x==='siOpen')return siOpen(id);
  if(x==='siPrint'){const v=(S.supInv||[]).find(z=>z.id===id);if(v)printHTML(siHTML(v),'فاتورة مورد '+(v.number||''));return}
  if(x==='siImg'){const v=(S.supInv||[]).find(z=>z.id===id);if(!v)return;const {data,error}=await sb.storage.from('supplier-invoices').createSignedUrl(v.image_path,120);if(error){toast(errMsg(error));return}window.open(data.signedUrl,'_blank');return}
  if(x==='siPay'){const v=(S.supInv||[]).find(z=>z.id===id);if(!v)return;const a=r2(+($('#siPA').value||0));if(!(a>0)){toast('اكتب المبلغ');return}if(a>siRem(v)+0.009){toast('المبلغ أكبر من المتبقي ('+fmt(siRem(v))+')');return}
    const ok=await act(()=>q(sb.from('supplier_moves').insert({supplier_id:v.supplier_id,kind:'pay',amount:a,method:$('#siPM').value,date:$('#siPD').value||today(),invoice_id:v.id,note:'سداد فاتورة'+(v.number?' رقم '+v.number:'')})),'اتسجل السداد واتخصم من الخزنة');if(ok){await loadAll();render();siOpen(v.id)}return}
  if(x==='siPayVoid'){if(b.dataset.arm!=='1'){b.dataset.arm='1';b.textContent='متأكد؟';return}const ok=await act(()=>q(sb.from('supplier_moves').update({void:true}).eq('id',id)),'اتلغت الدفعة');if(ok){await loadAll();render();siOpen(b.dataset.inv)}return}
  if(x==='siVoid'){if(b.dataset.arm!=='1'){b.dataset.arm='1';b.textContent='متأكد؟';return}const ok=await act(()=>q(sb.rpc('void_supplier_invoice',{p_id:id})),'اتلغت الفاتورة من حساب المورد');if(ok){$('#modal').hidden=true;await loadAll();render()}return}
  if(x==='supAdd'){const n=$('#spN').value.trim();if(n.length<2){toast('اكتب اسم المورد');return}const ok=await act(()=>q(sb.from('suppliers').insert({name:n,phone:$('#spT').value.trim()})),'اتضاف المورد');if(ok){await loadAll();render()}return}
  if(x==='supOpen'){supSel=id;return render()}
  if(x==='supClose'){supSel=null;return render()}
  if(x==='supMove'){const a=+$('#spA').value;if(!(a>0)){toast('اكتب المبلغ');return}const kd=$('#spK').value;const ok=await act(()=>q(sb.from('supplier_moves').insert({supplier_id:id,kind:kd,amount:a,method:kd==='buy'?'credit':$('#spM').value,note:$('#spNo').value.trim()})),kd==='pay'?'اتسجلت الدفعة واتخصمت من الخزنة':'اتسجل الشرا الآجل');if(ok){await loadAll();render()}return}
  if(x==='supVoid'){if(b.dataset.arm!=='1'){b.dataset.arm='1';b.textContent='متأكد؟';return}const ok=await act(()=>q(sb.from('supplier_moves').update({void:true}).eq('id',id)),'اتلغت الحركة');if(ok){await loadAll();render()}return}
  if(x==='mcGo'){stV='prices';stF='all';qS=id;render();setTimeout(()=>{const el=document.querySelector('[data-pc]');if(el){el.scrollIntoView({block:'center'});el.focus()}},50);return}
  if(x==='mktPDF'){if(!marketList().length){toast('مفيش نواقص');return}printHTML(marketSheetHTML(),'نواقص السوق '+today());return}
  if(x==='mktWA'||x==='mktCopy'){const t=marketText(marketList());if(x==='mktWA'){window.open('https://wa.me/?text='+encodeURIComponent(t),'_blank');return}try{await navigator.clipboard.writeText(t);toast('اتنسخت القايمة')}catch(e){toast('مقدرتش أنسخ')}return}
  if(x==='mktOil'){const p=prod(id);$('#buyN').value=p?p.name:'';$('#buyK').value='oil';document.querySelectorAll('[data-buyk]').forEach(z=>z.classList.toggle('on',z.dataset.buyk==='oil'));$('#buyU').hidden=false;$('#buyU').value='g';$('#buyQ').value=b.dataset.q;if($('#buyC'))$('#buyC').placeholder='إجمالي سعر الزيت';$('#buyQ').scrollIntoView({block:'center'});$('#buyQ').focus();toast('اتأكد من الكمية واضغط سجّل');return}
  if(x==='lowWA'){window.open('https://wa.me/?text='+encodeURIComponent(lowText()),'_blank');return}
  if(x==='bkDl'){const {data,error}=await sb.storage.from('backups').createSignedUrl(id,120,{download:true});if(error){toast(errMsg(error));return}window.open(data.signedUrl,'_blank');return}
  if(x==='mkWA'){window.open('https://wa.me/?text='+encodeURIComponent(mkShopText(makeBatches().filter(z=>z.oilShort>0||z.empShort>0))),'_blank');return}
  if(x==='cmpRes'){const ok=await act(()=>q(sb.rpc('resolve_complaint',{p_id:id})));if(ok){await loadAll();render()}return}
  if(x==='lnSel'){const lid=b.dataset.lid;invSel.has(lid)?invSel.delete(lid):invSel.add(lid);showInvoice(id);return}
  if(x==='lnSelClr'){invSel.clear();showInvoice(id);return}
  if(x==='lnSelStuck'){const st=invST[id],inv=S.invoices.find(z=>z.id===id);if(!st||!inv)return;inv.lines.filter(l=>!l.ckAt&&st.lines[l.lid]&&st.lines[l.lid].short&&!st.lines[l.lid].claim).forEach(l=>invSel.add(l.lid));showInvoice(id);return}
  if(x==='lnRm'||x==='lnRmSel'){const inv=S.invoices.find(z=>z.id===id);if(!inv)return;
    const ls=x==='lnRm'?inv.lines.filter(l=>l.lid===b.dataset.lid):inv.lines.filter(l=>!l.ckAt&&invSel.has(l.lid));
    if(!ls.length){toast('مفيش أصناف متحددة');return}
    const amt=ls.reduce((a,l)=>a+l.qty*l.price,0);
    if(b.dataset.arm!=='1'){b.dataset.arm='1';b.textContent=ls.length===1?`أكّد شيل ${ls[0].name}؟`:`تشيل ${ls.length} أصناف بـ ${fmt(amt)} ج؟ أكّد`;return}
    const r=await act(()=>q(sb.rpc('remove_invoice_lines',{p_inv:id,p_lines:ls.map(l=>l.lid)})));if(!r)return;
    const rm=r.removed||[],sk=r.skipped||[];toast(`اتشال ${rm.length} صنف · ${fmt(r.total||0)} ج${sk.length?` · اتخطّى ${sk.length} (${sk.map(z=>z.name+': '+z.reason).join('، ')})`:''}`);
    invSel.clear();delete invST[id];await loadAll();showInvoice(id);render();return}
  if(x==='dlvOn'||x==='dlvOff'||x==='dlvAll'){const inv=S.invoices.find(z=>z.id===id);if(!inv)return;const ids=x==='dlvAll'?inv.lines.filter(l=>l.lid&&l.ckAt&&!l.dlv).map(l=>l.lid):[b.dataset.lid];if(!ids.length)return;const r=await act(()=>q(sb.rpc('set_delivered',{p_lines:ids,p_on:x!=='dlvOff'})),x==='dlvOff'?'اتلغى التسليم':'اتسجل التسليم 📦');if(r===false)return;await loadAll();showInvoice(id);render();return}
  if(x==='dlvNote'){const inv=S.invoices.find(z=>z.id===id);if(inv)printHTML(dlvNote(inv,+b.dataset.n),'إذن تسليم - '+(inv.cust.name||'')+' - '+inv.no+'-'+b.dataset.n);return}
  if(x==='dlvSlip'){const inv=S.invoices.find(z=>z.id===id);if(inv)printHTML(dlvSlip(inv),'كشف استلام - '+(inv.cust.name||'')+' - '+inv.no);return}
  if(x==='dlvWA'){const inv=S.invoices.find(z=>z.id===id);if(inv)waOpen(inv.cust.phone,dlvText(inv));return}
  if(x==='lnOpen'){const note=prompt('هيتضاف الناقص (فوارغ/زيت) للمخزن ويتسجل "فتح يدوي" لحد ما تسوّيه.\nاكتب السبب (اختياري):','الخامات وصلت والفاتورة لسه متسجلتش');if(note===null)return;
    const r=await act(()=>q(sb.rpc('manual_open_line',{p_line:b.dataset.lid,p_note:note})));if(r===false)return;toast('🔓 اتفتح'+(r&&r.empties?` · +${fmt(r.empties)} فارغ`:'')+(r&&r.oil?` · +${fmt(r.oil)} جم زيت`:'')+(!r||(!r.empties&&!r.oil)?' · مكانش ناقصه حاجة':''));delete invST[id];await loadAll();showInvoice(id);render();return}
  if(x==='moSettle'){const ded=b.dataset.d==='1';if(!confirm(ded?'فاتورة الشراء اتسجلت؟ هخصم الكمية اللي اتضافت يدوي عشان متتحسبش مرتين.':'تعتبرها تصحيح جرد وتسيب الكمية زي ما هي؟'))return;const ok=await act(()=>q(sb.rpc('settle_manual_open',{p_id:id,p_deduct:ded})),'اتسوّت');if(ok===false)return;await loadAll();render();return}
  if(x==='lnRestore'){const r=await act(()=>q(sb.rpc('restore_invoice_line',{p_line:b.dataset.lid})),'رجع الصنف للفاتورة');if(!r)return;delete invST[id];await loadAll();showInvoice(id);render();return}
  if(x==='cmpOpen'){cmpLine=b.dataset.lid;showInvoice(id);setTimeout(()=>$('#cmpT')?.focus(),0);return}
  if(x==='cmpX'){cmpLine=null;showInvoice(id);return}
  if(x==='cmpSave'){const t=$('#cmpT').value.trim();if(!t){toast('اكتب العميل اشتكى من إيه');return}
    const ok=await act(()=>q(sb.rpc('add_complaint',{p_line:b.dataset.lid,p_note:t})),'اتسجلت الشكوى');if(!ok)return;cmpLine=null;await loadAll();showInvoice(id);render();return}
  if(x==='ffMake'){const i=(S.queue||[]).find(q=>q.id===id);if(i)printHTML(ffMakeSlip(i),'ورقة تصنيع - '+i.no);return}
  if(x==='matAdd'){const n=$('#maN').value.trim();if(n.length<2){toast('اكتب اسم الخامة');return}const k=$('#maK').value;
    const ok=await act(()=>q(sb.rpc('add_material',{p_name:n,p_kind:k,p_unit:k==='oil'?'g':'قطعة'})));if(!ok)return;await loadAll();render();toast('اتضافت "'+n+'"');return}
  if(x==='matBuy'){const m=(S.materials||[]).find(z=>z.id===$('#mbM').value);let qy=+$('#mbQ').value;if(!m||!(qy>0)){toast('اختار الخامة واكتب الكمية');return}
    if(m.kind==='oil'&&$('#mbU').value==='kg')qy*=1000;const t=$('#mbT')&&$('#mbT').value!==''?+$('#mbT').value:null;
    const ok=await act(()=>q(sb.rpc('add_material_purchase',{p_material:m.id,p_qty:qy,p_total:t})));if(!ok)return;await loadAll();render();toast(`اتسجل شراء ${fmtG(qy)} ${m.kind==='oil'?'جم':'قطعة'} ${m.name}`);return}
  if(x==='matAdj'){const inp=document.querySelector(`[data-madj="${id}"]`);if(!inp||inp.value===''){toast('اكتب العدد الفعلي');return}
    const ok=await act(()=>q(sb.rpc('adjust_material',{p_material:id,p_new:+inp.value,p_note:'جرد'})),'اتظبط الرصيد');if(!ok)return;await loadAll();render();return}
  if(x==='rcBulk'){const oil=$('#rbO').value;if(!oil){toast('اختار الزيت الأول');return}
    if(b.dataset.arm!=='1'){b.dataset.arm='1';b.textContent=`متأكد؟ اضغط تاني (${S.products.filter(p=>(!mQ||norm(p.name).includes(norm(mQ)))&&(!mOnly||!hasOil(p.id))).length} صنف)`;return}
    mBulkArm=false;const gr=$('#rbG').value===''?null:+$('#rbG').value,em=$('#rbE').value||null,ex=$('#rbX').value===''?0:+$('#rbX').value;
    const ids=S.products.filter(p=>(!mQ||norm(p.name).includes(norm(mQ)))&&(!mOnly||!hasOil(p.id))).map(p=>p.id);
    const ok=await act(async()=>{for(let k=0;k<ids.length;k+=10)await Promise.all(ids.slice(k,k+10).map(pid=>q(sb.rpc('set_recipe',{p_product:pid,p_oil:oil,p_grams:gr,p_empty:em,p_extra:ex}))))});
    if(!ok)return;await loadAll();render();toast(`اتطبقت التركيبة على ${ids.length} صنف`);return}
  if(x==='ffBuy'){ffBuy=id;render();setTimeout(()=>$('#ffQ')?.select(),0);return}
  if(x==='ffBuyX'){ffBuy=null;return render()}
  if(x==='ffBuySave'){const qy=+$('#ffQ').value;if(!(qy>0)){toast('اكتب الكمية');return}const c=$('#ffC')&&$('#ffC').value!==''?+$('#ffC').value:null;
    const ok=await act(()=>q(sb.rpc('add_purchase',{p_product:id,p_qty:qy,p_cost:c})));if(!ok)return;ffBuy=null;await loadAll();render();toast(`اتسجل شراء ${qy} قطعة ${prod(id)?.name||''}`);return}
  if(x==='shopCopy'||x==='shopWA'||x==='shopPrint'){const list=fulfillPlan().shop;const t=shopText(list);
    if(x==='shopWA'){window.open('https://wa.me/?text='+encodeURIComponent(t),'_blank');return}
    if(x==='shopPrint')return printHTML(`<section class="a4 stm"><header><div><h1>مطلوب من السوق</h1><p><bdi dir="ltr">${dshow(today())}</bdi></p></div></header><table><thead><tr><th class="it">الصنف</th><th>الناقص</th><th>✓</th></tr></thead><tbody>${list.map(x=>`<tr><td class="it">${esc(x.p.name)}</td><td><b>${x.miss}</b></td><td style="width:60px"></td></tr>`).join('')}</tbody></table><div class="tot">الإجمالي: <b>${list.reduce((a,x)=>a+x.miss,0)} قطعة</b></div></section>`,`مطلوب من السوق - ${today()}`);
    try{await navigator.clipboard.writeText(t);toast('اتنسخت القايمة')}catch(_){toast('مقدرتش أنسخ')}return}
});