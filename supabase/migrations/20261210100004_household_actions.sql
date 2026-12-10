-- Actions sur les foyers : inviter, accepter, refuser, annuler, quitter,
-- retirer un membre, renommer. Toute écriture sur households et
-- household_invites passe par ces fonctions.

-- Invite quelqu'un dans son foyer via son code ami. Crée le foyer de
-- l'appelant à la volée s'il n'en a pas encore (il en devient le
-- fondateur) : pas de bouton "créer un foyer" séparé dans l'UI prévue.
create or replace function invite_to_household(code text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  caller uuid := auth.uid();
  target uuid;
  hh_id uuid;
begin
  select user_id into target from profiles where friend_code = upper(trim(code));
  if target is null then
    raise exception 'Code ami introuvable.';
  end if;
  if target = caller then
    raise exception 'Tu ne peux pas utiliser ton propre code.';
  end if;

  select household_id into hh_id from profiles where user_id = caller;
  if hh_id is null then
    insert into households (owner_id) values (caller) returning id into hh_id;
    update profiles set household_id = hh_id where user_id = caller;
  end if;

  if exists (
    select 1 from profiles where user_id = target and household_id = hh_id
  ) then
    raise exception 'Cette personne fait déjà partie de ton foyer.';
  end if;

  begin
    insert into household_invites (household_id, invited_by, invitee_id)
    values (hh_id, caller, target);
  exception when unique_violation then
    raise exception 'Une invitation est déjà en attente pour cette personne.';
  end;
end;
$$;

revoke execute on function invite_to_household(text) from public, anon, service_role;
grant execute on function invite_to_household(text) to authenticated;

create or replace function accept_household_invite(invite_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  hh_id uuid;
begin
  delete from household_invites
  where id = invite_id and invitee_id = auth.uid()
  returning household_id into hh_id;

  if hh_id is null then
    raise exception 'Invitation introuvable.';
  end if;

  update profiles set household_id = hh_id where user_id = auth.uid();
end;
$$;

revoke execute on function accept_household_invite(uuid) from public, anon, service_role;
grant execute on function accept_household_invite(uuid) to authenticated;

create or replace function decline_household_invite(invite_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from household_invites
  where id = invite_id and invitee_id = auth.uid();
end;
$$;

revoke execute on function decline_household_invite(uuid) from public, anon, service_role;
grant execute on function decline_household_invite(uuid) to authenticated;

create or replace function cancel_household_invite(invite_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from household_invites
  where id = invite_id and invited_by = auth.uid();
end;
$$;

revoke execute on function cancel_household_invite(uuid) from public, anon, service_role;
grant execute on function cancel_household_invite(uuid) to authenticated;

-- Si le fondateur part et qu'il reste des membres, la propriété est
-- transférée à l'un d'eux (choix arbitraire mais déterministe : le plus
-- petit user_id) plutôt que de laisser le foyer sans propriétaire. Assez
-- bon pour l'instant ; à revisiter si la propriété porte un jour une
-- vraie notion de facturation.
create or replace function leave_household()
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  caller uuid := auth.uid();
  hh_id uuid;
  was_owner boolean;
  next_owner uuid;
  remaining_count int;
begin
  select household_id into hh_id from profiles where user_id = caller;
  if hh_id is null then
    return;
  end if;

  select (owner_id = caller) into was_owner from households where id = hh_id;

  update profiles set household_id = null where user_id = caller;

  select count(*) into remaining_count from profiles where household_id = hh_id;

  if remaining_count = 0 then
    delete from households where id = hh_id;
  elsif was_owner then
    select user_id into next_owner
    from profiles
    where household_id = hh_id
    order by user_id
    limit 1;
    update households set owner_id = next_owner where id = hh_id;
  end if;
end;
$$;

revoke execute on function leave_household() from public, anon, service_role;
grant execute on function leave_household() to authenticated;

create or replace function remove_member(target_user_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  caller uuid := auth.uid();
  hh_id uuid;
begin
  select household_id into hh_id from profiles where user_id = caller;
  if hh_id is null or not exists (
    select 1 from households where id = hh_id and owner_id = caller
  ) then
    raise exception 'Seul le fondateur du foyer peut retirer un membre.';
  end if;
  if target_user_id = caller then
    raise exception 'Utilise "Quitter le foyer" pour te retirer toi-même.';
  end if;

  update profiles
  set household_id = null
  where user_id = target_user_id and household_id = hh_id;
end;
$$;

revoke execute on function remove_member(uuid) from public, anon, service_role;
grant execute on function remove_member(uuid) to authenticated;

create or replace function rename_household(new_name text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update households
  set name = nullif(trim(new_name), '')
  where id = (select household_id from profiles where user_id = auth.uid())
    and owner_id = auth.uid();
end;
$$;

revoke execute on function rename_household(text) from public, anon, service_role;
grant execute on function rename_household(text) to authenticated;
