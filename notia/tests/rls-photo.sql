-- Photo de profil : règles du serveur (PostgreSQL local + stub /tmp/stub.sql)
\set ON_ERROR_STOP off
\pset format unaligned
\pset tuples_only on
\i /tmp/stub.sql
\i /home/user/Mes-widgets/notia/supabase/schema.sql
insert into auth.users(id,email,raw_user_meta_data) values ('00000000-0000-0000-0000-0000000000a1','dir@ecole.fr','{"prenom":"M","nomfam":"D","nom":"M D"}');
\set adm '00000000-0000-0000-0000-0000000000a1'
set role authenticated; select set_config('request.jwt.claim.sub',:'adm',false);
insert into settings(key,is_public,data) values ('main',true,'{"codeRequis":true,"autoCode":false}');
select public.admin_create_user('awa@ex.fr','secret12','apprenant','{"nom":"Awa D"}'::jsonb) as stu \gset
select public.admin_create_user('bob@ex.fr','secret12','apprenant','{"nom":"Bob E"}'::jsonb) as stu2 \gset
reset role;
\echo '--- 1. un etudiant modifie sa propre photo'
set role authenticated; select set_config('request.jwt.claim.sub',:'stu',false);
update profiles set data=jsonb_set(data,'{photo}','"data:image/jpeg;base64,AAAA"') where id=auth.uid();
reset role; select 'photo etudiant (attendu data:image/jpeg;base64,AAAA):', data->>'photo' from profiles where id=:'stu';
\echo '--- 2. il ne peut toujours pas se donner un droit ni changer sa formation'
set role authenticated; select set_config('request.jwt.claim.sub',:'stu',false);
update profiles set data=jsonb_set(data,'{peutPlan}','true') where id=auth.uid();
update profiles set data=jsonb_set(data,'{groupe}','"Autre"') where id=auth.uid();
reset role; select 'peutPlan (attendu vide):', coalesce(data->>'peutPlan','') from profiles where id=:'stu'; select 'groupe (attendu vide):', coalesce(data->>'groupe','') from profiles where id=:'stu';
\echo '--- 3. il ne peut pas changer la photo d un autre'
set role authenticated; select set_config('request.jwt.claim.sub',:'stu',false);
update profiles set data=jsonb_set(data,'{photo}','"data:image/jpeg;base64,ZZZZ"') where id=:'stu2';
reset role; select 'photo de Bob (attendu vide):', coalesce(data->>'photo','') from profiles where id=:'stu2';
\echo '--- 4. la Direction retire la photo d un etudiant'
set role authenticated; select set_config('request.jwt.claim.sub',:'adm',false);
update profiles set data=data-'photo' where id=:'stu';
reset role; select 'photo apres retrait (attendu vide):', coalesce(data->>'photo','') from profiles where id=:'stu';
