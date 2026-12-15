alter table public.player_coin_transactions
  drop constraint if exists player_coin_transactions_transaction_type_check;

alter table public.player_coin_transactions
  add constraint player_coin_transactions_transaction_type_check
  check (transaction_type = any (array['race_reward'::text, 'crate_purchase'::text, 'admin_adjustment'::text]));
