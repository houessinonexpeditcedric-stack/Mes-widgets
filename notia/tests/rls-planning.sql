-- Test des règles de l'emploi du temps (PostgreSQL local + stub Supabase /tmp/stub.sql)
\set ON_ERROR_STOP off
\pset format unaligned
\pset tuples_only on
\i /tmp/stub.sql
\i /home/user/Mes-widgets/notia/supabase/schema.sql
insert into auth.users(id,email,raw_user_meta_data) values ('00000000-0000-0000-0000-0000000000a1','dir@ecole.fr','{"prenom":"M","nomfam":"D","nom":"M D"}');
\set adm '00000000-0000-0000-0000-0000000000a1'
set role authenticated; select set_config('request.jwt.claim.sub',:'adm',false);
insert into settings(key,is_public,data) values ('main',true,'{"codeRequis":true,"autoCode":false}');
select public.admin_create_user('rh@ecole.fr','secret12','rh','{"nom":"R H"}'::jsonb) as rh \gset
select public.admin_create_user('aut@ecole.fr','secret12','autre','{"nom":"A U"}'::jsonb) as aut \gset
select public.admin_create_user('awa@ex.fr','secret12','apprenant','{"nom":"Awa D","groupe":"BTS","annee":"1re année"}'::jsonb) as stu \gset
select public.admin_create_user('bob@ex.fr','secret12','apprenant','{"nom":"Bob E","groupe":"Excel","annee":"1re année"}'::jsonb) as stu2 \gset
select public.admin_create_user('prof@ecole.fr','secret12','formateur','{"nom":"P F"}'::jsonb) as prof \gset
select public.admin_create_user('prof2@ecole.fr','secret12','formateur','{"nom":"P G"}'::jsonb) as prof2 \gset
insert into modules(id,formateur_id,data) values ('m1',:'prof','{"nom":"Compta","formations":["BTS"],"annee":""}'),('m2',:'prof2','{"nom":"Excel avance","formations":["Excel"],"annee":""}');
reset role;
\echo '--- 1. la Direction cree une seance'
set role authenticated; select set_config('request.jwt.claim.sub',:'adm',false);
insert into seances(id,module_id,data) values ('s1','m1','{"date":"2026-12-14","debut":"09:00","fin":"12:00"}'),('s2','m2','{"date":"2026-12-14","debut":"09:00","fin":"12:00"}');
select 'seances admin (attendu 2):', count(*) from seances;
\echo '--- 2. sans droit : autre / RH ne voient rien et ne peuvent pas ecrire'
reset role; set role authenticated; select set_config('request.jwt.claim.sub',:'aut',false);
select 'seances vues par autre sans droit (attendu 0):', count(*) from seances;
insert into seances(id,module_id,data) values ('sx','m1','{}');
update seances set data='{"x":1}' where id='s1'; delete from seances where id='s1';
reset role; select 'total apres tentatives (attendu 2):', count(*) from seances;
\echo '--- 3. autre ne peut pas s''accorder peutPlan ; RH ne peut pas l''accorder'
set role authenticated; select set_config('request.jwt.claim.sub',:'aut',false);
update profiles set data=jsonb_set(data,'{peutPlan}','true') where id=auth.uid();
select set_config('request.jwt.claim.sub',:'rh',false);
update profiles set data=jsonb_set(data,'{peutPlan}','true') where id=:'aut';
reset role; select 'peutPlan apres tentatives (attendu vide):', coalesce(data->>'peutPlan','') from profiles where id=:'aut';
\echo '--- 4. la Direction accorde peutPlan a autre : il peut creer et modifier'
set role authenticated; select set_config('request.jwt.claim.sub',:'adm',false);
update profiles set data=jsonb_set(data,'{peutPlan}','true') where id=:'aut';
select set_config('request.jwt.claim.sub',:'aut',false);
select 'seances vues par autre avec droit (attendu 2):', count(*) from seances;
insert into seances(id,module_id,data) values ('s3','m1','{"date":"2026-12-15"}');
update seances set data='{"date":"2026-12-16"}' where id='s3';
reset role; select 'seances apres ecriture autre (attendu 3):', count(*) from seances; select 's3 date (attendu 2026-12-16):', data->>'date' from seances where id='s3';
\echo '--- 5. le droit ne profite pas a un role qui n''est pas rh/commercial/autre'
set role authenticated; select set_config('request.jwt.claim.sub',:'adm',false);
update profiles set data=jsonb_set(data,'{peutPlan}','true') where id=:'prof';
select set_config('request.jwt.claim.sub',:'prof',false);
insert into seances(id,module_id,data) values ('s4','m1','{}');
reset role; select 'seance prof (attendu 0):', count(*) from seances where id='s4';
\echo '--- 6. enseignant : ne voit que ses modules, ne peut pas ecrire'
set role authenticated; select set_config('request.jwt.claim.sub',:'prof',false);
select 'seances du prof (attendu 2: s1,s3):', count(*) from seances;
update seances set data='{"x":1}' where id='s1'; delete from seances where id='s1';
reset role; select 's1 intacte (attendu 1):', count(*) from seances where id='s1' and data->>'x' is null;
\echo '--- 7. etudiant : ne voit que les seances de sa formation'
set role authenticated; select set_config('request.jwt.claim.sub',:'stu',false);
select 'seances Awa BTS (attendu 2: s1,s3):', count(*) from seances;
select set_config('request.jwt.claim.sub',:'stu2',false);
select 'seances Bob Excel (attendu 1: s2):', count(*) from seances;
insert into seances(id,module_id,data) values ('s5','m2','{}');
delete from seances;
reset role; select 'total final (attendu 3):', count(*) from seances;
\echo '--- 8. un etudiant ne peut pas s''accorder le droit'
set role authenticated; select set_config('request.jwt.claim.sub',:'stu',false);
update profiles set data=jsonb_set(data,'{peutPlan}','true') where id=auth.uid();
reset role; select 'peutPlan etudiant (attendu vide):', coalesce(data->>'peutPlan','') from profiles where id=:'stu';
