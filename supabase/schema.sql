-- Diamond Type account and persistent player data.
-- Passwords remain managed by Supabase Auth and are never stored here.

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique,
  recovery_email text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_username_format check (username ~ '^[A-Za-z0-9_]{3,20}$')
);

create table if not exists public.player_wallets (
  user_id uuid primary key references auth.users(id) on delete cascade,
  coins bigint not null default 0 check (coins >= 0),
  gems bigint not null default 0 check (gems >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.player_stats (
  user_id uuid primary key references auth.users(id) on delete cascade,
  races_completed integer not null default 0 check (races_completed >= 0),
  wins integer not null default 0 check (wins >= 0),
  total_chars bigint not null default 0 check (total_chars >= 0),
  correct_chars bigint not null default 0 check (correct_chars >= 0),
  best_wpm numeric(7,2) not null default 0 check (best_wpm >= 0),
  average_wpm numeric(7,2) not null default 0 check (average_wpm >= 0),
  last_race_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.player_progression (
  user_id uuid primary key references auth.users(id) on delete cascade,
  xp bigint not null default 0 check (xp >= 0),
  level integer not null default 1 check (level >= 1),
  season_id text,
  season_xp bigint not null default 0 check (season_xp >= 0),
  updated_at timestamptz not null default now()
);

-- Each row represents one owned vehicle instance. Duplicate car IDs are allowed
-- so crate duplicates can later be sold or otherwise handled by game rules.
create table if not exists public.player_cars (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  car_id text not null,
  acquired_at timestamptz not null default now(),
  acquisition_source text not null default 'starter',
  is_equipped boolean not null default false
);

create index if not exists player_cars_user_car_idx on public.player_cars(user_id, car_id);
create unique index if not exists player_cars_one_equipped_idx
  on public.player_cars(user_id) where is_equipped;

alter table public.profiles enable row level security;
alter table public.player_wallets enable row level security;
alter table public.player_stats enable row level security;
alter table public.player_progression enable row level security;
alter table public.player_cars enable row level security;

drop policy if exists "Players can read their own profile" on public.profiles;
create policy "Players can read their own profile"
  on public.profiles for select to authenticated
  using ((select auth.uid()) = id);

drop policy if exists "Players can create their own profile" on public.profiles;
create policy "Players can create their own profile"
  on public.profiles for insert to authenticated
  with check ((select auth.uid()) = id);

drop policy if exists "Players can update their own profile" on public.profiles;
create policy "Players can update their own profile"
  on public.profiles for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

drop policy if exists "Players can read their own wallet" on public.player_wallets;
create policy "Players can read their own wallet"
  on public.player_wallets for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Players can read their own stats" on public.player_stats;
create policy "Players can read their own stats"
  on public.player_stats for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Players can read their own progression" on public.player_progression;
create policy "Players can read their own progression"
  on public.player_progression for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Players can read their own cars" on public.player_cars;
create policy "Players can read their own cars"
  on public.player_cars for select to authenticated
  using ((select auth.uid()) = user_id);

-- Client sessions can read their own player data but cannot award currency,
-- alter stats/progression, or add/equip cars. Trusted server functions do that.
revoke all on public.player_wallets, public.player_stats, public.player_progression, public.player_cars from anon, authenticated;
grant select on public.player_wallets, public.player_stats, public.player_progression, public.player_cars to authenticated;
grant all on public.player_wallets, public.player_stats, public.player_progression, public.player_cars to service_role;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, username, recovery_email)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'username', split_part(new.email, '@', 1)),
    new.raw_user_meta_data ->> 'recovery_email'
  )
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

revoke execute on function public.handle_new_user() from public, anon, authenticated;

-- Backfill existing accounts without overwriting any saved progress.
insert into public.player_wallets (user_id)
select id from public.profiles on conflict (user_id) do nothing;

insert into public.player_stats (user_id)
select id from public.profiles on conflict (user_id) do nothing;

insert into public.player_progression (user_id)
select id from public.profiles on conflict (user_id) do nothing;

insert into public.player_cars (user_id, car_id, acquisition_source, is_equipped)
select p.id, 'starter', 'starter', true
from public.profiles p
where not exists (
  select 1 from public.player_cars c
  where c.user_id = p.id and c.car_id = 'starter'
);


-- Account identity and secure car equipment updates.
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
