-- Final RLS hardening for the three remaining scanner findings.
-- All operational records are admin-only through direct table access.
-- Customer self-service remains available only through get_my_data(), which
-- filters by the authenticated JWT email.
begin;

-- Make the common authorization predicate unambiguously admin-only.
create or replace function public.is_owner()
returns boolean
language sql
stable
set search_path = public
as $$
  select public.is_admin()
$$;

comment on function public.is_owner() is
  'Admin-only authorization predicate. Customer data is accessed only through scoped customer RPCs.';

-- Remove every legacy policy (including permissive policies left by the
-- open-access migration) and replace them with explicit admin-only policies.
do $$
declare
  t text;
  p record;
begin
  foreach t in array array[
    'customers','products','repair_orders','sales','sale_items',
    'deposits','deposit_movements','loans'
  ] loop
    for p in
      select policyname
      from pg_policies
      where schemaname = 'public' and tablename = t
    loop
      execute format('drop policy %I on public.%I', p.policyname, t);
    end loop;
    execute format('alter table public.%I enable row level security', t);
    execute format(
      'create policy %I on public.%I for all to authenticated using (public.is_admin()) with check (public.is_admin())',
      t || '_admin_only',
      t
    );
  end loop;
end $$;

-- No anonymous direct access to operational data.
revoke all privileges on table
  public.customers, public.products, public.repair_orders, public.sales,
  public.sale_items, public.deposits, public.deposit_movements, public.loans
from anon;

-- Authenticated sessions may reach these tables only when the JWT is the
-- configured admin account; RLS above rejects every other signed-in user.
grant select, insert, update, delete on table
  public.customers, public.products, public.repair_orders
to authenticated;
grant select on table
  public.sales, public.sale_items, public.deposits,
  public.deposit_movements, public.loans
to authenticated;

-- The repair price is part of revenue reporting. Add a second server-side
-- guard so a non-admin cannot change it even if a permissive policy is added
-- accidentally in a later migration.
create or replace function public.guard_repair_price_change()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  if new.price is distinct from old.price and not public.is_admin() then
    raise exception 'Nur die Verwaltung darf Reparaturpreise ändern'
      using errcode = '42501';
  end if;
  return new;
end
$$;

drop trigger if exists repair_price_admin_guard on public.repair_orders;
create trigger repair_price_admin_guard
before update of price on public.repair_orders
for each row execute function public.guard_repair_price_change();

-- Remove the broad settings policy and keep only the safe allow-list view.
do $$
declare p record;
begin
  for p in
    select policyname from pg_policies
    where schemaname = 'public' and tablename = 'app_settings'
  loop
    execute format('drop policy %I on public.app_settings', p.policyname);
  end loop;
end $$;

alter table public.app_settings enable row level security;
revoke all privileges on table public.app_settings from anon, authenticated;
grant select on table public.public_app_settings to anon, authenticated;
grant update on table public.app_settings to authenticated;

create policy app_settings_admin_update
on public.app_settings
for update to authenticated
using (public.is_admin())
with check (public.is_admin());

-- Reassert the RPC allow-list after revoking legacy PUBLIC/anon execution.
revoke execute on all functions in schema public from public, anon;
grant execute on function public.is_admin() to authenticated;
grant execute on function public.is_owner() to authenticated;
grant execute on function public.has_access() to authenticated;
grant execute on function public.get_my_data() to authenticated;
grant execute on function public.get_statistics() to authenticated;
grant execute on function public.record_sale(uuid, public.payment_method, timestamptz, text, jsonb, uuid) to authenticated;
grant execute on function public.cancel_sale(uuid, text) to authenticated;
grant execute on function public.correct_sale(uuid, uuid, public.payment_method, timestamptz, text, jsonb, uuid) to authenticated;
grant execute on function public.issue_deposit(uuid, uuid, numeric, text, uuid) to authenticated;
grant execute on function public.refund_deposit(uuid) to authenticated;
grant execute on function public.return_deposit(uuid) to authenticated;
grant execute on function public.create_loan(uuid, uuid, date, text, text, uuid) to authenticated;
grant execute on function public.return_loan(uuid) to authenticated;

commit;
