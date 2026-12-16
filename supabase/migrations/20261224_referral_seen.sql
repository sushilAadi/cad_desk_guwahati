-- Numbers that were deleted (by the student or the automatic cleanup), kept only as a one-way sha256 code,
-- so a deleted number can't come back as a "new student" and earn someone a second referral reward.
create table if not exists public.referral_seen_phones (
  phone_hash text primary key,
  created_at timestamptz not null default now()
);
alter table public.referral_seen_phones enable row level security; -- no policies: only the server (service key) reads it
