-- V187: independently stored academy logo setting, original remains default.
create table public.afaq_logo_settings_v187 (
  id smallint primary key check (id = 1),
  choice text not null default 'original' check (choice in ('original','current','naskh','kufi')),
  updated_at timestamptz not null default now()
);
insert into public.afaq_logo_settings_v187 (id, choice) values (1, 'original');
alter table public.afaq_logo_settings_v187 enable row level security;
revoke all on table public.afaq_logo_settings_v187 from public, anon, authenticated;
grant select, update on table public.afaq_logo_settings_v187 to service_role;
