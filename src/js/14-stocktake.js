/* ---------- stocktake ---------- */
let countMode=false;
async function saveCount(){
  const items=Object.entries(CNT).filter(([k,v])=>v.e!=null&&v.e!=='').map(([k,v])=>({product_id:k,counted:+v.e}));
  const oils=Object.entries(CNT).filter(([k,v])=>v.o!=null&&v.o!=='').map(([k,v])=>({p:k,v:+v.o}));
  if(!items.length&&!oils.length){toast('اكتب العدد الفعلي لصنف واحد على الأقل');return}
  const n=items.length?await act(()=>q(sb.rpc('stocktake',{p_items:items}))):0;if(n===false)return;
  if(oils.length){const ok=await act(async()=>{for(const o of oils)await q(sb.rpc('count_oil',{p_product:o.p,p_new:o.v}))});if(!ok)return}
  countMode=false;CNT={};await loadAll();render();toast(`اتحفظ الجرد${n?` · ${n} صنف فوارغ اتظبط`:''}${oils.length?` · ${oils.length} زيت`:''}`);
}

/* ---------- below cost guard ---------- */
async function belowCost(lines){
  if(role==='owner'){return lines.filter(l=>{const p=prod(l.pid);return p&&p.cost!=null&&+l.price<p.cost}).map(l=>l.pid)}
  try{return await q(sb.rpc('below_cost',{p_lines:lines.map(l=>({product_id:l.pid,price:+l.price}))}))||[]}catch(e){return []}
}
