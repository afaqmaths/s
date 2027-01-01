-- V196: add the first gradient option (sixth), retain existing diwani ID for the second (seventh). Preserve the saved choice.
alter table public.afaq_logo_settings_v187
  drop constraint afaq_logo_settings_v187_choice_check,
  add constraint afaq_logo_settings_v187_choice_check
    check (choice in ('original','current','naskh','kufi','flag','diwani_first','diwani'));
