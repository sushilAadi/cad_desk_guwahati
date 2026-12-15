-- Student reviews. A student writes one; it only shows on the website after the admin approves it.
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null unique references public.students(id) on delete cascade,
  name text not null,            -- public name, e.g. "Rahul S."
  course text,
  rating smallint not null check (rating between 1 and 5),
  body text not null,
  status text not null default 'pending' check (status in ('pending', 'approved', 'hidden')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.reviews enable row level security;  -- the server uses the service key; no public policies
create index if not exists reviews_status_updated on public.reviews (status, updated_at desc);
