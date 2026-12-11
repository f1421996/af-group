/* ---------- price list ---------- */
/* each page gets an unrelated layout, wording, sort order and page numbering */
function plFlow(groups,cols,RH,GH,capFirst,capRest,contTitle){
  const pages=[];let C=Array.from({length:cols},()=>[]),ci=0,used=0,cap=capFirst;
  const next=()=>{ci++;used=0;if(ci>=cols){pages.push(C);C=Array.from({length:cols},()=>[]);ci=0;cap=capRest}};
  groups.forEach(g=>{let k=0,first=true;
    while(k<g.items.length){
      if(GH){if(used+GH+RH>cap)next();C[ci].push(first?g.head:contTitle(g));used+=GH}
      else if(used+RH>cap)next();
      first=false;
      while(k<g.items.length&&used+RH<=cap){C[ci].push(g.items[k++]);used+=RH}
      if(k<g.items.length)next();
    }});
  if(C.some(c=>c.length)||!pages.length)pages.push(C);
  return pages;
}
const plRoman=n=>['','I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII'][n]||n;
const arNum=n=>String(n).replace(/\d/g,d=>'٠١٢٣٤٥٦٧٨٩'[d]);
function plItems(page){
  return S.products.filter(p=>p.inPl!==false).map(p=>({n:p.name,b:(p.brand||'').trim()||'متنوع',pr:p.prices[page]??p.prices.ol})).filter(x=>x.pr!=null);
}
const byBrand=(L,sortItems)=>{const m=new Map();L.forEach(x=>{if(!m.has(x.b))m.set(x.b,[]);m.get(x.b).push(x)});return [...m.entries()].map(([b,l])=>({b,l:sortItems?l.sort(sortItems):l}))};
const arCmp=(a,b)=>a.n.localeCompare(b.n,'ar');
/* ---------- price tiers: per-page names, price list band, invoice helper, owner settings ---------- */
const TIERN={el:['Classic','Select','Prestige','Signature','Elite'],ol:['أسعار القائمة','الشريحة الفضية','الشريحة الذهبية','الشريحة البلاتينية','شريحة كبار التجار'],
  eb:['الأسعار الأساسية','فئة A','فئة B','فئة C','فئة D'],
  dn:['La Collection','Bronze','Silver','Gold','Elite'],
  mg:['السعر الأساسي','جملة 1','جملة 2','جملة 3','جملة 4'],
  rd:['من 12 قطعة','من 50 قطعة','من 150 قطعة','من 300 قطعة','من 600 قطعة']};
const tierName=(page,no)=>(TIERN[page]||TIERN.ol)[no-1]||('شريحة '+no);
const tierRng=t=>t.max_qty?`من ${t.min_qty} لـ ${t.max_qty} قطعة`:`${t.min_qty} قطعة فأكثر`;
const tierOf=pcs=>{const L=S.tiers||[];let r=L[0]||null;L.forEach(t=>{if(pcs>=t.min_qty)r=t});return r};
async function loadTiers(){try{if(!ME||['stock','maker'].includes(role)){S.tiers=[];return}
  S.tiers=((await q(sb.from('price_tiers').select('*').order('no')))||[]).map(t=>({no:+t.no,min_qty:+t.min_qty,max_qty:t.max_qty==null?null:+t.max_qty,disc_100:+t.disc_100,disc_200:+t.disc_200,disc_30:+t.disc_30,margin_100:+t.margin_100,margin_30:+t.margin_30}))}catch(e){S.tiers=[]}}
function tierBand(page,T){const ts=S.tiers||[],cur=ts.find(t=>t.no===T.no),nx=ts.find(t=>t.no===T.no+1);if(!cur)return '';
  return `<div class="tb tb-${page}"><div class="tbh"><b>${esc(tierName(page,T.no))}</b><span>الأسعار دي لفاتورة ${tierRng(cur)} · العدد على إجمالي الفاتورة، شكّل من أي أصناف</span></div>
   <div class="tbs">${ts.map(t=>`<div class="${t.no===T.no?'on':''}"><b>${esc(tierName(page,t.no))}</b><small>${t.max_qty?t.min_qty+' – '+t.max_qty:t.min_qty+' +'}</small></div>`).join('')}</div>
   <div class="tbn">${nx?(page==='rd'?`وصّل فاتورتك لـ ${nx.min_qty} قطعة والأسعار تنزل أكتر في أغلب الأصناف.`:`وصّل فاتورتك لـ ${nx.min_qty} قطعة وانزل لـ «${esc(tierName(page,nx.no))}» — السعر بينزل في أغلب الأصناف.`):'دي أفضل أسعار عندنا.'} الأسعار للتركيز القياسي.</div></div>`}
function tierOpts(){return (S.tiers||[]).length?`<select id="plT" aria-label="الشريحة"><option value="">القايمة العادية</option>${S.tiers.map(t=>`<option value="${t.no}">${t.no}. ${tierRng(t)}</option>`).join('')}</select>`:''}
function tierBar(pcs){const L=S.tiers||[];if(!L.length||!D||!D.lines.length)return '';const t=tierOf(pcs);if(!t||(t.no<2&&!D.tierNo))return '';
  const nx=L.find(x=>x.no===t.no+1),same=D.tierNo===t.no;
  return `<div class="tierbar ${same?'ok':''}"><div><b>🏷 ${fmt(pcs)} قطعة = ${esc(tierName(D.page,t.no))}</b><small>${same?'✓ أسعار الشريحة متطبقة على الفاتورة.':D.tierNo?`الأسعار متطبقة على «${esc(tierName(D.page,D.tierNo))}» والعدد اتغير. طبّق تاني.`:'الأسعار لسه بسعر القايمة.'}${nx?` فاضل ${fmt(nx.min_qty-pcs)} قطعة لـ «${esc(tierName(D.page,nx.no))}».`:''}</small></div>
   <button type="button" class="btn ${same?'sm':'pri'}" data-x="plTier">${same?'↻ احسب تاني':'طبّق أسعار الشريحة'}</button></div>`}
async function tierApply(){
  const L=D.lines.map((l,i)=>({i,pid:l.pid||null,qty:+l.qty||0,g:l.pid?lineG(l):null}));
  const r=await act(()=>q(sb.rpc('tier_quote',{p_page:D.page,p_lines:L})));if(!r||!r.lines)return;
  const c=dCust();let n=0,fl=0,sp=0,nc=0;
  r.lines.forEach(x=>{const l=D.lines[x.i];if(!l||!l.pid||x.price==null)return;
    if(c&&c.type==='vip'&&c.special&&c.special[l.pid]!=null){sp++;return}
    if(r.tier<2){if(l.tier){l.price=+x.base;l.auto=true;delete l.tier;delete l.tp}return}
    if(x.why==='nocost'){nc++;return}if(x.why==='fixed')return;
    l.price=+x.price;l.auto=false;l.tier=r.tier;l.tp=+x.price;if(+x.price<+x.base)n++;if(x.why==='floor')fl++});
  D.tierNo=r.tier>1?r.tier:null;render();
  toast(r.tier<2?'الفاتورة أقل من أول شريحة · رجعت لسعر القايمة':`${tierName(D.page,r.tier)} · نزل سعر ${n} صنف${fl?` · ${fl} وقف عند الحد الأدنى للربح`:''}${nc?` · ${nc} من غير تكلفة فضل بسعره`:''}${sp?` · ${sp} بسعر العميل الخاص`:''}`)}
function tierCfg(){const L=S.tiers||[];if(!L.length)return '';
  const f=(t,k,st)=>`<td><input type="number" min="0" step="${st||1}" data-tc="${t.no}:${k}" value="${t[k]}" class="qin" style="width:74px" ${t.no===1&&k!=='min_qty'&&!k.startsWith('margin')?'disabled':''}></td>`;
  return `<details class="panel" id="tierCfg"><summary><b>🏷 إعدادات شرايح الأسعار</b> <span class="sub">الخصم بالجنيه من سعر القايمة، ومبينزلش عن التكلفة + الهامش</span></summary>
   <div class="tbl scroll" style="margin-top:10px"><table><thead><tr><th>الشريحة</th><th>من كام قطعة</th><th>خصم 100 مل</th><th>خصم 200 مل</th><th>خصم 30 مل</th><th>أقل ربح 100/200</th><th>أقل ربح 30</th></tr></thead><tbody>
   ${L.map(t=>`<tr><td><b>${t.no}. ${esc(tierName('ol',t.no))}</b></td>${f(t,'min_qty')}${f(t,'disc_100')}${f(t,'disc_200')}${f(t,'disc_30')}${f(t,'margin_100')}${f(t,'margin_30')}</tr>`).join('')}</tbody></table></div>
   <div class="row" style="justify-content:space-between;margin-top:8px"><span class="sub">التغيير بيأثر على القوايم الجديدة والفواتير الجديدة بس. الفواتير المحفوظة مبتتغيرش.</span><button class="btn pri" data-x="plTierSave">احفظ الشرايح</button></div></details>`}
async function tierSave(){const L=(S.tiers||[]).map(t=>({...t}));
  document.querySelectorAll('[data-tc]').forEach(i=>{const [no,k]=i.dataset.tc.split(':');const t=L.find(x=>x.no===+no);if(t&&i.value!==''&&!i.disabled)t[k]=+i.value});
  for(let i=0;i<L.length;i++){const t=L[i];if(!(t.min_qty>=1)||[t.disc_100,t.disc_200,t.disc_30,t.margin_100,t.margin_30].some(v=>!(v>=0))){toast('فيه رقم مش صح');return}
    if(i&&t.min_qty<=L[i-1].min_qty){toast('كميات الشرايح لازم تبقى تصاعدية');return}
    if(i&&(t.disc_100<L[i-1].disc_100||t.disc_200<L[i-1].disc_200||t.disc_30<L[i-1].disc_30)){toast('خصم الشريحة الأكبر لازم يبقى أكبر من اللي قبلها أو يساويه');return}}
  L.forEach((t,i)=>t.max_qty=i<L.length-1?L[i+1].min_qty-1:null);
  const ch=L.filter(t=>{const o=S.tiers.find(x=>x.no===t.no);return Object.keys(t).some(k=>t[k]!==o[k])});
  if(!ch.length){toast('مفيش تغيير');return}
  const ok=await act(async()=>{for(const t of ch)await q(sb.from('price_tiers').update({min_qty:t.min_qty,max_qty:t.max_qty,disc_100:t.disc_100,disc_200:t.disc_200,disc_30:t.disc_30,margin_100:t.margin_100,margin_30:t.margin_30}).eq('no',t.no))});
  if(!ok)return;await loadTiers();render();toast('اتحفظت الشرايح')}
function priceListHTML(page,T){
  const L=T?T.items:plItems(page),d=dshow(today()),H=1122,TB=T?104:0,band=T?tierBand(page,T):'';
  if(page==='ol'){ // brands A→Z, 3 dense columns, code-like boxed rows
    const G=byBrand(L).sort((a,b)=>a.b.localeCompare(b.b,'en')).map(g=>({head:`<div class="gh">${esc(g.b)}</div>`,b:g.b,items:g.l.map(x=>`<div class="it"><span class="nm">${esc(x.n)}</span><b>${fmt(x.pr)}</b></div>`)}));
    const P=plFlow(G,3,22,34,H-150-10-34-16-8-TB,H-58-10-34-16-8,g=>`<div class="gh">${esc(g.b)} +</div>`);const N=P.length;
    return P.map((c,i)=>`<section class="plp pl-ol">${i===0?`<div class="hd big">${OL_LOGO}<div class="k">WHOLESALE PRICES<b>أسعار الجملة</b>${d}</div></div>`:`<div class="hd sm">${OL_LOGO}<div class="k">PRICES<b>${d}</b></div></div>`}<div class="strip"></div>
      ${i===0?band:''}<div class="bd">${c.map(x=>`<div class="col">${x.join('')}</div>`).join('')}</div>
      <div class="ft"><span>THE OUTLET · FACTORY PRICES</span><span>${String(i+1).padStart(2,'0')} / ${String(N).padStart(2,'0')}</span></div></section>`).join('');
  }
  if(page==='eb'){ // floral, brands by size (biggest first), items A→Z
    const G=byBrand(L,arCmp).sort((a,b)=>b.l.length-a.l.length).map(g=>({head:`<div class="gh">${esc(g.b)}</div>`,b:g.b,items:g.l.map(x=>`<div class="it"><span class="nm">${esc(x.n)}</span><b>${fmt(x.pr)}</b></div>`)}));
    const P=plFlow(G,2,24,36,H-36-206-44-6-6-TB,H-36-66-44-6-6,g=>`<div class="gh">${esc(g.b)}</div>`);
    return P.map((c,i)=>`<section class="plp pl-eb"><div class="fr">${i===0?`<div class="hd big"><img src="${BLOOM}" alt="Imma Bloom"><div class="t">مختارات العطور</div><div class="s">أسعار ${d} ✿ اطلبي اللي يعجبك وإحنا نجهزه بحب</div></div>`:`<div class="hd sm"><img src="${BLOOM}" alt=""><div class="t">مختارات العطور</div></div>`}
      ${i===0?band:''}<div class="bd">${c.map(x=>`<div class="col">${x.join('')}</div>`).join('')}</div>
      <div class="ft">✿ Imma Bloom ✿${P.length>1?` <span style="font-size:12px">${i+1}</span>`:''}</div></div></section>`).join('');
  }
  if(page==='mg'){ // one numbered table, all items A→Z, brand as a column
    const all=[...L].sort(arCmp);
    const G=[{head:'',items:all.map((x,k)=>`<div class="it"><span class="n">${k+1}</span><span class="nm">${esc(x.n)}</span><span class="bn nm">${esc(x.b)}</span><b>${fmt(x.pr)}</b></div>`)}];
    const P=plFlow(G,1,25,0,H-168-18-32-40-14-TB,H-62-18-32-40-14,()=>'');const N=P.length;
    return P.map((c,i)=>`<section class="plp pl-mg">${i===0?`<div class="hd big"><div class="br">الماجيك<small>MAGIC PERFUMES</small></div><div class="box"><small>كتالوج الأسعار</small><b>${d}</b></div></div>`:`<div class="hd sm"><div class="br">الماجيك</div><div class="box"><b>كتالوج الأسعار</b></div></div>`}
      ${i===0?band:''}<div class="bd"><div class="th"><span>م</span><span>الصنف</span><span>الماركة</span><span style="text-align:left">السعر</span></div>${c[0].join('')}</div>
      <div class="ft"><span>الماجيك — ريحة تفضل معاك</span><span>صفحة ${i+1}</span></div></section>`).join('');
  }
  if(page==='rd'){ // grouped by price tier (cheapest first), names only
    const m=new Map();[...L].sort(arCmp).forEach(x=>{if(!m.has(x.pr))m.set(x.pr,[]);m.get(x.pr).push(x)});
    const G=[...m.entries()].sort((a,b)=>a[0]-b[0]).map(([pr,l])=>({pr,head:`<div class="gh"><span>فئة ${arNum(fmt(pr))} جنيه</span><b>${arNum(l.length)} صنف</b></div>`,items:l.map(x=>`<div class="it"><span class="nm">${esc(x.n)}</span></div>`)}));
    const P=plFlow(G,3,22,38,H-150-14-38-6-TB,H-60-14-38-6,g=>`<div class="gh"><span>فئة ${arNum(fmt(g.pr))} جنيه</span><b>تكملة</b></div>`);const N=P.length;
    const mark=(w)=>RD_MARK.replace('width="74" height="74"',`width="${w}" height="${w}"`);
    return P.map((c,i)=>`<section class="plp pl-rd">${i===0?`<div class="hd big">${mark(84)}<div><div class="nmw">الرضوان</div><div class="sub">عطور جملة · الأسعار حسب الفئة</div></div><div class="dt">تحديث<br><b>${d}</b></div></div>`:`<div class="hd sm">${mark(38)}<div class="nmw">الرضوان</div><div class="dt">${d}</div></div>`}
      ${i===0?band:''}<div class="bd">${c.map(x=>`<div class="col">${x.join('')}</div>`).join('')}</div>
      <div class="ft"><span>الرضوان لعطور الجملة</span><span>ص ${arNum(i+1)} من ${arNum(N)}</span></div></section>`).join('');
  }
  if(page==='el'){ // bold navy band with a diagonal cut, red date ribbon, brand pills in two columns
    const G=byBrand(L,arCmp).sort((a,b)=>b.l.length-a.l.length).map(g=>({head:`<div class="gh"><span>${esc(g.b)}</span><small>${g.l.length}</small></div>`,b:g.b,items:g.l.map(x=>`<div class="it"><span class="nm">${esc(x.n)}</span><b>${fmt(x.pr)}</b></div>`)}));
    const P=plFlow(G,2,26,46,H-204-14-46-8-TB,H-84-14-46-8,g=>`<div class="gh"><span>${esc(g.b)}</span><small>تابع</small></div>`);const N=P.length;
    return P.map((c,i)=>`<section class="plp pl-el">${i===0?`<div class="hd big"><div class="wmk">${EL_MARK(330,'#fff',4)}</div><div class="ettl"><h1>قائمة الأسعار</h1><div class="rib">${d}</div></div><div class="lg">${EL_MARK(80,'#fff')}<div><div class="w">ELITE PE</div><div class="s">PREMIUM PERFUMES</div></div></div></div>`:`<div class="hd sm"><div class="ettl">قائمة الأسعار</div><div class="lg">${EL_MARK(38,'#fff')}<div class="w">ELITE PE</div></div></div>`}
      ${i===0?band:''}<div class="bd">${c.map(x=>`<div class="col">${x.join('')}</div>`).join('')}</div>
      <div class="ft"><span>ELITE PE · PREMIUM PERFUMES</span><b>${String(i+1).padStart(2,'0')} / ${String(N).padStart(2,'0')}</b></div></section>`).join('');
  }
  // dn — luxury: brands A→Z (latin first), serif, roman page numbers
  const G=byBrand(L,arCmp).sort((a,b)=>a.b.localeCompare(b.b)).map(g=>({head:`<div class="gh">${esc(g.b)}</div>`,b:g.b,items:g.l.map(x=>`<div class="it"><span class="nm">${esc(x.n)}</span><i></i><b>${fmt(x.pr)}</b></div>`)}));
  const P=plFlow(G,2,25,40,H-196-8-26-44-6-TB,H-62-8-26-44-6,g=>`<div class="gh">${esc(g.b)}</div>`);
  return P.map((c,i)=>`<section class="plp pl-dn">${i===0?`<div class="hd big"><img src="${DINAR}" alt="DÎNAR"><div class="cap">LA COLLECTION · ${d}</div></div>`:`<div class="hd sm"><img src="${DINAR}" alt=""><div class="cap">LA COLLECTION</div></div>`}
    ${i===0?band:''}<div class="bd">${c.map(x=>`<div class="col">${x.join('')}</div>`).join('')}</div>
    <div class="ft"><span>—</span><span>${plRoman(i+1)}</span><span>—</span></div></section>`).join('');
}
