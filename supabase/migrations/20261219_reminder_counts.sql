-- How many reminders each enrolled student has been sent.
alter table public.enquiries
  add column if not exists class_reminder_count int not null default 0,
  add column if not exists fee_reminder_count int not null default 0;
