-- Compatibility fix: older/current frontend queries may sort deposits by created_at,
-- while the canonical deposit timestamp is issued_at. Keep both names in sync.
begin;

alter table public.deposits
  add column if not exists created_at timestamptz;

update public.deposits
set created_at = issued_at
where created_at is null;

alter table public.deposits
  alter column created_at set default now(),
  alter column created_at set not null;

create index if not exists deposits_created_at_idx
  on public.deposits (created_at desc);

comment on column public.deposits.created_at is
  'Compatibility timestamp for clients that sort deposit records by created_at; initialized from issued_at for existing records.';

commit;
