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

Le schéma est un fichier unique, `supabase/migrations/20260101000000_baseline.sql`, qu'on modifie directement. On n'ajoute pas de fichier de migration à côté : une base neuve et la production divergeraient en silence.

Pour appliquer un changement au projet Supabase réel :

1. Écrire le changement dans `baseline.sql` et faire passer `rls-tests`.
2. Isoler l'instruction SQL exacte du changement (un `alter`, un `create policy`...), la relire et la valider avant de l'appliquer.
3. L'exécuter dans le SQL Editor du tableau de bord, ou avec `supabase db query --linked`.
4. Vérifier le résultat en lecture (`pg_policies`, `pg_proc`...).

On n'utilise pas `supabase db push` : l'historique de migrations du projet distant est vide, la commande rejouerait toute la baseline sur la production.

## Sauvegarde

L'offre Supabase est gratuite : pas de sauvegarde automatique.

- Export avec `supabase db dump --linked`, chaque semaine et avant chaque migration de données.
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
3. Choisir le numéro de version (semver) : MINOR s'il y a au moins une vraie fonctionnalité, PATCH s'il n'y a que des corrections.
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
