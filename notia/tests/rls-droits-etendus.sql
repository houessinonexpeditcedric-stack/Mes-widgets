-- Test serveur : droits étendus (délégation de la Direction).
\set ON_ERROR_STOP off
\pset format unaligned
\pset tuples_only on
\i /tmp/stub.sql
\i /home/user/Mes-widgets/notia/supabase/schema.sql
insert into auth.users(id,email,raw_user_meta_data) values ('00000000-0000-0000-0000-0000000000a1','dir@ecole.fr','{"prenom":"M","nomfam":"D","nom":"Marianne D"}');
\set adm '00000000-0000-0000-0000-0000000000a1'
set role authenticated; select set_config('request.jwt.claim.sub',:'adm',false);
insert into settings(key,is_public,data) values ('main',true,'{"codeRequis":false,"nom":"Ecole Test"}');
select public.admin_create_user('rh@ex.fr','secret12','rh','{"nom":"Rita RH"}'::jsonb) as rh \gset
select public.admin_create_user('awa@ex.fr','secret12','apprenant','{"nom":"Awa D","groupe":"BTS","annee":"1re année"}'::jsonb) as a \gset
insert into modules(id,formateur_id,data) values ('m1',null,'{"nom":"Gestion"}');
reset role;
\set VERBOSITY terse
-- RH sans délégation
set role authenticated; select set_config('request.jwt.claim.sub',:'rh',false);
select 'RH sans délégation : rôle effectif rh (attendu rh):', public.my_role();
select 'RH sans délégation ne crée pas de module (attendu erreur):'; insert into modules(id,formateur_id,data) values ('m2',null,'{"nom":"X"}');
reset role;
-- Direction accorde la délégation
set role authenticated; select set_config('request.jwt.claim.sub',:'adm',false);
update profiles set data = data || '{"deleg":true}' where id = :'rh';
select 'Direction accorde (attendu true):', data->>'deleg' from profiles where id=:'rh';
reset role;
-- RH délégué
set role authenticated; select set_config('request.jwt.claim.sub',:'rh',false);
select 'RH délégué : rôle effectif (attendu admin):', public.my_role();
select 'RH délégué : rôle réel (attendu rh):', public.real_role();
select 'RH délégué crée un module (attendu 1):'; insert into modules(id,formateur_id,data) values ('m3',null,'{"nom":"Y"}'); select count(*) from modules where id='m3';
select 'RH délégué peut modifier un étudiant (attendu 1):'; update profiles set data = data || '{"sexe":"Femme"}' where id=:'a'; select count(*) from profiles where id=:'a' and data->>'sexe'='Femme';
select 'RH délégué ne peut pas modifier les paramètres (attendu 0 ligne modifiée):'; update settings set data = data || '{"nom":"Pirate"}' where key='main'; select count(*) from settings where data->>'nom'='Pirate';
select 'RH délégué ne peut pas modifier la Direction (attendu 0):'; update profiles set data = data || '{"nom":"Hack"}' where id=:'adm'; select count(*) from profiles where data->>'nom'='Hack';
select 'RH délégué ne peut pas se promouvoir (attendu erreur ou 0):'; update profiles set role='admin' where id=:'rh'; select role from profiles where id=:'rh';
select 'RH délégué ne peut pas donner la délégation à un autre (attendu erreur):'; update profiles set data = data || '{"deleg":true}' where id=:'a';
select 'RH délégué ne peut pas archiver (attendu erreur):'; insert into archive_rows(id,ay,user_id,data) values ('ar1','2025-2026',:'a','{}');
reset role;
select 'Paramètres inchangés (attendu Ecole Test):', data->>'nom' from settings where key='main';
