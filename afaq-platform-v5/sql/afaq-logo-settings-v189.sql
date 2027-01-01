-- V189: allow sixth emblem; preserve existing choice and permissions.
alter table public.afaq_logo_settings_v187
  drop constraint afaq_logo_settings_v187_choice_check,
  add constraint afaq_logo_settings_v187_choice_check
    check (choice in ('original','current','naskh','kufi','flag','diwani'));
