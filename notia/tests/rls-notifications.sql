-- Test des notifications et de la messagerie (PostgreSQL local + stub Supabase /tmp/stub.sql)
\set ON_ERROR_STOP off
\pset format unaligned
\pset tuples_only on
\i /tmp/stub.sql
\i /home/user/Mes-widgets/notia/supabase/schema.sql
\i /home/user/Mes-widgets/notia/supabase/notifications.sql
insert into auth.users(id,email,raw_user_meta_data) values ('00000000-0000-0000-0000-0000000000a1','dir@ecole.fr','{"prenom":"M","nomfam":"D","nom":"Marianne D"}');
\set adm '00000000-0000-0000-0000-0000000000a1'
set role authenticated; select set_config('request.jwt.claim.sub',:'adm',false);
insert into settings(key,is_public,data) values ('main',true,'{"codeRequis":false,"autoCode":false}');
select public.admin_create_user('rh@ecole.fr','secret12','rh','{"nom":"Rita RH"}'::jsonb) as rh \gset
select public.admin_create_user('aut@ecole.fr','secret12','autre','{"nom":"Alex Autre"}'::jsonb) as aut \gset
select public.admin_create_user('awa@ex.fr','secret12','apprenant','{"nom":"Awa D","groupe":"BTS","annee":"1re année"}'::jsonb) as stu \gset
select public.admin_create_user('bob@ex.fr','secret12','apprenant','{"nom":"Bob E","groupe":"Excel","annee":"1re année"}'::jsonb) as stu2 \gset
select public.admin_create_user('prof@ecole.fr','secret12','formateur','{"nom":"Paul Prof"}'::jsonb) as prof \gset
select public.admin_create_user('prof2@ecole.fr','secret12','formateur','{"nom":"Zoe Prof2"}'::jsonb) as prof2 \gset
insert into modules(id,formateur_id,data) values ('m1',:'prof','{"nom":"Compta","formations":["BTS"],"annee":""}'),('m2',:'prof2','{"nom":"Excel avance","formations":["Excel"],"annee":""}');
reset role;
-- les créations ci-dessus ne doivent avoir produit aucune notification de document/note
select 'notifications au depart (attendu 0):', count(*) from inbox;

\echo '--- 1. documents : selon le public vise, jamais l''auteur'
set role authenticated; select set_config('request.jwt.claim.sub',:'adm',false);
insert into docs(id,aud,data) values ('d1','tous','{"nom":"Reglement"}'),('d2','apprenant','{"nom":"Planning etudiants"}'),('d3','staff','{"nom":"Note de service"}'),('d4','u:'||:'stu','{"nom":"Convention Awa"}');
reset role;
select 'admin (auteur) notifie (attendu 0):', count(*) from inbox where user_id=:'adm';
select 'Awa : tous + apprenant + dossier (attendu 3 evenements):', sum(n) from inbox where user_id=:'stu' and kind='doc';
select 'Bob : tous + apprenant, pas le dossier d''Awa (attendu 2 notifs, 2 evenements):', count(*)||' / '||coalesce(sum(n),0) from inbox where user_id=:'stu2' and kind='doc';
select 'RH : tous + staff (attendu 2 evenements):', coalesce(sum(n),0) from inbox where user_id=:'rh' and kind='doc';
select 'Prof : tous + staff (attendu 2 evenements):', coalesce(sum(n),0) from inbox where user_id=:'prof' and kind='doc';

\echo '--- 2. notes : brouillon silencieux, publication notifie et regroupe'
set role authenticated; select set_config('request.jwt.claim.sub',:'prof',false);
insert into evals(id,apprenant_id,module_id,pub,data) values ('e1',:'stu','m1',false,'{"nom":"DS1"}'),('e2',:'stu','m1',false,'{"nom":"DS2"}');
reset role;
select 'Awa : brouillon, pas de notification note (attendu 0):', count(*) from inbox where user_id=:'stu' and kind='note';
set role authenticated; select set_config('request.jwt.claim.sub',:'prof',false);
update evals set pub=true where id='e1'; update evals set pub=true where id='e2';
reset role;
select 'Awa : une notification regroupee de 2 notes (attendu 1 / 2):', count(*)||' / '||coalesce(sum(n),0) from inbox where user_id=:'stu' and kind='note';
select 'Prof (auteur) non notifie (attendu 0):', count(*) from inbox where user_id=:'prof' and kind='note';

\echo '--- 3. releve valide'
set role authenticated; select set_config('request.jwt.claim.sub',:'adm',false);
update profiles set data=jsonb_set(data,'{valide}','true') where id=:'stu';
reset role;
select 'Awa : releve valide (attendu 1):', count(*) from inbox where user_id=:'stu' and kind='releve';
select 'Bob : rien (attendu 0):', count(*) from inbox where user_id=:'stu2' and kind='releve';

\echo '--- 4. seance et cours : etudiants concernes et enseignant du module seulement'
set role authenticated; select set_config('request.jwt.claim.sub',:'adm',false);
insert into seances(id,module_id,data) values ('s1','m1','{"date":"2026-12-14","debut":"09:00","fin":"12:00"}');
insert into cours(id,module_id,data) values ('c1','m1','{"titre":"Chapitre 1"}');
reset role;
select 'Awa (BTS) : planning + cours (attendu 1 / 1):', (select count(*) from inbox where user_id=:'stu' and kind='planning')||' / '||(select count(*) from inbox where user_id=:'stu' and kind='cours');
select 'Bob (Excel) : rien (attendu 0):', count(*) from inbox where user_id=:'stu2' and kind in ('planning','cours');
select 'Prof (module m1) : planning (attendu 1):', count(*) from inbox where user_id=:'prof' and kind='planning';
select 'Prof2 (autre module) : rien (attendu 0):', count(*) from inbox where user_id=:'prof2' and kind='planning';
set role authenticated; select set_config('request.jwt.claim.sub',:'adm',false);
update seances set data=data||'{"annule":true}' where id='s1';
reset role;
select 'Awa : seance annulee regroupee, titre (attendu Séance annulée):', data->>'titre' from inbox where user_id=:'stu' and kind='planning' and lu=false order by created_at desc limit 1;

\echo '--- 5. nouvelle demande d''inscription : la Direction est prevenue'
select set_config('request.jwt.claim.sub','',false);
insert into auth.users(id,email,raw_user_meta_data) values ('00000000-0000-0000-0000-0000000000b9','nouv@ex.fr','{"nom":"Nina Nouvelle","demande":"apprenant"}');
select 'Direction : demande d''inscription (attendu 1):', count(*) from inbox where user_id=:'adm' and kind='inscription';

\echo '--- 6. messagerie : droits'
set role authenticated; select set_config('request.jwt.claim.sub',:'stu',false);
select 'etudiant -> Direction (attendu 1):', public.send_message('[{"t":"role","v":"admin"}]','Question','Bonjour, ma note ?');
select 'etudiant -> RH (attendu erreur):', public.send_message('[{"t":"role","v":"rh"}]','x','x');
select 'etudiant -> tous les etudiants (attendu erreur):', public.send_message('[{"t":"role","v":"apprenant"}]','x','x');
select 'etudiant -> un autre etudiant (attendu erreur):', public.send_message(jsonb_build_array(jsonb_build_object('t','user','id',:'stu2')),'x','x');
select 'etudiant -> une personne de la Direction (attendu 1):', public.send_message(jsonb_build_array(jsonb_build_object('t','user','id',:'adm')),'Re','Merci');
select 'message vide (attendu erreur):', public.send_message('[{"t":"role","v":"admin"}]','x','  ');
reset role;
select 'Direction : 2 messages recus (attendu 2):', count(*) from inbox where user_id=:'adm' and kind='message';
select 'expediteur reel (attendu Awa D / apprenant):', (data->>'deNom')||' / '||(data->>'deRole') from inbox where user_id=:'adm' and kind='message' limit 1;
select 'Awa : copie envoyee (attendu 2):', count(*) from inbox where user_id=:'stu' and kind='sent';

set role authenticated; select set_config('request.jwt.claim.sub',:'aut',false);
select 'autre -> Direction (attendu 1):', public.send_message('[{"t":"role","v":"admin"}]','Info','Bonjour la Direction');
select 'autre -> etudiant (attendu erreur):', public.send_message(jsonb_build_array(jsonb_build_object('t','user','id',:'stu')),'x','x');
select 'autre -> tout le personnel hors lui-meme (attendu 4):', public.send_message('[{"t":"role","v":"staff"}]','Staff','Reunion lundi');
select 'autre -> tout le monde (attendu erreur):', public.send_message('[{"t":"role","v":"tous"}]','x','x');
select set_config('request.jwt.claim.sub',:'prof',false);
select 'enseignant -> mes etudiants (Awa seule, attendu 1):', public.send_message('[{"t":"role","v":"mes_etudiants"}]','Cours','Pensez au DS');
select 'enseignant -> tous les etudiants (attendu erreur):', public.send_message('[{"t":"role","v":"apprenant"}]','x','x');
select 'enseignant -> Bob qu''il ne suit pas (attendu erreur):', public.send_message(jsonb_build_array(jsonb_build_object('t','user','id',:'stu2')),'x','x');
select set_config('request.jwt.claim.sub',:'rh',false);
select 'RH -> un groupe d''etudiants (attendu 1):', public.send_message('[{"t":"groupe","v":"BTS"}]','Info BTS','Bonjour');
select set_config('request.jwt.claim.sub',:'adm',false);
select 'Direction -> tout le monde hors elle (attendu 6):', public.send_message('[{"t":"role","v":"tous"}]','Bonne annee','Meilleurs voeux');
reset role;
select 'Awa : messages recus (Prof, RH, Direction) (attendu 3):', count(*) from inbox where user_id=:'stu' and kind='message';
select 'Bob : voeux seulement + (attendu 1):', count(*) from inbox where user_id=:'stu2' and kind='message';

\echo '--- 7. reponse : toujours possible vers la personne qui a ecrit'
select id as mid from inbox where user_id=:'stu' and kind='message' and data->>'deNom'='Paul Prof' limit 1 \gset
set role authenticated; select set_config('request.jwt.claim.sub',:'stu',false);
select 'Awa repond a son enseignant (attendu 1):', public.send_message(null,'Re: Cours','Merci monsieur',:'mid');
select 'reponse a un message qui n''est pas le sien (attendu erreur):', public.send_message(null,'x','x',(select id from inbox where user_id=:'adm' and kind='message' limit 1));
reset role;
select 'Prof recoit la reponse dans le meme fil (attendu 1):', count(*) from inbox where user_id=:'prof' and kind='message' and data->>'thread'=(select data->>'thread' from inbox where id=:'mid');

\echo '--- 8. confidentialite et falsification'
set role authenticated; select set_config('request.jwt.claim.sub',:'stu',false);
select 'Awa ne voit que les siennes (attendu 0 hors elle):', count(*) from inbox where user_id<>:'stu';
insert into inbox(user_id,kind,data) values (:'stu2','note','{"titre":"Fausse note"}');
insert into inbox(user_id,kind,data) values (:'stu','note','{"titre":"Fausse note pour moi"}');
update inbox set data='{"titre":"change"}' where user_id=:'stu' and kind='doc';
update inbox set user_id=:'stu2' where user_id=:'stu' and kind='doc';
delete from inbox where user_id=:'adm';
update inbox set lu=true where user_id=:'stu' and kind='doc';
reset role;
select 'aucune fausse notification (attendu 0):', count(*) from inbox where data->>'titre' like 'Fausse%';
select 'titre des documents inchange (attendu 0 modifie):', count(*) from inbox where data->>'titre'='change';
select 'messages de la Direction toujours la (attendu 5):', count(*) from inbox where user_id=:'adm' and kind in ('message','inscription');
select 'Awa peut marquer lu (attendu 2 lignes lues):', count(*) from inbox where user_id=:'stu' and kind='doc' and lu;

\echo '--- 9. liste des destinataires'
set role authenticated; select set_config('request.jwt.claim.sub',:'stu',false);
select 'etudiant : groupes (attendu 1) et personnes (attendu 1 = Direction):', jsonb_array_length(public.list_recipients()->'groups')||' / '||jsonb_array_length(public.list_recipients()->'people');
select set_config('request.jwt.claim.sub',:'aut',false);
select 'autre : aucun etudiant dans les personnes (attendu 0):', count(*) from jsonb_array_elements(public.list_recipients()->'people') p where p->>'role'='apprenant';
select set_config('request.jwt.claim.sub',:'adm',false);
select 'Direction : tout le monde sauf elle (attendu 6):', jsonb_array_length(public.list_recipients()->'people');
reset role;
select 'fin';
