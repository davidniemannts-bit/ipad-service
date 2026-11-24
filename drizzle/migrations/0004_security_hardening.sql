-- Security hardening: the browser location check is only a convenience gate,
-- never an authorization boundary. Database access is restricted to the admin JWT.
begin;

create or replace function public.is_owner()
returns boolean
language sql
stable
set search_path = public
as $$
  select coalesce(
    lower(auth.jwt() ->> 'email') = 'niemann.david@outlook.de',
    false
  )
$$;

comment on function public.is_owner() is
  'Database authorization: only the configured admin Supabase account is an owner. Browser geolocation is not trusted for authorization.';

-- Remove all direct anonymous access, including grants introduced by the
-- earlier open-access migration. RLS remains enabled and owner policies
-- continue to protect authenticated admin operations.
revoke all privileges on all tables in schema public from anon;
revoke all privileges on all sequences in schema public from anon;
revoke execute on all functions in schema public from public, anon;

-- Keep the admin authorization helpers callable by signed-in users; their
-- result is still false for every non-admin account.
grant execute on function public.is_admin() to authenticated;
grant execute on function public.has_access() to authenticated;
grant execute on function public.is_owner() to authenticated;

-- Explicit RPC allow-list for signed-in users. Each write RPC checks is_owner()
-- internally, so a customer session cannot perform administrative actions.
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

-- Product files are accessed through signed URLs after application authorization.
-- Anonymous users must not list, read, upload, replace, or delete storage objects.
revoke all privileges on table storage.objects from anon;

-- app_settings contains public-facing business details only. Keep public read,
-- but updates remain restricted by the existing admin-only RLS policy.
grant select on public.app_settings to anon, authenticated;
revoke insert, update, delete on public.app_settings from anon, authenticated;
-- The existing RLS policy restricts authenticated updates to the admin account.
grant update on public.app_settings to authenticated;

commit;
