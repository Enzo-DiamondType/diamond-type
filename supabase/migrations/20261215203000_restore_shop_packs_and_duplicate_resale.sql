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
