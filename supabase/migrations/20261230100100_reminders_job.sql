-- Fix 33: runs the send-reminders edge function every 5 minutes.
-- Apply after the function is deployed and its secrets are set (see supabase/functions/README.md).

create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.schedule('send-reminders', '*/5 * * * *', $$
  select net.http_post(
    url := 'https://kdffhugwzpqtxhgxqzlo.supabase.co/functions/v1/send-reminders',
    headers := jsonb_build_object('x-job-key', (
      select decrypted_secret from vault.decrypted_secrets where name = 'reminders_job_key')),
    timeout_milliseconds := 30000
  );
$$);
