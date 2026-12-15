-- WhatsApp reminders for enrolled students (status 'Enrolled'). The admin sends them by hand (wa.me links).
alter table public.enquiries
  add column if not exists class_reminded_at timestamptz, -- last "missed class" reminder
  add column if not exists fee_due int,                   -- pending fee in rupees, null = none
  add column if not exists fee_remind_on date,            -- when to remind about the fee
  add column if not exists fee_reminded_at timestamptz;   -- last fee reminder

-- Number settings for /admin/settings (site_flags holds only on/off switches).
create table if not exists public.site_settings (
  key text primary key,
  value int not null,
  updated_at timestamptz not null default now()
);
alter table public.site_settings enable row level security;
insert into public.site_settings (key, value) values ('class_reminder_gap_days', 3)
on conflict (key) do nothing;
