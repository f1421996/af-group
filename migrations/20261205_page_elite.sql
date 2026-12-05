-- New sales page ELITE PE. Data only: one row in pages (no schema change).
insert into pages(id,name,short,prefix,next_no,profit_pct,has_page_profit)
select 'el','ELITE PE','إليت','EL-',1001,0,false where not exists(select 1 from pages where id='el');
