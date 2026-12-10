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
