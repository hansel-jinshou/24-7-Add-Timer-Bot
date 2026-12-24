create table if not exists public.time_manager (
  id integer primary key check (id = 1),
  next_available_at bigint not null default 0,
  history jsonb not null default '[]'::jsonb
);
insert into public.time_manager (id, next_available_at, history)
values (1, 0, '[]'::jsonb)
on conflict (id) do nothing;
-- Keep this table private. Do not enable public read/write access.
alter table public.time_manager enable row level security;
-- The app accesses it server-side using the Supabase service role key.
