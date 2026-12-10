-- Ex Libris : extensions et fonctions partagées.
--
-- Les migrations 20261210100001 à 20261210100009 forment le schéma initial,
-- découpé par domaine et à rejouer dans l'ordre : chaque fichier ne dépend
-- que de ceux qui le précèdent. Tout changement ultérieur s'ajoute dans un
-- nouveau fichier horodaté ; ceux-ci ne se modifient plus une fois appliqués.

create extension if not exists "pgcrypto";

-- Met à jour updated_at automatiquement à chaque modification d'une ligne
create or replace function set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;
