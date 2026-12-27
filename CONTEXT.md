# Contexte d'Ex Libris

État courant du projet. Les règles stables sont dans [CONTRIBUTING.md](CONTRIBUTING.md), l'historique dans [CHANGELOG.md](CHANGELOG.md) et les [releases](https://github.com/Fideliuss/Ex-Libris/releases).

## Le projet

Ex Libris est une application web installable (PWA) de bibliothèque personnelle : livres, BD, comics, mangas. Elle a remplacé Libib et un tableur. L'usage est familial, quelques comptes, des foyers reliés par des codes ami. Le projet s'appelait « Ma Bibliothèque » jusqu'au 2026-08-22.

## Liens

- Dépôt : https://github.com/Fideliuss/Ex-Libris (privé).
- Production : https://exlibris-library.netlify.app. La version servie se lit dans `/version.json`.
- Projet Supabase : `bsxllmqakjkwlwmupifh`. La base de production est partagée avec l'autre membre du foyer.

## État

- Version en production : 1.14.1 (2026-12-08).
- Version 2.0.0 préparée sur `develop`, pas encore déployée : refonte complète de l'interface (#181 à #191), sans changement du schéma de la base.
- `develop` contient aussi le découpage de la baseline en neuf migrations (#179). La base de production n'a pas encore été alignée sur ce découpage (voir « Suite prévue »).
- Reste à faire par l'utilisateur, connecté : essayer la 2.0 avec ses propres livres et sur un téléphone ; vérifier dans la console l'absence de lignes de la politique de contenu en mode rapport seul, et dans l'onglet Réseau une seule requête `books`. Quand la console est propre, l'en-tête passe en mode appliqué.

## Interface (2.0)

- Barre de navigation en haut, pages en pleine largeur.
- Collection : grille de couvertures, filtres dans un volet à gauche.
- Fiche, ajout et modification d'un livre : volet à droite, au-dessus de la page affichée (une page à part sur un lien direct). La fiche montre la série sur une étagère et le parcours de lecture.
- Statistiques : tableau de bord (objectif, chiffres, activité, notes, bibliothèque, derniers terminés), filtrable au clic, et vue « Classements » avec les renommages.

## Décisions prises

- Succès : un succès verrouillé ne révèle jamais son nom. Une famille à paliers affiche un seul badge évolutif, et le palier supérieur se promeut d'un clic. Les succès uniques prennent le rouge du cachet de cire. Six piliers.
- Interface : épurée et élégante. Couvertures au format réel, jamais recadrées ; sans image, façon collection blanche ; aucun signe ne dépasse d'une couverture ; le livre sélectionné est entouré à la couleur de son état.
- Hors-série : colonne `is_off_series`, nommée ainsi pour ne pas se confondre avec la notion d'édition spéciale. Le champ Tome n'accepte que des entiers.
- Le stockage ne garde que les couvertures importées à la main. Celles de la recherche par ISBN restent des URL externes.
- Lenteur de chargement des livres (constatée le 2026-10-17) : due à HTTP/3 (QUIC) sur le réseau de l'utilisateur, pas à Supabase. QUIC est désactivé dans Brave depuis le 2026-11-02. Ne pas chercher de ce côté.

## Pistes écartées

- Habillage « paperboard » des statistiques : essayé en maquette puis écarté au profit de la version nette (2026-12-27).
- Vignettes de couvertures : le WebP à 1200 px avec chargement paresseux suffit. À rouvrir seulement si la grille devient lente (2026-10-16).
- Requête de liste allégée (seul `notes` était retirable) et index sur `books(isbn)` (2026-10-16).
- Recherche avancée : mise de côté le 2026-08-23. Ne pas la proposer sans demande.
- Le 401 vu une fois juste après la connexion, non reproduit : abandonné par l'utilisateur. Ne pas le rouvrir.

## Suite prévue

- Refonte de la page Compte : quatre options présentées (A carte de lecteur, B tuiles de tableau de bord, C liste de réglages, D onglets rangés). L'utilisateur décidera dans une autre conversation. Aucun code écrit.
- Pistes ouvertes après l'audit des tests : une nouvelle tentative quand le chargement des livres échoue, et la couverture des zones à 0 % (composants, hooks, `LibraryDataProvider`, `isbnLookup`), qui demande un environnement de test avec DOM. L'utilisateur décidera.
- Mise en conformité au manifeste de workflow : les migrations sont horodatées et découpées (fait). Reste l'historique de migrations de la production, encore vide : inscrire les neuf migrations avec `supabase migration repair --status applied --remote`, après lecture de `supabase migration list --remote`, chaque commande avec un go.
- Rien d'autre n'est prévu. Une nouvelle idée s'ajoute ici avec sa priorité. On ne pioche pas dans une ancienne liste : on demande quoi faire.
