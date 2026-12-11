/* ---------- HOME ---------- */
const MONTHS=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
const monthName=ym=>{const [y,m]=ym.split('-');return MONTHS[+m-1]+' '+y};
function monthsList(){
  const cur=today().slice(0,7);const d=new Date();let first=ld(new Date(d.getFullYear(),d.getMonth()-11,1)).slice(0,7);
  const dates=[...S.invoices.map(i=>i.date),...(S.expenses||[]).map(e=>e.date)].sort();if(dates[0]&&dates[0].slice(0,7)<first)first=dates[0].slice(0,7);
  const top=[cur,...S.invoices.map(i=>String(i.date||'').slice(0,7))].filter(x=>/^\d{4}-\d{2}$/.test(x)).sort().pop();const out=[];let [y,m]=top.split('-').map(Number);for(let g=0;g<240;g++){const k=`${y}-${String(m).padStart(2,'0')}`;out.push(k);if(k<=first)break;m--;if(!m){m=12;y--}}return out}
const yearsList=()=>[...new Set(monthsList().map(m=>m.slice(0,4)))];
function weekStart(){const d=new Date();const back=(d.getDay()+1)%7;d.setDate(d.getDate()-back);return ld(d)}
function periodRange(p){const t=today();
  if(p==='today')return [t,t];if(p==='week')return [weekStart(),t];
  if(/^\d{4}-\d{2}$/.test(p)){const [y,m]=p.split('-').map(Number);return [ld(new Date(y,m-1,1)),ld(new Date(y,m,0))]}
  if(/^y\d{4}$/.test(p)){const y=p.slice(1);return [y+'-01-01',y+'-12-31']}
  return ['0000-01-01','9999-12-31']}
function prevRange(p,from,to){
  if(/^\d{4}-\d{2}$/.test(p)){const [y,m]=p.split('-').map(Number);return [ld(new Date(y,m-2,1)),ld(new Date(y,m-1,0))]}
  if(/^y\d{4}$/.test(p)){const y=+p.slice(1)-1;return [y+'-01-01',y+'-12-31']}
  const days=Math.round((new Date(to)-new Date(from))/864e5)+1;const f=new Date(from);f.setDate(f.getDate()-days);const e=new Date(from);e.setDate(e.getDate()-1);return [ld(f),ld(e)]}
function periodLabel(p){if(p==='today')return 'النهارده';if(p==='week')return 'الأسبوع ده';if(p==='all')return 'من الأول';if(/^y/.test(p))return 'سنة '+p.slice(1);if(/^\d{4}-\d{2}$/.test(p))return monthName(p);return 'فترة مخصصة'}
function periodOptions(sel,custom){return `<option value="today" ${sel==='today'?'selected':''}>النهارده</option><option value="week" ${sel==='week'?'selected':''}>الأسبوع ده</option>
  <optgroup label="الشهور">${monthsList().map(m=>`<option value="${m}" ${sel===m?'selected':''}>${monthName(m)}</option>`).join('')}</optgroup>
  <optgroup label="السنين">${yearsList().map(y=>`<option value="y${y}" ${sel==='y'+y?'selected':''}>سنة ${y} كلها</option>`).join('')}</optgroup>
  <option value="all" ${sel==='all'?'selected':''}>من الأول</option>${custom?`<option value="custom" ${sel==='custom'?'selected':''}>فترة مخصصة…</option>`:''}`}
let period=today().slice(0,7);
function inPeriod(d){const [f,t]=periodRange(period);return d>=f&&d<=t}
/* ---------- privacy mode: blur sales & profit on home behind a 4-digit PIN (owner only) ---------- */
const PV_MS=5*60*1000;
const PV={until:0,anim:false,has:null,t:null,mode:'v',buf:'',first:'',busy:false,msg:''};
const pvOn=()=>role==='owner';
const pvLocked=()=>pvOn()&&!(PV.until>Date.now());
function pv(v){if(!pvLocked())return PV.anim?`<span class="pvr">${v}</span>`:v;return `<span class="pvw" data-x="pvOpen" role="button" tabindex="0" aria-label="رقم مخفي، اضغط واكتب الـ PIN"><span class="pvm">${v.length>7?"88,888":"8,888"}</span><i class="pvl">🔒</i></span>`}
function pvBtnSync(){const b=$('#pvBtn');if(!b)return;b.hidden=!pvOn();const o=!pvLocked();b.classList.toggle('on',o);b.textContent=o?'🔓 ظاهر':'🔒 مخفي';b.title=o?'اقفل الأرقام دلوقتي':'إظهار الأرباح والمبيعات'}
function pvLock(){if(!PV.until)return;PV.until=0;clearTimeout(PV.t);pvBtnSync();if(tab==='home'&&!OP)render()}
function pvUnlock(){PV.until=Date.now()+PV_MS;clearTimeout(PV.t);PV.t=setTimeout(pvLock,PV_MS);PV.anim=true;pvClose();render();PV.anim=false;pvBtnSync()}
document.addEventListener('visibilitychange',()=>{if(document.hidden)pvLock()});
function pvClose(){const p=$('#pvPad');p.hidden=true;p.innerHTML='';PV.buf='';PV.first='';PV.msg=''}
const PVT={v:['🔒','اكتب الـ PIN','عشان تظهر الأرباح والمبيعات'],n1:['🛡️','اعمل PIN جديد','4 أرقام، هتستخدمه كل ما تفتح الأرقام'],n2:['🛡️','اكتب الـ PIN تاني','للتأكيد'],c0:['🔑','اكتب الـ PIN الحالي','عشان تغيّره'],c1:['🔑','اكتب الـ PIN الجديد','4 أرقام'],c2:['🔑','اكتب الـ PIN الجديد تاني','للتأكيد']};
function pvDraw(err){const p=$('#pvPad');
  if(PV.mode==='pw'){p.innerHTML=`<div class="pvbox" role="dialog" aria-modal="true" aria-label="نسيت الـ PIN"><div class="pvic">🔐</div><h3>نسيت الـ PIN؟</h3><p class="hint">اكتب كلمة سر حسابك وبعدها تعمل PIN جديد</p><input type="password" id="pvPw" dir="ltr" autocomplete="current-password" placeholder="كلمة السر"><p class="hint" style="color:var(--bad)">${esc(PV.msg)}</p><div class="row" style="width:100%;gap:8px"><button class="btn" data-x="pvBack" style="flex:1">رجوع</button><button class="btn pri" data-x="pvPwGo" style="flex:1" ${PV.busy?'disabled':''}>تأكيد</button></div></div>`;setTimeout(()=>$('#pvPw')?.focus(),30);return}
  const [ic,t,h]=PVT[PV.mode];
  p.innerHTML=`<div class="pvbox" role="dialog" aria-modal="true" aria-label="${t}"><div class="pvic">${ic}</div><h3>${t}</h3><p class="hint" style="${PV.msg?'color:var(--bad)':''}">${esc(PV.msg||h)}</p>
   <div class="pvdots ${err?'err':''}" aria-live="polite">${[0,1,2,3].map(i=>`<i class="${i<PV.buf.length?'f':''}"></i>`).join('')}</div>
   <div class="pvkeys">${[1,2,3,4,5,6,7,8,9].map(n=>`<button data-x="pvK" data-id="${n}" aria-label="${n}">${n}</button>`).join('')}<button class="g" data-x="pvX" aria-label="إلغاء">إلغاء</button><button data-x="pvK" data-id="0" aria-label="0">0</button><button class="g" data-x="pvDel" aria-label="امسح رقم">⌫</button></div>
   ${PV.mode==='v'?'<div class="pvlinks"><button data-x="pvChg">غيّر الـ PIN</button><button data-x="pvForgot">نسيت الـ PIN؟</button></div>':''}</div>`}
async function pvOpen(){if(!pvOn())return;
  if(PV.has==null){try{const r=await q(sb.rpc('pin_status'));PV.has=!!r.has}catch(e){toast(errMsg(e));return}}
  PV.mode=PV.has?'v':'n1';PV.buf='';PV.first='';PV.msg='';$('#pvPad').hidden=false;pvDraw()}
function pvErr(m){PV.msg=m;PV.buf='';pvDraw(true);if(navigator.vibrate)try{navigator.vibrate(120)}catch(_){}}
async function pvSubmit(){const v=PV.buf,m=PV.mode;PV.busy=true;
  try{
    if(m==='v'){const r=await q(sb.rpc('pin_verify',{p_pin:v}));
      if(r.ok)return pvUnlock();
      if(r.reason==='no_pin'){PV.has=false;PV.mode='n1';PV.buf='';PV.msg='';return pvDraw()}
      return pvErr(r.reason==='locked'?`محاولات كتير غلط، استنى ${r.wait||60} ثانية`:`PIN غلط · فاضل ${r.left} محاولات`)}
    if(m==='c0'){const r=await q(sb.rpc('pin_verify',{p_pin:v}));if(!r.ok)return pvErr(r.reason==='locked'?`محاولات كتير غلط، استنى ${r.wait||60} ثانية`:'PIN غلط');PV.old=v;PV.mode='c1';PV.buf='';PV.msg='';return pvDraw()}
    if(m==='n1'||m==='c1'){PV.first=v;PV.mode=m==='n1'?'n2':'c2';PV.buf='';PV.msg='';return pvDraw()}
    if(m==='n2'||m==='c2'){if(v!==PV.first){PV.mode=m==='n2'?'n1':'c1';PV.first='';return pvErr('الرقمين مش زي بعض، ابدأ تاني')}
      await q(sb.rpc('pin_set',{p_new:v,p_old:m==='c2'?PV.old:null}));PV.has=true;PV.old=null;toast(m==='n2'?'اتعمل الـ PIN ✓':'اتغيّر الـ PIN ✓');return pvUnlock()}
  }catch(e){const t=String(e&&e.message||e);pvErr(/pin_wrong/.test(t)?'الـ PIN الحالي غلط':/pin_locked/.test(t)?'مقفول دقيقة، جرّب بعدين':errMsg(e))}
  finally{PV.busy=false}}
function pvKey(k){if(PV.busy||$('#pvPad').hidden||PV.mode==='pw')return;if(k==='del'){PV.buf=PV.buf.slice(0,-1);return pvDraw()}if(PV.buf.length>=4)return;PV.buf+=k;PV.msg=PV.msg&&PV.buf.length===1?'':PV.msg;pvDraw();if(PV.buf.length===4)setTimeout(pvSubmit,120)}
document.addEventListener('keydown',e=>{const p=$('#pvPad');if(!p||p.hidden)return;if(e.key==='Escape'){pvClose();return}if(PV.mode==='pw'){if(e.key==='Enter')$('[data-x="pvPwGo"]')?.click();return}
  const d='٠١٢٣٤٥٦٧٨٩'.indexOf(e.key);const k=d>=0?String(d):e.key;if(/^[0-9]$/.test(k)){e.preventDefault();pvKey(k)}else if(e.key==='Backspace'){e.preventDefault();pvKey('del')}});
document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.classList&&e.target.classList.contains('pvw')){e.preventDefault();pvOpen()}});
document.addEventListener('click',async e=>{const b=e.target.closest('[data-x^="pv"]');if(!b)return;const x=b.dataset.x;
  if(x==='pvOpen'){e.stopPropagation();return pvOpen()}
  if(x==='pvBtn'){return pvLocked()?pvOpen():pvLock()}
  if(x==='pvK')return pvKey(b.dataset.id);
  if(x==='pvDel')return pvKey('del');
  if(x==='pvX')return pvClose();
  if(x==='pvChg'){PV.mode='c0';PV.buf='';PV.msg='';return pvDraw()}
  if(x==='pvForgot'){PV.mode='pw';PV.msg='';return pvDraw()}
  if(x==='pvBack'){PV.mode='v';PV.msg='';return pvDraw()}
  if(x==='pvPwGo'){const pw=$('#pvPw').value;if(!pw){PV.msg='اكتب كلمة السر';return pvDraw()}PV.busy=true;pvDraw();
    try{const {data:{user}}=await sb.auth.getUser();const {error}=await sb.auth.signInWithPassword({email:user.email,password:pw});PV.busy=false;
      if(error){PV.msg='كلمة السر غلط';return pvDraw()}PV.mode='n1';PV.buf='';PV.msg='';pvDraw()}catch(err){PV.busy=false;PV.msg=errMsg(err);pvDraw()}}
});
$('#pvPad').addEventListener('click',e=>{if(e.target.id==='pvPad')pvClose()});

/* ---------- v53: work priority (ترتيب الأوردرات للعمال) ---------- */
const rankOn=()=>Object.keys(S.ranks||{}).length>0;
const wkRank=L=>rankOn()?L.filter(i=>(S.ranks||{})[i.id]).sort((a,b)=>S.ranks[a.id]-S.ranks[b.id]):L;
let RK=null;
function rkInit(){const op=(S.queue||[]).filter(i=>!i.done);const R=S.ranks||{};
  const ranked=op.filter(i=>R[i.id]).sort((a,b)=>R[a.id]-R[b.id]),rest=op.filter(i=>!R[i.id]).sort((a,b)=>a.date.localeCompare(b.date));
  RK={order:[...ranked,...rest].map(i=>i.id),on:new Set(ranked.map(i=>i.id)),dirty:false}}
function rkPanel(){if(!RK)rkInit();const Q=Object.fromEntries((S.queue||[]).filter(i=>!i.done).map(i=>[i.id,i]));RK.order=RK.order.filter(id=>Q[id]);
  Object.keys(Q).forEach(id=>{if(!RK.order.includes(id))RK.order.push(id)});
  if(!RK.order.length)return '';let n=0;
  return `<div class="panel" style="border-inline-start:4px solid var(--accent)"><div class="row" style="justify-content:space-between"><h3 style="margin:0">🎯 ترتيب الأوردرات للعمال</h3><span class="chip ${rankOn()?'ok':''}">${rankOn()?`شغال · ${Object.keys(S.ranks).length} أوردر ظاهر`:'مقفول · العمال شايفين الكل'}</span></div>
  <p class="hint" style="margin:6px 0 10px">علّم ✓ على الأوردرات اللي عايز العمال يشتغلوا عليها، ورتّبها بالأسهم، ودوس "احفظ". العمال هيشوفوا الأوردرات المعلمة بس، وبالترتيب ده (#1 الأول). الباقي بيستخبى عندهم لحد ما تعلّم عليه.</p>
  <div class="tbl" style="border:0"><table><tbody>${RK.order.map((id,ix)=>{const i=Q[id],g=invPct(i),on=RK.on.has(id);if(on)n++;return `<tr style="${on?'':'opacity:.55'}"><td style="width:34px"><input type="checkbox" data-x="rkTog" data-id="${id}" ${on?'checked':''} aria-label="يظهر للعمال" style="width:20px;height:20px"></td><td>${on?`<b style="color:var(--accent)">#${n}</b> `:''}<b>${esc(i.no)}</b> ${PG[i.page]?pgTag(i.page):''}<div class="sub">${esc(i.cust||'')} · ${dshow(i.date)}</div></td><td style="min-width:110px">${prBar(g.pct)}<div class="sub">${g.pct}% · فاضل ${fmt(g.t-g.d)}</div></td><td style="white-space:nowrap"><button class="btn sm ghost" data-x="rkUp" data-id="${id}" ${ix?'':'disabled'} aria-label="لفوق">▲</button><button class="btn sm ghost" data-x="rkDn" data-id="${id}" ${ix<RK.order.length-1?'':'disabled'} aria-label="لتحت">▼</button></td></tr>`}).join('')}</tbody></table></div>
  <div class="row" style="margin-top:10px;gap:8px"><button class="btn pri" data-x="rkSave" ${RK.dirty?'':'disabled'}>💾 احفظ الترتيب (${RK.on.size})</button>${rankOn()?'<button class="btn ghost" data-x="rkClear">إلغاء الترتيب، العمال يشوفوا الكل</button>':''}</div></div>`}
document.addEventListener('click',async e=>{
  if(OP)return;const b=e.target.closest('[data-x]');if(!b)return;const x=b.dataset.x,id=b.dataset.id;
  if(!['rkTog','rkUp','rkDn','rkSave','rkClear'].includes(x))return;if(!RK)rkInit();
  if(x==='rkTog'){if(RK.on.has(id))RK.on.delete(id);else{RK.on.add(id);const on=RK.order.filter(z=>RK.on.has(z)&&z!==id);const last=on.length?RK.order.indexOf(on[on.length-1]):-1;RK.order=RK.order.filter(z=>z!==id);RK.order.splice(last+1,0,id)}RK.dirty=true;return soft()}
  if(x==='rkUp'||x==='rkDn'){const k=RK.order.indexOf(id),j=x==='rkUp'?k-1:k+1;if(k<0||j<0||j>=RK.order.length)return;[RK.order[k],RK.order[j]]=[RK.order[j],RK.order[k]];RK.dirty=true;return soft()}
  if(x==='rkSave'||x==='rkClear'){const ids=x==='rkClear'?[]:RK.order.filter(z=>RK.on.has(z));
    const ok=await act(()=>q(sb.rpc('set_work_ranks',{p_ids:ids})).then(()=>true),ids.length?`اتحفظ · العمال هيشوفوا ${ids.length} أوردر بالترتيب`:'اتلغى الترتيب · العمال شايفين الكل');if(!ok)return;RK=null;await loadAll();render();return}
});
/* ---------- v52: production report · oil merge · margin alert · quick expense · supplier price compare ---------- */
try{Object.assign(ERR,{name_exists:'فيه زيت تاني بنفس الاسم ده، اختار اسم مختلف',keep_in_olds:'اختار زيت يفضل غير اللي هيتقفل',unknown_old:'زيت من دول اتقفل أو اتدمج قبل كده، اعمل تحديث',unknown_keep:'الزيت اللي اخترته يفضل مش موجود',unknown_product:'فيه فارغ مش موجود في الأصناف'})}catch(_){}
let prP='today';
function prRange(p){const t=today(),d=new Date();
  if(p==='yday'){d.setDate(d.getDate()-1);const y=ld(d);return [y,y]}
  if(p==='week'){d.setDate(d.getDate()-6);return [ld(d),t]}
  if(p==='month')return [t.slice(0,8)+'01',t];
  return [t,t]}
function prData(){const [f,t]=prRange(prP);const W={},rows=[];
  S.invoices.forEach(i=>i.lines.forEach(l=>{if(!l.ckAt)return;const d=ld(new Date(l.ckAt));if(d<f||d>t)return;
    const k=l.ckBy||'؟';const w=W[k]??={name:k,pcs:0,items:0,inv:new Set(),days:new Set(),gp:0,ga:0};
    w.pcs+=l.qty;w.items++;w.inv.add(i.id);w.days.add(d);
    if(l.ga!=null&&l.grams!=null&&l.grams>0){w.gp+=l.qty*l.grams;w.ga+=l.qty*l.ga}
    rows.push({at:l.ckAt,w:k,no:i.no,name:l.name,qty:l.qty})}));
  rows.sort((a,b)=>b.at.localeCompare(a.at));
  return {f,t,W:Object.values(W).sort((a,b)=>b.pcs-a.pcs),rows}}
const prStuck=()=>{const out=[],lim=Date.now()-8*36e5;(S.queue||[]).filter(i=>!i.done).forEach(i=>i.lines.forEach(l=>{if(!isCk(l)&&l.cl_by&&l.cl_at&&new Date(l.cl_at).getTime()<lim)out.push({i,l})}));return out.sort((a,b)=>String(a.l.cl_at).localeCompare(String(b.l.cl_at)))};
const prOpen=()=>(S.queue||[]).filter(i=>!i.done).map(i=>({i,...invPct(i)})).filter(x=>x.t>x.d);
const prText=D0=>`🧪 الإنتاج · ${D0.f===D0.t?dshow(D0.f):dshow(D0.f)+' ← '+dshow(D0.t)}\n`+D0.W.map(w=>`• ${w.name}: ${w.pcs} قطعة (${w.items} صنف)`).join('\n')+`\nالإجمالي: ${D0.W.reduce((a,w)=>a+w.pcs,0)} قطعة`;
const prBar=p=>`<div style="height:6px;background:var(--line);border-radius:4px;overflow:hidden"><i style="display:block;height:100%;width:${p}%;background:var(--accent)"></i></div>`;
function vProd(){
  const D0=prData(),tot=D0.W.reduce((a,w)=>a+w.pcs,0),st=prStuck(),op=prOpen(),opP=op.reduce((a,x)=>a+x.t-x.d,0);
  const nDays=Math.round((new Date(D0.t)-new Date(D0.f))/864e5)+1;
  const k=(t,v,s,c)=>`<div class="panel kpi"><small>${t}</small><b class="num" ${c?`style="color:${c}"`:''}>${v}</b><span>${s||''}</span></div>`;
  const P=[['today','النهارده'],['yday','امبارح'],['week','آخر 7 أيام'],['month','الشهر ده']];
  return `<div class="row" style="justify-content:space-between"><h2>📈 الإنتاج</h2>${D0.W.length?`<a class="btn sm" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(prText(D0))}">📲 شارك على واتساب</a>`:''}</div>
  <div class="seg" role="tablist">${P.map(([v,l])=>`<button class="${prP===v?'on':''}" data-x="prP" data-id="${v}">${l}</button>`).join('')}</div>
  <div class="grid g4">${k('اتقفل',fmt(tot)+' قطعة',`${D0.rows.length} بند`)}${k('مستني تجهيز',fmt(opP)+' قطعة',`${op.length} أوردر`,opP?'var(--warn)':'')}${k('محجوز ومتعطل',st.length,'أكتر من 8 ساعات',st.length?'var(--bad)':'var(--ok)')}${nDays>1?k('متوسط اليوم',fmt(Math.round(tot/nDays))+' قطعة',`على ${nDays} يوم`):''}</div>
  ${D0.W.length?`<div class="grid g4">${D0.W.map((w,ix)=>{const wp=w.gp?(w.ga-w.gp)/w.gp*100:null;return `<div class="panel"><div class="row" style="justify-content:space-between"><b>${ix===0&&D0.W.length>1?'🥇 ':''}${esc(w.name)}</b><span class="sub">${w.inv.size} فاتورة</span></div><div style="margin-top:6px"><b class="num" style="font-size:26px">${fmt(w.pcs)}</b> <span class="sub">قطعة · ${w.items} صنف${nDays>1?` · ${w.days.size} يوم شغل`:''}</span></div>${tot?`<div style="margin-top:6px">${prBar(Math.round(w.pcs*100/tot))}</div>`:''}${wp!=null?`<div class="sub" style="margin-top:6px">الهالك: <b style="color:${wp>3?'var(--bad)':wp>1?'var(--warn)':'var(--ok)'}">${wp>=0?'+':''}${fmtG(wp)}%</b> · ${fmtG(w.ga-w.gp)} جم عن المفروض</div>`:''}</div>`}).join('')}</div>`:`<div class="panel empty">مفيش قطع اتقفلت ${P.find(x=>x[0]===prP)[1]}</div>`}
  ${st.length?`<div class="panel" style="border-inline-start:4px solid var(--bad)"><h3>⏳ بنود محجوزة ومتعطلة</h3><p class="hint" style="margin:0 0 8px">عامل ماسك البند من أكتر من 8 ساعات ومخلصوش. فك الحجز عشان حد تاني ياخده.</p><div class="tbl" style="border:0"><table><tbody>${st.map(({i,l})=>`<tr><td><b>${esc(l.name)}</b> × ${l.qty}<div class="sub">${esc(i.no)} · ${esc(i.cust||'')}</div></td><td>${esc(l.cl_by)}<div class="sub">من ${tAgo(l.cl_at)}</div></td><td><button class="btn sm" data-x="wkFree" data-lid="${l.lid}">فك الحجز</button></td></tr>`).join('')}</tbody></table></div></div>`:''}
  ${rkPanel()}
  ${false&&op.length?`<div class="panel"><h3>📦 الأوردرات المفتوحة (الأقدم الأول)</h3><div class="tbl" style="border:0"><table><tbody>${[...op].sort((a,b)=>a.i.date.localeCompare(b.i.date)).slice(0,12).map(x=>`<tr><td><b>${esc(x.i.no)}</b> ${PG[x.i.page]?pgTag(x.i.page):''}<div class="sub">${esc(x.i.cust||'')} · ${dshow(x.i.date)}</div></td><td style="min-width:130px">${prBar(x.pct)}<div class="sub">${x.pct}% · فاضل ${fmt(x.t-x.d)} قطعة</div></td></tr>`).join('')}</tbody></table></div></div>`:''}
  ${D0.rows.length?`<details class="panel"><summary><b>تفاصيل البنود (${D0.rows.length})</b></summary><div class="tbl" style="margin-top:8px"><table><thead><tr><th>الوقت</th><th>العامل</th><th>الفاتورة</th><th>الصنف</th><th class="n">القطع</th></tr></thead><tbody>${D0.rows.slice(0,300).map(r=>`<tr><td class="sub">${tAgo(r.at)}</td><td>${esc(r.w)}</td><td class="sub">${esc(r.no)}</td><td>${esc(r.name)}</td><td class="n">${r.qty}</td></tr>`).join('')}</tbody></table></div></details>`:''}
  <p class="hint">بيوصلك كل يوم الساعة 11:45 بالليل إشعار بإنتاج كل عامل والمتبقي. الهالك = الجرامات الفعلية اللي اتسجلت ناقص التركيز المفروض.</p>`}
/* oils that are the same oil with a different cap */
const dupBase=n=>norm(String(n||'').replace(/^زيت\s+/,'').replace(/\s*غطا[ءا]?\s+(بلاستك|بلاستيك|كريستال|معدن|خشب)\s*/g,' ').replace(/\s+(معدن|بلاستك|بلاستيك)\s*$/,'').replace(/\s+/g,' ').trim());
function dupGroups(){const g={};(S.materials||[]).filter(m=>m.kind==='oil').forEach(m=>{const k=dupBase(m.name);if(k)(g[k]??=[]).push(m)});return Object.values(g).filter(a=>a.length>1)}
const oilUse=id=>S.products.filter(p=>(rcp(p.id)||{}).oil===id);
const dupBtn=()=>{if(role!=='owner')return '';const n=dupGroups().length;return `<button class="btn sm" data-x="dupOpen">🔗 دمج زيوت${n?` <span class="badge">${n}</span>`:''}</button>`};
let DUP=null;
function dupDraw(){const G=dupGroups();const oils=(S.materials||[]).filter(m=>m.kind==='oil').sort((a,b)=>a.name.localeCompare(b.name,'ar'));
  const optO=()=>oils.map(m=>`<option value="${m.id}">${esc(m.name)}</option>`).join('');
  $('#modal').innerHTML=`<div class="mbox"><div class="row" style="justify-content:space-between"><h2>🔗 دمج الزيوت المتكررة</h2><button class="btn sm" data-close="1">إغلاق</button></div>
  <p class="hint">لو نفس الزيت متسجل أكتر من مرة عشان الغطا مختلف، ادمجهم: كل المنتجات هتسحب من زيت واحد، والرصيد يتجمع، والزيوت القديمة تتقفل وحركاتها بتفضل في السجل. تكلفة الجرام بتفضل بتاعة الزيت اللي هتختاره. راجع كل مجموعة قبل ما تدمج، لأن فيه زيوت اسمها شبه بعض ومختلفة فعلاً.</p>
  ${G.length?G.map((g,gi)=>{const keep=[...g].sort((a,b)=>oilUse(b.id).length-oilUse(a.id).length||a.name.length-b.name.length)[0];return `<div class="panel" data-dg="${gi}"><div class="tbl" style="border:0"><table><tbody>${g.map(m=>`<tr><td><label class="row" style="gap:6px;flex-wrap:nowrap"><input type="radio" name="dgk${gi}" value="${m.id}" ${m.id===keep.id?'checked':''}> <b>${esc(m.name)}</b></label><div class="sub">${oilUse(m.id).map(p=>esc(p.name)).join('، ')||'مش مربوط بمنتج'}</div></td><td class="n">${kgS(m.stock)}</td><td class="n sub">${(S.mcost||{})[m.id]!=null?fmt((S.mcost||{})[m.id]*1000)+' /كجم':'—'}</td></tr>`).join('')}</tbody></table></div>
   <div class="row" style="margin-top:6px"><input type="text" data-dgn="${gi}" value="${esc('زيت '+String(keep.name).replace(/^زيت\s+/,'').replace(/\s*غطا[ءا]?\s+(بلاستك|بلاستيك|كريستال|معدن|خشب)\s*/g,' ').replace(/\s+(معدن|بلاستك|بلاستيك)\s*$/,'').trim())}" style="flex:1;min-width:160px" aria-label="الاسم بعد الدمج"><button class="btn pri" data-x="dupMerge" data-id="${gi}">ادمج (${g.length})</button></div><div class="sub" style="margin-top:4px">اختار الزيت اللي يفضل (علامة الدايرة)، والباقي هيتدمج فيه.</div></div>`}).join(''):'<div class="panel empty">مفيش زيوت متكررة باينة 👌</div>'}
  <div class="panel"><h3>دمج يدوي</h3><p class="hint" style="margin:0 0 8px">لو فيه زيتين نفس الحاجة واسمهم مختلف خالص.</p><div class="row"><select id="mmO" style="flex:1;min-width:150px" aria-label="الزيت اللي هيتقفل"><option value="">— الزيت اللي هيتقفل —</option>${optO()}</select><span>←</span><select id="mmK" style="flex:1;min-width:150px" aria-label="يتدمج في"><option value="">— يتدمج في —</option>${optO()}</select><button class="btn" data-x="mmMerge">ادمج</button></div></div></div>`;
  $('#modal').hidden=false;DUP=G}
/* margin alert */
const MG_TH=pg=>['ol','rd'].includes(pg)?0.10:0.20;
function lowMargins(){const d=new Date();d.setDate(d.getDate()-60);const since=ld(d);const sold=new Set();
  S.invoices.forEach(i=>{if(i.date>=since)i.lines.forEach(l=>{if(l.pid)sold.add(l.pid+':'+i.page)})});
  const out=[];S.products.forEach(p=>{const g=gOf(p.id);const uc=unitCostOf(p.id,g);if(uc==null||!(uc>0))return;
    PAGES.forEach(pg=>{if(!sold.has(p.id+':'+pg.id))return;const pr=(p.prices||{})[pg.id];if(!(pr>0))return;const m=(pr-uc)/pr;if(m<MG_TH(pg.id))out.push({p,pg:pg.id,pr,uc,m})})});
  return out.sort((a,b)=>a.m-b.m)}
function mgPanel(){const L=lowMargins();if(!L.length)return '';const neg=L.filter(x=>x.m<0).length;
  return `<details class="panel" style="border-inline-start:4px solid ${neg?'var(--bad)':'var(--warn)'}"><summary><b>⚠️ ${L.length} سعر هامشه قليل</b> <span class="sub">${neg?`منهم ${neg} بيتباع بخسارة · `:''}أصناف اتباعت آخر 60 يوم</span></summary>
  <div class="tbl" style="border:0;margin-top:8px"><table><thead><tr><th>الصنف</th><th>الصفحة</th><th class="n">سعر البيع</th><th class="n">التكلفة</th><th class="n">الهامش</th></tr></thead><tbody>${L.slice(0,30).map(x=>`<tr><td>${esc(x.p.name)}</td><td>${pgTag(x.pg)}</td><td class="n">${pv(fmt(x.pr))}</td><td class="n">${pv(fmt(Math.round(x.uc*100)/100))}</td><td class="n"><b style="color:${x.m<0?'var(--bad)':'var(--warn)'}">${pv(Math.round(x.m*100)+'%')}</b></td></tr>`).join('')}</tbody></table></div>
  <p class="hint" style="margin:8px 0 0">التكلفة = الزيت × التركيز المعتاد + الفارغ + الكحول والسلوفان. بيظهر لو الهامش أقل من 20% (أو 10% لأوت ليت والرضوان لأنهم جملة). عدّل السعر من "الأصناف والأسعار".</p></details>`}
/* quick expense + home strip */
function qxOpen(){$('#modal').innerHTML=`<div class="mbox" style="max-width:480px"><div class="row" style="justify-content:space-between"><h2>➕ مصروف سريع</h2><button class="btn sm" data-close="1">إغلاق</button></div>
  <div style="display:grid;gap:8px;margin-top:10px"><input type="number" id="qxA" placeholder="المبلغ" min="0" inputmode="decimal" style="font-size:20px">${catSel('qxC')}<input type="text" id="qxCn" placeholder="اسم البند الجديد" hidden>${methSel('qxM','cash')}${pageSel('qxP')}<input type="text" id="qxN" placeholder="ملاحظة (اختياري): نقل، أكل، شحن…"><button class="btn pri" data-x="qxAdd">سجّل المصروف</button></div></div>`;
  $('#modal').hidden=false;setTimeout(()=>{const a=$('#qxA');if(a)a.focus()},60)}
function homeBoost(){if(role!=='owner')return '';const t=today();let pcs=0;S.invoices.forEach(i=>i.lines.forEach(l=>{if(l.ckAt&&ld(new Date(l.ckAt))===t)pcs+=l.qty}));
  return `<div class="row" style="gap:8px;flex-wrap:wrap;margin:4px 0 10px"><button class="btn" data-x="qxOpen">➕ مصروف سريع</button><button class="btn" data-tab="prod">📈 إنتاج النهارده: <b>${fmt(pcs)}</b> قطعة</button></div>${mgPanel()}`}
/* supplier price history / comparison */
function siHist(mid){const by={};(S.supInvLines||[]).forEach(l=>{if(l.material_id!==mid)return;const v=(S.supInv||[]).find(x=>x.id===l.invoice_id);if(!v||v.void)return;const g=l.unit==='kg'?l.qty*1000:+l.qty;if(!(g>0))return;
    const k=v.supplier_id;if(!by[k]||by[k].date<v.date)by[k]={sup:((S.suppliers||[]).find(s=>s.id===k)||{}).name||'مورد',date:v.date,kg:l.net_total/g*1000}});
  return Object.values(by).sort((a,b)=>a.kg-b.kg)}
function supCmp(){const ids=[...new Set((S.supInvLines||[]).filter(l=>l.material_id).map(l=>l.material_id))];
  const rows=ids.map(id=>({m:(S.materials||[]).find(m=>m.id===id),h:siHist(id)})).filter(x=>x.m&&x.h.length>1).sort((a,b)=>(b.h[b.h.length-1].kg/b.h[0].kg)-(a.h[a.h.length-1].kg/a.h[0].kg));
  return `<div class="panel"><h3>📊 مقارنة أسعار الزيوت بين الموردين</h3>${rows.length?`<div class="tbl" style="border:0"><table><thead><tr><th>الزيت</th><th>الأرخص</th><th>الباقي</th><th class="n">الفرق</th></tr></thead><tbody>${rows.map(x=>{const lo=x.h[0],hi=x.h[x.h.length-1];return `<tr><td><b>${esc(x.m.name)}</b></td><td><span class="chip ok">${esc(lo.sup)} ${fmt(Math.round(lo.kg))}</span></td><td class="sub">${x.h.slice(1).map(h=>`${esc(h.sup)} ${fmt(Math.round(h.kg))}`).join(' · ')}</td><td class="n"><b style="color:var(--bad)">+${Math.round((hi.kg/lo.kg-1)*100)}%</b></td></tr>`}).join('')}</tbody></table></div><p class="hint" style="margin:8px 0 0">سعر الكيلو بعد الخصم من آخر فاتورة لكل مورد.</p>`:'<p class="sub" style="margin:0">لما تشتري نفس الزيت من أكتر من مورد هتلاقي المقارنة هنا. وأنت بتسجّل فاتورة مورد، تحت كل زيت هيظهرلك آخر سعر عند كل مورد.</p>'}</div>`}
const siProd=n=>{n=(n||'').trim();if(!n.startsWith('فارغ '))return null;const k=n.slice(5).trim();return S.products.find(p=>p.name===k)||null};
document.addEventListener('change',e=>{const t=e.target;if(t.id==='qxC'){const c=$('#qxCn');if(c){c.hidden=t.value!=='__new';if(t.value==='__new')c.focus()}}});
document.addEventListener('click',async e=>{
  if(OP)return;const b=e.target.closest('[data-x]');if(!b)return;const x=b.dataset.x,id=b.dataset.id;
  if(x==='prP'){prP=id;return soft()}
  if(x==='dupOpen')return dupDraw();
  if(x==='qxOpen')return qxOpen();
  if(x==='qxAdd'){const a=+$('#qxA').value;if(!(a>0)){toast('اكتب المبلغ');return}const cat=readCat('qxC','qxCn');if(!cat){toast('اكتب اسم البند');return}
    const ok=await act(()=>q(sb.from('expenses').insert({category:cat,amount:a,date:today(),page_id:$('#qxP').value||null,method:$('#qxM').value||'cash',note:$('#qxN').value.trim()})),'اتسجل المصروف');
    if(ok){$('#modal').hidden=true;await loadAll();render()}return}
  if(x==='dupMerge'||x==='mmMerge'){let k,olds,nm=null;
    if(x==='dupMerge'){const g=(DUP||[])[+id];const box=b.closest('[data-dg]');if(!g||!box)return;k=(box.querySelector('input[type=radio]:checked')||{}).value;olds=g.filter(m=>m.id!==k).map(m=>m.id);nm=(box.querySelector('[data-dgn]')||{}).value||null}
    else{const o=$('#mmO').value;k=$('#mmK').value;if(!o||!k||o===k){toast('اختار زيتين مختلفين');return}olds=[o]}
    if(!k||!olds.length){toast('اختار الزيت اللي يفضل');return}
    if(b.dataset.arm!=='1'){b.dataset.arm='1';b.textContent='متأكد؟ دوس تاني';return}
    const r=await act(()=>q(sb.rpc('merge_oils',{p_keep:k,p_olds:olds,p_name:nm&&nm.trim()?nm.trim():null})));if(!r)return;
    toast(`اتدمج ${r.merged} زيت · ${r.products} منتج بقى على نفس الزيت · الرصيد ${kgS(r.stock)}`);await loadAll();render();dupDraw();return}
});

/* v83: owner "today" strip */
function ownerToday(){const td=today();const inv=S.invoices.filter(i=>i.date===td);const sales=inv.reduce((a,i)=>a+invSales(i),0);
  const col=S.payments.filter(p=>!p.void&&p.date===td).reduce((a,p)=>a+p.amount,0);
  const W={};let made=0;S.invoices.forEach(i=>i.lines.forEach(l=>{if(l.ckAt&&ld(new Date(l.ckAt))===td){made+=l.qty;const k=l.ckBy||'—';W[k]=(W[k]||0)+l.qty}}));
  const c=(t,v,sub,tab)=>`<button data-tab="${tab}" class="ms" style="text-align:start"><b class="num">${v}</b><small>${t}</small>${sub?`<small class="sub" style="display:block">${sub}</small>`:''}</button>`;
  return `<div class="panel" style="margin-top:10px"><h3 style="margin:0 0 8px">النهارده</h3><div class="ms-row">${c('مبيعات النهارده',pv(fmt(sales)+' ج'),inv.length+' فاتورة','invoices')}${c('اتحصّل النهارده',pv(fmt(col)+' ج'),'','collect')}${c('قطعة اتجهزت',fmt(made),Object.entries(W).sort((a,b)=>b[1]-a[1]).map(([k,v])=>esc(k)+' '+fmt(v)).join(' · '),'prod')}</div></div>`}
function ownerNeeds(){let wait=0;S.invoices.filter(i=>!i.fulfilled).forEach(i=>i.lines.forEach(l=>{if(l.ckAt&&!l.dlv)wait+=l.qty}));
  const neg=(S.products||[]).filter(p=>p.track&&!p.stock_of&&p.stock<0).length+(S.materials||[]).filter(m=>m.stock<0).length;
  const R=[[(S.ovr||[]).length,'طلبات سماح من العمال','صنف ناقص خامة ومستني موافقتك','fulfill','bad'],
   [(S.orders||[]).filter(o=>o.status==='new').length,'طلبات جديدة من العملاء','مستنية تتحول لفواتير','orders','warn'],
   [(S.quotes||[]).length,'عروض أسعار محفوظة','مستنية تأكيد العميل','orders',''],
   [wait,'قطعة جاهزة ومستنّية تسليم','في الأوردرات الشغالة','invoices','warn'],
   [(S.mopens||[]).length,'فتح يدوي لسه متسوّاش','محتاج فاتورة شراء','short','warn'],
   [neg,'رصيد بالسالب','محتاج جرد أو فاتورة شراء','short','bad']].filter(r=>r[0]>0);
  return `<div class="panel need"><div class="row" style="justify-content:space-between;margin-bottom:4px"><h3 style="margin:0">محتاج منك</h3>${R.length?`<span class="chip warn">${R.length}</span>`:''}</div>${R.length?R.map(r=>`<button type="button" class="nrow" data-tab="${r[3]}"><span>${r[1]}<small>${r[2]}</small></span><b style="${r[4]?'color:var(--'+r[4]+')':''}">${fmt(r[0])}</b></button>`).join(''):'<p class="sub" style="margin:4px 0 0">مفيش حاجة مستنياك دلوقتي.</p>'}</div>`}
function vHome(){
  const MP=myPage();const inv=S.invoices.filter(i=>inPeriod(i.date)&&(!MP||i.page===MP));
  const sales=inv.reduce((a,i)=>a+invSales(i),0), pcs=inv.reduce((a,i)=>a+invPcs(i)-invRetPcs(i),0);
  let profit=0,miss=0;inv.forEach(i=>{const r=invProfit(i);profit+=r.p;miss+=r.miss});
  const stockVal=S.products.reduce((a,p)=>a+(p.cost!=null&&p.track?Math.max(0,p.stock)*p.cost:0),0)+(S.materials||[]).reduce((a,m)=>a+Math.max(0,m.stock)*((S.mcost||{})[m.id]||0),0);
  const stockPcs=S.products.reduce((a,p)=>a+(p.track?Math.max(0,p.stock):0),0);
  const noCost=S.products.filter(p=>p.cost==null).length;
  const per=PAGES.map(pg=>{const l=inv.filter(i=>i.page===pg.id);let pr=0;l.forEach(i=>pr+=invProfit(i).p);const ex=role==='owner'?S.expenses.filter(e=>!e.void&&e.page===pg.id&&inPeriod(e.date)).reduce((a,e)=>a+e.amount,0):0;return {ex,pg,n:l.length,pcs:l.reduce((a,i)=>a+invPcs(i)-invRetPcs(i),0),sales:l.reduce((a,i)=>a+invSales(i),0),pr}});
  const maxS=Math.max(1,...per.map(x=>x.sales));
  const soldSet=new Set(S.invoices.flatMap(i=>i.lines.map(l=>l.pid)));const low=S.products.filter(p=>p.track&&p.stock<8&&(p.stock!==0||soldSet.has(p.id))).sort((a,b)=>a.stock-b.stock).slice(0,10);
  const weekly=S.customers.filter(c=>c.weekly&&(!MP||c.page===MP)).map(c=>{const l=S.invoices.filter(i=>i.custId===c.id).sort((a,b)=>b.date.localeCompare(a.date))[0];const d=l?Math.round((new Date(today())-new Date(l.date))/864e5):null;return {c,l,d}});
  const exP=role==='owner'?S.expenses.filter(e=>!e.void&&inPeriod(e.date)&&(!MP||e.page===MP)).reduce((a,e)=>a+e.amount,0):0;
  const owed=role!=='stock'?visCustomers().map(c=>({c,b:custBal(c)})).filter(x=>x.b>0).sort((a,b)=>b.b-a.b):[];
  const owedSum=owed.reduce((a,x)=>a+x.b,0);
  const allS=inv.reduce((a,i)=>a+i.lines.reduce((b,l)=>b+l.qty*l.price,0),0),covS=inv.reduce((a,i)=>a+i.lines.filter(l=>l.cost!=null).reduce((b,l)=>b+l.qty*l.price,0),0);
  const cov=allS?Math.round(covS/allS*100):100,margin=covS?Math.round(profit/covS*100):0;
  const pend=(S.queue||[]).filter(x=>!x.done&&(!MP||x.page===MP));
  const newO=(S.orders||[]).filter(o=>o.status==='new'&&(!MP||o.page===MP)).length;
  const buyers=new Set(inv.map(i=>i.custId)).size,avg=inv.length?Math.round(inv.reduce((a,i)=>a+invTot(i),0)/inv.length):0;
  const cu=v=>String(v).replace(/ ج(?=<|$)/g,'<span class="cu">ج</span>');   /* v95: the currency never wraps under the number */
  const hk=(ic,t,v,sub,cls)=>`<div class="dk ${cls||''}"><div class="dk-h"><span class="dk-i">${ic}</span><small>${t}</small></div><b class="num">${cu(v)}</b>${sub?`<div class="dk-s">${sub}</div>`:''}</div>`;
  const mk=(t,v,tab)=>tab?`<button class="ms" data-tab="${tab}"><b class="num">${cu(v)}</b><small>${t}</small></button>`:`<div class="ms"><b class="num">${cu(v)}</b><small>${t}</small></div>`;
  let hero='',mini='';
  if(role==='stock'){const left=pend.reduce((a,i)=>{const g=invPct(i);return a+g.t-g.d},0);
    hero=hk('📦','قطع في المخزن',fmt(stockPcs),`${S.products.length} صنف`)+hk('⚠️','قرب يخلص',(S.low||[]).length,'على حسب استهلاك آخر 30 يوم',(S.low||[]).length?'warn':'ok')+hk('🔧','أوردرات في التجهيز',pend.length,`${fmt(left)} قطعة فاضلة`);
  }else{
    hero+=hk('💵','المبيعات · '+periodLabel(period),pv(fmt(sales)+' ج'),`${inv.length} فاتورة · من غير الشحن`,'hero');
    if(can('profit'))hero+=hk('📈','مجمل الربح',pv(fmt(profit)+' ج'),pvLocked()?'دوس على الرقم واكتب الـ PIN':miss?`<button class="chip warn" data-x="stGo" data-id="prices:miss" style="border:0;cursor:pointer">⚠️ محسوب على ${cov}% من المبيعات · ${miss} سطر ناقص تكلفة</button>`:`هامش ربح ${margin}%`,'ok');
    if(can('profit')){let pP=0,pQ=0;inv.forEach(i=>{i.lines.forEach(l=>{if(l.cost!=null&&l.price>0){pP+=l.qty*(l.price-l.cost);pQ+=l.qty}});(S.returns||[]).filter(r=>r.invId===i.id).forEach(r=>r.lines.forEach(l=>{if(l.cost!=null&&l.price>0){pP-=l.qty*(l.price-l.cost);pQ-=l.qty}}))});
      const app=pQ>0?pP/pQ:0;hero+=hk('🧴','متوسط ربح القطعة',pv((pQ?fmt(Math.round(app*10)/10):'—')+' ج'),pvLocked()?'':pQ?`على ${fmt(pQ)} قطعة${pQ<pcs?' متسعّرة ليها تكلفة':''}`:'مفيش قطع ليها تكلفة في الفترة','ok')}
    if(role==='owner')hero+=hk('🧾','صافي بعد المصاريف',pv(fmt(profit-exP)+' ج'),pvLocked()?'':exP?`مصاريف وإعلانات ${fmt(exP)} ج`:'مفيش مصاريف متسجلة في الفترة',pvLocked()?'':profit-exP<0?'bad':'');
    hero+=hk('🤝','فلوس عند العملاء',fmt(owedSum)+' ج',`${owed.length} عميل عليهم فلوس`,owedSum?'bad':'');
    if(MP&&S.earn&&S.earn.pages&&S.earn.pages[0]){const pe=S.earn.pages[0];hero+=`<button class="dk ok" data-tab="earn" style="cursor:pointer;text-align:start"><div class="dk-h"><span class="dk-i">💰</span><small>ربحك الشهر ده</small></div><b class="num">${fmt(pe.live_earning||0)} ج</b><div class="dk-s">بيتجمّع من الفواتير أول بأول</div></button>`}
    mini+=mk('فاتورة',inv.length,'invoices')+mk('قطعة مباعة',fmt(pcs))+mk('متوسط الفاتورة',pv(fmt(avg)+' ج'))+mk('عميل اشترى',buyers,'customers')+mk('في التجهيز',pend.length,'fulfill')+(newO&&can('invoice')?mk('طلب جديد',newO,'orders'):'')+(can('cost')?mk('قيمة المخزن',fmt(stockVal)+' ج','stock'):'')+(owedSum?mk('تحصيل',owed.length+' عميل','collect'):'');
  }
  return `
  <div class="row" style="justify-content:space-between"><h2>الرئيسية</h2>${role==='owner'?'<button class="btn sm" id="backup">⬇ نسخة احتياطية Excel</button>':''}
   ${role!=='stock'?`<select id="period" aria-label="الفترة">${periodOptions(period)}</select>`:''}</div>
  ${(()=>{const n=(S.orders||[]).filter(o=>o.status==='new'&&(!MP||o.page===MP)).length;return n&&can('invoice')?`<button class="panel newords" data-tab="orders"><b>📥 ${n} طلب جديد مستني</b><span>اضغط عشان تحوّلهم فواتير</span></button>`:''})()}
  ${role==='owner'?`<a class="dcard" href="/decision"><span class="dc-ic" aria-hidden="true">🧮</span><span class="dc-t"><b>مركز القرار</b><small>أشتري إيه وأعبّي إيه بالميزانية · ماذا لو · الزيوت اللي هتخلص</small></span><span class="dc-go" aria-hidden="true">‹</span></a>`:''}
  ${role==='owner'?ownerNeeds():''}
  <div class="dk-row">${hero}</div>${mini?`<div class="ms-row">${mini}</div>`:''}
  ${role==='owner'?ownerToday():''}
  ${fuAlert()}
  ${weakAlert()}
  ${homeExtras()}
  ${homeBoost()}
  ${MP?'':''}${role!=='stock'&&!MP?`<div class="panel"><h3>الصفحات</h3><div class="tbl" style="border:0"><table><thead><tr><th>الصفحة</th><th class="n">فواتير</th><th class="n">قطع</th><th class="n">مبيعات</th>${can('profit')?'<th class="n">ربح</th>':''}${role==='owner'?'<th class="n">مصاريفها</th><th class="n">الصافي</th>':''}<th class="hide-sm" style="width:24%"></th></tr></thead><tbody>
   ${per.map(x=>`<tr><td>${pgTag(x.pg.id)}</td><td class="n">${x.n}</td><td class="n">${fmt(x.pcs)}</td><td class="n">${pv(fmt(x.sales))}</td>${can('profit')?`<td class="n">${pv(fmt(x.pr))}</td>`:''}${role==='owner'?`<td class="n">${pv(x.ex?fmt(x.ex):'—')}</td><td class="n"><b style="color:${pvLocked()?'inherit':x.pr-x.ex<0?'var(--bad)':'var(--ok)'}">${pv(fmt(x.pr-x.ex))}</b></td>`:''}<td class="hide-sm"><div class="bar" style="--pc:var(--p-${x.pg.id})"><i style="width:${pvLocked()?0:x.sales/maxS*100}%"></i></div></td></tr>`).join('')}
   </tbody></table></div>${role==='owner'?(()=>{const g=S.expenses.filter(e=>!e.void&&!e.page&&inPeriod(e.date)).reduce((a,e)=>a+e.amount,0);return g?`<p class="hint" style="margin:8px 0 0">فيه مصاريف عامة (مش على صفحة معينة) ${fmt(g)} ج، زي المرتبات والإيجار، مش داخلة في صافي أي صفحة فوق وبتتخصم من الصافي الكلي في التقارير.</p>`:''})():''}</div>`:''}
  <div class="sec-t"><span>المتابعة والتفاصيل</span></div>
  ${recBanner()}
  ${role==='owner'?dailyPanel():''}
  ${progPanel()}
  ${['owner','stock'].includes(role)?lowPanel(false):''}
  <div class="grid g2">
   ${role!=='stock'?`<div class="panel"><h3>عملاء كل أسبوع</h3>${weekly.length?`<div class="tbl" style="border:0"><table><tbody>${weekly.map(w=>`<tr><td><b>${esc(w.c.name)}</b><div class="sub">${pgTag(w.c.page)}</div></td><td style="white-space:nowrap">${w.l?`آخر فاتورة <bdi dir="ltr">${dshow(w.l.date)}</bdi>`:'مفيش فواتير'}</td><td>${w.d==null?'<span class="chip warn">جديد</span>':w.d>7?`<span class="chip bad">متأخر ${w.d} يوم</span>`:`<span class="chip ok">في ميعاده</span>`}</td><td>${can('invoice')?`<button class="btn sm" data-repeat="${w.c.id}">كرر آخر فاتورة</button>`:''}</td></tr>`).join('')}</tbody></table></div>`:'<div class="empty">علّم على العميل "أسبوعي" من شاشة العملاء</div>'}</div>`:''}
   ${MP?`<div class="panel"><h3>آخر الفواتير</h3>${(()=>{const L=S.invoices.filter(i=>i.page===MP).sort((a,b)=>b.date.localeCompare(a.date)).slice(0,8);return L.length?`<div class="tbl" style="border:0"><table><tbody>${L.map(i=>`<tr class="click" data-inv="${i.id}"><td><b>${esc(i.cust.name)}</b><div class="sub num" dir="ltr" style="text-align:right">${esc(i.no)}</div></td><td class="num">${dshow(i.date)}</td><td class="n">${fmt(invTot(i))}</td></tr>`).join('')}</tbody></table></div>`:'<div class="empty">لسه مفيش فواتير</div>'})()}</div>`:''}
   ${role!=='stock'&&owed.length?`<div class="panel"><h3>عملاء عليهم فلوس</h3><div class="tbl" style="border:0"><table><tbody>${owed.slice(0,8).map(x=>`<tr><td><b>${esc(x.c.name)}</b><div class="sub">${pgTag(x.c.page)}</div></td><td class="n"><b style="color:var(--bad)">${fmt(x.b)}</b></td><td><div class="row" style="gap:6px;justify-content:flex-end"><button class="btn sm" data-x="stmt" data-id="${x.c.id}">كشف</button>${x.c.phone?`<button class="btn sm" data-x="owedWA" data-id="${x.c.id}">📲 فكّره</button>`:''}</div></td></tr>`).join('')}</tbody></table></div></div>`:''}
   ${role!=='stock'?(()=>{const lateW=weekly.filter(w=>w.d!=null&&w.d>7).map(w=>({c:w.c,d:w.d,t:'أسبوعي'}));const inact=visCustomers().filter(c=>!c.weekly).map(c=>{const iv=S.invoices.filter(i=>i.custId===c.id).sort((a,b)=>b.date.localeCompare(a.date));if(iv.length<2)return null;const d=Math.round((new Date(today())-new Date(iv[0].date))/864e5);return d>30&&d<120?{c,d,t:'ما اشتراش من فترة'}:null}).filter(Boolean);const L=[...lateW,...inact].sort((a,b)=>b.d-a.d).slice(0,8);return L.length?`<div class="panel"><h3>عملاء محتاجين متابعة</h3><div class="tbl" style="border:0"><table><tbody>${L.map(x=>`<tr><td><b>${esc(x.c.name)}</b><div class="sub">${pgTag(x.c.page)} · ${x.t}</div></td><td><span class="chip bad">${x.d} يوم</span></td><td><div class="row" style="gap:6px;justify-content:flex-end">${x.c.phone?`<button class="btn sm" data-x="remind" data-id="${x.c.id}">📲 ابعتله</button>`:''}${can('invoice')?`<button class="btn sm" data-repeat="${x.c.id}">كرر آخر فاتورة</button>`:''}</div></td></tr>`).join('')}</tbody></table></div></div>`:''})():''}
   ${!MP&&can('stock')?(()=>{const ro=reorderList();return ro.length?`<div class="panel"><h3>لازم تطلب قريب</h3><div class="tbl" style="border:0"><table><tbody>${ro.slice(0,6).map(x=>`<tr><td><b>${esc(x.p.name)}</b><div class="sub">باقي ${Math.max(0,x.p.stock)} · بيخلص خلال ${Math.max(0,Math.floor(x.days))} يوم</div></td><td class="n"><span class="chip warn">اطلب ${x.need}</span></td></tr>`).join('')}</tbody></table></div><div class="row" style="margin-top:8px"><button class="btn sm" data-tab="stock">كل الاقتراحات</button><button class="btn sm" data-x="supWA">📲 ابعت الطلبية للمورد</button></div></div>`:''})():''}
   ${MP?callsPanel():''}
    ${MP?`<div class="panel"><h3>قايمة أسعارك</h3><p class="hint">اطبعها أو احفظها PDF وابعتها للعملاء.</p><div class="row">${tierOpts()}<button class="btn pri" data-x="plPrint">قايمة الأسعار PDF</button></div></div>`:''}
   ${MP?'':`<div class="panel"><h3>أصناف قربت تخلص</h3>${low.length?`<div class="tbl" style="border:0"><table><tbody>${low.map(p=>`<tr><td>${esc(p.name)}<div class="sub">${esc(p.brand)}</div></td><td class="n"><span class="chip ${p.stock<=0?'bad':'warn'}">${p.stock} قطعة</span></td></tr>`).join('')}</tbody></table></div>`:'<div class="empty">المخزن تمام</div>'}</div>`}
  </div>`;
}
