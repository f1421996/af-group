const PAGES = [
  {id:'ol',name:'THE OUTLET',short:'أوت ليت',prefix:'OL/',start:1045},
  {id:'eb',name:'Imma Bloom',short:'إيما بلوم',prefix:'EB-',start:231},
  {id:'mg',name:'الماجيك',short:'الماجيك',prefix:'MG-',start:7782},
  {id:'rd',name:'الرضوان',short:'الرضوان',prefix:'RD-2026-',start:318},
  {id:'dn',name:'DÎNAR',short:'دينار',prefix:'DN-',start:1001},
  {id:'el',name:'ELITE PE',short:'إليت',prefix:'EL-',start:1001},
];
const PG = Object.fromEntries(PAGES.map(p=>[p.id,p]));
const KEY='pagesys-cloud';
const SB_URL='https://vgpqaubvshnwpryhkoil.supabase.co',SB_KEY='eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZncHFhdWJ2c2hud3ByeWhrb2lsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTE1ODgwMTUsImV4cCI6MjEwNzE2NDAxNX0.46_UkIQNHxioW62YoIst8qdoZVbDlg2QW5nCBSn7G8Y';
const sb=supabase.createClient(SB_URL,SB_KEY,{auth:{persistSession:true,autoRefreshToken:true}});
let ME=null;
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>(Math.round((+n||0)*100)/100).toLocaleString('en-US');
const uid=()=>Math.random().toString(36).slice(2,9);
const ld=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const today=()=>ld(new Date());
const dshow=d=>{const [y,m,dd]=d.split('-');return `${dd} / ${m} / ${y}`};
const daysAgo=n=>{const d=new Date();d.setDate(d.getDate()-n);return ld(d)};
