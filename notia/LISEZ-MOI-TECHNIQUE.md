# Excellentia Campus : documentation technique

Plateforme de gestion des notes de **Excellentia Formation** (Toulouse). Ce document permet à un développeur de reprendre le projet sans l'auteur.

## Vue d'ensemble
- **Une seule page** : `notia/index.html` (HTML, CSS et JavaScript sans framework, sans étape de compilation).
- **Trois versions générées** à partir de ce fichier :
  | Fichier | Génération | Usage |
  |---|---|---|
  | `notia/demo.html` | `./make-demo.sh` | Démonstration avec données fictives, stockage dans le navigateur |
  | `docs/index.html` | `./make-site.sh` | **Version hébergée** (GitHub Pages), connectée à Supabase |
  | `notia/index.html` | (source) | Version locale vide, sans serveur |
- **Base de données et comptes** : Supabase (PostgreSQL, authentification, règles de sécurité par ligne).
- **Hébergement du site** : GitHub Pages, dossier `docs/`.

## Modifier le site (marche à suivre)
1. Modifier `notia/index.html`.
2. Régénérer : `cd notia && ./make-demo.sh && ./make-site.sh`.
3. Tester (voir plus bas), puis commit.
4. Publier : fusionner dans la branche **`production`** (c'est la seule publiée par GitHub Pages).

> Ne jamais modifier `docs/index.html` ou `notia/demo.html` à la main : ils sont écrasés à chaque génération.

## Branches
- `production` : publiée par GitHub Pages (*Settings → Pages → Deploy from a branch → production, dossier /docs*). Ne recevoir que du code testé.
- Branche de travail (par exemple `ccr-…`) : développement.
- `main` : ancien projet Android « Mes widgets », sans rapport avec la plateforme.

## Configuration Supabase
- Valeurs publiques dans `notia/supabase/config.env` : `SB_URL` et `SB_KEY` (clé **publishable**). **Ne jamais mettre la clé `service_role` ni une clé secrète dans le dépôt ou dans le site.**
- Installation d'une base neuve : `notia/supabase/INSTALLATION.md`, puis exécuter `schema.sql` dans *SQL Editor*.
- Scripts complémentaires (déjà inclus dans `schema.sql`, utiles pour une base existante) : `grants.sql` (droits d'accès aux tables), `dossier.sql` (dossier de l'étudiant), `conventions.sql` (droit « générer les conventions » accordé par la Direction : fonction `can_conv()`, garde du profil et politiques `docs`), `planning.sql` (emploi du temps : table `seances`, droit « planning » accordé par la Direction, fonction `can_plan()`, garde du profil et politiques de lecture/écriture).
- Réglages à faire dans Supabase : *Authentication → Providers → Email → Confirm email* désactivé, et *URL Configuration* (Site URL et Redirect URLs = adresse du site).
- L'envoi des e-mails (mot de passe oublié) utilise le service par défaut de Supabase, limité en volume : prévoir un SMTP propre à l'école.

## Architecture du code (`notia/index.html`)
- **État** : objet `db` en mémoire (`users`, `modules`, `evals`, `apps`, `codes`, `archives`, `docs`, `cours`, `log`) et `S()` pour les paramètres.
- **Synchronisation** : `save()` marque l'état modifié, `flush()` envoie à Supabase uniquement les lignes changées (comparaison avec `snap`), `pull()` relit à la connexion puis toutes les 5 min (et au retour sur l’onglet). Liste blanche d'écriture par rôle : `WR`.
- **Interface** : délégation d'événements. `data-act="x"` appelle `A.x`, `data-form="x"` appelle `F.x`. `render()` redessine la page, `openModal()` ouvre une fenêtre.
- **Rôles** : `admin` (direction), `rh`, `commercial`, `formateur`, `apprenant`, `autre`. Navigation : `NAV`. Droits de gestion : `MANAGE` et `canManage()`.
- **PDF** : classe `PdfDoc` écrite à la main (sans bibliothèque) : relevés, attestations, bulletins, conventions (`convDraw`).
- **Documents d'un étudiant** : stockés dans la table `docs` avec `aud = 'u:<id de l'étudiant>'` (dossier personnel).
- **Sécurité** : les règles de visibilité sont **doublées côté serveur** (politiques RLS dans `schema.sql`). Toute nouvelle fonction doit être protégée dans les deux endroits.
- Constantes à connaître : `DEMO` (version de démonstration), `APP` (nom affiché), `SB` (vrai si Supabase configuré), clés de stockage `notia_prod_db3`, `notia_demo_db3` (ne pas renommer : cela ferait perdre les données locales).

## Tests
Scripts Playwright dans `notia/tests/` (Node.js, `npm i playwright`). Ils ouvrent `demo.html` et le site généré dans un navigateur et vérifient les parcours :
`supabase-mock.js` (connexion et synchronisation simulées), `parcours-roles.js`, `confidentialite.js`, `message-code.js`, `dossier.js`, `conventions.js`.
Les chemins de fichiers sont à adapter à votre poste. Les tests ne contactent jamais le vrai Supabase.

## Données et conformité
- Les données personnelles (RGPD) sont dans Supabase. Le texte de la page de confidentialité est un **modèle** à faire valider par l'école ou son DPO.
- Sauvegarde complète : menu Paramètres, « Sauvegarde ». À faire régulièrement et à conserver hors de la plateforme.
- Les textes juridiques des conventions (`convDraw`) doivent être validés par l'école.

## Si le projet change de mains
Transférer ensemble : le dépôt GitHub, le projet Supabase, et le nom de domaine. Mettre à jour *URL Configuration* dans Supabase si l'adresse change.


## Emploi du temps

- Données : table `seances` (`id`, `module_id`, `data` jsonb : date, début, fin, salle, remarque, annulation, identifiant de série). Aucun nouveau secret ni service.
- Qui voit quoi (appliqué par la base, pas seulement par l'écran) : la Direction et les personnes autorisées voient tout ; un enseignant voit les séances de ses modules ; un étudiant voit celles des modules de sa formation et de son année (`module_applies`).
- Qui écrit : la Direction, et les membres RH / commercial / autre à qui la Direction a coché « Planning » dans Utilisateurs (`u.peutPlan`, protégé par `profiles_guard`). Les enseignants et étudiants sont en lecture seule.
- Fonctions : création unitaire ou en série hebdomadaire (jours à ignorer), modification, annulation avec motif, suppression d'une séance ou d'une série, détection des conflits (enseignant, salle, groupe) avec confirmation, heures prévues par module, PDF de la semaine ou du mois, export `.ics` (séances annulées marquées `STATUS:CANCELLED`).
- Tests : `tests/planning.js` (navigateur, version démo) et `tests/rls-planning.sql` (règles de sécurité sur PostgreSQL local).

## Codes d'inscription : validité

- Chaque code peut avoir une date limite (`exp`, jour inclus, heure de Paris) et un nombre maximum d'utilisations (`max`). « Usage unique » = `max` à 1. Durée fixe : 5 jours (constante `CODE_JOURS`).
- Appliqué par la base (`check_code` et `handle_new_user`, script `supabase/codes-validite.sql` pour une base existante), pas seulement par l'écran. Un code expiré, complet ou désactivé est refusé.
- La liste des codes affiche l'état (Actif, Expiré, Complet, Désactivé) et un bouton « Prolonger » (5 jours à partir d'aujourd'hui).
- Tests : `tests/codes-validite.js` et `tests/rls-codes-validite.sql`.

## Mots de passe

- Règle appliquée par l'écran (fonctions `pwProblems` / `pwError`) à la création de compte, au nouveau mot de passe, au changement dans « Mon profil », à la création et à la réinitialisation par la Direction : 10 caractères minimum, au moins une lettre, un chiffre et un caractère spécial, pas de mot courant (password, azerty…), ni nom, prénom ou e-mail. Un indicateur en direct s'affiche sous le champ. Les mots de passe générés (12 caractères, avec un caractère spécial) respectent toujours la règle.
- Bouton « Afficher / Masquer » sur chaque champ mot de passe (fonction `eyes`).
- Côté Supabase, à régler dans le tableau de bord : Authentication → Sign In / Providers → Email → longueur minimale du mot de passe (10) et exigences de caractères, afin que la règle ne puisse pas être contournée en appelant l'API directement.
- Tests : `tests/mdp-regles.js`, `tests/mdp-voir.js`.

## Avatars

- Pas d'envoi de photo : chaque personne choisit un avatar illustré (homme ou femme, trois teintes de peau) ou garde ses initiales. Le genre n'est jamais déduit du prénom : c'est un choix de la personne.
- Stocké dans les données du profil (`avatar` : `h1`..`h3`, `f1`..`f3` ; `avatarSkip` si la personne préfère ses initiales). Toute autre valeur est ignorée à l'affichage (`avOk`). Affiché dans le menu, l'annuaire et la liste des utilisateurs.
- Version réelle uniquement : à la première connexion, une fenêtre propose le choix (une seule fois). Modifiable ensuite dans « Mon profil ».
- Serveur : `avatar` et `avatarSkip` sont ajoutés aux champs modifiables par chacun sur son propre profil (`profiles_guard`, script `supabase/avatar.sql` pour une base existante).
- Tests : `tests/avatar.js`, `tests/rls-avatar.sql`.

### Photo facultative

- En plus de l'avatar, chaque personne peut ajouter une photo (JPEG, PNG ou WebP, recadrée en carré de 256 px, quelques Ko, champ `photo` du profil). Priorité d'affichage : photo, puis avatar, puis initiales. Choisir un avatar retire la photo ; la photo peut être retirée par la personne ou par la Direction (« Retirer la photo » dans Utilisateurs).
- Le script `supabase/avatar.sql` autorise `avatar`, `avatarSkip` et `photo`. Tests : `tests/photo.js`, `tests/rls-photo.sql`.

## Cachet et signature : droit délégué par la Direction

- Le cachet et la signature de l'école (ligne `signature` de la table `settings`, non publique) apparaissent sur les relevés, attestations, bulletins et dans le cadre « Pour l'organisme de formation » des conventions.
- Direction : carte « Cachet et signature » dans Paramètres, comme avant.
- La Direction peut aussi autoriser d'autres personnes (RH, commercial, autre personnel) à les changer : case « Signature » dans la liste des utilisateurs (donnée `peutSign` du profil, comme `peutConv` et `peutPlan`). Les personnes autorisées voient une page « Cachet et signature » dans leur menu ; elles ne peuvent rien changer d'autre dans les réglages.
- Serveur : fonction `can_sign()` ; la politique `settings_write` n'ouvre à ces personnes que la ligne `key = 'signature'` ; `profiles_guard` réserve `peutSign` à la Direction. Script `supabase/signature.sql` à exécuter une fois sur une base existante.
- Le client n'envoie que la ligne `signature` pour une personne autorisée (`wrOf`, `rowsFor`). Le retrait du cachet est aussi enregistré (valeur vide). Chaque changement est inscrit dans l'Historique.
- Tests : `tests/signature.js` (navigateur, version démo) et `tests/rls-signature.sql` (règles de sécurité sur PostgreSQL local).
- Ne jamais mettre l'image de la signature dans le dépôt ni dans `docs/` : le site est public. Elle se charge depuis Paramètres, et reste dans la base.

## Logo des documents imprimés

- Deux logos : le petit rond (`logo`, menu, accueil) et le logo complet avec nom et slogan (`logoDoc`, en-tête des relevés, attestations, bulletins et PDF). Le logo complet par défaut est la constante `LOGO_DOC_DEF` (texte foncé, fond transparent).
- `logoDoc` absent = logo officiel ; `''` = retiré (retour au petit logo + nom). Boutons « Retirer » et « Logo officiel » dans Paramètres, réservés à la Direction.
- En-têtes : `hdLeft()` (pages imprimables) et `pdfHeader()` (PDF). `prepImg(url, max)` accepte une taille maximale (1500 px pour ce logo).

## Notifications et messagerie

- **Cloche** (en haut à droite sur ordinateur, dans la barre du haut sur mobile) : nombre de notifications non lues, panneau des 12 dernières, « Tout marquer comme lu ». **Messagerie** : page dans le menu de chaque rôle (reçus, envoyés, conversations, réponse, suppression de sa propre copie). Pas d'e-mail : tout reste dans l'application.
- **Interface de la messagerie** : style messagerie instantanée. **Une conversation par personne** (clé `p:<id>`), tous objets confondus ; un envoi à plusieurs personnes reste une annonce à part (clé `b:<fil>`). Pour retrouver le destinataire d'un envoyé, le déclencheur `inbox_sent_pid` (`supabase/conversations.sql`, déjà inclus dans `schema.sql`, avec rattrapage des anciens messages) ajoute `pid` aux messages envoyés à une seule personne. Sans lui, le client retombe sur le nom du destinataire. **Deux colonnes sur ordinateur** (liste à gauche avec recherche, conversation à droite), une colonne sur mobile (bouton ←). Bulles aux couleurs de l'école, bouton « i » avec la fiche de la personne (rôle, formation ou fonction, suppression de la conversation). **Accusé de lecture** : le déclencheur `inbox_read_receipt` (`supabase/read-receipts.sql`, déjà inclus dans `schema.sql`, avec rattrapage) ajoute `lus` et `lu_at` à la copie « envoyé » quand un destinataire ouvre le message ; affiché « ✓ Lu » (ou « Lu par n/N » pour une annonce). Seul le serveur écrit ces champs. Tests : `tests/rls-receipts.sql`, `tests/notifications.js`, `tests/messages-edit.js`. Liste des conversations (avatar, dernier message, pastille de non-lus) ; conversation en bulles (les miens à droite, jour et heure, mention « modifié »), zone de réponse en bas (Entrée envoie sur ordinateur, Maj+Entrée pour un retour à la ligne ; sur mobile Entrée = retour à la ligne). Le brouillon est conservé si la page se rafraîchit. Un nouveau message passe par une fenêtre.
- **Table `inbox`** (une ligne par personne et par élément) : `kind` (message, sent, doc, note, releve, planning, cours, inscription), `ref` (regroupe les notifications de même sujet tant qu'elles ne sont pas lues : « Nouvelle note × 2 »), `lu`, `n`, `data` (titre, texte, lien, sujet, corps, thread, expéditeur). Chacun ne lit, ne marque « lu » et ne supprime que ses lignes (RLS) ; aucun droit d'insertion direct.
- **Notifications automatiques, créées par le serveur** (déclencheurs `tg_notify_*`, fonction interne `notify_user`) : document ajouté (selon le public : tous, étudiants, personnel, enseignants, dossier d'un étudiant), note publiée, relevé validé, séance ajoutée/modifiée/annulée (étudiants concernés + enseignant du module), cours déposé, nouvelle demande d'inscription (Direction, et service commercial pour un étudiant). La personne qui agit n'est jamais notifiée.
- **Messages** : fonction `send_message(destinataires, objet, texte, réponse)` ; l'expéditeur est celui de la session (impossible d'usurper), 4 000 caractères maximum, 40 messages par heure. Droits : Direction → tout le monde ; RH, commercial, autre personnel, enseignants → le personnel ; RH, commercial → étudiants (tous ou par formation) ; enseignant → ses étudiants (« Mes étudiants ») ; étudiant → la Direction. Répondre à un message reçu est toujours possible. `list_recipients()` renvoie à l'interface les groupes et personnes autorisés.
- **Version démo** : mêmes règles appliquées dans le navigateur (`demoSend`, `demoResolve`, `evNotify`). **Version hébergée** : le client interroge `inbox` à la connexion, puis toutes les 45 s (onglet visible) et au retour sur l'onglet ; un toast « Vous avez un nouveau message » apparaît à l'arrivée d'un élément.
- Script `supabase/notifications.sql` à exécuter une fois sur une base existante (déjà inclus dans `schema.sql`). Tests : `tests/notifications.js` (navigateur, démo) et `tests/rls-notifications.sql` (règles de sécurité sur PostgreSQL local).
- Correctif associé : en version hébergée, un document ou un cours ajouté n'était pas envoyé immédiatement au serveur (écriture dans le navigateur seulement) ; il passe maintenant par `save()`.
- **Notifications push** (téléphone ou ordinateur, site fermé) : `sw.js` (service worker, aucun cache), `manifest.webmanifest` et icônes. Chaque appareil s'active depuis « Mon profil » > « Notifications sur cet appareil » (table `push_subs`, RPC `push_register` / `push_unregister`, 10 appareils max par personne). Le déclencheur `inbox_push` appelle via `pg_net` la fonction Edge `supabase/functions/push` (protégée par l'en-tête `x-push-secret`, « Verify JWT » désactivé), qui envoie avec les clés VAPID. Seuls l'expéditeur et l'objet s'affichent, jamais le contenu. **Activé par défaut** : à la connexion, si l'autorisation du navigateur est déjà accordée l'appareil est inscrit sans action ; dans l'application installée (mode standalone), l'autorisation est demandée une seule fois au premier appui, sans passer par le bouton. Pas de demande dans un simple onglet de navigateur. Le bouton « Désactiver » mémorise le choix sur l'appareil (`notia_push_off`) et empêche toute réactivation automatique. Une panne du push n'empêche jamais la notification dans la cloche. Les appareils expirés (404/410) sont retirés. À la déconnexion, l'appareil est retiré pour qu'un téléphone partagé ne reçoive pas les alertes de la personne précédente. Tests : `tests/rls-push.sql`, `tests/push.js`. Voir `supabase/INSTALLATION.md`, section « Notifications push ».
- **Modifier ou retirer un message envoyé** (`supabase/messages-edit.sql`, déjà inclus dans `schema.sql`) : RPC `edit_message(p_sent_id, p_sujet, p_corps)` (10 minutes après l'envoi) et `retract_message(p_sent_id)` (24 heures). Seul l'auteur peut agir, vérifié côté serveur. Tous les exemplaires d'un envoi (copie « envoyé » et une copie par destinataire) partagent la même `created_at`, ce qui permet de les retrouver sans toucher aux autres messages du fil. Une modification ajoute `edited` aux données, ne change pas `n` et ne déclenche donc aucun push. Tests : `tests/rls-messages-edit.sql`, `tests/messages-edit.js`.
- **Recherche dans la plateforme** : bouton loupe à côté de la cloche (barre du haut sur mobile) et raccourci Ctrl/⌘ + K. Recherche insensible aux accents et aux majuscules dans les pages du menu, les personnes (selon les droits du rôle : annuaire du personnel, ou liste des utilisateurs/étudiants pour la Direction, les RH et le commercial), les modules, les cours, les documents et les séances à venir. Elle ne cherche que dans les données déjà chargées pour la personne connectée (donc dans ses droits). Choisir un résultat ouvre la page, filtrée sur le nom pour une personne, sur la bonne semaine pour une séance.
- **Signature de présence (émargement)** : pages « Présence » (étudiant), « Présences » (enseignant, Direction). Règle centrale : **aucune signature n'est possible tant que l'enseignant du module ou la Direction n'a pas lancé la demande** (durée au choix : 10 min à 2 h). L'enseignant ne peut lancer que le jour de la séance et pour ses modules ; la Direction peut lancer ou relancer n'importe quelle séance. Les étudiants concernés (même règle de formation/année que les cours) et l'enseignant reçoivent une notification (et une alerte push) ; ils signent pendant que la demande est ouverte. L'enseignant ou la Direction peut clôturer ; la demande se ferme aussi toute seule à l'heure limite. Un cours est **validé** quand l'enseignant a signé ; la liste montre qui est présent ou absent. Côté serveur (`supabase/presence.sql`, inclus dans `schema.sql`) : tables `appels` et `emargements` en lecture seule pour l'application (aucun droit d'écriture), fonctions `launch_presence`, `close_presence`, `sign_presence` qui contrôlent le rôle, le jour, l'appartenance au cours et l'ouverture ; une signature ne peut être ni falsifiée ni ajoutée après la clôture. La page se met à jour toute seule (6 s). Tests : `tests/rls-presence.sql`, `tests/presence.js`.
- **Version modèle (plusieurs écoles)** : tout ce qui est propre à une école est regroupé dans le bloc `ECOLE` de `index.html` (marqueurs `/*ECOLE:DEBUT*/ … /*ECOLE:FIN*/`, ne pas le modifier à la main) et dans un dossier `ecoles/<identifiant>/` (`ecole.json`, `logo.png`, icônes). `ecoles/excellentia/` est l'école de référence ; `ecoles/_modele/` sert de point de départ (`./nouvelle-ecole.sh <identifiant>`). `python3 tools/build.py <identifiant>` produit `dist/<identifiant>/` (site connecté à la base de l'école, démonstration, manifeste, service worker, icônes) : nom, titres, couleurs (variables CSS et variantes `rgba`), valeurs par défaut des Paramètres, clé push publique, adresse et clé publiques Supabase. Il refuse les valeurs « À_REMPLIR » et toute clé Supabase non publique. `tools/cles-push.js` génère les clés push hors du dépôt. Pour Excellentia, `python3 tools/build.py excellentia` reproduit **à l'octet près** les fichiers de `make-demo.sh` / `make-site.sh` (vérifié). Procédure complète : `GUIDE-NOUVELLE-ECOLE.md`. Test : `tests/modele.js` (construit une école fictive, vérifie qu'aucune trace d'Excellentia ne subsiste et que l'application s'affiche aux couleurs et au nom de l'école).
- **Documents officiels vérifiables (QR code)** : les relevés de notes et attestations d'inscription sont **émis** par l'administration et enregistrés dans la table `documents_emis` (`supabase/documents-verif.sql`, inclus dans `schema.sql`) : identifiant UUID (celui du QR code), numéro lisible `DOC-AAAA-NNNNN` (compteur annuel atomique), étudiant, type, date, école, photographie du contenu (`contenu`), statut annulé. **Aucune écriture directe** : fonctions `emettre_document` (Direction : relevés et attestations ; RH, commercial, autre personnel : attestations), `annuler_document` (Direction) et `verifier_document` (publique, `anon`). La page publique `#verifier/<uuid>` ne renvoie que : trouvé, numéro, type, date, école, nom de l'étudiant, annulé. Pas de recherche par numéro (séquentiel, donc énumérable) : seul l'identifiant du QR code ouvre la page. Côté application : générateur de QR code autonome (`QR.make`, octets, correction M, versions 1 à 10, vérifié contre une bibliothèque de référence), bloc de vérification en bas de la dernière page du PDF (QR code, numéro en clair dessous, adresse), régénération à l'identique d'un document émis depuis sa photographie (attestation : `attSnap` / `drawAttSnap` ; relevé : `drawRel` sur le contenu enregistré). Le relevé est émis automatiquement à la validation par la Direction (bouton de rattrapage « Émettre les relevés validés » dans Validation) ; l'annulation de la validation annule le document. L'étudiant ne fabrique plus ses documents : il télécharge ceux qui ont été émis (« Mes documents officiels ») ou en fait la demande à la Direction par la messagerie. Tests : `tests/rls-documents.sql`, `tests/documents.js` (lit réellement le QR code du PDF avec OpenCV).
  - **Anti-falsification** : la page publique affiche aussi les chiffres clés enregistrés (formation, année, moyenne, notes par module) et une **empreinte SHA-256** du contenu (12 premiers caractères, imprimés sur le PDF sous le QR code). Le QR code seul ne prouve pas que le texte du PDF est intact : la personne qui vérifie doit comparer les notes et l'empreinte de la page avec le PDF. Il faut ré-exécuter `supabase/documents-verif.sql` (sans danger, il est répétable) pour activer ces ajouts ; avant cela, l'application continue de fonctionner (sans empreinte).
  - **Contrôle automatique** : sur la page de vérification, la personne dépose le PDF reçu ; le navigateur (sans envoi du fichier) en lit le texte (`pdfTexts`, PDF de l'application, compressé ou non) et le compare aux données publiques (`vcCompare` : numéro, empreinte, nom, année, formation, moyenne, notes et coefficients). Verdict : Conforme / Non conforme (avec le détail) / Lecture impossible (scan, photo, PDF converti). Les appréciations et la décision du jury ne sont pas comparées.
  - **Contrôle par photo / image** : un fichier image (ou le bouton « Prendre une photo ») est lu par un OCR (`tesseract.js`, dossier `notia/ocr/` copié dans `docs/ocr/` par `make-site.sh` et `tools/build.py` ; ~8 Mo chargés uniquement à la première utilisation, fonctionne en https seulement). `vcCompareOcr` compare numéro, nom, année, moyenne, notes/coefficients ; verdict Conforme / Différences constatées (message invitant à refaire la photo si elle est floue) / Lecture impossible. Test : `tests/controle-photo.js` (sert `demo.html` en http local).
- **Maintien en activité de Supabase (offre gratuite)** : `.github/workflows/supabase-keepalive.yml` envoie une requête de lecture tous les 3 jours (secrets GitHub `SUPABASE_URL` et `SUPABASE_ANON_KEY`). GitHub n'exécute les tâches planifiées que depuis la **branche par défaut** du dépôt, et les désactive après 60 jours sans activité sur le dépôt.

## Décision du jury facultative et appréciation générale des enseignants

- **Décision du jury facultative** : la clôture de l'année n'exige plus de décision. Sans décision, le relevé final indique la moyenne et la mention (pas de case « Décision du jury ») et l'étudiant reste dans son année d'études ; seuls les « Admis » passent à l'année supérieure.
- **Appréciation générale** : une ligne de la table `apps` avec `module_id = '_general'` (200 caractères), écrite par les enseignants qui ont au moins un module concernant l'étudiant (fonction SQL `teaches_student`, script `supabase/appreciation-generale.sql`, déjà inclus dans `schema.sql`) ou par la Direction. Elle figure sur le relevé (HTML et PDF, « Appréciation des enseignants ») et est conservée dans l'archive de fin d'année (`profAvis`). Tests : `tests/annee-appreciation.js` et `tests/rls-appreciation.sql`.

## Droits étendus (délégation de la Direction)
- La Direction peut cocher « Droits étendus » sur la fiche d'une personne du personnel (RH, commercial, enseignant, autre), page Utilisateurs.
- La personne agit alors comme la Direction (notes, validation, modules, présences, utilisateurs, dossiers, historique…) SAUF : paramètres de l'école, clôture d'année, droits accordés aux autres, comptes de la Direction.
- Serveur : `supabase/droits-etendus.sql` (fonction `my_role()` = rôle effectif, `real_role()` = rôle réel). Client : `isDel`, `delegView` (proxy « role = admin »), `realAdmin`.
- Tests : `tests/droits-etendus.js` (navigateur), `tests/rls-droits-etendus.sql` (serveur).
