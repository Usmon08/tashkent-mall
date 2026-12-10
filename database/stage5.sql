-- Stage 5: metrics and once-per-day reward. Admin authorization comes only from app_metadata.
create table if not exists public.user_daily_rewards (
  user_id uuid not null references public.profiles(id) on delete cascade,
  reward_day date not null default (now() at time zone 'utc')::date,
  claimed_at timestamptz not null default now(),
  primary key (user_id, reward_day)
);
alter table public.user_daily_rewards enable row level security;
revoke all on public.user_daily_rewards from anon, authenticated;

create table if not exists public.store_analytics_events (
  id bigint generated always as identity primary key,
  store_id text not null references public.stores(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  user_id uuid references public.profiles(id) on delete set null,
  event_type text not null check (event_type in ('store_visit','product_click','order_click')),
  created_at timestamptz not null default now()
);
create index if not exists store_analytics_store_event_date_idx on public.store_analytics_events(store_id,event_type,created_at desc);
create index if not exists store_analytics_product_event_date_idx on public.store_analytics_events(product_id,event_type,created_at desc);
alter table public.store_analytics_events enable row level security;
revoke all on public.store_analytics_events from anon, authenticated;

create or replace function public.claim_daily_reward()
returns integer language plpgsql security definer set search_path = public as $$
declare v_user uuid := auth.uid(); v_rows integer;
begin
  if v_user is null then raise exception 'Sign in required'; end if;
  insert into public.user_daily_rewards(user_id,reward_day) values (v_user,(now() at time zone 'utc')::date) on conflict do nothing;
  get diagnostics v_rows = row_count;
  if v_rows = 0 then return 0; end if;
  update public.profiles set coins=coins+10,updated_at=now() where id=v_user;
  return 10;
end;
$$;
revoke all on function public.claim_daily_reward() from public,anon;
grant execute on function public.claim_daily_reward() to authenticated;

create or replace function public.track_store_event(p_store_id text,p_event_type text,p_product_id uuid default null)
returns void language plpgsql security definer set search_path = public as $$
declare v_user uuid := auth.uid();
begin
  if v_user is null then raise exception 'Sign in required'; end if;
  if p_event_type not in ('store_visit','product_click','order_click') then raise exception 'Invalid analytics event'; end if;
  if not exists(select 1 from public.stores where id=p_store_id) then raise exception 'Store not found'; end if;
  if p_product_id is not null and not exists(select 1 from public.products where id=p_product_id and store_id=p_store_id) then raise exception 'Product does not belong to store'; end if;
  insert into public.store_analytics_events(store_id,product_id,user_id,event_type) values(p_store_id,p_product_id,v_user,p_event_type);
end;
$$;
revoke all on function public.track_store_event(text,text,uuid) from public,anon;
grant execute on function public.track_store_event(text,text,uuid) to authenticated;

create or replace function public.get_my_store_analytics(p_store_id text)
returns table(store_visits bigint,product_clicks bigint,order_clicks bigint,product_id uuid,product_title text,clicks bigint)
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or not exists(select 1 from public.stores where id=p_store_id and owner_id=auth.uid()) then raise exception 'Store owner only'; end if;
  return query
    with totals as (select count(*) filter(where event_type='store_visit')::bigint visits,count(*) filter(where event_type='product_click')::bigint clicks,count(*) filter(where event_type='order_click')::bigint orders from public.store_analytics_events where store_id=p_store_id),
    product_totals as (select e.product_id,p.title,count(*)::bigint n from public.store_analytics_events e join public.products p on p.id=e.product_id where e.store_id=p_store_id and e.event_type in ('product_click','order_click') group by e.product_id,p.title)
    select totals.visits,totals.clicks,totals.orders,product_totals.product_id,product_totals.title,coalesce(product_totals.n,0) from totals left join product_totals on true order by product_totals.n desc nulls last;
end;
$$;
revoke all on function public.get_my_store_analytics(text) from public,anon;
grant execute on function public.get_my_store_analytics(text) to authenticated;

drop policy if exists "store owners read own analytics" on public.store_analytics_events;
create policy "store owners read own analytics" on public.store_analytics_events for select to authenticated
  using (exists(select 1 from public.stores s where s.id=store_id and s.owner_id=(select auth.uid())));
drop policy if exists "mall admins read store catalog" on public.stores;
create policy "mall admins read store catalog" on public.stores for select to authenticated
  using ((auth.jwt()->'app_metadata'->>'mall_admin')='true');
drop policy if exists "mall admins read analytics" on public.store_analytics_events;
create policy "mall admins read analytics" on public.store_analytics_events for select to authenticated
  using ((auth.jwt()->'app_metadata'->>'mall_admin')='true');

notify pgrst,'reload schema';

