-- Access is intentionally open (owner's decision); the app restricts usage by location.
create or replace function public.is_owner() returns boolean
language sql stable set search_path = public as $$ select true $$;
comment on function public.is_owner() is 'Open access by owner decision: the app is usable without login (location-gated in the frontend).';

grant select, insert, update, delete on public.customers, public.products, public.repair_orders to anon;
grant select on public.sales, public.sale_items, public.deposits, public.deposit_movements to anon;

alter policy "owner all customers" on public.customers to anon, authenticated;
alter policy "owner all products" on public.products to anon, authenticated;
alter policy "owner all repairs" on public.repair_orders to anon, authenticated;
alter policy "owner read sales" on public.sales to anon, authenticated;
alter policy "owner read sale items" on public.sale_items to anon, authenticated;
alter policy "owner read deposits" on public.deposits to anon, authenticated;
alter policy "owner read deposit movements" on public.deposit_movements to anon, authenticated;

grant execute on function public.record_sale(uuid, public.payment_method, timestamptz, text, jsonb) to anon;
grant execute on function public.issue_deposit(uuid, uuid, numeric, text) to anon;
grant execute on function public.return_deposit(uuid) to anon;
grant execute on function public.refund_deposit(uuid) to anon;
grant execute on function public.get_statistics() to anon;

alter policy "owner read product images" on storage.objects to anon, authenticated;
alter policy "owner upload product images" on storage.objects to anon, authenticated;
alter policy "owner update product images" on storage.objects to anon, authenticated;
alter policy "owner delete product images" on storage.objects to anon, authenticated;