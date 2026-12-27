-- Droits d'accès et suppression de compte. Dernière migration du schéma
-- initial : les droits globaux doivent suivre la création de toutes les
-- tables.

-- RLS filtre les LIGNES, mais encore faut-il que anon/authenticated aient
-- le droit d'essayer l'opération en premier lieu (GRANT). Les projets
-- Supabase existants l'ont eu automatiquement (ancien comportement par
-- défaut, retiré le 2026-05-30) : un projet recréé de zéro aujourd'hui
-- via ces migrations ne l'a plus sans ce bloc explicite. Volontairement pas
-- de grant sur les fonctions ici : find_user_by_code/generate_friend_code
-- ont déjà leur propre grant ciblé (migration profiles), plus restrictif.
grant usage on schema public to anon, authenticated, service_role;
grant all on all tables in schema public to anon, authenticated, service_role;
grant all on all sequences in schema public to anon, authenticated, service_role;

alter default privileges in schema public
  grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public
  grant all on sequences to anon, authenticated, service_role;

-- Un revoke ciblé sur une seule colonne (`revoke update (household_id)
-- ...`) ne suffit PAS ici : un privilège table-level (comme le grant all
-- ci-dessus) et un privilège column-level ne se soustraient pas, ils
-- s'additionnent (vérifié empiriquement, pas juste supposé) : le
-- table-level continue de tout autoriser quoi que dise le revoke sur une
-- colonne précise. Pour restreindre réellement household_id il faut
-- retirer le privilège UPDATE table-level et le regranter explicitement
-- colonne par colonne, sur exactement celles que le client met à jour
-- aujourd'hui (voir updateMyProfile/markTutorialSeen/markChangelogSeen
-- dans src/lib/profile.js). Sans ça, n'importe quel compte pourrait
-- s'auto-assigner le household_id d'un foyer étranger et hériter de la
-- visibilité de ses livres, sans jamais passer par une invitation.
-- Seules les fonctions security definer du modèle foyer (qui tournent
-- avec les privilèges du propriétaire de la table, donc contournent ce
-- revoke) peuvent modifier household_id.
revoke update on profiles from authenticated;
grant update (display_name, first_name, last_name, has_seen_tutorial, last_seen_changelog)
  on profiles to authenticated;

-- Suppression de compte en libre-service (droit à l'effacement). security
-- definer : auth.users n'est pas modifiable par le rôle authenticated
-- normalement. `where id = auth.uid()` garantit qu'on ne peut jamais
-- supprimer que son propre compte, malgré ce contournement de RLS.
-- profiles/households/household_invites/books/reading_goals/achievement_claims sont tous en
-- `on delete cascade` vers auth.users, donc leur nettoyage est automatique
-- une fois la ligne auth.users supprimée ; seuls les fichiers de
-- couverture dans le storage n'ont pas de contrainte FK et doivent être
-- supprimés côté client avant d'appeler cette fonction.
create or replace function delete_own_account()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from auth.users where id = auth.uid();
end;
$$;

revoke execute on function delete_own_account() from public, anon, service_role;
grant execute on function delete_own_account() to authenticated;
