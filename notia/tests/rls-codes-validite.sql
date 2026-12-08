-- Date limite et usage unique des codes (PostgreSQL local + stub /tmp/stub.sql)
\set ON_ERROR_STOP off
\pset format unaligned
\pset tuples_only on
\i /tmp/stub.sql
\i /home/user/Mes-widgets/notia/supabase/schema.sql
insert into auth.users(id,email,raw_user_meta_data) values ('00000000-0000-0000-0000-0000000000a1','dir@ecole.fr','{"prenom":"M","nomfam":"D","nom":"M D"}');
insert into settings(key,is_public,data) values ('main',true,'{"codeRequis":true,"autoCode":false}');
insert into codes(id,code,data) values
 ('c1','OKOK-1111','{"formation":"Excel","annee":"1re année","max":0,"uses":0,"actif":true,"exp":"2999-01-01"}'),
 ('c2','OLD-2222','{"formation":"Excel","annee":"1re année","max":0,"uses":0,"actif":true,"exp":"2020-01-01"}'),
 ('c3','ONE-3333','{"formation":"Excel","annee":"1re année","max":1,"uses":0,"actif":true}'),
 ('c4','OPEN-4444','{"formation":"Excel","annee":"1re année","max":0,"uses":0,"actif":true}');
\echo '--- check_code'
select 'valide (attendu non vide):', public.check_code('OKOK-1111') is not null;
select 'expire (attendu vide):', coalesce(public.check_code('OLD-2222')::text,'');
select 'sans date (attendu non vide):', public.check_code('OPEN-4444') is not null;
\echo '--- inscriptions'
insert into auth.users(id,email,raw_user_meta_data) values ('00000000-0000-0000-0000-0000000000b1','a@ex.fr','{"demande":"apprenant","code":"OKOK-1111","nom":"A"}');
insert into auth.users(id,email,raw_user_meta_data) values ('00000000-0000-0000-0000-0000000000b2','b@ex.fr','{"demande":"apprenant","code":"OLD-2222","nom":"B"}');
insert into auth.users(id,email,raw_user_meta_data) values ('00000000-0000-0000-0000-0000000000b3','c@ex.fr','{"demande":"apprenant","code":"ONE-3333","nom":"C"}');
insert into auth.users(id,email,raw_user_meta_data) values ('00000000-0000-0000-0000-0000000000b4','d@ex.fr','{"demande":"apprenant","code":"ONE-3333","nom":"D"}');
select 'a code valide (attendu 1):', count(*) from profiles where email='a@ex.fr';
select 'b code expire (attendu 0):', count(*) from profiles where email='b@ex.fr';
select 'c unique 1re fois (attendu 1):', count(*) from profiles where email='c@ex.fr';
select 'd unique 2e fois (attendu 0):', count(*) from profiles where email='d@ex.fr';
select 'uses ONE-3333 (attendu 1):', data->>'uses' from codes where id='c3';
