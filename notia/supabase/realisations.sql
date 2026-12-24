-- Excellentia Campus : « Réalisations » des étudiants (portfolio : photos et PDF de leurs travaux)
-- À exécuter UNE fois dans Supabase : SQL Editor > New query > coller > Run.
-- L'étudiant dépose ses travaux ; il les voit, ainsi que la Direction et l'enseignant de la matière concernée.
-- L'enseignant (ou la Direction) peut laisser un commentaire que l'étudiant voit.

create table if not exists public.realisations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  user_nom text,
  module_id text,                       -- matière concernée (facultatif)
  titre text not null,
  description text,
  file_name text,
  file_type text,
  file_data text,                       -- photo réduite ou PDF
  thumb text,                           -- petite image d'aperçu
  commentaire text,
  commente_par_nom text,
  commente_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists realisations_user on public.realisations(user_id);
alter table public.realisations enable row level security;
revoke all on public.realisations from anon, authenticated;
grant select on public.realisations to authenticated;
grant select, insert, update, delete on public.realisations to service_role;

drop policy if exists realisations_select on public.realisations;
create policy realisations_select on public.realisations for select to authenticated using (
  user_id = auth.uid()
  or public.my_role() = 'admin'
  or (public.my_role() = 'formateur' and module_id in (select id from public.modules where formateur_id = auth.uid())));

-- L'étudiant ajoute une réalisation
create or replace function public.add_realisation(p_titre text, p_desc text default '', p_module text default null,
  p_file_name text default null, p_file_type text default null, p_file_data text default null, p_thumb text default null) returns void
language plpgsql security definer set search_path = public as $$
declare nm text; fid uuid; mn text;
begin
  if public.my_role() is distinct from 'apprenant' then raise exception 'Action non autorisée'; end if;
  if coalesce(trim(p_titre), '') = '' then raise exception 'Donnez un titre à votre réalisation'; end if;
  if p_file_data is null or p_file_data = '' then raise exception 'Joignez une photo ou un PDF'; end if;
  if length(p_file_data) > 9000000 then raise exception 'Fichier trop lourd'; end if;
  if p_file_type not in ('image/jpeg', 'image/png', 'application/pdf') then raise exception 'Format non pris en charge'; end if;
  if p_file_data not like 'data:%;base64,%' then raise exception 'Fichier invalide'; end if;
  if p_thumb is not null and (length(p_thumb) > 200000 or p_thumb not like 'data:image/%;base64,%') then raise exception 'Aperçu invalide'; end if;
  if (select count(*) from public.realisations where user_id = auth.uid() and created_at > now() - interval '1 hour') >= 20 then
    raise exception 'Trop d''envois, réessayez plus tard'; end if;
  select coalesce(data->>'nom', '') into nm from public.profiles where id = auth.uid();
  insert into public.realisations(user_id, user_nom, module_id, titre, description, file_name, file_type, file_data, thumb)
  values (auth.uid(), nm, nullif(p_module, ''), left(trim(p_titre), 120), left(coalesce(p_desc, ''), 800), left(p_file_name, 120), p_file_type, p_file_data, p_thumb);
  if nullif(p_module, '') is not null then
    select formateur_id, data->>'nom' into fid, mn from public.modules where id = p_module;
    if fid is not null then perform public.notify_user(fid, 'doc', 'real-' || auth.uid()::text, 'Nouvelle réalisation', nm || ' — ' || left(trim(p_titre), 60), 'realisations'); end if;
  end if;
end $$;

-- L'étudiant supprime sa réalisation (la Direction peut aussi)
create or replace function public.delete_realisation(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if public.my_role() is null then raise exception 'Connexion requise'; end if;
  delete from public.realisations where id = p_id and (user_id = auth.uid() or public.my_role() = 'admin');
  if not found then raise exception 'Réalisation introuvable'; end if;
end $$;

-- L'enseignant de la matière ou la Direction laisse un commentaire
create or replace function public.comment_realisation(p_id uuid, p_comment text) returns void
language plpgsql security definer set search_path = public as $$
declare r record; nm text; ok boolean;
begin
  select * into r from public.realisations where id = p_id;
  if not found then raise exception 'Réalisation introuvable'; end if;
  ok := public.my_role() = 'admin'
     or (public.my_role() = 'formateur' and r.module_id in (select id from public.modules where formateur_id = auth.uid()));
  if not ok then raise exception 'Action non autorisée'; end if;
  select coalesce(data->>'nom', '') into nm from public.profiles where id = auth.uid();
  update public.realisations set commentaire = left(coalesce(p_comment, ''), 800), commente_par_nom = nm, commente_at = now() where id = p_id;
  perform public.notify_user(r.user_id, 'doc', 'real-' || p_id::text, 'Commentaire sur votre réalisation', left(r.titre, 60), 'docs');
end $$;

grant execute on function public.add_realisation(text, text, text, text, text, text, text) to authenticated;
grant execute on function public.delete_realisation(uuid) to authenticated;
grant execute on function public.comment_realisation(uuid, text) to authenticated;
