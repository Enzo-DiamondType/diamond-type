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

revoke all on function public.sell_duplicate_shop_car(uuid,uuid,uuid) from public,anon,authenticated,service_role;
drop function if exists public.sell_duplicate_shop_car(uuid,uuid,uuid);
drop table if exists public.shop_sales;
alter table public.shop_crate_items drop column if exists sell_value_coins;
