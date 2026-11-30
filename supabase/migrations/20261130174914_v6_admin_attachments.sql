create table public.v6_admin_links (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.v6_schools(id),
  title text not null check (char_length(btrim(title)) between 1 and 160),
  url text not null check (char_length(url) <= 2048 and url ~* '^https?://[^[:space:]]+$'),
  created_at timestamptz not null default now()
);

create index v6_admin_links_school_created_idx
  on public.v6_admin_links (school_id, created_at desc, id);

alter table public.v6_admin_links enable row level security;
revoke all on public.v6_admin_links from public, anon, authenticated;
grant select, insert on public.v6_admin_links to authenticated;

create policy v6_admin_links_read on public.v6_admin_links
  for select to authenticated using (exists (
    select 1 from public.v6_memberships m
    where m.school_id = v6_admin_links.school_id
      and m.user_id = (select auth.uid()) and m.role = 'supervisor'
  ));

create policy v6_admin_links_create on public.v6_admin_links
  for insert to authenticated with check (exists (
    select 1 from public.v6_memberships m
    where m.school_id = v6_admin_links.school_id
      and m.user_id = (select auth.uid()) and m.role = 'supervisor'
  ));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('v6-admin-attachments', 'v6-admin-attachments', false, 20971520, array[
  'image/jpeg', 'image/png', 'image/webp', 'image/gif',
  'application/pdf', 'text/plain', 'text/csv', 'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation'
]);

create policy v6_admin_attachments_read on storage.objects
  for select to authenticated using (
    bucket_id = 'v6-admin-attachments' and exists (
      select 1 from public.v6_memberships m
      where m.school_id::text = (storage.foldername(name))[1]
        and m.user_id = (select auth.uid()) and m.role = 'supervisor'
    )
  );

create policy v6_admin_attachments_upload on storage.objects
  for insert to authenticated with check (
    bucket_id = 'v6-admin-attachments'
    and array_length(storage.foldername(name), 1) = 1
    and exists (
      select 1 from public.v6_memberships m
      where m.school_id::text = (storage.foldername(name))[1]
        and m.user_id = (select auth.uid()) and m.role = 'supervisor'
    )
  );
