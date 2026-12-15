-- Replace the temporary random-open simulator with deterministic admin test grants.
drop function if exists public.open_admin_test_pack(uuid,uuid,text,numeric,boolean);
drop table if exists public.crate_test_openings;
alter table public.crate_packs drop column if exists odds;

create table if not exists public.crate_test_grants (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  request_id uuid not null,
  pack_id text not null references public.crate_packs(id),
  car_id text not null references public.crate_items(car_id),
  player_car_id uuid not null references public.player_cars(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique(user_id, request_id)
);
create index if not exists crate_test_grants_user_created_idx
  on public.crate_test_grants(user_id, created_at desc);

alter table public.crate_test_grants enable row level security;
revoke all on public.crate_test_grants from anon, authenticated;
grant all on public.crate_test_grants to service_role;
drop policy if exists "Deny client access to crate test grants" on public.crate_test_grants;
create policy "Deny client access to crate test grants"
  on public.crate_test_grants for all to anon, authenticated
  using (false) with check (false);

create or replace function public.grant_admin_test_car(p_user_id uuid, p_car_id text, p_request_id uuid)
returns jsonb
language plpgsql
security invoker
set search_path = ''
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
  insert into public.player_cars(user_id,car_id,acquisition_source,is_equipped)
  values(p_user_id,v_car.car_id,'test_pack',false) returning id into v_player_car_id;
  insert into public.crate_test_grants(user_id,request_id,pack_id,car_id,player_car_id)
  values(p_user_id,p_request_id,v_pack.id,v_car.car_id,v_player_car_id) returning id into v_grant_id;
  return jsonb_build_object('grant_id',v_grant_id,'player_car_id',v_player_car_id,'car',jsonb_build_object('car_id',v_car.car_id,'name',v_car.name,'rarity',v_car.rarity,'image_url',v_car.image_url),'already_processed',false);
end;
$$;
revoke all on function public.grant_admin_test_car(uuid,text,uuid) from public,anon,authenticated;
grant execute on function public.grant_admin_test_car(uuid,text,uuid) to service_role;
