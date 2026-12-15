-- Lead follow-up tracking for /admin/leads.
alter table public.enquiries
  add column if not exists request_type text not null default 'enquiry' check (request_type in ('enquiry', 'register')),
  add column if not exists called_at timestamptz,
  add column if not exists messaged_at timestamptz,
  add column if not exists admin_note text,
  add column if not exists updated_at timestamptz not null default now();

-- More follow-up statuses. Existing values stay (New = "Pending", Lost = "Not interested" in the admin).
alter table public.enquiries drop constraint if exists enquiries_status_check;
alter table public.enquiries add constraint enquiries_status_check check (status in (
  'New', 'No Answer', 'Call Back', 'Contacted', 'Counseling Scheduled', 'Enrolled', 'Lost', 'Wrong Number'
));

-- Website registrations so far were only marked in the note line.
update public.enquiries set request_type = 'register'
where request_type = 'enquiry' and escalation_note like 'Request: Registration%';

drop trigger if exists enquiries_touch on public.enquiries;
create trigger enquiries_touch before update on public.enquiries
  for each row execute function public.touch_updated_at();
