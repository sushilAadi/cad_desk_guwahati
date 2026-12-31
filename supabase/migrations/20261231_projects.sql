-- Projects added in Admin > Projects, shown on /projects. Run once in the Supabase SQL editor; running it again is safe.
create table if not exists public.projects (
  id          uuid primary key default gen_random_uuid(),
  slug        text not null unique check (slug ~ '^[a-z0-9-]+$'),
  title       text not null,
  category    text not null,
  summary     text not null default '',
  facts       jsonb not null default '[]',  -- [{label, value}]
  software    text[] not null default '{}',
  shots       jsonb not null default '[]',  -- [{path, title, w, h}] paths in the bucket below; the first is the tile
  model       text,                         -- path of the 3D model (.glb) or null
  sort_order  integer not null default 0,
  is_visible  boolean not null default true,
  created_at  timestamptz not null default now()
);

-- No policies: only the website's server (service role key) reads and writes this table.
alter table public.projects enable row level security;

-- Public folder for pictures and 3D models. 50 MB a file is the most the free plan allows.
-- Only the admin page can upload: it gets a one-time upload link from the server.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('projects', 'projects', true, 52428800, array['image/webp', 'image/jpeg', 'image/gif', 'model/gltf-binary'])
on conflict (id) do nothing;
