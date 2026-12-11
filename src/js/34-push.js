/* ---------- push notifications ---------- */
const VAPID_PUB='BMv8-tnHHNONaiP3lsUP_ntjitpx8sr9BwXyXRQGoimzm_ULgbFX8YQ3-LK8-iBtBgWyfZ-P1bxngU2re45or98';
function b64u(s){const p='='.repeat((4-s.length%4)%4),b=atob((s+p).replace(/-/g,'+').replace(/_/g,'/'));return Uint8Array.from(b,c=>c.charCodeAt(0))}
function pushOK(){return 'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window}
function isStandalone(){return (window.matchMedia&&matchMedia('(display-mode: standalone)').matches)||navigator.standalone===true}
async function pushSub(){try{const r=await navigator.serviceWorker.ready;return await r.pushManager.getSubscription()}catch(e){return null}}
async function pushRefreshBtn(){
  const b=$('#pushBtn');if(!b)return;
  if(!/^https?:$/.test(location.protocol)||!ME){b.hidden=true;return}
  b.hidden=false;
  if(!pushOK()){b.innerHTML='🔔 <span class="bl">إشعارات</span>';return}
  const sub=Notification.permission==='granted'?await pushSub():null;
  b.innerHTML=sub?'🔔 <span class="bl">الإشعارات شغالة</span>':'🔕 <span class="bl">فعّل الإشعارات</span>';b.classList.toggle('ghost',!sub);
}
async function pushToggle(){
  if(!pushOK()){const ios=/iphone|ipad/i.test(navigator.userAgent);toast(ios&&!isStandalone()?'على الآيفون: افتح من Safari > مشاركة > إضافة إلى الشاشة الرئيسية، وافتح التطبيق من الأيقونة وبعدين فعّل الإشعارات':'المتصفح ده مش بيدعم الإشعارات');return}
  if(/iphone|ipad/i.test(navigator.userAgent)&&!isStandalone()){toast('على الآيفون لازم تضيف التطبيق للشاشة الرئيسية الأول وتفتحه من الأيقونة');return}
  try{
    const reg=await navigator.serviceWorker.ready;let sub=await reg.pushManager.getSubscription();
    if(sub&&Notification.permission==='granted'){
      await q(sb.rpc('unregister_push',{p_endpoint:sub.endpoint}));await sub.unsubscribe();toast('الإشعارات اتقفلت على الجهاز ده');return pushRefreshBtn()}
    const perm=await Notification.requestPermission();
    if(perm!=='granted'){toast('الإشعارات مرفوضة. فعّلها من إعدادات المتصفح/التطبيق');return pushRefreshBtn()}
    if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b64u(VAPID_PUB)});
    const j=sub.toJSON();
    await q(sb.rpc('register_push',{p_endpoint:j.endpoint,p_p256dh:j.keys.p256dh,p_auth:j.keys.auth,p_ua:navigator.userAgent.slice(0,200)}));
    toast('الإشعارات اشتغلت ✅');pushRefreshBtn();
  }catch(e){toast('معرفناش نفعّل الإشعارات: '+errMsg(e))}
}
$('#pushBtn').addEventListener('click',pushToggle);
function openFromHash(){const m=/^#t=(\w+)/.exec(location.hash);if(m&&ME&&TABS.some(t=>t[0]===m[1]&&t[2]())){tab=m[1];history.replaceState(null,'',location.pathname+location.search);return true}return false}
if('serviceWorker' in navigator){navigator.serviceWorker.addEventListener('message',e=>{if(e.data&&e.data.type==='push-open'){const m=/t=(\w+)/.exec(e.data.url||'');if(m&&ME&&TABS.some(t=>t[0]===m[1]&&t[2]()))tab=m[1];if(ME&&!OP){lastLoad=Date.now();loadAll().then(render).catch(()=>{})}}})}
