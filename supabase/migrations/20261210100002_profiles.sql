-- Profils : un profil par utilisateur, code ami et création automatique à
-- l'inscription.

-- Un profil par utilisateur : nom affiché + code ami unique. Créé
-- automatiquement à l'inscription par le trigger plus bas ; first_name et
-- last_name restent nullable pour un éventuel compte créé autrement.
create table profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null,
  first_name text,
  last_name text,
  email text not null,
  friend_code text not null unique,
  has_seen_tutorial boolean not null default false,
  last_seen_changelog text,
  created_at timestamptz default now()
);

alter table profiles enable row level security;

create policy "Users can insert their own profile"
  on profiles for insert
  with check ((select auth.uid()) = user_id);

create policy "Users can update their own profile"
  on profiles for update
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users can view their own profile"
  on profiles for select
  using (user_id = (select auth.uid()));

-- Résout un code ami en user_id sans exposer toute la table profiles :
-- security definer contourne la RLS pour cette seule recherche ciblée par
-- code exact.
create or replace function find_user_by_code(code text)
returns table (user_id uuid, display_name text)
language sql
security definer
set search_path = public
as $$
  select user_id, display_name from profiles where friend_code = code;
$$;

-- Postgres accorde EXECUTE à PUBLIC par défaut à la création d'une
-- fonction, ET Supabase accorde en plus directement ce droit à anon/
-- authenticated/service_role via ses propres "default privileges" : un
-- simple `revoke ... from public` ne suffit donc pas, il faut retirer
-- explicitement le droit direct d'anon (déjà vérifié en base : anon avait
-- toujours EXECUTE après le seul revoke de public).
revoke execute on function find_user_by_code(text) from public, anon, authenticated, service_role;
grant execute on function find_user_by_code(text) to authenticated;

-- Crée le profil (nom + code ami) automatiquement à l'inscription, plutôt
-- que d'attendre la première visite de Compte -> Partage. Un trigger sur
-- auth.users plutôt qu'un appel client après signUp() : si la confirmation
-- par email est activée, il n'y a pas encore de session juste après
-- l'inscription, donc un insert RLS depuis le client échouerait.
create or replace function generate_friend_code()
returns text
language plpgsql
as $$
declare
  charset text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  code text;
begin
  loop
    select string_agg(substr(charset, (floor(random() * length(charset)))::int + 1, 1), '')
    into code
    from generate_series(1, 6);
    exit when not exists (select 1 from profiles where friend_code = code);
  end loop;
  return code;
end;
$$;

-- Même remarque que pour find_user_by_code : il faut retirer le droit
-- direct d'anon/authenticated/service_role, pas juste celui de public.
-- Le trigger plus bas peut quand même l'appeler : il tourne en security
-- definer, donc en tant que postgres (propriétaire), sans avoir besoin
-- d'un grant explicite sur ses propres fonctions.
revoke execute on function generate_friend_code() from public, anon, authenticated, service_role;

-- raw_user_meta_data contient soit first_name/last_name (notre formulaire
-- d'inscription), soit given_name/family_name (fournis par Google en OAuth) ;
-- à défaut des deux, on retombe sur le préfixe de l'email pour ne jamais
-- laisser display_name vide.
create or replace function handle_new_user_profile()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  fname text := coalesce(
    nullif(trim(new.raw_user_meta_data->>'first_name'), ''),
    nullif(trim(new.raw_user_meta_data->>'given_name'), ''),
    split_part(new.email, '@', 1)
  );
  lname text := coalesce(
    nullif(trim(new.raw_user_meta_data->>'last_name'), ''),
    nullif(trim(new.raw_user_meta_data->>'family_name'), '')
  );
begin
  insert into profiles (user_id, display_name, first_name, last_name, email, friend_code)
  values (new.id, fname, fname, lname, new.email, generate_friend_code())
  on conflict (user_id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function handle_new_user_profile();
