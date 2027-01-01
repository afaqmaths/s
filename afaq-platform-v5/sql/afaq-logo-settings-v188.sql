-- V188: allow one additional independent emblem; do not modify the saved choice.
alter table public.afaq_logo_settings_v187
  drop constraint afaq_logo_settings_v187_choice_check,
  add constraint afaq_logo_settings_v187_choice_check
    check (choice in ('original','current','naskh','kufi','flag'));
