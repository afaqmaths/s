-- Lesson media metadata, still using the existing private material bucket and permission scope.
alter table public.afaq_director_materials
 add column if not exists lesson_media jsonb;
alter table public.afaq_director_materials
 add constraint afaq_director_materials_lesson_media_shape
 check (lesson_media is null or (
 jsonb_typeof(lesson_media)='object' and
 lesson_media->>'v'='1' and
 length(coalesce(lesson_media->>'key','')) between 1 and 180 and
 length(coalesce(lesson_media->>'title','')) between 1 and 180 and
 coalesce(lesson_media->>'basis','') in ('unknown','noor_schedule','noor_entry','afaq_record','afaq_teach_day','teacher_confirmed','media_metadata')
 ));
comment on column public.afaq_director_materials.lesson_media is 'Private lesson evidence context; the lesson reference date is distinct from upload, recording and actual delivery.';
