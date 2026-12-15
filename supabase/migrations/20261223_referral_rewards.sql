-- Referral rewards: paid only after the referred friend has paid at least half of their course fee, once per friend.
alter table public.enquiries
  add column if not exists course_fee int check (course_fee is null or course_fee >= 0),           -- full fee after any referral discount
  add column if not exists referral_reward int check (referral_reward is null or referral_reward >= 0), -- reward earned by the student who referred, fixed when the fee is entered
  add column if not exists reward_given_at timestamptz;                                            -- admin gave the reward at the centre

-- One reward per friend (phone), enforced by the database even if two admins tap at the same moment.
create unique index if not exists enquiries_one_reward_per_friend on public.enquiries (phone) where reward_given_at is not null;

-- Pause switch for the whole offer (off until the admin turns it on in Settings).
insert into public.site_flags (key, enabled) values ('referral', false) on conflict (key) do nothing;
