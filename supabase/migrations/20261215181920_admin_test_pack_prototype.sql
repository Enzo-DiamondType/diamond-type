-- Admin-only free crate prototype.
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
  odds jsonb not null,
  updated_at timestamptz not null default now(),
  constraint crate_packs_odds_object check (jsonb_typeof(odds) = 'object')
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
create index if not exists crate_items_pack_rarity_idx
  on public.crate_items(pack_id, rarity, sort_order);

create table if not exists public.crate_test_openings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  request_id uuid not null,
  pack_id text not null references public.crate_packs(id),
  car_id text not null references public.crate_items(car_id),
  rarity text not null,
  base_odds jsonb not null,
  final_odds jsonb not null,
  booster_rarity text,
  booster_points numeric(5,2) not null default 0 check (booster_points between 0 and 25),
  granted_to_garage boolean not null default false,
  created_at timestamptz not null default now(),
  unique(user_id, request_id)
);
create index if not exists crate_test_openings_user_created_idx
  on public.crate_test_openings(user_id, created_at desc);

alter table public.admin_users enable row level security;
alter table public.crate_packs enable row level security;
alter table public.crate_items enable row level security;
alter table public.crate_test_openings enable row level security;

revoke all on public.admin_users, public.crate_packs, public.crate_items, public.crate_test_openings
  from anon, authenticated;
grant all on public.admin_users, public.crate_packs, public.crate_items, public.crate_test_openings
  to service_role;

drop policy if exists "Deny client access to admin users" on public.admin_users;
create policy "Deny client access to admin users"
  on public.admin_users for all to anon, authenticated
  using (false) with check (false);
drop policy if exists "Deny client access to crate packs" on public.crate_packs;
create policy "Deny client access to crate packs"
  on public.crate_packs for all to anon, authenticated
  using (false) with check (false);
drop policy if exists "Deny client access to crate items" on public.crate_items;
create policy "Deny client access to crate items"
  on public.crate_items for all to anon, authenticated
  using (false) with check (false);
drop policy if exists "Deny client access to crate test openings" on public.crate_test_openings;
create policy "Deny client access to crate test openings"
  on public.crate_test_openings for all to anon, authenticated
  using (false) with check (false);

do $$
begin
  if not exists (select 1 from public.profiles where username = 'enzo') then
    raise exception 'Expected administrator account @enzo was not found.';
  end if;
end;
$$;

insert into public.admin_users(user_id, role)
select id, 'admin' from public.profiles where username = 'enzo'
on conflict (user_id) do nothing;

insert into public.crate_packs(id, name, description, is_enabled, admin_only, test_only, price_coins, odds)
values (
  'test-pack',
  'Test Pack',
  'Admin-only prototype pack. Free test openings, transparent rarity odds, and simulation-only chance boosters.',
  true, true, true, 0,
  '{"Common":40,"Uncommon":25,"Rare":16,"Epic":10,"Legendary":6,"Diamond":3}'::jsonb
)
on conflict (id) do nothing;

insert into public.crate_items(car_id, pack_id, name, rarity, image_url, sort_order)
values
  ('test_reverse_runner','test-pack','Rightlane','Common','https://media.base44.com/images/public/6987bf37a24a978f52d7be71/e7c548d59_Firefly_Gemini_Flash_flip_the_car_to_be_facing_right_670353-removebg-preview.png',1),
  ('test_red_enzo','test-pack','Red Enzo','Uncommon','https://media.base44.com/images/public/6987bf37a24a978f52d7be71/dfe4ea3f5_Firefly_Gemini_Flash_make_another_pixel_vehicle_that_looks_like_this_but_make_it_a_red_ferrari_enzo_405976-removebg-preview.png',2),
  ('test_yellow_w1','test-pack','Solar W1','Rare','https://media.base44.com/images/public/6987bf37a24a978f52d7be71/05e2c8ef2_Firefly_Gemini_Flash_make_this_car_yellow_instead_and_make_it_a_mclaren_w1_instead_of_a_p1__405976-removebg-preview.png',3),
  ('test_aqua_gt','test-pack','Aurora GT','Epic','https://media.base44.com/images/public/6987bf37a24a978f52d7be71/1ecf988e6_Firefly_Gemini_Flash_instead_of_a_pixelated_ferrari_enzo_make_it_a_pixilated_dark_blue_to_green_gradient_f_405976__1_-removebg-preview.png',4),
  ('test_bugatti_chiron','test-pack','Bugatti Chiron','Legendary','https://media.base44.com/images/public/6987bf37a24a978f52d7be71/f5c978955_Firefly_Gemini_Flash_instead_of_a_ferrari_make_it_a_pixlated_bugatti_chiron_149745-removebg-preview.png',5),
  ('test_golden_laferrari','test-pack','Golden LaFerrari','Diamond','https://media.base44.com/images/public/6987bf37a24a978f52d7be71/0128668ab_Firefly_Gemini_Flash_instead_of_a_ferrari_make_it_a_pixlated_glowing_Golden_ferrari_laferrari_that_is_shin_149745-removebg-preview.png',6)
on conflict (car_id) do update set
  pack_id=excluded.pack_id, name=excluded.name, rarity=excluded.rarity,
  image_url=excluded.image_url, sort_order=excluded.sort_order;

create or replace function public.open_admin_test_pack(
  p_user_id uuid, p_request_id uuid,
  p_booster_rarity text default null,
  p_boost_points numeric default 0,
  p_grant_to_garage boolean default true
)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_pack public.crate_packs%rowtype;
  v_existing public.crate_test_openings%rowtype;
  v_car public.crate_items%rowtype;
  v_base_odds jsonb;
  v_final_odds jsonb;
  v_boost numeric := coalesce(p_boost_points, 0);
  v_donor text;
  v_donor_weight numeric;
  v_target_weight numeric;
  v_tier text;
  v_weight numeric;
  v_roll numeric;
  v_cumulative numeric := 0;
  v_selected_rarity text;
  v_opening_id uuid;
begin
  if p_user_id is null or p_request_id is null then raise exception 'A signed-in admin and request ID are required.'; end if;
  if not exists (select 1 from public.admin_users where user_id=p_user_id and role='admin') then raise exception 'Administrator access is required.'; end if;
  select * into v_existing from public.crate_test_openings where user_id=p_user_id and request_id=p_request_id;
  if found then
    select * into v_car from public.crate_items where car_id=v_existing.car_id;
    return jsonb_build_object('opening_id',v_existing.id,'car',jsonb_build_object('car_id',v_car.car_id,'name',v_car.name,'rarity',v_car.rarity,'image_url',v_car.image_url),'base_odds',v_existing.base_odds,'final_odds',v_existing.final_odds,'booster_rarity',v_existing.booster_rarity,'booster_points',v_existing.booster_points,'granted_to_garage',v_existing.granted_to_garage,'already_processed',true);
  end if;
  select * into v_pack from public.crate_packs where id='test-pack' and is_enabled=true and admin_only=true and test_only=true for share;
  if not found then raise exception 'The Test Pack is not available.'; end if;
  if v_pack.price_coins<>0 then raise exception 'Test Pack must remain free during prototype testing.'; end if;
  if v_boost<0 or v_boost>25 then raise exception 'Test booster must be between 0 and 25 percentage points.'; end if;
  v_base_odds:=v_pack.odds; v_final_odds:=v_base_odds;
  if v_boost>0 then
    if p_booster_rarity not in ('Uncommon','Rare','Epic','Legendary','Diamond') then raise exception 'Choose a valid rarity for the test booster.'; end if;
    v_donor:='Common';
    v_donor_weight:=coalesce((v_final_odds->>v_donor)::numeric,0);
    v_target_weight:=coalesce((v_final_odds->>p_booster_rarity)::numeric,0);
    if v_donor_weight<v_boost then raise exception 'There is not enough Common chance to move into that test boost.'; end if;
    v_final_odds:=jsonb_set(v_final_odds,array[p_booster_rarity],to_jsonb(v_target_weight+v_boost),true);
    v_final_odds:=jsonb_set(v_final_odds,array[v_donor],to_jsonb(v_donor_weight-v_boost),true);
  else
    p_booster_rarity:=null;
  end if;
  if abs((coalesce((v_final_odds->>'Common')::numeric,0)+coalesce((v_final_odds->>'Uncommon')::numeric,0)+coalesce((v_final_odds->>'Rare')::numeric,0)+coalesce((v_final_odds->>'Epic')::numeric,0)+coalesce((v_final_odds->>'Legendary')::numeric,0)+coalesce((v_final_odds->>'Diamond')::numeric,0))-100)>0.001 then raise exception 'Test Pack rarity odds must total exactly 100 percent.'; end if;
  v_roll:=random()*100;
  for v_tier,v_weight in
    select rarity_name,(v_final_odds->>rarity_name)::numeric
    from unnest(array['Common','Uncommon','Rare','Epic','Legendary','Diamond']::text[]) with ordinality as tiers(rarity_name,position)
    order by position
  loop
    v_cumulative:=v_cumulative+v_weight;
    if v_roll<v_cumulative then v_selected_rarity:=v_tier; exit; end if;
  end loop;
  if v_selected_rarity is null then v_selected_rarity:='Diamond'; end if;
  select * into v_car from public.crate_items where pack_id=v_pack.id and rarity=v_selected_rarity and is_enabled=true order by random() limit 1;
  if not found then raise exception 'There are no enabled cars for the selected rarity.'; end if;
  insert into public.crate_test_openings(user_id,request_id,pack_id,car_id,rarity,base_odds,final_odds,booster_rarity,booster_points,granted_to_garage)
  values(p_user_id,p_request_id,v_pack.id,v_car.car_id,v_selected_rarity,v_base_odds,v_final_odds,p_booster_rarity,v_boost,coalesce(p_grant_to_garage,true))
  returning id into v_opening_id;
  if coalesce(p_grant_to_garage,true) then
    insert into public.player_cars(user_id,car_id,acquisition_source,is_equipped)
    values(p_user_id,v_car.car_id,'test_pack',false);
  end if;
  return jsonb_build_object('opening_id',v_opening_id,'car',jsonb_build_object('car_id',v_car.car_id,'name',v_car.name,'rarity',v_car.rarity,'image_url',v_car.image_url),'base_odds',v_base_odds,'final_odds',v_final_odds,'booster_rarity',p_booster_rarity,'booster_points',v_boost,'granted_to_garage',coalesce(p_grant_to_garage,true),'already_processed',false);
end;
$$;
revoke all on function public.open_admin_test_pack(uuid,uuid,text,numeric,boolean) from public,anon,authenticated;
grant execute on function public.open_admin_test_pack(uuid,uuid,text,numeric,boolean) to service_role;
