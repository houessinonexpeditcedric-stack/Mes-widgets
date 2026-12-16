-- Excellentia Campus : avis (satisfaction) et réclamations des étudiants — aide pour Qualiopi
-- À exécuter UNE fois dans Supabase : SQL Editor > New query > coller > Run.
-- Une seule table : un « retour » est soit un avis (note de 1 à 5 + commentaire), soit une réclamation.

create table if not exists public.retours (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  user_nom text,
  type text not null check (type in ('avis', 'reclamation')),
  module_id text,                       -- matière concernée (vide = l'école en général)
  note int check (note between 1 and 5),
  texte text,
  statut text not null default 'recu' check (statut in ('recu', 'traite')),
  reponse text,
  traite_par_nom text,
  created_at timestamptz not null default now(),
  traite_at timestamptz
);
-- un seul avis par étudiant et par matière (il peut le modifier)
create unique index if not exists retours_avis_uniq on public.retours (user_id, coalesce(module_id, '')) where type = 'avis';

alter table public.retours enable row level security;
revoke all on public.retours from anon, authenticated;
grant select on public.retours to authenticated;
grant select, insert, update, delete on public.retours to service_role;

drop policy if exists retours_select on public.retours;
create policy retours_select on public.retours for select to authenticated using (
  user_id = auth.uid() or public.my_role() = 'admin');

-- L'étudiant envoie un avis ou une réclamation
create or replace function public.submit_retour(p_type text, p_module text default null, p_note int default null, p_texte text default '')
returns void language plpgsql security definer set search_path = public as $$
declare nm text; t text := left(coalesce(trim(p_texte), ''), 1000);
begin
  if public.my_role() is distinct from 'apprenant' then raise exception 'Action non autorisée'; end if;
  if p_type not in ('avis', 'reclamation') then raise exception 'Type inconnu'; end if;
  if p_type = 'avis' and (p_note is null or p_note < 1 or p_note > 5) then raise exception 'Choisissez une note de 1 à 5'; end if;
  if p_type = 'reclamation' and t = '' then raise exception 'Expliquez votre réclamation'; end if;
  if (select count(*) from public.retours where user_id = auth.uid() and created_at > now() - interval '1 hour') >= 10 then
    raise exception 'Trop de messages envoyés, réessayez plus tard'; end if;
  select coalesce(data->>'nom', '') into nm from public.profiles where id = auth.uid();
  if p_type = 'avis' then
    insert into public.retours(user_id, user_nom, type, module_id, note, texte)
    values (auth.uid(), nm, 'avis', nullif(p_module, ''), p_note, t)
    on conflict (user_id, coalesce(module_id, '')) where type = 'avis'
    do update set note = excluded.note, texte = excluded.texte, created_at = now();
  else
    insert into public.retours(user_id, user_nom, type, texte) values (auth.uid(), nm, 'reclamation', t);
  end if;
end $$;

-- La Direction répond à une réclamation (elle passe à « traitée »)
create or replace function public.traiter_retour(p_id uuid, p_reponse text default '') returns void
language plpgsql security definer set search_path = public as $$
declare nm text;
begin
  if public.my_role() is distinct from 'admin' then raise exception 'Action non autorisée'; end if;
  select coalesce(data->>'nom', '') into nm from public.profiles where id = auth.uid();
  update public.retours set statut = 'traite', reponse = left(coalesce(p_reponse, ''), 1000), traite_par_nom = nm, traite_at = now()
   where id = p_id and type = 'reclamation';
  if not found then raise exception 'Réclamation introuvable'; end if;
end $$;

grant execute on function public.submit_retour(text, text, int, text) to authenticated;
grant execute on function public.traiter_retour(uuid, text) to authenticated;
