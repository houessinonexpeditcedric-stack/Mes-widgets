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
select public.admin_create_user('com@ecole.fr','secret12','commercial','{"nom":"C O"}'::jsonb) as com \gset
select public.admin_create_user('awa@ex.fr','secret12','apprenant','{"nom":"Awa D"}'::jsonb) as stu \gset
select public.admin_create_user('prof@ecole.fr','secret12','formateur','{"nom":"P F"}'::jsonb) as prof \gset
reset role;
\echo '--- 1. sans le droit : le personnel autre ne peut pas ecrire un dossier'
set role authenticated; select set_config('request.jwt.claim.sub',:'aut',false);
insert into docs(id,aud,data,file_data) values ('d0','u:'||:'stu','{}','x');
select 'dossiers ecrits par aut sans droit (attendu 0):', count(*) from docs where aud like 'u:%';
\echo '--- 2. aut ne peut pas s''accorder le droit'
update profiles set data=jsonb_set(data,'{peutConv}','true') where id=auth.uid();
reset role; select 'peutConv apres tentative (attendu vide):', coalesce(data->>'peutConv','') from profiles where id=:'aut';
\echo '--- 3. RH ne peut pas accorder le droit a autre'
set role authenticated; select set_config('request.jwt.claim.sub',:'rh',false);
update profiles set data=jsonb_set(data,'{peutConv}','true') where id=:'aut';
reset role; select 'peutConv apres RH (attendu vide):', coalesce(data->>'peutConv','') from profiles where id=:'aut';
\echo '--- 4. la Direction accorde le droit a aut'
set role authenticated; select set_config('request.jwt.claim.sub',:'adm',false);
update profiles set data=jsonb_set(data,'{peutConv}','true') where id=:'aut';
reset role; select 'peutConv apres Direction (attendu true):', data->>'peutConv' from profiles where id=:'aut';
\echo '--- 5. avec le droit : aut ecrit et lit le dossier'
set role authenticated; select set_config('request.jwt.claim.sub',:'aut',false);
insert into docs(id,aud,data,file_data) values ('d1','u:'||:'stu','{}','x');
select 'dossiers visibles par aut (attendu 1):', count(*) from docs where aud like 'u:%';
\echo '--- 6. etudiant voit son dossier, pas un autre'
reset role; insert into docs(id,aud,data) values ('d2','u:00000000-0000-0000-0000-0000000000ff','{}');
set role authenticated; select set_config('request.jwt.claim.sub',:'stu',false);
select 'dossiers visibles par etudiant (attendu 1):', count(*) from docs where aud like 'u:%';
\echo '--- 7. RH sans droit, prof : pas de dossier'
set role authenticated; select set_config('request.jwt.claim.sub',:'rh',false);
select 'dossiers visibles par RH sans droit (attendu 0):', count(*) from docs where aud like 'u:%';
set role authenticated; select set_config('request.jwt.claim.sub',:'prof',false);
select 'dossiers visibles par prof (attendu 0):', count(*) from docs where aud like 'u:%';
\echo '--- 8. commercial voit tout, ecrit'
set role authenticated; select set_config('request.jwt.claim.sub',:'com',false);
select 'dossiers visibles par commercial (attendu 2):', count(*) from docs where aud like 'u:%';
\echo '--- 9. retrait du droit'
set role authenticated; select set_config('request.jwt.claim.sub',:'adm',false);
update profiles set data=data-'peutConv' where id=:'aut';
set role authenticated; select set_config('request.jwt.claim.sub',:'aut',false);
select 'dossiers visibles par aut apres retrait (attendu 0):', count(*) from docs where aud like 'u:%';
