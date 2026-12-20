create or replace function public.is_owner()
returns boolean
language sql
stable
as $$
  select coalesce((auth.jwt() ->> 'email') = 'nimeshalakshan2005@gmail.com', false);
$$;

-- 2) Projects saha certificates thiyana table eka
create table if not exists public.items (
  id          uuid primary key default gen_random_uuid(),
  kind        text not null check (kind in ('project', 'certificate')),
  category    text not null check (category in ('ai', 'game', 'uni', 'certificate', 'anthropic', 'award')),
  title       text not null,
  description text,
  tools       text,
  issuer      text,
  year        text,
  github_url  text,
  live_url    text,
  verify_url  text,
  file_url    text,
  file_path   text,
  created_at  timestamptz not null default now()
);

alter table public.items enable row level security;

drop policy if exists "anyone can read items" on public.items;
create policy "anyone can read items" on public.items
  for select using (true);

drop policy if exists "owner can insert items" on public.items;
create policy "owner can insert items" on public.items
  for insert to authenticated with check (public.is_owner());

drop policy if exists "owner can update items" on public.items;
create policy "owner can update items" on public.items
  for update to authenticated using (public.is_owner()) with check (public.is_owner());

drop policy if exists "owner can delete items" on public.items;
create policy "owner can delete items" on public.items
  for delete to authenticated using (public.is_owner());

-- 3) Photos / PDF thiyana storage folder eka (balanna hamotama puluwan, wenas karanna owner witharai)
insert into storage.buckets (id, name, public, file_size_limit)
values ('portfolio-files', 'portfolio-files', true, 10485760)
on conflict (id) do update set public = true, file_size_limit = 10485760;

drop policy if exists "anyone can read portfolio files" on storage.objects;
create policy "anyone can read portfolio files" on storage.objects
  for select using (bucket_id = 'portfolio-files');

drop policy if exists "owner can upload portfolio files" on storage.objects;
create policy "owner can upload portfolio files" on storage.objects
  for insert to authenticated with check (bucket_id = 'portfolio-files' and public.is_owner());

drop policy if exists "owner can update portfolio files" on storage.objects;
create policy "owner can update portfolio files" on storage.objects
  for update to authenticated using (bucket_id = 'portfolio-files' and public.is_owner());

drop policy if exists "owner can delete portfolio files" on storage.objects;
create policy "owner can delete portfolio files" on storage.objects
  for delete to authenticated using (bucket_id = 'portfolio-files' and public.is_owner());
