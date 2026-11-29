
-- Extended V6 staging services. Existing short1 is retained; official register is separate pending migration.
create table public.v6_grade_templates(
 id uuid primary key default gen_random_uuid(), school_id uuid not null references public.v6_schools(id),
 title text not null check(length(title) between 1 and 120), academic_year text not null check(academic_year ~ '^[0-9]{4}/[0-9]{4}$'),
 subject text not null check(length(subject) between 1 and 80), grade integer not null check(grade between 1 and 12),
 term integer not null check(term in (1,2)), version integer not null check(version>0), weights jsonb not null,
 actor uuid not null references auth.users(id), created_at timestamptz not null default now(),
 unique(school_id,academic_year,subject,grade,term,version),unique(school_id,id));
create table public.v6_register(
 id uuid primary key default gen_random_uuid(),school_id uuid not null,student_id uuid not null,template_id uuid not null,
 marks jsonb not null, coursework numeric not null check(coursework between 0 and 60),
 final numeric not null check(final between 0 and 40), diagnostic numeric check(diagnostic between 0 and 10),
 participation numeric check(participation between 0 and 40),
 total numeric generated always as (coursework+final) stored,
 indicator numeric generated always as (participation/2) stored,
 status text not null default 'draft' check(status in ('draft','approved')),
 actor uuid not null references auth.users(id),approved_by uuid references auth.users(id),
 revision integer not null default 1, updated_at timestamptz not null default now(),
 unique(student_id,template_id),
 foreign key(school_id,student_id) references public.v6_students(school_id,id),
 foreign key(school_id,template_id) references public.v6_grade_templates(school_id,id),
 check((status='draft' and approved_by is null) or (status='approved' and approved_by is not null)));
create table public.v6_questions(
 id uuid primary key default gen_random_uuid(),school_id uuid not null references public.v6_schools(id),
 grade integer not null check(grade between 1 and 12),subject text not null check(length(subject) between 1 and 80),
 unit text not null check(length(unit) between 1 and 120),prompt text not null check(length(prompt) between 1 and 2000),
 answer text not null check(length(answer) between 1 and 1000),
 visibility text not null check(visibility in ('private','school')),status text not null default 'draft' check(status in ('draft','approved')),
 actor uuid not null references auth.users(id),created_at timestamptz not null default now());
create table public.v6_attendance(
 id uuid primary key default gen_random_uuid(),school_id uuid not null references public.v6_schools(id),lesson_id uuid not null references public.v6_lessons(id),
 student_id uuid not null, state text not null check(state in ('present','absent','late','excused')),
 actor uuid not null references auth.users(id),updated_at timestamptz not null default now(),
 unique(lesson_id,student_id),foreign key(school_id,student_id) references public.v6_students(school_id,id));
create table public.v6_interface_versions(
 id uuid primary key default gen_random_uuid(),school_id uuid not null references public.v6_schools(id),
 headline text not null check(length(headline) between 1 and 160),sections jsonb not null,
 state text not null default 'draft' check(state in ('draft','published','archived')),
 actor uuid not null references auth.users(id),created_at timestamptz not null default now());
create unique index v6_single_live_interface on public.v6_interface_versions(school_id) where state='published';
create index v6_register_school_student on public.v6_register(school_id,student_id);
create index v6_questions_scope on public.v6_questions(school_id,grade,subject);
create index v6_attendance_lesson on public.v6_attendance(lesson_id);
do $$ declare t text; begin
 foreach t in array array['v6_grade_templates','v6_register','v6_questions','v6_attendance','v6_interface_versions'] loop
 execute format('alter table public.%I enable row level security',t);
 execute format('revoke all on public.%I from public,anon,authenticated',t);
 execute format('grant select on public.%I to authenticated',t);
 execute format('grant select,insert,update,delete on public.%I to service_role',t);
 end loop;
end $$;
create policy templates_staff on public.v6_grade_templates for select to authenticated using(exists(select 1 from public.v6_memberships m where m.school_id=v6_grade_templates.school_id and m.user_id=(select auth.uid()) and m.role in ('supervisor','teacher')));
create policy register_scoped on public.v6_register for select to authenticated using(exists(select 1 from public.v6_students s where s.id=v6_register.student_id and s.school_id=v6_register.school_id));
create policy question_scoped on public.v6_questions for select to authenticated using(exists(select 1 from public.v6_memberships m where m.school_id=v6_questions.school_id and m.user_id=(select auth.uid()) and (m.role='supervisor' or (m.role='teacher' and (v6_questions.actor=m.user_id or (visibility='school' and status='approved'))))));
create policy attendance_scoped on public.v6_attendance for select to authenticated using(exists(select 1 from public.v6_lessons l where l.id=v6_attendance.lesson_id and l.school_id=v6_attendance.school_id) and exists(select 1 from public.v6_students s where s.id=v6_attendance.student_id and s.school_id=v6_attendance.school_id));
create policy interface_supervisor on public.v6_interface_versions for select to authenticated using(exists(select 1 from public.v6_memberships m where m.school_id=v6_interface_versions.school_id and m.user_id=(select auth.uid()) and m.role='supervisor'));
create or replace function public.v6_extended_command(p_actor uuid,p_action text,p_school uuid,p_data jsonb)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare sup boolean; teach boolean; row_id uuid; sid uuid; tid uuid; sec text; w jsonb; m jsonb; pair record; cw numeric:=0; fin numeric; ver integer; prev integer; vstate text; l public.v6_lessons%rowtype; v public.v6_interface_versions%rowtype; r public.v6_register%rowtype; n numeric; yr text; subj text; gr integer; tm integer;
begin
 if p_actor is null or p_school is null or p_data is null then raise exception 'INVALID' using errcode='22023';end if;
 select exists(select 1 from public.v6_memberships where school_id=p_school and user_id=p_actor and role='supervisor'),exists(select 1 from public.v6_memberships where school_id=p_school and user_id=p_actor and role='teacher') into sup,teach;
 if not(sup or teach) then raise exception 'FORBIDDEN' using errcode='42501';end if;
 if p_action in ('template_add','register_approve','register_reopen','question_approve','interface_save','interface_publish','interface_restore') and not sup then raise exception 'FORBIDDEN' using errcode='42501';end if;
 if p_action in ('register_save','attendance_save') then
 sid:=(p_data->>'student_id')::uuid;
 select section into sec from public.v6_students where id=sid and school_id=p_school;
 if not found or (not sup and not exists(select 1 from public.v6_assignments a where a.school_id=p_school and a.user_id=p_actor and a.section=sec)) then raise exception 'FORBIDDEN' using errcode='42501';end if;
 end if;
 case p_action
 when 'template_add' then
 w:=p_data->'weights'; yr:=p_data->>'academic_year';subj:=p_data->>'subject';gr:=(p_data->>'grade')::int;tm:=(p_data->>'term')::int;
 if jsonb_typeof(w) is distinct from 'object' or not(w ? 'final') or (w->>'final')::numeric<>40 or (select count(*) from jsonb_each(w)) not between 2 and 15 then raise exception 'INVALID_WEIGHTS' using errcode='22023';end if;
 for pair in select * from jsonb_each(w) loop
 if pair.key !~ '^[a-z][a-z0-9_]{0,31}$' or jsonb_typeof(pair.value)<>'number' or (pair.value::text)::numeric not between 1 and 60 then raise exception 'INVALID_WEIGHTS' using errcode='22023';end if;
 end loop;
 if (select sum(value::text::numeric) from jsonb_each(w) where key<>'final')<>60 then raise exception 'INVALID_TOTAL' using errcode='22023';end if;
 perform 1 from public.v6_schools where id=p_school for update;
 select coalesce(max(version),0)+1 into ver from public.v6_grade_templates where school_id=p_school and academic_year=yr and subject=subj and grade=gr and term=tm;
 insert into public.v6_grade_templates(school_id,title,academic_year,subject,grade,term,version,weights,actor) values(p_school,p_data->>'title',yr,subj,gr,tm,ver,w,p_actor) returning id into row_id;
 when 'register_save' then
 tid:=(p_data->>'template_id')::uuid;
 select weights,grade into w,gr from public.v6_grade_templates where id=tid and school_id=p_school;
 if not found or split_part(sec,'/',1)<>gr::text then raise exception 'FORBIDDEN_TEMPLATE' using errcode='42501';end if;
 m:=p_data->'marks';
 if jsonb_typeof(m) is distinct from 'object' or (select array_agg(key order by key) from jsonb_each(m)) is distinct from (select array_agg(key order by key) from jsonb_each(w)) then raise exception 'INVALID_MARKS' using errcode='22023';end if;
 for pair in select * from jsonb_each(m) loop
 if jsonb_typeof(pair.value)<>'number' then raise exception 'INVALID_MARKS' using errcode='22023';end if;
 n:=pair.value::text::numeric;
 if n<0 or n>(w->>pair.key)::numeric then raise exception 'INVALID_MARKS' using errcode='22023';end if;
 if pair.key='final' then fin:=n;else cw:=cw+n;end if;
 end loop;
 prev:=coalesce((p_data->>'revision')::integer,0);
 perform 1 from public.v6_students where id=sid and school_id=p_school for update;
 select * into r from public.v6_register where student_id=sid and template_id=tid;
 if found then
 if r.status<>'draft' or r.revision<>prev then raise exception 'STALE_OR_APPROVED' using errcode='23505';end if;
 update public.v6_register set marks=m,coursework=cw,final=fin,diagnostic=(p_data->>'diagnostic')::numeric,participation=(p_data->>'participation')::numeric,actor=p_actor,revision=revision+1,updated_at=now() where id=r.id and status='draft' and revision=prev returning id into row_id;
 else
 if prev<>0 then raise exception 'STALE' using errcode='23505';end if;
 insert into public.v6_register(school_id,student_id,template_id,marks,coursework,final,diagnostic,participation,actor) values(p_school,sid,tid,m,cw,fin,(p_data->>'diagnostic')::numeric,(p_data->>'participation')::numeric,p_actor) returning id into row_id;
 end if;
 when 'register_approve' then
 update public.v6_register set status='approved',approved_by=p_actor,revision=revision+1,updated_at=now() where id=(p_data->>'id')::uuid and school_id=p_school and status='draft' and revision=(p_data->>'revision')::int returning id into row_id;
 when 'register_reopen' then
 update public.v6_register set status='draft',approved_by=null,revision=revision+1,updated_at=now() where id=(p_data->>'id')::uuid and school_id=p_school and status='approved' and revision=(p_data->>'revision')::int returning id into row_id;
 when 'question_add' then
 insert into public.v6_questions(school_id,grade,subject,unit,prompt,answer,visibility,actor) values(p_school,(p_data->>'grade')::int,p_data->>'subject',p_data->>'unit',p_data->>'prompt',p_data->>'answer',p_data->>'visibility',p_actor) returning id into row_id;
 when 'question_approve' then
 update public.v6_questions set status='approved' where id=(p_data->>'id')::uuid and school_id=p_school and status='draft' returning id into row_id;
 when 'attendance_save' then
 select * into l from public.v6_lessons where id=(p_data->>'lesson_id')::uuid and school_id=p_school;
 if not found or l.section<>sec or (not sup and l.actor<>p_actor) then raise exception 'FORBIDDEN_LESSON' using errcode='42501';end if;
 insert into public.v6_attendance(school_id,lesson_id,student_id,state,actor) values(p_school,l.id,sid,p_data->>'state',p_actor) on conflict(lesson_id,student_id) do update set state=excluded.state,actor=excluded.actor,updated_at=now() returning id into row_id;
 when 'interface_save' then
 w:=p_data->'sections';
 if jsonb_typeof(w) is distinct from 'array' or jsonb_array_length(w) not between 1 and 8 or exists(select 1 from jsonb_array_elements_text(w) e where e not in ('maths','galaxy','schools','news','honor','library','lessons','initiatives')) or (select count(distinct e) from jsonb_array_elements_text(w) e)<>jsonb_array_length(w) then raise exception 'INVALID_SECTIONS' using errcode='22023';end if;
 insert into public.v6_interface_versions(school_id,headline,sections,actor) values(p_school,p_data->>'headline',w,p_actor) returning id into row_id;
 when 'interface_publish' then
 perform 1 from public.v6_schools where id=p_school for update;
 update public.v6_interface_versions set state='archived' where school_id=p_school and state='published';
 update public.v6_interface_versions set state='published' where school_id=p_school and id=(p_data->>'id')::uuid and state='draft' returning id into row_id;
 when 'interface_restore' then
 select * into v from public.v6_interface_versions where school_id=p_school and id=(p_data->>'id')::uuid and state='archived';
 if not found then raise exception 'FORBIDDEN_VERSION' using errcode='42501';end if;
 insert into public.v6_interface_versions(school_id,headline,sections,actor) values(p_school,v.headline,v.sections,p_actor) returning id into row_id;
 else raise exception 'INVALID_ACTION' using errcode='22023';
 end case;
 if row_id is null then raise exception 'FORBIDDEN_OR_STALE' using errcode='42501';end if;
 insert into public.v6_audit(school_id,actor,action,object_id) values(p_school,p_actor,p_action,row_id);
 return jsonb_build_object('id',row_id);
end $$;
revoke all on function public.v6_extended_command(uuid,text,uuid,jsonb) from public,anon,authenticated;
grant execute on function public.v6_extended_command(uuid,text,uuid,jsonb) to service_role;
