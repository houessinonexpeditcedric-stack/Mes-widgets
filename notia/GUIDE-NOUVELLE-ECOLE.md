# Guide : mettre en place le campus d'une nouvelle école

Ce guide décrit comment livrer à une autre école le même site que celui d'Excellentia (notes, emploi du temps, signature de présence, messagerie, notifications…), **sans rien mélanger avec Excellentia**.

Principe : le **code est commun** (`notia/index.html`). Tout ce qui est propre à une école (nom, logo, couleurs, adresse, formations, base de données, clés) tient dans **un dossier par école** : `notia/ecoles/<identifiant>/`. Un outil construit le site à partir de ces deux éléments.

> **Règle d'or : une école = son propre projet Supabase = ses propres clés = son propre site.** Les données des élèves ne doivent jamais se trouver dans la base d'une autre école.

---

## 0. Ce qu'il faut demander à l'école avant de commencer

| À obtenir | Sert à |
|---|---|
| Nom officiel, nom court, slogan, description (2-3 phrases) | accueil, documents PDF |
| Adresse, téléphone, e-mail de contact, site web | pied de page, documents |
| Mentions légales (n° de déclaration d'activité, SIRET, forme juridique, UAI…) | pied de page des PDF |
| Logo (PNG, fond transparent, carré si possible) et couleur principale | identité visuelle |
| Liste des formations, des années (« 1re année »…), nom du CFA partenaire éventuel | listes, conventions |
| Qui est « responsable du traitement » des données (RGPD) et son e-mail | page Confidentialité |
| Adresse e-mail d'envoi (SMTP) pour les mots de passe oubliés | e-mails du site |
| Nom de domaine souhaité (facultatif) | adresse du site |
| Qui sera la première personne à créer le compte Direction | premier démarrage |

Cadrez aussi **avant** de promettre : qui est propriétaire du code et de la base, ce que vous facturez (création, hébergement, maintenance), le contrat de sous-traitance RGPD, et le volume d'élèves (le plan gratuit de Supabase est limité : base de 500 Mo, pause après 7 jours sans activité).

---

## 1. Créer le dossier de l'école

```sh
cd notia
./nouvelle-ecole.sh dupont-formation      # identifiant : minuscules, chiffres, tirets
```

Cela crée `notia/ecoles/dupont-formation/` avec :
- `ecole.json` : à compléter (tous les « À_REMPLIR » doivent disparaître) ;
- `logo.png` : à remplacer par le logo de l'école ;
- (facultatif) `icon-180.png`, `icon-192.png`, `icon-512.png` : icônes de l'application. Sans elles, elles sont générées à partir du logo sur fond de la couleur principale.

Champs de `ecole.json` :

| Champ | Rôle |
|---|---|
| `app` / `court` | nom de l'application (« Campus Dupont ») et nom court sous l'icône du téléphone |
| `nom`, `slogan`, `description` | identité affichée à l'accueil et sur les documents |
| `adresse`, `mentions`, `tel`, `email`, `siteUrl` | coordonnées et mentions légales (modifiables ensuite dans Paramètres) |
| `annees`, `formations`, `cfa`, `signataire` | valeurs par défaut des Paramètres |
| `couleurs` | `p` (principale), `p2` (foncée), `pl` (claire), `teal`, `or`, `gold` : format `#rrggbb` |
| `supabase.url`, `supabase.key` | adresse du projet et clé **publique** (étape 2) |
| `vapidPublic` | clé publique des notifications (étape 3) |

Les valeurs d'identité, d'adresse et de formations ne sont que des **valeurs de départ** : la Direction les modifie ensuite dans *Paramètres*.

---

## 2. Créer la base de données de l'école (Supabase)

1. Créez un **nouveau projet** sur https://supabase.com, région **Europe** (RGPD), avec un mot de passe de base solide. Compte Supabase : idéalement celui de l'école (ou une organisation dédiée), pas votre compte personnel.
2. *SQL Editor* → collez **tout** `notia/supabase/schema.sql` → *Run*. Il contient aussi la messagerie, les notifications, la signature de présence, etc. (relançable sans risque).
3. Exécutez ensuite `notia/supabase/grants.sql` (droits d'accès des rôles de l'API, que les projets récents n'accordent plus automatiquement). Sans lui : erreurs « permission denied ».
4. *Authentication → Sign In / Providers → Email* : désactivez **« Confirm email »**.
5. *Authentication → URL Configuration* : *Site URL* et *Redirect URLs* = l'adresse finale du site (étape 5).
6. *Authentication → SMTP Settings* : configurez l'envoi d'e-mails de l'école (sinon quelques e-mails par heure seulement).
7. *Project Settings → API* : copiez l'URL du projet et la clé **publishable** dans `ecole.json` (`supabase.url`, `supabase.key`).
   **N'utilisez jamais la clé `service_role` / « secret »** : l'outil de construction la refuse.

---

## 3. Notifications push (si l'école les veut)

1. Générez les clés **hors du dépôt** :
   ```sh
   node tools/cles-push.js dupont-formation /chemin/prive/cles_push_dupont_PRIVE.txt
   ```
   Le script refuse d'écrire dans le dépôt. Le fichier contient la clé publique, la clé privée et un secret.
2. Reportez la **clé publique** dans `ecole.json` (`vapidPublic`).
3. Dans Supabase : *SQL Editor* → exécutez `notia/supabase/push.sql`. **Il n'est pas inclus dans `schema.sql`** : il active l'extension `pg_net`, crée les tables d'abonnement et le déclencheur.
4. *Edge Functions → Deploy a new function* : nom exact **`push`** (en minuscules), collez `notia/supabase/functions/push/index.ts`, et **désactivez « Verify JWT »**.
5. *Edge Functions → Secrets* : ajoutez `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `PUSH_SECRET` (valeurs du fichier privé, **sans guillemets**) et `VAPID_SUBJECT` = `mailto:<e-mail de contact de l'école>`.
6. *SQL Editor* : reliez la base à la fonction (remplacez l'adresse du projet et `LE_SECRET` par le `PUSH_SECRET`) :
   ```sql
   insert into push_config(url, secret) values ('https://XXXX.supabase.co/functions/v1/push', 'LE_SECRET');
   ```
7. Si l'appel renvoie une erreur 502 « subs » : `grant usage on schema public to service_role; grant select, delete on public.push_subs to service_role;`.

**Ne mettez jamais la clé privée, `PUSH_SECRET` ni la clé `service_role` dans un dépôt, un chat public ou `ecole.json`.**

---

## 4. Construire le site

```sh
python3 tools/build.py dupont-formation
```

Résultat dans `notia/dist/dupont-formation/` :
`index.html` (site connecté à la base de l'école), `demo.html` (démonstration avec données fictives, aux couleurs et au nom de l'école), `manifest.webmanifest`, `sw.js`, `logo.png`, icônes.

Garde-fous : l'outil refuse de construire s'il reste un « À_REMPLIR » (sauf `--brouillon` pour un simple aperçu) ou si la clé Supabase n'est pas une clé publique.

Aperçu local avant livraison : ouvrez `dist/dupont-formation/demo.html` dans un navigateur.

---

## 5. Publier le site

Un site = un dépôt (ou un hébergement) **séparé** de celui d'Excellentia :

1. Créez un dépôt dédié à l'école (idéalement **privé**, avec GitHub Pages si le plan le permet, sinon un hébergeur de fichiers statiques : Netlify, Cloudflare Pages, OVH…).
2. Placez-y le contenu de `dist/dupont-formation/` (à la racine du site, ou dans `docs/` pour GitHub Pages).
3. Reportez l'adresse obtenue dans Supabase (*Site URL* et *Redirect URLs*, étape 2.5).
4. Nom de domaine : à configurer chez l'hébergeur (CNAME), puis mettre à jour *Site URL*.

> `ecoles/<école>/ecole.json` ne contient que des informations publiques (la clé publique Supabase est faite pour être visible). Les clés privées ne sont **jamais** dans ce dossier.

---

## 6. Premier démarrage

1. Ouvrez le site → *Connexion* : la page **« Première utilisation »** apparaît tant qu'aucun compte n'existe. La personne qui dirigera l'école crée son compte : elle devient administratrice. **Faites-le tout de suite après la mise en ligne.**
2. *Paramètres* : vérifier le nom, le logo, les mentions légales, les formations, l'e-mail de contact (RGPD) ; ajouter la signature et le cachet.
3. Créer les **modules** (avec les formations et années concernées), puis les comptes du personnel ; importer les étudiants (CSV) ou créer des **codes d'inscription**.
4. Ajouter les séances dans *Emploi du temps* ; tester la signature de présence avec un enseignant et un étudiant.

---

## 7. Vérifications avant livraison

- [ ] Aucune mention d'Excellentia nulle part (le test `tests/modele.js` vérifie les fichiers produits).
- [ ] Le nom de l'application, le logo et les couleurs sont ceux de l'école ; l'icône d'écran d'accueil aussi.
- [ ] Création du compte Direction, connexion, déconnexion, « mot de passe oublié » (SMTP configuré).
- [ ] Un étudiant ne voit que ses notes publiées ; un enseignant que ses modules.
- [ ] Notification push reçue sur un téléphone et une tablette (installation sur l'écran d'accueil).
- [ ] Page *Confidentialité* à jour (responsable du traitement, contact).
- [ ] Sauvegarde : l'école sait où sont ses données (Supabase) et qui y a accès.

---

## 8. Mettre à jour plus tard

Quand le code commun évolue (nouvelle fonction) :
1. Reconstruire chaque école : `python3 tools/build.py <école>`.
2. Si `supabase/schema.sql` ou un script a changé : le relancer dans le SQL Editor de **chaque** école (relançable sans risque).
3. Republier le dossier `dist/<école>/` dans le dépôt de l'école.

Pensez à tester d'abord sur une école pilote (par exemple la vôtre ou Excellentia), puis à propager.

Pour Excellentia (l'école de référence), les commandes historiques restent valables : `./make-demo.sh && ./make-site.sh`. Le bloc `ECOLE` de `index.html` est resynchronisé avec `python3 tools/build.py excellentia --sync-source`.

---

## 9. Ce qui reste à adapter à la main (selon l'école)

Ces points ne sont **pas** dans `ecole.json` et demandent une modification du code :
- **Textes juridiques des conventions** (stage, alternance) : rédigés pour la formation professionnelle française ; à faire valider par l'école.
- **Échelle de notation, coefficients, règles de validation d'année** : actuellement /20 avec coefficients et décisions de jury ; une école aux règles différentes demande un développement.
- **Rôles du personnel** : Direction, RH, commercial, enseignants, autre personnel, étudiants. Un autre organigramme demande un ajustement.
- **Documents** (attestations, relevés) : la mise en page est commune ; les mentions viennent des Paramètres.
- **Démonstration** : les données fictives (BTS, modules…) sont génériques ; elles restent identiques d'une école à l'autre.

---

## 10. Responsabilités et sécurité (résumé)

- Un projet Supabase, une clé publique et un site **par école**. Pas de base partagée entre deux écoles.
- Les secrets (clé privée push, `PUSH_SECRET`, mot de passe de la base, clé `service_role`) restent dans Supabase et dans un coffre privé. Jamais dans un dépôt.
- Chaque école doit disposer d'un **contrat** (prestation, hébergement, sous-traitance RGPD) et d'une **page Confidentialité** à son nom.
- Quand une personne quitte l'école : la Direction désactive son compte dans *Utilisateurs*.
