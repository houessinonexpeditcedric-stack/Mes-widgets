-- Une conversation par personne (comme une messagerie instantanée).
-- À exécuter une fois dans Supabase > SQL Editor, après notifications.sql.
-- Un message envoyé à UNE seule personne mémorise désormais son identifiant (« pid ») pour que l'envoyé et les réponses
-- se retrouvent dans la même conversation. Un message envoyé à plusieurs personnes reste une annonce distincte.
-- Aucun changement des droits : seule la donnée affichée est complétée.

create or replace function public.inbox_sent_pid() returns trigger
language plpgsql security definer set search_path = public as $$
declare n int; pid uuid;
begin
  if new.kind = 'sent' and (new.data->>'pid') is null then
    select count(*), (array_agg(user_id))[1] into n, pid from public.inbox
     where kind = 'message' and data->>'thread' = new.data->>'thread' and data->>'de' = new.user_id::text and created_at = new.created_at;
    if n = 1 then new.data := new.data || jsonb_build_object('pid', pid); end if;
  end if;
  return new;
end $$;
drop trigger if exists inbox_sent_pid on public.inbox;
create trigger inbox_sent_pid before insert on public.inbox for each row execute function public.inbox_sent_pid();

-- Rattrapage des messages déjà envoyés à une seule personne
update public.inbox s
   set data = s.data || jsonb_build_object('pid', (select (array_agg(m.user_id))[1] from public.inbox m
        where m.kind = 'message' and m.data->>'thread' = s.data->>'thread' and m.data->>'de' = s.user_id::text and m.created_at = s.created_at))
 where s.kind = 'sent' and (s.data->>'pid') is null
   and (select count(*) from public.inbox m where m.kind = 'message' and m.data->>'thread' = s.data->>'thread'
        and m.data->>'de' = s.user_id::text and m.created_at = s.created_at) = 1;
