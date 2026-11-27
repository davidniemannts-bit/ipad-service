DROP POLICY IF EXISTS "everyone reads settings" ON public.app_settings;
REVOKE SELECT ON public.app_settings FROM anon;
CREATE POLICY "admin reads settings" ON public.app_settings FOR SELECT TO authenticated USING ((select public.is_admin()));