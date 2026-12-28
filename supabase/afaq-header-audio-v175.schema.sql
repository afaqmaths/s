-- Dedicated header-logo audio library; the original media library is not touched.
create table if not exists public.afaq_header_audio_tracks (
 id uuid primary key default gen_random_uuid(),
 title text not null check (char_length(title) between 2 and 160),
 category text not null check (category in ('classical','calm','patriotic','military','educational','religious','other')),
 source_kind text not null check (source_kind in ('bundled','upload')),
 file_path text not null check (char_length(file_path) between 1 and 240),
 rights_note text not null check (char_length(rights_note) between 12 and 350),
 published boolean not null default true,
 sort_order integer not null default 100 check (sort_order between 0 and 100000),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 unique (source_kind,file_path)
);
alter table public.afaq_header_audio_tracks enable row level security;
revoke all on table public.afaq_header_audio_tracks from public, anon, authenticated;
grant select, insert, update, delete on table public.afaq_header_audio_tracks to service_role;
