-- Lead growth: follow-up dates, demo slots, one-time re-contact of old leads, and friend referrals.
alter table public.enquiries
  add column if not exists follow_up_on date,          -- next call (IST day); shown in "Today's calls"
  add column if not exists demo_on date,               -- demo class day the student picked
  add column if not exists demo_slot text,             -- e.g. "11:00 am"
  add column if not exists recontacted_at timestamptz, -- "new batch" message sent to an old lead
  add column if not exists referred_by uuid references public.students(id) on delete set null;

create index if not exists enquiries_follow_up_on on public.enquiries (follow_up_on) where follow_up_on is not null;
create index if not exists enquiries_referred_by on public.enquiries (referred_by) where referred_by is not null;
