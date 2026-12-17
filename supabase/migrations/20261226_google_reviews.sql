-- Google reviews live in the same table as student reviews. They come in as 'pending' (Waiting) and show on the
-- website only after the admin approves them. student_id is empty for them.
alter table public.reviews alter column student_id drop not null;
alter table public.reviews add column if not exists source text not null default 'student' check (source in ('student', 'google'));
alter table public.reviews add column if not exists google_id text unique;      -- Google's own review id, so a review is added once
alter table public.reviews add column if not exists author_url text;            -- reviewer's Google profile (Google asks us to link it)
alter table public.reviews add column if not exists published_at timestamptz;   -- when it was written on Google
alter table public.reviews drop constraint if exists reviews_owner;
alter table public.reviews add constraint reviews_owner check (source = 'google' or student_id is not null);
