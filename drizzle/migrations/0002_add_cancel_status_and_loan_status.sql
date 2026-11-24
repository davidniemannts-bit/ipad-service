alter type public.repair_status add value if not exists 'storniert';
create type public.loan_status as enum ('ausgeliehen','zurueckgegeben');