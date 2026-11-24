-- Customer repair intake with explicit admin approval.
begin;

create table if not exists public.repair_requests (
  id uuid primary key default gen_random_uuid(),
  first_name text not null check (length(trim(first_name)) between 1 and 100),
  last_name text not null check (length(trim(last_name)) between 1 and 100),
  email text not null check (length(trim(email)) between 5 and 255),
  phone text,
  device text not null check (length(trim(device)) between 1 and 80),
  model text,
  issue text not null check (length(trim(issue)) between 5 and 2000),
  signature_data text,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  decision_note text,
  repair_order_id uuid references public.repair_orders(id) on delete set null,
  created_at timestamptz not null default now(),
  decided_at timestamptz
);

alter table public.repair_requests enable row level security;
revoke all on public.repair_requests from public, anon, authenticated;
grant select, update on public.repair_requests to authenticated;
create policy repair_requests_admin_only
  on public.repair_requests for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create or replace function public.submit_repair_request(
  _first_name text, _last_name text, _email text, _phone text,
  _device text, _model text, _issue text, _signature_data text default null
) returns uuid
language plpgsql security definer set search_path = public as $$
declare _id uuid;
begin
  if length(trim(coalesce(_first_name,''))) not between 1 and 100
    or length(trim(coalesce(_last_name,''))) not between 1 and 100
    or length(trim(coalesce(_email,''))) not between 5 and 255
    or trim(_email) !~* '^[A-Z0-9._%+-]+@[A-Z0-9.-]+\\.[A-Z]{2,}$'
    or length(trim(coalesce(_device,''))) not between 1 and 80
    or length(trim(coalesce(_issue,''))) not between 5 and 2000 then
    raise exception 'Bitte prüfe deine Angaben.';
  end if;
  if _signature_data is not null and (length(_signature_data) > 1500000 or _signature_data not like 'data:image/png;base64,%') then
    raise exception 'Ungültige Unterschrift.';
  end if;
  if (select count(*) from public.repair_requests
      where lower(email) = lower(trim(_email))
        and created_at > now() - interval '10 minutes') >= 3 then
    raise exception 'Zu viele Anfragen. Bitte später erneut versuchen.';
  end if;
  insert into public.repair_requests(first_name,last_name,email,phone,device,model,issue,signature_data)
  values (trim(_first_name),trim(_last_name),lower(trim(_email)),nullif(trim(_phone),''),trim(_device),nullif(trim(_model),''),trim(_issue),_signature_data)
  returning id into _id;
  return _id;
end $$;

create or replace function public.decide_repair_request(_request_id uuid, _decision text, _note text default null)
returns uuid
language plpgsql security definer set search_path = public as $$
declare r public.repair_requests%rowtype; c_id uuid; o_id uuid;
begin
  if not public.is_admin() then raise exception 'Keine Berechtigung'; end if;
  if _decision not in ('approved','rejected') then raise exception 'Ungültige Entscheidung'; end if;
  select * into r from public.repair_requests where id = _request_id for update;
  if not found then raise exception 'Anfrage nicht gefunden'; end if;
  if r.status <> 'pending' then raise exception 'Diese Anfrage wurde bereits bearbeitet'; end if;
  if _decision = 'approved' then
    select id into c_id from public.customers where lower(email) = lower(r.email) limit 1;
    if c_id is null then
      insert into public.customers(first_name,last_name,email,phone)
      values (r.first_name,r.last_name,r.email,r.phone) returning id into c_id;
    end if;
    insert into public.repair_orders(customer_id,device,model,issue,price,status,notes,signature_data)
    values (c_id,r.device,r.model,r.issue,0,'neu',null,r.signature_data)
    returning id into o_id;
  end if;
  update public.repair_requests
    set status = _decision, decision_note = nullif(trim(coalesce(_note,'')), ''),
        repair_order_id = o_id, decided_at = now()
    where id = _request_id;
  return o_id;
end $$;

revoke execute on function public.submit_repair_request(text,text,text,text,text,text,text,text) from public;
grant execute on function public.submit_repair_request(text,text,text,text,text,text,text,text) to anon, authenticated;
revoke execute on function public.decide_repair_request(uuid,text,text) from public, anon;
grant execute on function public.decide_repair_request(uuid,text,text) to authenticated;

commit;
