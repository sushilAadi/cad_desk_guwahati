-- "Join Later": the student will join on a future date; the admin sets a call date (follow_up_on).
alter table public.enquiries drop constraint if exists enquiries_status_check;
alter table public.enquiries add constraint enquiries_status_check check (status in (
  'New', 'No Answer', 'Call Back', 'Join Later', 'Contacted', 'Counseling Scheduled', 'Enrolled', 'Completed', 'Lost', 'Wrong Number'
));
