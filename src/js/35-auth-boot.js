/* ---------- auth & boot ---------- */
async function startApp(){
  const ot=new URLSearchParams(location.search).get('o');if(ot){return startOrderPage(ot)}
  const {data:{session}}=await sb.auth.getSession();
  if(!session){$('#boot').hidden=true;$('#login').hidden=false;$('#app').hidden=true;return}
  try{
    const p=await q(sb.from('profiles').select('id,name,role,page_id,active,maker').eq('id',session.user.id).maybeSingle());
    if(!p||!p.active){await sb.auth.signOut();$('#boot').hidden=true;$('#login').hidden=false;$('#lgMsg').textContent='الحساب ده مش متفعّل. كلّم المالك.';return}
    if(p.role==='stock'&&p.maker)p.role='maker';
    ME=p;role=p.role==='page'?'page:'+p.page_id:p.role;
    await loadAll();
  }catch(e){$('#boot').textContent=errMsg(e)+' — اعمل ريفريش';return}
  $('#boot').hidden=true;$('#login').hidden=true;$('#app').hidden=false;
  try{const t=localStorage.getItem(KEY+'-tab');if(t)tab=t}catch(e){}
  openFromHash();render();pushRefreshBtn();
  if(!wlcLogin&&!wlcSeen())playWelcome();
}
function normUser(v){v=String(v||'').trim().toLowerCase().replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d));const d=v.replace(/[\s\-()]/g,'');if(/^\+?\d{8,15}$/.test(d)){let n=d.replace(/^\+/,'');if(n.startsWith('0020'))n=n.slice(4);else if(n.startsWith('20')&&n.length===12)n=n.slice(2);if(n.length===10&&n[0]==='1')n='0'+n;return n}return v}
let wlcLogin=false;const wlcDay=()=>{const d=new Date();return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate()};
function wlcSeen(){try{return localStorage.getItem('af-wlc')===wlcDay()}catch(e){return true}}
function wlcMark(){try{localStorage.setItem('af-wlc',wlcDay())}catch(e){}}
function playWelcome(){wlcMark();return new Promise(res=>{
  const w=$('#wlc');if(!w){res();return}
  const cs=getComputedStyle(document.documentElement),cv=v=>cs.getPropertyValue(v).trim(),C=[cv('--p-dn'),cv('--p-eb'),cv('--p-mg'),cv('--p-rd'),cv('--gold'),cv('--p-ol')],mist=$('#wlMist'),pt=$('#wlPt'),T=[];let done=false;
  if(!mist.children.length){[0,.35,.7].forEach(dl=>{for(let k=0;k<30;k++){const b=document.createElement('b'),cloud=k%3===0,a=(-62+Math.random()*44)*Math.PI/180,r=(cloud?70:90)+Math.random()*(cloud?110:170),sz=cloud?18+Math.random()*22:4+Math.random()*7;
      if(cloud)b.className='c';b.style.cssText=`width:${sz}px;height:${sz}px;margin:${-sz/2}px 0 0 ${-sz/2}px;background:${C[(k+Math.round(dl*10))%6]};animation-delay:${(dl+Math.random()*.2).toFixed(2)}s`;
      b.style.setProperty('--x',Math.round(Math.cos(a)*r)+'px');b.style.setProperty('--y',Math.round(Math.sin(a)*r)+'px');b.style.setProperty('--o',cloud?'.45':'.95');b.style.setProperty('--s',cloud?'2.6':'1.6');mist.appendChild(b)}});
    for(let k=0;k<14;k++){const b=document.createElement('b');b.style.background=C[k%6];b.style.setProperty('--x',Math.round(-170+Math.random()*340)+'px');b.style.setProperty('--y',Math.round(120+Math.random()*220)+'px');b.style.setProperty('--r',Math.round(-200+Math.random()*400)+'deg');b.style.animationDelay=(Math.random()*.5).toFixed(2)+'s';pt.appendChild(b)}}
  const at=(f,t)=>T.push(setTimeout(f,t));
  const finish=()=>{if(done)return;done=true;T.forEach(clearTimeout);w.classList.add('out');setTimeout(()=>{w.hidden=true;w.className='';$('#wlGr').classList.remove('on');mist.classList.remove('go');pt.classList.remove('go');['#wlL1','#wlL2','#wlL3','#wlL4'].forEach(i=>$(i).style.transform='translateY(160px)');res()},600)};
  const setName=()=>{const n=(ME&&ME.name||'').trim().split(/\s+/)[0];$('#wlName').textContent=n?`أهلاً بك، ${n}`:'أهلاً بك'};
  setName();w.hidden=false;w.onclick=finish;void w.offsetWidth;w.classList.add('on');
  const red=matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(red){['#wlL1','#wlL2','#wlL3','#wlL4'].forEach((i,k)=>$(i).style.transform=`translateY(${-22-k*22}px)`);at(()=>{setName();$('#wlGr').classList.add('on')},200);at(finish,2600);return}
  at(()=>{['#wlL1','#wlL2','#wlL3','#wlL4'].forEach((i,k)=>$(i).style.transform=`translateY(${-22-k*22}px)`)},500);
  [2050,2400,2750].forEach(t=>{at(()=>$('#wlCap').classList.add('p'),t);at(()=>$('#wlCap').classList.remove('p'),t+160)});
  at(()=>{mist.classList.add('go');pt.classList.add('go')},2210);
  at(()=>{setName();$('#wlGr').classList.add('on')},2900);
  at(finish,4600);
})}
$('#loginForm').addEventListener('submit',async e=>{
  e.preventDefault();const u=normUser($('#lgU').value),pw=$('#lgP').value;
  const email=u.includes('@')?u:u+'@pages.local';
  $('#lgBtn').disabled=true;$('#lgMsg').textContent='';
  const {error}=await sb.auth.signInWithPassword({email,password:pw});
  $('#lgBtn').disabled=false;
  if(error){$('#lgMsg').textContent=/Invalid login/i.test(error.message)?'كلمة السر أو اسم الدخول غير صحيح، حاول مرة أخرى':/banned/i.test(error.message)?'الحساب ده موقوف':errMsg(error);const lb=$('#loginForm');lb.classList.remove('shake');void lb.offsetWidth;lb.classList.add('shake');return}
  $('#login').hidden=true;$('#boot').hidden=false;wlcLogin=true;const wp=playWelcome();await startApp();await wp;wlcLogin=false;
});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&ME&&!OP&&Date.now()-lastLoad>180000&&!(tab==='new'&&D&&D.lines.length)){lastLoad=Date.now();loadAll().then(render).catch(()=>{})}});
if('serviceWorker' in navigator){let _upd=0;navigator.serviceWorker.addEventListener('message',e=>{if(e.data&&e.data.type==='sw-updated'&&!_upd){_upd=1;const b=document.createElement('div');b.style.cssText='position:fixed;bottom:16px;left:50%;transform:translateX(-50%);background:#C9A45C;color:#000;padding:10px 16px;border-radius:12px;font-weight:700;z-index:99999;box-shadow:0 4px 18px rgba(0,0,0,.4);cursor:pointer;font-family:inherit';b.textContent='🔄 فيه تحديث جديد — اضغط هنا';b.onclick=()=>location.reload();document.body.appendChild(b)}})}
if('serviceWorker' in navigator&&/^https?:$/.test(location.protocol)){window.addEventListener('load',()=>navigator.serviceWorker.register('/sw.js').catch(()=>{}))}
startApp();