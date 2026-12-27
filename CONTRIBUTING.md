# Contribuer à Ex Libris

Ce document décrit comment le projet se développe, se teste et se livre. Pour un premier lancement, voir le [README](README.md).

## Pile et manifeste

Ex Libris suit le [manifeste de workflow](https://github.com/Fideliuss/Workflow) (version 0.1.0). Pile de modules : `front-vite-react`, `donnees-supabase`, `hebergement-netlify`.

## Commandes

Prérequis : Node 22, et un projet Supabase dont le schéma est en place (voir « Base de données »). Le fichier `.env` (URL du projet et clé publique `anon`) ne doit jamais être commité.

| Commande | Effet |
|---|---|
| `npm run dev` | Serveur de développement (sans service worker) |
| `npm run build` | Build de production dans `dist/` |
| `npm run preview` | Sert `dist/` sur le port 4173, service worker compris |
| `npm run lint` | Vérification avec oxlint |
| `npm test` | Tests unitaires, une passe |
| `npm run test:watch` | Tests unitaires en continu |

## Organisation du code

```
src/
  pages/        écrans, une route chacun (chargés à la demande)
  components/   composants d'interface ; stats/ pour les blocs de la page Statistiques
  context/      fournisseurs (session, profil, livres du foyer, tutoriel, nouveautés)
  hooks/        hooks partagés et contextes associés
  lib/          logique sans React : accès Supabase, imports, succès, filtres, dates
supabase/
  migrations/   schéma, une migration par changement
  tests/        tests pgTAP des politiques d'accès
```

Les livres visibles (les miens et ceux du foyer) sont chargés une fois à la connexion et partagés entre les pages par `LibraryDataProvider`. Les écritures mettent ce cache à jour directement ; il se recharge aussi en arrière-plan s'il a plus d'une minute.

## Tests

Les tests unitaires (`npm test`) couvrent la logique de `src/lib/` : imports Libib et My Library, plan d'import, filtres et facettes, calcul des succès, points de lecture, export CSV, règles du cache. Ils ne touchent ni au réseau ni au DOM. Le rendu et les interactions des composants se vérifient à la main avant chaque livraison, et le scan à la caméra demande en plus HTTPS et un vrai téléphone.

Les politiques d'accès de la base sont testées avec [pgTAP](https://pgtap.org/) via la CLI Supabase, qui demande Docker :

```bash
supabase start -x analytics -x edge-runtime -x functions -x imgproxy \
  -x inbucket -x meta -x storage -x studio -x vector
supabase test db supabase/tests/database
supabase stop
```

Le workflow `rls-tests` lance cette suite sur les pull requests qui modifient `supabase/`.

## Branches

- `develop` est la branche de travail. Chaque changement part d'une branche dédiée créée depuis `develop` (`feature/...`, `fix/...`, `refactor/...`, `chore/...`) et revient dans `develop` par pull request.
- `main` est la production. Netlify ne surveille que cette branche, sans déploiement de branches ni de prévisualisations.
- `main` et `develop` sont protégées par des [rulesets GitHub](https://github.com/Fideliuss/Ex-Libris/rules) : pas de push direct, fusion uniquement par pull request avec la CI au vert. Les rulesets sont préférés à l'ancienne protection de branche, qui ne bloque pas vraiment les push directs quand aucune revue n'est exigée.
- Une branche part toujours d'un `develop` à jour. Les branches ne s'empilent pas : la suivante est créée après la fusion de la précédente. Les pull requests vers `develop` se fusionnent en **squash** (un commit par pull request) ; celle de `develop` vers `main` se fusionne avec un **commit de fusion** (une fusion par version). GitHub l'impose.

## Commits

Format [Conventional Commits](https://www.conventionalcommits.org/) : `feat:`, `fix:`, `perf:`, `refactor:`, `test:`, `docs:`, `chore:`. Un commit par sujet, pour que l'historique se lise et que chaque partie se retire seule.

## Intégration continue

Sur chaque pull request vers `main` ou `develop`, `build-check` lance `npm ci`, `npm run lint`, `npm run test` et `npm run build`. C'est le seul contrôle obligatoire pour fusionner.

`rls-tests` lance les tests pgTAP, uniquement sur les pull requests qui modifient `supabase/` (le démarrage de Docker prend environ deux minutes, inutile pour un changement purement React). Il n'est pas obligatoire, mais on ne fusionne pas un changement de base s'il est rouge.

## Vérifier en local avant de livrer

Netlify (offre gratuite) a un quota de crédits : chaque déploiement en consomme un. On évite donc de livrer au fil de l'eau.

- Au quotidien : `npm run dev` (rechargement à chaud, sans service worker).
- Avant d'ouvrir la pull request `develop` vers `main` : `npm run build` puis `npm run preview`, qui sert la vraie build avec le service worker sur `http://localhost:4173`. Vérifier qu'il n'y a pas d'erreur dans la console et que l'écran de connexion s'affiche.
- Regrouper plusieurs changements sur `develop` avant de livrer. Chaque fusion sur `main` est un déploiement.
- Le scan caméra est le seul cas qu'un test local ne couvre pas : il faut HTTPS et un vrai téléphone.

## Base de données

Le schéma s'écrit par migrations incrémentales, rangées dans `supabase/migrations/` et nommées `<horodatage>_<nom>.sql`. Le préfixe numérique est imposé par la CLI Supabase : on ne l'écrit pas à la main, `supabase migration new <nom>` le génère. Les neuf premières migrations (`20261210100001` à `20261210100009`) forment le schéma initial, découpé par domaine.

Règle de fer : une migration appliquée ne se modifie jamais. Un changement, même une correction, s'écrit dans une nouvelle migration.

### Schéma

```mermaid
erDiagram
  profiles ||--o{ books : "possède"
  profiles ||--o{ reading_goals : "fixe"
  profiles ||--o{ achievement_claims : "réclame"
  households ||--o{ profiles : "regroupe"
  households ||--o{ household_invites : "reçoit"
  profiles ||--o{ household_invites : "invite ou est invité"

  profiles {
    uuid user_id PK
    text display_name
    text email
    text friend_code UK
    uuid household_id FK
  }
  households {
    uuid id PK
    text name
    uuid owner_id FK
  }
  household_invites {
    uuid id PK
    uuid household_id FK
    uuid invited_by FK
    uuid invitee_id FK
  }
  books {
    uuid id PK
    uuid user_id FK
    text title
    text type
    text status
    text series
    boolean is_off_series
  }
  reading_goals {
    uuid user_id PK
    int year PK
    numeric goal
  }
  achievement_claims {
    uuid user_id PK
    text badge_id PK
    int rank
  }
```

Ce diagramme montre les colonnes structurantes seulement. Il se met à jour dans la même pull request que la migration qui change une table ou une relation. Le bucket de stockage `covers` et les politiques RLS sont décrits dans les migrations `storage_covers` et dans chaque migration de table.

### Écrire une migration

1. Créer le fichier : `supabase migration new <nom>`, puis y écrire le changement en SQL.
2. Rejouer toute la série sur la base locale : `supabase db reset --local` (Docker requis).
3. Lancer les tests : `supabase test db supabase/tests/database`. Un changement de politique ou de fonction s'accompagne d'un test pgTAP.
4. Ouvrir la pull request. `rls-tests` rejoue toutes les migrations sur une base vide et lance les mêmes tests : on ne fusionne pas s'il est rouge.

### Appliquer à la production

Chaque étape de cette liste qui touche le projet Supabase réel attend un go.

1. Une migration de données (qui modifie ou supprime des lignes) demande d'abord une sauvegarde (voir « Sauvegarde »).
2. Lire l'état de l'historique distant : `supabase migration list --remote`. Les migrations déjà appliquées y figurent des deux côtés.
3. Montrer ce qui va s'appliquer : `supabase db push --dry-run --remote`. Relire la liste et la valider.
4. Appliquer : `supabase db push --remote`.
5. Vérifier le résultat en lecture (`pg_policies`, `pg_proc`...) et relire `supabase migration list --remote`.

Si une migration a déjà été appliquée à la main sur la production, on l'inscrit dans l'historique sans la rejouer : `supabase migration repair --status applied <version> --remote`.

## Sauvegarde

L'offre Supabase est gratuite : pas de sauvegarde automatique.

- Export avec `supabase db dump --remote`, chaque semaine et avant chaque migration de données.
- Rangé dans `.backup/` (hors Git), les 8 derniers sont conservés.
- Chaque export de la production attend un go.
- Les fichiers de couvertures du Storage ne sont pas dans l'export.

## Déploiement

Netlify construit le site à chaque fusion sur `main` (`netlify.toml`) et redirige toutes les routes vers `index.html`. Les variables `VITE_SUPABASE_URL` et `VITE_SUPABASE_ANON_KEY` sont à définir dans les réglages du site.

La version et le commit de la build en ligne s'affichent en bas de la page Compte. Quand une nouvelle build est téléchargée, l'application propose de recharger (`UpdatePrompt`) ; elle lit pour cela le fichier `version.json` émis à chaque build.

## Livrer vers `main`

Une promotion `develop` vers `main` déclenche un déploiement. On la prépare dans cet ordre :

1. Lister les commits et pull requests de `develop` absents de `main` : c'est le périmètre de la promotion.
2. Vérifier que les changements de base du lot sont déjà appliqués au projet réel.
3. Choisir le numéro de version (semver) : MAJOR pour une refonte complète de l'interface ou un changement qui casse l'usage, MINOR s'il y a au moins une vraie fonctionnalité, PATCH s'il n'y a que des corrections.
4. Créer la branche `chore/prepare-vX.Y.Z` depuis un `develop` à jour.
5. Ajouter l'entrée de `CHANGELOG.md` (historique technique, une section datée par version), si le lot change quelque chose de visible.
6. Ajouter l'entrée de `src/lib/whatsNew.js` si le lot mérite une annonce : texte pour l'utilisateur, affiché par la fenêtre « Quoi de neuf ». Distinct du changelog.
7. Mettre à jour la version dans `package.json` et `package-lock.json`.
8. Lancer `npm run build && npm run lint && npm test` en local.
9. Ouvrir la pull request vers `develop`, intitulée `chore: prepare vX.Y.Z release`. La fusionner en squash une fois la CI verte, puis mettre `develop` à jour.
10. Ouvrir la pull request `develop` vers `main`, intitulée `chore(main): promote develop to production (vX.Y.Z)`.
11. Attendre la CI, y compris `promotion-checklist`, qui vérifie que `CHANGELOG.md` et `package.json` sont dans le diff.
12. Fusionner avec un commit de fusion, jamais en squash, pour garder l'historique des pull requests.
13. Poser un tag léger `vX.Y.Z` sur le commit de fusion (GitHub le signe : badge « Verified »), puis créer la release avec `gh release create`.
14. Contrôler le site déployé : pas d'erreur console, nouveauté visible.

Les versions publiées sont listées dans les [releases GitHub](https://github.com/Fideliuss/Ex-Libris/releases).
