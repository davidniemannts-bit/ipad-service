-- ===== Access control =====
create table public.access_sessions (
  id uuid primary key default gen_random_uuid(),
  token_hash text not null unique,
  method text not null check (method in ('standort','email')),
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
grant all on public.access_sessions to service_role;
alter table public.access_sessions enable row level security;

create table public.access_codes (
  id uuid primary key default gen_random_uuid(),
  code_hash text not null,
  expires_at timestamptz not null,
  attempts integer not null default 0,
  used_at timestamptz,
  created_at timestamptz not null default now()
);
create index on public.access_codes(created_at);
grant all on public.access_codes to service_role;
alter table public.access_codes enable row level security;

create or replace function public.is_admin() returns boolean
language sql stable set search_path = public as $$
  select coalesce(lower(auth.jwt() ->> 'email') = 'niemann.david@outlook.de', false)
$$;

create or replace function public.has_access() returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_admin() or exists (
    select 1 from public.access_sessions
    where token_hash = encode(sha256(convert_to(coalesce(nullif(current_setting('request.headers', true), '')::json ->> 'x-access-token', ''), 'UTF8')), 'hex')
      and expires_at > now()
  )
$$;

create or replace function public.is_owner() returns boolean
language sql stable set search_path = public as $$ select public.has_access() $$;
comment on function public.is_owner() is 'True for the admin account or a valid location/email access session (x-access-token header).';

-- ===== Repair orders =====
alter table public.repair_orders
  add column access_code_hash text,
  add column photo_paths text[] not null default '{}',
  add column source text not null default 'verwaltung' check (source in ('verwaltung','kunde')),
  add column contact_note text,
  add column cancelled_at timestamptz,
  add column needs_attention boolean not null default false;

create or replace function public.repair_pickup_stamp() returns trigger
language plpgsql set search_path = public as $$
begin
  if new.status = 'abgeholt' and new.picked_up_at is null then new.picked_up_at := now(); end if;
  if new.status <> 'abgeholt' then new.picked_up_at := null; end if;
  if new.status = 'storniert' and new.cancelled_at is null then new.cancelled_at := now(); end if;
  if new.status <> 'storniert' then new.cancelled_at := null; end if;
  return new;
end $$;

-- ===== Sales: number, cancel, correction, idempotency =====
alter table public.sales
  add column sale_no bigint generated always as identity (start with 1001),
  add column cancelled_at timestamptz,
  add column cancel_reason text,
  add column corrects_sale_id uuid references public.sales(id) on delete set null,
  add column client_ref uuid unique;

alter table public.deposits add column client_ref uuid unique;

drop function if exists public.record_sale(uuid, public.payment_method, timestamptz, text, jsonb);
create function public.record_sale(_customer_id uuid, _payment_method public.payment_method, _sold_at timestamptz, _notes text, _items jsonb, _client_ref uuid)
returns uuid language plpgsql security definer set search_path = public as $$
declare _sale_id uuid; _item jsonb; _p public.products%rowtype; _qty int; _price numeric; _total numeric := 0;
begin
  if not public.is_owner() then raise exception 'Keine Berechtigung'; end if;
  if _client_ref is not null then
    select id into _sale_id from public.sales where client_ref = _client_ref;
    if found then return _sale_id; end if;
  end if;
  if _items is null or jsonb_typeof(_items) <> 'array' or jsonb_array_length(_items) = 0 then
    raise exception 'Bitte mindestens ein Produkt auswählen'; end if;
  insert into public.sales(customer_id, payment_method, sold_at, notes, client_ref)
  values (_customer_id, _payment_method, coalesce(_sold_at, now()), nullif(trim(_notes), ''), _client_ref)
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

create or replace function public.cancel_sale(_sale_id uuid, _reason text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_owner() then raise exception 'Keine Berechtigung'; end if;
  update public.sales set cancelled_at = now(), cancel_reason = coalesce(nullif(trim(_reason), ''), 'Storniert')
  where id = _sale_id and cancelled_at is null;
  if not found then raise exception 'Dieser Verkauf ist bereits storniert oder existiert nicht'; end if;
  update public.products p set stock = p.stock + i.q
  from (select product_id, sum(quantity) q from public.sale_items where sale_id = _sale_id and product_id is not null group by product_id) i
  where p.id = i.product_id;
end $$;

create or replace function public.correct_sale(_sale_id uuid, _customer_id uuid, _payment_method public.payment_method, _sold_at timestamptz, _notes text, _items jsonb, _client_ref uuid)
returns uuid language plpgsql security definer set search_path = public as $$
declare _new uuid;
begin
  if not public.is_owner() then raise exception 'Keine Berechtigung'; end if;
  if _client_ref is not null then
    select id into _new from public.sales where client_ref = _client_ref;
    if found then return _new; end if;
  end if;
  perform public.cancel_sale(_sale_id, 'Korrigiert');
  _new := public.record_sale(_customer_id, _payment_method, _sold_at, _notes, _items, _client_ref);
  update public.sales set corrects_sale_id = _sale_id where id = _new;
  return _new;
end $$;

drop function if exists public.issue_deposit(uuid, uuid, numeric, text);
create function public.issue_deposit(_customer_id uuid, _product_id uuid, _amount numeric, _notes text, _client_ref uuid)
returns uuid language plpgsql security definer set search_path = public as $$
declare _id uuid; _p public.products%rowtype;
begin
  if not public.is_owner() then raise exception 'Keine Berechtigung'; end if;
  if _client_ref is not null then
    select id into _id from public.deposits where client_ref = _client_ref;
    if found then return _id; end if;
  end if;
  if _amount is null or _amount <= 0 then raise exception 'Pfandbetrag muss größer als 0 sein'; end if;
  if not exists (select 1 from public.customers where id = _customer_id) then raise exception 'Kunde nicht gefunden'; end if;
  select * into _p from public.products where id = _product_id for update;
  if not found then raise exception 'Produkt nicht gefunden'; end if;
  if not _p.active then raise exception 'Produkt "%" ist deaktiviert', _p.name; end if;
  if _p.stock < 1 then raise exception '"%" ist nicht auf Lager', _p.name; end if;
  update public.products set stock = stock - 1 where id = _p.id;
  insert into public.deposits(customer_id, product_id, product_name, amount, notes, client_ref)
  values (_customer_id, _p.id, _p.name, round(_amount, 2), nullif(trim(_notes), ''), _client_ref)
  returning id into _id;
  insert into public.deposit_movements(deposit_id, kind, amount) values (_id, 'zahlung', round(_amount, 2));
  return _id;
end $$;

-- ===== Loans with signature =====
create table public.loans (
  id uuid primary key default gen_random_uuid(),
  loan_no bigint generated always as identity (start with 1001),
  customer_id uuid not null references public.customers(id) on delete restrict,
  product_id uuid references public.products(id) on delete set null,
  product_name text not null,
  signature text not null check (signature like 'data:image/png;base64,%' and length(signature) between 200 and 600000),
  signed_at timestamptz not null default now(),
  loaned_at timestamptz not null default now(),
  due_date date,
  returned_at timestamptz,
  status public.loan_status not null default 'ausgeliehen',
  notes text,
  client_ref uuid unique,
  created_at timestamptz not null default now()
);
create index on public.loans(customer_id);
grant select on public.loans to anon, authenticated;
grant all on public.loans to service_role;
alter table public.loans enable row level security;
create policy "owner read loans" on public.loans for select to anon, authenticated using (public.is_owner());

create or replace function public.create_loan(_customer_id uuid, _product_id uuid, _due_date date, _signature text, _notes text, _client_ref uuid)
returns uuid language plpgsql security definer set search_path = public as $$
declare _id uuid; _p public.products%rowtype;
begin
  if not public.is_owner() then raise exception 'Keine Berechtigung'; end if;
  if _client_ref is not null then
    select id into _id from public.loans where client_ref = _client_ref;
    if found then return _id; end if;
  end if;
  if _signature is null or _signature not like 'data:image/png;base64,%' or length(_signature) < 200 then
    raise exception 'Ohne bestätigte Unterschrift kann die Ausleihe nicht abgeschlossen werden'; end if;
  if not exists (select 1 from public.customers where id = _customer_id) then raise exception 'Kunde nicht gefunden'; end if;
  select * into _p from public.products where id = _product_id for update;
  if not found then raise exception 'Gerät nicht gefunden'; end if;
  if not _p.active then raise exception '"%" ist deaktiviert', _p.name; end if;
  if _p.stock < 1 then raise exception '"%" ist nicht verfügbar', _p.name; end if;
  update public.products set stock = stock - 1 where id = _p.id;
  insert into public.loans(customer_id, product_id, product_name, signature, due_date, notes, client_ref)
  values (_customer_id, _p.id, _p.name, _signature, _due_date, nullif(trim(_notes), ''), _client_ref)
  returning id into _id;
  return _id;
end $$;

create or replace function public.return_loan(_loan_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare _pid uuid;
begin
  if not public.is_owner() then raise exception 'Keine Berechtigung'; end if;
  update public.loans set status = 'zurueckgegeben', returned_at = now()
  where id = _loan_id and status = 'ausgeliehen' returning product_id into _pid;
  if not found then raise exception 'Diese Ausleihe wurde bereits zurückgegeben'; end if;
  if _pid is not null then update public.products set stock = stock + 1 where id = _pid; end if;
end $$;

-- ===== Settings =====
create table public.app_settings (
  id integer primary key default 1 check (id = 1),
  company_name text not null default 'iPad Service' check (length(trim(company_name)) between 1 and 100),
  logo_url text,
  contact_email text,
  contact_phone text,
  address text,
  currency text not null default 'EUR' check (currency in ('EUR','CHF','USD','GBP')),
  notify_new_requests boolean not null default true,
  notify_cancellations boolean not null default true,
  allow_customer_requests boolean not null default true,
  allow_customer_cancel boolean not null default true,
  default_due_days integer not null default 7 check (default_due_days between 0 and 90),
  loan_default_days integer not null default 14 check (loan_default_days between 1 and 365),
  access_session_hours integer not null default 8 check (access_session_hours between 1 and 24),
  privacy_note text,
  updated_at timestamptz not null default now()
);
insert into public.app_settings(id) values (1) on conflict do nothing;
grant select on public.app_settings to anon, authenticated;
grant update on public.app_settings to authenticated;
grant all on public.app_settings to service_role;
alter table public.app_settings enable row level security;
create policy "everyone reads settings" on public.app_settings for select to anon, authenticated using (true);
create policy "admin updates settings" on public.app_settings for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- ===== Customer own data =====
create or replace function public.get_my_data() returns jsonb
language sql stable security definer set search_path = public as $$
  with me as (
    select id from public.customers
    where (auth.jwt() ->> 'email') is not null and lower(email) = lower(auth.jwt() ->> 'email')
  )
  select jsonb_build_object(
    'email', auth.jwt() ->> 'email',
    'repairs', coalesce((select jsonb_agg(jsonb_build_object('order_no', o.order_no, 'device', o.device, 'model', o.model, 'issue', o.issue,
        'status', o.status, 'price', o.price, 'created_at', o.created_at, 'due_date', o.due_date) order by o.created_at desc)
      from public.repair_orders o where o.customer_id in (select id from me)), '[]'::jsonb),
    'sales', coalesce((select jsonb_agg(jsonb_build_object('sale_no', s.sale_no, 'sold_at', s.sold_at, 'total', s.total,
        'cancelled', s.cancelled_at is not null,
        'items', (select coalesce(jsonb_agg(jsonb_build_object('name', i.product_name, 'quantity', i.quantity)), '[]'::jsonb) from public.sale_items i where i.sale_id = s.id)) order by s.sold_at desc)
      from public.sales s where s.customer_id in (select id from me)), '[]'::jsonb),
    'deposits', coalesce((select jsonb_agg(jsonb_build_object('product_name', d.product_name, 'amount', d.amount, 'status', d.status,
        'issued_at', d.issued_at, 'returned_at', d.returned_at) order by d.issued_at desc)
      from public.deposits d where d.customer_id in (select id from me)), '[]'::jsonb),
    'loans', coalesce((select jsonb_agg(jsonb_build_object('product_name', l.product_name, 'status', l.status, 'loaned_at', l.loaned_at,
        'due_date', l.due_date, 'returned_at', l.returned_at) order by l.loaned_at desc)
      from public.loans l where l.customer_id in (select id from me)), '[]'::jsonb)
  )
$$;

-- ===== Statistics (cancelled sales excluded, deposits never revenue) =====
create or replace function public.get_statistics()
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare _today date := (now() at time zone 'Europe/Berlin')::date; _r jsonb;
begin
  if not public.is_owner() then raise exception 'Keine Berechtigung'; end if;
  with ev as (
    select (s.sold_at at time zone 'Europe/Berlin')::date as d, s.total as amt, 'verkauf'::text as src from public.sales s where s.cancelled_at is null
    union all
    select (o.picked_up_at at time zone 'Europe/Berlin')::date, o.price, 'reparatur' from public.repair_orders o
    where o.status = 'abgeholt' and o.picked_up_at is not null
  )
  select jsonb_build_object(
    'kpis', jsonb_build_object(
      'customers', (select count(*) from public.customers),
      'open_orders', (select count(*) from public.repair_orders where status in ('neu','in_bearbeitung','wartet_teile')),
      'done_orders', (select count(*) from public.repair_orders where status in ('fertig','abgeholt')),
      'cancelled_orders', (select count(*) from public.repair_orders where status = 'storniert'),
      'repairs_total', (select count(*) from public.repair_orders where status <> 'storniert'),
      'sales_count', (select count(*) from public.sales where cancelled_at is null),
      'revenue_today', (select coalesce(sum(amt),0) from ev where d = _today),
      'revenue_week', (select coalesce(sum(amt),0) from ev where date_trunc('week', d) = date_trunc('week', _today)),
      'revenue_month', (select coalesce(sum(amt),0) from ev where date_trunc('month', d) = date_trunc('month', _today)),
      'revenue_year', (select coalesce(sum(amt),0) from ev where date_trunc('year', d) = date_trunc('year', _today)),
      'revenue_total', (select coalesce(sum(amt),0) from ev),
      'deposit_held', (select coalesce(sum(amount),0) from public.deposits where status in ('aktiv','zurueckgegeben')),
      'deposit_open_returns', (select count(*) from public.deposits where status = 'aktiv'),
      'active_loans', (select count(*) from public.loans where status = 'ausgeliehen'),
      'overdue_loans', (select count(*) from public.loans where status = 'ausgeliehen' and due_date < _today),
      'attention', (select count(*) from public.repair_orders where needs_attention)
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
        select i.product_name, sum(i.quantity) q, sum(i.total) rev from public.sale_items i join public.sales s on s.id = i.sale_id
        where s.cancelled_at is null group by i.product_name order by sum(i.quantity) desc limit 8) t),
    'payments', (select coalesce(jsonb_agg(jsonb_build_object('method', payment_method, 'count', c, 'total', t)), '[]'::jsonb) from (
        select payment_method, count(*) c, sum(total) t from public.sales where cancelled_at is null group by payment_method) t),
    'sales_summary', jsonb_build_object(
        'count', (select count(*) from public.sales where cancelled_at is null),
        'cancelled', (select count(*) from public.sales where cancelled_at is not null),
        'items', (select coalesce(sum(i.quantity),0) from public.sale_items i join public.sales s on s.id = i.sale_id where s.cancelled_at is null),
        'avg', (select coalesce(round(avg(total),2),0) from public.sales where cancelled_at is null)),
    'repairs', jsonb_build_object(
        'by_status', (select coalesce(jsonb_agg(jsonb_build_object('status', status, 'count', c)), '[]'::jsonb) from (
            select status, count(*) c from public.repair_orders group by status) t),
        'total', (select count(*) from public.repair_orders where status <> 'storniert'),
        'revenue', (select coalesce(sum(price),0) from public.repair_orders where status = 'abgeholt'),
        'avg_price', (select coalesce(round(avg(price),2),0) from public.repair_orders where status <> 'storniert')),
    'deposits', jsonb_build_object(
        'active', (select count(*) from public.deposits where status = 'aktiv'),
        'returned', (select count(*) from public.deposits where status = 'zurueckgegeben'),
        'closed', (select count(*) from public.deposits where status = 'abgeschlossen'),
        'held', (select coalesce(sum(amount),0) from public.deposits where status in ('aktiv','zurueckgegeben')),
        'paid_in', (select coalesce(sum(amount),0) from public.deposit_movements where kind = 'zahlung'),
        'refunded', (select coalesce(sum(amount),0) from public.deposit_movements where kind = 'erstattung')),
    'loans', jsonb_build_object(
        'active', (select count(*) from public.loans where status = 'ausgeliehen'),
        'overdue', (select count(*) from public.loans where status = 'ausgeliehen' and due_date < _today),
        'returned', (select count(*) from public.loans where status = 'zurueckgegeben'))
  ) into _r;
  return _r;
end $$;

-- ===== Function privileges =====
revoke execute on function public.get_my_data() from public, anon;
grant execute on function public.get_my_data() to authenticated;
grant execute on function public.record_sale(uuid, public.payment_method, timestamptz, text, jsonb, uuid) to anon, authenticated;
grant execute on function public.cancel_sale(uuid, text) to anon, authenticated;
grant execute on function public.correct_sale(uuid, uuid, public.payment_method, timestamptz, text, jsonb, uuid) to anon, authenticated;
grant execute on function public.issue_deposit(uuid, uuid, numeric, text, uuid) to anon, authenticated;
grant execute on function public.create_loan(uuid, uuid, date, text, text, uuid) to anon, authenticated;
grant execute on function public.return_loan(uuid) to anon, authenticated;