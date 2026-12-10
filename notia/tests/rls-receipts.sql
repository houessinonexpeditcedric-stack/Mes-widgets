-- Test serveur : accusé de lecture (« Lu ») sur les messages envoyés.
\set ON_ERROR_STOP off
\pset format unaligned
\pset tuples_only on
\i /tmp/stub.sql
\i /home/user/Mes-widgets/notia/supabase/schema.sql
insert into auth.users(id,email,raw_user_meta_data) values ('00000000-0000-0000-0000-0000000000a1','dir@ecole.fr','{"prenom":"M","nomfam":"D","nom":"Marianne D"}');
\set adm '00000000-0000-0000-0000-0000000000a1'
set role authenticated; select set_config('request.jwt.claim.sub',:'adm',false);
insert into settings(key,is_public,data) values ('main',true,'{"codeRequis":false}');
select public.admin_create_user('awa@ex.fr','secret12','apprenant','{"nom":"Awa D","groupe":"BTS","annee":"1re année"}'::jsonb) as stu \gset
select public.admin_create_user('bob@ex.fr','secret12','apprenant','{"nom":"Bob E","groupe":"BTS","annee":"1re année"}'::jsonb) as stu2 \gset
select public.send_message(jsonb_build_array(jsonb_build_object('t','user','id',:'stu')),'Direct','Bonjour Awa');
select public.send_message(jsonb_build_array(jsonb_build_object('t','role','v','apprenant')),'Annonce','Pour tous');
reset role;
-- message ouvert AVANT l'installation du script (rattrapage)
update inbox set lu=true where user_id=:'stu2' and data->>'sujet'='Annonce';
\i /home/user/Mes-widgets/notia/supabase/read-receipts.sql
select 'rattrapage : annonce lue par 1 personne (attendu 1):', data->>'lus' from inbox where kind='sent' and data->>'sujet'='Annonce';
select 'direct pas encore lu (attendu t):', (data->>'lus') is null from inbox where kind='sent' and data->>'sujet'='Direct';

-- Awa ouvre le message direct
set role authenticated; select set_config('request.jwt.claim.sub',:'stu',false);
update inbox set lu=true where user_id=:'stu' and kind='message' and data->>'sujet'='Direct';
update inbox set lu=true where user_id=:'stu' and kind='message' and data->>'sujet'='Annonce';
reset role;
select 'direct lu (attendu 1):', data->>'lus' from inbox where kind='sent' and data->>'sujet'='Direct';
select 'heure de lecture presente (attendu t):', (data->>'lu_at') is not null from inbox where kind='sent' and data->>'sujet'='Direct';
select 'annonce lue par 2 personnes (attendu 2):', data->>'lus' from inbox where kind='sent' and data->>'sujet'='Annonce';

-- Marquer lu une deuxième fois ne compte pas deux fois
set role authenticated; select set_config('request.jwt.claim.sub',:'stu',false);
update inbox set lu=true where user_id=:'stu' and kind='message' and data->>'sujet'='Direct';
reset role;
select 'pas de double comptage (attendu 1):', data->>'lus' from inbox where kind='sent' and data->>'sujet'='Direct';

-- L'application ne peut pas falsifier l'accusé
set role authenticated; select set_config('request.jwt.claim.sub',:'adm',false);
update inbox set data = data || '{"lus":99}' where kind='sent' and user_id=:'adm';
reset role;
select 'falsification refusee (attendu 0):', count(*) from inbox where data->>'lus'='99';
-- Awa ne peut pas marquer comme lus les messages d'une autre personne
set role authenticated; select set_config('request.jwt.claim.sub',:'stu',false);
with u as (update inbox set lu=true where user_id=:'stu2' returning 1) select 'lignes d''autrui modifiees (attendu 0):', count(*) from u;
reset role;
select 'fin';
