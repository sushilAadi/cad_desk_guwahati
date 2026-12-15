-- When the admin marks a pending fee as fully paid: the date and the amount that was cleared.
alter table public.enquiries
  add column if not exists fee_paid_at timestamptz,
  add column if not exists fee_paid_amount int;
