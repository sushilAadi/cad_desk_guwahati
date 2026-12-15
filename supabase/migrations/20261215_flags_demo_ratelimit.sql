-- 1) Free demo class requests live in enquiries too.
alter table public.enquiries drop constraint if exists enquiries_request_type_check;
alter table public.enquiries add constraint enquiries_request_type_check
  check (request_type in ('enquiry', 'register', 'demo'));

-- 2) Where the lead came from, and a hashed connection id for rate limiting (no raw IP stored).
alter table public.enquiries
  add column if not exists source_page text,
  add column if not exists ip_hash text;
create index if not exists enquiries_ip_hash_created on public.enquiries (ip_hash, created_at desc);
create index if not exists enquiries_phone_created on public.enquiries (phone, created_at desc);

-- 3) On/off switches the admin controls. Only the server (service key) reads them.
create table if not exists public.site_flags (
  key text primary key,
  enabled boolean not null default true,
  updated_at timestamptz not null default now()
);
alter table public.site_flags enable row level security;
insert into public.site_flags (key, enabled) values
  ('demo_class', true),
  ('ask_fee', true)
on conflict (key) do nothing;
