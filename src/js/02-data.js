/* ---------- data (cloud) ---------- */
let S={cancelled:[],queue:[],products:[],customers:[],invoices:[],purchases:[],next:{},alias:{},payments:[],returns:[],expenses:[],recurring:[],links:[],orders:[]};
let lastLoad=0;
function save(){}
const ERR={empty_msg:'اكتب الرسالة الأول',not_allowed:'مش مسموحلك تعمل العملية دي',customer_name_required:'اكتب اسم العميل',lines_required:'ضيف صنف واحد على الأقل',unknown_product:'فيه صنف مش موجود',invoice_not_found:'الفاتورة مش موجودة',bad_qty:'الكمية غلط',user_exists:'اسم المستخدم ده موجود قبل كده',missing_fields:'كمّل البيانات (كلمة السر 6 حروف على الأقل)',cannot_change_self:'مينفعش توقف أو تغيّر صلاحية حسابك',short_password:'كلمة السر لازم 6 حروف على الأقل'};
function errMsg(e){const m=(e&&(e.message||e.error||e))+'';{const sm=m.match(/ناقص:[^\n]*/);if(sm)return '⛔ '+sm[0].replace(/^ناقص:/,'ناقص —')}for(const k in ERR)if(m.includes(k))return ERR[k];if(/Failed to fetch|NetworkError|network/i.test(m))return 'مفيش إنترنت. اتأكد من الاتصال وجرّب تاني';if(/duplicate key/.test(m))return 'الاسم ده موجود قبل كده';return 'حصلت مشكلة: '+m}
async function q(p){const {data,error}=await p;if(error)throw error;return data}
const PKS={aliases:['key'],sup_aliases:['key'],cost_settings:['k'],customer_conc:['customer_id','product_id'],customer_prices:['customer_id','product_id'],invoice_line_costs:['line_id'],material_costs:['material_id'],order_links:['token'],product_costs:['product_id'],product_prices:['product_id','page_id'],product_recipe:['product_id'],product_stock:['product_id'],ready_costs:['product_id','grams'],ready_stock:['product_id','grams'],recipe_costs:['product_id']};
/* v79: stable paging — every page is ordered by the primary key, so no row is skipped or repeated across pages */
async function all(table,sel,mod){const pk=PKS[table]||['id'];const page=(from,cnt)=>{let qq=sb.from(table).select(sel,cnt?{count:'exact'}:undefined);if(mod)qq=mod(qq);pk.forEach(c=>{qq=qq.order(c,{ascending:true})});return qq.range(from,from+999)};
  const r0=await page(0,true);if(r0.error)throw r0.error;let out=r0.data||[];
  if(out.length>=1000){const tot=r0.count||0;const jobs=[];for(let f=1000;f<tot;f+=1000)jobs.push(page(f,false));const rs=await Promise.all(jobs);for(const r of rs){if(r.error)throw r.error;out=out.concat(r.data||[])}
    if(!tot){let f=1000;for(;;){const r=await page(f,false);if(r.error)throw r.error;out=out.concat(r.data||[]);if((r.data||[]).length<1000)break;f+=1000}}
    if(pk.every(c=>out[0]&&c in out[0])){const k=r=>pk.map(c=>r[c]).join('|');const seen=new Set();out=out.filter(r=>{const x=k(r);if(seen.has(x))return false;seen.add(x);return true})}}
  return out}
/* v83: delta cache — the two heaviest tables are fetched in full once, then only rows changed since the last load */
const DC={};
/* opt (speed): {selx, mod} narrows what is fetched, e.g. only the costs of lines that are still active */
async function allDelta(table,sel,key,activeCol,_re,opt){
  const selx=(opt&&opt.selx)||'',mod=opt&&opt.mod;
  const ck=sel+selx+'|'+(ME?ME.id:'');let c=DC[table];
  if(!c||c.ck!==ck){
    const rows=await all(table,sel+',updated_at'+selx,activeCol?x=>x.eq(activeCol,true):(mod||null));
    c=DC[table]={ck,m:new Map(rows.map(r=>[r[key],r])),cur:0,full:Date.now()};
    rows.forEach(r=>{const t=Date.parse(r.updated_at)||0;if(t>c.cur)c.cur=t});
    return [...c.m.values()]}
  try{
    if(!activeCol&&Date.now()-c.full>600000)throw new Error('stale');
    const since=new Date(c.cur-120000).toISOString();
    const ch=await all(table,sel+',updated_at'+(activeCol?','+activeCol:'')+selx,x=>{x=x.gt('updated_at',since);return mod?mod(x):x});
    ch.forEach(r=>{if(activeCol&&!r[activeCol])c.m.delete(r[key]);else c.m.set(r[key],r);const t=Date.parse(r.updated_at)||0;if(t>c.cur)c.cur=t});
    if(activeCol){const {count,error}=await sb.from(table).select(key,{count:'exact',head:true}).eq(activeCol,true);if(error||count!==c.m.size)throw new Error('drift')}
    return [...c.m.values()];
  }catch(e){DC[table]=null;if(_re)throw e;return allDelta(table,sel,key,activeCol,true,opt)}
}
let busy=0;function spin(on){busy+=on?1:-1;document.body.classList.toggle('busy',busy>0)}
async function loadAll(){
  if(ME&&ME.role==='maker')return loadMaker();
  spin(true);
  try{
    const r=ME.role;
    const [pages,prods,prices,costs,stock,custs,cprices,invs,lines,lcosts,aliases,purch,pays,rets,rlines,exps,links,ords,queue,canc,purAll,moves,rec,mats,mcosts,rcps,rcosts,concs,cmps,audit,profs,mlog,mpur,dreps,lows,fups,sups,smoves,sinv,sinvl,fas,saliases,cclose]=await Promise.all([
      all('pages','*'),all('products','id,code,brand,name,track,hidden,cnt_no,size_ml,stock_of,family,in_pricelist',x=>x.order('code')),all('product_prices','product_id,page_id,price'),
      r==='owner'?all('product_costs','product_id,cost'):[],
      ['owner','billing','stock'].includes(r)?all('product_stock','product_id,qty'):[],
      r!=='stock'?all('customers','*',x=>x.is('deleted_at',null)):[],
      r!=='stock'?all('customer_prices','customer_id,product_id,price'):[],
      r!=='stock'?all('invoices','*',x=>x.is('deleted_at',null)):[],
      r!=='stock'?allDelta('invoice_lines',r==='owner'?'id,invoice_id,product_id,name,qty,price,pos,grams,grams_actual,mat_done,done_by,done_name,done_at,delivered_at,delivered_name':r==='billing'?'id,invoice_id,product_id,name,qty,price,pos,grams,done_name,done_at,delivered_at,delivered_name':'id,invoice_id,product_id,name,qty,price,pos,grams,done_name,done_at,delivered_at,delivered_name','id','active'):[],
      /* only the costs of the current lines: 87% of the rows belong to old versions of edited invoices and are never shown */
      r==='owner'?allDelta('invoice_line_costs','line_id,cost','line_id',null,false,{selx:',invoice_lines!inner()',mod:x=>x.eq('invoice_lines.active',true)}).catch(()=>{DC.invoice_line_costs=null;return allDelta('invoice_line_costs','line_id,cost','line_id',null)}):[],
      all('aliases','key,product_id'),
      ['owner','billing','stock'].includes(r)?q(sb.rpc('recent_purchases',{p_limit:30})):[],
      r!=='stock'?all('payments','id,customer_id,invoice_id,amount,date,method,note,void,created_at'):[],
      r!=='stock'?all('returns','id,invoice_id,customer_id,page_id,date,note',x=>x.is('deleted_at',null)):[],
      r!=='stock'?all('return_lines','id,return_id,product_id,name,qty,price,cost'):[],
      r==='owner'?all('expenses','*'):[],
      r!=='stock'?all('order_links','*'):[],
      r!=='stock'?all('orders','*',x=>x.order('created_at',{ascending:false})):[],
      q(sb.rpc('fulfillment_queue',{p_days:7})),
      ['owner','billing'].includes(r)?all('invoices','id,no,page_id,date,cust,ship,deleted_at,cancel_reason',x=>x.not('deleted_at','is',null)):[],
      r==='owner'?all('purchases','id,date,product_id,qty,cost,method,created_at'):[],
      r==='owner'?all('cash_moves','*'):[],
      r==='owner'?all('recurring_expenses','*',x=>x.order('created_at')):[],
      ['owner','stock'].includes(r)?all('materials','*',x=>x.eq('active',true).order('name')):[],
      r==='owner'?all('material_costs','material_id,cost'):[],
      all('product_recipe','*'),
      r==='owner'?all('recipe_costs','product_id,extra_cost'):[],
      ['owner','billing','page'].includes(r)?all('customer_conc','customer_id,product_id,grams'):[],
      r==='owner'?all('complaints','*'):[],
      r==='owner'?q(sb.from('audit_log').select('*').order('at',{ascending:false}).limit(800)):[],
      r==='owner'?all('profiles','id,name,role,page_id,maker,active'):[],
      r==='owner'?all('material_log','material_id,delta,reason,created_at,created_by',x=>x.eq('reason','count')):[],
      r==='owner'?all('material_purchases','material_id,qty,total_cost,date,method'):[],
      r==='owner'?q(sb.from('daily_reports').select('*').order('day',{ascending:false}).limit(7)):[],
      ['owner','stock','billing'].includes(r)?q(sb.rpc('low_stock',{p_days:7})).catch(()=>[]):[],
      ['owner','billing','page'].includes(r)?all('customer_followups','customer_id,created_at,created_by,note').catch(()=>[]):[],
      r==='owner'?all('suppliers','*',x=>x.order('name')).catch(()=>[]):[],
      r==='owner'?all('supplier_moves','*',x=>x.order('date')).catch(()=>[]):[],
      r==='owner'?all('supplier_invoices','*',x=>x.order('date',{ascending:false})).catch(()=>[]):[],
      r==='owner'?all('supplier_invoice_lines','*',x=>x.order('pos')).catch(()=>[]):[],
      r==='owner'?all('fixed_assets','*',x=>x.order('date')).catch(()=>[]):[],
      r==='owner'?all('sup_aliases','key,product_id,material_id').catch(()=>[]):[],
      r==='owner'?all('cash_closings','*',x=>x.order('created_at',{ascending:false})).catch(()=>[]):[]]);
    const pr={},co={},st={};prices.forEach(x=>{(pr[x.product_id]??={})[x.page_id]=+x.price});costs.forEach(x=>co[x.product_id]=x.cost==null?null:+x.cost);stock.forEach(x=>st[x.product_id]=+x.qty);
    S.allProducts=prods.map(p=>({id:p.id,code:p.code,cnt_no:p.cnt_no,size_ml:p.size_ml==null?null:+p.size_ml,brand:p.brand,fam:p.family||null,name:p.name,track:p.track,hidden:!!p.hidden,inPl:p.in_pricelist!==false,stock_of:p.stock_of||null,prices:{ol:null,eb:null,mg:null,rd:null,dn:null,...(pr[p.id]||{})},cost:co[p.id]??null,stock:st[p.id]??0}));
    {const pm={};S.allProducts.forEach(p=>pm[p.id]=p);S.allProducts.forEach(p=>{if(p.stock_of&&pm[p.stock_of])p.stock=pm[p.stock_of].stock});}
    S.products=S.allProducts.filter(p=>!p.hidden);
    const sp={};cprices.forEach(x=>{(sp[x.customer_id]??={})[x.product_id]=+x.price});
    S.customers=custs.map(c=>({id:c.id,page:c.page_id,name:c.name,phone:c.phone,phone2:c.phone2,addr:c.addr,type:c.type,weekly:c.weekly,special:sp[c.id]||{}}));
    const lc={};lcosts.forEach(x=>lc[x.line_id]=x.cost==null?null:+x.cost);
    const byInv={};lines.sort((a,b)=>a.pos-b.pos).forEach(l=>{(byInv[l.invoice_id]??=[]).push({lid:l.id,pid:l.product_id,name:l.name,qty:+l.qty,price:+l.price,grams:l.grams==null?null:+l.grams,ga:l.grams_actual==null?null:+l.grams_actual,mat:!!l.mat_done,ckBy:l.done_name||null,ckId:l.done_by||null,ckAt:l.done_at||null,dlv:l.done_at&&l.delivered_at?l.delivered_at:null,dlvBy:l.delivered_name||null,cost:r==='owner'?(lc[l.id]??null):null})});
    S.invoices=invs.map(i=>({id:i.id,page:i.page_id,no:i.no,date:i.date,custId:i.customer_id,cust:i.cust,ship:+i.ship,prev:+i.prev_balance||0,fulfilled:!!i.fulfilled_at,pp:i.page_profit_pc==null?null:+i.page_profit_pc,due:i.due_date||null,lines:byInv[i.id]||[]}));
    S.cancelled=(canc||[]).map(i=>({id:i.id,page:i.page_id,no:i.no,date:i.date,cust:i.cust,ship:+i.ship,at:i.deleted_at,reason:i.cancel_reason||'',lines:byInv[i.id]||[]})).sort((a,b)=>b.at.localeCompare(a.at));
    S.ranks=Object.fromEntries(((await q(sb.rpc('work_ranks')).catch(()=>[]))||[]).map(r=>[r.id,+r.rank]));
    S.queue=(queue||[]).map(x=>({...x,ship:+x.ship||0,paid:+x.paid||0,ret:+x.ret||0,lines:(x.lines||[]).map(l=>({...l,qty:+l.qty,price:+l.price||0,g:l.g==null?null:+l.g}))}));await loadAssign();await loadTiers();
    const mc={};(mcosts||[]).forEach(x=>mc[x.material_id]=x.cost==null?null:+x.cost);S.mcost=mc;
    S.materials=(mats||[]).map(m=>({id:m.id,name:m.name,kind:m.kind,unit:m.unit,stock:+m.stock,cnt_no:m.cnt_no}));
    const xc={};(rcosts||[]).forEach(x=>xc[x.product_id]=+x.extra_cost||0);
    S.recipes={};(rcps||[]).forEach(x=>{S.recipes[x.product_id]={oil:x.oil_id,grams:x.grams==null?null:+x.grams,empty:x.empty_id,extra:xc[x.product_id]||0}});
    S.conc={};(concs||[]).forEach(x=>S.conc[x.customer_id+':'+x.product_id]=+x.grams);
    await loadReady();
    S.complaints=cmps||[];S.audit=audit||[];S.profiles=Object.fromEntries((profs||[]).map(x=>[x.id,x]));S.mlog=mlog||[];S.oilBuys=(mpur||[]).filter(x=>x.total_cost!=null);S.daily=dreps||[];S.low=lows||[];S.followups=fups||[];S.suppliers=sups||[];S.supMoves=(smoves||[]).map(x=>({...x,amount:+x.amount}));S.supInv=(sinv||[]).map(x=>({...x,subtotal:+x.subtotal,discount:+x.discount,total:+x.total}));S.supInvLines=(sinvl||[]).map(x=>({...x,qty:+x.qty,price:+x.price,line_total:+x.line_total,net_total:+x.net_total}));
    S.next=Object.fromEntries(pages.map(p=>[p.id,p.next_no]));
    pages.forEach(p=>{if(PG[p.id])PG[p.id].prefix=p.prefix});
    S.alias=Object.fromEntries(aliases.map(a=>[a.key,a.product_id]));
    S.purchases=(purch||[]).map(x=>({date:x.date,product:x.product,qty:+x.qty,cost:x.cost==null?null:+x.cost,by:x.by_name}));
    S.payments=pays.map(p=>({id:p.id,custId:p.customer_id,invId:p.invoice_id,amount:+p.amount,date:p.date,method:p.method,note:p.note,void:p.void,at:p.created_at}));
    const rl={};rlines.forEach(l=>{(rl[l.return_id]??=[]).push({pid:l.product_id,name:l.name,qty:+l.qty,price:+l.price,cost:r==='owner'&&l.cost!=null?+l.cost:null})});
    S.returns=rets.map(x=>({id:x.id,invId:x.invoice_id,custId:x.customer_id,page:x.page_id,date:x.date,note:x.note,lines:rl[x.id]||[]}));
    S.expenses=exps.map(e=>({id:e.id,date:e.date,category:e.category,amount:+e.amount,note:e.note,page:e.page_id,void:e.void,method:e.method,recId:e.rec_id,ym:e.ym}));
    S.assets=(fas||[]).map(a=>({...a,cost:+a.cost}));S.expenses=S.expenses.concat(depRows());
    S.recurring=(rec||[]).map(x=>({id:x.id,name:x.name,category:x.category,amount:+x.amount,method:x.method,page:x.page_id,active:x.active}));
    S.purAll=(purAll||[]).map(x=>({date:x.date,pid:x.product_id,qty:+x.qty,cost:x.cost==null?null:+x.cost,method:x.method}));
    S.supAlias=Object.fromEntries((saliases||[]).map(a=>[a.key,a]));S.closings=(cclose||[]).map(x=>({...x,system:+x.system,counted:+x.counted,diff:+x.diff}));
    S.moves=(moves||[]).map(x=>({id:x.id,date:x.date,kind:x.kind,method:x.method,to:x.to_method,amount:+x.amount,note:x.note,void:x.void,at:x.created_at}));
    S.links=links.map(l=>({token:l.token,page:l.page_id,custId:l.customer_id,label:l.label,active:l.active,pin:l.pin||''}));
    S.orders=ords.map(o=>({id:o.id,token:o.token,page:o.page_id,custId:o.customer_id,cust:o.cust,lines:o.lines.map(l=>({...l,qty:+l.qty,price:+l.price})),note:o.note,status:o.status,created:o.created_at,code:o.id.replace(/-/g,'').slice(0,6).toUpperCase()}));
    try{S.quotes=r!=='stock'?await q(sb.from('quotes').select('*').eq('status','open').order('created_at',{ascending:false}).limit(200)):[]}catch(e){S.quotes=[]}
    try{S.mopens=r==='owner'?await q(sb.from('manual_opens').select('*').is('settled_at',null).order('created_at',{ascending:false})):[]}catch(e){S.mopens=[]}
    PIDX=null;lastLoad=Date.now();
    if(['owner','stock'].includes(r))await loadShort();
    await loadMsgs();
    try{S.earn=['owner','billing','page'].includes(r)?await q(sb.rpc('page_earnings')):null}catch(_){S.earn=null};S.earnDet={};earnLd={};
  }finally{spin(false)}
}
async function act(fn,okMsg){try{spin(true);const r=await fn();if(okMsg)toast(okMsg);return r??true}catch(e){toast(errMsg(e));console.error(e);logErr('act',e,'');return false}finally{spin(false)}}
const prod=id=>S.products.find(p=>p.id===id)||(S.allProducts||[]).find(p=>p.id===id);
const cust=id=>S.customers.find(c=>c.id===id);
function priceFor(st,page,c,pid){
  const p=st.products.find(x=>x.id===pid)||(st.allProducts||[]).find(x=>x.id===pid)||{prices:{}};
  if(c&&c.type==='vip'&&c.special&&c.special[pid]!=null) return {price:c.special[pid],src:'خاص بالعميل',cls:'acc'};
  if(p.prices[page]!=null) return {price:p.prices[page],src:page==='ol'?'استندر':'سعر الصفحة',cls:''};
  return {price:p.prices.ol??0,src:myPage()?'السعر الأساسي':'سعر أوت ليت',cls:myPage()?'':'warn'};
}
const invPcs=i=>i.lines.reduce((a,l)=>a+ +l.qty,0);
const invSub=i=>i.lines.reduce((a,l)=>a+l.qty*l.price,0);
const invTot=i=>invSub(i)+ +(i.ship||0);
const invProfit=i=>{let p=0,miss=0;i.lines.forEach(l=>{if(l.cost==null)miss++;else p+=l.qty*(l.price-l.cost)});(S.returns||[]).filter(r=>r.invId===i.id).forEach(r=>r.lines.forEach(l=>{if(l.cost!=null)p-=l.qty*(l.price-l.cost)}));return {p,miss}};
