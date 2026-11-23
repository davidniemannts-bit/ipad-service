create or replace function public.is_owner() returns boolean
language sql stable set search_path = public as $$
  select coalesce(lower(auth.jwt() ->> 'email') = 'niemann.david@outlook.de', false)
$$;

create type public.product_type as enum ('verkauf','pfand','leih');
create type public.repair_status as enum ('neu','in_bearbeitung','wartet_teile','fertig','abgeholt');
create type public.deposit_status as enum ('aktiv','zurueckgegeben','abgeschlossen');
create type public.payment_method as enum ('bar','karte','ueberweisung','sonstige');

create table public.customers (
  id uuid primary key default gen_random_uuid(),
  first_name text not null check (length(trim(first_name)) between 1 and 100),
  last_name text not null check (length(trim(last_name)) between 1 and 100),
  phone text,
  email text,
  address text,
  created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.customers to authenticated;
grant all on public.customers to service_role;
alter table public.customers enable row level security;
create policy "owner all customers" on public.customers for all to authenticated using (public.is_owner()) with check (public.is_owner());

create table public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 1 and 150),
  description text,
  category text,
  price numeric(10,2) not null default 0 check (price >= 0),
  deposit_amount numeric(10,2) not null default 0 check (deposit_amount >= 0),
  stock integer not null default 0 check (stock >= 0),
  image_url text,
  product_type public.product_type not null default 'verkauf',
  active boolean not null default true,
  created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.products to authenticated;
grant all on public.products to service_role;
alter table public.products enable row level security;
create policy "owner all products" on public.products for all to authenticated using (public.is_owner()) with check (public.is_owner());

create table public.repair_orders (
  id uuid primary key default gen_random_uuid(),
  order_no bigint generated always as identity (start with 1001),
  customer_id uuid not null references public.customers(id) on delete restrict,
  device text not null,
  model text,
  issue text not null check (length(trim(issue)) >= 1),
  price numeric(10,2) not null default 0 check (price >= 0),
  status public.repair_status not null default 'neu',
  created_at timestamptz not null default now(),
  due_date date,
  notes text,
  picked_up_at timestamptz
);
create index on public.repair_orders(customer_id);
grant select, insert, update, delete on public.repair_orders to authenticated;
grant all on public.repair_orders to service_role;
alter table public.repair_orders enable row level security;
create policy "owner all repairs" on public.repair_orders for all to authenticated using (public.is_owner()) with check (public.is_owner());

create or replace function public.repair_pickup_stamp() returns trigger
language plpgsql set search_path = public as $$
begin
  if new.status = 'abgeholt' and new.picked_up_at is null then new.picked_up_at := now(); end if;
  if new.status <> 'abgeholt' then new.picked_up_at := null; end if;
  return new;
end $$;
create trigger repair_pickup_stamp before insert or update on public.repair_orders
for each row execute function public.repair_pickup_stamp();

create table public.sales (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid references public.customers(id) on delete set null,
  payment_method public.payment_method not null,
  sold_at timestamptz not null default now(),
  total numeric(10,2) not null default 0,
  notes text,
  created_at timestamptz not null default now()
);
create index on public.sales(customer_id);
create index on public.sales(sold_at);
grant select on public.sales to authenticated;
grant all on public.sales to service_role;
alter table public.sales enable row level security;
create policy "owner read sales" on public.sales for select to authenticated using (public.is_owner());

create table public.sale_items (
  id uuid primary key default gen_random_uuid(),
  sale_id uuid not null references public.sales(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  product_name text not null,
  quantity integer not null check (quantity > 0),
  unit_price numeric(10,2) not null check (unit_price >= 0),
  total numeric(10,2) generated always as (quantity * unit_price) stored
);
create index on public.sale_items(sale_id);
create index on public.sale_items(product_id);
grant select on public.sale_items to authenticated;
grant all on public.sale_items to service_role;
alter table public.sale_items enable row level security;
create policy "owner read sale items" on public.sale_items for select to authenticated using (public.is_owner());

create table public.deposits (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers(id) on delete restrict,
  product_id uuid references public.products(id) on delete set null,
  product_name text not null,
  amount numeric(10,2) not null check (amount > 0),
  status public.deposit_status not null default 'aktiv',
  issued_at timestamptz not null default now(),
  returned_at timestamptz,
  refunded_at timestamptz,
  notes text
);
create index on public.deposits(customer_id);
grant select on public.deposits to authenticated;
grant all on public.deposits to service_role;
alter table public.deposits enable row level security;
create policy "owner read deposits" on public.deposits for select to authenticated using (public.is_owner());

create table public.deposit_movements (
  id uuid primary key default gen_random_uuid(),
  deposit_id uuid not null references public.deposits(id) on delete cascade,
  kind text not null check (kind in ('zahlung','erstattung')),
  amount numeric(10,2) not null check (amount > 0),
  created_at timestamptz not null default now(),
  unique (deposit_id, kind)
);
grant select on public.deposit_movements to authenticated;
grant all on public.deposit_movements to service_role;
alter table public.deposit_movements enable row level security;
create policy "owner read deposit movements" on public.deposit_movements for select to authenticated using (public.is_owner());

create or replace function public.record_sale(_customer_id uuid, _payment_method public.payment_method, _sold_at timestamptz, _notes text, _items jsonb)
returns uuid language plpgsql security definer set search_path = public as $$
declare _sale_id uuid; _item jsonb; _p public.products%rowtype; _qty int; _price numeric; _total numeric := 0;
begin
  if not public.is_owner() then raise exception 'Keine Berechtigung'; end if;
  if _items is null or jsonb_typeof(_items) <> 'array' or jsonb_array_length(_items) = 0 then
    raise exception 'Bitte mindestens ein Produkt auswählen'; end if;
  insert into public.sales(customer_id, payment_method, sold_at, notes)
  values (_customer_id, _payment_method, coalesce(_sold_at, now()), nullif(trim(_notes), ''))
  returning id into _sale_id;
  for _item in select * from jsonb_array_elements(_items) loop
    _qty := (_item->>'quantity')::int;
    _price := (_item->>'unit_price')::numeric;
    if _qty is null or _qty < 1 then raise exception 'Ungültige Menge'; end if;
    if _price is null or _price < 0 then raise exception 'Ungültiger Einzelpreis'; end if;
    select * into _p from public.products where id = (_item->>'product_id')::uuid for update;
    if not found then raise exception 'Produkt nicht gefunden'; end if;
    if not _p.active then raise exception 'Produkt "%" ist deaktiviert', _p.name; end if;
    if _p.stock < _qty then raise exception 'Nicht genug Lagerbestand für "%" (verfügbar: %)', _p.name, _p.stock; end if;
    update public.products set stock = stock - _qty where id = _p.id;
    insert into public.sale_items(sale_id, product_id, product_name, quantity, unit_price)
    values (_sale_id, _p.id, _p.name, _qty, round(_price, 2));
    _total := _total + _qty * round(_price, 2);
  end loop;
  update public.sales set total = _total where id = _sale_id;
  return _sale_id;
end $$;

create or replace function public.issue_deposit(_customer_id uuid, _product_id uuid, _amount numeric, _notes text)
returns uuid language plpgsql security definer set search_path = public as $$
declare _id uuid; _p public.products%rowtype;
begin
  if not public.is_owner() then raise exception 'Keine Berechtigung'; end if;
  if _amount is null or _amount <= 0 then raise exception 'Pfandbetrag muss größer als 0 sein'; end if;
  if not exists (select 1 from public.customers where id = _customer_id) then raise exception 'Kunde nicht gefunden'; end if;
  select * into _p from public.products where id = _product_id for update;
  if not found then raise exception 'Produkt nicht gefunden'; end if;
  if not _p.active then raise exception 'Produkt "%" ist deaktiviert', _p.name; end if;
  if _p.stock < 1 then raise exception '"%" ist nicht auf Lager', _p.name; end if;
  update public.products set stock = stock - 1 where id = _p.id;
  insert into public.deposits(customer_id, product_id, product_name, amount, notes)
  values (_customer_id, _p.id, _p.name, round(_amount, 2), nullif(trim(_notes), ''))
  returning id into _id;
  insert into public.deposit_movements(deposit_id, kind, amount) values (_id, 'zahlung', round(_amount, 2));
  return _id;
end $$;

create or replace function public.return_deposit(_deposit_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare _pid uuid;
begin
  if not public.is_owner() then raise exception 'Keine Berechtigung'; end if;
  update public.deposits set status = 'zurueckgegeben', returned_at = now()
  where id = _deposit_id and status = 'aktiv' returning product_id into _pid;
  if not found then raise exception 'Dieser Pfandvorgang ist nicht mehr aktiv'; end if;
  if _pid is not null then update public.products set stock = stock + 1 where id = _pid; end if;
end $$;

create or replace function public.refund_deposit(_deposit_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare _d public.deposits%rowtype;
begin
  if not public.is_owner() then raise exception 'Keine Berechtigung'; end if;
  select * into _d from public.deposits where id = _deposit_id for update;
  if not found then raise exception 'Pfandvorgang nicht gefunden'; end if;
  if _d.status = 'abgeschlossen' then raise exception 'Das Pfand wurde bereits erstattet'; end if;
  if _d.status = 'aktiv' and _d.product_id is not null then
    update public.products set stock = stock + 1 where id = _d.product_id;
  end if;
  update public.deposits set status = 'abgeschlossen', returned_at = coalesce(returned_at, now()), refunded_at = now()
  where id = _deposit_id;
  insert into public.deposit_movements(deposit_id, kind, amount) values (_deposit_id, 'erstattung', _d.amount);
end $$;

create or replace function public.get_statistics()
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare _today date := (now() at time zone 'Europe/Berlin')::date; _r jsonb;
begin
  if not public.is_owner() then raise exception 'Keine Berechtigung'; end if;
  with ev as (
    select (s.sold_at at time zone 'Europe/Berlin')::date as d, s.total as amt, 'verkauf'::text as src from public.sales s
    union all
    select (o.picked_up_at at time zone 'Europe/Berlin')::date, o.price, 'reparatur' from public.repair_orders o
    where o.status = 'abgeholt' and o.picked_up_at is not null
  )
  select jsonb_build_object(
    'kpis', jsonb_build_object(
      'customers', (select count(*) from public.customers),
      'open_orders', (select count(*) from public.repair_orders where status in ('neu','in_bearbeitung','wartet_teile')),
      'done_orders', (select count(*) from public.repair_orders where status in ('fertig','abgeholt')),
      'sales_count', (select count(*) from public.sales),
      'revenue_today', (select coalesce(sum(amt),0) from ev where d = _today),
      'revenue_month', (select coalesce(sum(amt),0) from ev where date_trunc('month', d) = date_trunc('month', _today)),
      'revenue_total', (select coalesce(sum(amt),0) from ev),
      'deposit_held', (select coalesce(sum(amount),0) from public.deposits where status in ('aktiv','zurueckgegeben')),
      'deposit_open_returns', (select count(*) from public.deposits where status = 'aktiv')
    ),
    'daily', (select jsonb_agg(jsonb_build_object('label', to_char(g, 'DD.MM.'),
        'verkauf', (select coalesce(sum(amt),0) from ev where d = g::date and src = 'verkauf'),
        'reparatur', (select coalesce(sum(amt),0) from ev where d = g::date and src = 'reparatur')) order by g)
      from generate_series(_today - 29, _today, interval '1 day') g),
    'weekly', (select jsonb_agg(jsonb_build_object('label', 'KW ' || to_char(g, 'IW'),
        'verkauf', (select coalesce(sum(amt),0) from ev where date_trunc('week', d) = g and src = 'verkauf'),
        'reparatur', (select coalesce(sum(amt),0) from ev where date_trunc('week', d) = g and src = 'reparatur')) order by g)
      from generate_series(date_trunc('week', _today) - interval '11 weeks', date_trunc('week', _today), interval '1 week') g),
    'monthly', (select jsonb_agg(jsonb_build_object('label', to_char(g, 'MM/YY'),
        'verkauf', (select coalesce(sum(amt),0) from ev where date_trunc('month', d) = g and src = 'verkauf'),
        'reparatur', (select coalesce(sum(amt),0) from ev where date_trunc('month', d) = g and src = 'reparatur')) order by g)
      from generate_series(date_trunc('month', _today) - interval '11 months', date_trunc('month', _today), interval '1 month') g),
    'yearly', (select coalesce(jsonb_agg(jsonb_build_object('label', y::text, 'verkauf', v, 'reparatur', r) order by y), '[]'::jsonb) from (
        select extract(year from d)::int y,
          coalesce(sum(amt) filter (where src = 'verkauf'),0) v,
          coalesce(sum(amt) filter (where src = 'reparatur'),0) r
        from ev group by 1) t),
    'top_products', (select coalesce(jsonb_agg(jsonb_build_object('name', product_name, 'quantity', q, 'revenue', rev) order by q desc), '[]'::jsonb) from (
        select product_name, sum(quantity) q, sum(total) rev from public.sale_items group by product_name order by sum(quantity) desc limit 8) t),
    'payments', (select coalesce(jsonb_agg(jsonb_build_object('method', payment_method, 'count', c, 'total', t)), '[]'::jsonb) from (
        select payment_method, count(*) c, sum(total) t from public.sales group by payment_method) t),
    'sales_summary', jsonb_build_object(
        'count', (select count(*) from public.sales),
        'items', (select coalesce(sum(quantity),0) from public.sale_items),
        'avg', (select coalesce(round(avg(total),2),0) from public.sales)),
    'repairs', jsonb_build_object(
        'by_status', (select coalesce(jsonb_agg(jsonb_build_object('status', status, 'count', c)), '[]'::jsonb) from (
            select status, count(*) c from public.repair_orders group by status) t),
        'total', (select count(*) from public.repair_orders),
        'revenue', (select coalesce(sum(price),0) from public.repair_orders where status = 'abgeholt'),
        'avg_price', (select coalesce(round(avg(price),2),0) from public.repair_orders)),
    'deposits', jsonb_build_object(
        'active', (select count(*) from public.deposits where status = 'aktiv'),
        'returned', (select count(*) from public.deposits where status = 'zurueckgegeben'),
        'closed', (select count(*) from public.deposits where status = 'abgeschlossen'),
        'held', (select coalesce(sum(amount),0) from public.deposits where status in ('aktiv','zurueckgegeben')),
        'paid_in', (select coalesce(sum(amount),0) from public.deposit_movements where kind = 'zahlung'),
        'refunded', (select coalesce(sum(amount),0) from public.deposit_movements where kind = 'erstattung'))
  ) into _r;
  return _r;
end $$;

revoke execute on function public.record_sale(uuid, public.payment_method, timestamptz, text, jsonb) from public, anon;
revoke execute on function public.issue_deposit(uuid, uuid, numeric, text) from public, anon;
revoke execute on function public.return_deposit(uuid) from public, anon;
revoke execute on function public.refund_deposit(uuid) from public, anon;
revoke execute on function public.get_statistics() from public, anon;
grant execute on function public.record_sale(uuid, public.payment_method, timestamptz, text, jsonb) to authenticated;
grant execute on function public.issue_deposit(uuid, uuid, numeric, text) to authenticated;
grant execute on function public.return_deposit(uuid) to authenticated;
grant execute on function public.refund_deposit(uuid) to authenticated;
grant execute on function public.get_statistics() to authenticated;

create policy "owner read product images" on storage.objects for select to authenticated
  using (bucket_id = 'product-images' and public.is_owner());
create policy "owner upload product images" on storage.objects for insert to authenticated
  with check (bucket_id = 'product-images' and public.is_owner());
create policy "owner update product images" on storage.objects for update to authenticated
  using (bucket_id = 'product-images' and public.is_owner());
create policy "owner delete product images" on storage.objects for delete to authenticated
  using (bucket_id = 'product-images' and public.is_owner());