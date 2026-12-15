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

  if v_player_car.acquisition_source <> 'shop' then
    raise exception 'Only Shop purchases can be sold as duplicates.';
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

revoke all on function public.sell_duplicate_shop_car(uuid, uuid, uuid) from public, anon, authenticated;
grant execute on function public.sell_duplicate_shop_car(uuid, uuid, uuid) to service_role;
