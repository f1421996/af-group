/* ---------- v77: supplier invoice PDF import ---------- */
const PDFJS_V='3.11.174';
function loadScriptOnce(src){return new Promise((ok,no)=>{if(document.querySelector(`script[src="${src}"]`)){ok();return}const s=document.createElement('script');s.src=src;s.onload=()=>ok();s.onerror=()=>no(new Error('مقدرتش أحمّل قارئ الـ PDF، اتأكد من النت'));document.head.appendChild(s)})}
async function loadPdfJs(){if(window.pdfjsLib&&window.pdfjsWorker)return window.pdfjsLib;const b=`https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${PDFJS_V}/`;
  await loadScriptOnce(b+'pdf.min.js');await loadScriptOnce(b+'pdf.worker.min.js');window.pdfjsLib.GlobalWorkerOptions.workerSrc=b+'pdf.worker.min.js';return window.pdfjsLib}
const dg=s=>String(s).replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d));
const isNumTok=s=>/^[\d,.\s]+$/.test(dg(s).replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g,''))&&/\d/.test(dg(s));
const tokN=s=>+dg(s).replace(/[^\d.]/g,'');
async function pdfRows(file){const lib=await loadPdfJs();const doc=await lib.getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false}).promise;return pdfRowsDoc(doc)}
async function pdfRowsDoc(doc){const rows=[];const BIDI=/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g;
  for(let pn=1;pn<=doc.numPages;pn++){const pg=await doc.getPage(pn);const tc=await pg.getTextContent();
    const it=tc.items.map(x=>({s:String(x.str||'').normalize('NFKC').replace(BIDI,'').replace(/[یى]/g,'ي').replace(/ھ/g,'ه').replace(/ک/g,'ك'),l:x.transform[4],w:x.width||0,y:x.transform[5],h:Math.abs(x.transform[3])||x.height||8})).filter(x=>x.s.trim());
    it.sort((a,b)=>b.y-a.y);const grp=[];let cur=null;for(const x of it){if(!cur||Math.abs(cur.y-x.y)>Math.max(2.5,x.h*.35)){cur={y:x.y,items:[]};grp.push(cur)}cur.items.push(x)}
    for(const g of grp){const L=g.items.sort((a,b)=>(b.l+b.w)-(a.l+a.w));const toks=[];let t=null;
      for(const x of L){if(!t){t={s:x.s.trim(),l:x.l,r:x.l+x.w,h:x.h};continue}
        const gap=t.l-(x.l+x.w),h=Math.max(t.h,x.h);
        if(gap>h*1.1){toks.push(t);t={s:x.s.trim(),l:x.l,r:x.l+x.w,h:x.h};continue}
        t.s=(t.s+(gap>h*.12?' ':'')+x.s).replace(/\s+/g,' ').trim();t.l=Math.min(t.l,x.l)}
      if(t)toks.push(t);rows.push(toks.map(z=>({s:z.s,x:(z.l+z.r)/2})))}}
  return rows}
function parseSupPdf(rows){const out={lines:[],no:'',date:'',total:null};let tAfter=null,tBefore=null;
  for(const r of rows){const txt=r.map(x=>x.s).join(' '),nt=norm(txt);
    if(!out.no&&/فاتور/.test(nt)&&!/رصيد|سابق/.test(nt)){const m=txt.match(/\b[A-Za-z]{1,5}-\d{2,}\b/)||txt.match(/فاتور[ةه]\s*(?:رقم)?\s*[:#]?\s*(\d{2,})/);if(m)out.no=(m[1]&&!m[0].includes('-'))?m[1]:m[0]}
    if(!out.date){const m=dg(txt).match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);if(m)out.date=`${m[3]}-${m[2].padStart(2,'0')}-${m[1].padStart(2,'0')}`}
    const allN=()=>(dg(txt).match(/\d[\d,]*(?:\.\d+)?/g)||[]).map(v=>+v.replace(/,/g,''));
    if(/النهايي/.test(nt)){const ns=allN();if(ns.length)tAfter=Math.max(...ns)}
    else if(/الاجمالي/.test(nt)&&!/القطع|الكراتين|الكراتني|سابق|رصيد|المطلوب|الصنف|الكميه|السعر/.test(nt)){const ns=allN();if(ns.length){if(/قبل/.test(nt))tBefore=Math.max(...ns);else if(tAfter==null)tAfter=Math.max(...ns)}}
    if(/اجمالي القطع|رصيد|المطلوب|المتبقي|سابق/.test(nt))continue;
    const nums=r.map((x,i)=>({i,v:isNumTok(x.s)?tokN(x.s):null})).filter(x=>x.v!=null);if(nums.length<3)continue;
    let best=null;
    for(let p=0;p<nums.length;p++)for(let q2=p+1;q2<nums.length;q2++){const A=nums[p],B=nums[q2];if(!(A.v>0&&B.v>0))continue;const pr=A.v*B.v;
      for(const C of nums){if(C===A||C===B||!(C.v>0))continue;if(Math.abs(pr-C.v)>Math.max(.6,C.v*.002))continue;
        const one=(A.v===1||B.v===1)?1:0,sc=[C.v,-one];if(!best||sc[0]>best.sc[0]+1e-9||(Math.abs(sc[0]-best.sc[0])<1e-9&&sc[1]>best.sc[1]))best={A,B,C,sc}}}
    if(!best)continue;
    const qn=best.A,pn=best.B;
    const txts=r.map((x,i)=>({i,s:x.s})).filter(x=>!isNumTok(x.s)&&/[؀-ۿA-Za-z]{2,}/.test(x.s));if(!txts.length)continue;
    const name=txts.sort((x,y)=>y.s.replace(/[^؀-ۿA-Za-z]/g,'').length-x.s.replace(/[^؀-ۿA-Za-z]/g,'').length)[0].s.replace(/\s+/g,' ').trim();
    if(name.length<2)continue;out.lines.push({raw:name,qty:qn.v,price:pn.v,total:best.C.v})}
  out.total=tAfter!=null?tAfter:tBefore;return out}
function siMatch(raw){const k=tight(raw);const a=(S.supAlias||{})[k];
  if(a){if(a.product_id){const p=prod(a.product_id);if(p&&!p.hidden)return {p,how:'alias'}}if(a.material_id){const m=(S.materials||[]).find(z=>z.id===a.material_id);if(m)return {m,how:'alias'}}}
  const e=S.products.find(p=>tight(p.name)===k);if(e)return {p:e,how:'exact'};
  const mm=siMats().find(m=>tight(m.name)===k||tight(m.name)===tight('زيت '+raw));if(mm)return {m:mm,how:'exact'};
  const f=matchProduct(raw,false);if(f&&!f.p.hidden)return {p:f.p,how:f.how==='exact'?'exact':'fuzzy'};
  return null}
async function siImportPdf(f){let P;try{spin(true);const rows=await pdfRows(f);P=parseSupPdf(rows)}catch(e){console.error(e);toast('مقدرتش أقرا الـ PDF: '+(e.message||e));return}finally{spin(false)}
  if(!P.lines.length){toast('مالقيتش سطور أصناف في الـ PDF ده. دخّلها يدوي');return}
  SI.lines=P.lines.map(l=>{const mt=siMatch(l.raw);return {name:mt?.p?'فارغ '+mt.p.name:mt?.m?mt.m.name:l.raw,qty:String(l.qty),unit:mt?.m?'kg':'pc',price:String(l.price),raw:l.raw,how:mt?mt.how:'none'}});
  if(P.no)SI.no=P.no;if(P.date)SI.date=P.date;
  if(!SI.sup&&/^AF-/i.test(P.no)){const s=(S.suppliers||[]).find(x=>x.active&&/الفارس/.test(x.name));if(s)SI.sup=s.id}
  const sum=r2(P.lines.reduce((a,l)=>a+l.qty*l.price,0));
  SI.pdf={n:P.lines.length,pcs:P.lines.reduce((a,l)=>a+l.qty,0),sum,total:P.total,bad:SI.lines.filter(l=>!siMat(l.name)&&!siProd(l.name)).length,mis:SI.lines.filter(l=>l.how==='fuzzy').length};
  SI._arm='';siDraw();toast(`اتقرا ${P.lines.length} سطر${P.no?' · فاتورة '+P.no:''}`)}