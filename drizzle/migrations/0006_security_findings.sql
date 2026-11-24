-- Resolve the two critical security findings reported by the app scanner.
begin;

-- 1) Never expose the settings table directly: it contains contact_phone.
--    Publish only an explicit allow-list of non-sensitive fields.
revoke select on table public.app_settings from anon, authenticated;

create or replace view public.public_app_settings as
select
  id,
  company_name,
  logo_url,
  contact_email,
  address,
  currency,
  notify_new_requests,
  notify_cancellations,
  allow_customer_requests,
  allow_customer_cancel,
  default_due_days,
  loan_default_days,
  updated_at
from public.app_settings;

revoke all on table public.public_app_settings from public;
grant select on table public.public_app_settings to anon, authenticated;

comment on view public.public_app_settings is
  'Public-safe settings allow-list. Deliberately excludes contact_phone and other private configuration.';

-- 2) Make the customer-data RPC explicitly require a signed-in identity.
--    Its result is still limited to records whose customer email matches the
--    authenticated JWT email; unauthenticated callers receive no customer data.
create or replace function public.get_my_data()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  with me as (
    select id
    from public.customers
    where auth.uid() is not null
      and nullif(auth.jwt() ->> 'email', '') is not null
      and lower(email) = lower(auth.jwt() ->> 'email')
  )
  select jsonb_build_object(
    'email', case when auth.uid() is not null then auth.jwt() ->> 'email' else null end,
    'repairs', coalesce((
      select jsonb_agg(jsonb_build_object(
        'order_no', o.order_no, 'device', o.device, 'model', o.model,
        'issue', o.issue, 'status', o.status, 'price', o.price,
        'created_at', o.created_at, 'due_date', o.due_date
      ) order by o.created_at desc)
      from public.repair_orders o
      where o.customer_id in (select id from me)
    ), '[]'::jsonb),
    'sales', coalesce((
      select jsonb_agg(jsonb_build_object(
        'sale_no', s.sale_no, 'sold_at', s.sold_at, 'total', s.total,
        'cancelled', s.cancelled_at is not null,
        'items', (
          select coalesce(jsonb_agg(jsonb_build_object(
            'name', i.product_name, 'quantity', i.quantity
          )), '[]'::jsonb)
          from public.sale_items i where i.sale_id = s.id
        )
      ) order by s.sold_at desc)
      from public.sales s
      where s.customer_id in (select id from me)
    ), '[]'::jsonb),
    'deposits', coalesce((
      select jsonb_agg(jsonb_build_object(
        'product_name', d.product_name, 'amount', d.amount,
        'status', d.status, 'issued_at', d.issued_at,
        'returned_at', d.returned_at
      ) order by d.issued_at desc)
      from public.deposits d
      where d.customer_id in (select id from me)
    ), '[]'::jsonb),
    'loans', coalesce((
      select jsonb_agg(jsonb_build_object(
        'product_name', l.product_name, 'status', l.status,
        'loaned_at', l.loaned_at, 'due_date', l.due_date,
        'returned_at', l.returned_at
      ) order by l.loaned_at desc)
      from public.loans l
      where l.customer_id in (select id from me)
    ), '[]'::jsonb)
  )
$$;

revoke execute on function public.get_my_data() from public, anon;
grant execute on function public.get_my_data() to authenticated;

commit;
