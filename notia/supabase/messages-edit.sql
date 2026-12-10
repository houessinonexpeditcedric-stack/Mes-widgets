-- Modifier ou retirer un message envoyé (messagerie interne).
-- À exécuter une fois dans Supabase > SQL Editor, après notifications.sql.
-- Règles : seul l'auteur peut agir (vérifié ici, pas seulement à l'écran) ;
--   modification possible pendant 10 minutes, retrait chez tous les destinataires pendant 24 heures.
-- Une modification ne déclenche aucune nouvelle notification ni alerte sur les téléphones.
-- Tous les exemplaires d'un même envoi (copie « envoyé » + une copie par destinataire) partagent la même date de création.

create or replace function public.edit_message(p_sent_id text, p_sujet text, p_corps text) returns int
language plpgsql security definer set search_path = public as $$
declare s record; sub text; body text; cnt int;
begin
  if public.my_role() is null then raise exception 'Non autorisé'; end if;
  select * into s from public.inbox where id = p_sent_id and user_id = auth.uid() and kind = 'sent';
  if not found then raise exception 'Message introuvable'; end if;
  if s.created_at < now() - interval '10 minutes' then raise exception 'Délai dépassé : un message ne se modifie que pendant 10 minutes'; end if;
  body := left(trim(coalesce(p_corps, '')), 4000);
  sub := left(trim(coalesce(p_sujet, '')), 150);
  if body = '' then raise exception 'Message vide'; end if;
  if sub = '' then sub := s.data->>'sujet'; end if;
  update public.inbox
     set data = data || jsonb_build_object('sujet', sub, 'corps', body, 'edited', to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'))
   where kind in ('message', 'sent') and data->>'thread' = s.data->>'thread'
     and data->>'de' = auth.uid()::text and created_at = s.created_at;
  get diagnostics cnt = row_count;
  return cnt;
end $$;
grant execute on function public.edit_message(text, text, text) to authenticated;

create or replace function public.retract_message(p_sent_id text) returns int
language plpgsql security definer set search_path = public as $$
declare s record; cnt int;
begin
  if public.my_role() is null then raise exception 'Non autorisé'; end if;
  select * into s from public.inbox where id = p_sent_id and user_id = auth.uid() and kind = 'sent';
  if not found then raise exception 'Message introuvable'; end if;
  if s.created_at < now() - interval '24 hours' then raise exception 'Délai dépassé : un message ne se retire que pendant 24 heures'; end if;
  delete from public.inbox
   where kind in ('message', 'sent') and data->>'thread' = s.data->>'thread'
     and data->>'de' = auth.uid()::text and created_at = s.created_at;
  get diagnostics cnt = row_count;
  return cnt;
end $$;
grant execute on function public.retract_message(text) to authenticated;
