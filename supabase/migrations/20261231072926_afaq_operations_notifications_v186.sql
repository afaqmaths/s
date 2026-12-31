create table public.afaq_ops_settings_v186 (
 id smallint primary key default 1 check(id=1),
 maintenance boolean not null default false,
 maintenance_message text not null default 'تخضع أكاديمية آفاق حاليًا للصيانة والتحديث . نعتذر عن الإزعاج ونرحب بكم قريبًا .' check(char_length(maintenance_message) between 1 and 500),
 recipient text check(recipient is null or recipient ~ '^[1-9][0-9]{7,14}$'),
 whatsapp_enabled boolean not null default false,
 scheduler_token text not null default encode(extensions.gen_random_bytes(32),'hex'),
 last_sent_id bigint not null default 0,
 dispatch_until timestamptz not null default '1970-01-01T00:00:00Z',
 last_delivery timestamptz,
 provider_status text not null default 'not_configured',
 updated_at timestamptz not null default now(),
 updated_by text not null default 'setup'
);
insert into public.afaq_ops_settings_v186(id) values(1);
alter table public.afaq_ops_settings_v186 enable row level security;
revoke all on table public.afaq_ops_settings_v186 from public,anon,authenticated;
grant select,update on table public.afaq_ops_settings_v186 to service_role;
create table public.afaq_ops_events_v186 (
 id bigint generated always as identity primary key,
 kind text not null check(kind in ('login','visit','permission_request','permission_decision','credential','update','maintenance')),
 role text,
 detail text not null check(char_length(detail)<=120),
 created_at timestamptz not null default now()
);
create index afaq_ops_events_v186_time on public.afaq_ops_events_v186(created_at desc);
alter table public.afaq_ops_events_v186 enable row level security;
revoke all on table public.afaq_ops_events_v186 from public,anon,authenticated;
grant select,insert on table public.afaq_ops_events_v186 to service_role;
grant usage on sequence public.afaq_ops_events_v186_id_seq to service_role;
create or replace function public.afaq_ops_capture_v186() returns trigger
language plpgsql security definer set search_path=pg_catalog,public as $$
declare v_role text; v_kind text:=TG_ARGV[0]; v_detail text:=TG_ARGV[1];
begin
 v_role:=case when TG_ARGV[2]='row_role' then (to_jsonb(new)->>'role') else nullif(TG_ARGV[2],'') end;
 if v_role is not null and v_role not in ('student','parent','teacher','supervisor','supervisor_assistant','director','deputy','it_viewer','demo','guest','jana') then v_role:='other'; end if;
 insert into public.afaq_ops_events_v186(kind,role,detail) values(v_kind,v_role,v_detail);
 return new;
exception when others then
 raise warning 'afaq operations event capture failed';
 return new;
end $$;
revoke all on function public.afaq_ops_capture_v186() from public,anon,authenticated;
create trigger afaq_ops_login_v186 after insert on public.afaq_sessions for each row execute function public.afaq_ops_capture_v186('login','تسجيل دخول','row_role');
create trigger afaq_ops_teacher_login_v186 after insert on public.afaq_owner_teacher_sessions for each row execute function public.afaq_ops_capture_v186('login','تسجيل دخول المعلم','teacher');
create trigger afaq_ops_parent_login_v186 after insert on public.afaq_parent_sessions for each row execute function public.afaq_ops_capture_v186('login','تسجيل دخول ولي الأمر','parent');
create trigger afaq_ops_jana_login_v186 after insert on public.afaq_jana_sessions for each row execute function public.afaq_ops_capture_v186('login','تسجيل دخول مشارك','jana');
create trigger afaq_ops_visit_v186 after insert on public.afaq_presence_daily for each row execute function public.afaq_ops_capture_v186('visit','أول تواجد خلال اليوم','row_role');
create trigger afaq_ops_request_v186 after insert on public.afaq_initiative_access_requests for each row execute function public.afaq_ops_capture_v186('permission_request','طلب إذن جديد','');
create trigger afaq_ops_request_decision_v186 after update of status on public.afaq_initiative_access_requests for each row when (old.status is distinct from new.status) execute function public.afaq_ops_capture_v186('permission_decision','تغيير حالة طلب إذن','');
create trigger afaq_ops_director_permission_v186 after insert or update on public.afaq_director_permissions for each row execute function public.afaq_ops_capture_v186('permission_decision','تعديل إذن مدير المدرسة','');
create trigger afaq_ops_account_pin_v186 after update of pin_hash on public.afaq_accounts for each row when (old.pin_hash is distinct from new.pin_hash) execute function public.afaq_ops_capture_v186('credential','تغيير رقم سري لحساب','row_role');
create trigger afaq_ops_student_pin_v186 after update of pin_hash on public.competition_students for each row when (old.pin_hash is distinct from new.pin_hash) execute function public.afaq_ops_capture_v186('credential','تغيير رقم سري لطالب','student');
create trigger afaq_ops_teacher_pin_v186 after update of pin_hash on public.afaq_owner_teacher_credentials for each row when (old.pin_hash is distinct from new.pin_hash) execute function public.afaq_ops_capture_v186('credential','تغيير رقم سري للمعلم','teacher');
create trigger afaq_ops_parent_pin_v186 after insert or update of pin_hash on public.afaq_parent_codes for each row execute function public.afaq_ops_capture_v186('credential','إصدار أو تعديل رمز ولي أمر','parent');
create trigger afaq_ops_jana_pin_v186 after update of pin_hash on public.afaq_jana_players for each row when (old.pin_hash is distinct from new.pin_hash) execute function public.afaq_ops_capture_v186('credential','تغيير رقم سري لمشارك','jana');
create trigger afaq_ops_grade_v186 after insert on public.afaq_official_math_audit for each row execute function public.afaq_ops_capture_v186('update','تعديل سجل درجات','');
create trigger afaq_ops_content_v186 after insert or update or delete on public.afaq_content for each row execute function public.afaq_ops_capture_v186('update','تعديل محتوى تعليمي','');
create trigger afaq_ops_teacher_record_v186 after insert or update on public.afaq_teacher_records for each row execute function public.afaq_ops_capture_v186('update','تعديل سجل مهني أو تحضير','');
create trigger afaq_ops_initiative_v186 after insert or update on public.afaq_teacher_initiatives for each row execute function public.afaq_ops_capture_v186('update','تعديل مبادرة','');
