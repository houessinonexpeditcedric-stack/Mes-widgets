-- Test serveur : modification et retrait d'un message envoyé (PostgreSQL local + stub /tmp/stub.sql)
\set ON_ERROR_STOP off
\pset format unaligned
\pset tuples_only on
\i /tmp/stub.sql
\i /home/user/Mes-widgets/notia/supabase/schema.sql
\i /home/user/Mes-widgets/notia/supabase/messages-edit.sql
insert into auth.users(id,email,raw_user_meta_data) values ('00000000-0000-0000-0000-0000000000a1','dir@ecole.fr','{"prenom":"M","nomfam":"D","nom":"Marianne D"}');
\set adm '00000000-0000-0000-0000-0000000000a1'
set role authenticated; select set_config('request.jwt.claim.sub',:'adm',false);
insert into settings(key,is_public,data) values ('main',true,'{"codeRequis":false}');
select public.admin_create_user('awa@ex.fr','secret12','apprenant','{"nom":"Awa D","groupe":"BTS","annee":"1re année"}'::jsonb) as stu \gset
select public.admin_create_user('bob@ex.fr','secret12','apprenant','{"nom":"Bob E","groupe":"BTS","annee":"1re année"}'::jsonb) as stu2 \gset
select public.admin_create_user('rh@ecole.fr','secret12','rh','{"nom":"Rita RH"}'::jsonb) as rh \gset
reset role;

\echo '--- La Direction écrit à Awa et Bob'
set role authenticated; select set_config('request.jwt.claim.sub',:'adm',false);
select public.send_message(jsonb_build_array(jsonb_build_object('t','user','id',:'stu'),jsonb_build_object('t','user','id',:'stu2')),'Reunion','Texte initial');
reset role;
select id as sid from inbox where kind='sent' and user_id=:'adm' \gset
select 'copies avant (attendu 3):', count(*) from inbox where data->>'corps'='Texte initial';

\echo '--- Modification par l''auteur'
set role authenticated; select set_config('request.jwt.claim.sub',:'adm',false);
select 'lignes modifiees (attendu 3):', public.edit_message(:'sid','Reunion deplacee','Texte corrige');
reset role;
select 'chez Awa (attendu Texte corrige / Reunion deplacee):', data->>'corps'||' / '||(data->>'sujet') from inbox where user_id=:'stu' and kind='message';
select 'chez Bob (attendu Texte corrige):', data->>'corps' from inbox where user_id=:'stu2' and kind='message';
select 'copie envoyee (attendu Texte corrige):', data->>'corps' from inbox where user_id=:'adm' and kind='sent';
select 'marque modifie (attendu t):', (data->>'edited') is not null from inbox where user_id=:'stu' and kind='message';
select 'non lu conserve chez Awa (attendu f):', lu from inbox where user_id=:'stu' and kind='message';

\echo '--- Pas d''alerte pour une correction (n inchange) et refus pour les autres'
select 'n inchange (attendu 1):', n from inbox where user_id=:'stu' and kind='message';
set role authenticated; select set_config('request.jwt.claim.sub',:'stu',false);
select 'Awa modifie le message de la Direction (attendu erreur):', public.edit_message(:'sid','x','Piratage');
select 'Awa retire le message de la Direction (attendu erreur):', public.retract_message(:'sid');
select 'Awa modifie directement la table (attendu erreur ou 0):', 'fin';
update inbox set data = data || '{"corps":"Piratage"}' where user_id=:'stu' and kind='message';
reset role;
select 'texte intact chez Awa (attendu Texte corrige):', data->>'corps' from inbox where user_id=:'stu' and kind='message';

\echo '--- Validation'
set role authenticated; select set_config('request.jwt.claim.sub',:'adm',false);
select 'message vide (attendu erreur):', public.edit_message(:'sid','x','   ');
select 'objet vide : on garde l''ancien :', public.edit_message(:'sid','','Encore corrige');
reset role;
select 'objet conserve (attendu Reunion deplacee):', data->>'sujet' from inbox where user_id=:'adm' and kind='sent';

\echo '--- Délai de 10 minutes'
update inbox set created_at = now() - interval '11 minutes' where data->>'thread' = (select data->>'thread' from inbox where id=:'sid');
set role authenticated; select set_config('request.jwt.claim.sub',:'adm',false);
select 'modification apres 11 min (attendu erreur):', public.edit_message(:'sid','x','Trop tard');
select 'retrait apres 11 min encore possible (attendu 3):', public.retract_message(:'sid');
reset role;
select 'copies restantes (attendu 0):', count(*) from inbox where data->>'de'=:'adm';

\echo '--- Délai de 24 heures'
set role authenticated; select set_config('request.jwt.claim.sub',:'adm',false);
select public.send_message(jsonb_build_array(jsonb_build_object('t','user','id',:'stu')),'Vieux','Ancien');
reset role;
select id as sid2 from inbox where kind='sent' and user_id=:'adm' \gset
update inbox set created_at = now() - interval '25 hours' where data->>'thread' = (select data->>'thread' from inbox where id=:'sid2');
set role authenticated; select set_config('request.jwt.claim.sub',:'adm',false);
select 'retrait apres 25 h (attendu erreur):', public.retract_message(:'sid2');
reset role;
select 'copies conservees (attendu 2):', count(*) from inbox where data->>'sujet'='Vieux';

\echo '--- Réponses : on ne touche qu''à son propre message'
set role authenticated; select set_config('request.jwt.claim.sub',:'adm',false);
select public.send_message(jsonb_build_array(jsonb_build_object('t','user','id',:'rh')),'Fil','Question');
reset role;
select data->>'thread' as th from inbox where kind='sent' and data->>'sujet'='Fil' \gset
select id as rid from inbox where user_id=:'rh' and kind='message' and data->>'thread'=:'th' \gset
set role authenticated; select set_config('request.jwt.claim.sub',:'rh',false);
select public.send_message('[]'::jsonb,'Re: Fil','Reponse RH',:'rid');
reset role;
select id as rsid from inbox where user_id=:'rh' and kind='sent' and data->>'thread'=:'th' \gset
set role authenticated; select set_config('request.jwt.claim.sub',:'rh',false);
select 'RH modifie sa reponse (attendu 2):', public.edit_message(:'rsid','','Reponse RH corrigee');
reset role;
select 'question de la Direction intacte (attendu Question):', data->>'corps' from inbox where user_id=:'rh' and kind='message' and data->>'de'=:'adm';
select 'reponse corrigee chez la Direction (attendu Reponse RH corrigee):', data->>'corps' from inbox where user_id=:'adm' and kind='message' and data->>'thread'=:'th';
select 'fin';
