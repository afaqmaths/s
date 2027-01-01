-- V197: add three typography alternatives to the seventh emblem, retaining all earlier choices.
alter table public.afaq_logo_settings_v187
  drop constraint afaq_logo_settings_v187_choice_check,
  add constraint afaq_logo_settings_v187_choice_check
    check (choice in ('original','current','naskh','kufi','flag','diwani_first','diwani','diwani_thuluth','diwani_naskh','diwani_kufi'));
