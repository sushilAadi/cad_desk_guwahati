-- Automatic student logins: verified by WhatsApp, no admin approval.
-- Internship and job referral stay admin-approved.

alter table public.students alter column status set default 'active';

-- Job referral: student asks, admin says yes or no.
alter table public.students drop column if exists job_referral;
alter table public.students add column if not exists job text not null default 'none'
  check (job in ('none', 'requested', 'yes', 'no'));

-- Internship: student asks to join, says done, admin confirms each step.
alter table public.students drop constraint if exists students_internship_check;
alter table public.students add constraint students_internship_check
  check (internship in ('none', 'requested', 'doing', 'done_requested', 'done'));

-- "Verify CDG 4821" codes. The student sends the code from their own WhatsApp,
-- the website matches the sender number and replies with a set-PIN link.
create table if not exists public.student_verify (
  code text primary key,                 -- 4 digits
  phone text not null,
  enquiry_id uuid,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists student_verify_phone on public.student_verify (phone, created_at desc);
alter table public.student_verify enable row level security;
