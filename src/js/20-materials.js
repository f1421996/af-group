/* ---------- MATERIALS (الخامات والتركيز) ---------- */
const fmtG=n=>{n=+n;return Number.isFinite(n)?String(Math.round(n*100)/100):'—'};
const canG=()=>role==='owner';
const rcp=pid=>(S.recipes||{})[pid]||null;
const hasOil=pid=>!!(pid&&rcp(pid)&&rcp(pid).oil);
function lineG(l){
  if(!l.pid)return null;
  if(l.g!=null&&l.g!=='')return +l.g;
  if(l.g0!=null)return +l.g0;
  const c=D.cust.id?(S.conc||{})[D.cust.id+':'+l.pid]:undefined;
  if(c!=null)return c;
  return rcp(l.pid)?.grams??null;
}
function unitCostOf(pid,g){
  const r=rcp(pid);
  if(r&&r.oil){const oc=(S.mcost||{})[r.oil];if(oc==null||g==null)return null;const ec=r.empty?(S.mcost||{})[r.empty]:(prod(pid)||{}).cost;if(ec==null)return null;const ax=alcX(pid,g);return g*oc+ec+(ax!=null?ax:(r.extra||0))}
  if(!r)return null; // صنف لسه ملوش زيت متسجل
  const p=prod(pid);return p?p.cost:null;
}
const matName=id=>((S.materials||[]).find(m=>m.id===id)||{}).name||'زيت';
const kgS=g=>{g=+g||0;return Math.abs(g)>=1000?fmtG(g/1000)+' كجم':fmtG(g)+' جم'};
const oilOf=pid=>{const r=rcp(pid);return r&&r.oil?(S.materials||[]).find(m=>m.id===r.oil)||null:null};
const pendOil=()=>{const o={};(S.queue||[]).filter(x=>!x.done).forEach(i=>i.lines.forEach(l=>{if(!l.ck&&l.g!=null&&l.oid)o[l.oid]=(o[l.oid]||0)+l.qty*l.g}));return o};
const avgG=pid=>{let q=0,g=0;S.invoices.forEach(i=>i.lines.forEach(l=>{if(l.pid===pid&&l.grams!=null){q+=l.qty;g+=l.qty*(l.ga??l.grams)}}));return q?g/q:null};
const gOf=pid=>{const r=rcp(pid);return r&&r.grams?r.grams:avgG(pid)};
function capOf(p,po){const m=oilOf(p.id),g=gOf(p.id);if(!m||!g)return null;return Math.max(0,Math.min(Math.max(0,p.stock),Math.floor((m.stock-(po[m.id]||0))/g)))}
function gPanel(){
  const ls=D.lines.filter(l=>l.pid);if(!ls.length)return '';
  const o={};ls.forEach(l=>{const g=lineG(l);if(g==null)return;const k=hasOil(l.pid)?matName(rcp(l.pid).oil):'زيت '+(prod(l.pid)?.name||'');o[k]=(o[k]||0)+l.qty*g});
  return `<div class="oilbox"><b>🧪 الزيت المطلوب:</b>${Object.entries(o).map(([k,v])=>`<span class="chip acc">${esc(k)} · ${fmtG(v)} جم</span>`).join('')||'<span class="sub">اكتب التركيز</span>'}
   <span style="flex:1"></span><label class="sub" for="gAll">تركيز واحد للكل</label><input type="number" id="gAll" step="0.01" min="0" class="qin gin" placeholder="جم"><button class="btn sm" id="gAllBtn">ثبّت على كل الأصناف</button></div>
   <p class="hint" style="margin:6px 0 0">التركيز بيتحفظ للعميل ده مع كل صنف، وفي الفاتورة الجاية بيتكتب لوحده. مش بيظهر للعميل في الفاتورة المطبوعة.</p>`;
}
let mQ='',mOnly=true,mBulkArm=false;
function vMats(){
  const ms=S.materials||[],own=role==='owner';
  const unitL=m=>m.kind==='oil'?'جم':'قطعة';
  const kindL={oil:'زيت',empty:'فارغ',other:'أخرى'};
  const oils=ms.filter(m=>m.kind==='oil'),emps=ms.filter(m=>m.kind==='empty');
  const opt=(arr,sel,none)=>`<option value="">${none||'— مفيش —'}</option>`+arr.map(m=>`<option value="${m.id}" ${m.id===sel?'selected':''}>${esc(m.name)}</option>`).join('');
  const list=S.products.filter(p=>(!mQ||norm(p.name).includes(norm(mQ)))&&(!mOnly||!hasOil(p.id)));
  const shown=list.slice(0,80);
  const withR=S.products.filter(p=>hasOil(p.id)).length;
  return `<div class="row" style="justify-content:space-between"><h2>الخامات والتصنيع</h2><button class="btn sm" id="refresh">↻ تحديث</button></div>
  <div class="grid g4"><div class="panel kpi"><small>زيوت</small><b class="num">${oils.length}</b><span>صنف</span></div><div class="panel kpi"><small>فارغ</small><b class="num">${emps.length}</b><span>نوع</span></div>
   <div class="panel kpi"><small>أصناف ليها تركيبة</small><b class="num">${withR}</b><span>من ${S.products.length}</span></div>
   ${own?`<div class="panel kpi"><small>قيمة الخامات</small><b class="num">${fmt(ms.reduce((a,m)=>a+Math.max(0,m.stock)*((S.mcost||{})[m.id]||0),0))}</b><span>ج بالتكلفة</span></div>`:''}</div>
  <div class="panel"><h3>الرصيد</h3>
   ${ms.length?`<div class="tbl scroll"><table><thead><tr><th>الخامة</th><th>النوع</th><th class="n">الرصيد</th>${own?'<th class="n">تكلفة الوحدة</th>':''}<th>جرد (العدد الفعلي)</th></tr></thead><tbody>
   ${ms.map(m=>`<tr><td><b>${esc(m.name)}</b></td><td><span class="chip">${kindL[m.kind]||m.kind}</span></td>
    <td class="n">${m.stock<0?`<span class="chip bad">${fmtG(m.stock)}</span>`:`<b>${fmtG(m.stock)}</b>`} ${unitL(m)}${m.kind==='oil'&&m.stock>=1000?`<div class="sub">${fmtG(m.stock/1000)} كجم</div>`:''}</td>
    ${own?`<td class="n"><input type="number" step="0.0001" min="0" data-mc="${m.id}" value="${(S.mcost||{})[m.id]??''}" placeholder="—" style="width:96px" aria-label="تكلفة"><div class="sub">${m.kind==='oil'?'للجرام':'للقطعة'}${m.kind==='oil'&&(S.mcost||{})[m.id]!=null?` · كيلو ${fmt((S.mcost||{})[m.id]*1000)}`:''}</div></td>`:''}
    <td><div class="row" style="gap:4px;flex-wrap:nowrap"><input type="number" min="0" step="0.01" data-madj="${m.id}" placeholder="${fmtG(m.stock)}" style="width:96px"><button class="btn sm" data-x="matAdj" data-id="${m.id}">ظبّط</button></div></td></tr>`).join('')}
   </tbody></table></div>`:'<div class="empty">لسه مفيش خامات. ضيف الزيوت والفوارغ من تحت.</div>'}</div>
  <div class="panel"><h3>شراء خامة (توريد)</h3>
   <div class="row"><select id="mbM" style="flex:2;min-width:180px" aria-label="الخامة">${ms.map(m=>`<option value="${m.id}">${esc(m.name)} (${kindL[m.kind]||''})</option>`).join('')}</select>
    <input type="number" id="mbQ" min="0" step="0.01" placeholder="الكمية" style="width:110px"><select id="mbU" aria-label="الوحدة" style="width:90px"><option value="g">جم</option><option value="kg">كجم</option></select>
    ${own?'<input type="number" id="mbT" min="0" step="0.01" placeholder="إجمالي السعر" style="width:130px">':''}<button class="btn pri" data-x="matBuy">سجّل</button></div>
   <p class="hint">الزيت بالجرام أو الكيلو. الفارغ بالعدد (سيب الوحدة جم). ${own?'اكتب إجمالي سعر الكمية كلها والسيستم يحسب متوسط تكلفة الجرام لوحده.':''}</p></div>
  <div class="panel"><h3>خامة جديدة</h3><div class="row"><input type="text" id="maN" placeholder="اسم الخامة (مثال: زيت عنبر / زجاجة 100مل)" style="flex:2;min-width:200px"><select id="maK" aria-label="النوع"><option value="oil">زيت</option><option value="empty">فارغ</option><option value="other">أخرى</option></select><button class="btn pri" data-x="matAdd">ضيف</button></div></div>
  <div class="panel"><div class="row" style="justify-content:space-between"><h3 style="margin:0">التركيبات (كل عطر بيتعمل من إيه)</h3><div class="row"><input type="search" id="rcS" placeholder="ابحث عن عطر" value="${esc(mQ)}"><label class="row" style="gap:4px"><input type="checkbox" id="rcOnly" ${mOnly?'checked':''}> اللي ملهاش تركيبة بس</label></div></div>
   <p class="hint">لكل عطر: الزيت اللي بيتعمل منه، التركيز المعتاد بالجرام (بيتغير في الفاتورة لو العميل ليه تركيز تاني)، والفارغ (سيبه "فارغ المخزن" لو الأزازة هي الصنف نفسه في المخزن وسعرها متسجل هناك)، ${own?'وأي تكلفة تانية ثابتة للقطعة (علبة، ملصق، شغل…).':''}</p>
   ${own&&oils.length?`<details class="panel" style="margin:8px 0" ${mBulkArm?"open":""}><summary><b>تطبيق على الكل مرة واحدة</b></summary><div class="row" style="margin-top:8px"><select id="rbO">${opt(oils)}</select><input type="number" id="rbG" step="0.01" min="0" placeholder="جرام" style="width:90px"><select id="rbE">${opt(emps,null,'فارغ المخزن (الصنف نفسه)')}</select><input type="number" id="rbX" min="0" step="0.01" placeholder="تكلفة تانية/قطعة" style="width:130px"><button class="btn sm pri" data-x="rcBulk">طبّق على الأصناف الظاهرة (${list.length})</button></div></details>`:''}
   <div class="tbl scroll"><table><thead><tr><th>العطر</th><th>الزيت</th><th>جرام</th><th>الفارغ</th>${own?'<th>تكلفة تانية</th>':''}</tr></thead><tbody>
   ${shown.map(pr=>{const r=rcp(pr.id)||{};return own?`<tr data-rcrow="${pr.id}"><td><b>${esc(pr.name)}</b></td><td><select data-rc="${pr.id}" data-rf="oil">${opt(oils,r.oil)}</select></td><td><input type="number" step="0.01" min="0" data-rc="${pr.id}" data-rf="g" value="${r.grams??''}" style="width:80px"></td><td><select data-rc="${pr.id}" data-rf="empty">${opt(emps,r.empty,'فارغ المخزن (الصنف نفسه)')}</select></td><td><input type="number" step="0.01" min="0" data-rc="${pr.id}" data-rf="extra" value="${r.extra||''}" style="width:90px"></td></tr>`
     :`<tr><td><b>${esc(pr.name)}</b></td><td>${r.oil?esc(matName(r.oil)):'—'}</td><td>${r.grams??'—'}</td><td>${r.empty?esc(matName(r.empty)):(r.oil?'فارغ المخزن':'—')}</td></tr>`}).join('')||`<tr><td colspan="5" class="empty">${mOnly?'كل الأصناف ليها تركيبة 👌':'مفيش نتايج'}</td></tr>`}
   </tbody></table></div>${list.length>shown.length?`<p class="hint">ظاهر ${shown.length} من ${list.length}. استخدم البحث.</p>`:''}</div>`;
}
function stkCopyHTML(i){
  const cc=i.custId?(S.conc||{}):{};
  const rows=i.lines.map(l=>{const r=rcp(l.pid);const g=l.grams!=null?+l.grams:(i.custId&&cc[i.custId+':'+l.pid]!=null?+cc[i.custId+':'+l.pid]:(r?.grams??null));return {n:l.name,q:+l.qty,g,oil:r?.oil?matName(r.oil):''}});
  const o={};rows.forEach(x=>{if(x.g!=null){const k=x.oil||'زيت';o[k]=(o[k]||0)+x.q*x.g}});
  const miss=rows.filter(x=>x.g==null).length;
  return `<section class="a4 stm"><header><div><h1>نسخة المخزن (داخلي)</h1><p>فاتورة رقم <bdi dir="ltr">${esc(i.no)}</bdi> · ${esc(i.cust.name||'')} · <bdi dir="ltr">${dshow(i.date)}</bdi></p></div></header>
 <table><thead><tr><th class="it">الصنف</th><th>الكمية</th><th>التركيز جم</th><th>زيت السطر جم</th><th>تم</th></tr></thead><tbody>${rows.map(x=>`<tr><td class="it">${esc(x.n)}${x.oil?` <small>(${esc(x.oil)})</small>`:''}</td><td>${x.q}</td><td><b>${x.g!=null?fmtG(x.g):'—'}</b></td><td>${x.g!=null?fmtG(x.q*x.g):'—'}</td><td></td></tr>`).join('')}</tbody></table>
 ${miss?`<div class="tot"><small>${miss} صنف من غير تركيز</small></div>`:''}</section>`;
}
function ffMakeSlip(i){
  const ls=i.lines.filter(l=>l.g!=null);
  const o={};ls.forEach(l=>{const k=l.oil||'زيت';o[k]=(o[k]||0)+l.qty*l.g});
  return `<section class="a4 stm"><header><div><h1>ورقة التصنيع (داخلي)</h1><p>فاتورة رقم <bdi dir="ltr">${esc(i.no)}</bdi> · ${esc(i.cust||'')}</p></div></header>
 <table><thead><tr><th class="it">الصنف</th><th>الكمية</th><th>التركيز جم</th><th>زيت السطر جم</th><th>الفعلي</th></tr></thead><tbody>${ls.map(l=>`<tr><td class="it">${esc(l.name)}${l.oil?` <small>(${esc(l.oil)})</small>`:''}</td><td>${l.qty}</td><td><b>${fmtG(l.g)}</b></td><td>${fmtG(l.qty*l.g)}</td><td></td></tr>`).join('')}</tbody></table>
 <div class="tot">${Object.entries(o).map(([k,v])=>`${esc(k)}: <b>${fmtG(v)} جم</b>`).join(' · ')}</div></section>`;
}
