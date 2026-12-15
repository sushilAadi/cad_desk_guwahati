-- Internship and job-support requests come in through the same form.
alter table public.enquiries drop constraint if exists enquiries_request_type_check;
alter table public.enquiries add constraint enquiries_request_type_check
  check (request_type in ('enquiry', 'register', 'demo', 'internship', 'job'));
