-- Excellentia Campus : double authentification IMPOSÉE par le serveur
-- À exécuter UNE fois dans Supabase > SQL Editor, APRÈS tous les autres scripts (schema.sql, droits-etendus.sql, presence*.sql, justificatifs.sql…).
--
-- Règle : si une personne a activé la double authentification, le serveur refuse tout accès aux données
-- (tables ET fonctions) tant que sa session n'a pas passé le contrôle du code à 6 chiffres (niveau « aal2 »).
-- Un mot de passe volé, utilisé directement sur le serveur sans le code, ne donne donc plus rien.
-- Les personnes qui n'ont PAS activé la double authentification ne sont pas concernées.

create or replace function public.mfa_ok() returns boolean
language sql stable security definer set search_path = public, auth as
$$ select coalesce((auth.jwt() ->> 'aal') = 'aal2', false)
       or not exists (select 1 from auth.mfa_factors where user_id = auth.uid() and status = 'verified') $$;
grant execute on function public.mfa_ok() to authenticated, anon;

-- Toutes les fonctions du site passent par my_role() / real_role() : sans code validé, elles ne reconnaissent plus la personne.
create or replace function public.real_role() returns text
language sql stable security definer set search_path = public as
$$ select role from public.profiles where id = auth.uid() and statut = 'actif' and public.mfa_ok() $$;

create or replace function public.my_role() returns text
language sql stable security definer set search_path = public as
$$ select case when role in ('rh','commercial','formateur','autre') and (data->>'deleg') = 'true' then 'admin' else role end
   from public.profiles where id = auth.uid() and statut = 'actif' and public.mfa_ok() $$;

-- Verrou supplémentaire sur chaque table (règle « restrictive » : s'ajoute à toutes les règles existantes)
do $$
declare t text;
begin
  foreach t in array array['profiles','settings','modules','evals','apps','codes','archive_rows','docs','cours','seances','log',
                           'inbox','push_subs','appels','emargements','documents_emis','justifs','assistant_usage']
  loop
    if to_regclass('public.' || t) is not null then
      execute format('drop policy if exists mfa_gate on public.%I', t);
      execute format('create policy mfa_gate on public.%I as restrictive for all to authenticated using ((select public.mfa_ok())) with check ((select public.mfa_ok()))', t);
    end if;
  end loop;
end $$;
