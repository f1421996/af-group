/* ---------- ORDER READER ---------- */
const AR=s=>String(s).replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d));
const norm=s=>AR(s).toLowerCase().replace(/[‎‏]/g,'').replace(/[أإآٱ]/g,'ا').replace(/ڤ/g,'ف').replace(/پ/g,'ب').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/ؤ/g,'و').replace(/ئ/g,'ي').replace(/[ً-ْـ]/g,'').replace(/[()\[\]\-–—_.,،:؛"'&+\/]/g,' ').replace(/\s+/g,' ').trim();
const tight=s=>norm(s).replace(/\s/g,'');
function bigr(s){const a=new Map();for(let i=0;i<s.length-1;i++){const b=s.slice(i,i+2);a.set(b,(a.get(b)||0)+1)}return a}
function dice(a,b){if(a.length<2||b.length<2)return a===b?1:0;const A=bigr(a),B=bigr(b);let m=0;A.forEach((v,k)=>{if(B.has(k))m+=Math.min(v,B.get(k))});return 2*m/(a.length+b.length-2)}
let PIDX=null;
function similarProds(n,excl){const t=tight(n);if(t.length<3)return [];return pIndex().filter(x=>x.p.id!==excl&&!x.p.hidden).map(x=>{let s=dice(t,x.t);if(t.length>=4&&x.t.length>=4&&(x.t.includes(t)||t.includes(x.t)))s=Math.max(s,.86);return {p:x.p,s}}).filter(x=>x.s>=.72).sort((a,b)=>b.s-a.s).slice(0,5)}
let simArm='';
function simGuard(names){names=[].concat(names).filter(Boolean);const hits=names.map(n=>({n,L:similarProds(n).filter(x=>tight(x.p.name)!==tight(n))})).filter(h=>h.L.length);const k=names.map(tight).join('|');
  if(!hits.length||simArm===k){simArm='';return true}simArm=k;
  toast(`⚠️ ${hits.map(h=>`"${h.n}" شبه: ${h.L.slice(0,3).map(x=>x.p.name).join(' / ')}`).join(' · ')} — لو صنف جديد فعلًا دوس تاني، ولو هو نفسه اختاره من القايمة`);return false}
function pIndex(){if(!PIDX||PIDX.n!==S.products.length)PIDX={n:S.products.length,l:S.products.map(p=>({p,n:norm(p.name),t:tight(p.name)}))};return PIDX.l}
function matchProduct(q,strict){
  const n=norm(q),t=n.replace(/\s/g,'');if(t.length<2)return null;
  const al=(S.alias||{})[t];if(al&&prod(al))return {p:prod(al),how:tight(prod(al).name)===t?'exact':'alias'};
  const L=pIndex();
  const e=L.find(x=>x.n===n||x.t===t);if(e)return {p:e.p,how:'exact'};
  const c=L.filter(x=>(t.length>=4&&x.t.includes(t)&&t.length/x.t.length>=.5)||(x.t.length>=5&&t.includes(x.t)&&x.t.length/t.length>=.6));
  if(c.length===1)return {p:c[0].p,how:t.length/c[0].t.length>=.8?'exact':'fuzzy'};
  if(c.length>1){c.sort((a,b)=>(b.t.startsWith(t)-a.t.startsWith(t))||(Math.abs(a.t.length-t.length)-Math.abs(b.t.length-t.length)));return {p:c[0].p,how:'fuzzy'}}
  let best=null,bs=0;L.forEach(x=>{const d=dice(t,x.t);if(d>bs){bs=d;best=x}});
  if(best&&bs>=(strict?.8:.78))return {p:best.p,how:'fuzzy'};
  return null;
}
function learn(raw,pid){const k=tight(cleanItemText(raw).name);if(k.length>=2&&S.alias[k]!==pid){S.alias[k]=pid;PIDX=null;sb.from('aliases').upsert({key:k,product_id:pid}).then(()=>{})}}
const HEAD=new Set(['المنتج','المنتجات','الصنف','الاصناف','الكميه','الكميات','السعر','الاسعار','الاوردر','اوردر','order','طلب','الطلب','العدد','الاجمالي','تفاصيل','السلام','عليكم','عايز','محتاج','لو','سمحت','من','فضلك','ازيك','صباح','مساء','الخير','النور','شكرا','تمام']);
const CITIES=['شرم الشيخ','الغردقه','القاهره','الجيزه','الاسكندريه','اسكندريه','المنصوره','طنطا','الزقازيق','اسيوط','سوهاج','قنا','الاقصر','اسوان','بورسعيد','السويس','الاسماعيليه','دمياط','المنيا','بني سويف','الفيوم','كفر الشيخ','شبين الكوم','بنها','دمنهور','مرسي مطروح','مطروح','العريش','اكتوبر','6 اكتوبر','الشيخ زايد','مدينه نصر','المعادي','حلوان','التجمع','العبور','الشروق','العاشر من رمضان','المحله','المحله الكبري','ميت غمر','دهب','نويبع','سفاجا','القصير','مرسي علم','الوادي الجديد','البحر الاحمر','جنوب سيناء','الشرقيه','الدقهليه','الغربيه','المنوفيه','القليوبيه','البحيره','ملوي','ادفو','كوم امبو','نجع حمادي','قويسنا','شبرا','الهرم','فيصل','المهندسين','الدقي','العجوزه','مصر الجديده','عين شمس','المرج','السلام','الزيتون','حدائق القبه','المطريه','النزهه','الرحاب','مدينتي','بدر','العين السخنه','راس سدر','الطور','كفر الدوار','رشيد','ادكو','ابو حمص','سيدي سالم','دسوق','بيلا','فوه','زفتي','السنطه','كفر الزيات','المنزله','طلخا','السنبلاوين','بلقاس','اجا','فاقوس','ابو كبير','منيا القمح','بلبيس','ههيا','الحسينيه','قليوب','شبرا الخيمه','طوخ','القناطر','الخانكه'].map(c=>norm(c)).sort((a,b)=>b.length-a.length);
function cleanItemText(raw){
  let s=AR(raw).replace(/[‎‏]/g,'').trim();let qty=null,price=null,lead=null;
  s=s.replace(/^[\s•●▪◦✓✔️*]+/,'');
  s=s.replace(/^(\d{1,4})\s*(?:[-–—.)×xX*:]|\s(?=\D))\s*/,(m,a)=>{lead=+a;return ''});
  s=s.replace(/(?:[x×*]\s*(\d+))|(?:(\d+)\s*[x×*])/i,(m,a,b)=>{qty=+(a||b);return ' '});
  s=s.replace(/(?:عدد|كميه|كمية|الكمية|الكميه)\s*[:=]?\s*(\d+)/,(m,a)=>{qty=+a;return ' '});
  s=s.replace(/(\d+)\s*(?:قطعه|قطعة|قطع|حبه|حبة|حبات|علبه|علبة|pcs|pc)(?=\s|$)/i,(m,a)=>{qty=+a;return ' '});
  s=s.replace(/(?:^|\s)(?:بسعر|السعر|سعر|ب)ـ*\s*[:=]?\s*(\d{2,5})/,(m,a)=>{price=+a;return ' '});
  s=s.replace(/(\d{2,5})\s*(?:ج\.?م|جنيه|جنية|جم|ج|le|egp|l\.e)(?=[\s.]|$)/i,(m,a)=>{price=+a;return ' '});
  if(lead!=null){if(qty==null)qty=lead}
  s=s.replace(/[=:]/g,' ').replace(/\s+/g,' ').trim();
  return {name:s,qty,price};
}
function parseOrder(txt){
  const R={name:'',phone:'',phone2:'',addr:'',ship:null,lines:[]};
  const phones=[];const addAddr=v=>{v=v.trim();if(v)R.addr=R.addr?R.addr+'، '+v:v};
  let lines=AR(txt).split(/\r?\n/).map(l=>l.replace(/[‎‏]/g,'').trim()).filter(Boolean);
  lines=lines.flatMap(l=>{if(/^(الاسم|اسم|العنوان|عنوان|name|address)/.test(norm(l)))return [l];const parts=l.split(/\s*[،,+؛;]\s*|\s+و(?=\s*\d)/).map(x=>x.trim()).filter(Boolean);
    if(parts.length<2)return [l];const ok=parts.filter(x=>/\d/.test(x)&&matchProduct(cleanItemText(x).name.replace(/(^|\s)\d+(?=\s|$)/g,' '),false));return ok.length>=2&&ok.length>=parts.length-1?parts:[l]});
  const after=l=>l.includes(':')||l.includes('：')?l.replace(/^[^:：]*[:：]\s*/,'').trim():l.replace(/^\S+\s*/,'').trim();
  for(const raw of lines){
    const l=raw.replace(/^[\s•●▪◦✓✔️]+/,'').trim();
    if(!/[\p{L}\d]/u.test(l))continue;
    const n=norm(l);
    const flat=l.replace(/[\s\-.]/g,'').replace(/^\+?20(?=1)/,'0');
    const ph=flat.match(/(?:\+?20)?01[0125]\d{8}/g);
    let rest=l;
    if(ph){ph.forEach(x=>{x=x.replace(/^\+?20/,'');if(!phones.includes(x))phones.push(x)});
      rest=l.replace(/(?:\+?20)?0\s*1[0125](?:[\s\-.]*\d){8}/g,' ').replace(/(رقم|موبايل|تليفون|تلفون|هاتف|واتس|واتساب|phone|mobile|اضافي|إضافي|تاني|ثاني|التليفون|الموبايل|الرقم|[:\/،,\-])/gi,' ').trim();
      if(norm(rest).replace(/\s/g,'').length<2)continue}
    const rn=norm(rest);
    if(rn.split(' ').every(w=>HEAD.has(w)))continue;
    if(/^(الاسم|اسم العميل|اسم|name|العميل|المستلم)(\s|$)/.test(rn)){R.name=after(rest);continue}
    if(/^(العنوان|عنوان|address|المحافظه|المنطقه)(\s|$)/.test(rn)){addAddr(after(rest));continue}
    if(/^(شحن|الشحن|مصاريف الشحن|التوصيل|توصيل|مصاريف التوصيل|delivery|shipping)(\s|$)/.test(rn)){const m=rn.match(/\d+/);R.ship=m?+m[0]:0;continue}
    if(/^(الاجمالي|المجموع|الحساب|total|الكل|اجمالي)(\s|$)/.test(rn))continue;
    if(/(^|\s)(شارع|ش|عماره|محافظه|مدينه|برج|الدور|دور|شقه|بجوار|امام|خلف|منطقه|حي|قريه|مركز|ميدان|كمبوند|بلوك|طريق|عزبه|نجع)(\s|$)/.test(rn)&&!matchProduct(rn.replace(/\d+/g,' '),true)){addAddr(rest);continue}
    const it=cleanItemText(rest);
    const hasNum=it.qty!=null||it.price!=null||/\d/.test(rest);
    let m=null;
    if(it.name){const toks=it.name.split(' ');const nums=toks.filter(x=>/^\d+$/.test(x));const words=toks.filter(x=>!/^\d+$/.test(x)).join(' ');
      const full=pIndex().find(x=>x.n===norm(it.name));
      m=full?{p:full.p,how:'exact'}:words?matchProduct(words,!hasNum):null;
      const inName=m?norm(m.p.name).split(' '):[];
      nums.filter(x=>!inName.includes(x)).forEach(x=>{const v=+x;if(v>=100&&it.price==null)it.price=v;else if(it.qty==null&&v>0&&v<100)it.qty=v});
      if(!m&&words)it.name=words;
    }
    if(m||hasNum){
      if(!it.name)continue;
      const line={pid:null,raw:it.name,qty:it.qty||1,price:it.price,auto:it.price==null,how:'none',sugg:[]};
      if(m){line.pid=m.p.id;line.how=m.how;if(m.how==='fuzzy')line.sugg=suggest(it.name).filter(x=>x!==m.p.id)}else line.sugg=suggest(it.name);
      const ex=line.pid&&R.lines.find(x=>x.pid===line.pid);
      if(ex){ex.qty+=line.qty}else R.lines.push(line);
      continue;
    }
    // text-only line: name and/or city
    const city=CITIES.find(cn=>rn===cn||rn.endsWith(' '+cn)||rn.includes(' '+cn+' '));
    if(city){
      const idx=rn.indexOf(city);const before=rn.slice(0,idx).trim();
      if(before&&!R.name){const w=before.split(' ').length;R.name=rest.split(/\s+/).slice(0,w).join(' ');addAddr(rest.split(/\s+/).slice(w).join(' '))}
      else addAddr(rest);
      continue;
    }
    if(!R.name){R.name=rest;continue}
    addAddr(rest);
  }
  R.phone=phones[0]||'';R.phone2=phones[1]||'';
  return R;
}
function applyParsed(txt){
  const R=parseOrder(txt);
  if(R.name)D.cust.name=R.name;if(R.phone)D.cust.phone=R.phone;if(R.phone2)D.cust.phone2=R.phone2;if(R.addr)D.cust.addr=R.addr;
  if(R.ship!=null)D.ship=R.ship;
  linkCust('parse');
  R.lines.forEach(l=>{if(l.pid&&l.auto)l.price=autoPrice(l.pid).price});
  R.lines.forEach(l=>{const ex=l.pid&&D.lines.find(x=>x.pid===l.pid);if(ex)ex.qty=+ex.qty+l.qty;else D.lines.push(l)});
  D.paste=false;D.pasteText='';
  const nb=R.lines.filter(l=>!l.pid).length,nf=R.lines.filter(l=>l.how==='fuzzy').length;
  render();
  toast(`اتقرا ${R.lines.length} صنف`+(nb?` · ${nb} مش في القايمة`:'')+(nf?` · ${nf} محتاج تتأكد منه`:''));
}
