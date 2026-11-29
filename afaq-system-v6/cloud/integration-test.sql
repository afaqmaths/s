begin;
insert into auth.users(id,email) values
('00000000-0000-4000-8000-000000000601','v6-supervisor-a@example.invalid'),
('00000000-0000-4000-8000-000000000602','v6-teacher-a@example.invalid'),
('00000000-0000-4000-8000-000000000603','v6-supervisor-b@example.invalid'),
('00000000-0000-4000-8000-000000000604','v6-student-a@example.invalid');
insert into public.v6_memberships(school_id,user_id,role)
select s.id,v.uid::uuid,v.role from public.v6_schools s join (values
('DEMO-A','00000000-0000-4000-8000-000000000601','supervisor'),
('DEMO-A','00000000-0000-4000-8000-000000000602','teacher'),
('DEMO-B','00000000-0000-4000-8000-000000000603','supervisor'),
('DEMO-A','00000000-0000-4000-8000-000000000604','student')) v(code,uid,role) on s.code=v.code;
insert into public.v6_assignments(school_id,user_id,section) select id,'00000000-0000-4000-8000-000000000602','6/4' from public.v6_schools where code='DEMO-A';
set local role service_role;
do $$
declare
 a uuid; b uuid; s uuid; s_other uuid; s_b uuid; low uuid;
 sup uuid:='00000000-0000-4000-8000-000000000601'; teacher uuid:='00000000-0000-4000-8000-000000000602'; student uuid:='00000000-0000-4000-8000-000000000604';
 rid uuid:=gen_random_uuid(); obj uuid; p jsonb; result jsonb; before_score integer;
begin
 select id into a from public.v6_schools where code='DEMO-A';
 select id into b from public.v6_schools where code='DEMO-B';
 select id,short1 into s,before_score from public.v6_students where school_id=a and section='6/4' and short1=10 limit 1;
 select id into low from public.v6_students where school_id=a and short1=7 limit 1;
 select id into s_other from public.v6_students where school_id=a and section='6/5';
 select id into s_b from public.v6_students where school_id=b limit 1;
 p:=jsonb_build_object('student_id',s,'request_id',rid,'kind','plus','points',1,'reason','اختبار');
 result:=public.v6_command(teacher,'event',a,p);
 if (result->>'duplicate')::boolean then raise exception 'first event duplicate';end if;
 result:=public.v6_command(teacher,'event',a,p);
 if not (result->>'duplicate')::boolean or (select count(*) from public.v6_events where actor=teacher and request_id=rid)<>1 then raise exception 'dedup failed';end if;
 begin perform public.v6_command(teacher,'event',a,p||jsonb_build_object('points',2));raise exception 'conflicting duplicate accepted';exception when unique_violation then null;end;
 if (select short1 from public.v6_students where id=s)<>before_score then raise exception 'points changed score';end if;
 begin perform public.v6_command(teacher,'event',a,p||jsonb_build_object('student_id',s_other,'request_id',gen_random_uuid()));raise exception 'wrong section allowed';exception when insufficient_privilege then null;end;
 begin perform public.v6_command(teacher,'event',b,p||jsonb_build_object('student_id',s_b,'request_id',gen_random_uuid()));raise exception 'wrong school allowed';exception when insufficient_privilege then null;end;
 begin perform public.v6_command(student,'event',a,p);raise exception 'student write allowed';exception when insufficient_privilege then null;end;
 perform public.v6_command(teacher,'score',a,jsonb_build_object('student_id',s,'score',9));
 if (select short1 from public.v6_students where id=s)<>9 then raise exception 'score failed';end if;
 begin perform public.v6_command(teacher,'nominate',a,jsonb_build_object('student_id',low,'activity','short1','threshold',9));raise exception 'ineligible accepted';exception when invalid_parameter_value then null;end;
 obj:=(public.v6_command(teacher,'nominate',a,jsonb_build_object('student_id',s,'activity','short1','threshold',9))->>'id')::uuid;
 begin perform public.v6_command(teacher,'approve',a,jsonb_build_object('id',obj));raise exception 'teacher approval allowed';exception when insufficient_privilege then null;end;
 perform public.v6_command(sup,'approve',a,jsonb_build_object('id',obj));
 if not exists(select 1 from public.v6_awards where id=obj and status='approved' and approved_by=sup) then raise exception 'award failed';end if;
 obj:=(public.v6_command(teacher,'news_add',a,'{"title":"خبر تجريبي","body":"محتوى"}')->>'id')::uuid;
 begin perform public.v6_command(teacher,'news_publish',a,jsonb_build_object('id',obj));raise exception 'teacher published news';exception when insufficient_privilege then null;end;
 perform public.v6_command(sup,'news_publish',a,jsonb_build_object('id',obj));
 if not exists(select 1 from public.v6_news where id=obj and status='published') then raise exception 'news failed';end if;
 obj:=(public.v6_command(teacher,'lesson_add',a,'{"title":"درس تجريبي","section":"6/4"}')->>'id')::uuid;
 if not exists(select 1 from public.v6_lessons where id=obj) then raise exception 'lesson failed';end if;
 begin perform public.v6_command(teacher,'lesson_add',a,'{"title":"درس تجريبي","section":"6/5"}');raise exception 'wrong lesson section';exception when insufficient_privilege then null;end;
 obj:=(public.v6_command(teacher,'resource_add',a,'{"title":"ورقة عمل","body":"مثال","grade":6,"subject":"الرياضيات"}')->>'id')::uuid;
 perform public.v6_command(sup,'resource_publish',a,jsonb_build_object('id',obj));
 if not exists(select 1 from public.v6_resources where id=obj and status='published') then raise exception 'resource failed';end if;
 obj:=(public.v6_command(teacher,'initiative_add',a,'{"title":"نجوم تجريبية","body":"مثال","kind":"competition"}')->>'id')::uuid;
 perform public.v6_command(sup,'initiative_publish',a,jsonb_build_object('id',obj));
 if not exists(select 1 from public.v6_initiatives where id=obj and status='published') then raise exception 'initiative failed';end if;
 begin perform public.v6_command(teacher,'settings_save',a,'{"headline":"عنوان"}');raise exception 'teacher settings allowed';exception when insufficient_privilege then null;end;
 perform public.v6_command(sup,'settings_save',a,'{"headline":"عنوان تجريبي"}');
 if not exists(select 1 from public.v6_home_settings where school_id=a and headline='عنوان تجريبي') then raise exception 'settings failed';end if;
 perform public.v6_command(sup,'student_add',a,'{"name":"طالب اختبار جديد","section":"6/4"}');
 if not exists(select 1 from public.v6_students where school_id=a and display_name='طالب اختبار جديد') then raise exception 'student failed';end if;
 if (select count(*) from public.v6_audit where school_id=a)<>13 then raise exception 'audit count mismatch: %',(select count(*) from public.v6_audit where school_id=a);end if;
end $$;
reset role;
set local role authenticated;
do $$ begin
 perform set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000602',true);
 if has_function_privilege(current_user,'public.v6_command(uuid,text,uuid,jsonb)','EXECUTE') then raise exception 'direct command permitted';end if;
 if (select count(*) from public.v6_resources)<>1 or (select count(*) from public.v6_audit)<>0 or exists(select 1 from public.v6_students where section<>'6/4') then raise exception 'read scope failed';end if;
 perform set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000603',true);
 if (select count(*) from public.v6_resources)<>0 or (select count(*) from public.v6_news)<>0 or (select count(*) from public.v6_events)<>0 then raise exception 'cross school data leak';end if;
end $$;
reset role;
rollback;
select 'PASS: eight centers, dedup, conflict, scope, approval, audit, RLS; test fixtures rolled back' result;