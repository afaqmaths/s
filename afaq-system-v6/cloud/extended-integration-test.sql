begin;
insert into auth.users(id,email) values
('00000000-0000-4000-8000-000000000601','v6-supervisor-a@example.invalid'),
('00000000-0000-4000-8000-000000000602','v6-teacher-a@example.invalid'),
('00000000-0000-4000-8000-000000000603','v6-supervisor-b@example.invalid');
insert into public.v6_memberships(school_id,user_id,role)
select s.id,v.uid::uuid,v.role from public.v6_schools s join (values
('DEMO-A','00000000-0000-4000-8000-000000000601','supervisor'),
('DEMO-A','00000000-0000-4000-8000-000000000602','teacher'),
('DEMO-B','00000000-0000-4000-8000-000000000603','supervisor')) v(code,uid,role) on s.code=v.code;
insert into public.v6_assignments(school_id,user_id,section) select id,'00000000-0000-4000-8000-000000000602','6/4' from public.v6_schools where code='DEMO-A';
set local role service_role;
do $$
declare a uuid; b uuid; s uuid; other uuid; tid uuid; tid2 uuid; rid uuid; qid uuid; q2 uuid; lid uuid; v1 uuid; v2 uuid; v3 uuid; sup uuid:='00000000-0000-4000-8000-000000000601';teacher uuid:='00000000-0000-4000-8000-000000000602'; p jsonb;
begin
 select id into a from public.v6_schools where code='DEMO-A'; select id into b from public.v6_schools where code='DEMO-B';
 select id into s from public.v6_students where school_id=a and section='6/4' limit 1;select id into other from public.v6_students where school_id=a and section='6/5' limit 1;
 p:='{"title":"استمارة الرياضيات","academic_year":"2026/2027","subject":"الرياضيات","grade":6,"term":1,"weights":{"oral":10,"homework":10,"short_questions":10,"short_tests":20,"project":10,"final":40}}';
 tid:=(public.v6_extended_command(sup,'template_add',a,p)->>'id')::uuid;
 tid2:=(public.v6_extended_command(sup,'template_add',a,p||'{"title":"إصدار ثان"}')->>'id')::uuid;
 if (select version from public.v6_grade_templates where id=tid2)<>2 then raise exception 'version failed';end if;
 begin perform public.v6_extended_command(sup,'template_add',a,p||'{"weights":{"oral":10,"final":40}}');raise exception 'invalid weights accepted';exception when invalid_parameter_value then null;end;
 p:=jsonb_build_object('student_id',s,'template_id',tid,'marks','{"oral":8,"homework":9,"short_questions":8,"short_tests":18,"project":10,"final":36}'::jsonb,'diagnostic',7,'participation',32,'revision',0);
 rid:=(public.v6_extended_command(teacher,'register_save',a,p)->>'id')::uuid;
 if not exists(select 1 from public.v6_register where id=rid and coursework=53 and total=89 and indicator=16 and diagnostic=7) then raise exception 'total failed';end if;
 begin perform public.v6_extended_command(teacher,'register_save',a,p);raise exception 'stale accepted';exception when unique_violation then null;end;
 begin perform public.v6_extended_command(teacher,'register_save',a,p||jsonb_build_object('student_id',other));raise exception 'wrong section';exception when insufficient_privilege then null;end;
 begin perform public.v6_extended_command(teacher,'register_approve',a,jsonb_build_object('id',rid,'revision',1));raise exception 'teacher approved';exception when insufficient_privilege then null;end;
 perform public.v6_extended_command(sup,'register_approve',a,jsonb_build_object('id',rid,'revision',1));
 begin perform public.v6_extended_command(teacher,'register_save',a,p||'{"revision":2}');raise exception 'approved edited';exception when unique_violation then null;end;
 perform public.v6_extended_command(sup,'register_reopen',a,jsonb_build_object('id',rid,'revision',2));
 perform public.v6_extended_command(teacher,'register_save',a,p||'{"revision":3}');
 qid:=(public.v6_extended_command(teacher,'question_add',a,'{"grade":6,"subject":"رياضيات","unit":"الأعداد","prompt":"2+2","answer":"4","visibility":"school"}')->>'id')::uuid;
 q2:=(public.v6_extended_command(sup,'question_add',a,'{"grade":6,"subject":"رياضيات","unit":"الأعداد","prompt":"3+3","answer":"6","visibility":"private"}')->>'id')::uuid;
 perform public.v6_extended_command(sup,'question_approve',a,jsonb_build_object('id',qid));
 lid:=(public.v6_command(teacher,'lesson_add',a,'{"title":"درس","section":"6/4"}')->>'id')::uuid;
 perform public.v6_extended_command(teacher,'attendance_save',a,jsonb_build_object('student_id',s,'lesson_id',lid,'state','present'));
 perform public.v6_extended_command(teacher,'attendance_save',a,jsonb_build_object('student_id',s,'lesson_id',lid,'state','late'));
 if (select count(*) from public.v6_attendance where lesson_id=lid)<>1 or not exists(select 1 from public.v6_attendance where lesson_id=lid and state='late') then raise exception 'attendance upsert failed';end if;
 begin perform public.v6_extended_command(teacher,'attendance_save',a,jsonb_build_object('student_id',other,'lesson_id',lid,'state','present'));raise exception 'wrong attendance scope';exception when insufficient_privilege then null;end;
 v1:=(public.v6_extended_command(sup,'interface_save',a,'{"headline":"الأول","sections":["maths","galaxy"]}')->>'id')::uuid;
 perform public.v6_extended_command(sup,'interface_publish',a,jsonb_build_object('id',v1));
 v2:=(public.v6_extended_command(sup,'interface_save',a,'{"headline":"الثاني","sections":["news","maths"]}')->>'id')::uuid;
 perform public.v6_extended_command(sup,'interface_publish',a,jsonb_build_object('id',v2));
 v3:=(public.v6_extended_command(sup,'interface_restore',a,jsonb_build_object('id',v1))->>'id')::uuid;
 perform public.v6_extended_command(sup,'interface_publish',a,jsonb_build_object('id',v3));
 if (select count(*) from public.v6_interface_versions where school_id=a and state='published')<>1 or not exists(select 1 from public.v6_interface_versions where id=v3 and headline='الأول' and state='published') then raise exception 'restore failed';end if;
end $$;
reset role;
set local role authenticated;
do $$ begin
 perform set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000602',true);
 if (select count(*) from public.v6_questions)<>1 or (select count(*) from public.v6_interface_versions)<>0 or (select count(*) from public.v6_register)<>1 then raise exception 'teacher scope failed';end if;
 if has_function_privilege(current_user,'public.v6_extended_command(uuid,text,uuid,jsonb)','EXECUTE') then raise exception 'client RPC access';end if;
 perform set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000603',true);
 if (select count(*) from public.v6_register)<>0 or (select count(*) from public.v6_questions)<>0 or (select count(*) from public.v6_attendance)<>0 then raise exception 'school leak';end if;
end $$;
reset role;
rollback;
select 'PASS: versioned templates, 89/100 and separate 16/20, stale write rejection, approval/reopen, question privacy, attendance, interface restore, RLS; rolled back' result;