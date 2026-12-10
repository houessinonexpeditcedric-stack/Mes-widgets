-- Test serveur : appréciation générale (module_id = '_general') écrite par les enseignants qui ont l'étudiant.
\set ON_ERROR_STOP off
\pset format unaligned
\pset tuples_only on
\i /tmp/stub.sql
\i /home/user/Mes-widgets/notia/supabase/schema.sql
insert into auth.users(id,email,raw_user_meta_data) values ('00000000-0000-0000-0000-0000000000a1','dir@ecole.fr','{"prenom":"M","nomfam":"D","nom":"Marianne D"}');
\set adm '00000000-0000-0000-0000-0000000000a1'
set role authenticated; select set_config('request.jwt.claim.sub',:'adm',false);
insert into settings(key,is_public,data) values ('main',true,'{"codeRequis":false,"nom":"Ecole Test"}');
select public.admin_create_user('awa@ex.fr','secret12','apprenant','{"nom":"Awa D","groupe":"BTS","annee":"1re année"}'::jsonb) as a \gset
select public.admin_create_user('bob@ex.fr','secret12','apprenant','{"nom":"Bob E","groupe":"BTS","annee":"2e année"}'::jsonb) as b \gset
select public.admin_create_user('p1@ex.fr','secret12','formateur','{"nom":"Prof Un"}'::jsonb) as p1 \gset
select public.admin_create_user('p2@ex.fr','secret12','formateur','{"nom":"Prof Deux"}'::jsonb) as p2 \gset
insert into modules(id,formateur_id,data) values ('m1',:'p1','{"nom":"Gestion","annee":"1re année","formations":["BTS"]}'),('m2',:'p2','{"nom":"Droit","annee":"2e année","formations":["BTS"]}');
reset role;
\set VERBOSITY terse
-- Prof 1 enseigne en 1re année : peut écrire pour Awa, pas pour Bob
set role authenticated; select set_config('request.jwt.claim.sub',:'p1',false);
insert into apps(id,apprenant_id,module_id,data) values ('g1',:'a','_general','{"text":"Sérieuse et investie","ay":"2026-2027"}');
select 'prof 1 écrit pour Awa (attendu 1):', count(*) from apps where id='g1';
select 'prof 1 pour Bob (attendu erreur):'; insert into apps(id,apprenant_id,module_id,data) values ('g2',:'b','_general','{"text":"x"}');
select 'prof 1 ne peut pas modifier un autre module (attendu erreur):'; insert into apps(id,apprenant_id,module_id,data) values ('g3',:'a','m2','{"text":"x"}');
select 'prof 1 appréciation de son module (attendu 1):'; insert into apps(id,apprenant_id,module_id,data) values ('g4',:'a','m1','{"text":"Bon travail"}'); select count(*) from apps where id='g4';
reset role;
-- Prof 2 (2e année) : ne voit pas l'appréciation d'Awa et ne peut pas écrire pour elle
set role authenticated; select set_config('request.jwt.claim.sub',:'p2',false);
select 'prof 2 ne voit pas celle d''Awa (attendu 0):', count(*) from apps where id='g1';
select 'prof 2 ne peut pas écrire pour Awa (attendu erreur):'; insert into apps(id,apprenant_id,module_id,data) values ('g5',:'a','_general','{"text":"x"}');
select 'prof 2 écrit pour Bob (attendu 1):'; insert into apps(id,apprenant_id,module_id,data) values ('g6',:'b','_general','{"text":"Très bon"}'); select count(*) from apps where id='g6';
reset role;
-- Étudiants
set role authenticated; select set_config('request.jwt.claim.sub',:'a',false);
select 'Awa voit ses appréciations (attendu 2):', count(*) from apps;
select 'Awa ne peut pas écrire (attendu erreur):'; insert into apps(id,apprenant_id,module_id,data) values ('g7',:'a','_general','{"text":"Excellente"}');
reset role;
set role authenticated; select set_config('request.jwt.claim.sub',:'b',false);
select 'Bob ne voit pas celles d''Awa (attendu 1):', count(*) from apps;
reset role;
-- Direction
set role authenticated; select set_config('request.jwt.claim.sub',:'adm',false);
select 'Direction voit tout (attendu 3):', count(*) from apps;
reset role;
-- La modification remet le relevé en attente de validation
update profiles set data = jsonb_set(data,'{valide}','true') where id=:'a';
set role authenticated; select set_config('request.jwt.claim.sub',:'p1',false);
update apps set data = jsonb_set(data,'{text}','"Mise à jour"') where id='g1';
reset role;
select 'validation remise à zéro (attendu f):', coalesce((select data->>'valide' from profiles where id=:'a'),'f');
