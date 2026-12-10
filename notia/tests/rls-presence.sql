-- Test serveur : signature de présence (appels / émargements).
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
select public.admin_create_user('bob@ex.fr','secret12','apprenant','{"nom":"Bob E","groupe":"MCO","annee":"1re année"}'::jsonb) as stu2 \gset
select public.admin_create_user('prof@ex.fr','secret12','formateur','{"nom":"Prof P"}'::jsonb) as prof \gset
select public.admin_create_user('prof2@ex.fr','secret12','formateur','{"nom":"Prof Q"}'::jsonb) as prof2 \gset
reset role;
insert into modules(id,formateur_id,data) values ('m1',:'prof','{"nom":"Algo","annee":"1re année","formations":["BTS"]}');
insert into seances(id,module_id,data) values
 ('s_today','m1',jsonb_build_object('date',to_char((now() at time zone 'Europe/Paris')::date,'YYYY-MM-DD'),'debut','08:00','fin','18:00')),
 ('s_old','m1','{"date":"2020-01-01","debut":"08:00","fin":"10:00"}'),
 ('s_off','m1',jsonb_build_object('date',to_char((now() at time zone 'Europe/Paris')::date,'YYYY-MM-DD'),'debut','08:00','fin','10:00','annule',true));
\i /home/user/Mes-widgets/notia/supabase/presence.sql
\set VERBOSITY terse

-- Avant le lancement : personne ne peut signer
set role authenticated; select set_config('request.jwt.claim.sub',:'stu',false);
select 'etudiant ne peut pas lancer (attendu erreur):' ; select public.launch_presence('s_today',15);
select 'etudiant voit 0 demande (attendu 0):', count(*) from appels;
reset role;

-- Un autre enseignant ne peut pas lancer
set role authenticated; select set_config('request.jwt.claim.sub',:'prof2',false);
select 'autre enseignant refuse (attendu erreur):'; select public.launch_presence('s_today',15);
-- L'enseignant du module : séance d'un autre jour refusée, séance annulée refusée, séance du jour acceptée
select set_config('request.jwt.claim.sub',:'prof',false);
select 'autre jour refuse (attendu erreur):'; select public.launch_presence('s_old',15);
select 'annulee refusee (attendu erreur):'; select public.launch_presence('s_off',15);
select 'lancement du jour ok (attendu id non vide):', length(public.launch_presence('s_today',15))>0;
select 'deja ouverte (attendu erreur):'; select public.launch_presence('s_today',15);
reset role;
select 'notifs: Awa recue, Bob (autre formation) non (attendu 1 0):', (select count(*) from inbox where user_id=:'stu' and kind='presence'), (select count(*) from inbox where user_id=:'stu2' and kind='presence');
select 'le lanceur (enseignant) n''est pas notifie (attendu 0):', count(*) from inbox where user_id=:'prof' and kind='presence';

-- Signatures
select id as aid from appels where seance_id='s_today' \gset
set role authenticated; select set_config('request.jwt.claim.sub',:'stu2',false);
select 'Bob hors formation refuse (attendu erreur):'; select public.sign_presence(:'aid');
select set_config('request.jwt.claim.sub',:'stu',false);
select 'Awa signe:'; select public.sign_presence(:'aid');
select 'Awa signe deux fois sans doublon:'; select public.sign_presence(:'aid');
select 'Awa voit sa signature (attendu 1):', count(*) from emargements;
-- falsification directe impossible
select 'insert direct refuse (attendu erreur):'; insert into emargements(appel_id,user_id,role,nom) values (:'aid',:'stu2','apprenant','Bob');
select 'update direct refuse (attendu erreur):'; update appels set expire_at = now() + interval '1 day';
select 'delete direct refuse (attendu erreur):'; delete from emargements;
select set_config('request.jwt.claim.sub',:'prof2',false);
select 'autre enseignant ne voit rien (attendu 0 0):', (select count(*) from appels), (select count(*) from emargements);
select set_config('request.jwt.claim.sub',:'prof',false);
select 'enseignant signe:'; select public.sign_presence(:'aid');
select 'enseignant voit 2 signatures (attendu 2):', count(*) from emargements;
select set_config('request.jwt.claim.sub',:'stu',false);
select 'Awa ne peut pas clore (attendu erreur):'; select public.close_presence(:'aid');
select set_config('request.jwt.claim.sub',:'prof',false);
select 'enseignant clot:'; select public.close_presence(:'aid');
select set_config('request.jwt.claim.sub',:'stu',false);
select 'signature apres cloture (attendu erreur):'; select public.sign_presence(:'aid');
reset role;
select 'etat final cloture (attendu t):', ferme_at is not null from appels where id=:'aid';

-- Expiration automatique
update appels set ferme_at=null, expire_at = now() - interval '1 minute' where id=:'aid';
delete from emargements where role='apprenant';
set role authenticated; select set_config('request.jwt.claim.sub',:'stu',false);
select 'apres expiration (attendu erreur):'; select public.sign_presence(:'aid');
-- La Direction relance, n'importe quel jour
select set_config('request.jwt.claim.sub',:'adm',false);
select 'direction relance seance ancienne (attendu id):', length(public.launch_presence('s_old',30))>0;
select 'direction relance la seance du jour:', length(public.launch_presence('s_today',15))>0;
select 'direction voit tout (attendu 2):', count(*) from appels;
reset role;
select 'enseignant notifie quand la Direction lance (attendu 1):', count(*) from inbox where user_id=:'prof' and kind='presence';
select 'signatures de l''enseignant conservees a la relance (attendu 1):', count(*) from emargements where appel_id=:'aid' and role='formateur';
set role anon; select 'anon sans acces (attendu erreur):'; select count(*) from appels;
