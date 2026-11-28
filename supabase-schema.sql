create table if not exists public.workspace_snapshots (
  id text primary key,
  payload jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.workspace_snapshots enable row level security;

drop policy if exists "workspace snapshots are readable" on public.workspace_snapshots;
create policy "workspace snapshots are readable"
  on public.workspace_snapshots
  for select
  using (true);

drop policy if exists "workspace snapshots are writable" on public.workspace_snapshots;
create policy "workspace snapshots are writable"
  on public.workspace_snapshots
  for insert
  with check (true);

drop policy if exists "workspace snapshots are updatable" on public.workspace_snapshots;
create policy "workspace snapshots are updatable"
  on public.workspace_snapshots
  for update
  using (true)
  with check (true);

insert into public.workspace_snapshots (id, payload)
values ('default', '{}'::jsonb)
on conflict (id) do nothing;

do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'workspace_snapshots'
  ) then
    alter publication supabase_realtime add table public.workspace_snapshots;
  end if;
end $$;

insert into storage.buckets (id, name, public)
values ('whiteboard-files', 'whiteboard-files', false)
on conflict (id) do nothing;

drop policy if exists "whiteboard files are readable" on storage.objects;
create policy "whiteboard files are readable"
  on storage.objects
  for select
  using (bucket_id = 'whiteboard-files');

drop policy if exists "whiteboard files are writable" on storage.objects;
create policy "whiteboard files are writable"
  on storage.objects
  for insert
  with check (bucket_id = 'whiteboard-files');

drop policy if exists "whiteboard files are updatable" on storage.objects;
create policy "whiteboard files are updatable"
  on storage.objects
  for update
  using (bucket_id = 'whiteboard-files')
  with check (bucket_id = 'whiteboard-files');
