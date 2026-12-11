/* ---------- MAKER (عامل تصنيع) ---------- */
async function loadMaker(){spin(true);try{
  const [prods,queue]=await Promise.all([all('products','id,code,brand,name,track',x=>x.order('code')),q(sb.rpc('fulfillment_queue',{p_days:1}))]);
  S.products=prods.map(p=>({id:p.id,code:p.code,brand:p.brand,name:p.name,track:p.track,prices:{},cost:null,stock:0}));
  S.ranks=Object.fromEntries(((await q(sb.rpc('work_ranks')).catch(()=>[]))||[]).map(r=>[r.id,+r.rank]));
  S.queue=(queue||[]).map(x=>({...x,ship:0,paid:0,ret:0,lines:(x.lines||[]).map(l=>({...l,qty:+l.qty,price:0,g:l.g==null?null:+l.g}))}));
  ['customers','invoices','payments','returns','orders','links','expenses','recurring','moves','purAll','purchases','cancelled','complaints','audit','materials','low','daily','oilBuys','mlog'].forEach(k=>S[k]=[]);
  S.recipes={};S.conc={};S.mcost={};S.profiles={};S.alias={};S.next={};PIDX=null;lastLoad=Date.now();SH.at=0;await loadShort();await loadAssign();await loadMsgs();
 }finally{spin(false)}}
let wkMode='orders';
async function loadShort(){try{const [a,b]=await Promise.all([q(sb.rpc('short_lines')),q(sb.rpc('list_overrides'))]);S.short=a||{};S.ovr=b||[]}catch(e){S.short=S.short||{};S.ovr=S.ovr||[]}}
const ovrOf=lid=>(S.ovr||[]).find(o=>o.lid===lid);
let tmAud='work',tmIss=null;const AUDN={work:'العمال والمخزن',page:'الصفحات',all:'الكل'};
async function loadMsgs(){try{if(!ME)return;if(ME.role==='owner'){S.tmsg=(await q(sb.rpc('team_msgs_status')))||[];try{S.onotes=(await q(sb.rpc('owner_notes_list')))||[]}catch(e){S.onotes=S.onotes||[]}}else{S.msgs=(await q(sb.rpc('my_team_msgs')))||[]}}catch(e){logErr('quiet',e,'23.1')}}
function noteBar(){if(!ME||ME.role!=='owner')return '';const L=Array.isArray(S.onotes)?S.onotes:[];if(!L.length)return '';const RN={page:'صفحة',billing:'حسابات',stock:'مخزن',maker:'تصنيع'};
  return `<div class="tmb" role="status"><div class="h"><span>📨 رسايل من الفريق عن طريق المساعد (${L.length})</span>${L.length>1?'<button class="btn sm" data-x="plNote" data-id="">✓ قريت الكل</button>':''}</div>${L.slice(0,6).map(n=>`<div class="onote"><div><b>${esc(n.name||'موظف')}</b> <small>${RN[n.role]||''} · ${tAgo(n.at)}</small><div class="b">${esc(n.body)}</div></div><button class="go done" data-x="plNote" data-id="${n.id}">✓ قريت</button></div>`).join('')}${L.length>6?`<small class="sub">و${L.length-6} كمان</small>`:''}</div>`}
function msgBar(){if(!ME||ME.role==='owner'||!(S.msgs||[]).length)return '';const m=S.msgs[0],n=S.msgs.length;
  return `<div class="tmb" role="alert"><div class="h"><span>📣 رسالة من ${esc(m.from||'فارس')}${n>1?` <small>(1 من ${n})</small>`:''}</span><small>${tAgo(m.at)}</small></div><div class="b">${esc(m.body)}</div>
  ${tmIss===m.id?`<textarea id="tmR" dir="rtl" placeholder="اكتب المشكلة في سطر…"></textarea><div class="a"><button class="go done" data-x="tmSend" data-id="${m.id}">ابعت الرد</button><button class="go iss" data-x="tmIssX">إلغاء</button></div>`
   :`<div class="a"><button class="go done" data-x="tmOk" data-id="${m.id}">✓ تمام، قريت</button><button class="go iss" data-x="tmIss" data-id="${m.id}">💬 عندي مشكلة</button></div>`}</div>`}
function teamMsgPanel(){const L=S.tmsg||[];
  return `<div class="panel"><h3>📣 رسالة للفريق</h3><div class="tmc">${Object.entries(AUDN).map(([k,v])=>`<button class="${tmAud===k?'on':''}" data-x="tmAud" data-id="${k}">${v}</button>`).join('')}</div>
  <textarea id="tmBody" dir="rtl" rows="3" style="width:100%" placeholder="مثلاً: ابدأوا بأوردر EB-242 الأول"></textarea>
  <div class="row" style="justify-content:space-between;margin-top:6px"><span class="sub">بتفضل فوق شاشتهم لحد ما يدوسوا "قريت"</span><button class="btn pri" data-x="tmPost">📨 ابعت</button></div>
  ${L.length?`<div style="margin-top:10px">${L.map(m=>{const rd=m.reads||[],pd=m.pend||[],tot=rd.length+pd.length,rep=rd.filter(r=>r.reply);return `<div class="tml"><div class="t"><div><b>${esc(m.body)}</b></div><span class="st ${pd.length?'w':''}">قرا ${rd.length} من ${tot}</span></div>
   <small>${AUDN[m.aud]||(String(m.aud).startsWith('u:')?'لشخص واحد':'')} · ${tAgo(m.at)}${rd.filter(r=>!r.reply).length?` · ✓ ${rd.filter(r=>!r.reply).map(r=>esc(r.n)).join('، ')}`:''}</small>
   ${rep.map(r=>`<div class="rp">💬 <b>${esc(r.n)}</b>: ${esc(r.reply)}</div>`).join('')}
   <div class="row" style="justify-content:space-between">${pd.length?`<small>⏳ لسه: ${pd.map(esc).join('، ')}</small>`:'<small>✅ الكل قرا</small>'}<button class="lnk" data-x="tmArc" data-id="${m.id}">إخفاء</button></div></div>`}).join('')}</div>`:''}</div>`}
function shTxt(sh){const P=l=>S.short[l.lid]||{},E=sh.filter(l=>P(l).e),O=sh.filter(l=>P(l).o),p=[];
  if(E.length){const eh=+P(E[0]).eh,en=E.reduce((t,l)=>t+(+P(l).en||0),0);p.push(`فارغ على الرف <b class="num">${fmt(eh)}</b> والمطلوب <b class="num">${fmt(en)}</b>`)}
  if(O.length){const oh=+P(O[0]).oh,on=O.reduce((t,l)=>t+(+P(l).on||0),0);p.push(`زيت <b class="num">${fmt(oh)}</b> من <b class="num">${fmt(on)}</b> جم`)}
  return p.join(' · ')}
function ovrBar(){if(!ME||ME.role!=='owner'||!(S.ovr||[]).length)return '';const L=S.ovr;
  return `<div class="ovr"><div class="ovh"><b>🔓 طلبات سماح · ناقص خامة (${L.length})</b>${L.length>1?`<button class="btn sm" data-x="ovOk" data-id="all">✓ وافق على الكل</button>`:''}</div>${L.map(o=>`<div class="ovrow"><div><b>${esc(o.name)}</b> × ${fmt(+o.qty)}<small>${esc(o.by||'')} · ${esc(o.cust||'')} <bdi dir="ltr">${esc(o.no||'')}</bdi> · ${tAgo(o.at)}</small><div class="ovd">${esc(o.detail||'')}</div></div><button class="wbtn done" data-x="ovOk" data-id="${o.id}" aria-label="سماح">✓</button><button class="wbtn no" data-x="ovNo" data-id="${o.id}" aria-label="رفض">✕</button></div>`).join('')}</div>`}
const lineSt=l=>isCk(l)?'done':l.cl_me?'mine':l.cl_by?'other':'free';
/* ---------- work assignments: "شغلك النهارده" (the owner sends it from the decision center) ----------
   An assignment is not a claim: the worker still presses "ابدأ" himself, so start times stay real.
   If the assignments call fails for any reason the work screen behaves exactly as before. */
let wkPlanAll=false;
async function loadAssign(){if(!ME||!['owner','stock','maker'].includes(ME.role)){S.assign=[];return}try{S.assign=(await q(sb.rpc('work_assignments_active')))||[]}catch(e){S.assign=S.assign||[]}}
const asgOf=lid=>(S.assign||[]).find(a=>a.line===lid&&!a.done);
const asgOther=ids=>{const m=new Map();ids.forEach(id=>{const a=asgOf(id);if(a&&ME&&a.worker!==ME.id)m.set(a.worker,a.name)});return [...m.values()]};
const asgWarn=ids=>{if(!ME||ME.role==='owner')return true;const o=asgOther(ids);return !o.length||confirm(`الصنف ده متوزّع على ${o.join(' و')}.\nتاخده انت برضه؟`)};
const asgTag=a=>{if(!ME)return '';const m=a.some(l=>{const x=asgOf(l.lid);return x&&x.worker===ME.id}),o=asgOther(a.map(l=>l.lid));return m?`<span class="ptag me">📋 من شغلك النهارده</span>`:o.length?`<span class="ptag">📋 متوزّع على ${esc(o.join(' و'))}</span>`:''};
const pMin=m=>{m=Math.round(+m||0);return m>=60?`${Math.floor(m/60)} س${m%60?` ${m%60} د`:''}`:`${m} د`};
function planBox(pendAll,isSh){
  const mine=(S.assign||[]).filter(a=>ME&&a.worker===ME.id);if(!mine.length)return '';
  const idx=new Map();pendAll.forEach(i=>i.lines.forEach(l=>idx.set(l.lid,{...l,cust:i.cust,no:i.no})));
  const openL=[...idx.values()].filter(l=>!isCk(l));
  const open=mine.filter(a=>!a.done&&idx.has(a.line)&&!isCk(idx.get(a.line))).sort((a,b)=>a.pos-b.pos);
  const doneA=mine.filter(a=>a.done||(idx.has(a.line)&&isCk(idx.get(a.line))));
  const tot=open.length+doneA.length;if(!tot)return '';
  const G=[],gk=new Map();open.forEach(a=>{const l=idx.get(a.line),k=l.pid+'|'+l.g;let g=gk.get(k);if(!g){g={pid:l.pid,name:l.name,g:l.g,ls:[],mins:0};gk.set(k,g);G.push(g)}g.ls.push(l);g.mins+=+a.mins||0});
  G.forEach(g=>{g.st=g.ls.some(l=>l.cl_me)?'mine':g.ls.every(l=>lineSt(l)==='other')?'other':'free';g.qty=g.ls.reduce((t,l)=>t+l.qty,0);g.sh=g.ls.some(isSh);g.conc=openL.some(l=>l.pid===g.pid&&l.g!=null&&g.g!=null&&l.g!==g.g)});
  const nxt=G.find(g=>g.st==='free'&&!g.sh&&g.g!=null);
  const left=G.filter(g=>g.st!=='other'),leftP=left.reduce((t,g)=>t+g.qty,0),leftM=left.reduce((t,g)=>t+g.mins,0);
  const at=mine.reduce((m,a)=>a.at>m?a.at:m,'');
  const row=(g,k)=>{const lids=g.ls.map(l=>l.lid).join(','),free=g.ls.filter(l=>lineSt(l)==='free').map(l=>l.lid).join(',');
    return `<div class="pit ${g===nxt?'now':''} ${g.st==='other'?'dim':''}"><span class="pi num">${k+1}</span>
     <div class="pn"><b>${esc(g.name)}</b>${g.g!=null?`<span class="pg num">تركيز ${fmtG(g.g)} جم</span>`:''}<small>${g.ls.map(l=>`${esc(l.cust||'')} <bdi dir="ltr">${esc(l.no||'')}</bdi> × ${l.qty}`).join(' · ')}${g.mins?` · ≈ ${pMin(g.mins)}`:''}</small></div>
     <div class="pq num">${g.qty}<small>قطعة</small></div>
     ${g.conc?`<div class="pnote w">⚠️ نفس الصنف مطلوب بتركيز تاني كمان. اتأكد إنك بتعبّي <b>${fmtG(g.g)} جم</b>.</div>`:''}
     ${g.g==null?`<div class="pnote w">⚠️ مستني التركيز يتحدد قبل ما تبدأ.</div>`:''}
     ${g.sh&&g.st!=='other'?`<div class="pnote b">⛔ ناقص خامة. اطلب سماح من قسم "ناقص خامة" تحت.</div>`:''}
     ${g.st==='mine'?`<div class="pnote i">🔧 معاك دلوقتي · لما تخلص علّم ✓ من "معايا دلوقتي" تحت</div>`:g.st==='other'?`<div class="pnote w">أخده ${esc([...new Set(g.ls.map(l=>l.cl_by).filter(Boolean))].join(' و'))} · مش محتاج تعمله</div>`
      :`<div class="pa">${g.g!=null&&free?`<button class="go start" data-x="wkClaimB" data-id="${g.pid}" data-lids="${free}">ابدأ</button>`:''}<button class="lnk" data-x="wkNo" data-lids="${lids}">مش هقدر أعمله</button></div>`}
    </div>`};
  const show=wkPlanAll?G:G.slice(0,6);
  return `<div class="plan"><div class="ph"><b>📋 شغلك النهارده</b><small>فارس وزّعه ${at?tAgo(at):''}</small></div>
   <div class="pbar"><i style="width:${Math.round(doneA.length*100/tot)}%"></i></div>
   <div class="pmeta"><span>خلصت <b class="num">${doneA.length}</b> من <b class="num">${tot}</b></span>${left.length?`<span>باقي <b class="num">${left.length}</b> صنف · <b class="num">${leftP}</b> قطعة${leftM?` · ≈ <b class="num">${pMin(leftM)}</b>`:''}</span>`:''}</div>
   ${G.length?show.map(row).join('')+(G.length>6?`<div class="pmore"><button class="lnk" data-x="wkPlanAll">${wkPlanAll?'اعرض أقل':`اعرض الباقي (${G.length-6} صنف)`}</button></div>`:''):`<div class="pnote i" style="margin-bottom:8px">🎉 خلصت كل اللي متوزّع عليك. لو فاضي كمّل من "عايز يتعمل" تحت.</div>`}</div>`}
let wkPick=false;let wkQ='',wkOil=null,wkSec='',wkOrd=(()=>{try{return localStorage.getItem('af-wkord')||''}catch(e){return ''}})();
function vWork(){
  const pendAll=wkRank((S.queue||[]).filter(x=>!x.done).sort((a,b)=>a.date.localeCompare(b.date)||String(a.no).localeCompare(String(b.no))));const me=ME.name;const td=today();
  if(wkOrd&&!pendAll.some(i=>i.id===wkOrd))wkOrd='';
  const pend=wkOrd?pendAll.filter(i=>i.id===wkOrd):pendAll;
  const left=i=>i.lines.filter(l=>!isCk(l)).reduce((a,l)=>a+l.qty,0);
  // order picker: one stable bar + a vertical list (replaces the sideways-scrolling chips)
  const shL=l=>role!=='owner'&&!!(S.short||{})[l.lid]&&ovrOf(l.lid)?.st!=='approved';
  const oRow=i=>{const g=invPct(i),rk=(S.ranks||{})[i.id],op=i.lines.filter(l=>!isCk(l));const mine=op.filter(l=>l.cl_me).length,asg=op.filter(l=>{const a=asgOf(l.lid);return a&&ME&&a.worker===ME.id}).length,sh=op.filter(shL).length;
    const meta=[mine?`🔧 معاك ${mine} صنف`:'',asg?`📋 من شغلك النهارده ${asg}`:'',sh?`⛔ ناقص خامة ${sh}`:''].filter(Boolean).join(' · ');
    return `<button class="orow ${i.id===wkOrd?'on':''}" data-x="wkOrd" data-id="${i.id}"><span class="ork num">${rk?'#'+rk:'•'}</span><span class="oin"><b>${esc(i.cust||i.no)}</b><small dir="ltr">${esc(i.no)}</small><span class="opb"><i style="width:${g.pct}%"></i></span>${meta?`<small class="ometa">${meta}</small>`:''}</span><span class="oleft"><b class="num">${left(i)}</b><small>قطعة باقية</small></span></button>`};
  const cur=wkOrd?pendAll.find(i=>i.id===wkOrd):null,allLeft=pendAll.reduce((a,i)=>a+left(i),0);
  const chips=pendAll.length>1?`<div class="obox ${wkPick?'open':''}">
    <button class="ohead" data-x="wkPick" aria-expanded="${wkPick}"><span class="oin">${cur?`<small>شغّال على أوردر واحد</small><b>${(S.ranks||{})[cur.id]?`<span class="num" style="color:var(--accent)">#${S.ranks[cur.id]}</span> `:''}${esc(cur.cust||cur.no)} <small dir="ltr">${esc(cur.no)}</small></b>`:`<small>${rankOn()?'🎯 ابدأ بأوردر #1 وكمّل بالترتيب':'بتشوف شغل'}</small><b>كل الأوردرات <small>${pendAll.length} أوردر</small></b>`}</span><span class="oleft"><b class="num">${cur?left(cur):allLeft}</b><small>قطعة باقية</small></span><span class="ocar">${wkPick?'✕ اقفل':'اختار أوردر ▾'}</span></button>
    ${wkPick?`<div class="olist"><button class="orow ${wkOrd?'':'on'}" data-x="wkOrd" data-id=""><span class="ork">∑</span><span class="oin"><b>كل الأوردرات</b><small>اشتغل من أي أوردر${rankOn()?' بالترتيب':''}</small></span><span class="oleft"><b class="num">${allLeft}</b><small>قطعة باقية</small></span></button>${pendAll.map(oRow).join('')}</div>`:cur?`<button class="oback" data-x="wkOrd" data-id="">↩ رجّعني لكل الأوردرات</button>`:''}
  </div>`:(rankOn()?`<div class="panel" style="padding:10px 12px;margin:0 0 8px;border-inline-start:4px solid var(--accent)"><b>🎯 اشتغل بالترتيب</b> <span class="sub">ابدأ بأوردر #1، ولما يخلص كمّل في #2…</span></div>`:'');
  const myToday=(S.queue||[]).flatMap(i=>i.lines.map(l=>({...l,cust:i.cust}))).filter(l=>isCk(l)&&l.ck_by===me&&l.ck_at&&ld(new Date(l.ck_at))===td);
  const B={};pend.forEach(i=>i.lines.forEach(l=>{if(isCk(l))return;const b=(B[l.pid]??={pid:l.pid,name:l.name,oil:l.oil,free:[],mine:[],other:[],noG:[]});
    const x={...l,cust:i.cust,no:i.no};const st=lineSt(l);if(l.g==null&&!l.oil&&!l.oid)(b.ready??=[]).push(x);else if(l.g==null)b.noG.push(x);else if(st==='mine')b.mine.push(x);else if(st==='free')b.free.push(x);else b.other.push(x)}));
  const L=Object.values(B);const pcs=a=>a.reduce((s,l)=>s+l.qty,0),oil=a=>a.reduce((s,l)=>s+l.qty*l.g,0);
  const gTxt=a=>{const v=a.map(l=>+l.g),mn=Math.min(...v),mx=Math.max(...v);return mn===mx?`${fmtG(mn)} جم`:`${fmtG(mn)}–${fmtG(mx)} جم`};
  const W=role!=='owner',SH=S.short||{};const isOk=l=>ovrOf(l.lid)?.st==='approved';const isSh=l=>!!SH[l.lid]&&!isOk(l);
  const shBox=a=>{const sh=a.filter(isSh);if(!sh.length)return a.some(isOk)?`<div class="wsh" style="color:var(--ok);background:var(--ok-soft)"><span>✅ <b>فارس سمح</b> · اعمله ودوس ✓ لما تخلص</span></div>`:'';const pd=sh.filter(l=>ovrOf(l.lid)?.st==='pending').length,rj=sh.filter(l=>ovrOf(l.lid)?.st==='rejected').length;
    return `<div class="wsh"><span>⛔ <b>ناقص</b> ${shTxt(sh)}</span>${!pd&&rj?`<span class="n">✕ فارس رفض</span>`:''}</div>`};
  const askBtn=a=>{const sh=a.filter(isSh),open=sh.filter(l=>ovrOf(l.lid)?.st!=='pending');return open.length?`<button class="go ask" data-x="wkAsk" data-lids="${open.map(l=>l.lid).join(',')}">🔓 اطلب سماح</button>`:`<div class="go wait">⏳ مستني سماح فارس</div>`};
  const shCard=(b,a)=>`<div class="wcard sh" data-wn="${esc(norm(b.name))}" ${wqn&&!norm(b.name).includes(wqn)?'hidden':''}><div class="wnm"><b>${esc(b.name)}</b><small>${pcs(a)} قطعة${a.length>1?` · ${a.length} أوردر`:''}</small></div>${shBox(a)}<div class="wgo2">${askBtn(a)}<button class="go start" data-x="wkClaimB" data-id="${b.pid}" data-lids="${a.map(l=>l.lid).join(',')}">ابدأ</button></div></div>`;
  const card=(b,a,kind)=>{const mixed=new Set(a.map(l=>+l.g)).size>1;const anySh=W&&a.some(isSh);
    return `<div class="wcard ${kind}"><div class="wnm"><b>${esc(b.name)}</b>${b.oil?`<small>${esc(b.oil)}</small>`:''}</div>${shBox(a)}${kind==='other'?'':asgTag(a)}
     <div class="wbig"><div><b class="num">${pcs(a)}</b><small>قطعة</small></div><div><b class="num">${gTxt(a)}</b><small>${mixed?'تركيز مختلف':'للقطعة'}</small></div><div class="oil"><b class="num">${kgS(oil(a))}</b><small>زيت كله</small></div></div>
     <div class="wrows">${a.map(l=>`<div class="wrow"><span><b>${esc(l.cust||'')}</b> <small class="sub num" dir="ltr">${esc(l.no||'')}</small></span><span class="wq num">${l.qty} × ${fmtG(l.g)} جم</span>${a.length<2?'':kind==='mine'?(W&&isSh(l)?`<span class="wbtns"><small style="color:var(--bad)">ناقص</small></span>`:`<span class="wbtns">${l.qty>1?`<button class="wbtn" data-x="wkPart" data-lid="${l.lid}">جزء</button>`:''}<button class="wbtn done" data-x="wkDone" data-lid="${l.lid}" aria-label="خلصت ${esc(l.cust||'')}">✓</button></span>`):`<span class="wbtns"><button class="wbtn" data-x="wkClaim" data-lid="${l.lid}">ابدأ</button><button class="wbtn done" data-x="wkDone" data-lid="${l.lid}" aria-label="خلصت ${esc(l.cust||'')}">✓</button></span>`}</div>`).join('')}</div>
     ${kind==='mine'?(()=>{const pl=a.find(l=>l.lid===wkPartL);return pl?`<div class="wpart"><b>عملت كام من ${pl.qty}${a.length>1?` (${esc(pl.cust||'')})`:''}؟</b><div class="row" style="gap:6px;flex-wrap:nowrap"><input type="number" id="wkPN" min="1" max="${pl.qty-1}" inputmode="numeric" class="qin" placeholder="العدد"><button class="btn pri" data-x="wkPartSave" data-lid="${pl.lid}">سجّل</button><button class="btn ghost" data-x="wkPartX">إلغاء</button></div><small class="sub">الباقي هيفضل معاك تكمّله، أو دوس "سيبه" لحد تاني.</small></div>`:''})():''}
     ${kind==='mine'?`${anySh?askBtn(a):`<button class="go done" data-x="wkDoneB" data-id="${b.pid}" data-lids="${a.map(l=>l.lid).join(',')}">✓ خلصت ${a.length>1?`الكل (${pcs(a)} قطعة)`:''}</button>`}
      ${wkOil===b.pid?`<label class="woil">الزيت اللي اتصرف فعلًا <input type="number" step="0.1" min="0" data-wka="${b.pid}" value="${fmtG(oil(a))}" class="qin" inputmode="decimal"> جم</label>`:''}
      <div class="wact">${a.length===1&&a[0].qty>1&&!anySh?`<button class="lnk" data-x="wkPart" data-lid="${a[0].lid}">خلصت جزء بس</button>`:''}<button class="lnk" data-x="wkOil" data-id="${b.pid}">${wkOil===b.pid?'إلغاء':'صرفت زيت مختلف؟'}</button><button class="lnk" data-x="wkFreeB" data-id="${b.pid}" data-lids="${a.map(l=>l.lid).join(',')}">سيبه</button></div>`+(b.free.length?`<div class="wmore"><small>⬜ نفس الصنف فاضي في أوردرات تانية:</small><div class="wrows">${b.free.map(l=>`<div class="wrow"><span><b>${esc(l.cust||'')}</b> <small class="sub num" dir="ltr">${esc(l.no||'')}</small></span><span class="wq num">${l.qty} × ${fmtG(l.g)} جم</span><button class="wbtn" data-x="wkClaim" data-lid="${l.lid}">ابدأ</button></div>`).join('')}</div></div>`:'')
     :`<div class="wgo2"><button class="go done" data-x="wkQuick" data-id="${b.pid}" data-lids="${a.map(l=>l.lid).join(',')}">✓ خلصته${a.length>1?` كله (${pcs(a)})`:''}</button><button class="go start" data-x="wkClaimB" data-id="${b.pid}" data-lids="${a.map(l=>l.lid).join(',')}">ابدأ</button></div>`}</div>`};
  const mineB=L.filter(b=>b.mine.length),freeAllB=L.filter(b=>b.free.length&&!b.mine.length).sort((x,y)=>pcs(y.free)-pcs(x.free));const freeB=W?freeAllB.filter(b=>!b.free.some(isSh)):freeAllB,shB=W?freeAllB.filter(b=>b.free.some(isSh)):[];const wqn=wkQ?norm(wkQ):'';const shownN=freeB.filter(b=>!wqn||norm(b.name).includes(wqn)).length;const freeAll=L.filter(b=>b.free.length&&!b.mine.length).length;
  const othB=L.filter(b=>b.other.length&&!b.free.length);const noG=L.flatMap(b=>b.noG);const ready=L.flatMap(b=>b.ready||[]);
  const mineN=pcs(L.flatMap(b=>b.mine)),freeN=pcs(L.flatMap(b=>b.free))+pcs(L.flatMap(b=>b.ready||[])),doneN=pcs(myToday);
  const last=[...myToday].sort((a,b)=>String(b.ck_at).localeCompare(String(a.ck_at)))[0];
  const elseMine=wkOrd?pendAll.filter(i=>i.id!==wkOrd).flatMap(i=>i.lines).filter(l=>!isCk(l)&&l.cl_me):[];
  const elseBar=elseMine.length?`<div class="wlast" style="background:var(--warn-soft)"><span>⚠️ معاك كمان <b>${elseMine.length}</b> صنف في أوردرات تانية</span><button class="btn sm" data-x="wkOrd" data-id="">اعرضهم</button></div>`:'';
  const lastBar=elseBar+(last?`<div class="wlast"><span>آخر حاجة عملتها: <b>${esc(last.name)}</b> × ${last.qty} · ${esc(last.cust||'')}</span><button class="btn sm" data-x="wkUndo" data-lid="${last.lid}">↩ داست غلط؟ رجّعه</button></div>`:'');
  return `${chips}${lastBar}<div class="wstat"><div class="${mineN?'on':''}">معاك <b class="num">${mineN}</b></div><div>عايز يتعمل <b class="num">${freeN}</b></div><div>عملت النهارده <b class="num">${doneN}</b></div></div>
  ${planBox(pendAll,l=>W&&isSh(l))}
  ${mineB.length?`<h3 class="wh">🔧 معايا دلوقتي</h3>${mineB.map(b=>card(b,b.mine,'mine')).join('')}`:''}
  ${freeAll>5?`<input type="text" dir="rtl" id="wkQ" class="wq-in" placeholder="🔍 دوّر على صنف…" value="${esc(wkQ)}" autocomplete="off" enterkeyhint="search">`:''}
  ${freeB.length?`<h3 class="wh">⬜ عايز يتعمل <span id="wkQn">${wqn?` · ${shownN} من ${freeAll}`:''}</span></h3><div class="panel empty" id="wkQe" ${wqn&&!shownN?'':'hidden'}>مفيش صنف بالاسم ده فاضي</div>${freeB.map(b=>card(b,b.free,'free').replace('<div class="wcard free"',`<div class="wcard free" data-wn="${esc(norm(b.name))}" ${wqn&&!norm(b.name).includes(wqn)?'hidden':''}`)).join('')}`:mineB.length||shB.length?'':`<div class="panel empty">${pend.length?'مفيش حاجة فاضية تتعمل دلوقتي 👌':'مفيش أوردرات مستنية 👌'}</div>`}
  ${shB.length?`<div class="wdet bad"><button class="wsum" data-x="wkSec" data-id="sh">${wkSec==='sh'||wqn?'▾':'◂'} ⛔ ناقص خامة · محتاج سماح (${shB.length} صنف · ${pcs(shB.flatMap(b=>b.free))} قطعة)</button>${wkSec==='sh'||wqn?`<div style="display:flex;flex-direction:column;gap:8px;padding-bottom:10px">${shB.map(b=>shCard(b,b.free)).join('')}</div>`:''}</div>`:''}
  ${othB.map(b=>{const by=[...new Set(b.other.map(l=>l.cl_by))];return `<div class="wcard other"><div class="wnm"><b>${esc(b.name)}</b><small>${pcs(b.other)} قطعة</small></div><div class="sub">⛔ ${by.map(esc).join(' و ')} شغال عليه${b.other[0].cl_at?' من '+tAgo(b.other[0].cl_at):''}</div></div>`}).join('')}
  ${ready.length?`<h3 class="wh">📦 أصناف جاهزة · بتتحط في الأوردر بس</h3><div class="wcard"><div class="wrows">${ready.map(l=>`<div class="wrow"><span><b>${esc(l.name)}</b> <small class="sub">${esc(l.cust||'')} <bdi dir="ltr">${esc(l.no||'')}</bdi></small></span><span class="wq num">× ${l.qty}</span><button class="wbtn done" data-x="wkDone" data-lid="${l.lid}">✓ اتحطت</button></div>`).join('')}</div></div>`:''}
  ${noG.length?`<div class="wdet bad"><button class="wsum" data-x="wkSec" data-id="ng">${wkSec==='ng'?'▾':'◂'} ⚠️ مستني التركيز من المالك (${noG.length})</button>${wkSec==='ng'?`<p>${noG.map(l=>`${esc(l.name)} × ${l.qty}`).join(' · ')}</p>`:''}</div>`:''}
  ${myToday.length?`<div class="wdet"><button class="wsum" data-x="wkSec" data-id="dn">${wkSec==='dn'?'▾':'◂'} ✅ عملت النهارده (${doneN} قطعة)</button>${wkSec==='dn'?myToday.map(l=>`<div class="wdone"><span><b>${esc(l.name)}</b> × ${l.qty} <small class="sub">${esc(l.cust||'')} · ${tAgo(l.ck_at)}</small></span><button class="btn sm ghost" data-x="wkUndo" data-lid="${l.lid}">↩ رجّعه</button></div>`).join(''):''}</div>`:''}`;
}
function missCostPanel(){
  const M={};S.invoices.forEach(i=>i.lines.forEach(l=>{if(l.cost!=null||!l.pid)return;const m=(M[l.pid]??={pid:l.pid,name:l.name,qty:0,sales:0,g:false});m.qty+=l.qty;m.sales+=l.qty*l.price;if(l.grams==null&&l.ga==null)m.g=true}));
  const L=Object.values(M).sort((a,b)=>b.sales-a.sales);if(!L.length)return '';
  const why=x=>{const r=rcp(x.pid)||{},m=oilOf(x.pid),p=prod(x.pid)||{};const w=[];if(!m||S.mcost[m.id]==null)w.push('سعر جرام الزيت');if(p.cost==null&&!r.empty)w.push('سعر الفارغ');if(x.g&&!r.grams)w.push('التركيز');return w};
  return `<div class="panel" style="border-inline-start:4px solid var(--warn)"><h3 style="margin:0">⚠️ أصناف اتباعت ومش محسوب ربحها (${L.length})</h3>
   <p class="hint">الربح بيتحسب بس للأصناف اللي ليها سعر زيت وسعر فارغ. اكتب الناقص في الجدول تحت والربح بيتحسب لوحده للفواتير القديمة كمان.</p>
   <div class="tbl"><table><thead><tr><th>الصنف</th><th class="n">اتباع</th><th class="n">مبيعاته</th><th>ناقصه</th></tr></thead><tbody>${L.slice(0,25).map(x=>`<tr><td><b>${esc(x.name)}</b></td><td class="n">${x.qty}</td><td class="n">${fmt(x.sales)}</td><td>${why(x).map(w=>`<span class="chip warn">${w}</span>`).join(' ')||'<span class="sub">حدّث الصفحة</span>'} <button class="btn sm ghost" data-x="mcGo" data-id="${esc(x.name)}">اكتبه ↓</button></td></tr>`).join('')}</tbody></table></div>${L.length>25?`<p class="hint">و ${L.length-25} صنف كمان.</p>`:''}</div>`;
}
function marketList(){
  const shop=fulfillPlan().shop;
  const rows={};shop.forEach(x=>{rows[x.pid]={pid:x.pid,name:x.p.name,track:x.p.track,emp:x.miss,oil:0}});
  const O={};makeBatches().forEach(b=>{if(!b.hasG||!b.oid)return;const o=(O[b.oid]??={pid:b.pid,m:b.m,need:0});o.need+=b.need});
  Object.entries(O).forEach(([oid,o])=>{const sh=Math.max(0,o.need-(o.m?Math.max(0,o.m.stock):0));if(sh>0)rows['o:'+oid]={pid:o.pid,name:'زيت '+(o.m?o.m.name.replace(/^زيت /,''):''),track:true,emp:0,oil:sh,isOil:true,no:o.m?o.m.cnt_no:null}});
  return Object.values(rows).sort((a,b)=>(a.isOil?1:0)-(b.isOil?1:0)||(a.isOil?b.oil-a.oil:b.emp-a.emp)||a.name.localeCompare(b.name,'ar'));
}
const marketText=L=>{const E=L.filter(x=>x.emp>0),O=L.filter(x=>x.oil>0);return `🛒 مطلوب من السوق للأوردرات · ${dshow(today())}`+(E.length?`\n\n🍶 فوارغ (${E.reduce((a,x)=>a+x.emp,0)} قطعة):\n`+E.map(x=>`• ${x.name} × ${x.emp}`).join('\n'):'')+(O.length?`\n\n🧪 زيوت:\n`+O.map(x=>`• ${x.name.replace(/^زيت /,'')}: ${kgS(x.oil)}`).join('\n'):'')};
function marketPanel(){
  const L=marketList();
  if(!L.length)return `<div class="panel" style="border-inline-start:4px solid var(--ok)"><h3 style="margin:0">🛒 مطلوب من السوق</h3><p class="hint" style="margin:6px 0 0">مفيش حاجة ناقصة للأوردرات المستنية 👌</p></div>`;
  return `<div class="panel" style="border-inline-start:4px solid var(--bad)"><div class="row" style="justify-content:space-between"><h3 style="margin:0">🛒 مطلوب من السوق للأوردرات (${L.length})</h3><div class="row"><button class="btn sm" data-x="rcvMkt">📥 استلمتها</button><button class="btn sm" data-x="mktCopy">نسخ</button><button class="btn sm" data-x="mktPDF">🖨 PDF</button><button class="btn sm pri" data-x="mktWA">📲 واتساب</button></div></div>
   <p class="hint">الناقص عشان تخلّص كل الفواتير المستنية دلوقتي. بيتحدّث لوحده مع كل فاتورة جديدة. لما تشتري اضغط "اشتريت" أو سجّل الشرا من تحت.</p>
   <div class="tbl"><table><thead><tr><th>الصنف</th><th class="n">فوارغ / قطع</th><th class="n">زيت</th><th></th></tr></thead><tbody>
   ${L.map(x=>`<tr><td><b>${esc(x.name)}</b>${x.track?'':' <span class="chip acc">بالطلب</span>'}</td><td class="n">${x.emp?`<b style="color:var(--bad)">${x.emp}</b>`:'—'}</td><td class="n">${x.oil?`<b style="color:var(--bad)">${kgS(x.oil)}</b>`:'—'}</td>
    <td>${x.emp?(ffBuy===x.pid?`<div class="row" style="gap:4px;flex-wrap:nowrap"><input type="number" id="ffQ" value="${x.emp}" min="1" style="width:70px" aria-label="الكمية">${can('purchaseCost')?`<input type="number" id="ffC" placeholder="سعر القطعة" style="width:100px">`:''}<button class="btn sm pri" data-x="ffBuySave" data-id="${x.pid}">سجّل</button><button class="btn sm ghost" data-x="ffBuyX">✕</button></div>`:`<button class="btn sm" data-x="ffBuy" data-id="${x.pid}">اشتريت الفوارغ</button>`):''}${x.oil?` <button class="btn sm" data-x="mktOil" data-id="${x.pid}" data-q="${Math.ceil(x.oil)}">اشتريت الزيت</button>`:''}</td></tr>`).join('')}
   </tbody></table></div></div>`;
}
function vDeliver(){
  const f=fulfillPlan();const inv=f.inv.map(i=>({...i,pg:invPct(i)}));
  const ready=inv.filter(i=>i.pg.pct>=100),prog=inv.filter(i=>i.pg.pct<100).sort((a,b)=>b.pg.pct-a.pg.pct);
  const card=i=>{const t=ffTot(i);return `<div class="panel ffcard ok">
    <div class="row" style="justify-content:space-between"><div><b style="font-size:17px">${esc(i.cust||'—')}</b> ${pgTag(i.page)} <span class="sub num" dir="ltr">${esc(i.no)}</span><div class="sub">${dshow(i.date)}</div></div>
     <div class="row" style="gap:6px"><button class="btn sm" data-x="ffPrint" data-id="${i.id}">🖨 طباعة الفاتورة</button><button class="btn pri" data-x="ffDone" data-id="${i.id}" data-left="0">تأكيد التجهيز ✓</button></div></div>
    ${(i.phone||i.addr)?`<div class="ffcust">${i.phone?`📞 <bdi dir="ltr">${esc(i.phone)}</bdi>${i.phone2?` · <bdi dir="ltr">${esc(i.phone2)}</bdi>`:''}`:''}${i.addr?` · 📍 ${esc(i.addr)}`:''}</div>`:''}
    <div class="fflines">${i.lines.map(l=>`<div style="background:var(--ok-soft)"><span>✓ <b>${esc(l.name)}</b>${l.g!=null?` <small class="sub">${fmtG(l.g)} جم</small>`:''} <small class="sub">· ${esc(l.ck_by||'')}</small></span><b>${l.qty} × ${fmt(l.price)}</b><b class="num">${fmt(l.qty*l.price)}</b></div>`).join('')}</div>
    <div class="fftot"><span>المجموع ${fmt(t.sub)}</span>${t.ship?`<span>الشحن ${fmt(t.ship)}</span>`:''}${t.ret?`<span>مرتجع −${fmt(t.ret)}</span>`:''}<span>الإجمالي <b>${fmt(t.tot)}</b></span>${t.paid?`<span>مدفوع ${fmt(t.paid)}</span>`:''}<span class="ffcol">المطلوب تحصيله <b>${fmt(t.due)} ج</b></span></div></div>`};
  const who=i=>{const s=new Set();i.lines.forEach(l=>{if(l.cl_by)s.add('🔧 '+l.cl_by)});return [...s].join(' · ')};
  return `<div class="row" style="justify-content:space-between"><h2>📦 التسليم</h2><button class="btn sm" id="refresh">↻ تحديث</button></div>
  <p class="hint" style="margin:0">هنا الأوردرات اللي كل أصنافها اتعملت. راجعها، اطبع الفاتورة، واضغط "تأكيد التجهيز" قبل ما تسلّمها للشحن.</p>
  ${ready.length?`<h3 style="margin:0">✅ جاهزة للتسليم (${ready.length})</h3>${ready.map(card).join('')}`:'<div class="panel empty">مفيش أوردرات خلصت لسه</div>'}
  ${prog.length?`<div class="panel"><h3>🔧 لسه بتتعمل (${prog.length})</h3><div class="tbl"><table class="progtbl"><tbody>${prog.map(i=>`<tr><td><b>${esc(i.cust||'—')}</b> ${pgTag(i.page)} <span class="sub num" dir="ltr">${esc(i.no)}</span><div class="sub">${who(i)||'محدش بدأ'}${i.lines.some(l=>l.g==null&&!isCk(l))?' · <span style="color:var(--bad)">⚠️ ناقص تركيز</span>':''}</div></td><td style="width:42%"><div class="pgline" style="margin:0"><div class="pgbar"><i style="width:${i.pg.pct}%"></i></div><b>${i.pg.pct}%</b></div></td><td class="sub">فاضل ${i.pg.t-i.pg.d}</td><td><button class="btn sm" data-x="ffPrint" data-id="${i.id}" title="طباعة الفاتورة">🖨 طباعة</button></td></tr>`).join('')}</tbody></table></div></div>`:''}
  ${f.done.length?`<details class="panel"><summary><b>اتسلّمت آخر 7 أيام (${f.done.length})</b></summary><div class="tbl" style="margin-top:8px"><table><tbody>${f.done.map(i=>`<tr><td><b>${esc(i.cust||'—')}</b> <span class="sub num" dir="ltr">${esc(i.no)}</span></td><td>${pgTag(i.page)}</td><td class="sub">${i.done_at?new Date(i.done_at).toLocaleString('ar-EG',{dateStyle:'short',timeStyle:'short'}):''}</td><td><button class="btn sm ghost" data-x="ffUndo" data-id="${i.id}">رجّعها</button></td></tr>`).join('')}</tbody></table></div></details>`:''}`;
}
/* auto refresh of the queue while working */
setInterval(async()=>{try{if(!ME||document.hidden||!['work','fulfill','make','deliver'].includes(tab))return;const ae=document.activeElement;if(ae&&['INPUT','TEXTAREA','SELECT'].includes(ae.tagName))return;if(!$('#modal').hidden)return;
  /* speed: the screen is redrawn only when something really changed (or once a minute, for the clocks on it),
     and shortages are re-read when the queue changed or once a minute, not on every 12s tick */
  const qq=await q(sb.rpc('fulfillment_queue',{p_days:role==='maker'?1:7}));const k=JSON.stringify(qq),chQ=k!==POLL.q;POLL.q=k;
  if(chQ)S.queue=(qq||[]).map(x=>({...x,ship:+x.ship||0,paid:+x.paid||0,ret:+x.ret||0,lines:(x.lines||[]).map(l=>({...l,qty:+l.qty,price:+l.price||0,g:l.g==null?null:+l.g}))}));
  const a0=JSON.stringify(S.assign||[]);await loadAssign();const chA=JSON.stringify(S.assign||[])!==a0;
  POLL.n=(POLL.n+1)%5;const min=POLL.n===0;let chS=false;
  if((tab==='work'||role==='owner')&&(chQ||min)){const s0=JSON.stringify([S.short,S.ovr]);await loadShort();chS=JSON.stringify([S.short,S.ovr])!==s0}
  if(chQ||chA||chS||min)soft()}catch(e){}},12000);
const POLL={q:'',n:0};
setInterval(async()=>{try{if(!ME||document.hidden||OP)return;const ae=document.activeElement;if(ae&&['INPUT','TEXTAREA','SELECT'].includes(ae.tagName))return;if(!$('#modal').hidden)return;if(ME.role==='owner'&&tab!=='team')return;
  const b=JSON.stringify(ME.role==='owner'?S.tmsg:S.msgs);await loadMsgs();if(JSON.stringify(ME.role==='owner'?S.tmsg:S.msgs)!==b)soft()}catch(e){logErr('quiet',e,'23.2')}},30000);