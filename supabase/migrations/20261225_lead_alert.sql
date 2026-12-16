-- Office alert phone is stored as 91XXXXXXXXXX, which is too big for int.
alter table public.site_settings alter column value type bigint;
