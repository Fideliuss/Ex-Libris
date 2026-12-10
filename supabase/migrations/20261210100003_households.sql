-- Foyers : groupes de membres, invitations, fonctions d'appartenance et
-- règles de lecture associées. Les actions (inviter, quitter...) sont dans
-- la migration suivante, household_actions.

-- Modèle "foyer" (households) : remplace household_links (paires 1:1) par
-- un vrai groupe à N membres (bascule complète, household_links a été
-- supprimée).
--
-- Pas de colonne de limite de membres pour l'instant (pas de pricing réel
-- à faire respecter encore) ; elle s'ajoutera plus tard sans rien casser.
create table households (
  id uuid primary key default gen_random_uuid(),
  name text,
  owner_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz default now()
);

-- Un utilisateur appartient à au plus un foyer à la fois (comme un plan
-- Spotify Family) : une simple colonne nullable sur profiles suffit, pas
-- besoin d'une table de jointure household_members. Ajoutée avant la RLS
-- de households ci-dessous, qui s'appuie dessus.
alter table profiles add column household_id uuid references households(id) on delete set null;

create index profiles_household_id_idx on profiles(household_id);

-- Le revoke qui protège cette colonne est dans la migration des droits
-- (privileges_and_account_deletion), exécutée après le grant all on all
-- tables : placé avant, ce grant, plus permissif, l'annulerait
-- silencieusement.

alter table households enable row level security;

create policy "Members can view their own household"
  on households for select
  using (
    exists (
      select 1 from profiles
      where profiles.user_id = auth.uid()
        and profiles.household_id = households.id
    )
  );

-- Pas de policy insert/update/delete côté client : toute mutation passe
-- par les fonctions security definer de la migration household_actions,
-- qui appliquent les règles (un seul foyer par utilisateur, transfert de
-- propriété, etc.) au même endroit plutôt que de les éparpiller dans des
-- policies RLS complexes.

-- Une policy sur profiles ne peut pas se référencer elle-même directement
-- (une sous-requête "select ... from profiles" dans une policy de
-- profiles fait planter Postgres avec "infinite recursion detected in
-- policy" dès qu'on touche la table, même pour une condition simple) :
-- même contournement que find_user_by_code (migration profiles), une
-- fonction security definer qui lit profiles hors RLS.
create or replace function is_household_member(other_user_id uuid)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from profiles me
    join profiles other on other.household_id = me.household_id
    where me.user_id = auth.uid()
      and me.household_id is not null
      and other.user_id = other_user_id
  );
$$;

revoke execute on function is_household_member(uuid) from public, anon, service_role;
grant execute on function is_household_member(uuid) to authenticated;

-- Même ensemble que is_household_member(), mais sous forme de sous-requête
-- qui ne dépend pas de la ligne examinée : Postgres l'évalue une seule fois
-- par requête (InitPlan) au lieu d'une fois par ligne. Utilisée par les
-- policies de lecture du foyer sur books, reading_goals et achievement_claims.
-- `(select auth.uid())` pour la même raison : calculé une fois par requête,
-- c'est aussi la forme recommandée par Supabase dans toutes les policies.
create or replace function household_member_ids()
returns setof uuid
language sql
security definer
set search_path = public
stable
as $$
  select other.user_id
  from profiles me
  join profiles other on other.household_id = me.household_id
  where me.user_id = (select auth.uid())
    and me.household_id is not null;
$$;

revoke execute on function household_member_ids() from public, anon, service_role;
grant execute on function household_member_ids() to authenticated;

-- La policy "Users can view their own profile" (migration profiles) ne
-- couvre que l'utilisateur lui-même : sans celle-ci, deux membres d'un même
-- foyer ne pourraient pas voir le nom l'un de l'autre (nécessaire pour l'UI
-- de partage). Plusieurs policies permissives pour la même commande se
-- combinent en OR, donc celle-ci s'ajoute simplement à l'existante.
create policy "Household members can view each other's profiles"
  on profiles for select
  using (is_household_member(user_id));

create table household_invites (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references households(id) on delete cascade,
  invited_by uuid not null references auth.users(id) on delete cascade,
  invitee_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz default now(),
  unique (household_id, invitee_id)
);

alter table household_invites enable row level security;

create index household_invites_invitee_idx on household_invites(invitee_id);
create index household_invites_household_id_idx on household_invites(household_id);

create policy "Invitee and household members can view relevant invites"
  on household_invites for select
  using (
    invitee_id = auth.uid()
    or exists (
      select 1 from profiles
      where profiles.user_id = auth.uid()
        and profiles.household_id = household_invites.household_id
    )
  );

-- Même logique que households : écriture uniquement via les fonctions de
-- la migration household_actions.

-- Même contournement que is_household_member : sans passer par une
-- fonction security definer, une policy de profiles qui interroge
-- household_invites (qui interroge elle-même profiles pour sa propre
-- policy) forme un cycle à deux tables et Postgres le refuse avec la même
-- erreur "infinite recursion detected in policy".
create or replace function is_invite_party(other_user_id uuid)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from household_invites
    where (invited_by = auth.uid() and invitee_id = other_user_id)
       or (invitee_id = auth.uid() and invited_by = other_user_id)
  );
$$;

revoke execute on function is_invite_party(uuid) from public, anon, service_role;
grant execute on function is_invite_party(uuid) to authenticated;

-- Sans ça, l'UI ne peut pas afficher "Alice t'invite dans son foyer" (Bob
-- ne peut pas encore voir le profil d'Alice tant qu'il n'a pas accepté).
create policy "Invite parties can view each other's profiles"
  on profiles for select
  using (is_invite_party(user_id));
