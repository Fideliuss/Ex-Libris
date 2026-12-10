-- Succès : état de révélation, enregistré côté serveur.

-- État de révélation des succès (Achievements.jsx) : jusqu'ici purement en
-- localStorage, donc invisible d'un membre du foyer à l'autre et perdu au
-- moindre vidage de cache. rank est le palier confirmé pour un succès à
-- paliers (0..N) ; pour un succès unique, seule l'existence de la ligne
-- compte (rank reste à sa valeur par défaut).
create table achievement_claims (
  user_id uuid not null references auth.users(id) on delete cascade,
  badge_id text not null,
  rank int not null default 0,
  claimed_at timestamptz not null default now(),
  primary key (user_id, badge_id)
);

alter table achievement_claims enable row level security;

create policy "Users can view their own achievement claims"
  on achievement_claims for select
  using (user_id = (select auth.uid()));

create policy "Household (foyer) members can view achievement claims"
  on achievement_claims for select
  using (user_id in (select household_member_ids()));

-- Seul le propriétaire peut réclamer/promouvoir son propre succès (même
-- garde-fou que isMine côté client dans AchievementsGallery.jsx, mais
-- appliqué ici comme une vraie règle serveur plutôt qu'une simple
-- convention UI : c'est justement le bug qu'on vient de corriger côté
-- client qui motive cette migration).
create policy "Users can insert their own achievement claims"
  on achievement_claims for insert
  with check ((select auth.uid()) = user_id);

create policy "Users can update their own achievement claims"
  on achievement_claims for update
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
