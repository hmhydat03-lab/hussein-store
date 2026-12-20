
create table if not exists public.submissions (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  category text not null check (
    category in ('games', 'apps', 'photos', 'videos')
  ),
  content_url text,
  storage_path text,
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected')),
  user_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.submissions enable row level security;

create policy "Anyone can view approved submissions"
on public.submissions
for select
using (status = 'approved');

create policy "Authenticated users can submit content"
on public.submissions
for insert
to authenticated
with check (
  auth.uid() = user_id
  and status = 'pending'
);

create policy "Users can view their own submissions"
on public.submissions
for select
to authenticated
using (auth.uid() = user_id);
