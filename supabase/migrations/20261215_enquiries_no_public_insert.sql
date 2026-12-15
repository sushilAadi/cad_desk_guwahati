-- The site saves enquiries with the service-role key (app/enquiry/actions.ts), which skips RLS.
-- A public insert policy let anyone with the anon key add leads directly, past the form's spam limits.
do $$
declare p record;
begin
  for p in select policyname from pg_policies where schemaname = 'public' and tablename = 'enquiries' and cmd in ('INSERT', 'ALL') loop
    execute format('drop policy %I on public.enquiries', p.policyname);
  end loop;
end $$;
alter table public.enquiries enable row level security;
