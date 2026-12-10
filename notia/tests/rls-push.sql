-- Test des notifications push côté base (PostgreSQL local + stub Supabase /tmp/stub.sql)
-- pg_net est remplacé par un faux schéma « net » qui enregistre les appels dans net_calls.
\set ON_ERROR_STOP off
\pset format unaligned
\pset tuples_only on
\i /tmp/stub.sql
\i /home/user/Mes-widgets/notia/supabase/schema.sql
create schema if not exists net;
create table public.net_calls (id serial, url text, body jsonb, headers jsonb);
create table public.net_fail (on_ boolean);
create or replace function net.http_post(url text, body jsonb default '{}', params jsonb default '{}', headers jsonb default '{}', timeout_milliseconds int default 5000) returns bigint
language plpgsql as $$ begin
  if exists (select 1 from public.net_fail where on_) then raise exception 'pg_net en panne'; end if;
  insert into public.net_calls(url, body, headers) values (url, body, headers); return 1; end $$;
\i /home/user/Mes-widgets/notia/supabase/push.sql
insert into auth.users(id,email,raw_user_meta_data) values ('00000000-0000-0000-0000-0000000000a1','dir@ecole.fr','{"prenom":"M","nomfam":"D","nom":"Marianne D"}');
\set adm '00000000-0000-0000-0000-0000000000a1'
set role authenticated; select set_config('request.jwt.claim.sub',:'adm',false);
insert into settings(key,is_public,data) values ('main',true,'{"codeRequis":false}');
select public.admin_create_user('awa@ex.fr','secret12','apprenant','{"nom":"Awa D","groupe":"BTS","annee":"1re année"}'::jsonb) as stu \gset
select public.admin_create_user('bob@ex.fr','secret12','apprenant','{"nom":"Bob E","groupe":"BTS","annee":"1re année"}'::jsonb) as stu2 \gset
select public.admin_create_user('rh@ecole.fr','secret12','rh','{"nom":"Rita RH"}'::jsonb) as rh \gset
reset role;
select set_config('request.jwt.claim.sub','',false);

\echo '--- 1. la configuration est invisible pour l''application'
insert into push_config(url,secret) values ('https://exemple.supabase.co/functions/v1/push','S3CR3T');
set role authenticated; select set_config('request.jwt.claim.sub',:'stu',false);
select 'lecture push_config par un etudiant (attendu erreur):', count(*) from push_config;
reset role;

\echo '--- 2. enregistrement des appareils'
set role authenticated; select set_config('request.jwt.claim.sub',:'stu',false);
select 'abonnement valide:', public.push_register('https://push.example/aaa','pk1','au1','Chrome Android');
select 'endpoint http refuse (attendu erreur):', public.push_register('http://push.example/bad','pk','au','x');
select 'cle vide refusee (attendu erreur):', public.push_register('https://push.example/bad2','','au','x');
insert into push_subs(endpoint,user_id,p256dh,auth) values ('https://push.example/direct',:'stu','a','b');
select 'insertion directe (attendu erreur):', 'fin';
select 'Awa voit son appareil (attendu 1):', count(*) from push_subs;
select set_config('request.jwt.claim.sub',:'stu2',false);
select 'Bob ne voit pas celui d''Awa (attendu 0):', count(*) from push_subs;
select 'Bob reprend le meme appareil (ex. telephone partage):', public.push_register('https://push.example/aaa','pk1','au1','Chrome Android');
select 'l''appareil appartient maintenant a Bob (attendu 1):', count(*) from push_subs;
select set_config('request.jwt.claim.sub',:'stu',false);
select 'Awa ne l''a plus (attendu 0):', count(*) from push_subs;
delete from push_subs;
reset role;
select 'Bob garde son abonnement apres tentative de suppression par Awa (attendu 1):', count(*) from push_subs;

\echo '--- 3. desinscription et limite de 10 appareils'
set role authenticated; select set_config('request.jwt.claim.sub',:'stu2',false);
select public.push_unregister('https://push.example/aaa');
reset role; select 'apres desinscription (attendu 0):', count(*) from push_subs;
set role authenticated; select set_config('request.jwt.claim.sub',:'stu',false);
select public.push_register('https://push.example/d'||g,'pk','au','t') from generate_series(1,12) g;
reset role; select 'limite 10 appareils (attendu 10):', count(*) from push_subs where user_id=:'stu';

\echo '--- 4. le declencheur : seulement pour les personnes abonnees'
delete from push_subs; delete from net_calls;
set role authenticated; select set_config('request.jwt.claim.sub',:'stu',false);
select public.push_register('https://push.example/awa','pk','au','t');
reset role;
set role authenticated; select set_config('request.jwt.claim.sub',:'adm',false);
insert into docs(id,aud,data) values ('d1','tous','{"nom":"Reglement"}');
reset role;
select 'appels pour un document (attendu 1 : seule Awa est abonnee):', count(*) from net_calls;
select 'destinataire du push (attendu Awa):', (select data->>'nom' from profiles where id=(body->'record'->>'user_id')::uuid) from net_calls limit 1;
select 'secret et adresse transmis (attendu S3CR3T):', headers->>'x-push-secret' from net_calls limit 1;
select 'type de notification (attendu doc):', body->'record'->>'kind' from net_calls limit 1;

\echo '--- 5. regroupement : un second document non lu relance le push'
set role authenticated; select set_config('request.jwt.claim.sub',:'adm',false);
insert into docs(id,aud,data) values ('d2','tous','{"nom":"Planning"}');
reset role;
select 'appels apres le second document (attendu 2):', count(*) from net_calls;
select 'n regroupe (attendu 2):', body->'record'->>'n' from net_calls order by id desc limit 1;

\echo '--- 6. pas de push pour lecture, envoi ou suppression'
delete from net_calls;
set role authenticated; select set_config('request.jwt.claim.sub',:'stu',false);
update inbox set lu=true where user_id=:'stu';
reset role; select 'marquer lu (attendu 0 appel):', count(*) from net_calls;
set role authenticated; select set_config('request.jwt.claim.sub',:'adm',false);
select public.send_message('[{"t":"role","v":"admin"}]','x','x') ;
reset role; select 'message a la Direction sans abonnement (attendu 0 appel):', count(*) from net_calls;
set role authenticated; select set_config('request.jwt.claim.sub',:'rh',false);
select public.push_register('https://push.example/rh','pk','au','t');
select public.send_message(jsonb_build_array(jsonb_build_object('t','user','id',:'stu')),'x','x');
reset role;
select 'message de la RH a Awa abonnee (attendu 1 appel):', count(*) from net_calls;
set role authenticated; select set_config('request.jwt.claim.sub',:'adm',false);
select public.send_message(jsonb_build_array(jsonb_build_object('t','user','id',:'rh')),'Info','Bonjour RH');
reset role;
select 'message Direction -> RH abonnee (attendu 2 appels au total, kind message):', count(*)||' / '||coalesce(max(body->'record'->>'kind'),'') from net_calls;
select 'la copie envoyee de la Direction ne declenche rien (attendu 2 au total):', count(*) from net_calls;

\echo '--- 7. robustesse : une panne de pg_net n''empeche pas la notification'
delete from net_calls; insert into net_fail values (true);
set role authenticated; select set_config('request.jwt.claim.sub',:'adm',false);
insert into docs(id,aud,data) values ('d3','tous','{"nom":"Panne"}');
reset role;
select 'notification creee malgre la panne (attendu 1):', count(*) from inbox where user_id=:'stu' and data->>'texte'='Panne';
delete from net_fail;

\echo '--- 8. sans configuration, rien ne part'
delete from push_config; delete from net_calls;
set role authenticated; select set_config('request.jwt.claim.sub',:'adm',false);
insert into docs(id,aud,data) values ('d4','tous','{"nom":"Sans config"}');
reset role;
select 'aucun appel sans configuration (attendu 0):', count(*) from net_calls;
select 'fin';
