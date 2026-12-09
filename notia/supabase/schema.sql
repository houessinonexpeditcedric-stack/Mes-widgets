-- =====================================================================
--  Excellentia Campus — schéma de la base de données (Supabase / PostgreSQL)
--  À coller en entier dans Supabase > SQL Editor, puis « Run ».
--  Peut être relancé sans risque (idempotent) : il met à jour les règles.
-- =====================================================================

create extension if not exists pgcrypto with schema extensions;

-- ---------- Tables ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  role text not null default 'apprenant' check (role in ('admin','rh','commercial','formateur','apprenant','autre')),
  statut text not null default 'en_attente' check (statut in ('actif','en_attente','refuse')),
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create table if not exists public.settings (key text primary key, is_public boolean not null default true, data jsonb not null default '{}'::jsonb);
create table if not exists public.modules (id text primary key, formateur_id uuid, data jsonb not null);
create table if not exists public.evals (id text primary key, apprenant_id uuid not null, module_id text not null, pub boolean not null default false, data jsonb not null);
create table if not exists public.apps (id text primary key, apprenant_id uuid not null, module_id text not null, data jsonb not null);
create table if not exists public.codes (id text primary key, code text unique not null, data jsonb not null);
create table if not exists public.archive_rows (id text primary key, ay text not null, user_id uuid, data jsonb not null);
create table if not exists public.docs (id text primary key, aud text not null, data jsonb not null, file_data text);
create table if not exists public.seances (id text primary key, module_id text not null, data jsonb not null);
create table if not exists public.cours (id text primary key, module_id text not null, data jsonb not null, file_data text);
create table if not exists public.log (id text primary key, data jsonb not null, created_at timestamptz not null default now());

create index if not exists evals_apprenant on public.evals(apprenant_id);
create index if not exists evals_module on public.evals(module_id);
create index if not exists apps_apprenant on public.apps(apprenant_id);
create index if not exists cours_module on public.cours(module_id);
create index if not exists archive_ay on public.archive_rows(ay);

alter table public.profiles enable row level security;
alter table public.settings enable row level security;
alter table public.modules enable row level security;
alter table public.evals enable row level security;
alter table public.apps enable row level security;
alter table public.codes enable row level security;
alter table public.archive_rows enable row level security;
alter table public.docs enable row level security;
alter table public.seances enable row level security;
alter table public.cours enable row level security;
alter table public.log enable row level security;

-- ---------- Fonctions d'aide (évaluées côté serveur) ----------
create or replace function public.my_role() returns text
language sql stable security definer set search_path = public as
$$ select role from public.profiles where id = auth.uid() and statut = 'actif' $$;

create or replace function public.is_staff() returns boolean
language sql stable security definer set search_path = public as
$$ select coalesce(public.my_role() in ('admin','rh','commercial','formateur','autre'), false) $$;

-- Qui peut gérer quel type de compte (identique à l'application)
create or replace function public.can_manage(target text) returns boolean
language sql stable security definer set search_path = public as
$$ select case public.my_role()
     when 'admin' then true
     when 'rh' then target in ('rh','commercial','formateur','autre')
     when 'commercial' then target = 'apprenant'
     else false end $$;

create or replace function public.teaches(mid text) returns boolean
language sql stable security definer set search_path = public as
$$ select public.my_role() = 'formateur'
          and exists (select 1 from public.modules where id = mid and formateur_id = auth.uid()) $$;

-- Un module concerne-t-il l'étudiant connecté (année et formation) ?
create or replace function public.module_applies(mid text) returns boolean
language sql stable security definer set search_path = public as
$$ select exists (
     select 1 from public.modules m, public.profiles p
     where m.id = mid and p.id = auth.uid()
       and (coalesce(m.data->>'annee','') = '' or coalesce(p.data->>'annee','') = '' or m.data->>'annee' = p.data->>'annee')
       and (jsonb_array_length(coalesce(m.data->'formations','[]'::jsonb)) = 0
            or coalesce(p.data->>'groupe','') = ''
            or (m.data->'formations') ? (p.data->>'groupe'))) $$;

-- ---------- Règles d'accès (RLS) ----------
-- Comptes
drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_staff() or (public.my_role() = 'apprenant' and role = 'formateur'));
drop policy if exists profiles_update on public.profiles;
create policy profiles_update on public.profiles for update to authenticated
  using (id = auth.uid() or public.can_manage(role))
  with check (id = auth.uid() or public.can_manage(role));

-- Empêche l'élévation de droits et la modification des données sensibles par un utilisateur sur son propre compte
create or replace function public.profiles_guard() returns trigger
language plpgsql security definer set search_path = public as $$
declare keep text[] := array['prenom','nomfam','nom','fonction','naissance','avatar','avatarSkip','photo'];
begin
  if current_setting('notia.bypass', true) = '1' or auth.uid() is null then return new; end if;
  -- le droit « conventions » ne peut être accordé ou retiré que par la Direction
  if ((new.data->'peutConv') is distinct from (old.data->'peutConv') or (new.data->'peutPlan') is distinct from (old.data->'peutPlan') or (new.data->'peutSign') is distinct from (old.data->'peutSign')) and public.my_role() is distinct from 'admin' then raise exception 'Droit réservé à la Direction'; end if;
  if new.id <> old.id or new.email <> old.email then raise exception 'Modification interdite'; end if;
  if public.can_manage(old.role) then
    if not public.can_manage(new.role) then raise exception 'Rôle non autorisé'; end if;
    return new;
  end if;
  if old.id = auth.uid() then
    if new.role <> old.role or new.statut <> old.statut or (new.data - keep) is distinct from (old.data - keep) then
      raise exception 'Modification interdite';
    end if;
    return new;
  end if;
  raise exception 'Modification interdite';
end $$;
drop trigger if exists profiles_guard on public.profiles;
create trigger profiles_guard before update on public.profiles for each row execute function public.profiles_guard();


-- Droit de changer le cachet et la signature : Direction, ou personne autorisée par la Direction (RH, commercial, autre)
create or replace function public.can_sign() returns boolean
language sql stable security definer set search_path = public as $$
  select public.my_role() = 'admin'
    or exists (select 1 from public.profiles where id = auth.uid() and statut = 'actif'
               and role in ('rh','commercial','autre') and (data->>'peutSign') = 'true')
$$;
grant execute on function public.can_sign() to authenticated;

-- Réglages de l'école : lisibles par tous (ligne publique), modifiables par la Direction
drop policy if exists settings_select on public.settings;
create policy settings_select on public.settings for select to anon, authenticated
  using (is_public or public.my_role() is not null);
drop policy if exists settings_write on public.settings;
create policy settings_write on public.settings for all to authenticated
  using (public.my_role() = 'admin' or (key = 'signature' and public.can_sign()))
  with check (public.my_role() = 'admin' or (key = 'signature' and public.can_sign()));

-- Modules
drop policy if exists modules_select on public.modules;
create policy modules_select on public.modules for select to authenticated using (public.my_role() is not null);
drop policy if exists modules_write on public.modules;
create policy modules_write on public.modules for all to authenticated
  using (public.my_role() = 'admin') with check (public.my_role() = 'admin');

-- Notes : l'étudiant ne voit que ses notes publiées ; l'enseignant celles de ses modules
drop policy if exists evals_select on public.evals;
create policy evals_select on public.evals for select to authenticated
  using (public.my_role() = 'admin' or public.teaches(module_id) or (apprenant_id = auth.uid() and pub));
drop policy if exists evals_write on public.evals;
create policy evals_write on public.evals for all to authenticated
  using (public.my_role() = 'admin' or public.teaches(module_id))
  with check (public.my_role() = 'admin' or public.teaches(module_id));

-- Appréciations
drop policy if exists apps_select on public.apps;
create policy apps_select on public.apps for select to authenticated
  using (public.my_role() = 'admin' or public.teaches(module_id) or apprenant_id = auth.uid());
drop policy if exists apps_write on public.apps;
create policy apps_write on public.apps for all to authenticated
  using (public.my_role() = 'admin' or public.teaches(module_id))
  with check (public.my_role() = 'admin' or public.teaches(module_id));

-- Une modification de note ou d'appréciation remet le relevé « en attente de validation »
create or replace function public.invalidate_after_grade() returns trigger
language plpgsql security definer set search_path = public as $$
declare aid uuid := coalesce(new.apprenant_id, old.apprenant_id);
begin
  perform set_config('notia.bypass', '1', true);
  update public.profiles set data = jsonb_set(data, '{valide}', 'false') where id = aid and (data->>'valide') = 'true';
  perform set_config('notia.bypass', '', true);
  return coalesce(new, old);
end $$;
drop trigger if exists evals_invalidate on public.evals;
create trigger evals_invalidate after insert or update or delete on public.evals for each row execute function public.invalidate_after_grade();
drop trigger if exists apps_invalidate on public.apps;
create trigger apps_invalidate after insert or update or delete on public.apps for each row execute function public.invalidate_after_grade();

-- Codes d'inscription
drop policy if exists codes_all on public.codes;
create policy codes_all on public.codes for all to authenticated
  using (public.my_role() in ('admin','commercial')) with check (public.my_role() in ('admin','commercial'));

-- Archives des années passées
drop policy if exists archive_select on public.archive_rows;
create policy archive_select on public.archive_rows for select to authenticated
  using (public.my_role() = 'admin' or user_id = auth.uid());
drop policy if exists archive_write on public.archive_rows;
create policy archive_write on public.archive_rows for all to authenticated
  using (public.my_role() = 'admin') with check (public.my_role() = 'admin');

-- Documents de l'école (selon les destinataires)
-- Droit de générer les conventions : Direction, ou personne autorisée par la Direction (RH, commercial, autre)
create or replace function public.can_conv() returns boolean
language sql stable security definer set search_path = public as $$
  select public.my_role() = 'admin'
    or exists (select 1 from public.profiles where id = auth.uid() and statut = 'actif'
               and role in ('rh','commercial','autre') and (data->>'peutConv') = 'true')
$$;
grant execute on function public.can_conv() to authenticated;

-- Droit de gérer l'emploi du temps : Direction, ou personne autorisée par la Direction (RH, commercial, autre)
create or replace function public.can_plan() returns boolean
language sql stable security definer set search_path = public as $$
  select public.my_role() = 'admin'
    or exists (select 1 from public.profiles where id = auth.uid() and statut = 'actif'
               and role in ('rh','commercial','autre') and (data->>'peutPlan') = 'true')
$$;
grant execute on function public.can_plan() to authenticated;

drop policy if exists docs_select on public.docs;
create policy docs_select on public.docs for select to authenticated using (
  public.my_role() = 'admin' or (public.my_role() is not null and (
    aud = 'tous'
    or (aud = 'apprenant' and public.my_role() = 'apprenant')
    or (aud = 'staff' and public.is_staff())
    or (aud = 'formateur' and public.my_role() = 'formateur')
    -- dossier personnel d'un étudiant : lui-même, la direction, le commercial, les personnes autorisées
    or (aud like 'u:%' and (public.my_role() = 'commercial' or public.can_conv() or aud = 'u:' || auth.uid()::text)))));
drop policy if exists docs_write on public.docs;
create policy docs_write on public.docs for all to authenticated
  using ((aud not like 'u:%' and public.my_role() in ('admin','rh')) or (aud like 'u:%' and (public.my_role() in ('admin','commercial') or public.can_conv())))
  with check ((aud not like 'u:%' and public.my_role() in ('admin','rh')) or (aud like 'u:%' and (public.my_role() in ('admin','commercial') or public.can_conv())));

-- Cours des enseignants
drop policy if exists cours_select on public.cours;
create policy cours_select on public.cours for select to authenticated using (
  public.my_role() = 'admin' or public.teaches(module_id)
  or (public.my_role() = 'apprenant' and public.module_applies(module_id)));
drop policy if exists cours_write on public.cours;
create policy cours_write on public.cours for all to authenticated
  using (public.my_role() = 'admin' or public.teaches(module_id))
  with check (public.my_role() = 'admin' or public.teaches(module_id));

-- Emploi du temps : lu par la Direction, les personnes autorisées, l'enseignant du module et les étudiants concernés
drop policy if exists seances_select on public.seances;
create policy seances_select on public.seances for select to authenticated using (
  public.my_role() = 'admin' or public.can_plan() or public.teaches(module_id)
  or (public.my_role() = 'apprenant' and public.module_applies(module_id)));
drop policy if exists seances_write on public.seances;
create policy seances_write on public.seances for all to authenticated
  using (public.can_plan()) with check (public.can_plan());

-- Historique : tout utilisateur actif écrit, seule la Direction lit
drop policy if exists log_select on public.log;
create policy log_select on public.log for select to authenticated using (public.my_role() = 'admin');
drop policy if exists log_insert on public.log;
create policy log_insert on public.log for insert to authenticated with check (public.my_role() is not null);

-- ---------- Création automatique du profil à l'inscription ----------
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare md jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
        r text; st text := 'en_attente'; d jsonb; s jsonb; c record; cd text;
begin
  if md ? 'skip_profile' then return new; end if;
  d := jsonb_build_object('prenom', coalesce(md->>'prenom',''), 'nomfam', coalesce(md->>'nomfam',''),
         'nom', coalesce(md->>'nom', new.email), 'fonction', coalesce(md->>'fonction',''), 'valide', false);
  -- Tout premier compte : Direction, actif
  if not exists (select 1 from public.profiles) then
    insert into public.profiles(id, email, role, statut, data)
    values (new.id, new.email, 'admin', 'actif', d || jsonb_build_object('fonction', coalesce(nullif(md->>'fonction',''),'Direction'), 'service', 'Direction'));
    return new;
  end if;
  r := case when md->>'demande' in ('apprenant','formateur','commercial','autre') then md->>'demande' else 'apprenant' end;
  d := d || jsonb_build_object('demande', r);
  select data into s from public.settings where key = 'main';
  if r = 'apprenant' then
    cd := upper(trim(coalesce(md->>'code','')));
    if cd <> '' then
      select * into c from public.codes where code = cd for update;
      if not found or not coalesce((c.data->>'actif')::boolean, false)
         or (coalesce((c.data->>'max')::int, 0) > 0 and coalesce((c.data->>'uses')::int, 0) >= (c.data->>'max')::int)
         or (coalesce(c.data->>'exp','') <> '' and (c.data->>'exp') < to_char((now() at time zone 'Europe/Paris')::date, 'YYYY-MM-DD')) then
        raise exception 'CODE_INVALIDE';
      end if;
      d := d || jsonb_build_object('groupe', coalesce(c.data->>'formation',''), 'annee', coalesce(c.data->>'annee',''),
                                   'mode', coalesce(c.data->>'mode',''), 'codeId', c.id);
      update public.codes set data = jsonb_set(data, '{uses}', to_jsonb(coalesce((data->>'uses')::int, 0) + 1)) where id = c.id;
      if coalesce((s->>'autoCode')::boolean, false) then st := 'actif'; end if;
    elsif coalesce((s->>'codeRequis')::boolean, true) then
      raise exception 'CODE_REQUIS';
    else
      d := d || jsonb_build_object('groupe', coalesce(md->>'groupe',''), 'annee', coalesce(md->>'annee',''), 'mode', coalesce(md->>'mode',''));
    end if;
  end if;
  insert into public.profiles(id, email, role, statut, data) values (new.id, new.email, r, st, d);
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- ---------- Fonctions appelables depuis l'application ----------
-- Vrai tant qu'aucun compte n'existe (affiche la page « Première utilisation »)
create or replace function public.needs_setup() returns boolean
language sql stable security definer set search_path = public as
$$ select not exists (select 1 from public.profiles) $$;
grant execute on function public.needs_setup() to anon, authenticated;

-- Vérifie un code d'inscription avant la création du compte
create or replace function public.check_code(p_code text) returns jsonb
language sql stable security definer set search_path = public as
$$ select jsonb_build_object('formation', data->>'formation', 'annee', data->>'annee', 'mode', coalesce(data->>'mode',''))
   from public.codes
   where code = upper(trim(p_code)) and coalesce((data->>'actif')::boolean, false)
     and (coalesce((data->>'max')::int, 0) = 0 or coalesce((data->>'uses')::int, 0) < (data->>'max')::int)
     and (coalesce(data->>'exp','') = '' or (data->>'exp') >= to_char((now() at time zone 'Europe/Paris')::date, 'YYYY-MM-DD')) $$;
grant execute on function public.check_code(text) to anon, authenticated;

-- Création d'un compte par l'administration (mot de passe provisoire communiqué à la personne)
create or replace function public.admin_create_user(p_email text, p_password text, p_role text, p_data jsonb) returns uuid
language plpgsql security definer set search_path = public, extensions, auth as $$
declare nid uuid := gen_random_uuid(); em text := lower(trim(p_email));
begin
  if not public.can_manage(p_role) then raise exception 'Action non autorisée'; end if;
  if length(coalesce(p_password,'')) < 6 then raise exception 'Mot de passe trop court'; end if;
  if exists (select 1 from auth.users where lower(email) = em) then raise exception 'EMAIL_UTILISE'; end if;
  insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
     raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
     confirmation_token, recovery_token, email_change_token_new, email_change, email_change_token_current,
     phone_change, phone_change_token, reauthentication_token)
  values ('00000000-0000-0000-0000-000000000000', nid, 'authenticated', 'authenticated', em, crypt(p_password, gen_salt('bf')), now(),
     '{"provider":"email","providers":["email"]}'::jsonb, '{"skip_profile":true}'::jsonb, now(), now(),
     '', '', '', '', '', '', '', '');
  insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (nid::text, nid, jsonb_build_object('sub', nid::text, 'email', em, 'email_verified', true), 'email', now(), now(), now());
  insert into public.profiles(id, email, role, statut, data)
  values (nid, em, p_role, 'actif', coalesce(p_data,'{}'::jsonb) || jsonb_build_object('valide', false));
  return nid;
end $$;
grant execute on function public.admin_create_user(text, text, text, jsonb) to authenticated;

-- Nouveau mot de passe provisoire pour un compte que l'on a le droit de gérer
create or replace function public.admin_set_password(p_user uuid, p_password text) returns void
language plpgsql security definer set search_path = public, extensions, auth as $$
declare tr text;
begin
  select role into tr from public.profiles where id = p_user;
  if tr is null or not public.can_manage(tr) then raise exception 'Action non autorisée'; end if;
  if length(coalesce(p_password,'')) < 6 then raise exception 'Mot de passe trop court'; end if;
  update auth.users set encrypted_password = crypt(p_password, gen_salt('bf')), updated_at = now() where id = p_user;
end $$;
grant execute on function public.admin_set_password(uuid, text) to authenticated;

-- Droits d'accès aux tables (à exécuter une fois dans Supabase > SQL Editor).
-- La sécurité reste assurée par les règles RLS déjà en place.
grant usage on schema public to anon, authenticated;
grant select on all tables in schema public to anon;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to anon, authenticated;
alter default privileges in schema public grant select on tables to anon;
alter default privileges in schema public grant select, insert, update, delete on tables to authenticated;

-- ---------- Fin ----------
