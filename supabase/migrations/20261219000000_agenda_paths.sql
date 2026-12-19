-- Gündem Yolu: monthly themed reading paths (2026-12-19).
-- Same definitions as supabase/schema.sql. Writes are service role only (no
-- insert/update/delete policies). Content: node scripts/supabase/import-agenda-paths.mjs --apply

create table if not exists public.agenda_paths (
  id             text primary key,
  publish_month  text not null check (publish_month ~ '^\d{4}-\d{2}$'),
  created_at     timestamptz default now()
);

create table if not exists public.agenda_path_translations (
  path_id    text references public.agenda_paths(id) on delete cascade,
  lang_code  text not null,
  title      text not null,
  idea       text not null,
  primary key (path_id, lang_code)
);

create table if not exists public.agenda_path_stories (
  path_id   text references public.agenda_paths(id) on delete cascade,
  story_id  bigint not null,
  position  int not null,
  primary key (path_id, story_id)
);

alter table public.agenda_paths             enable row level security;
alter table public.agenda_path_translations enable row level security;
alter table public.agenda_path_stories      enable row level security;

create policy "Anyone can read agenda paths"             on public.agenda_paths             for select using (true);
create policy "Anyone can read agenda path translations" on public.agenda_path_translations for select using (true);
create policy "Anyone can read agenda path stories"      on public.agenda_path_stories      for select using (true);
