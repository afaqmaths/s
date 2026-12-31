select cron.schedule('afaq-operations-whatsapp-v186','*/15 * * * *',$task$
select net.http_post(
 url := 'https://xcwuwflggiwkehzquugz.supabase.co/functions/v1/afaq-operations-v186',
 headers := jsonb_build_object('Content-Type','application/json','Authorization','Bearer '||scheduler_token),
 body := '{"action":"dispatch"}'::jsonb,
 timeout_milliseconds := 30000
) from public.afaq_ops_settings_v186 where id=1 and whatsapp_enabled;
$task$);