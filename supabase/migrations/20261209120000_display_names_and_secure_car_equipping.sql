-- Separate permanent login handle from editable public display name.
alter table public.profiles
  add column if not exists display_name text;

update public.profiles
set display_name = username
where display_name is null or btrim(display_name) = '';

alter table public.profiles
  alter column display_name set default 'Racer',
  alter column display_name set not null;

alter table public.profiles
  drop constraint if exists profiles_display_name_length;

alter table public.profiles
  add constraint profiles_display_name_length
  check (char_length(btrim(display_name)) between 1 and 24);

create or replace function public.prevent_username_change()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.username is distinct from old.username then
    raise exception 'Account usernames cannot be changed.';
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_username_immutable on public.profiles;
create trigger profiles_username_immutable
before update of username on public.profiles
for each row execute function public.prevent_username_change();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_username text;
  v_display_name text;
begin
  v_username := lower(coalesce(new.raw_user_meta_data ->> 'username', split_part(new.email, '@', 1)));
  v_display_name := coalesce(nullif(btrim(new.raw_user_meta_data ->> 'display_name'), ''), v_username);

  insert into public.profiles (id, username, display_name, recovery_email)
  values (new.id, v_username, v_display_name, null)
  on conflict (id) do nothing;

  insert into public.player_wallets (user_id) values (new.id)
  on conflict (user_id) do nothing;

  insert into public.player_stats (user_id) values (new.id)
  on conflict (user_id) do nothing;

  insert into public.player_progression (user_id) values (new.id)
  on conflict (user_id) do nothing;

  if not exists (
    select 1 from public.player_cars
    where user_id = new.id and car_id = 'starter'
  ) then
    insert into public.player_cars (user_id, car_id, acquisition_source, is_equipped)
    values (new.id, 'starter', 'starter', true);
  end if;

  return new;
end;
$$;

create or replace function public.equip_player_car(p_car_instance_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
begin
  if v_user_id is null then
    raise exception 'You must be signed in.';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(v_user_id::text, 0));

  if not exists (
    select 1 from public.player_cars
    where id = p_car_instance_id and user_id = v_user_id
  ) then
    raise exception 'That vehicle is not in your collection.';
  end if;

  update public.player_cars
  set is_equipped = false
  where user_id = v_user_id and is_equipped = true;

  update public.player_cars
  set is_equipped = true
  where id = p_car_instance_id and user_id = v_user_id;
end;
$$;

revoke all on function public.equip_player_car(uuid) from public, anon;
grant execute on function public.equip_player_car(uuid) to authenticated;
