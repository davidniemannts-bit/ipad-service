-- Complete the public repair intake: require signature and consent, link signed-in customers.
begin;

alter table public.repair_requests
  add column if not exists customer_user_id uuid references auth.users(id) on delete set null,
  add column if not exists privacy_accepted_at timestamptz;

create index if not exists repair_requests_customer_user_id_idx
  on public.repair_requests(customer_user_id);

drop function if exists public.submit_repair_request(text,text,text,text,text,text,text,text);

create function public.submit_repair_request(
  _first_name text,
  _last_name text,
  _email text,
  _phone text,
  _device text,
  _model text,
  _issue text,
  _signature_data text,
  _privacy_accepted boolean
) returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  _id uuid;
  _normalized_email text;
begin
  if length(trim(coalesce(_first_name,''))) not between 1 and 100
    or length(trim(coalesce(_last_name,''))) not between 1 and 100
    or length(trim(coalesce(_email,''))) not between 5 and 255
    or trim(_email) !~* '^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$'
    or length(trim(coalesce(_device,''))) not between 1 and 80
    or length(trim(coalesce(_model,''))) not between 1 and 100
    or length(trim(coalesce(_issue,''))) not between 5 and 2000 then
    raise exception 'Bitte prüfe deine Angaben.';
  end if;

  if coalesce(_privacy_accepted, false) is not true then
    raise exception 'Bitte bestätige die Datenschutzhinweise.';
  end if;

  if _signature_data is null
    or _signature_data not like 'data:image/png;base64,%'
    or length(_signature_data) not between 200 and 1500000 then
    raise exception 'Bitte unterschreibe im Unterschriftsfeld.';
  end if;

  _normalized_email := lower(trim(_email));
  if auth.uid() is not null then
    if auth.jwt() ->> 'email' is null then
      raise exception 'Bitte bestätige zuerst deine E-Mail-Adresse.';
    end if;
    if lower(auth.jwt() ->> 'email') <> _normalized_email then
      raise exception 'Für angemeldete Konten muss die Konto-E-Mail-Adresse verwendet werden.';
    end if;
  end if;

  if (select count(*) from public.repair_requests
      where lower(email) = _normalized_email
        and created_at > now() - interval '10 minutes') >= 3 then
    raise exception 'Zu viele Anfragen. Bitte später erneut versuchen.';
  end if;

  insert into public.repair_requests(
    first_name,last_name,email,phone,device,model,issue,signature_data,
    customer_user_id,privacy_accepted_at
  )
  values (
    trim(_first_name),trim(_last_name),_normalized_email,
    nullif(trim(coalesce(_phone,'')),''),trim(_device),trim(_model),
    trim(_issue),_signature_data,auth.uid(),now()
  )
  returning id into _id;

  return _id;
end
$$;

revoke execute on function public.submit_repair_request(text,text,text,text,text,text,text,text,boolean) from public;
grant execute on function public.submit_repair_request(text,text,text,text,text,text,text,text,boolean) to anon, authenticated;

commit;
