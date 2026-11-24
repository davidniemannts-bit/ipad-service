-- Keep private contact details in app_settings visible only to the admin.
-- In particular, anonymous visitors and customer accounts must not read contact_phone.
begin;

drop policy if exists "everyone reads settings" on public.app_settings;
drop policy if exists "admin reads settings" on public.app_settings;
create policy "admin reads settings"
  on public.app_settings
  for select
  to authenticated
  using (public.is_admin());

revoke select on public.app_settings from anon, authenticated;
grant select on public.app_settings to authenticated;

-- The existing admin-only update policy remains the only update path.
revoke insert, delete on public.app_settings from anon, authenticated;
grant update on public.app_settings to authenticated;

commit;
