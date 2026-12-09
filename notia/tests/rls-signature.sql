-- Test des règles du cachet et de la signature (PostgreSQL local + stub Supabase /tmp/stub.sql)
\set ON_ERROR_STOP off
\pset format unaligned
\pset tuples_only on
\i /tmp/stub.sql
\i /home/user/Mes-widgets/notia/supabase/schema.sql
insert into auth.users(id,email,raw_user_meta_data) values ('00000000-0000-0000-0000-0000000000a1','dir@ecole.fr','{"prenom":"M","nomfam":"D","nom":"M D"}');
\set adm '00000000-0000-0000-0000-0000000000a1'
set role authenticated; select set_config('request.jwt.claim.sub',:'adm',false);
insert into settings(key,is_public,data) values ('main',true,'{"nom":"Ecole"}');
select public.admin_create_user('rh@ecole.fr','secret12','rh','{"nom":"R H"}'::jsonb) as rh \gset
select public.admin_create_user('aut@ecole.fr','secret12','autre','{"nom":"A U"}'::jsonb) as aut \gset
select public.admin_create_user('awa@ex.fr','secret12','apprenant','{"nom":"Awa D","groupe":"BTS","annee":"1re année"}'::jsonb) as stu \gset
select public.admin_create_user('prof@ecole.fr','secret12','formateur','{"nom":"P F"}'::jsonb) as prof \gset
reset role;

\echo '--- 1. la Direction ecrit la signature'
set role authenticated; select set_config('request.jwt.claim.sub',:'adm',false);
insert into settings(key,is_public,data) values ('signature',false,'{"signature":"data:A"}');
select 'signature posee par la Direction (attendu 1):', count(*) from settings where key='signature';

\echo '--- 2. sans droit : autre / RH / enseignant / etudiant ne peuvent rien changer'
reset role; set role authenticated; select set_config('request.jwt.claim.sub',:'aut',false);
update settings set data='{"signature":"data:X"}' where key='signature';
delete from settings where key='signature';
update settings set data='{"nom":"Pirate"}' where key='main';
select set_config('request.jwt.claim.sub',:'rh',false);
update settings set data='{"signature":"data:Y"}' where key='signature';
select set_config('request.jwt.claim.sub',:'prof',false);
update settings set data='{"signature":"data:Z"}' where key='signature';
select set_config('request.jwt.claim.sub',:'stu',false);
update settings set data='{"signature":"data:W"}' where key='signature';
reset role; select 'signature apres tentatives (attendu data:A):', data->>'signature' from settings where key='signature';
select 'reglages main apres tentatives (attendu Ecole):', data->>'nom' from settings where key='main';

\echo '--- 3. autre ne peut pas s''accorder peutSign ; RH ne peut pas l''accorder'
set role authenticated; select set_config('request.jwt.claim.sub',:'aut',false);
update profiles set data=jsonb_set(data,'{peutSign}','true') where id=auth.uid();
select set_config('request.jwt.claim.sub',:'rh',false);
update profiles set data=jsonb_set(data,'{peutSign}','true') where id=:'aut';
reset role; select 'peutSign apres tentatives (attendu vide):', coalesce(data->>'peutSign','') from profiles where id=:'aut';

\echo '--- 4. la Direction accorde peutSign a autre : il change la signature mais pas le reste'
set role authenticated; select set_config('request.jwt.claim.sub',:'adm',false);
update profiles set data=jsonb_set(data,'{peutSign}','true') where id=:'aut';
select set_config('request.jwt.claim.sub',:'aut',false);
update settings set data='{"signature":"data:B"}' where key='signature';
update settings set data='{"nom":"Pirate"}' where key='main';
insert into settings(key,is_public,data) values ('autre-ligne',true,'{}');
reset role; select 'signature changee par autre autorise (attendu data:B):', data->>'signature' from settings where key='signature';
select 'reglages main intacts (attendu Ecole):', data->>'nom' from settings where key='main';
select 'ligne ajoutee hors signature (attendu 0):', count(*) from settings where key='autre-ligne';

\echo '--- 5. la personne autorisee peut creer la ligne signature si elle n''existe pas'
delete from settings where key='signature';
set role authenticated; select set_config('request.jwt.claim.sub',:'aut',false);
insert into settings(key,is_public,data) values ('signature',false,'{"signature":"data:C"}');
reset role; select 'ligne signature recree (attendu data:C):', data->>'signature' from settings where key='signature';

\echo '--- 6. un droit peutSign ne vaut rien pour un enseignant ni un etudiant (forge a la main)'
update profiles set data=jsonb_set(data,'{peutSign}','true') where id in (:'prof',:'stu');
set role authenticated; select set_config('request.jwt.claim.sub',:'prof',false);
update settings set data='{"signature":"data:P"}' where key='signature';
select set_config('request.jwt.claim.sub',:'stu',false);
update settings set data='{"signature":"data:S"}' where key='signature';
reset role; select 'signature apres forge (attendu data:C):', data->>'signature' from settings where key='signature';

\echo '--- 7. droit retire : plus de modification ; compte desactive : idem'
set role authenticated; select set_config('request.jwt.claim.sub',:'adm',false);
update profiles set data=data-'peutSign' where id=:'aut';
select set_config('request.jwt.claim.sub',:'aut',false);
update settings set data='{"signature":"data:D"}' where key='signature';
reset role; select 'signature apres retrait du droit (attendu data:C):', data->>'signature' from settings where key='signature';
update profiles set data=jsonb_set(data,'{peutSign}','true'), statut='inactif' where id=:'aut';
set role authenticated; select set_config('request.jwt.claim.sub',:'aut',false);
update settings set data='{"signature":"data:E"}' where key='signature';
reset role; select 'signature par compte inactif (attendu data:C):', data->>'signature' from settings where key='signature';

\echo '--- 8. le script signature.sql s''applique sans erreur sur une base deja installee'
\i /home/user/Mes-widgets/notia/supabase/signature.sql
select 'fin';
