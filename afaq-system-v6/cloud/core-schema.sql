-- V6 isolated staging only. No production records.
create table public.v6_schools (
 id uuid primary key default gen_random_uuid(),
 code text not null unique,
 name text not null,
 country text not null default 'OM'
);
create table public.v6_memberships (
 school_id uuid not null references public.v6_schools(id),
 user_id uuid not null references auth.users(id) on delete cascade,
 role text not null check(role in ('supervisor','teacher','student','guardian')),
 primary key(school_id,user_id,role)
);
create table public.v6_students (
 id uuid primary key default gen_random_uuid(),
 school_id uuid not null references public.v6_schools(id),
 display_name text not null,
 section text not null,
 short1 integer check(short1 between 0 and 10),
 unique(school_id,id)
);
create table public.v6_assignments (
 school_id uuid not null references public.v6_schools(id),
 user_id uuid not null references auth.users(id) on delete cascade,
 section text not null,
 primary key(school_id,user_id,section)
);
create table public.v6_events (
 id uuid primary key default gen_random_uuid(),
 school_id uuid not null,
 student_id uuid not null,
 actor uuid not null references auth.users(id),
 kind text not null check(kind in ('plus','minus')),
 points integer not null check(points between 1 and 20),
 reason text not null check(length(reason) between 1 and 120),
 request_id uuid not null,
 created_at timestamptz not null default now(),
 unique(actor,request_id),
 foreign key(school_id,student_id) references public.v6_students(school_id,id)
);
create table public.v6_awards (
 id uuid primary key default gen_random_uuid(),
 school_id uuid not null,
 student_id uuid not null,
 activity text not null check(activity in ('short1','plus')),
 threshold integer not null check(threshold>0),
 status text not null default 'pending' check(status in ('pending','approved')),
 created_by uuid not null references auth.users(id),
 approved_by uuid references auth.users(id),
 created_at timestamptz not null default now(),
 check((status='pending' and approved_by is null) or (status='approved' and approved_by is not null)),
 unique(school_id,student_id,activity,threshold),
 foreign key(school_id,student_id) references public.v6_students(school_id,id)
);
create table public.v6_news (
 id uuid primary key default gen_random_uuid(),
 school_id uuid not null references public.v6_schools(id),
 title text not null check(length(title) between 1 and 120),
 body text not null check(length(body) between 1 and 1000),
 status text not null default 'draft' check(status in ('draft','published')),
 actor uuid not null references auth.users(id),
 created_at timestamptz not null default now()
);
create table public.v6_lessons (
 id uuid primary key default gen_random_uuid(),
 school_id uuid not null references public.v6_schools(id),
 actor uuid not null references auth.users(id),
 section text not null,
 title text not null check(length(title) between 1 and 160),
 created_at timestamptz not null default now()
);
create table public.v6_audit (
 id uuid primary key default gen_random_uuid(),
 school_id uuid not null references public.v6_schools(id),
 actor uuid not null references auth.users(id),
 action text not null,
 object_id uuid not null,
 created_at timestamptz not null default now()
);
create index v6_memberships_user_idx on public.v6_memberships(user_id,school_id);
create index v6_students_scope_idx on public.v6_students(school_id,section);
create index v6_events_student_idx on public.v6_events(school_id,student_id);
create index v6_assignments_user_idx on public.v6_assignments(user_id,school_id,section);
do $$
declare n text;
begin
 foreach n in array array['schools','memberships','students','assignments','events','awards','news','lessons','audit'] loop
  execute format('alter table public.v6_%I enable row level security',n);
  execute format('revoke all on public.v6_%I from public, anon, authenticated',n);
  execute format('grant select on public.v6_%I to authenticated',n);
  execute format('grant select,insert,update,delete on public.v6_%I to service_role',n);
 end loop;
end $$;
create policy v6_member_self on public.v6_memberships for select to authenticated
 using (user_id=(select auth.uid()));
create policy v6_assignment_self on public.v6_assignments for select to authenticated
 using (user_id=(select auth.uid()));
create policy v6_school_member on public.v6_schools for select to authenticated
 using (exists(select 1 from public.v6_memberships m where m.school_id=v6_schools.id and m.user_id=(select auth.uid())));
create policy v6_student_staff on public.v6_students for select to authenticated
 using (exists(select 1 from public.v6_memberships m where m.school_id=v6_students.school_id and m.user_id=(select auth.uid()) and (m.role='supervisor' or (m.role='teacher' and exists(select 1 from public.v6_assignments a where a.school_id=v6_students.school_id and a.user_id=m.user_id and a.section=v6_students.section)))));
create policy v6_event_staff on public.v6_events for select to authenticated
 using (exists(select 1 from public.v6_students s where s.id=v6_events.student_id and s.school_id=v6_events.school_id));
create policy v6_award_staff on public.v6_awards for select to authenticated
 using (exists(select 1 from public.v6_students s where s.id=v6_awards.student_id and s.school_id=v6_awards.school_id));
create policy v6_news_staff on public.v6_news for select to authenticated
 using (exists(select 1 from public.v6_memberships m where m.school_id=v6_news.school_id and m.user_id=(select auth.uid()) and m.role in ('supervisor','teacher')));
create policy v6_lesson_staff on public.v6_lessons for select to authenticated
 using (exists(select 1 from public.v6_memberships m where m.school_id=v6_lessons.school_id and m.user_id=(select auth.uid()) and (m.role='supervisor' or (m.role='teacher' and v6_lessons.actor=m.user_id and exists(select 1 from public.v6_assignments a where a.school_id=v6_lessons.school_id and a.user_id=m.user_id and a.section=v6_lessons.section)))));
create policy v6_audit_supervisor on public.v6_audit for select to authenticated
 using (exists(select 1 from public.v6_memberships m where m.school_id=v6_audit.school_id and m.user_id=(select auth.uid()) and m.role='supervisor'));
insert into public.v6_schools(code,name) values ('DEMO-A','مدرسة الاختبار أ'),('DEMO-B','مدرسة الاختبار ب');
insert into public.v6_students(school_id,display_name,section,short1)
select s.id,v.name,v.section,v.score from public.v6_schools s join (values
 ('DEMO-A','طالب تجريبي ١','6/4',10),('DEMO-A','طالب تجريبي ٢','6/4',9),
 ('DEMO-A','طالب تجريبي ٣','6/4',7),('DEMO-A','طالب تجريبي ٤','6/4',10),
 ('DEMO-A','طالب تجريبي ٥','6/5',10),('DEMO-B','طالب المدرسة ب','6/4',10)
) v(code,name,section,score) on s.code=v.code;
