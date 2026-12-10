-- Test serveur : un message envoyé à une seule personne mémorise son destinataire (pid) ; rattrapage des anciens envois.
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
reset role;

-- Anciens envois (avant le script) : on les crée AVANT d'installer le déclencheur
select 'envoi ancien' as etape;
set role authenticated; select set_config('request.jwt.claim.sub',:'adm',false);
select public.send_message(jsonb_build_array(jsonb_build_object('t','user','id',:'stu')),'Ancien 1','a');
select public.send_message(jsonb_build_array(jsonb_build_object('t','user','id',:'stu'),jsonb_build_object('t','user','id',:'stu2')),'Ancien groupe','b');
reset role;
select 'avant le script : pid absent (attendu 0):', count(*) from inbox where kind='sent' and (data->>'pid') is not null;

\i /home/user/Mes-widgets/notia/supabase/conversations.sql
select 'rattrapage : envoi à 1 personne reçoit son pid (attendu Awa D):', (select data->>'nom' from profiles where id=(i.data->>'pid')::uuid) from inbox i where kind='sent' and data->>'sujet'='Ancien 1';
select 'rattrapage : envoi à 2 personnes sans pid (attendu t):', (data->>'pid') is null from inbox where kind='sent' and data->>'sujet'='Ancien groupe';

-- Nouveaux envois
set role authenticated; select set_config('request.jwt.claim.sub',:'adm',false);
select public.send_message(jsonb_build_array(jsonb_build_object('t','user','id',:'stu2')),'Nouveau 1','c');
select public.send_message(jsonb_build_array(jsonb_build_object('t','role','v','apprenant')),'Annonce','d');
reset role;
select 'nouvel envoi 1 personne : pid Bob (attendu Bob E):', (select data->>'nom' from profiles where id=(i.data->>'pid')::uuid) from inbox i where kind='sent' and data->>'sujet'='Nouveau 1';
select 'annonce a tous les etudiants : pas de pid (attendu t):', (data->>'pid') is null from inbox where kind='sent' and data->>'sujet'='Annonce';

-- Réponse d'Awa : le message envoyé par Awa mémorise la Direction
select id as mid from inbox where user_id=:'stu' and kind='message' and data->>'sujet'='Ancien 1' \gset
set role authenticated; select set_config('request.jwt.claim.sub',:'stu',false);
select public.send_message('[]'::jsonb,'Ancien 1','Reponse',:'mid');
reset role;
select 'reponse : pid = Direction (attendu Marianne D):', (select data->>'nom' from profiles where id=(i.data->>'pid')::uuid) from inbox i where kind='sent' and user_id=:'stu';

-- Le pid ne peut pas être falsifié par l'application (modification interdite)
set role authenticated; select set_config('request.jwt.claim.sub',:'adm',false);
update inbox set data = data || '{"pid":"x"}' where kind='sent' and user_id=:'adm';
reset role;
select 'falsification du pid refusee (attendu 0):', count(*) from inbox where data->>'pid'='x';
select 'fin';
