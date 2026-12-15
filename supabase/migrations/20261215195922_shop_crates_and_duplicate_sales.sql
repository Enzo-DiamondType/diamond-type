create table public.shop_crate_packs (
  id text primary key,
  name text not null,
  description text not null default '',
  is_enabled boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.shop_crate_items (
  id text primary key,
  pack_id text not null references public.shop_crate_packs(id) on delete cascade,
  car_id text not null references public.crate_items(car_id) on delete restrict,
  price_coins integer not null check (price_coins > 0),
  sell_value_coins integer not null check (sell_value_coins >= 0 and sell_value_coins <= price_coins),
  is_enabled boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  unique (car_id)
);

create table public.shop_purchases (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  request_id uuid not null,
  shop_item_id text not null references public.shop_crate_items(id),
  car_id text not null,
  player_car_id uuid not null,
  price_coins integer not null check (price_coins > 0),
  created_at timestamptz not null default now(),
  unique (user_id, request_id)
);

create table public.shop_sales (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  request_id uuid not null,
  player_car_id uuid not null,
  car_id text not null,
  refund_coins integer not null check (refund_coins >= 0),
  created_at timestamptz not null default now(),
  unique (user_id, request_id)
);

alter table public.shop_crate_packs enable row level security;
alter table public.shop_crate_items enable row level security;
alter table public.shop_purchases enable row level security;
alter table public.shop_sales enable row level security;

create policy "Deny direct client access to shop_crate_packs"
on public.shop_crate_packs for all to anon, authenticated
using (false) with check (false);

create policy "Deny direct client access to shop_crate_items"
on public.shop_crate_items for all to anon, authenticated
using (false) with check (false);

create policy "Deny direct client access to shop_purchases"
on public.shop_purchases for all to anon, authenticated
using (false) with check (false);

create policy "Deny direct client access to shop_sales"
on public.shop_sales for all to anon, authenticated
using (false) with check (false);

revoke all on public.shop_crate_packs, public.shop_crate_items, public.shop_purchases, public.shop_sales from public, anon, authenticated;
grant all on public.shop_crate_packs, public.shop_crate_items, public.shop_purchases, public.shop_sales to service_role;

insert into public.shop_crate_packs (id, name, description, sort_order)
values
  ('street-series', 'Street Series', 'The first chapter of your collection. Clean designs, everyday legends, and a great place to start.', 1),
  ('velocity-series', 'Velocity Series', 'Sharper silhouettes and faster-looking machines for the next step in your collection.', 2),
  ('apex-series', 'Apex Series', 'The rarest machines in the showroom. Premium looks, one clear price, no surprises.', 3)
on conflict (id) do update set
  name = excluded.name,
  description = excluded.description,
  sort_order = excluded.sort_order,
  is_enabled = true,
  updated_at = now();

insert into public.shop_crate_items (id, pack_id, car_id, price_coins, sell_value_coins, sort_order)
values
  ('street-rightlane', 'street-series', 'test_reverse_runner', 25, 5, 1),
  ('street-red-enzo', 'street-series', 'test_red_enzo', 50, 10, 2),
  ('velocity-solar-w1', 'velocity-series', 'test_yellow_w1', 100, 20, 1),
  ('velocity-aurora-gt', 'velocity-series', 'test_aqua_gt', 200, 40, 2),
  ('apex-chiron', 'apex-series', 'test_bugatti_chiron', 400, 80, 1),
  ('apex-golden-laferrari', 'apex-series', 'test_golden_laferrari', 800, 160, 2)
on conflict (id) do update set
  pack_id = excluded.pack_id,
  car_id = excluded.car_id,
  price_coins = excluded.price_coins,
  sell_value_coins = excluded.sell_value_coins,
  sort_order = excluded.sort_order,
  is_enabled = true;

create or replace function public.purchase_shop_car(
  p_user_id uuid,
  p_shop_item_id text,
  p_request_id uuid
)
returns jsonb
language plpgsql
set search_path = ''
as $function$
declare
  v_existing public.shop_purchases%rowtype;
  v_listing record;
  v_player_car_id uuid;
  v_purchase_id uuid;
  v_balance bigint;
begin
  if p_user_id is null or p_request_id is null or p_shop_item_id is null then
    raise exception 'A signed-in player and valid shop selection are required.';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(p_user_id::text, 0));

  select * into v_existing
  from public.shop_purchases
  where user_id = p_user_id and request_id = p_request_id;

  if found then
    select name, rarity, image_url into v_listing
    from public.crate_items where car_id = v_existing.car_id;

    return jsonb_build_object(
      'purchase_id', v_existing.id,
      'player_car_id', v_existing.player_car_id,
      'car', jsonb_build_object(
        'car_id', v_existing.car_id,
        'name', v_listing.name,
        'rarity', v_listing.rarity,
        'image_url', v_listing.image_url
      ),
      'price_coins', v_existing.price_coins,
      'already_processed', true
    );
  end if;

  select
    sci.id, sci.car_id, sci.price_coins,
    ci.name, ci.rarity, ci.image_url
  into v_listing
  from public.shop_crate_items sci
  join public.shop_crate_packs scp on scp.id = sci.pack_id
  join public.crate_items ci on ci.car_id = sci.car_id
  where sci.id = p_shop_item_id
    and sci.is_enabled = true
    and scp.is_enabled = true
    and ci.is_enabled = true
  for update of sci;

  if not found then
    raise exception 'That vehicle is not currently available in the Shop.';
  end if;

  select coins into v_balance
  from public.player_wallets
  where user_id = p_user_id
  for update;

  if not found then
    raise exception 'Your coin wallet could not be found.';
  end if;

  if v_balance < v_listing.price_coins then
    raise exception 'You do not have enough coins for that vehicle.';
  end if;

  update public.player_wallets
  set coins = coins - v_listing.price_coins, updated_at = clock_timestamp()
  where user_id = p_user_id
  returning coins into v_balance;

  insert into public.player_cars (user_id, car_id, acquisition_source, is_equipped)
  values (p_user_id, v_listing.car_id, 'shop', false)
  returning id into v_player_car_id;

  insert into public.shop_purchases (
    user_id, request_id, shop_item_id, car_id, player_car_id, price_coins
  )
  values (
    p_user_id, p_request_id, v_listing.id, v_listing.car_id, v_player_car_id, v_listing.price_coins
  )
  returning id into v_purchase_id;

  insert into public.player_coin_transactions (
    user_id, amount, balance_after, transaction_type, reference_type, reference_id, description
  )
  values (
    p_user_id, -v_listing.price_coins, v_balance, 'crate_purchase', 'shop_purchase', v_purchase_id,
    'Purchased ' || v_listing.name || ' from the ' || v_listing.id || ' crate'
  );

  return jsonb_build_object(
    'purchase_id', v_purchase_id,
    'player_car_id', v_player_car_id,
    'car', jsonb_build_object(
      'car_id', v_listing.car_id,
      'name', v_listing.name,
      'rarity', v_listing.rarity,
      'image_url', v_listing.image_url
    ),
    'price_coins', v_listing.price_coins,
    'coin_balance', v_balance,
    'already_processed', false
  );
end;
$function$;

create or replace function public.sell_duplicate_shop_car(
  p_user_id uuid,
  p_player_car_id uuid,
  p_request_id uuid
)
returns jsonb
language plpgsql
set search_path = ''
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
  if p_user_id is null or p_player_car_id is null or p_request_id is null then
    raise exception 'A signed-in player and valid duplicate selection are required.';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(p_user_id::text, 0));

  select * into v_existing
  from public.shop_sales
  where user_id = p_user_id and request_id = p_request_id;

  if found then
    return jsonb_build_object(
      'sale_id', v_existing.id,
      'car_id', v_existing.car_id,
      'refund_coins', v_existing.refund_coins,
      'already_processed', true
    );
  end if;

  select * into v_player_car
  from public.player_cars
  where id = p_player_car_id and user_id = p_user_id
  for update;

  if not found then
    raise exception 'That vehicle is no longer in your Garage.';
  end if;

  if v_player_car.is_equipped then
    raise exception 'Your equipped vehicle cannot be sold.';
  end if;

  select count(*) into v_owned_count
  from public.player_cars
  where user_id = p_user_id and car_id = v_player_car.car_id;

  if v_owned_count < 2 then
    raise exception 'You can only sell an extra copy of a vehicle.';
  end if;

  select * into v_catalog
  from public.crate_items
  where car_id = v_player_car.car_id;

  if not found then
    raise exception 'That vehicle is not eligible for duplicate sale.';
  end if;

  select sell_value_coins into v_refund
  from public.shop_crate_items
  where car_id = v_player_car.car_id;

  if not found then
    raise exception 'That vehicle is not eligible for duplicate sale.';
  end if;

  delete from public.player_cars where id = p_player_car_id and user_id = p_user_id;

  update public.player_wallets
  set coins = coins + v_refund, updated_at = clock_timestamp()
  where user_id = p_user_id
  returning coins into v_balance;

  insert into public.shop_sales (
    user_id, request_id, player_car_id, car_id, refund_coins
  )
  values (p_user_id, p_request_id, v_player_car.id, v_player_car.car_id, v_refund)
  returning id into v_sale_id;

  insert into public.player_coin_transactions (
    user_id, amount, balance_after, transaction_type, reference_type, reference_id, description
  )
  values (
    p_user_id, v_refund, v_balance, 'duplicate_sale', 'shop_sale', v_sale_id,
    'Sold extra copy of ' || v_catalog.name
  );

  return jsonb_build_object(
    'sale_id', v_sale_id,
    'car_id', v_catalog.car_id,
    'name', v_catalog.name,
    'rarity', v_catalog.rarity,
    'refund_coins', v_refund,
    'coin_balance', v_balance,
    'already_processed', false
  );
end;
$function$;

revoke all on function public.purchase_shop_car(uuid, text, uuid) from public, anon, authenticated;
revoke all on function public.sell_duplicate_shop_car(uuid, uuid, uuid) from public, anon, authenticated;
grant execute on function public.purchase_shop_car(uuid, text, uuid) to service_role;
grant execute on function public.sell_duplicate_shop_car(uuid, uuid, uuid) to service_role;
