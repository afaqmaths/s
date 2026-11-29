
create table public.v6_resources (
 id uuid primary key default gen_random_uuid(), school_id uuid not null references public.v6_schools(id),
 grade integer not null check(grade between 1 and 12), subject text not null check(length(subject) between 1 and 80),
 title text not null check(length(title) between 1 and 160), body text not null check(length(body) between 1 and 4000),
 status text not null default 'draft' check(status in ('draft','published')), actor uuid not null references auth.users(id),
 created_at timestamptz not null default now()
);
create table public.v6_initiatives (
 id uuid primary key default gen_random_uuid(), school_id uuid not null references public.v6_schools(id),
 kind text not null check(kind in ('initiative','competition','mixer')), title text not null check(length(title) between 1 and 160),
 body text not null check(length(body) between 1 and 2000), status text not null default 'draft' check(status in ('draft','published')),
 actor uuid not null references auth.users(id), created_at timestamptz not null default now()
);
create table public.v6_home_settings (
 school_id uuid primary key references public.v6_schools(id), headline text not null check(length(headline) between 1 and 160),
 actor uuid not null references auth.users(id), updated_at timestamptz not null default now()
);
do $$ declare t text; begin
 foreach t in array array['v6_resources','v6_initiatives','v6_home_settings'] loop
 execute format('alter table public.%I enable row level security',t);
 execute format('revoke all on public.%I from public,anon,authenticated',t);
 execute format('grant select on public.%I to authenticated',t);
 execute format('grant select,insert,update,delete on public.%I to service_role',t);
 execute format('create policy scoped_staff_read on public.%I for select to authenticated using (exists(select 1 from public.v6_memberships m where m.school_id=%I.school_id and m.user_id=(select auth.uid()) and m.role in (''supervisor'',''teacher'')))',t,t);
 end loop;
end $$;
create index v6_resources_school_idx on public.v6_resources(school_id);
create index v6_initiatives_school_idx on public.v6_initiatives(school_id);
create or replace function public.v6_command(p_actor uuid,p_action text,p_school uuid,p_data jsonb)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare
 sup boolean; teach boolean; sid uuid; target uuid; section_name text; rid uuid; old_event public.v6_events%rowtype;
 mode text; val integer; row_id uuid; changed integer;
begin
 if p_actor is null or p_school is null or p_data is null then raise exception 'INVALID' using errcode='22023'; end if;
 select exists(select 1 from public.v6_memberships where school_id=p_school and user_id=p_actor and role='supervisor'),
 exists(select 1 from public.v6_memberships where school_id=p_school and user_id=p_actor and role='teacher') into sup,teach;
 if not(sup or teach) then raise exception 'FORBIDDEN' using errcode='42501'; end if;
 if p_action in ('event','score','nominate') then
  sid:=(p_data->>'student_id')::uuid;
  select s.section into section_name from public.v6_students s where s.school_id=p_school and s.id=sid;
  if not found or (not sup and not exists(select 1 from public.v6_assignments a where a.school_id=p_school and a.user_id=p_actor and a.section=section_name)) then raise exception 'FORBIDDEN' using errcode='42501'; end if;
 end if;
 case p_action
 when 'event' then
  rid:=(p_data->>'request_id')::uuid;
  if rid is null then raise exception 'INVALID' using errcode='22023'; end if;
  insert into public.v6_events(school_id,student_id,actor,kind,points,reason,request_id)
  values(p_school,sid,p_actor,p_data->>'kind',(p_data->>'points')::integer,p_data->>'reason',rid)
  on conflict(actor,request_id) do nothing returning id into row_id;
  if row_id is null then
   select * into old_event from public.v6_events where actor=p_actor and request_id=rid;
   if old_event.school_id<>p_school or old_event.student_id<>sid or old_event.kind is distinct from p_data->>'kind' or old_event.points is distinct from (p_data->>'points')::integer or old_event.reason is distinct from p_data->>'reason' then raise exception 'REQUEST_CONFLICT' using errcode='23505'; end if;
   return jsonb_build_object('id',old_event.id,'duplicate',true);
  end if;
 when 'score' then
  update public.v6_students set short1=(p_data->>'score')::integer where id=sid and school_id=p_school returning id into row_id;
 when 'student_add' then
  if not sup then raise exception 'FORBIDDEN' using errcode='42501'; end if;
  if length(coalesce(p_data->>'name','')) not between 1 and 100 or length(coalesce(p_data->>'section','')) not between 1 and 40 then raise exception 'INVALID' using errcode='22023'; end if;
  insert into public.v6_students(school_id,display_name,section) values(p_school,p_data->>'name',p_data->>'section') returning id into row_id;
 when 'nominate' then
  mode:=p_data->>'activity';val:=(p_data->>'threshold')::integer;
  if mode='short1' then
   if val not between 1 and 10 or not exists(select 1 from public.v6_students where id=sid and short1>=val) then raise exception 'NOT_ELIGIBLE' using errcode='22023'; end if;
  elsif mode='plus' then
   if val not between 1 and 10000 or (select coalesce(sum(points),0) from public.v6_events where school_id=p_school and student_id=sid and kind='plus')<val then raise exception 'NOT_ELIGIBLE' using errcode='22023'; end if;
  else raise exception 'INVALID' using errcode='22023'; end if;
  insert into public.v6_awards(school_id,student_id,activity,threshold,created_by) values(p_school,sid,mode,val,p_actor)
  on conflict(school_id,student_id,activity,threshold) do nothing returning id into row_id;
  if row_id is null then select id into row_id from public.v6_awards where school_id=p_school and student_id=sid and activity=mode and threshold=val;return jsonb_build_object('id',row_id,'duplicate',true); end if;
 when 'approve' then
  if not sup then raise exception 'FORBIDDEN' using errcode='42501';end if;
  update public.v6_awards set status='approved',approved_by=p_actor where id=(p_data->>'id')::uuid and school_id=p_school and status='pending' returning id into row_id;
 when 'news_add' then
  insert into public.v6_news(school_id,title,body,actor) values(p_school,p_data->>'title',p_data->>'body',p_actor) returning id into row_id;
 when 'news_publish' then
  if not sup then raise exception 'FORBIDDEN' using errcode='42501';end if;
  update public.v6_news set status='published' where id=(p_data->>'id')::uuid and school_id=p_school and status='draft' returning id into row_id;
 when 'lesson_add' then
  section_name:=p_data->>'section';
  if length(coalesce(section_name,'')) not between 1 and 40 or (not sup and not exists(select 1 from public.v6_assignments where school_id=p_school and user_id=p_actor and section=section_name)) then raise exception 'FORBIDDEN' using errcode='42501';end if;
  insert into public.v6_lessons(school_id,actor,section,title) values(p_school,p_actor,section_name,p_data->>'title') returning id into row_id;
 when 'resource_add' then
  insert into public.v6_resources(school_id,grade,subject,title,body,actor) values(p_school,(p_data->>'grade')::integer,p_data->>'subject',p_data->>'title',p_data->>'body',p_actor) returning id into row_id;
 when 'resource_publish' then
  if not sup then raise exception 'FORBIDDEN' using errcode='42501';end if;
  update public.v6_resources set status='published' where id=(p_data->>'id')::uuid and school_id=p_school and status='draft' returning id into row_id;
 when 'initiative_add' then
  insert into public.v6_initiatives(school_id,kind,title,body,actor) values(p_school,p_data->>'kind',p_data->>'title',p_data->>'body',p_actor) returning id into row_id;
 when 'initiative_publish' then
  if not sup then raise exception 'FORBIDDEN' using errcode='42501';end if;
  update public.v6_initiatives set status='published' where id=(p_data->>'id')::uuid and school_id=p_school and status='draft' returning id into row_id;
 when 'settings_save' then
  if not sup then raise exception 'FORBIDDEN' using errcode='42501';end if;
  insert into public.v6_home_settings(school_id,headline,actor) values(p_school,p_data->>'headline',p_actor)
  on conflict(school_id) do update set headline=excluded.headline,actor=excluded.actor,updated_at=now() returning school_id into row_id;
 else raise exception 'INVALID_ACTION' using errcode='22023';
 end case;
 if row_id is null then raise exception 'FORBIDDEN_OR_NOT_FOUND' using errcode='42501';end if;
 insert into public.v6_audit(school_id,actor,action,object_id) values(p_school,p_actor,p_action,row_id);
 return jsonb_build_object('id',row_id,'duplicate',false);
end $$;
revoke all on function public.v6_command(uuid,text,uuid,jsonb) from public,anon,authenticated;
grant execute on function public.v6_command(uuid,text,uuid,jsonb) to service_role;
