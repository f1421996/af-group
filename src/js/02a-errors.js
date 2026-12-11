/* ---------- v99: error log ----------
   Failures that used to be swallowed silently are recorded on the server (table client_errors, owner-only) so real
   bugs can be listed instead of guessed. Not recorded: lost connection, expired session, and the server's own
   business rules (code P0001, e.g. "customer name is required") — those are not bugs.
   logErr never throws and never blocks: at most 15 different errors per hour per device. */
const APPV='99';
const ERRQ={seen:new Set(),n:0,t0:Date.now()};
function logErr(kind,e,where){try{
  if(typeof ME==='undefined'||!ME||e==null)return;
  const msg=String((e&&(e.message||e.details||e.hint))||e).slice(0,500);
  if(!msg||(e&&(e.name==='AbortError'||e.name==='TimeoutError'||e.code==='P0001')))return;
  if(/failed to fetch|networkerror|load failed|network request|aborted|timed? ?out|err_internet|err_network|err_connection|fetch failed|jwt expired|ResizeObserver loop/i.test(msg))return;
  const now=Date.now();if(now-ERRQ.t0>3600e3){ERRQ.t0=now;ERRQ.n=0;ERRQ.seen.clear()}
  const key=kind+'|'+(where||'')+'|'+msg;if(ERRQ.seen.has(key)||ERRQ.n>=15)return;ERRQ.seen.add(key);ERRQ.n++;
  let t='';try{t=String(tab||'')}catch(_){}
  const src=String((e&&e.stack)||'').split('\n').slice(0,4).join(' | ').slice(0,400);
  sb.rpc('log_client_error',{p:{kind,msg,src,where:String(where||''),tab:t,code:String((e&&e.code)||''),ver:APPV,ua:String(navigator.userAgent||'').slice(0,180),on:navigator.onLine!==false}}).then(()=>{},()=>{});
}catch(_){}}
window.addEventListener('error',ev=>logErr('js',ev.error||ev.message,String(ev.filename||'').split('/').pop()+':'+(ev.lineno||0)));
window.addEventListener('unhandledrejection',ev=>logErr('promise',ev.reason,''));
