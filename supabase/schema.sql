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


-- Server-controlled race sessions, configurable coin rewards, and audit ledger.
create table if not exists public.race_reward_settings (
  id integer primary key default 1 check (id = 1),
  speed_rewards jsonb not null default '[
    {"min_wpm":0,"coins":1},{"min_wpm":30,"coins":2},{"min_wpm":50,"coins":3},
    {"min_wpm":70,"coins":4},{"min_wpm":90,"coins":5},{"min_wpm":110,"coins":6},
    {"min_wpm":130,"coins":7},{"min_wpm":150,"coins":8}
  ]'::jsonb,
  accuracy_rewards jsonb not null default '[
    {"min_accuracy":95,"coins":1},{"min_accuracy":98,"coins":2},{"min_accuracy":99.5,"coins":3}
  ]'::jsonb,
  max_wpm numeric(7,2) not null default 400 check (max_wpm between 100 and 400),
  max_coins_per_race integer not null default 12 check (max_coins_per_race between 1 and 100),
  updated_at timestamptz not null default now()
);
insert into public.race_reward_settings (id) values (1) on conflict (id) do nothing;

create table if not exists public.race_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  passage_id text not null,
  passage_text text not null,
  started_at timestamptz not null default now(),
  status text not null default 'started' check (status in ('started','completed','expired')),
  completed_at timestamptz,
  elapsed_ms integer,
  total_keystrokes integer,
  correct_chars integer,
  wpm numeric(7,2),
  accuracy numeric(5,2),
  coins_awarded integer,
  matchmaking_wpm numeric(7,2),
  speed_zone text,
  target_duration_ms integer,
  created_at timestamptz not null default now()
);
alter table public.race_sessions
  add column if not exists matchmaking_wpm numeric(7,2),
  add column if not exists speed_zone text,
  add column if not exists target_duration_ms integer;

update public.race_reward_settings set max_wpm=400, updated_at=now() where max_wpm=250;
create index if not exists race_sessions_user_created_idx on public.race_sessions(user_id, created_at desc);
create unique index if not exists race_sessions_one_active_per_user_idx on public.race_sessions(user_id) where status = 'started';

create table if not exists public.player_coin_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  amount bigint not null,
  balance_after bigint not null check (balance_after >= 0),
  transaction_type text not null check (transaction_type in ('race_reward','crate_purchase','duplicate_sale','admin_adjustment')),
  reference_type text,
  reference_id uuid,
  description text,
  created_at timestamptz not null default now()
);
create index if not exists player_coin_transactions_user_created_idx on public.player_coin_transactions(user_id, created_at desc);
create unique index if not exists player_coin_transactions_reference_idx
  on public.player_coin_transactions(reference_type, reference_id)
  where reference_type is not null and reference_id is not null;

alter table public.race_sessions enable row level security;
alter table public.race_reward_settings enable row level security;
alter table public.player_coin_transactions enable row level security;
revoke all on public.race_sessions, public.race_reward_settings, public.player_coin_transactions from anon, authenticated;
grant all on public.race_sessions, public.race_reward_settings, public.player_coin_transactions to service_role;

create or replace function public.submit_race_result(p_race_id uuid, p_user_id uuid, p_total_keystrokes integer)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_race public.race_sessions%rowtype;
  v_settings public.race_reward_settings%rowtype;
  v_correct_chars integer;
  v_elapsed_ms integer;
  v_wpm numeric(7,2);
  v_accuracy numeric(5,2);
  v_speed_coins integer := 0;
  v_accuracy_coins integer := 0;
  v_reward integer := 0;
  v_min_elapsed_ms integer;
  v_balance bigint;
begin
  if p_total_keystrokes is null or p_total_keystrokes < 1 then raise exception 'Invalid race input.'; end if;
  select * into v_race from public.race_sessions where id = p_race_id and user_id = p_user_id for update;
  if not found then raise exception 'Race session not found.'; end if;
  if v_race.status = 'completed' then
    return jsonb_build_object('race_id',v_race.id,'wpm',v_race.wpm,'accuracy',v_race.accuracy,
      'coins_awarded',v_race.coins_awarded,'races_completed',(select s.races_completed from public.player_stats s where s.user_id=p_user_id));
  end if;
  if v_race.status <> 'started' then raise exception 'This race session is no longer active.'; end if;
  select * into v_settings from public.race_reward_settings where id=1;
  if not found then raise exception 'Race reward settings are unavailable.'; end if;
  v_correct_chars := char_length(v_race.passage_text);
  v_elapsed_ms := greatest(1,floor(extract(epoch from (clock_timestamp()-v_race.started_at))*1000)::integer);
  if v_elapsed_ms > 300000 then raise exception 'Race session expired. Please start another race.'; end if;
  if p_total_keystrokes < v_correct_chars or p_total_keystrokes > v_correct_chars*3 then raise exception 'Race input did not pass validation.'; end if;
  v_min_elapsed_ms := greatest(1000,ceil((v_correct_chars::numeric/5.0)/(v_settings.max_wpm/60.0)*1000.0)::integer-300);
  if v_elapsed_ms < v_min_elapsed_ms then raise exception 'Race finished faster than the allowed limit.'; end if;
  v_wpm := round((v_correct_chars::numeric/5.0)/(v_elapsed_ms::numeric/60000.0),2);
  if v_wpm > v_settings.max_wpm then raise exception 'Race speed exceeded the validation limit.'; end if;
  v_accuracy := round((v_correct_chars::numeric/p_total_keystrokes::numeric)*100.0,2);
  select coalesce(max((item->>'coins')::integer),0) into v_speed_coins
    from jsonb_array_elements(v_settings.speed_rewards) as rewards(item)
    where v_wpm >= (item->>'min_wpm')::numeric;
  select coalesce(max((item->>'coins')::integer),0) into v_accuracy_coins
    from jsonb_array_elements(v_settings.accuracy_rewards) as rewards(item)
    where v_accuracy >= (item->>'min_accuracy')::numeric;
  v_reward := least(v_settings.max_coins_per_race,v_speed_coins+v_accuracy_coins);
  update public.race_sessions set status='completed',completed_at=clock_timestamp(),elapsed_ms=v_elapsed_ms,
    total_keystrokes=p_total_keystrokes,correct_chars=v_correct_chars,wpm=v_wpm,accuracy=v_accuracy,coins_awarded=v_reward
    where id=p_race_id;
  update public.player_wallets set coins=coins+v_reward,updated_at=clock_timestamp()
    where user_id=p_user_id returning coins into v_balance;
  if not found then raise exception 'Player wallet was not found.'; end if;
  if v_reward > 0 then
    insert into public.player_coin_transactions(user_id,amount,balance_after,transaction_type,reference_type,reference_id,description)
    values(p_user_id,v_reward,v_balance,'race_reward','race',p_race_id,'Race completion reward');
  end if;
  update public.player_stats set races_completed=races_completed+1,total_chars=total_chars+p_total_keystrokes,
    correct_chars=correct_chars+v_correct_chars,best_wpm=greatest(best_wpm,v_wpm),
    average_wpm=round(((average_wpm*races_completed)+v_wpm)/(races_completed+1),2),
    last_race_at=clock_timestamp(),updated_at=clock_timestamp() where user_id=p_user_id;
  if not found then raise exception 'Player statistics were not found.'; end if;
  return jsonb_build_object('race_id',p_race_id,'wpm',v_wpm,'accuracy',v_accuracy,
    'coins_awarded',v_reward,'coin_balance',v_balance,
    'races_completed',(select s.races_completed from public.player_stats s where s.user_id=p_user_id));
end;
$$;
revoke all on function public.submit_race_result(uuid,uuid,integer) from public,anon,authenticated;
grant execute on function public.submit_race_result(uuid,uuid,integer) to service_role;

drop policy if exists "Deny direct client access to race sessions" on public.race_sessions;
create policy "Deny direct client access to race sessions"
  on public.race_sessions for all to anon, authenticated using (false) with check (false);
drop policy if exists "Deny direct client access to reward settings" on public.race_reward_settings;
create policy "Deny direct client access to reward settings"
  on public.race_reward_settings for all to anon, authenticated using (false) with check (false);
drop policy if exists "Deny direct client access to coin transactions" on public.player_coin_transactions;
create policy "Deny direct client access to coin transactions"
  on public.player_coin_transactions for all to anon, authenticated using (false) with check (false);


-- Current admin-only Test Pack schema and deterministic test grants.

-- Admin-only Test Pack catalog. Player clients cannot read or modify these tables.
create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'admin' check (role in ('admin')),
  created_at timestamptz not null default now()
);

create table if not exists public.crate_packs (
  id text primary key,
  name text not null,
  description text not null default '',
  is_enabled boolean not null default true,
  admin_only boolean not null default true,
  test_only boolean not null default true,
  price_coins integer not null default 0 check (price_coins = 0),
  updated_at timestamptz not null default now()
);

create table if not exists public.crate_items (
  car_id text primary key,
  pack_id text not null references public.crate_packs(id) on delete cascade,
  name text not null,
  rarity text not null check (rarity in ('Common','Uncommon','Rare','Epic','Legendary','Diamond','Admin','Event-win-only')),
  image_url text not null,
  is_enabled boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists crate_items_pack_rarity_idx on public.crate_items(pack_id,rarity,sort_order);

create table if not exists public.crate_test_grants (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  request_id uuid not null,
  pack_id text not null references public.crate_packs(id),
  car_id text not null references public.crate_items(car_id),
  player_car_id uuid not null references public.player_cars(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique(user_id,request_id)
);
create index if not exists crate_test_grants_user_created_idx on public.crate_test_grants(user_id,created_at desc);

alter table public.admin_users enable row level security;
alter table public.crate_packs enable row level security;
alter table public.crate_items enable row level security;
alter table public.crate_test_grants enable row level security;
revoke all on public.admin_users,public.crate_packs,public.crate_items,public.crate_test_grants from anon,authenticated;
grant all on public.admin_users,public.crate_packs,public.crate_items,public.crate_test_grants to service_role;

drop policy if exists "Deny client access to admin users" on public.admin_users;
create policy "Deny client access to admin users" on public.admin_users for all to anon,authenticated using(false) with check(false);
drop policy if exists "Deny client access to crate packs" on public.crate_packs;
create policy "Deny client access to crate packs" on public.crate_packs for all to anon,authenticated using(false) with check(false);
drop policy if exists "Deny client access to crate items" on public.crate_items;
create policy "Deny client access to crate items" on public.crate_items for all to anon,authenticated using(false) with check(false);
drop policy if exists "Deny client access to crate test grants" on public.crate_test_grants;
create policy "Deny client access to crate test grants" on public.crate_test_grants for all to anon,authenticated using(false) with check(false);

insert into public.admin_users(user_id,role)
select id,'admin' from public.profiles where username='enzo'
on conflict(user_id) do nothing;

insert into public.crate_packs(id,name,description,is_enabled,admin_only,test_only,price_coins)
values('test-pack','Test Pack','Admin-only vehicle catalog for free, deterministic prototype grants.',true,true,true,0)
on conflict(id) do nothing;

insert into public.crate_items(car_id,pack_id,name,rarity,image_url,sort_order)
values
('test_reverse_runner','test-pack','Rightlane','Common','https://media.base44.com/images/public/6987bf37a24a978f52d7be71/e7c548d59_Firefly_Gemini_Flash_flip_the_car_to_be_facing_right_670353-removebg-preview.png',1),
('test_red_enzo','test-pack','Red Enzo','Uncommon','https://media.base44.com/images/public/6987bf37a24a978f52d7be71/dfe4ea3f5_Firefly_Gemini_Flash_make_another_pixel_vehicle_that_looks_like_this_but_make_it_a_red_ferrari_enzo_405976-removebg-preview.png',2),
('test_yellow_w1','test-pack','Solar W1','Rare','https://media.base44.com/images/public/6987bf37a24a978f52d7be71/05e2c8ef2_Firefly_Gemini_Flash_make_this_car_yellow_instead_and_make_it_a_mclaren_w1_instead_of_a_p1__405976-removebg-preview.png',3),
('test_aqua_gt','test-pack','Aurora GT','Epic','https://media.base44.com/images/public/6987bf37a24a978f52d7be71/1ecf988e6_Firefly_Gemini_Flash_instead_of_a_pixelated_ferrari_enzo_make_it_a_pixilated_dark_blue_to_green_gradient_f_405976__1_-removebg-preview.png',4),
('test_bugatti_chiron','test-pack','Bugatti Chiron','Legendary','https://media.base44.com/images/public/6987bf37a24a978f52d7be71/f5c978955_Firefly_Gemini_Flash_instead_of_a_ferrari_make_it_a_pixlated_bugatti_chiron_149745-removebg-preview.png',5),
('test_golden_laferrari','test-pack','Golden LaFerrari','Diamond','https://media.base44.com/images/public/6987bf37a24a978f52d7be71/0128668ab_Firefly_Gemini_Flash_instead_of_a_ferrari_make_it_a_pixlated_glowing_Golden_ferrari_laferrari_that_is_shin_149745-removebg-preview.png',6)
on conflict(car_id) do update set pack_id=excluded.pack_id,name=excluded.name,rarity=excluded.rarity,image_url=excluded.image_url,sort_order=excluded.sort_order;

create or replace function public.grant_admin_test_car(p_user_id uuid,p_car_id text,p_request_id uuid)
returns jsonb language plpgsql security invoker set search_path=''
as $$
declare
  v_existing public.crate_test_grants%rowtype;
  v_car public.crate_items%rowtype;
  v_pack public.crate_packs%rowtype;
  v_player_car_id uuid;
  v_grant_id uuid;
begin
  if p_user_id is null or p_request_id is null then raise exception 'A signed-in admin and request ID are required.'; end if;
  if not exists(select 1 from public.admin_users where user_id=p_user_id and role='admin') then raise exception 'Administrator access is required.'; end if;
  perform pg_advisory_xact_lock(hashtextextended(p_user_id::text||':'||p_request_id::text,0));
  select * into v_existing from public.crate_test_grants where user_id=p_user_id and request_id=p_request_id;
  if found then
    select * into v_car from public.crate_items where car_id=v_existing.car_id;
    return jsonb_build_object('grant_id',v_existing.id,'player_car_id',v_existing.player_car_id,'car',jsonb_build_object('car_id',v_car.car_id,'name',v_car.name,'rarity',v_car.rarity,'image_url',v_car.image_url),'already_processed',true);
  end if;
  select * into v_pack from public.crate_packs where id='test-pack' and is_enabled=true and admin_only=true and test_only=true;
  if not found then raise exception 'The Test Pack is not available.'; end if;
  select * into v_car from public.crate_items where car_id=p_car_id and pack_id=v_pack.id and is_enabled=true;
  if not found then raise exception 'That vehicle is not available in the Test Pack.'; end if;
  insert into public.player_cars(user_id,car_id,acquisition_source,is_equipped) values(p_user_id,v_car.car_id,'test_pack',false) returning id into v_player_car_id;
  insert into public.crate_test_grants(user_id,request_id,pack_id,car_id,player_car_id) values(p_user_id,p_request_id,v_pack.id,v_car.car_id,v_player_car_id) returning id into v_grant_id;
  return jsonb_build_object('grant_id',v_grant_id,'player_car_id',v_player_car_id,'car',jsonb_build_object('car_id',v_car.car_id,'name',v_car.name,'rarity',v_car.rarity,'image_url',v_car.image_url),'already_processed',false);
end;
$$;
revoke all on function public.grant_admin_test_car(uuid,text,uuid) from public,anon,authenticated;
grant execute on function public.grant_admin_test_car(uuid,text,uuid) to service_role;



-- Public deterministic Shop collections and per-car listings.
create table if not exists public.shop_crate_packs (
  id text primary key, name text not null, description text not null default '',
  is_enabled boolean not null default true, sort_order integer not null default 0,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.shop_crate_items (
  id text primary key, pack_id text not null references public.shop_crate_packs(id) on delete cascade,
  car_id text not null references public.crate_items(car_id) on delete restrict,
  price_coins integer not null check (price_coins > 0),
  sell_value_coins integer not null check (sell_value_coins >= 0 and sell_value_coins <= price_coins),
  is_enabled boolean not null default true, sort_order integer not null default 0,
  created_at timestamptz not null default now(), unique (car_id)
);
create table if not exists public.shop_purchases (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  request_id uuid not null, shop_item_id text not null references public.shop_crate_items(id),
  car_id text not null, player_car_id uuid not null, price_coins integer not null check (price_coins > 0),
  created_at timestamptz not null default now(), unique (user_id, request_id)
);
create table if not exists public.shop_sales (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  request_id uuid not null, player_car_id uuid not null, car_id text not null,
  refund_coins integer not null check (refund_coins >= 0),
  created_at timestamptz not null default now(), unique (user_id, request_id)
);

alter table public.shop_crate_packs enable row level security;
alter table public.shop_crate_items enable row level security;
alter table public.shop_purchases enable row level security;
alter table public.shop_sales enable row level security;
drop policy if exists "Deny direct client access to shop_crate_packs" on public.shop_crate_packs;
create policy "Deny direct client access to shop_crate_packs" on public.shop_crate_packs for all to anon, authenticated using (false) with check (false);
drop policy if exists "Deny direct client access to shop_crate_items" on public.shop_crate_items;
create policy "Deny direct client access to shop_crate_items" on public.shop_crate_items for all to anon, authenticated using (false) with check (false);
drop policy if exists "Deny direct client access to shop_purchases" on public.shop_purchases;
create policy "Deny direct client access to shop_purchases" on public.shop_purchases for all to anon, authenticated using (false) with check (false);
drop policy if exists "Deny direct client access to shop_sales" on public.shop_sales;
create policy "Deny direct client access to shop_sales" on public.shop_sales for all to anon, authenticated using (false) with check (false);
revoke all on public.shop_crate_packs, public.shop_crate_items, public.shop_purchases, public.shop_sales from public, anon, authenticated;
grant all on public.shop_crate_packs, public.shop_crate_items, public.shop_purchases, public.shop_sales to service_role;

insert into public.shop_crate_packs(id,name,description,sort_order) values
('street-series','Street Series','The first chapter of your collection. Clean designs, everyday legends, and a great place to start.',1),
('velocity-series','Velocity Series','Sharper silhouettes and faster-looking machines for the next step in your collection.',2),
('apex-series','Apex Series','The rarest machines in the showroom. Premium looks, one clear price, no surprises.',3)
on conflict(id) do update set name=excluded.name,description=excluded.description,sort_order=excluded.sort_order,is_enabled=true,updated_at=now();

insert into public.shop_crate_items(id,pack_id,car_id,price_coins,sell_value_coins,sort_order) values
('street-rightlane','street-series','test_reverse_runner',25,5,1),
('street-red-enzo','street-series','test_red_enzo',50,10,2),
('velocity-solar-w1','velocity-series','test_yellow_w1',100,20,1),
('velocity-aurora-gt','velocity-series','test_aqua_gt',200,40,2),
('apex-chiron','apex-series','test_bugatti_chiron',400,80,1),
('apex-golden-laferrari','apex-series','test_golden_laferrari',800,160,2)
on conflict(id) do update set pack_id=excluded.pack_id,car_id=excluded.car_id,price_coins=excluded.price_coins,sell_value_coins=excluded.sell_value_coins,sort_order=excluded.sort_order,is_enabled=true;

create or replace function public.purchase_shop_car(p_user_id uuid,p_shop_item_id text,p_request_id uuid)
returns jsonb language plpgsql set search_path=''
as $function$
declare
  v_existing public.shop_purchases%rowtype;
  v_listing record;
  v_player_car_id uuid;
  v_purchase_id uuid;
  v_balance bigint;
begin
  if p_user_id is null or p_request_id is null or p_shop_item_id is null then raise exception 'A signed-in player and valid shop selection are required.'; end if;
  perform pg_advisory_xact_lock(hashtextextended(p_user_id::text,0));
  select * into v_existing from public.shop_purchases where user_id=p_user_id and request_id=p_request_id;
  if found then
    select name,rarity,image_url into v_listing from public.crate_items where car_id=v_existing.car_id;
    return jsonb_build_object('purchase_id',v_existing.id,'player_car_id',v_existing.player_car_id,'car',jsonb_build_object('car_id',v_existing.car_id,'name',v_listing.name,'rarity',v_listing.rarity,'image_url',v_listing.image_url),'price_coins',v_existing.price_coins,'already_processed',true);
  end if;
  select sci.id,sci.car_id,sci.price_coins,ci.name,ci.rarity,ci.image_url into v_listing
  from public.shop_crate_items sci join public.shop_crate_packs scp on scp.id=sci.pack_id join public.crate_items ci on ci.car_id=sci.car_id
  where sci.id=p_shop_item_id and sci.is_enabled=true and scp.is_enabled=true and ci.is_enabled=true for update of sci;
  if not found then raise exception 'That vehicle is not currently available in the Shop.'; end if;
  select coins into v_balance from public.player_wallets where user_id=p_user_id for update;
  if not found then raise exception 'Your coin wallet could not be found.'; end if;
  if v_balance < v_listing.price_coins then raise exception 'You do not have enough coins for that vehicle.'; end if;
  update public.player_wallets set coins=coins-v_listing.price_coins,updated_at=clock_timestamp() where user_id=p_user_id returning coins into v_balance;
  insert into public.player_cars(user_id,car_id,acquisition_source,is_equipped) values(p_user_id,v_listing.car_id,'shop',false) returning id into v_player_car_id;
  insert into public.shop_purchases(user_id,request_id,shop_item_id,car_id,player_car_id,price_coins) values(p_user_id,p_request_id,v_listing.id,v_listing.car_id,v_player_car_id,v_listing.price_coins) returning id into v_purchase_id;
  insert into public.player_coin_transactions(user_id,amount,balance_after,transaction_type,reference_type,reference_id,description)
  values(p_user_id,-v_listing.price_coins,v_balance,'crate_purchase','shop_purchase',v_purchase_id,'Purchased '||v_listing.name||' from the '||v_listing.id||' crate');
  return jsonb_build_object('purchase_id',v_purchase_id,'player_car_id',v_player_car_id,'car',jsonb_build_object('car_id',v_listing.car_id,'name',v_listing.name,'rarity',v_listing.rarity,'image_url',v_listing.image_url),'price_coins',v_listing.price_coins,'coin_balance',v_balance,'already_processed',false);
end;
$function$;

create or replace function public.sell_duplicate_shop_car(p_user_id uuid,p_player_car_id uuid,p_request_id uuid)
returns jsonb language plpgsql set search_path=''
as $function$
declare
  v_existing public.shop_sales%rowtype;
  v_player_car public.player_cars%rowtype;
  v_catalog public.crate_items%rowtype;
  v_refund integer;
  v_owned_count integer;
  v_balance bigint;
  v_sale_id uuid;
begin
  if p_user_id is null or p_player_car_id is null or p_request_id is null then raise exception 'A signed-in player and valid duplicate selection are required.'; end if;
  perform pg_advisory_xact_lock(hashtextextended(p_user_id::text,0));
  select * into v_existing from public.shop_sales where user_id=p_user_id and request_id=p_request_id;
  if found then return jsonb_build_object('sale_id',v_existing.id,'car_id',v_existing.car_id,'refund_coins',v_existing.refund_coins,'already_processed',true); end if;
  select * into v_player_car from public.player_cars where id=p_player_car_id and user_id=p_user_id for update;
  if not found then raise exception 'That vehicle is no longer in your Garage.'; end if;
  if v_player_car.acquisition_source <> 'shop' then raise exception 'Only Shop purchases can be sold as duplicates.'; end if;
  if v_player_car.is_equipped then raise exception 'Your equipped vehicle cannot be sold.'; end if;
  select count(*) into v_owned_count from public.player_cars where user_id=p_user_id and car_id=v_player_car.car_id;
  if v_owned_count < 2 then raise exception 'You can only sell an extra copy of a vehicle.'; end if;
  select * into v_catalog from public.crate_items where car_id=v_player_car.car_id;
  if not found then raise exception 'That vehicle is not eligible for duplicate sale.'; end if;
  select sell_value_coins into v_refund from public.shop_crate_items where car_id=v_player_car.car_id;
  if not found then raise exception 'That vehicle is not eligible for duplicate sale.'; end if;
  delete from public.player_cars where id=p_player_car_id and user_id=p_user_id;
  update public.player_wallets set coins=coins+v_refund,updated_at=clock_timestamp() where user_id=p_user_id returning coins into v_balance;
  insert into public.shop_sales(user_id,request_id,player_car_id,car_id,refund_coins) values(p_user_id,p_request_id,v_player_car.id,v_player_car.car_id,v_refund) returning id into v_sale_id;
  insert into public.player_coin_transactions(user_id,amount,balance_after,transaction_type,reference_type,reference_id,description)
  values(p_user_id,v_refund,v_balance,'duplicate_sale','shop_sale',v_sale_id,'Sold extra copy of '||v_catalog.name);
  return jsonb_build_object('sale_id',v_sale_id,'car_id',v_catalog.car_id,'name',v_catalog.name,'rarity',v_catalog.rarity,'refund_coins',v_refund,'coin_balance',v_balance,'already_processed',false);
end;
$function$;
revoke all on function public.purchase_shop_car(uuid,text,uuid) from public,anon,authenticated;
revoke all on function public.sell_duplicate_shop_car(uuid,uuid,uuid) from public,anon,authenticated;
grant execute on function public.purchase_shop_car(uuid,text,uuid) to service_role;
grant execute on function public.sell_duplicate_shop_car(uuid,uuid,uuid) to service_role;



-- Current Test Crate configuration: the former three collections are consolidated.
insert into public.shop_crate_packs(id,name,description,is_enabled,sort_order)
values(
  'test-crate',
  'Test Crate',
  'The full Diamond Type vehicle collection. Browse every available car and choose exactly which one to add to your Garage.',
  true,
  1
)
on conflict(id) do update set
  name=excluded.name,
  description=excluded.description,
  is_enabled=true,
  sort_order=excluded.sort_order,
  updated_at=now();

update public.shop_crate_items set pack_id='test-crate';
delete from public.shop_crate_packs where id <> 'test-crate';

-- Vehicle resale is disabled and removed from the current schema.
drop function if exists public.sell_duplicate_shop_car(uuid,uuid,uuid);
drop table if exists public.shop_sales;
alter table public.shop_crate_items drop column if exists sell_value_coins;

alter table public.player_coin_transactions
  drop constraint if exists player_coin_transactions_transaction_type_check;
alter table public.player_coin_transactions
  add constraint player_coin_transactions_transaction_type_check
  check (transaction_type = any (array['race_reward'::text, 'crate_purchase'::text, 'admin_adjustment'::text]));


-- Restore the three public collections and duplicate resale.
alter table public.shop_crate_items drop constraint if exists shop_crate_items_car_id_key;
alter table public.shop_crate_items add column if not exists sell_value_coins integer;

update public.shop_crate_items
set sell_value_coins = case id
  when 'street-rightlane' then 5
  when 'street-red-enzo' then 10
  when 'velocity-solar-w1' then 20
  when 'velocity-aurora-gt' then 40
  when 'apex-chiron' then 80
  when 'apex-golden-laferrari' then 160
  else coalesce(sell_value_coins, floor(price_coins * 0.20)::integer)
end;

alter table public.shop_crate_items alter column sell_value_coins set not null;
alter table public.shop_crate_items drop constraint if exists shop_crate_items_sell_value_coins_check;
alter table public.shop_crate_items add constraint shop_crate_items_sell_value_coins_check
  check (sell_value_coins >= 0 and sell_value_coins <= price_coins);

insert into public.shop_crate_packs(id,name,description,is_enabled,sort_order)
values
  ('street-series','Street Series','The first chapter of your collection. Clean designs, everyday legends, and a great place to start.',true,1),
  ('velocity-series','Velocity Series','Sharper silhouettes and faster-looking machines for the next step in your collection.',true,2),
  ('apex-series','Apex Series','The rarest machines in the showroom. Premium looks, one clear price, no surprises.',true,3)
on conflict(id) do update set name=excluded.name,description=excluded.description,is_enabled=true,sort_order=excluded.sort_order,updated_at=now();

update public.shop_crate_items
set pack_id=case id
  when 'street-rightlane' then 'street-series'
  when 'street-red-enzo' then 'street-series'
  when 'velocity-solar-w1' then 'velocity-series'
  when 'velocity-aurora-gt' then 'velocity-series'
  when 'apex-chiron' then 'apex-series'
  when 'apex-golden-laferrari' then 'apex-series'
  else pack_id
end;

delete from public.shop_crate_packs p
where p.id='test-crate' and not exists (select 1 from public.shop_crate_items i where i.pack_id=p.id);

create table if not exists public.shop_sales (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  request_id uuid not null,
  player_car_id uuid not null,
  car_id text not null,
  refund_coins integer not null check (refund_coins >= 0),
  created_at timestamptz not null default now(),
  unique (user_id, request_id)
);
alter table public.shop_sales enable row level security;
drop policy if exists "Deny direct client access to shop_sales" on public.shop_sales;
create policy "Deny direct client access to shop_sales"
on public.shop_sales for all to anon, authenticated using (false) with check (false);
revoke all on public.shop_sales from public, anon, authenticated;
grant all on public.shop_sales to service_role;

alter table public.player_coin_transactions drop constraint if exists player_coin_transactions_transaction_type_check;
alter table public.player_coin_transactions add constraint player_coin_transactions_transaction_type_check
  check (transaction_type = any (array['race_reward'::text,'crate_purchase'::text,'admin_adjustment'::text,'duplicate_sale'::text]));

create or replace function public.sell_duplicate_shop_car(p_user_id uuid,p_player_car_id uuid,p_request_id uuid)
returns jsonb language plpgsql set search_path = '' as $function$
declare
  v_existing public.shop_sales%rowtype;
  v_player_car public.player_cars%rowtype;
  v_listing record;
  v_refund integer;
  v_owned_count integer;
  v_balance bigint;
  v_sale_id uuid;
begin
  if p_user_id is null or p_player_car_id is null or p_request_id is null then
    raise exception 'A signed-in player and valid duplicate selection are required.';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(p_user_id::text, 0));

  select * into v_existing from public.shop_sales where user_id=p_user_id and request_id=p_request_id;
  if found then
    return jsonb_build_object('sale_id',v_existing.id,'car_id',v_existing.car_id,'refund_coins',v_existing.refund_coins,'already_processed',true);
  end if;

  select * into v_player_car from public.player_cars where id=p_player_car_id and user_id=p_user_id for update;
  if not found then raise exception 'That vehicle is no longer in your Garage.'; end if;
  if v_player_car.acquisition_source <> 'shop' then raise exception 'Only Shop purchases can be sold.'; end if;
  if v_player_car.is_equipped then raise exception 'Your equipped vehicle cannot be sold.'; end if;

  select count(*) into v_owned_count from public.player_cars where user_id=p_user_id and car_id=v_player_car.car_id;
  if v_owned_count < 2 then raise exception 'You can only sell an extra copy of a vehicle.'; end if;

  select sci.sell_value_coins,ci.car_id,ci.name,ci.rarity,ci.image_url into v_listing
  from public.shop_purchases purchase
  join public.shop_crate_items sci on sci.id=purchase.shop_item_id
  join public.crate_items ci on ci.car_id=sci.car_id
  where purchase.user_id=p_user_id and purchase.player_car_id=p_player_car_id and purchase.car_id=v_player_car.car_id
  limit 1;
  if not found then raise exception 'That vehicle purchase could not be matched to its original Shop listing.'; end if;

  v_refund := v_listing.sell_value_coins;
  if v_refund is null or v_refund <= 0 then raise exception 'That vehicle does not have a resale value.'; end if;

  select coins into v_balance from public.player_wallets where user_id=p_user_id for update;
  if not found then raise exception 'Your coin wallet could not be found.'; end if;

  delete from public.player_cars where id=p_player_car_id and user_id=p_user_id;
  update public.player_wallets set coins=coins+v_refund,updated_at=clock_timestamp() where user_id=p_user_id returning coins into v_balance;

  insert into public.shop_sales(user_id,request_id,player_car_id,car_id,refund_coins)
  values(p_user_id,p_request_id,v_player_car.id,v_player_car.car_id,v_refund) returning id into v_sale_id;

  insert into public.player_coin_transactions(user_id,amount,balance_after,transaction_type,reference_type,reference_id,description)
  values(p_user_id,v_refund,v_balance,'duplicate_sale','shop_sale',v_sale_id,'Sold extra copy of '||v_listing.name);

  return jsonb_build_object('sale_id',v_sale_id,'car_id',v_listing.car_id,'name',v_listing.name,'rarity',v_listing.rarity,
    'refund_coins',v_refund,'coin_balance',v_balance,'already_processed',false);
end;
$function$;
revoke all on function public.sell_duplicate_shop_car(uuid,uuid,uuid) from public,anon,authenticated,service_role;
grant execute on function public.sell_duplicate_shop_car(uuid,uuid,uuid) to service_role;
