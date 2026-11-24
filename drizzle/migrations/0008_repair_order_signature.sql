-- Store handwritten repair-order signatures as PNG data URLs.
begin;

alter table public.repair_orders
  add column if not exists signature_data text;

comment on column public.repair_orders.signature_data is
  'Handwritten customer signature captured on the repair form (PNG data URL).';

commit;
