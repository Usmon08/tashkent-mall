-- Supabase / PostgreSQL starter schema. Apply through Supabase SQL editor.
create extension if not exists pgcrypto;

create table public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique,
  display_name text not null default 'Mehmon',
  avatar_url text,
  coins integer not null default 0 check (coins >= 0),
  created_at timestamptz not null default now()
);

create table public.stores (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  category text not null,
  floor smallint not null check (floor between 1 and 5),
  slot smallint not null check (slot between 1 and 12),
  owner_id uuid references public.users(id) on delete set null,
  status text not null default 'available' check (status in ('available','leased','closed')),
  lease_price integer not null default 0 check (lease_price >= 0),
  created_at timestamptz not null default now(),
  unique (floor, slot)
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  name text not null,
  description text not null default '',
  image_url text,
  price numeric(12,2) not null check (price >= 0),
  currency text not null default 'UZS',
  purchase_url text,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  task_type text not null check (task_type in ('channel_subscription','find_coin','visit_store')),
  reward_coins integer not null check (reward_coins > 0),
  channel_id text,
  is_active boolean not null default true,
  starts_at timestamptz,
  ends_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.user_tasks (
  user_id uuid not null references public.users(id) on delete cascade,
  task_id uuid not null references public.tasks(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending','completed')),
  completed_at timestamptz,
  primary key (user_id, task_id)
);

create table public.coin_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  amount integer not null check (amount <> 0),
  reason text not null,
  reference_id uuid,
  created_at timestamptz not null default now()
);

create index products_store_active_idx on public.products(store_id) where is_active;
create index stores_floor_status_idx on public.stores(floor, status);
create index coin_transactions_user_created_idx on public.coin_transactions(user_id, created_at desc);

alter table public.users enable row level security;
alter table public.stores enable row level security;
alter table public.products enable row level security;
alter table public.tasks enable row level security;
alter table public.user_tasks enable row level security;
alter table public.coin_transactions enable row level security;

-- Public catalog reads; writes should be mediated by authenticated owner policies / server functions.
create policy "Anyone can read active stores" on public.stores for select using (status <> 'closed');
create policy "Anyone can read active products" on public.products for select using (is_active);
create policy "Anyone can read active tasks" on public.tasks for select using (is_active);
create policy "Users read own profile" on public.users for select using (auth.uid() = id);
create policy "Users read own tasks" on public.user_tasks for select using (auth.uid() = user_id);
create policy "Users read own coin history" on public.coin_transactions for select using (auth.uid() = user_id);
