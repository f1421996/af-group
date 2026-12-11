-- Error log: failures in the app that used to be swallowed silently are recorded here so real bugs can be listed.
-- Additive only. Written through log_client_error() by signed-in users; readable by the owner only.
create table if not exists public.client_errors (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  user_id uuid, user_name text, role text,
  kind text not null, msg text not null, src text, place text, tab text, code text, ver text, ua text, online boolean);
create index if not exists client_errors_at_idx on public.client_errors (at desc);
alter table public.client_errors enable row level security;
drop policy if exists client_errors_owner on public.client_errors;
create policy client_errors_owner on public.client_errors for select to authenticated using ((select my_role()) = 'owner');
revoke all on public.client_errors from anon, authenticated;
grant select on public.client_errors to authenticated;

create or replace function public.log_client_error(p jsonb)
returns void language plpgsql security definer set search_path to 'public' as $function$
declare u uuid := auth.uid(); m text := left(coalesce(p->>'msg', ''), 500);
begin
  if u is null or m = '' then return; end if;
  if (select count(*) from client_errors where user_id = u and at > now() - interval '1 hour') >= 40 then return; end if;
  insert into client_errors (user_id, user_name, role, kind, msg, src, place, tab, code, ver, ua, online)
  values (u, (select name from profiles where id = u), my_role(), left(coalesce(p->>'kind', '?'), 20), m,
    left(p->>'src', 400), left(p->>'where', 60), left(p->>'tab', 30), left(p->>'code', 20), left(p->>'ver', 12), left(p->>'ua', 180),
    case when p ? 'on' then (p->>'on')::boolean end);
  if random() < 0.02 then delete from client_errors where at < now() - interval '45 days'; end if;
exception when others then return;
end $function$;
revoke all on function public.log_client_error(jsonb) from public, anon;
grant execute on function public.log_client_error(jsonb) to authenticated;
