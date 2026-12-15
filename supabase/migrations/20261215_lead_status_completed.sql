-- "Completed": the student finished the course. Shown on the student profile as Completed.
alter table public.enquiries drop constraint if exists enquiries_status_check;
alter table public.enquiries add constraint enquiries_status_check check (status in (
  'New', 'No Answer', 'Call Back', 'Contacted', 'Counseling Scheduled', 'Enrolled', 'Completed', 'Lost', 'Wrong Number'
));
