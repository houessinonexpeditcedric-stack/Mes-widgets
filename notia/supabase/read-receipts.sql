-- Accusé de lecture (« Lu ») sous les messages envoyés.
-- À exécuter une fois dans Supabase > SQL Editor, après notifications.sql et conversations.sql.
-- Quand un destinataire ouvre un message, la copie « envoyé » de l'expéditeur mémorise le nombre de lectures (« lus »)
-- et l'heure de la dernière (« lu_at »). L'application n'écrit jamais ces champs : seul le serveur les met à jour.
-- Aucun contenu du message n'est transmis par ce mécanisme.

create or replace function public.inbox_read_receipt() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.kind = 'message' and new.lu and not old.lu then
    update public.inbox s
       set data = s.data || jsonb_build_object('lus', coalesce((s.data->>'lus')::int, 0) + 1,
                                               'lu_at', to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'))
     where s.kind = 'sent' and s.user_id::text = new.data->>'de' and s.data->>'thread' = new.data->>'thread' and s.created_at = new.created_at;
  end if;
  return new;
end $$;
drop trigger if exists inbox_read_receipt on public.inbox;
create trigger inbox_read_receipt after update of lu on public.inbox for each row execute function public.inbox_read_receipt();

-- Rattrapage : messages déjà lus avant l'installation
update public.inbox s
   set data = s.data || jsonb_build_object('lus', (select count(*) from public.inbox m
        where m.kind = 'message' and m.lu and m.data->>'thread' = s.data->>'thread' and m.data->>'de' = s.user_id::text and m.created_at = s.created_at))
 where s.kind = 'sent' and (s.data->>'lus') is null
   and exists (select 1 from public.inbox m where m.kind = 'message' and m.lu and m.data->>'thread' = s.data->>'thread'
        and m.data->>'de' = s.user_id::text and m.created_at = s.created_at);
