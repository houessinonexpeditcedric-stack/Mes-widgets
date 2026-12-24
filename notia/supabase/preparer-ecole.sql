-- Excellentia Campus : « Préparer pour l'école » — vide les données de test avant la mise en service.
-- À exécuter UNE fois dans Supabase > SQL Editor (après mfa-serveur.sql / mfa-obligatoire.sql).
--
-- Fonction réservée à la Direction principale (compte « admin », avec double authentification validée).
-- Elle SUPPRIME DÉFINITIVEMENT : étudiants (et leurs comptes), notes, appréciations, archives, présences, justificatifs,
-- documents officiels émis (la numérotation repart de zéro), dossiers, cours, messages, codes d'inscription, historique.
-- Elle CONSERVE toujours : les réglages de l'école (nom, logo, signature…) et tous les comptes « admin ».
-- Options : garder les modules (matières), supprimer ou garder le personnel de test, verrouiller l'outil après usage.
-- Le site télécharge d'abord une sauvegarde complète, puis demande de taper PREPARER pour confirmer.

create or replace function public.reset_for_launch(p_keep_modules boolean default true, p_delete_staff boolean default false, p_lock boolean default false)
returns jsonb
language plpgsql security definer set search_path = public, auth as
$$
declare
  me uuid := auth.uid();
  n jsonb := '{}'::jsonb;
  t text;
  c bigint;
  ids uuid[];
begin
  if public.real_role() is distinct from 'admin' then raise exception 'Action non autorisée'; end if;
  if exists (select 1 from public.settings where key = 'launch' and (data ->> 'launchDone') = 'true') then
    raise exception 'Cet outil est verrouillé : la mise en service a déjà été faite.';
  end if;

  -- données liées à l'activité (appels : les émargements et justificatifs partent avec, par cascade)
  foreach t in array array['justifs','emargements','appels','evals','apps','archive_rows','seances','cours','inbox','push_subs',
                           'documents_emis','doc_compteurs','assistant_usage','codes','log','retours','realisations'] loop
    if to_regclass('public.' || t) is not null then
      execute format('delete from public.%I', t);
      get diagnostics c = row_count;
      n := n || jsonb_build_object(t, c);
    end if;
  end loop;
  -- dossiers des étudiants (la bibliothèque de documents de l'école est conservée)
  delete from public.docs where aud like 'u:%';
  get diagnostics c = row_count; n := n || jsonb_build_object('dossiers', c);
  if not p_keep_modules then
    delete from public.modules; get diagnostics c = row_count; n := n || jsonb_build_object('modules', c);
  end if;

  -- comptes : étudiants, et si demandé le personnel (jamais la Direction « admin », jamais soi-même)
  select coalesce(array_agg(id), '{}') into ids from public.profiles
   where id <> me and role <> 'admin' and (role = 'apprenant' or p_delete_staff);
  delete from auth.users where id = any(ids);
  get diagnostics c = row_count; n := n || jsonb_build_object('comptes', c);

  if p_lock then
    insert into public.settings(key, is_public, data) values ('launch', false, jsonb_build_object('launchDone', true, 'launchAt', now()))
    on conflict (key) do update set data = excluded.data;
  end if;
  insert into public.log(id, data) values (gen_random_uuid()::text,
    jsonb_build_object('t', now(), 'by', (select coalesce(data ->> 'nom', email) from public.profiles where id = me), 'role', 'admin',
                       'act', 'Mise en service préparée', 'detail', n::text));
  return n;
end $$;
revoke execute on function public.reset_for_launch(boolean, boolean, boolean) from anon, public;
grant execute on function public.reset_for_launch(boolean, boolean, boolean) to authenticated;
