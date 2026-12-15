-- Universities shown in the home page "Trusted by Assam's universities" strip.
create table if not exists public.universities (
  id          text primary key check (id ~ '^[a-z0-9-]+$'),
  name        text not null,
  short       text not null,
  place       text not null default '',
  logo_url    text,
  logo_dark   boolean not null default false,
  letter_url  text,
  sort_order  integer not null default 0,
  is_visible  boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

alter table public.universities enable row level security;

-- Visitors may read visible rows only. Admin writes go through the service role key (bypasses RLS).
drop policy if exists "public reads visible universities" on public.universities;
create policy "public reads visible universities" on public.universities
  for select to anon, authenticated using (is_visible);

create or replace function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end $$;

drop trigger if exists universities_touch on public.universities;
create trigger universities_touch before update on public.universities
  for each row execute function public.touch_updated_at();

-- Public image folder for logos and letters (WebP only, 5 MB max). Uploads use the service role key.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('universities', 'universities', true, 5242880, array['image/webp'])
on conflict (id) do nothing;
