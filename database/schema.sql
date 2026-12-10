-- Supabase PostgreSQL schema for ORBIT Virtual Mall, stage 3.
-- Run once in Supabase SQL Editor. The client never writes balances or store ownership directly.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null default 'Mehmon',
  telegram_id bigint unique,
  coins integer not null default 120 check (coins >= 0),
  avatar_items jsonb not null default '[]'::jsonb check (jsonb_typeof(avatar_items) = 'array'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.create_profile_for_auth_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, username)
  values (new.id, 'Guest-' || left(replace(new.id::text, '-', ''), 6))
  on conflict (id) do nothing;
  return new;
end;
$$;
revoke all on function public.create_profile_for_auth_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_created_profile on auth.users;
create trigger on_auth_user_created_profile after insert on auth.users
for each row execute procedure public.create_profile_for_auth_user();

create table if not exists public.stores (
  id text primary key,
  floor smallint not null check (floor between 1 and 5),
  slot smallint not null check (slot between 1 and 12),
  name text not null,
  category text not null,
  owner_id uuid references public.profiles(id) on delete set null,
  is_claimed boolean not null default false,
  claimed_at timestamptz,
  unique (floor, slot),
  check (is_claimed = (owner_id is not null))
);

insert into public.stores (id, floor, slot, name, category)
select 'store-' || g.n,
  ((g.n - 1) / 12 + 1)::smallint,
  ((g.n - 1) % 12 + 1)::smallint,
  c.names[((g.n - 1) % 12 + 1)],
  c.categories[((g.n - 1) % 12 + 1)]
from generate_series(1, 60) as g(n)
cross join (select
  array['NOVA','MINT','FORM','CASA','PIXEL','MORO','ORO','FIELD','LUMA','SORA','ROOT','KINO'] as names,
  array['Moda','Go‘zallik','Sport','Uy uchun','Texnika','Kafe','Aksessuar','Outdoor','Kitoblar','Bolalar','Oziq-ovqat','Ko‘ngilochar'] as categories
) as c
on conflict (id) do nothing;

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  store_id text not null references public.stores(id) on delete cascade,
  title text not null,
  price numeric(12,2) not null check (price >= 0),
  currency text not null default 'UZS' check (currency in ('UZS','COIN')),
  description text not null default '',
  image_url text not null default '',
  order_link text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.tasks (
  id text primary key,
  reward_coins integer not null check (reward_coins > 0),
  is_active boolean not null default true
);
insert into public.tasks (id, reward_coins) values
  ('telegram-channel', 30), ('visit-two-stores', 20), ('find-hidden-coin', 15)
on conflict (id) do nothing;

create table if not exists public.user_task_completions (
  user_id uuid not null references public.profiles(id) on delete cascade,
  task_id text not null references public.tasks(id),
  completed_at timestamptz not null default now(),
  primary key (user_id, task_id)
);
create table if not exists public.user_store_visits (
  user_id uuid not null references public.profiles(id) on delete cascade,
  store_id text not null references public.stores(id) on delete cascade,
  visited_at timestamptz not null default now(),
  primary key (user_id, store_id)
);
create table if not exists public.user_coin_collections (
  user_id uuid not null references public.profiles(id) on delete cascade,
  coin_key text not null check (coin_key in ('hidden-coin-1','hidden-coin-3','hidden-coin-5')),
  collected_at timestamptz not null default now(),
  primary key (user_id, coin_key)
);

create index if not exists products_store_idx on public.products(store_id, created_at desc);
create index if not exists stores_floor_idx on public.stores(floor, slot);

alter table public.profiles enable row level security;
alter table public.stores enable row level security;
alter table public.products enable row level security;
alter table public.tasks enable row level security;
alter table public.user_task_completions enable row level security;
alter table public.user_store_visits enable row level security;
alter table public.user_coin_collections enable row level security;

revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (username) on public.profiles to authenticated;
grant select on public.stores, public.products, public.tasks to anon, authenticated;
grant insert, update, delete on public.products to authenticated;
grant select on public.user_task_completions, public.user_store_visits, public.user_coin_collections to authenticated;

drop policy if exists "read own profile" on public.profiles;
create policy "read own profile" on public.profiles for select to authenticated using (id = (select auth.uid()));
drop policy if exists "edit own nickname" on public.profiles;
create policy "edit own nickname" on public.profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));
drop policy if exists "public store catalog" on public.stores;
create policy "public store catalog" on public.stores for select using (true);
drop policy if exists "public product catalog" on public.products;
create policy "public product catalog" on public.products for select using (true);
drop policy if exists "public active tasks" on public.tasks;
create policy "public active tasks" on public.tasks for select using (is_active);
drop policy if exists "store owner inserts products" on public.products;
create policy "store owner inserts products" on public.products for insert to authenticated
  with check (exists (select 1 from public.stores s where s.id = store_id and s.owner_id = (select auth.uid())));
drop policy if exists "store owner edits products" on public.products;
create policy "store owner edits products" on public.products for update to authenticated
  using (exists (select 1 from public.stores s where s.id = store_id and s.owner_id = (select auth.uid())))
  with check (exists (select 1 from public.stores s where s.id = store_id and s.owner_id = (select auth.uid())));
drop policy if exists "store owner deletes products" on public.products;
create policy "store owner deletes products" on public.products for delete to authenticated
  using (exists (select 1 from public.stores s where s.id = store_id and s.owner_id = (select auth.uid())));
drop policy if exists "read own task completions" on public.user_task_completions;
create policy "read own task completions" on public.user_task_completions for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists "read own store visits" on public.user_store_visits;
create policy "read own store visits" on public.user_store_visits for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists "read own coin collections" on public.user_coin_collections;
create policy "read own coin collections" on public.user_coin_collections for select to authenticated using (user_id = (select auth.uid()));

create or replace function public.claim_store(p_store_id text)
returns integer language plpgsql security definer set search_path = public as $$
declare v_user uuid := auth.uid(); v_owner uuid; v_claimed boolean; v_coins integer;
begin
  if v_user is null then raise exception 'Sign in required'; end if;
  select owner_id, is_claimed into v_owner, v_claimed from public.stores where id = p_store_id for update;
  if not found then raise exception 'Store not found'; end if;
  if v_claimed or v_owner is not null then raise exception 'Store already claimed'; end if;
  select coins into v_coins from public.profiles where id = v_user for update;
  if v_coins < 80 then raise exception 'Not enough coins'; end if;
  update public.profiles set coins = coins - 80, updated_at = now() where id = v_user;
  update public.stores set owner_id = v_user, is_claimed = true, claimed_at = now() where id = p_store_id;
  return v_coins - 80;
end;
$$;

create or replace function public.record_store_visit(p_store_id text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Sign in required'; end if;
  insert into public.user_store_visits (user_id, store_id) values (auth.uid(), p_store_id)
  on conflict do nothing;
end;
$$;

create or replace function public.claim_coin(p_coin_key text)
returns integer language plpgsql security definer set search_path = public as $$
declare v_user uuid := auth.uid(); v_inserted integer;
begin
  if v_user is null then raise exception 'Sign in required'; end if;
  if p_coin_key not in ('hidden-coin-1','hidden-coin-3','hidden-coin-5') then raise exception 'Unknown coin'; end if;
  insert into public.user_coin_collections (user_id, coin_key) values (v_user, p_coin_key) on conflict do nothing;
  get diagnostics v_inserted = row_count;
  if v_inserted = 0 then return 0; end if;
  update public.profiles set coins = coins + 10, updated_at = now() where id = v_user;
  return 10;
end;
$$;

create or replace function public.claim_mall_task(p_task_id text)
returns integer language plpgsql security definer set search_path = public as $$
declare v_user uuid := auth.uid(); v_reward integer; v_inserted integer;
begin
  if v_user is null then raise exception 'Sign in required'; end if;
  if p_task_id = 'telegram-channel' then raise exception 'Telegram task must be verified by the server'; end if;
  select reward_coins into v_reward from public.tasks where id = p_task_id and is_active;
  if not found then raise exception 'Task not found or inactive'; end if;
  if p_task_id = 'visit-two-stores' and (select count(*) from public.user_store_visits where user_id = v_user) < 2 then raise exception 'Visit two stores first'; end if;
  if p_task_id = 'find-hidden-coin' and not exists (select 1 from public.user_coin_collections where user_id = v_user) then raise exception 'Find a hidden coin first'; end if;
  insert into public.user_task_completions (user_id, task_id) values (v_user, p_task_id) on conflict do nothing;
  get diagnostics v_inserted = row_count;
  if v_inserted = 0 then return 0; end if;
  update public.profiles set coins = coins + v_reward, updated_at = now() where id = v_user;
  return v_reward;
end;
$$;

create or replace function public.purchase_avatar_item(p_item_id text)
returns integer language plpgsql security definer set search_path = public as $$
declare v_user uuid := auth.uid(); v_cost integer; v_items jsonb;
begin
  if v_user is null then raise exception 'Sign in required'; end if;
  v_cost := case p_item_id when 'vip-aura' then 50 when 'gold-badge' then 35 when 'neon-visor' then 70 else null end;
  if v_cost is null then raise exception 'Unknown avatar item'; end if;
  select avatar_items into v_items from public.profiles where id = v_user for update;
  if v_items @> jsonb_build_array(p_item_id) then return (select coins from public.profiles where id = v_user); end if;
  update public.profiles set coins = coins - v_cost, avatar_items = avatar_items || jsonb_build_array(p_item_id), updated_at = now()
  where id = v_user and coins >= v_cost;
  if not found then raise exception 'Not enough coins'; end if;
  return (select coins from public.profiles where id = v_user);
end;
$$;

create or replace function public.award_task_reward(p_user_id uuid, p_task_id text)
returns integer language plpgsql security definer set search_path = public as $$
declare v_reward integer; v_inserted integer;
begin
  if p_task_id <> 'telegram-channel' then raise exception 'This task is not server-verifiable'; end if;
  select reward_coins into v_reward from public.tasks where id = p_task_id and is_active;
  if not found then raise exception 'Task not found or inactive'; end if;
  insert into public.user_task_completions (user_id, task_id) values (p_user_id, p_task_id) on conflict do nothing;
  get diagnostics v_inserted = row_count;
  if v_inserted = 0 then return 0; end if;
  update public.profiles set coins = coins + v_reward, updated_at = now() where id = p_user_id;
  return v_reward;
end;
$$;

revoke all on function public.claim_store(text), public.record_store_visit(text), public.claim_coin(text), public.claim_mall_task(text), public.purchase_avatar_item(text) from public, anon;
grant execute on function public.claim_store(text), public.record_store_visit(text), public.claim_coin(text), public.claim_mall_task(text), public.purchase_avatar_item(text) to authenticated;
revoke all on function public.award_task_reward(uuid,text) from public, anon, authenticated;
grant execute on function public.award_task_reward(uuid,text) to service_role;

