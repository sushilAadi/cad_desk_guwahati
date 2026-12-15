-- Automatic data cleanup (see lib/retention.ts and Privacy Policy).
-- Run in Supabase > SQL Editor BEFORE deploying the code that uses these columns.

-- 1) When a course was completed. Set by a trigger so every path (admin, SQL) is covered.
alter table public.enquiries add column if not exists completed_at timestamptz;
-- Existing Completed rows: start their countdown today, never in the past.
update public.enquiries set completed_at = now() where status = 'Completed' and completed_at is null;

create or replace function public.set_completed_at() returns trigger language plpgsql as $$
begin
  if new.status <> 'Completed' then
    new.completed_at := null;
  elsif tg_op = 'INSERT' or old.status is distinct from 'Completed' then
    new.completed_at := now();
  end if;
  return new;
end $$;
drop trigger if exists enquiries_completed_at on public.enquiries;
create trigger enquiries_completed_at before insert or update of status on public.enquiries
  for each row execute function public.set_completed_at();

-- 2) When a student left the job referral list.
alter table public.students add column if not exists job_left_at timestamptz;

create or replace function public.set_job_left_at() returns trigger language plpgsql as $$
begin
  if new.job in ('yes', 'requested') then
    new.job_left_at := null;
  elsif old.job in ('yes', 'requested') then
    new.job_left_at := now();
  end if;
  return new;
end $$;
drop trigger if exists students_job_left_at on public.students;
create trigger students_job_left_at before update of job on public.students
  for each row execute function public.set_job_left_at();

-- 3) Approved reviews stay on the website after the account is deleted.
alter table public.reviews alter column student_id drop not null;
alter table public.reviews drop constraint if exists reviews_student_id_fkey;
alter table public.reviews add constraint reviews_student_id_fkey
  foreign key (student_id) references public.students(id) on delete set null;

-- 4) Money records kept for tax, with no name or phone.
create table if not exists public.fee_records (
  id uuid primary key default gen_random_uuid(),
  source text not null,              -- 'course_fee' or 'registration_fee'
  course text,
  amount int not null,
  paid_at timestamptz not null,
  created_at timestamptz not null default now()
);
alter table public.fee_records enable row level security;  -- server only, no public policies

-- Fees already marked paid.
insert into public.fee_records (source, course, amount, paid_at)
select 'course_fee', course, fee_paid_amount, fee_paid_at
from public.enquiries
where fee_paid_at is not null and fee_paid_amount is not null;

-- 5) Off switch: the daily cleanup only lists what it would delete until this is turned on.
insert into public.site_flags (key, enabled) values ('auto_cleanup', false)
on conflict (key) do nothing;
