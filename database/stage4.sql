-- ORBIT Virtual Mall stage 4: storefront branding, payment intents and realtime rooms.
-- Safe to run repeatedly. Coin ownership remains enforced by the stage-3 RPCs.

alter table public.stores
  add column if not exists banner_color text not null default '#70d8c5',
  add column if not exists description text not null default '',
  add column if not exists social_link text not null default '',
  add column if not exists contact_link text not null default '',
  add column if not exists listing_status text not null default 'sale',
  add column if not exists listing_price numeric(12,2),
  add column if not exists listing_currency text not null default 'COIN';

alter table public.stores drop constraint if exists stores_listing_status_check;
alter table public.stores add constraint stores_listing_status_check
  check (listing_status in ('sale','rent','unlisted'));
alter table public.stores drop constraint if exists stores_listing_currency_check;
alter table public.stores add constraint stores_listing_currency_check
  check (listing_currency in ('UZS','COIN'));
alter table public.stores drop constraint if exists stores_banner_color_check;
alter table public.stores add constraint stores_banner_color_check
  check (banner_color ~ '^#[0-9A-Fa-f]{6}$');

alter table public.products
  add column if not exists gallery_urls text[] not null default '{}',
  add column if not exists discount_percent smallint not null default 0;
alter table public.products drop constraint if exists products_discount_percent_check;
alter table public.products add constraint products_discount_percent_check
  check (discount_percent between 0 and 90);

grant update (banner_color, description, social_link, contact_link, listing_status, listing_price, listing_currency)
  on public.stores to authenticated;
drop policy if exists "owners manage storefront branding" on public.stores;
create policy "owners manage storefront branding" on public.stores
  for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

grant insert, update (store_id, title, price, currency, description, image_url, order_link, gallery_urls, discount_percent), delete
  on public.products to authenticated;

create table if not exists public.payment_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  purchase_type text not null check (purchase_type in ('store','product','other')),
  target_id text not null,
  amount numeric(12,2) not null check (amount > 0),
  currency text not null check (currency in ('UZS','COIN','STARS')),
  provider text not null default 'manual' check (provider in ('manual','click','payme','telegram_stars')),
  status text not null default 'pending' check (status in ('pending','paid','active','cancelled','rejected')),
  contact text not null default '',
  provider_reference text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists payment_requests_user_created_idx on public.payment_requests(user_id, created_at desc);
create index if not exists payment_requests_pending_idx on public.payment_requests(created_at desc) where status = 'pending';
create index if not exists stores_owner_id_idx on public.stores(owner_id);
create index if not exists user_store_visits_store_id_idx on public.user_store_visits(store_id);
create index if not exists user_task_completions_task_id_idx on public.user_task_completions(task_id);
alter table public.payment_requests enable row level security;
revoke all on public.payment_requests from anon, authenticated;
grant select on public.payment_requests to authenticated;
drop policy if exists "users read own payment requests" on public.payment_requests;
create policy "users read own payment requests" on public.payment_requests
  for select to authenticated using (user_id = (select auth.uid()));

create or replace function public.create_payment_request(
  p_purchase_type text, p_target_id text, p_amount numeric, p_currency text,
  p_provider text default 'manual', p_contact text default ''
) returns uuid
language plpgsql security definer set search_path = public as $$
declare v_user uuid := auth.uid(); v_id uuid;
begin
  if v_user is null then raise exception 'Sign in required'; end if;
  if p_purchase_type not in ('store','product','other') then raise exception 'Invalid purchase type'; end if;
  if p_provider not in ('manual','click','payme','telegram_stars') then raise exception 'Invalid provider'; end if;
  if p_currency not in ('UZS','COIN','STARS') or p_amount <= 0 or p_amount > 1000000000 then raise exception 'Invalid amount'; end if;
  insert into public.payment_requests(user_id, purchase_type, target_id, amount, currency, provider, contact)
  values (v_user, p_purchase_type, left(p_target_id, 120), p_amount, p_currency, p_provider, left(p_contact, 200))
  returning id into v_id;
  return v_id;
end;
$$;
revoke all on function public.create_payment_request(text,text,numeric,text,text,text) from public, anon;
grant execute on function public.create_payment_request(text,text,numeric,text,text,text) to authenticated;

create or replace function public.admin_set_payment_status(p_request_id uuid, p_status text, p_reference text default null)
returns void language plpgsql security definer set search_path = public as $$
declare v_old text;
begin
  if p_status not in ('paid','active','cancelled','rejected') then raise exception 'Invalid payment status'; end if;
  select status into v_old from public.payment_requests where id = p_request_id for update;
  if not found then raise exception 'Payment request not found'; end if;
  if not ((v_old = 'pending' and p_status in ('paid','cancelled','rejected')) or (v_old = 'paid' and p_status = 'active')) then
    raise exception 'Invalid payment status transition: % -> %', v_old, p_status;
  end if;
  update public.payment_requests set status = p_status, provider_reference = left(p_reference, 200), updated_at = now() where id = p_request_id;
end;
$$;
revoke all on function public.admin_set_payment_status(uuid,text,text) from public, anon, authenticated;
grant execute on function public.admin_set_payment_status(uuid,text,text) to service_role;

-- Private floor topics: only authenticated sessions may exchange presence/position packets,
-- and only on one of the five known mall floor topics.
drop policy if exists "mall floor realtime read" on realtime.messages;
create policy "mall floor realtime read" on realtime.messages
  for select to authenticated
  using ((select realtime.topic()) ~ '^mall-floor-[1-5]$' and extension in ('presence','broadcast'));
drop policy if exists "mall floor realtime write" on realtime.messages;
create policy "mall floor realtime write" on realtime.messages
  for insert to authenticated
  with check ((select realtime.topic()) ~ '^mall-floor-[1-5]$' and extension in ('presence','broadcast'));

notify pgrst, 'reload schema';

