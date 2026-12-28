create table public.afaq_director_permissions(
 owner_username text not null check(owner_username='1MA4'),
 director_username text not null check(director_username='director'),
 scope text not null check(scope in ('grades','analytics','certificates','record','work_document','work_video','evidence','material')),
 resource_id text not null,
 enabled boolean not null default false,
 expires_at timestamptz,
 updated_at timestamptz not null default now(),
 updated_by text not null,
 primary key(owner_username,director_username,scope,resource_id),
 check((scope in ('grades','analytics','certificates') and resource_id='*') or (scope not in ('grades','analytics','certificates') and resource_id<>'*'))
);
alter table public.afaq_director_permissions enable row level security;
revoke all on public.afaq_director_permissions from public,anon,authenticated;
grant select,insert,update on public.afaq_director_permissions to service_role;
create table public.afaq_director_materials(
 id uuid primary key default gen_random_uuid(),
 owner_username text not null check(owner_username='1MA4'),
 title text not null check(char_length(title) between 1 and 240),
 mime_type text not null check(mime_type in ('application/pdf','image/jpeg','image/png','image/webp','video/mp4','video/webm')),
 object_path text not null unique,
 created_at timestamptz not null default now(),
 created_by text not null
);
alter table public.afaq_director_materials enable row level security;
revoke all on public.afaq_director_materials from public,anon,authenticated;
grant select,insert on public.afaq_director_materials to service_role;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values ('afaq-director-materials','afaq-director-materials',false,10485760,array['application/pdf','image/jpeg','image/png','image/webp','video/mp4','video/webm']);
insert into public.afaq_director_permissions(owner_username,director_username,scope,resource_id,enabled,updated_by)
values ('1MA4','director','grades','*',true,'owner-request:2026-12-28'),('1MA4','director','analytics','*',true,'owner-request:2026-12-28'),('1MA4','director','certificates','*',true,'owner-request:2026-12-28');
insert into public.afaq_director_permissions(owner_username,director_username,scope,resource_id,enabled,updated_by)
select '1MA4','director','evidence',id::text,true,'migration:existing-share' from public.afaq_professional_evidence where owner_username='1MA4' and shared_with_director and not archived on conflict do nothing;