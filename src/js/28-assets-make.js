/* ---------- ASSETS (الأصول الثابتة) ---------- */
const faMon=a=>a.cost/a.life_months;
function faMonths(a){const [y,m]=a.date.slice(0,7).split('-').map(Number),[cy,cm]=today().slice(0,7).split('-').map(Number);return Math.max(0,Math.min(a.life_months,(cy-y)*12+(cm-m)+1))}
const faAcc=a=>r2(faMonths(a)*faMon(a));
function depRows(){const out=[],t=today();(S.assets||[]).filter(a=>!a.void).forEach(a=>{let [y,m]=a.date.slice(0,7).split('-').map(Number);for(let k=0;k<a.life_months;k++){const d=`${y}-${String(m).padStart(2,'0')}-01`;if(d>t)break;out.push({id:'dep:'+a.id+':'+d,date:d,category:'إهلاك معدات',amount:r2(faMon(a)),note:a.name,page:null,void:false,method:'dep',virtual:true});m++;if(m>12){m=1;y++}}});return out}
function vAssets(){const L=(S.assets||[]).filter(a=>!a.void).sort((a,b)=>b.date.localeCompare(a.date));
  const cost=L.reduce((a,x)=>a+x.cost,0),acc=L.reduce((a,x)=>a+faAcc(x),0),mon=L.reduce((a,x)=>a+(faMonths(x)<x.life_months?faMon(x):0),0);
  return `<div class="row" style="justify-content:space-between"><h2>🏭 الأصول الثابتة</h2></div>
  <div class="grid g4"><div class="panel kpi"><small>إجمالي تكلفة الأصول</small><b class="num">${fmt(cost)} ج</b><span>${L.length} أصل</span></div>
   <div class="panel kpi"><small>القيمة الحالية</small><b class="num">${fmt(cost-acc)} ج</b><span>بعد الإهلاك</span></div>
   <div class="panel kpi"><small>إهلاك شهري</small><b class="num">${fmt(mon)} ج</b><span>بيدخل المصروفات</span></div></div>
  <div class="panel"><h3>أصل جديد</h3><div class="row" style="gap:8px;flex-wrap:wrap"><input type="text" id="faN" placeholder="اسم الأصل (ماكينة، مكبس…)" style="flex:2;min-width:180px"><input type="text" inputmode="decimal" id="faC" placeholder="التكلفة" style="width:120px"><input type="date" id="faD" value="${today()}"><select id="faM">${Object.entries(METHODS).map(([k,v])=>`<option value="${k}">دفعت ${v}</option>`).join('')}</select><select id="faL"><option value="3">عمره 3 سنين</option><option value="5" selected>عمره 5 سنين</option><option value="7">عمره 7 سنين</option><option value="10">عمره 10 سنين</option></select><input type="text" id="faNo" placeholder="ملاحظة (تفاصيل المعدات)" style="flex:1;min-width:160px"><button class="btn pri" data-x="faAdd">سجّل</button></div>
   <p class="hint">الفلوس بتتخصم من الخزنة بتاريخ الشراء، والأصل بيتهلك على مدار عمره: كل شهر جزء بيدخل في المصروفات ويقلّل الربح بالتدريج بدل ضربة واحدة.</p></div>
  ${L.length?`<div class="tbl"><table><thead><tr><th>الأصل</th><th>الشراء</th><th class="n">التكلفة</th><th class="n">إهلاك/شهر</th><th class="n">اتهلك</th><th class="n">القيمة الحالية</th><th></th></tr></thead><tbody>${L.map(a=>`<tr><td><b>${esc(a.name)}</b>${a.note?`<div class="sub">${esc(a.note)}</div>`:''}<div class="sub">عمره ${a.life_months/12} سنين · ${METHODS[a.method]||a.method}</div></td><td class="num">${dshow(a.date)}</td><td class="n">${fmt(a.cost)}</td><td class="n">${fmt(faMon(a))}</td><td class="n">${fmt(faAcc(a))}</td><td class="n"><b>${fmt(a.cost-faAcc(a))}</b></td><td><button class="btn sm ghost" data-x="faVoid" data-id="${a.id}">إلغاء</button></td></tr>`).join('')}</tbody></table></div>`:'<div class="panel empty">لسه مفيش أصول متسجلة</div>'}`}
/* ---------- MAKE TODAY (تصنيع اليوم) ---------- */
function makeBatches(){
  const B={};(S.queue||[]).filter(x=>!x.done).forEach(i=>i.lines.forEach(l=>{if(isCk(l))return;
    const b=(B[l.pid]??={pid:l.pid,name:l.name,oil:l.oil,oid:l.oid,pcs:0,need:0,hasG:false,who:[],lids:[]});
    b.pcs+=l.qty;if(l.g!=null){b.need+=l.qty*l.g;b.hasG=true}b.who.push({cust:i.cust,no:i.no,qty:l.qty,g:l.g,cl:l.cl_by});b.lids.push({lid:l.lid,qty:l.qty,g:l.g,cl:l.cl_by&&!l.cl_me?l.cl_by:null})}));
  const shop=fulfillPlan().shop;
  return Object.values(B).map(b=>{const m=b.oid?(S.materials||[]).find(x=>x.id===b.oid):null;const em=(shop.find(x=>x.pid===b.pid)||{}).miss||0;
    return {...b,m,oilShort:b.hasG?Math.max(0,b.need-(m?m.stock:0)):0,empShort:em}}).sort((a,b)=>b.need-a.need||b.pcs-a.pcs);
}
const mkShopText=L=>`🛒 مطلوب للتصنيع · ${dshow(today())}\n`+L.map(b=>`• ${b.name}: ${[b.oilShort?`زيت ${kgS(b.oilShort)}`:'',b.empShort?`${b.empShort} فارغ`:''].filter(Boolean).join(' + ')}`).join('\n');
function vMake(){
  const L=makeBatches(),sh=L.filter(b=>b.oilShort>0||b.empShort>0);
  const k=(t,v,sub,c)=>`<div class="panel kpi"><small>${t}</small><b class="num" ${c?`style="color:${c}"`:''}>${v}</b><span>${sub||''}</span></div>`;
  const nInv=new Set(L.flatMap(b=>b.who.map(w=>w.no))).size;
  return `<div class="row" style="justify-content:space-between"><h2>🧪 تصنيع اليوم</h2><div class="row"><button class="btn sm" data-tab="fulfill">التجهيز بالفواتير</button><button class="btn sm" id="refresh">↻ تحديث</button></div></div>
  <div class="demo" style="margin:0"><span>كل الأصناف اللي لسه متعملتش في الفواتير المستنية، متجمعة حسب الصنف. عبّي كل زيت دفعة واحدة واضغط "اتعبّت"، وكل الأصناف دي في كل الفواتير بتتعلّم ✓ باسمك.</span></div>
  <div class="grid g4">${k('دفعات',L.length,'صنف')}${k('قطع هتتعمل',fmt(L.reduce((a,b)=>a+b.pcs,0)),`من ${nInv} فاتورة`)}${k('زيت مطلوب',kgS(L.reduce((a,b)=>a+b.need,0)))}${k('ناقص',sh.length,'صنف محتاج شرا',sh.length?'var(--bad)':'')}</div>
  ${sh.length?`<div class="panel" style="border-inline-start:4px solid var(--bad)"><div class="row" style="justify-content:space-between"><h3 style="margin:0">🛒 مطلوب من السوق</h3><button class="btn sm pri" data-x="mkWA">📲 واتساب</button></div>
   <div class="tbl" style="margin-top:8px"><table><thead><tr><th>الصنف</th><th class="n">زيت ناقص</th><th class="n">فوارغ ناقصة</th></tr></thead><tbody>${sh.map(b=>`<tr><td><b>${esc(b.name)}</b></td><td class="n">${b.oilShort?`<b style="color:var(--bad)">${kgS(b.oilShort)}</b>`:'—'}</td><td class="n">${b.empShort?`<b style="color:var(--bad)">${b.empShort}</b>`:'—'}</td></tr>`).join('')}</tbody></table></div></div>`:''}
  ${L.map(b=>{const bad=b.oilShort>0||b.empShort>0;return `<div class="panel batch ${bad?'short':''}"><div class="bhead"><div><h3 style="margin:0">${b.hasG?'🧪':'📦'} ${esc(b.name)}</h3><div class="sub">${b.who.length} فاتورة${b.oil?` · ${esc(b.oil)}`:''}</div></div>
   <div style="text-align:left">${b.hasG?`<div class="bbig">${kgS(b.need)} <small>زيت</small></div>`:''}<div class="${b.hasG?'sub':'bbig'}">${b.pcs} ${b.hasG?'فارغ':'<small>قطعة</small>'}</div></div></div>
   <div class="who">${b.who.map(w=>`<span ${w.g==null?'style="border-color:var(--bad);color:var(--bad)"':''}>${esc(w.cust||'')} · ${w.qty}${w.g!=null?` × <b>${fmtG(w.g)} جم</b>`:' · ⚠️ مستني تركيز'}${w.cl?` · <b style="color:var(--accent)">🔧 ${esc(w.cl)}</b>`:''}</span>`).join('')}</div>
   ${bad?`<div class="chip bad" style="margin-bottom:8px">${b.oilShort?`الزيت ناقص ${kgS(b.oilShort)} (الرصيد ${kgS(b.m?b.m.stock:0)})`:''}${b.oilShort&&b.empShort?' · ':''}${b.empShort?`الفوارغ ناقصة ${b.empShort}`:''}</div>`:''}
   <div class="bfoot">${b.hasG?`<label>الزيت المصروف فعلًا <input type="number" step="0.1" min="0" data-mka="${b.pid}" value="${fmtG(b.need)}" class="qin" style="width:100px"> جم</label>`:''}<button class="btn ${bad?'':'pri'}" data-x="mkDone" data-id="${b.pid}">اتعبّت ✓</button>${b.hasG?'<span class="sub">لو صرفت أكتر من المطلوب، الفرق بيتسجل هالك باسمك.</span>':''}</div></div>`}).join('')||'<div class="panel empty">مفيش حاجة مستنية تصنيع 👌</div>'}`;
}