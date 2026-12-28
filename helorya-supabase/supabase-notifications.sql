-- HELORYA SERVICES — notifications par e-mail.
-- À lancer APRÈS supabase-setup.sql et APRÈS avoir publié la fonction « notify » (voir LISEZMOI.txt).
-- 1) Remplacez CHANGEZ-MOI ci-dessous par un long mot de passe de votre choix (le même que le secret NOTIFY_SECRET de la fonction).

create extension if not exists pg_net with schema extensions;

create or replace function public.notify_edge() returns trigger
language plpgsql security definer set search_path = public, extensions as $$
begin
  perform net.http_post(
    url := 'https://gzkyibitwgyvnfscjjpc.supabase.co/functions/v1/notify',
    body := jsonb_build_object('table', TG_TABLE_NAME, 'type', TG_OP, 'record', to_jsonb(new),
              'old_record', case when TG_OP = 'UPDATE' then to_jsonb(old) else null end),
    headers := jsonb_build_object('Content-Type','application/json','x-webhook-secret','CHANGEZ-MOI'));
  return new;
exception when others then
  return new;  -- une panne d'e-mail ne doit jamais bloquer une réservation
end $$;

drop trigger if exists notify_booking_new on public.bookings;
create trigger notify_booking_new after insert on public.bookings
  for each row execute function public.notify_edge();

drop trigger if exists notify_booking_status on public.bookings;
create trigger notify_booking_status after update of status on public.bookings
  for each row when (old.status is distinct from new.status) execute function public.notify_edge();

drop trigger if exists notify_booking_message on public.booking_messages;
create trigger notify_booking_message after insert on public.booking_messages
  for each row execute function public.notify_edge();

drop trigger if exists notify_contact_message on public.messages;
create trigger notify_contact_message after insert on public.messages
  for each row execute function public.notify_edge();

drop trigger if exists notify_review on public.reviews;
create trigger notify_review after insert on public.reviews
  for each row execute function public.notify_edge();
