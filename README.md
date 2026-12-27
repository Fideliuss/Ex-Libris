# Ex Libris

[![Netlify Status](https://api.netlify.com/api/v1/badges/0d8eb287-d487-49f4-82df-5e91aca5f277/deploy-status)](https://app.netlify.com/projects/exlibris-library/deploys)

Ex Libris est une application web installable (PWA) pour suivre une bibliothèque personnelle : livres, BD, comics et mangas. Elle a remplacé un tableur que deux personnes se passaient. Chaque compte garde ses propres livres ; les membres d'un même foyer peuvent consulter la bibliothèque des autres, en lecture seule.

L'usage visé est familial, quelques comptes tout au plus. L'application n'est pas pensée pour une diffusion publique à grande échelle.

## Architecture

```mermaid
flowchart LR
  U["Navigateur<br/>PWA React"] -->|"fichiers statiques"| N["Netlify"]
  U -->|"session, livres, couvertures"| S[("Supabase<br/>Auth, Postgres + RLS, Storage")]
  U -->|"recherche par ISBN"| E["Google Books<br/>Open Library<br/>BNF"]
```

- **Pas de serveur applicatif.** Le navigateur parle directement à Supabase : la sécurité par ligne (RLS) est la seule barrière d'accès, et elle est testée avec pgTAP.
- **Un cache partagé.** Les livres visibles (les siens et ceux du foyer) sont chargés une fois à la connexion et mis à jour à chaque écriture. À l'échelle d'un foyer, la bibliothèque tient en mémoire : pas de pagination.
- **Couvertures légères.** L'image est réduite et convertie en WebP avant l'envoi, et seulement quand le livre est enregistré. Celles de la recherche par ISBN restent des URL externes : le stockage ne garde que les images importées à la main.
- **Livraison économe.** Netlify ne surveille que `main`, sans prévisualisation : chaque déploiement consomme un crédit de l'offre gratuite.

## Fonctionnalités

- **Collection** : fiches livre, recherche, filtres, tri, modification en masse, wishlist, repérage des fiches incomplètes.
- **Ajout** : scan du code-barres à la caméra ou saisie, recherche en cascade (Google Books, Open Library, BNF), import Libib et My Library, export CSV.
- **Suivi de lecture** : objectif annuel, statistiques, succès à paliers.
- **Partage** : foyers constitués par échange de codes ami, bascule d'une bibliothèque à l'autre.

## Technologies

React 19, React Router 7, Tailwind CSS 4, Vite (`vite-plugin-pwa`), Supabase (Postgres, Auth, RLS, Storage), Vitest, pgTAP, oxlint, Netlify.

`xlsx` vient du build officiel de SheetJS, la version publiée sur npm ayant des vulnérabilités connues non corrigées. Il n'est chargé qu'à l'import d'un fichier Excel.

## Démarrage rapide

Prérequis : Node 22 et un projet Supabase auquel les migrations de `supabase/migrations/` ont été appliquées.

```bash
npm install
cp .env.example .env   # renseigner VITE_SUPABASE_URL et VITE_SUPABASE_ANON_KEY
npm run dev
```

Commandes, tests, base de données, déploiement et livraison : voir [CONTRIBUTING.md](CONTRIBUTING.md). Historique des versions : [CHANGELOG.md](CHANGELOG.md).

## Licence

Tous droits réservés, voir [LICENSE](LICENSE).
