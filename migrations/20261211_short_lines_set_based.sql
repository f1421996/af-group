-- short_lines(): same result, computed in one set-based query instead of calling line_short_parts() once per open line.
-- The worker screens poll this; the per-line loop cost ~0.4s per call. Logic is unchanged (see line_short_parts):
--   skip a from-ready line that ready stock covers; empties: shelf = stock + reserved (tracked products) or the
--   recipe's empty material; oil: stock vs qty * grams; a line is returned only when something is short.
create or replace function public.short_lines()
returns jsonb language sql stable security definer set search_path to 'public' as $function$
with ln as (
  select l.id, l.qty, l.grams, l.from_ready, l.product_id, coalesce(p.stock_of, p.id) mid, p.track trk
  from invoice_lines l join invoices i on i.id = l.invoice_id left join products p on p.id = l.product_id
  where l.active and l.done_at is null and l.product_id is not null
    and i.deleted_at is null and i.fulfilled_at is null and i.cancelled_by is null),
-- empty_reserved(mid): open quantity of the product itself plus of every product that draws from its stock
resv as (
  select k, sum(qty) q from (
    select product_id k, qty from ln
    union all
    select p.stock_of, ln.qty from ln join products p on p.id = ln.product_id where p.stock_of is not null) z
  group by k),
c as (
  select ln.id, ln.qty, ln.from_ready,
    (select rs.qty from ready_stock rs where rs.product_id = ln.product_id and rs.grams = coalesce(ln.grams, rc.grams) limit 1) rq,
    case when ln.trk then coalesce(ps.qty, 0) + coalesce(rv.q, 0)
         when rc.empty_id is not null and me.id is not null then coalesce(me.stock, 0) end eh,
    case when ln.trk or rc.empty_id is not null then ln.qty end en,
    case when rc.oil_id is not null and coalesce(ln.grams, rc.grams) is not null and mo.id is not null then coalesce(mo.stock, 0) end oh,
    case when rc.oil_id is not null and coalesce(ln.grams, rc.grams) is not null then ln.qty * coalesce(ln.grams, rc.grams) end onn
  from ln
  left join product_recipe rc on rc.product_id = ln.product_id
  left join product_stock ps on ps.product_id = ln.mid
  left join resv rv on rv.k = ln.mid
  left join materials me on me.id = rc.empty_id
  left join materials mo on mo.id = rc.oil_id)
select case when my_role() is null or my_role() not in ('owner', 'stock', 'maker') then '{}'::jsonb
  else coalesce((
    select jsonb_object_agg(c.id::text, jsonb_strip_nulls(jsonb_build_object(
      'eh', greatest(c.eh, 0), 'en', c.en, 'oh', round(greatest(c.oh, 0)), 'on', round(c.onn),
      'e', coalesce(c.eh < c.en, false), 'o', coalesce(c.oh < c.onn, false))))
    from c
    where not (coalesce(c.from_ready, false) and coalesce(c.rq, 0) >= c.qty)
      and (coalesce(c.eh < c.en, false) or coalesce(c.oh < c.onn, false))), '{}'::jsonb) end
$function$;
