-- Excellentia Campus : justificatifs d'absence + attestation d'assiduité
-- À exécuter UNE fois dans Supabase : SQL Editor > New query > coller > Run.
-- (Exécuter d'abord presence-retard.sql si ce n'est pas déjà fait.)

create table if not exists public.justifs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  user_nom text,
  appel_id text not null references public.appels(id) on delete cascade,
  date text,
  module_id text,
  motif text,
  commentaire text,
  file_name text,
  file_type text,
  file_data text,                      -- photo réduite ou PDF (visible uniquement par l'étudiant et la Direction)
  statut text not null default 'attente' check (statut in ('attente', 'accepte', 'refuse')),
  reponse text,
  decide_par uuid,
  decide_par_nom text,
  created_at timestamptz not null default now(),
  decided_at timestamptz,
  unique (appel_id, user_id)
);
alter table public.justifs enable row level security;
revoke all on public.justifs from anon, authenticated;
grant select on public.justifs to authenticated;
grant select, insert, update, delete on public.justifs to service_role;

drop policy if exists justifs_select on public.justifs;
create policy justifs_select on public.justifs for select to authenticated using (
  user_id = auth.uid() or public.my_role() = 'admin');

-- L'étudiant envoie (ou renvoie après un refus) un justificatif pour une séance clôturée où il n'a pas signé
create or replace function public.submit_justif(p_appel text, p_motif text, p_comment text default '',
  p_file_name text default null, p_file_type text default null, p_file_data text default null) returns void
language plpgsql security definer set search_path = public as $$
declare a record; nm text; ex record;
begin
  if public.my_role() is distinct from 'apprenant' then raise exception 'Action non autorisée'; end if;
  select * into a from public.appels where id = p_appel;
  if not found then raise exception 'Séance introuvable'; end if;
  if not public.module_applies(a.module_id) then raise exception 'Ce cours ne vous concerne pas'; end if;
  if exists (select 1 from public.emargements where appel_id = p_appel and user_id = auth.uid()) then
    raise exception 'Vous avez signé cette séance'; end if;
  if a.ferme_at is null and a.expire_at > now() then raise exception 'La signature est encore ouverte'; end if;
  if p_file_data is not null then
    if length(p_file_data) > 9000000 then raise exception 'Fichier trop lourd'; end if;
    if p_file_type not in ('image/jpeg', 'image/png', 'application/pdf') then raise exception 'Format non pris en charge'; end if;
    if p_file_data not like 'data:%;base64,%' then raise exception 'Fichier invalide'; end if;
  end if;
  if coalesce(p_file_data, '') = '' and coalesce(trim(p_comment), '') = '' then
    raise exception 'Joignez un justificatif ou expliquez la situation'; end if;
  select * into ex from public.justifs where appel_id = p_appel and user_id = auth.uid();
  if found and ex.statut <> 'refuse' then raise exception 'Une demande existe déjà pour cette séance'; end if;
  select coalesce(data->>'nom', '') into nm from public.profiles where id = auth.uid();
  insert into public.justifs(user_id, user_nom, appel_id, date, module_id, motif, commentaire, file_name, file_type, file_data)
  values (auth.uid(), nm, p_appel, a.date, a.module_id, left(coalesce(p_motif, 'Autre'), 80), left(coalesce(p_comment, ''), 500),
          left(p_file_name, 120), p_file_type, p_file_data)
  on conflict (appel_id, user_id) do update set motif = excluded.motif, commentaire = excluded.commentaire,
    file_name = excluded.file_name, file_type = excluded.file_type, file_data = excluded.file_data,
    statut = 'attente', reponse = null, decide_par = null, decide_par_nom = null, decided_at = null, created_at = now();
end $$;

-- La Direction accepte ou refuse
create or replace function public.decide_justif(p_id uuid, p_ok boolean, p_reponse text default '') returns void
language plpgsql security definer set search_path = public as $$
declare nm text;
begin
  if public.my_role() is distinct from 'admin' then raise exception 'Action non autorisée'; end if;
  select coalesce(data->>'nom', '') into nm from public.profiles where id = auth.uid();
  update public.justifs set statut = case when p_ok then 'accepte' else 'refuse' end, reponse = left(coalesce(p_reponse, ''), 300),
    decide_par = auth.uid(), decide_par_nom = nm, decided_at = now() where id = p_id;
  if not found then raise exception 'Demande introuvable'; end if;
end $$;

grant execute on function public.submit_justif(text, text, text, text, text, text) to authenticated;
grant execute on function public.decide_justif(uuid, boolean, text) to authenticated;

-- Attestation d'assiduité : nouveau type de document émis (avec numéro et QR de vérification)
alter table public.documents_emis drop constraint if exists documents_emis_type_check;
alter table public.documents_emis add constraint documents_emis_type_check check (type in ('releve', 'attestation', 'assiduite'));

create or replace function public.emettre_document(p_apprenant uuid, p_type text, p_contenu jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare me_role text := public.my_role(); stu record; an int := extract(year from (now() at time zone 'Europe/Paris'))::int;
        cnt int; sch text; d record; nm text; doc_id uuid; num text; emp text;
begin
  if me_role is null then raise exception 'Connexion requise'; end if;
  if p_type not in ('releve', 'attestation', 'assiduite') then raise exception 'Type de document inconnu'; end if;
  if p_type = 'releve' and me_role <> 'admin' then raise exception 'Seule la Direction peut émettre un relevé de notes'; end if;
  if p_type in ('attestation', 'assiduite') and me_role not in ('admin', 'rh', 'commercial', 'autre') then raise exception 'Action non autorisée'; end if;
  select id, data into stu from public.profiles where id = p_apprenant and role = 'apprenant';
  if not found then raise exception 'Étudiant introuvable'; end if;
  if p_contenu is null or jsonb_typeof(p_contenu) <> 'object' or length(p_contenu::text) > 60000 then raise exception 'Contenu invalide'; end if;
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
