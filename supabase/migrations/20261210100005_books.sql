-- Livres : table, index et règles d'accès (lecture partagée dans le foyer).

create table books (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  isbn text,
  title text not null,
  author text[],
  translator text[],
  illustrator text[],
  publisher text,
  collection text,
  edition text[],
  description text,
  series text,
  series_index numeric,
  -- Hors-série : un livre de la série qui n'est pas un tome de sa numérotation
  -- régulière. Notion distincte de `edition` (Collector, Intégrale...) : un
  -- livre peut être l'un, l'autre ou les deux. Son series_index, facultatif,
  -- est alors son propre numéro (HS 1, HS 2), indépendant de celui des tomes.
  is_off_series boolean not null default false,
  type text not null default 'book'
    check (type in ('book', 'bd', 'comics', 'manga')),
  universe text,
  tags text[] default '{}',
  status text not null default 'to-read'
    check (status in ('wishlist', 'to-read', 'reading', 'read')),
  date_started date,
  date_finished date,
  -- `real` plutôt que `numeric` : PostgREST sérialise `numeric` en chaîne
  -- (pour ne pas perdre de précision arbitraire), ce qui aurait cassé toutes
  -- les comparaisons/sommes sur `rating` côté client (Stats.jsx,
  -- achievements.js...) sans passer partout par Number(...) - déjà le cas
  -- pour `price` ci-dessous, mais pas souhaitable d'étendre ce contournement.
  -- Le check garantit des demi-points uniquement (0, 0.5, 1, ..., 5).
  rating real check (rating >= 0 and rating <= 5 and (rating * 2) = floor(rating * 2)),
  notes text,
  favorite_quote text,
  page_count int,
  cover_url text,
  price numeric(10, 2),
  purchase_date date,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  -- Un numéro de tome est un entier (les hors-séries ont leur propre case) ;
  -- un hors-série appartient forcément à une série.
  constraint books_series_index_whole
    check (series_index is null or series_index = floor(series_index)),
  constraint books_off_series_needs_series
    check (not is_off_series or series is not null)
);

alter table books enable row level security;

create index books_user_id_idx on books(user_id);
create index books_tags_idx on books using gin(tags);

create trigger books_set_updated_at
  before update on books
  for each row
  execute function set_updated_at();

-- Partage en lecture entre membres d'un même foyer : chacun voit les
-- livres des autres membres, mais ne peut modifier/supprimer que les
-- siens. Tout utilisateur voit toujours ses propres livres, sinon un
-- compte solo sans foyer ne verrait jamais ce qu'il vient d'ajouter. Deux
-- policies permissives combinées en OR plutôt qu'une seule avec un OR
-- interne, pour rester symétrique avec le même découpage sur profiles.
create policy "Users can view their own books"
  on books for select
  using (user_id = (select auth.uid()));

create policy "Household (foyer) members can view all household books"
  on books for select
  using (user_id in (select household_member_ids()));

create policy "Users can insert their own books"
  on books for insert
  with check ((select auth.uid()) = user_id);

create policy "Users can update their own books"
  on books for update
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users can delete their own books"
  on books for delete
  using ((select auth.uid()) = user_id);
