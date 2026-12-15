-- Student accounts: phone + 4-digit PIN, approved by admin, internship -> job referral.
-- Only the server (service key) touches these tables; RLS on with no policies blocks the public.

create table if not exists public.students (
  id uuid primary key default gen_random_uuid(),
  code serial unique,                          -- shown as CDG-0042
  phone text not null unique,                  -- 10 digits
  name text not null,
  email text,
  course text,
  qualification text,
  skills text,
  enquiry_id uuid,                             -- lead it was made from
  is_external boolean not null default false,  -- not studying at CAD Desk
  status text not null default 'pending'
    check (status in ('pending', 'active', 'blocked')),
  internship text not null default 'none'
    check (internship in ('none', 'doing', 'done_requested', 'done')),
  job_referral boolean not null default false,
  pin_hash text,                               -- scrypt, never the PIN itself
  failed_tries int not null default 0,
  locked_until timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.students enable row level security;

-- One-time links (set PIN / reset PIN). Only the sha256 of the token is stored.
create table if not exists public.student_links (
  token_hash text primary key,
  student_id uuid not null references public.students(id) on delete cascade,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists student_links_student on public.student_links (student_id, created_at desc);
alter table public.student_links enable row level security;

-- Logged-in sessions (30 days). Only the sha256 of the cookie is stored.
create table if not exists public.student_sessions (
  token_hash text primary key,
  student_id uuid not null references public.students(id) on delete cascade,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
alter table public.student_sessions enable row level security;

-- WhatsApp bot switch: off unless the admin turns it on.
insert into public.site_flags (key, enabled) values ('whatsapp_bot', false)
on conflict (key) do nothing;
