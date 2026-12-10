-- Test serveur : documents officiels émis + vérification publique.
\set ON_ERROR_STOP off
\pset format unaligned
\pset tuples_only on
\i /tmp/stub.sql
\i /home/user/Mes-widgets/notia/supabase/schema.sql
insert into auth.users(id,email,raw_user_meta_data) values ('00000000-0000-0000-0000-0000000000a1','dir@ecole.fr','{"prenom":"M","nomfam":"D","nom":"Marianne D"}');
\set adm '00000000-0000-0000-0000-0000000000a1'
set role authenticated; select set_config('request.jwt.claim.sub',:'adm',false);
insert into settings(key,is_public,data) values ('main',true,'{"codeRequis":false,"nom":"Ecole Test"}');
select public.admin_create_user('awa@ex.fr','secret12','apprenant','{"nom":"Awa D","groupe":"BTS","annee":"1re année"}'::jsonb) as stu \gset
select public.admin_create_user('bob@ex.fr','secret12','apprenant','{"nom":"Bob E","groupe":"BTS","annee":"1re année"}'::jsonb) as stu2 \gset
select public.admin_create_user('prof@ex.fr','secret12','formateur','{"nom":"Prof P"}'::jsonb) as prof \gset
select public.admin_create_user('rh@ex.fr','secret12','rh','{"nom":"Rita RH"}'::jsonb) as rh \gset
reset role;
\i /home/user/Mes-widgets/notia/supabase/documents-verif.sql
\set VERBOSITY terse

-- La Direction émet un relevé et une attestation
set role authenticated; select set_config('request.jwt.claim.sub',:'adm',false);
select public.emettre_document(:'stu','releve','{"ms":[{"nom":"Algo","avg":14}],"g":14}'::jsonb)->>'numero' as n1 \gset
select 'numero relevé (attendu DOC-AAAA-00001):', :'n1';
select public.emettre_document(:'stu','attestation','{"ay":"2026-2027"}'::jsonb)->>'numero' as n2 \gset
select 'numero attestation (attendu ...-00002):', :'n2';
select 'double clic : même document (attendu nouveau=f):', (public.emettre_document(:'stu','attestation','{"ay":"2026-2027"}'::jsonb)->>'nouveau');
select 'type inconnu (attendu erreur):'; select public.emettre_document(:'stu','diplome','{}'::jsonb);
select 'étudiant inexistant (attendu erreur):'; select public.emettre_document(:'prof','attestation','{}'::jsonb);
select id as did from documents_emis where type='releve' \gset
reset role;

-- RH : attestation oui, relevé non
set role authenticated; select set_config('request.jwt.claim.sub',:'rh',false);
select 'RH attestation (attendu numéro):', public.emettre_document(:'stu2','attestation','{"ay":"2026-2027"}'::jsonb)->>'numero';
select 'RH relevé refusé (attendu erreur):'; select public.emettre_document(:'stu2','releve','{}'::jsonb);
select 'RH voit seulement ce qu''il a émis (attendu 1):', count(*) from documents_emis;
-- Enseignant : rien
select set_config('request.jwt.claim.sub',:'prof',false);
select 'enseignant refusé (attendu erreur):'; select public.emettre_document(:'stu','attestation','{}'::jsonb);
select 'enseignant ne voit aucun document (attendu 0):', count(*) from documents_emis;
-- Étudiante : voit ses 2 documents, pas ceux de Bob, ne peut rien écrire
select set_config('request.jwt.claim.sub',:'stu',false);
select 'Awa voit ses documents (attendu 2):', count(*) from documents_emis;
select 'Awa ne peut pas émettre (attendu erreur):'; select public.emettre_document(:'stu','attestation','{}'::jsonb);
select 'insert direct refusé (attendu erreur):'; insert into documents_emis(numero,apprenant_id,nom,type,emis_par,contenu) values ('DOC-X',:'stu','x','releve',:'stu','{}');
select 'update direct refusé (attendu erreur):'; update documents_emis set nom='Faux';
select 'delete direct refusé (attendu erreur):'; delete from documents_emis;
select 'Awa ne peut pas annuler (attendu erreur):'; select public.annuler_document(:'did'::uuid,'x');
reset role;
select 'documents intacts (attendu 3):', count(*) from documents_emis;

-- Public (sans compte) : vérification par identifiant uniquement
set role anon;
select 'public : document trouvé (attendu t Ecole Test Awa D releve):', r->>'trouve', r->>'ecole', r->>'nom', r->>'type' from (select public.verifier_document(:'did') r) q;
select 'public : clés renvoyées (attendu annule,annule_at,ecole,emis_at,empreinte,nom,numero,resume,trouve,type):', (select string_agg(k, ',' order by k) from jsonb_object_keys(public.verifier_document(:'did')) k);
select 'public : empreinte SHA-256 de 64 caractères hexadécimaux (attendu t):', (r->>'empreinte') ~ '^[0-9a-f]{64}$' from (select public.verifier_document(:'did') r) q;
select 'public : le résumé donne la moyenne et les modules (attendu t t):', (r->'resume') ? 'moyenne', jsonb_typeof(r->'resume'->'modules') = 'array' from (select public.verifier_document(:'did') r) q;
select 'public : le résumé ne contient pas de données privées (attendu clés):', (select string_agg(k, ',' order by k) from jsonb_object_keys(public.verifier_document(:'did')->'resume') k);
select 'public : inconnu (attendu f):', public.verifier_document('00000000-0000-0000-0000-000000000000')->>'trouve';
select 'public : identifiant invalide (attendu f):', public.verifier_document('pas-un-uuid')->>'trouve';
select 'public : recherche par numéro impossible (attendu f):', public.verifier_document(:'n1')->>'trouve';
select 'public : lecture directe de la table refusée (attendu erreur):'; select count(*) from documents_emis;
select 'public : émission refusée (attendu erreur):'; select public.emettre_document(:'stu','attestation','{}'::jsonb);
reset role;

-- Annulation par la Direction
set role authenticated; select set_config('request.jwt.claim.sub',:'adm',false);
select 'annulation:'; select public.annuler_document(:'did'::uuid,'Erreur de saisie');
reset role;
set role anon;
select 'public : document annulé (attendu t t):', r->>'trouve', r->>'annule' from (select public.verifier_document(:'did') r) q;
reset role;
select 'compteur de l''année (attendu 3):', n from doc_compteurs;
