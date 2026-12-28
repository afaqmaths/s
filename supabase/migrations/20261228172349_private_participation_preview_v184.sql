create table public.afaq_participation_preview_v184 (
 student_id text not null references public.competition_students(student_id) on delete cascade,
 academic_year text not null,
 term smallint not null check (term in (1,2)),
 positive_override smallint check (positive_override between 0 and 100 and positive_override%2=0),
 negative_override smallint check (negative_override between 0 and 100 and negative_override%2=0),
 note_id uuid,
 source text not null default 'manual_review' check (source in ('teacher_supplied','manual_review')),
 updated_at timestamptz not null default now(),
 updated_by text not null,
 primary key(student_id,academic_year,term),
 check (negative_override is null or negative_override=0 or note_id is not null)
);
alter table public.afaq_participation_preview_v184 enable row level security;
revoke all on table public.afaq_participation_preview_v184 from public,anon,authenticated;
grant select,insert,update on table public.afaq_participation_preview_v184 to service_role;