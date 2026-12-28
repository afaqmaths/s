create table public.afaq_professional_evidence (
 id uuid primary key default gen_random_uuid(),
 owner_username text not null,
 record_id bigint not null references public.afaq_teacher_records(id) on delete restrict,
 title text not null check (char_length(title) between 1 and 240),
 source text not null check (source in ('afaq','noor','other')),
 kind text not null check (kind in ('pdf','link')),
 external_url text,
 object_path text,
 shared_with_director boolean not null default false,
 archived boolean not null default false,
 created_at timestamptz not null default now(),
 check ((kind='pdf' and object_path is not null and external_url is null) or (kind='link' and external_url is not null and object_path is null))
);
create index afaq_professional_evidence_owner_record_idx on public.afaq_professional_evidence(owner_username,record_id) where not archived;
alter table public.afaq_professional_evidence enable row level security;
revoke all on public.afaq_professional_evidence from public, anon, authenticated;
grant select,insert,update on public.afaq_professional_evidence to service_role;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
 values('afaq-professional-evidence','afaq-professional-evidence',false,10485760,array['application/pdf']);