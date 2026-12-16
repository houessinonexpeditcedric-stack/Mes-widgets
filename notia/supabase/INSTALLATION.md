# Mise en ligne de Excellentia Campus avec base de données partagée (Supabase)

La version hébergée de Excellentia Campus partage les données entre tous les utilisateurs (direction, enseignants, étudiants…), gère les vrais comptes
(connexion, « mot de passe oublié ») et stocke les documents et cours. Les pages de démonstration restent des démos locales.

## 1. Préparer Supabase (une seule fois)

1. **Base de données** : Supabase → *SQL Editor* → *New query* → collez tout le contenu de `supabase/schema.sql` → *Run*.
   (Le script peut être relancé sans risque.)
2. **Authentication → Sign In / Providers → Email** : désactivez **« Confirm email »** (l'école valide elle-même les comptes dans Excellentia Campus).
3. **Authentication → URL Configuration** : *Site URL* = l'adresse où Excellentia Campus sera hébergé (étape 2), et ajoutez-la aussi dans *Redirect URLs*.
4. **Authentication → Rate limits / SMTP** : le service d'e-mail par défaut est limité (quelques e-mails par heure).
   Pour une vraie utilisation (mots de passe oubliés), configurez un SMTP de l'école (*Authentication → SMTP Settings*).
5. Gardez la région **Europe** (RGPD). N'utilisez et ne partagez **jamais** la clé `service_role` / « secret » : seule la clé *publishable* est utilisée.

## 2. Héberger la page

`./notia/make-site.sh` génère `docs/index.html` (URL et clé publique du projet déjà renseignées dans `notia/supabase/config.env`).
Hébergez ce dossier `docs/` n'importe où (fichiers statiques) :

- **Netlify Drop** (le plus simple) : glissez le dossier `docs/` sur https://app.netlify.com/drop → vous obtenez une adresse https.
- **GitHub Pages** : *Settings → Pages* → branche à publier, dossier `/docs`.
- Cloudflare Pages, OVH, etc. : copiez simplement `docs/`.

Reportez l'adresse obtenue dans *Site URL* (étape 1.3).

## 3. Premier démarrage

1. Ouvrez l'adresse du site → *Connexion* : la page **« Première utilisation »** apparaît (tant qu'aucun compte n'existe).
   Créez le compte de la direction : il devient automatiquement administrateur. Faites-le vous-même, tout de suite après la mise en ligne.
2. Dans l'espace direction : réglages de l'école (nom, logo, signature, formations), modules, codes d'inscription.
3. Créez les comptes du personnel (*Personnel*) et importez les étudiants (CSV) : un mot de passe provisoire est généré pour chacun.
   Les étudiants peuvent aussi s'inscrire seuls avec un code d'inscription, la direction valide ensuite.

## Ce qui est partagé / protégé

- Chaque personne ne voit que ce que son rôle permet (règles de sécurité *Row Level Security* dans `schema.sql`) : un étudiant ne voit que ses notes **publiées**,
  un enseignant que ses modules, les documents selon leur public, l'historique uniquement la direction.
- Les données sont rechargées toutes les minutes et à chaque connexion.
- Fichiers (documents, cours) : 6 Mo maximum chacun.

## Mettre à jour

Après une évolution de `notia/index.html` : `./notia/make-site.sh` puis re-déployer `docs/`. Si `schema.sql` évolue, le relancer dans le SQL Editor.

## Notifications push (téléphone, site fermé)

À faire une seule fois, après `notifications.sql` :

1. **SQL Editor** : exécuter `push.sql` (active l'extension `pg_net`, crée les tables et le déclencheur).
2. **Edge Functions** > *Deploy a new function* > nom exact `push` > coller le contenu de `supabase/functions/push/index.ts`. Dans les réglages de la fonction, **désactiver « Verify JWT »** (l'appel est protégé par le secret).
3. **Edge Functions > Secrets** : ajouter `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `PUSH_SECRET` (valeurs du fichier privé remis séparément) et `VAPID_SUBJECT` = `mailto:contact@excellentia-formation.fr`.
4. **SQL Editor** : relier la base à la fonction (remplacer `LE_SECRET` par la valeur de `PUSH_SECRET`) :
   `insert into push_config(url, secret) values ('https://jcunnmdeglsgqzgwbtzp.supabase.co/functions/v1/push', 'LE_SECRET');`
5. Chaque personne active ensuite les notifications depuis **Mon profil**. Sur iPhone/iPad (iOS 16.4 minimum), il faut d'abord ajouter le site à l'écran d'accueil.

Si la fonction répond 502 « subs », exécuter : `grant usage on schema public to service_role; grant select, delete on public.push_subs to service_role;` (déjà inclus dans push.sql).

Ne jamais publier la clé privée ni `PUSH_SECRET` (le dépôt est public). La clé publique VAPID est dans `index.html`.

## Assistant IA (facultatif)
Un bouton « Assistant » répond aux questions d'aide sur l'école et l'application. Il ne reçoit aucune note ni donnée personnelle.
1. **SQL Editor** : exécuter `assistant.sql` (compteur de questions par jour).
2. **Edge Functions** > *Deploy a new function* > nom exact `assistant` > coller `supabase/functions/assistant/index.ts`. Laisser **« Verify JWT » activé**.
3. **Edge Functions > Secrets** : ajouter `ANTHROPIC_API_KEY` (clé créée sur console.anthropic.com, avec une limite de dépense mensuelle). Facultatif : `ASSISTANT_LIMIT` (questions par personne et par jour, 30 par défaut) et `ASSISTANT_MODEL`.
Sans la fonction ou sans clé, l'assistant répond poliment qu'il n'est pas installé. Coût : quelques centimes pour des centaines de questions avec le modèle par défaut.

## Double authentification (facultative)

- Dans Supabase : **Authentication → Sign In / Providers → Multi-Factor** : « TOTP » doit être activé (c'est le cas par défaut).
- Chaque personne l'active elle-même dans **Mon profil → Double authentification** (application Google Authenticator, Microsoft Authenticator, Authy…).
- **Téléphone perdu ?** Dans Supabase : Authentication → Users → la personne → « Remove MFA factors ». Elle se reconnecte alors avec son seul mot de passe.
- Limite : la vérification du code est faite par le site à la connexion. Elle n'empêche pas à elle seule un appel direct au serveur avec le mot de passe. Pour une protection stricte côté serveur, il faudra ajouter des règles « aal2 » sur les tables (à tester sur une copie).

### Double authentification imposée par le serveur (`mfa-serveur.sql`)

Exécuter `mfa-serveur.sql` **en dernier**, après tous les autres scripts (et à nouveau si `schema.sql` ou `droits-etendus.sql` sont relancés, car ils redéfinissent `my_role()`).
Effet : une personne qui a activé la double authentification n'obtient plus aucune donnée (tables ni fonctions) tant que sa session n'a pas validé le code à 6 chiffres. Les autres personnes ne sont pas concernées.
Testé sur une base PostgreSQL locale : session sans code = 0 donnée et création de compte refusée ; session avec code = accès normal ; visiteur anonyme = réglages publics seulement.


## Double authentification obligatoire pour le personnel (mfa-obligatoire.sql)

À exécuter **en dernier**, après `mfa-serveur.sql`, et seulement quand la version du site qui affiche l'écran d'activation est en ligne.
Tout compte qui n'est pas « apprenant » doit alors activer la double authentification : juste après le mot de passe, le site affiche l'écran d'activation (QR code) et le serveur refuse tout accès aux données tant qu'elle n'est pas activée.
- Avant de l'exécuter : avoir au moins **deux comptes Direction**, et vérifier que chacun peut activer la double authentification.
- Retour en arrière : ré-exécuter `mfa-serveur.sql`.
- Téléphone perdu : Supabase > Authentication > Users > la personne > « Remove MFA factors ».
- Si `schema.sql` ou `droits-etendus.sql` sont relancés un jour, relancer ensuite `mfa-serveur.sql` puis `mfa-obligatoire.sql`.

## Avis et réclamations des étudiants (qualite.sql)

À exécuter une fois dans le SQL Editor (après `justificatifs.sql`). Ajoute la table `retours` et deux fonctions : l'étudiant envoie un avis (note de 1 à 5) ou une réclamation, la Direction répond depuis la page **Qualité**.
Chaque étudiant ne voit que ses propres retours ; la Direction voit tout (avec la double authentification). Sans ce script, le site fonctionne mais les avis et réclamations ne sont pas enregistrés.
Le bouton « Préparer pour l'école » supprime aussi les avis et réclamations de test (ré-exécuter `preparer-ecole.sql` une fois après `qualite.sql` pour que cette suppression soit prise en compte).

## Questionnaire de satisfaction détaillé (qualite-questionnaire.sql)

À exécuter une fois dans le SQL Editor, **après `qualite.sql`** et **avant** de publier la version du site qui l'utilise. Ajoute à chaque avis une note de 1 à 5 par critère et la réponse « je recommande ». Sans ce script, l'envoi d'un avis échoue.

## « Préparer pour l'école » (preparer-ecole.sql)

À exécuter une fois dans le SQL Editor, après `mfa-serveur.sql` et `mfa-obligatoire.sql`. Ajoute la fonction `reset_for_launch` utilisée par le bouton **Paramètres › Préparer pour l'école** (Direction principale, avec double authentification).
Elle supprime définitivement les données de test (étudiants et leurs comptes, notes, présences, justificatifs, documents émis, dossiers, cours, messages, codes, historique) et conserve les réglages de l'école et les comptes « admin ». Options : garder les modules, supprimer le personnel de test, verrouiller l'outil après usage. Le site télécharge d'abord une sauvegarde complète et demande de taper PREPARER.
