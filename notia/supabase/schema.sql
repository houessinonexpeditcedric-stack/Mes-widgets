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

-- Un enseignant a-t-il au moins un module qui concerne cet étudiant (année et formation) ? (appréciation générale)
create or replace function public.teaches_student(aid uuid) returns boolean
language sql stable security definer set search_path = public as
$$ select public.my_role() = 'formateur' and exists (
     select 1 from public.modules m, public.profiles p
     where m.formateur_id = auth.uid() and p.id = aid and p.role = 'apprenant'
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

-- Appréciations (par module, et « générale » : module_id = '_general', écrite par les enseignants qui ont l'étudiant)
drop policy if exists apps_select on public.apps;
create policy apps_select on public.apps for select to authenticated
  using (public.my_role() = 'admin' or public.teaches(module_id) or apprenant_id = auth.uid()
         or (module_id = '_general' and public.teaches_student(apprenant_id)));
drop policy if exists apps_write on public.apps;
create policy apps_write on public.apps for all to authenticated
  using (public.my_role() = 'admin' or public.teaches(module_id) or (module_id = '_general' and public.teaches_student(apprenant_id)))
  with check (public.my_role() = 'admin' or public.teaches(module_id) or (module_id = '_general' and public.teaches_student(apprenant_id)));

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
  if (length(coalesce(p_password,'')) < 10 or p_password !~ '[A-Za-z]' or p_password !~ '[0-9]' or p_password !~ '[^A-Za-z0-9]') then raise exception 'Mot de passe trop court'; end if;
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
  if (length(coalesce(p_password,'')) < 10 or p_password !~ '[A-Za-z]' or p_password !~ '[0-9]' or p_password !~ '[^A-Za-z0-9]') then raise exception 'Mot de passe trop court'; end if;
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


-- ============================================================
-- Notifications et messagerie (voir aussi notifications.sql pour une base déjà installée)
-- ============================================================
-- Notifications et messagerie interne.
-- À exécuter une fois dans Supabase > SQL Editor.
-- Principe : les notifications sont créées PAR LE SERVEUR (déclencheurs) et les messages passent par la fonction
-- send_message : aucune personne ne peut fabriquer une notification ni se faire passer pour une autre.

create table if not exists public.inbox (
  id text primary key default gen_random_uuid()::text,
  user_id uuid not null,
  kind text not null,                       -- message | sent | doc | note | releve | planning | cours | inscription
  ref text not null default '',             -- regroupe les notifications de même sujet (ex. un module)
  lu boolean not null default false,
  n int not null default 1,                 -- nombre d'événements regroupés
  data jsonb not null default '{}'::jsonb,  -- titre, texte, lien, sujet, corps, thread, de, deNom, deRole, a
  created_at timestamptz not null default now()
);
create index if not exists inbox_user_idx on public.inbox (user_id, created_at desc);
alter table public.inbox enable row level security;

grant select, update, delete on public.inbox to authenticated;
-- Aucun droit d'insertion direct : tout passe par les fonctions ci-dessous.
drop policy if exists inbox_select on public.inbox;
create policy inbox_select on public.inbox for select to authenticated using (user_id = auth.uid());
drop policy if exists inbox_update on public.inbox;
create policy inbox_update on public.inbox for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists inbox_delete on public.inbox;
create policy inbox_delete on public.inbox for delete to authenticated using (user_id = auth.uid());

-- Seul l'état « lu » est modifiable par la personne
create or replace function public.inbox_guard() returns trigger
language plpgsql as $$
begin
  -- les fonctions du serveur (déclencheurs) ont tous les droits ; une personne connectée ne peut changer que « lu »
  if current_user not in ('authenticated','anon') then return new; end if;
  if new.user_id <> old.user_id or new.kind <> old.kind or new.ref <> old.ref or new.n <> old.n
     or new.data is distinct from old.data or new.created_at <> old.created_at then
    raise exception 'Modification interdite';
  end if;
  return new;
end $$;
drop trigger if exists inbox_guard on public.inbox;
create trigger inbox_guard before update on public.inbox for each row execute function public.inbox_guard();

-- ---------- Fonctions internes (non appelables par l'application) ----------

-- Un module concerne-t-il cet étudiant ? (même règle que module_applies, mais pour un profil donné)
create or replace function public.applies_to(mdata jsonb, pdata jsonb) returns boolean
language sql immutable as $$
  select (coalesce(mdata->>'annee','') = '' or coalesce(pdata->>'annee','') = '' or mdata->>'annee' = pdata->>'annee')
     and (jsonb_array_length(coalesce(mdata->'formations','[]'::jsonb)) = 0
          or coalesce(pdata->>'groupe','') = ''
          or (mdata->'formations') ? (pdata->>'groupe')) $$;

-- Crée (ou regroupe) une notification. Ne notifie jamais la personne qui agit.
create or replace function public.notify_user(p_user uuid, p_kind text, p_ref text, p_titre text, p_texte text, p_lien text) returns void
language plpgsql security definer set search_path = public as $$
declare k text;
begin
  if p_user is null or p_user = auth.uid() then return; end if;
  if not exists (select 1 from public.profiles where id = p_user and statut = 'actif') then return; end if;
  select id into k from public.inbox
   where user_id = p_user and kind = p_kind and ref = p_ref and lu = false order by created_at desc limit 1;
  if k is not null then
    update public.inbox set n = n + 1, created_at = now(), data = data || jsonb_build_object('titre', p_titre, 'texte', p_texte) where id = k;
  else
    insert into public.inbox(user_id, kind, ref, data)
    values (p_user, p_kind, p_ref, jsonb_build_object('titre', p_titre, 'texte', p_texte, 'lien', p_lien));
  end if;
end $$;
revoke all on function public.notify_user(uuid, text, text, text, text, text) from public, anon, authenticated;

-- ---------- Déclencheurs : ce qui est nouveau pour chacun ----------

-- Document ajouté : selon le public visé
create or replace function public.tg_notify_doc() returns trigger
language plpgsql security definer set search_path = public as $$
declare r record; t text := coalesce(new.data->>'nom', 'Document');
begin
  if new.aud like 'u:%' then
    perform public.notify_user(substr(new.aud, 3)::uuid, 'doc', 'dossier', 'Document ajouté à votre dossier', t, 'docs');
  else
    for r in select id from public.profiles where statut = 'actif' and (
        new.aud = 'tous'
        or (new.aud = 'apprenant' and role = 'apprenant')
        or (new.aud = 'staff' and role in ('admin','rh','commercial','formateur','autre'))
        or (new.aud = 'formateur' and role = 'formateur')) loop
      perform public.notify_user(r.id, 'doc', 'docs', 'Nouveau document', t, 'docs');
    end loop;
  end if;
  return new;
end $$;
drop trigger if exists notify_doc on public.docs;
create trigger notify_doc after insert on public.docs for each row execute function public.tg_notify_doc();

-- Note publiée : l'étudiant est prévenu
create or replace function public.tg_notify_eval() returns trigger
language plpgsql security definer set search_path = public as $$
declare mn text;
begin
  if new.pub and (tg_op = 'INSERT' or not old.pub) then
    select data->>'nom' into mn from public.modules where id = new.module_id;
    perform public.notify_user(new.apprenant_id, 'note', new.module_id, 'Nouvelle note', coalesce(mn, 'Module'), 'notes');
  end if;
  return new;
end $$;
drop trigger if exists notify_eval on public.evals;
create trigger notify_eval after insert or update on public.evals for each row execute function public.tg_notify_eval();

-- Relevé validé ; nouvelle demande d'inscription
create or replace function public.tg_notify_profile() returns trigger
language plpgsql security definer set search_path = public as $$
declare r record;
begin
  if tg_op = 'UPDATE' then
    if new.role = 'apprenant' and (new.data->>'valide') = 'true' and coalesce(old.data->>'valide', 'false') <> 'true' then
      perform public.notify_user(new.id, 'releve', 'releve', 'Relevé de notes validé', 'Votre relevé est disponible.', 'releve');
    end if;
  elsif new.statut = 'en_attente' then
    for r in select id from public.profiles where statut = 'actif' and (role = 'admin' or (role = 'commercial' and new.role = 'apprenant')) loop
      perform public.notify_user(r.id, 'inscription', 'inscription', 'Demande d''inscription', coalesce(new.data->>'nom', new.email), 'users');
    end loop;
  end if;
  return new;
end $$;
drop trigger if exists notify_profile on public.profiles;
create trigger notify_profile after insert or update on public.profiles for each row execute function public.tg_notify_profile();

-- Séance ajoutée, déplacée ou annulée : étudiants concernés et enseignant du module
create or replace function public.tg_notify_seance() returns trigger
language plpgsql security definer set search_path = public as $$
declare m record; r record; t text; txt text;
begin
  select * into m from public.modules where id = new.module_id;
  if not found then return new; end if;
  if tg_op = 'UPDATE' and new.data = old.data and new.module_id = old.module_id then return new; end if;
  t := case when coalesce((new.data->>'annule')::boolean, false) then 'Séance annulée' else 'Emploi du temps modifié' end;
  txt := coalesce(m.data->>'nom', 'Module') || coalesce(' · ' || nullif(new.data->>'date', ''), '');
  for r in select id from public.profiles where statut = 'actif' and role = 'apprenant' and public.applies_to(m.data, data) loop
    perform public.notify_user(r.id, 'planning', 'planning', t, txt, 'planning');
  end loop;
  perform public.notify_user(m.formateur_id, 'planning', 'planning', t, txt, 'planning');
  return new;
end $$;
drop trigger if exists notify_seance on public.seances;
create trigger notify_seance after insert or update on public.seances for each row execute function public.tg_notify_seance();

-- Cours déposé : étudiants du module
create or replace function public.tg_notify_cours() returns trigger
language plpgsql security definer set search_path = public as $$
declare m record; r record;
begin
  select * into m from public.modules where id = new.module_id;
  if not found then return new; end if;
  for r in select id from public.profiles where statut = 'actif' and role = 'apprenant' and public.applies_to(m.data, data) loop
    perform public.notify_user(r.id, 'cours', new.module_id, 'Nouveau cours', coalesce(new.data->>'titre', m.data->>'nom', 'Cours'), 'cours');
  end loop;
  return new;
end $$;
drop trigger if exists notify_cours on public.cours;
create trigger notify_cours after insert on public.cours for each row execute function public.tg_notify_cours();

-- ---------- Messagerie ----------

-- Qui peut-on contacter ? (renvoie les groupes et les personnes autorisés pour la personne connectée)
create or replace function public.list_recipients() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare me_role text := public.my_role(); g jsonb := '[]'::jsonb; p jsonb; f jsonb;
begin
  if me_role is null then return jsonb_build_object('groups', g, 'people', '[]'::jsonb); end if;
  if me_role = 'apprenant' then
    g := jsonb_build_array(jsonb_build_object('t','role','v','admin','label','La Direction'));
  else
    g := jsonb_build_array(
      jsonb_build_object('t','role','v','admin','label','La Direction'),
      jsonb_build_object('t','role','v','rh','label','Les ressources humaines'),
      jsonb_build_object('t','role','v','commercial','label','Le service commercial'),
      jsonb_build_object('t','role','v','formateur','label','Les enseignants'),
      jsonb_build_object('t','role','v','autre','label','L''autre personnel'),
      jsonb_build_object('t','role','v','staff','label','Tout le personnel'));
    if me_role = 'formateur' then g := g || jsonb_build_array(jsonb_build_object('t','role','v','mes_etudiants','label','Mes étudiants')); end if;
    if me_role in ('admin','rh','commercial') then g := g || jsonb_build_array(jsonb_build_object('t','role','v','apprenant','label','Tous les étudiants')); end if;
    if me_role = 'admin' then g := g || jsonb_build_array(jsonb_build_object('t','role','v','tous','label','Tout le monde')); end if;
    if me_role in ('admin','rh','commercial') then
      select coalesce(jsonb_agg(jsonb_build_object('t','groupe','v',x,'label','Étudiants : '||x)), '[]'::jsonb) into f
        from (select distinct data->>'groupe' as x from public.profiles where role = 'apprenant' and statut = 'actif' and coalesce(data->>'groupe','') <> '' order by 1) q;
      g := g || f;
    end if;
  end if;
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'nom', coalesce(data->>'nom', email), 'role', role) order by coalesce(data->>'nom', email)), '[]'::jsonb) into p
    from public.profiles
   where statut = 'actif' and id <> auth.uid() and (
         (me_role = 'apprenant' and role = 'admin')
      or (me_role <> 'apprenant' and (role <> 'apprenant' or me_role in ('admin','rh','commercial'))));
  return jsonb_build_object('groups', g, 'people', p);
end $$;
grant execute on function public.list_recipients() to authenticated;

-- Envoie un message. p_to : liste de {"t":"user","id":"…"} | {"t":"role","v":"…"} | {"t":"groupe","v":"…"}
create or replace function public.send_message(p_to jsonb, p_sujet text, p_corps text, p_reply_to text default null) returns int
language plpgsql security definer set search_path = public as $$
declare me_id uuid := auth.uid(); me_role text := public.my_role(); me_nom text; spec jsonb;
        ids uuid[] := '{}'; add uuid[]; thr text; orig record; label text[] := '{}'; lab text; cnt int; rid uuid; sub text; body text;
begin
  if me_role is null then raise exception 'Non autorisé'; end if;
  sub := left(trim(coalesce(p_sujet, '')), 150); body := left(trim(coalesce(p_corps, '')), 4000);
  if body = '' then raise exception 'Message vide'; end if;
  if sub = '' then sub := '(sans objet)'; end if;
  if (select count(*) from public.inbox where user_id = me_id and kind = 'sent' and created_at > now() - interval '1 hour') >= 40 then
    raise exception 'Trop de messages envoyés : réessayez plus tard';
  end if;
  select coalesce(data->>'nom', email) into me_nom from public.profiles where id = me_id;

  if p_reply_to is not null then
    -- réponse : toujours possible vers la personne qui a écrit
    select * into orig from public.inbox where id = p_reply_to and user_id = me_id and kind = 'message';
    if not found then raise exception 'Message introuvable'; end if;
    ids := array[(orig.data->>'de')::uuid]; thr := orig.data->>'thread'; label := array[orig.data->>'deNom'];
  else
    thr := gen_random_uuid()::text;
    if jsonb_typeof(p_to) <> 'array' or jsonb_array_length(p_to) = 0 or jsonb_array_length(p_to) > 20 then raise exception 'Destinataire manquant'; end if;
    for spec in select * from jsonb_array_elements(p_to) loop
      add := '{}'; lab := null;
      if spec->>'t' = 'user' then
        select array[id], coalesce(data->>'nom', email) into add, lab from public.profiles
         where id = (spec->>'id')::uuid and statut = 'actif'
           and ((me_role = 'apprenant' and role = 'admin')
             or (me_role <> 'apprenant' and (role <> 'apprenant' or me_role in ('admin','rh','commercial')
                 or (me_role = 'formateur' and exists (select 1 from public.modules m where m.formateur_id = me_id and public.applies_to(m.data, profiles.data))))));
      elsif spec->>'t' = 'role' then
        if me_role = 'apprenant' and spec->>'v' <> 'admin' then raise exception 'Destinataire non autorisé'; end if;
        if spec->>'v' = 'apprenant' and me_role not in ('admin','rh','commercial') then raise exception 'Destinataire non autorisé'; end if;
        if spec->>'v' = 'tous' and me_role <> 'admin' then raise exception 'Destinataire non autorisé'; end if;
        if spec->>'v' = 'mes_etudiants' and me_role not in ('admin','formateur') then raise exception 'Destinataire non autorisé'; end if;
        select coalesce(array_agg(id), '{}') into add from public.profiles p where statut = 'actif' and (
              (spec->>'v' = 'tous')
           or (spec->>'v' = 'staff' and role in ('admin','rh','commercial','formateur','autre'))
           or (spec->>'v' = 'mes_etudiants' and role = 'apprenant' and exists (select 1 from public.modules m where (me_role = 'admin' or m.formateur_id = me_id) and public.applies_to(m.data, p.data)))
           or (spec->>'v' in ('admin','rh','commercial','formateur','autre','apprenant') and role = spec->>'v'));
        lab := case spec->>'v' when 'admin' then 'La Direction' when 'rh' then 'Les ressources humaines' when 'commercial' then 'Le service commercial'
                 when 'formateur' then 'Les enseignants' when 'autre' then 'L''autre personnel' when 'staff' then 'Tout le personnel'
                 when 'apprenant' then 'Tous les étudiants' when 'mes_etudiants' then 'Mes étudiants' when 'tous' then 'Tout le monde' else null end;
      elsif spec->>'t' = 'groupe' then
        if me_role not in ('admin','rh','commercial') then raise exception 'Destinataire non autorisé'; end if;
        select coalesce(array_agg(id), '{}') into add from public.profiles where statut = 'actif' and role = 'apprenant' and data->>'groupe' = spec->>'v';
        lab := 'Étudiants : ' || (spec->>'v');
      end if;
      if lab is null then raise exception 'Destinataire non autorisé'; end if;
      ids := ids || add; label := label || lab;
    end loop;
  end if;

  cnt := 0;
  for rid in select distinct x from unnest(ids) x where x <> me_id loop
    insert into public.inbox(user_id, kind, ref, data) values (rid, 'message', thr,
      jsonb_build_object('thread', thr, 'sujet', sub, 'corps', body, 'de', me_id, 'deNom', me_nom, 'deRole', me_role,
                         'a', left(array_to_string(label, ', '), 200), 'lien', 'messages'));
    cnt := cnt + 1;
  end loop;
  if cnt = 0 then raise exception 'Aucun destinataire'; end if;
  insert into public.inbox(user_id, kind, ref, lu, data) values (me_id, 'sent', thr, true,
    jsonb_build_object('thread', thr, 'sujet', sub, 'corps', body, 'de', me_id, 'deNom', me_nom, 'deRole', me_role,
                       'a', left(array_to_string(label, ', '), 200), 'nb', cnt, 'lien', 'messages'));
  return cnt;
end $$;
grant execute on function public.send_message(jsonb, text, text, text) to authenticated;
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

-- ---------- Signature de présence (présence.sql) ----------
-- Signature de présence (émargement numérique).
-- À exécuter une fois dans Supabase > SQL Editor (après notifications.sql).
-- Principe : la signature d'une séance ne peut être faite QUE si l'enseignant ou la Direction a lancé la demande ;
-- les étudiants concernés et l'enseignant du module signent ensuite pendant la durée choisie.
-- Tout passe par des fonctions du serveur : personne ne peut écrire ni modifier une signature directement.

create table if not exists public.appels (
  id text primary key default gen_random_uuid()::text,
  seance_id text not null unique,
  module_id text not null,
  date text not null,                         -- date de la séance (AAAA-MM-JJ)
  debut text, fin text,
  par uuid not null,                          -- qui a lancé la demande
  par_nom text,
  ouvert_at timestamptz not null default now(),
  expire_at timestamptz not null,
  ferme_at timestamptz
);
create table if not exists public.emargements (
  appel_id text not null references public.appels(id) on delete cascade,
  user_id uuid not null,
  role text not null,
  nom text,
  signe_at timestamptz not null default now(),
  primary key (appel_id, user_id)
);
alter table public.appels enable row level security;
alter table public.emargements enable row level security;

-- Lecture seule pour l'application ; aucune écriture directe
revoke all on public.appels, public.emargements from anon, authenticated;
grant select on public.appels, public.emargements to authenticated;
grant select, insert, update, delete on public.appels, public.emargements to service_role;

drop policy if exists appels_select on public.appels;
create policy appels_select on public.appels for select to authenticated using (
  public.my_role() = 'admin' or public.teaches(module_id)
  or (public.my_role() = 'apprenant' and public.module_applies(module_id)));
drop policy if exists emarg_select on public.emargements;
create policy emarg_select on public.emargements for select to authenticated using (
  user_id = auth.uid() or public.my_role() = 'admin'
  or exists (select 1 from public.appels a where a.id = appel_id and public.teaches(a.module_id)));

-- Lancer (ou relancer) la demande de signature d'une séance : Direction (toute séance) ou enseignant du module (séance du jour)
create or replace function public.launch_presence(p_seance text, p_minutes int default 15) returns text
language plpgsql security definer set search_path = public as $$
declare s record; m record; r record; me_role text := public.my_role(); a record; mins int := least(greatest(coalesce(p_minutes, 15), 5), 180);
        d text; nm text; aid text; r2 record;
begin
  if me_role is null then raise exception 'Connexion requise'; end if;
  select * into s from public.seances where id = p_seance;
  if not found then raise exception 'Séance introuvable'; end if;
  select * into m from public.modules where id = s.module_id;
  if not found then raise exception 'Module introuvable'; end if;
  if me_role = 'admin' then null;
  elsif me_role = 'formateur' and m.formateur_id = auth.uid() then
    if s.data->>'date' <> to_char((now() at time zone 'Europe/Paris')::date, 'YYYY-MM-DD') then
      raise exception 'La signature ne peut être lancée que le jour de la séance';
    end if;
  else raise exception 'Action non autorisée'; end if;
  if coalesce((s.data->>'annule')::boolean, false) then raise exception 'Cette séance est annulée'; end if;
  select coalesce(data->>'nom', '') into nm from public.profiles where id = auth.uid();
  select * into a from public.appels where seance_id = p_seance;
  if found then
    if a.ferme_at is null and a.expire_at > now() then raise exception 'La signature est déjà ouverte'; end if;
    update public.appels set ouvert_at = now(), expire_at = now() + make_interval(mins => mins), ferme_at = null, par = auth.uid(), par_nom = nm where id = a.id;
    aid := a.id;
  else
    insert into public.appels(seance_id, module_id, date, debut, fin, par, par_nom, expire_at)
    values (p_seance, s.module_id, s.data->>'date', s.data->>'debut', s.data->>'fin', auth.uid(), nm, now() + make_interval(mins => mins))
    returning id into aid;
  end if;
  for r in select id from public.profiles where statut = 'actif' and role = 'apprenant' and public.applies_to(m.data, data) loop
    perform public.notify_user(r.id, 'presence', p_seance, 'Signature de présence', coalesce(m.data->>'nom', 'Cours') || ' — à signer maintenant', 'presence');
  end loop;
  perform public.notify_user(m.formateur_id, 'presence', p_seance, 'Signature de présence', coalesce(m.data->>'nom', 'Cours') || ' — à signer maintenant', 'presence');
  return aid;
end $$;

-- Clôturer la demande
create or replace function public.close_presence(p_appel text) returns void
language plpgsql security definer set search_path = public as $$
declare a record;
begin
  select * into a from public.appels where id = p_appel;
  if not found then raise exception 'Demande introuvable'; end if;
  if not (public.my_role() = 'admin' or public.teaches(a.module_id)) then raise exception 'Action non autorisée'; end if;
  update public.appels set ferme_at = now() where id = p_appel and ferme_at is null;
end $$;

-- Signer sa présence : étudiant concerné ou enseignant du module, uniquement pendant que la demande est ouverte
create or replace function public.sign_presence(p_appel text) returns void
language plpgsql security definer set search_path = public as $$
declare a record; me_role text := public.my_role(); nm text;
begin
  select * into a from public.appels where id = p_appel;
  if not found then raise exception 'Demande introuvable'; end if;
  if a.ferme_at is not null or a.expire_at <= now() then raise exception 'La signature est fermée'; end if;
  if me_role = 'apprenant' then
    if not public.module_applies(a.module_id) then raise exception 'Ce cours ne vous concerne pas'; end if;
  elsif me_role = 'formateur' then
    if not public.teaches(a.module_id) then raise exception 'Ce cours ne vous concerne pas'; end if;
  else raise exception 'Action non autorisée'; end if;
  select coalesce(data->>'nom', '') into nm from public.profiles where id = auth.uid();
  insert into public.emargements(appel_id, user_id, role, nom) values (p_appel, auth.uid(), me_role, nm) on conflict do nothing;
end $$;

revoke all on function public.launch_presence(text, int), public.close_presence(text), public.sign_presence(text) from public, anon;
grant execute on function public.launch_presence(text, int), public.close_presence(text), public.sign_presence(text) to authenticated;

-- ---------- Vérification des documents officiels (documents-verif.sql) ----------
-- Vérification d'authenticité des documents officiels (relevés de notes, attestations d'inscription).
-- À exécuter une fois dans Supabase > SQL Editor (après schema.sql).
--
-- Principe :
--  * chaque document émis par l'administration est enregistré ici avec un numéro lisible (DOC-2026-00123)
--    et une photographie (« contenu ») de ce qui a été émis ;
--  * le PDF porte un QR code vers la page de vérification ; cette page donne : nom, type, date, école, statut, chiffres clés (moyenne, notes par module) et l'empreinte du contenu ;
--  * personne ne peut créer, modifier ou supprimer un document directement : tout passe par les fonctions ci-dessous.

create table if not exists public.doc_compteurs (annee int primary key, n int not null default 0);
alter table public.doc_compteurs enable row level security;   -- aucune règle : table réservée aux fonctions du serveur

create table if not exists public.documents_emis (
  id uuid primary key default gen_random_uuid(),     -- identifiant public (dans le QR code), impossible à deviner
  numero text not null unique,                       -- numéro lisible, ex. DOC-2026-00123
  apprenant_id uuid not null,                        -- l'étudiant concerné
  nom text not null,                                 -- nom de l'étudiant au moment de l'émission
  type text not null check (type in ('releve', 'attestation')),
  emis_at timestamptz not null default now(),
  emis_par uuid not null,
  emis_par_nom text,
  ecole text not null default '',                    -- nom de l'école au moment de l'émission
  contenu jsonb not null default '{}'::jsonb,        -- notes, année, formation… (photographie du document)
  empreinte text,                                    -- empreinte numérique (SHA-256) du contenu : détecte toute modification
  annule boolean not null default false,
  annule_at timestamptz,
  annule_motif text
);
alter table public.documents_emis add column if not exists empreinte text;
update public.documents_emis set empreinte = encode(sha256(convert_to(contenu::text, 'UTF8')), 'hex') where empreinte is null;
create index if not exists documents_emis_app_idx on public.documents_emis (apprenant_id, emis_at desc);
alter table public.documents_emis enable row level security;

-- Lecture seule pour l'application (les droits d'écriture n'existent pas) ; le public n'a AUCUN accès direct à la table
revoke all on public.documents_emis, public.doc_compteurs from anon, authenticated;
grant select on public.documents_emis to authenticated;
grant select, insert, update, delete on public.documents_emis, public.doc_compteurs to service_role;

drop policy if exists docsemis_select on public.documents_emis;
create policy docsemis_select on public.documents_emis for select to authenticated using (
  apprenant_id = auth.uid()                 -- l'étudiant voit ses propres documents
  or public.my_role() = 'admin'             -- la Direction voit tout
  or emis_par = auth.uid());                -- le personnel voit ce qu'il a émis lui-même

-- Émettre un document : Direction (relevés et attestations) ; RH, commercial et autre personnel (attestations seulement)
create or replace function public.emettre_document(p_apprenant uuid, p_type text, p_contenu jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare me_role text := public.my_role(); stu record; an int := extract(year from (now() at time zone 'Europe/Paris'))::int;
        cnt int; sch text; d record; nm text; doc_id uuid; num text; emp text;
begin
  if me_role is null then raise exception 'Connexion requise'; end if;
  if p_type not in ('releve', 'attestation') then raise exception 'Type de document inconnu'; end if;
  if p_type = 'releve' and me_role <> 'admin' then raise exception 'Seule la Direction peut émettre un relevé de notes'; end if;
  if p_type = 'attestation' and me_role not in ('admin', 'rh', 'commercial', 'autre') then raise exception 'Action non autorisée'; end if;
  select id, data into stu from public.profiles where id = p_apprenant and role = 'apprenant';
  if not found then raise exception 'Étudiant introuvable'; end if;
  if p_contenu is null or jsonb_typeof(p_contenu) <> 'object' or length(p_contenu::text) > 60000 then raise exception 'Contenu invalide'; end if;
  -- double clic : on renvoie le document identique émis il y a moins de 10 minutes
  select id, numero, emis_at into d from public.documents_emis
   where apprenant_id = p_apprenant and type = p_type and contenu = p_contenu and not annule and emis_par = auth.uid()
     and emis_at > now() - interval '10 minutes' order by emis_at desc limit 1;
  if found then return jsonb_build_object('id', d.id, 'numero', d.numero, 'emis_at', d.emis_at, 'nouveau', false); end if;
  emp := encode(sha256(convert_to(p_contenu::text, 'UTF8')), 'hex');
  insert into public.doc_compteurs(annee, n) values (an, 1) on conflict (annee) do update set n = public.doc_compteurs.n + 1 returning doc_compteurs.n into cnt;
  num := 'DOC-' || an || '-' || lpad(cnt::text, 5, '0');
  select coalesce(data->>'nom', '') into nm from public.profiles where id = auth.uid();
  select coalesce(data->>'nom', '') into sch from public.settings where key = 'main';
  insert into public.documents_emis(numero, apprenant_id, nom, type, emis_par, emis_par_nom, ecole, contenu, empreinte)
  values (num, p_apprenant, coalesce(stu.data->>'nom', ''), p_type, auth.uid(), nm, coalesce(sch, ''), p_contenu, emp)
  returning id into doc_id;
  return jsonb_build_object('id', doc_id, 'numero', num, 'emis_at', now(), 'nouveau', true, 'empreinte', emp);
end $$;

-- Annuler un document (Direction) : la page de vérification l'indiquera
create or replace function public.annuler_document(p_id uuid, p_motif text default '') returns void
language plpgsql security definer set search_path = public as $$
begin
  if public.my_role() is distinct from 'admin' then raise exception 'Action non autorisée'; end if;
  update public.documents_emis set annule = true, annule_at = now(), annule_motif = left(coalesce(p_motif, ''), 200)
   where id = p_id and not annule;
  if not found then raise exception 'Document introuvable ou déjà annulé'; end if;
end $$;

-- Page publique de vérification : accessible SANS compte, uniquement avec l'identifiant (UUID) du QR code.
-- Elle renvoie les informations d'identité du document et ses chiffres clés (formation, année, moyenne, notes par module),
-- pour que la personne qui vérifie puisse les comparer avec le document qu'elle a en main (une note modifiée se voit tout de suite).
create or replace function public.verifier_document(p_id text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare d record; u uuid; res jsonb;
begin
  begin u := p_id::uuid; exception when others then return jsonb_build_object('trouve', false); end;
  select numero, type, emis_at, ecole, nom, annule, annule_at, contenu, empreinte into d from public.documents_emis where id = u;
  if not found then return jsonb_build_object('trouve', false); end if;
  if d.type = 'releve' then
    res := jsonb_build_object('formation', d.contenu->>'groupe', 'annee_etudes', d.contenu->>'annee', 'annee', d.contenu->>'ay',
             'moyenne', d.contenu->'g',
             'modules', coalesce((select jsonb_agg(jsonb_build_object('nom', m->>'nom', 'coef', m->'coef', 'avg', m->'avg'))
                                    from jsonb_array_elements(case when jsonb_typeof(d.contenu->'ms') = 'array' then d.contenu->'ms' else '[]'::jsonb end) m), '[]'::jsonb));
  else
    res := jsonb_build_object('annee', d.contenu->>'ay');
  end if;
  return jsonb_build_object('trouve', true, 'numero', d.numero, 'type', d.type, 'emis_at', d.emis_at, 'ecole', d.ecole,
                            'nom', d.nom, 'annule', d.annule, 'annule_at', d.annule_at,
                            'empreinte', coalesce(d.empreinte, encode(sha256(convert_to(d.contenu::text, 'UTF8')), 'hex')), 'resume', res);
end $$;

revoke all on function public.emettre_document(uuid, text, jsonb), public.annuler_document(uuid, text), public.verifier_document(text) from public, anon, authenticated;
grant execute on function public.emettre_document(uuid, text, jsonb), public.annuler_document(uuid, text) to authenticated;
grant execute on function public.verifier_document(text) to anon, authenticated;


-- ===== Droits étendus (délégation de la Direction) =====
-- Droits étendus : la Direction peut déléguer « presque tous » ses droits à une personne du personnel
-- (RH, commercial, enseignant, autre). La personne agit alors comme la Direction, SAUF pour :
--   les paramètres de l'école (hors cachet et signature), la clôture d'année (archives),
--   les droits accordés aux autres, et les comptes de la Direction (création, modification, mot de passe).
-- À exécuter une fois dans Supabase (SQL Editor). Sans danger si exécuté plusieurs fois.

-- Rôle réel de la personne connectée (sans délégation)
create or replace function public.real_role() returns text
language sql stable security definer set search_path = public as
$$ select role from public.profiles where id = auth.uid() and statut = 'actif' $$;
grant execute on function public.real_role() to authenticated;

-- Rôle « effectif » : une personne déléguée est traitée comme la Direction par toutes les règles existantes
create or replace function public.my_role() returns text
language sql stable security definer set search_path = public as
$$ select case when role in ('rh','commercial','formateur','autre') and (data->>'deleg') = 'true' then 'admin' else role end
   from public.profiles where id = auth.uid() and statut = 'actif' $$;

-- Un délégué ne gère jamais un compte de la Direction (seule la vraie Direction le peut)
create or replace function public.can_manage(target text) returns boolean
language sql stable security definer set search_path = public as
$$ select case public.my_role()
     when 'admin' then (target <> 'admin' or public.real_role() = 'admin')
     when 'rh' then target in ('rh','commercial','formateur','autre')
     when 'commercial' then target = 'apprenant'
     else false end $$;

-- Les droits (conventions, planning, signature, délégation) ne sont accordés que par la vraie Direction
create or replace function public.profiles_guard() returns trigger
language plpgsql security definer set search_path = public as $$
declare keep text[] := array['prenom','nomfam','nom','fonction','naissance','avatar','avatarSkip','photo'];
begin
  if current_setting('notia.bypass', true) = '1' or auth.uid() is null then return new; end if;
  if ((new.data->'peutConv') is distinct from (old.data->'peutConv') or (new.data->'peutPlan') is distinct from (old.data->'peutPlan') or (new.data->'peutSign') is distinct from (old.data->'peutSign') or (new.data->'deleg') is distinct from (old.data->'deleg')) and public.real_role() is distinct from 'admin' then raise exception 'Droit réservé à la Direction'; end if;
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

-- Paramètres de l'école : vraie Direction ; le cachet et la signature restent accessibles à qui a le droit
drop policy if exists settings_write on public.settings;
create policy settings_write on public.settings for all to authenticated
  using (public.real_role() = 'admin' or (key = 'signature' and public.can_sign()))
  with check (public.real_role() = 'admin' or (key = 'signature' and public.can_sign()));

-- Clôture d'année (archives) : vraie Direction seulement
drop policy if exists archive_write on public.archive_rows;
create policy archive_write on public.archive_rows for all to authenticated
  using (public.real_role() = 'admin') with check (public.real_role() = 'admin');


-- ===== Assistant IA =====
-- Assistant IA : compteur de questions par personne et par jour (limite de coût). À exécuter une fois dans Supabase (SQL Editor).
create table if not exists public.assistant_usage (
  user_id uuid not null,
  day date not null,
  n int not null default 0,
  primary key (user_id, day)
);
alter table public.assistant_usage enable row level security;
-- Aucun accès direct pour l'application : seule la fonction Edge (clé de service) lit et écrit ce compteur.
grant select, insert, update on public.assistant_usage to service_role;
