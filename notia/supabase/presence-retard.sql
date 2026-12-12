-- Retards et corrections de présence.
-- À exécuter UNE FOIS dans Supabase > SQL Editor (après presence.sql et presence-signature.sql). Sans danger si relancé.
--  1) un étudiant qui signe plus de 15 minutes après le début de la séance est marqué « en retard » (colonne retard = minutes) ;
--  2) l'enseignant du module ou la Direction peut marquer un étudiant présent ou en retard (étudiant arrivé après la clôture).

alter table public.emargements add column if not exists retard int not null default 0;
alter table public.emargements add column if not exists manuel boolean not null default false;
alter table public.emargements add column if not exists par_nom text;

drop function if exists public.sign_presence(text, text);
create or replace function public.sign_presence(p_appel text, p_sig text default null) returns void
language plpgsql security definer set search_path = public as $$
declare a record; me_role text := public.my_role(); nm text; s text := null; late int := 0; mins int;
begin
  select * into a from public.appels where id = p_appel;
  if not found then raise exception 'Demande introuvable'; end if;
  if a.ferme_at is not null or a.expire_at <= now() then raise exception 'La signature est fermée'; end if;
  if me_role = 'apprenant' then
    if not public.module_applies(a.module_id) then raise exception 'Ce cours ne vous concerne pas'; end if;
    begin
      mins := floor(extract(epoch from ((now() at time zone 'Europe/Paris') - ((a.date || ' ' || coalesce(a.debut, '00:00'))::timestamp))) / 60)::int;
      if mins > 15 then late := mins; end if;
    exception when others then late := 0; end;
  elsif me_role = 'formateur' then
    if not public.teaches(a.module_id) then raise exception 'Ce cours ne vous concerne pas'; end if;
  else raise exception 'Action non autorisée'; end if;
  if p_sig is not null and p_sig like 'data:image/png;base64,%' and length(p_sig) <= 120000 then s := p_sig; end if;
  select coalesce(data->>'nom', '') into nm from public.profiles where id = auth.uid();
  insert into public.emargements(appel_id, user_id, role, nom, sig, retard) values (p_appel, auth.uid(), me_role, nm, s, late) on conflict do nothing;
end $$;

-- Marquer un étudiant présent (ou en retard) après coup : Direction ou enseignant du module
create or replace function public.mark_presence(p_appel text, p_user uuid, p_retard int default 0) returns void
language plpgsql security definer set search_path = public as $$
declare a record; nm text; byname text;
begin
  select * into a from public.appels where id = p_appel;
  if not found then raise exception 'Demande introuvable'; end if;
  if not (public.my_role() = 'admin' or public.teaches(a.module_id)) then raise exception 'Action non autorisée'; end if;
  if not exists (select 1 from public.profiles where id = p_user and role = 'apprenant' and statut = 'actif') then raise exception 'Étudiant introuvable'; end if;
  select coalesce(data->>'nom', '') into nm from public.profiles where id = p_user;
  select coalesce(data->>'nom', '') into byname from public.profiles where id = auth.uid();
  insert into public.emargements(appel_id, user_id, role, nom, retard, manuel, par_nom)
    values (p_appel, p_user, 'apprenant', nm, greatest(coalesce(p_retard, 0), 0), true, byname)
    on conflict (appel_id, user_id) do update set retard = greatest(coalesce(p_retard, 0), 0), manuel = true, par_nom = byname;
end $$;

revoke all on function public.sign_presence(text, text), public.mark_presence(text, uuid, int) from public, anon;
grant execute on function public.sign_presence(text, text), public.mark_presence(text, uuid, int) to authenticated;
