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
