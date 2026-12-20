-- V130: current presence and usage time, service-role-only.
create table public.afaq_presence_tabs (
 tab_hash text primary key check (length(tab_hash)=64),
 browser_hash text not null check (length(browser_hash)=64),
 actor_hash text not null check (length(actor_hash)=64),
 role text not null,
 display_name text not null,
 class_name text,
 last_seen timestamptz not null default now()
);
create index afaq_presence_tabs_last_seen on public.afaq_presence_tabs(last_seen);
create index afaq_presence_tabs_browser on public.afaq_presence_tabs(browser_hash,last_seen);
create table public.afaq_presence_daily (
 actor_hash text not null check (length(actor_hash)=64),
 day date not null,
 role text not null,
 display_name text not null,
 class_name text,
 seconds bigint not null default 0 check(seconds>=0),
 first_seen timestamptz not null,
 last_seen timestamptz not null,
 current_since timestamptz not null,
 primary key(actor_hash,day)
);
create index afaq_presence_daily_day on public.afaq_presence_daily(day,actor_hash);
alter table public.afaq_presence_tabs enable row level security;
alter table public.afaq_presence_daily enable row level security;
revoke all on public.afaq_presence_tabs,public.afaq_presence_daily from public,anon,authenticated;
grant select,insert,update,delete on public.afaq_presence_tabs,public.afaq_presence_daily to service_role;
create function public.afaq_presence_tick_v130(p_tab text,p_browser text,p_actor text,p_role text,p_name text,p_class text)
returns void language plpgsql security invoker set search_path='' as $$
declare n timestamptz:=clock_timestamp(); d date:=(n at time zone 'Asia/Muscat')::date;
begin
 if p_role not in ('guest','student','parent','teacher','supervisor','supervisor_assistant','director','deputy','it_viewer','demo','jana') then raise exception 'invalid presence role'; end if;
 insert into public.afaq_presence_tabs(tab_hash,browser_hash,actor_hash,role,display_name,class_name,last_seen)
 values(p_tab,p_browser,p_actor,p_role,left(p_name,160),left(p_class,80),n)
 on conflict(tab_hash) do update set browser_hash=excluded.browser_hash,actor_hash=excluded.actor_hash,role=excluded.role,display_name=excluded.display_name,class_name=excluded.class_name,last_seen=excluded.last_seen
 where afaq_presence_tabs.last_seen<=excluded.last_seen;
 -- Multiple guest tabs in a browser with an active signed-in tab do not accrue separate guest time.
 if not (p_role='guest' and exists(select 1 from public.afaq_presence_tabs t where t.browser_hash=p_browser and t.role<>'guest' and t.last_seen>n-interval '100 seconds')) then
 insert into public.afaq_presence_daily(actor_hash,day,role,display_name,class_name,seconds,first_seen,last_seen,current_since)
 values(p_actor,d,p_role,left(p_name,160),left(p_class,80),0,n,n,n)
 on conflict(actor_hash,day) do update set
 role=excluded.role,display_name=excluded.display_name,class_name=excluded.class_name,
 seconds=afaq_presence_daily.seconds+case when excluded.last_seen-afaq_presence_daily.last_seen between interval '0 seconds' and interval '100 seconds' then least(45,greatest(0,floor(extract(epoch from excluded.last_seen-afaq_presence_daily.last_seen))))::bigint else 0 end,
 current_since=case when excluded.last_seen-afaq_presence_daily.last_seen>interval '100 seconds' then excluded.last_seen else afaq_presence_daily.current_since end,
 last_seen=excluded.last_seen
 where afaq_presence_daily.last_seen<=excluded.last_seen;
 end if;
 -- Presence is ephemeral; only daily totals are retained for reporting.
 delete from public.afaq_presence_tabs where last_seen<n-interval '5 minutes';
end;
$$;
revoke all on function public.afaq_presence_tick_v130(text,text,text,text,text,text) from public,anon,authenticated;
grant execute on function public.afaq_presence_tick_v130(text,text,text,text,text,text) to service_role;

create function public.afaq_presence_snapshot_v130(p_details boolean default false,p_period text default 'today')
returns jsonb language plpgsql security invoker set search_path='' as $$
declare n timestamptz:=clock_timestamp(); d date:=(n at time zone 'Asia/Muscat')::date; start_day date; result jsonb; roster jsonb; ranking jsonb; rank_count bigint;
begin
 start_day:=case p_period when 'all' then date '2000-01-01' when 'week' then d-6 else d end;
 with current_tabs as (select * from public.afaq_presence_tabs where last_seen>n-interval '100 seconds'),
 active as (select distinct on(t.actor_hash) t.* from current_tabs t
 where t.role<>'guest' or not exists(select 1 from current_tabs a where a.browser_hash=t.browser_hash and a.role<>'guest')
 order by t.actor_hash,t.last_seen desc)
 select jsonb_build_object('total',count(*),'registered',count(*) filter(where role<>'guest'),'guests',count(*) filter(where role='guest'),'server_time',n) into result from active;
 if not p_details then return result; end if;
 with current_tabs as (select * from public.afaq_presence_tabs where last_seen>n-interval '100 seconds'),
 active as (select distinct on(t.actor_hash) t.* from current_tabs t
 where t.role<>'guest' or not exists(select 1 from current_tabs a where a.browser_hash=t.browser_hash and a.role<>'guest')
 order by t.actor_hash,t.last_seen desc),
 rows as (select a.display_name,a.role,a.class_name,a.last_seen,
 greatest(0,extract(epoch from (a.last_seen-coalesce(s.current_since,a.last_seen))))::bigint as session_seconds,
 coalesce(s.seconds,0) as today_seconds
 from active a left join public.afaq_presence_daily s on s.actor_hash=a.actor_hash and s.day=d
 order by session_seconds desc,a.last_seen desc limit 500)
 select coalesce(jsonb_agg(to_jsonb(rows)),'[]'::jsonb) into roster from rows;
 with rollup as (select actor_hash,sum(seconds)::bigint seconds,max(last_seen) last_seen,min(first_seen) first_seen from public.afaq_presence_daily where day>=start_day and day<=d group by actor_hash),
 latest as (select distinct on(actor_hash) actor_hash,display_name,role,class_name from public.afaq_presence_daily where day>=start_day and day<=d order by actor_hash,day desc,last_seen desc),
 ranked as (select l.display_name,l.role,l.class_name,r.seconds,r.last_seen,r.first_seen,
 row_number() over(order by r.seconds desc,r.last_seen desc,r.actor_hash) as rank from rollup r join latest l using(actor_hash)),
 top_rows as (select * from ranked order by rank limit 500)
 select (select count(*) from ranked),coalesce(jsonb_agg(to_jsonb(top_rows) order by rank),'[]'::jsonb) into rank_count,ranking from top_rows;
 return result||jsonb_build_object('roster',roster,'ranking',ranking,'rank_count',rank_count,'period',p_period,'day',d);
end;
$$;
revoke all on function public.afaq_presence_snapshot_v130(boolean,text) from public,anon,authenticated;
grant execute on function public.afaq_presence_snapshot_v130(boolean,text) to service_role;
