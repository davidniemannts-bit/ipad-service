-- Allow the authenticated admin UI to invoke the approval RPC.
-- The function itself performs the is_admin() check before changing any record.
begin;

revoke execute on function public.decide_repair_request(uuid, text, text) from public, anon;
grant execute on function public.decide_repair_request(uuid, text, text) to authenticated;

commit;
