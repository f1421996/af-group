(function(){
  const AG={hist:[],busy:false};
  const el=id=>document.getElementById(id);
  const fab=el('agFab'),box=el('agBox'),log=el('agLog'),inp=el('agIn');
  const CHIPS={
    maker:['خطة شغلي النهارده، أبدأ بإيه؟','إنتاجي النهارده','إنتاجي الأسبوع ده','آخر أصناف عملتها'],
    stock:['خطة شغلي النهارده، أبدأ بإيه؟','أطلب إيه النهارده؟','إنتاجي الأسبوع ده','الأوردرات المفتوحة','سوفاج فاضل منه كام؟'],
    page:['أوردراتي المفتوحة','سعر سوفاج لو العميل هياخد 300 قطعة','سعر سوفاج لعميل…','العميل … بياخد إيه عادة؟','الفاتورة … وصلت لفين؟'],
    billing:['الأوردرات المفتوحة','سعر صنف لعميل…','الفاتورة … وصلت لفين؟'],
    owner:['أطلب إيه النهارده؟','سعر سوفاج لو العميل هياخد 300 قطعة','قايمة الشراء','إنتاج الفريق الأسبوع ده','خطة الشغل النهارده','افتكر إن …','ناقص إيه في EB-247؟','سعر ليبر انتس لفدوي']
  };
  const fmtA=t=>esc(t).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/(https:\/\/wa\.me\/[^\s<]+)/g,u=>`<a href="${u.replace(/&amp;/g,'&')}" target="_blank" rel="noopener" class="wa">📲 ابعت على واتساب</a>`);
  function add(cls,html){const d=document.createElement('div');d.className='m '+cls;d.innerHTML=html;log.appendChild(d);log.scrollTop=log.scrollHeight;return d}
  function cnt(r){if(!r)return;el('agCnt').textContent=r.owner?'':(r.limit!=null?`${r.used_today}/${r.limit} النهارده`:'')}
  function chips(){const c=el('agChips');const L=CHIPS[ME&&ME.role]||CHIPS.stock;c.innerHTML=L.map(x=>`<button type="button">${esc(x)}</button>`).join('');
    c.querySelectorAll('button').forEach(b=>b.onclick=()=>{const t=b.textContent;if(t.includes('…')){inp.value=t.replace('…','').trim()+' ';inp.focus()}else ask(t)})}
  const cutKey=()=>'ag-cut-'+(ME&&ME.id||'');
  // Restore the last conversation from the usage log (own rows only, RLS). Fails silently: the chat still works without it.
  async function loadHist(){if(AG.histLoaded||!ME)return;AG.histLoaded=true;
    try{let cut=new Date(Date.now()-3*864e5).toISOString();try{const c=localStorage.getItem(cutKey());if(c&&c>cut)cut=c}catch(e){}
      const {data,error}=await sb.from('agent_usage').select('id,q,a,created_at').eq('user_id',ME.id).eq('ok',true).gt('created_at',cut).order('created_at',{ascending:false}).limit(10);
      if(error||!data||!data.length||AG.hist.length)return;const L=data.slice().reverse(),first=log.firstChild,frag=document.createDocumentFragment();
      const mk=(cls,html)=>{const d=document.createElement('div');d.className='m '+cls;d.innerHTML=html;frag.appendChild(d)};
      L.forEach(x=>{mk('u old',esc(x.q||''));mk('a old',fmtA(x.a||''))});
      const sep=document.createElement('div');sep.className='agsep';sep.textContent='⬆ محادثتك السابقة · '+new Date(L[L.length-1].created_at).toLocaleString('ar-EG-u-nu-latn',{day:'numeric',month:'numeric',hour:'numeric',minute:'2-digit'});frag.appendChild(sep);
      log.insertBefore(frag,first);
      L.slice(-3).forEach(x=>AG.hist.push({role:'user',content:String(x.q||'')},{role:'assistant',content:String(x.a||'').slice(0,1500)}));
      log.scrollTop=log.scrollHeight}catch(e){}}
  function reset(){AG.hist=[];log.innerHTML='';add('a',`أهلاً ${esc(ME&&ME.name||'')} 👋\nاسألني عن المخزون، الزيوت، الفواتير، تركيز وسعر صنف لعميل، أو إنتاجك.`);chips()}
  async function ask(q){
    q=(q||'').trim();if(!q||AG.busy)return;AG.busy=true;inp.value='';
    add('u',esc(q));const w=add('a wait','بفكّر…');
    try{
      const {data:{session}}=await sb.auth.getSession();
      if(!session)throw new Error('سجّل دخول تاني');
      const r=await fetch(SB_URL+'/functions/v1/agent',{method:'POST',headers:{'Content-Type':'application/json',apikey:SB_KEY,Authorization:'Bearer '+session.access_token},body:JSON.stringify({q,history:AG.hist.slice(-6)})});
      const j=await r.json().catch(()=>({}));
      if(!r.ok||!j.answer)throw new Error(j.error==='auth'?'سجّل دخول تاني':'المساعد مش متاح دلوقتي');
      w.classList.remove('wait');w.innerHTML=fmtA(j.answer);cnt(j);if(j.id)rateRow(w,j.id);(j.drafts||[]).forEach(drawDraft);
      AG.hist.push({role:'user',content:q},{role:'assistant',content:j.answer});AG.hist=AG.hist.slice(-8);
    }catch(e){w.classList.remove('wait');w.textContent='⚠️ '+(e.message||'حصلت مشكلة')}
    AG.busy=false;log.scrollTop=log.scrollHeight;
  }
  function rateRow(w,id){const r=document.createElement('div');r.className='rt';r.innerHTML='<button type="button" data-v="1" title="رد كويس">👍</button><button type="button" data-v="-1" title="رد مش مظبوط">👎</button>';
    w.appendChild(r);r.querySelectorAll('button').forEach(b=>b.onclick=async()=>{const v=+b.dataset.v;r.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));
      try{await sb.rpc('ag_rate',{p_id:id,p_val:v});if(v<0)toast('شكرًا، فارس هيراجع الرد ده')}catch(e){}})}
  const nf=n=>(+n||0).toLocaleString('en-US');
  function drawDraft(d){
    const el=document.createElement('div');el.className='dr';
    el.innerHTML=`<h4>🧾 مسودة فاتورة — ${esc(d.customer)}${d.page?' · '+esc(d.page):''}</h4>
      ${d.isNew?`<div style="background:#fff7d6;color:#6b4e00;border-radius:8px;padding:6px 9px;margin:0 0 6px;font-size:.86em">🆕 عميل جديد${d.phone?' · '+esc(d.phone):' · من غير رقم'} — هيتسجل مع الفاتورة</div>`:''}
      <table><tr><th>الصنف</th><th>كمية</th><th>سعر</th><th>إجمالي</th></tr>${(d.lines||[]).map(l=>`<tr><td>${esc(l.name)}${l.F?` <small>F${esc(l.F)}${l.g?` · ${esc(l.g)} جم`:''}</small>`:''}</td><td>${nf(l.qty)}</td><td>${nf(l.price)}<small>${esc(l.src||'')}</small></td><td>${nf(l.qty*l.price)}</td></tr>`).join('')}</table>
      <div class="tot"><span>الإجمالي</span><span>${nf(d.total)}</span></div>
      <div class="act"><button type="button" class="ok">✅ سجّل الفاتورة</button><button type="button" class="no">إلغاء</button></div><div class="st"></div>`;
    log.appendChild(el);log.scrollTop=log.scrollHeight;
    const ok=el.querySelector('.ok'),no=el.querySelector('.no'),st=el.querySelector('.st'),act=el.querySelector('.act');
    no.onclick=()=>{act.remove();st.textContent='اتلغت. محدش سجّل حاجة.'};
    ok.onclick=async()=>{ok.disabled=no.disabled=true;ok.textContent='بسجّل…';
      const {data,error}=await sb.rpc('ag_commit_draft',{p_id:d.id});
      if(error){ok.disabled=no.disabled=false;ok.textContent='✅ سجّل الفاتورة';st.textContent='⚠️ '+(error.message==='draft_expired'?'المسودة قديمة، اطلبها تاني':error.message);return}
      act.remove();st.innerHTML=`✅ اتسجلت الفاتورة <b>${esc(data.no||'')}</b>${data.already?' (كانت متسجلة قبل كده)':''}.${d.isNew&&!data.already?' والعميل الجديد اتضاف.':''} الدفع سجّله من الفاتورة لو اتدفع حاجة.`;
      AG.hist.push({role:'assistant',content:`تم: اتسجلت الفاتورة ${data.no} لـ ${d.customer}.`});
      try{if(typeof loadAll==='function'){await loadAll();if(typeof render==='function')render()}}catch(e){}
    };
  }
  async function usage(){
    const w=add('a wait','بجيب الاستهلاك…');
    const {data:u,error}=await sb.rpc('ag_usage_summary');
    if(error){w.textContent='⚠️ '+error.message;return}
    w.classList.remove('wait');w.id='';
    w.innerHTML=`<div id="agUse"><b>📊 استهلاك الشهر</b><br>${fmt(u.month_cost)}$ من ${fmt(u.cap)}$ — ${u.month_msgs} رسالة<br>
     <table><tr><th>المستخدم</th><th>النهارده</th><th>الشهر</th><th>$</th></tr>${(u.users||[]).map(x=>`<tr><td>${esc(x.name)}</td><td>${x.today}</td><td>${x.month}</td><td>${fmt(x.cost)}</td></tr>`).join('')||'<tr><td colspan=4>لسه مفيش</td></tr>'}</table>
     <div style="margin-top:8px">حد يومي لكل موظف <input id="agD" type="number" min="1" max="500" value="${u.daily_limit}"> سقف شهري $ <input id="agC" type="number" min="0" max="200" step="0.5" value="${u.cap}"> <button type="button" id="agSave" class="btn sm">حفظ</button></div>
     <details style="margin-top:6px" ${(u.bad||[]).length?'open':''}><summary>👎 ردود محتاجة مراجعة (${(u.bad||[]).length})</summary>${(u.bad||[]).map(x=>`<div style="margin:4px 0">${esc(x.at)} — <b>${esc(x.name)}</b>: ${esc(x.q)}<br><small>${esc(x.a||'')}</small></div>`).join('')||'<div>مفيش 👌</div>'}</details>
     <details style="margin-top:6px"><summary>📌 قواعدك للمساعد (${(u.rules||[]).length}) · أسماء اتعلمها: ${u.learned||0}</summary>${(u.rules||[]).map(x=>`<div style="margin:4px 0">• ${esc(x.body)} <button type="button" class="btn sm" data-rdel="${x.id}">مسح</button></div>`).join('')||'<div>مفيش قواعد. اكتب للمساعد: «افتكر إن …»</div>'}</details>
     <details style="margin-top:6px"><summary>آخر الأسئلة</summary>${(u.recent||[]).map(x=>`<div>${esc(x.at)} — <b>${esc(x.name)}</b>: ${esc(x.q)}${x.ok?'':' ⚠️'}</div>`).join('')}</details></div>`;
    w.querySelectorAll('[data-rdel]').forEach(b=>b.onclick=async()=>{const {error}=await sb.rpc('ag_del_rule',{p_id:+b.dataset.rdel});if(!error)b.parentElement.remove();toast(error?error.message:'اتمسحت')});
    el('agSave').onclick=async()=>{const {error}=await sb.rpc('ag_set_config',{p_daily:+el('agD').value,p_cap:+el('agC').value});toast(error?error.message:'اتحفظ')};
    log.scrollTop=log.scrollHeight;
  }
  async function checkBrief(){try{const {data}=await sb.rpc('ag_my_brief',{p_seen:false});if(!data)return;AG.brief=data;if(!data.seen)fab.classList.add('dot');if(location.hash==='#brief'){openBox();history.replaceState(null,'',location.pathname)}}catch(e){}}
  function showBrief(){if(!AG.brief||AG.briefShown)return;AG.briefShown=true;const d=add('a brief',fmtA(AG.brief.body));fab.classList.remove('dot');sb.rpc('ag_my_brief',{p_seen:true}).then(()=>{},()=>{});AG.hist.push({role:'user',content:'رسالة الصبح'},{role:'assistant',content:AG.brief.body});return d}
  function openBox(){box.hidden=false;if(!log.children.length){reset();loadHist()}showBrief();setTimeout(()=>inp.focus(),50)}
  fab.onclick=openBox;
  try{navigator.serviceWorker&&navigator.serviceWorker.addEventListener('message',e=>{if(e.data&&e.data.type==='push-open'&&String(e.data.url||'').includes('#brief')){if(!AG.brief)checkBrief().then(openBox);else openBox()}})}catch(e){}
  el('agX').onclick=()=>{box.hidden=true};
  el('agNew').onclick=()=>{try{localStorage.setItem(cutKey(),new Date().toISOString())}catch(e){};AG.histLoaded=true;reset()};
  el('agUseBtn').onclick=usage;
  el('agForm').onsubmit=e=>{e.preventDefault();ask(inp.value)};
  inp.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();ask(inp.value)}});
  const t=setInterval(()=>{
    const app=document.getElementById('app');
    if(typeof ME!=='undefined'&&ME&&app&&!app.hidden){if(fab.hidden&&!AG.briefChecked){AG.briefChecked=true;checkBrief()}fab.hidden=false;el('agUseBtn').hidden=ME.role!=='owner'}
    else{fab.hidden=true;box.hidden=true;if(typeof ME==='undefined'||!ME){AG.hist=[];AG.histLoaded=false;log.innerHTML='';AG.brief=null;AG.briefShown=false;AG.briefChecked=false;fab.classList.remove('dot')}}
  },1000);
})();