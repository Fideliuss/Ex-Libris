-- Objectifs de lecture.

-- Objectif de lecture annuel, par utilisateur et par année (l'objectif peut
-- changer d'une année à l'autre). Même partage en lecture entre le foyer
-- que pour les livres.
create table reading_goals (
  user_id uuid not null references auth.users(id) on delete cascade,
  year int not null,
  goal numeric not null,
  updated_at timestamptz default now(),
  primary key (user_id, year)
);

alter table reading_goals enable row level security;

create trigger reading_goals_set_updated_at
  before update on reading_goals
  for each row
  execute function set_updated_at();

create policy "Users can view their own reading goals"
  on reading_goals for select
  using (user_id = (select auth.uid()));

create policy "Household (foyer) members can view all household reading goals"
  on reading_goals for select
  using (user_id in (select household_member_ids()));

create policy "Users can insert their own reading goals"
  on reading_goals for insert
  with check ((select auth.uid()) = user_id);

create policy "Users can update their own reading goals"
  on reading_goals for update
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
