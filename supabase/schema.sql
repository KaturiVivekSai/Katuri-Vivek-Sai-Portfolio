-- ============================================================================
-- VIVEK SAI KATURI PORTFOLIO - SUPABASE SCHEMA, RLS & STORAGE SETUP
-- ============================================================================
-- Run this entire script ONCE in your Supabase Dashboard:
--   SQL Editor -> New query -> Paste -> Run
--
-- After running this script:
--   1. Go to Authentication -> Users -> Add user -> Create your admin email & password
--      (check "Auto Confirm User").
--   2. Go to Authentication -> Providers -> Email and disable public sign-ups
--      (or leave disabled in Authentication -> Sign In / Providers) so nobody else
--      can register an account.
--   3. Run the final INSERT below (replacing YOUR_ADMIN_EMAIL) to grant admin access.
-- ============================================================================

-- 1. Admin whitelist table (only users listed here can edit content or upload files)
create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text unique not null,
  created_at timestamptz not null default now()
);

alter table public.admin_users enable row level security;

-- Only an admin can view their own membership row
drop policy if exists "Admins can read own admin row" on public.admin_users;
create policy "Admins can read own admin row"
  on public.admin_users
  for select
  to authenticated
  using (auth.uid() = user_id);

-- Helper function used by RLS policies
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.admin_users
    where user_id = auth.uid()
  );
$$;

-- 2. Portfolio content table (one JSONB document per section)
create table if not exists public.portfolio_content (
  section text primary key,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id) on delete set null
);

alter table public.portfolio_content enable row level security;

-- Anyone (public visitors) can READ portfolio content
drop policy if exists "Public can read portfolio content" on public.portfolio_content;
create policy "Public can read portfolio content"
  on public.portfolio_content
  for select
  to anon, authenticated
  using (true);

-- ONLY authenticated admins can INSERT / UPDATE / DELETE portfolio content
drop policy if exists "Admins can insert portfolio content" on public.portfolio_content;
create policy "Admins can insert portfolio content"
  on public.portfolio_content
  for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "Admins can update portfolio content" on public.portfolio_content;
create policy "Admins can update portfolio content"
  on public.portfolio_content
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Admins can delete portfolio content" on public.portfolio_content;
create policy "Admins can delete portfolio content"
  on public.portfolio_content
  for delete
  to authenticated
  using (public.is_admin());

-- Auto-update timestamp trigger
create or replace function public.set_portfolio_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  new.updated_by = auth.uid();
  return new;
end;
$$;

drop trigger if exists trg_portfolio_updated_at on public.portfolio_content;
create trigger trg_portfolio_updated_at
  before insert or update on public.portfolio_content
  for each row execute function public.set_portfolio_updated_at();

-- Explicit role grants (required on newer Supabase projects with publishable keys)
grant usage on schema public to anon, authenticated;
grant select on table public.admin_users to authenticated;
grant execute on function public.is_admin() to anon, authenticated;
grant select on table public.portfolio_content to anon, authenticated;
grant insert, update, delete on table public.portfolio_content to authenticated;

-- 3. Public Storage bucket for images, certificates, and resume PDFs
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'portfolio-assets',
  'portfolio-assets',
  true,
  10485760, -- 10 MB per file
  array[
    'image/png',
    'image/jpeg',
    'image/webp',
    'image/gif',
    'image/svg+xml',
    'application/pdf'
  ]
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Public read access for uploaded portfolio assets
drop policy if exists "Public can view portfolio assets" on storage.objects;
create policy "Public can view portfolio assets"
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'portfolio-assets');

-- ONLY admins can upload / overwrite / delete portfolio assets
drop policy if exists "Admins can upload portfolio assets" on storage.objects;
create policy "Admins can upload portfolio assets"
  on storage.objects
  for insert
  to authenticated
  with check (bucket_id = 'portfolio-assets' and public.is_admin());

drop policy if exists "Admins can update portfolio assets" on storage.objects;
create policy "Admins can update portfolio assets"
  on storage.objects
  for update
  to authenticated
  using (bucket_id = 'portfolio-assets' and public.is_admin())
  with check (bucket_id = 'portfolio-assets' and public.is_admin());

drop policy if exists "Admins can delete portfolio assets" on storage.objects;
create policy "Admins can delete portfolio assets"
  on storage.objects
  for delete
  to authenticated
  using (bucket_id = 'portfolio-assets' and public.is_admin());

-- ============================================================================
-- FINAL STEP: Grant your Supabase Auth user Admin access
-- Replace 'katuriviveksai@gmail.com' with the exact email you created in
-- Authentication -> Users, then run this single statement:
--
-- insert into public.admin_users (user_id, email)
-- select id, email from auth.users where email = 'katuriviveksai@gmail.com'
-- on conflict (user_id) do nothing;
-- ============================================================================
