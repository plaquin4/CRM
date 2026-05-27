-- ============================================================
-- Outreach Tracker — Supabase setup
-- Paste this whole file into the Supabase SQL editor and run it.
-- ============================================================

-- Extensions
create extension if not exists "pgcrypto";

-- ============================================================
-- contacts
-- ============================================================
create table if not exists public.contacts (
  id                uuid primary key default gen_random_uuid(),
  first_name        text not null,
  last_name         text,
  company           text,
  role              text,
  phone             text,
  email             text,
  notes             text,
  stage             text not null default 'New Lead'
                    check (stage in ('New Lead','Attempting Contact','In Conversation','Meeting Scheduled','Proposal Sent','Won','Lost')),
  priority          text not null default 'Medium'
                    check (priority in ('High','Medium','Low')),
  tags              text[] default '{}',
  next_follow_up    date,
  attempt_count     integer not null default 0,
  is_archived       boolean not null default false,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  user_id           uuid not null references auth.users(id) on delete cascade
);

create index if not exists contacts_user_id_idx on public.contacts(user_id);
create index if not exists contacts_next_follow_up_idx on public.contacts(next_follow_up);
create index if not exists contacts_is_archived_idx on public.contacts(is_archived);

-- auto-update updated_at
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

drop trigger if exists trg_contacts_updated_at on public.contacts;
create trigger trg_contacts_updated_at
  before update on public.contacts
  for each row execute function public.set_updated_at();

-- ============================================================
-- activities
-- ============================================================
create table if not exists public.activities (
  id              uuid primary key default gen_random_uuid(),
  contact_id      uuid not null references public.contacts(id) on delete cascade,
  activity_type   text not null check (activity_type in ('Call','Email','Meeting')),
  outcome         text not null check (outcome in ('Connected','No Answer','Voicemail','Meeting Booked','Not Interested','Follow Up Later')),
  notes           text,
  follow_up_date  date,
  created_at      timestamptz not null default now(),
  user_id         uuid not null references auth.users(id) on delete cascade
);

create index if not exists activities_contact_id_idx on public.activities(contact_id);
create index if not exists activities_user_id_idx on public.activities(user_id);
create index if not exists activities_created_at_idx on public.activities(created_at desc);

-- ============================================================
-- email_templates
-- ============================================================
create table if not exists public.email_templates (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  subject     text,
  body        text,
  created_at  timestamptz not null default now(),
  user_id     uuid not null references auth.users(id) on delete cascade
);

create index if not exists email_templates_user_id_idx on public.email_templates(user_id);

-- ============================================================
-- Row Level Security
-- ============================================================
alter table public.contacts        enable row level security;
alter table public.activities      enable row level security;
alter table public.email_templates enable row level security;

-- contacts policies
drop policy if exists "contacts_select_own" on public.contacts;
create policy "contacts_select_own" on public.contacts
  for select using (auth.uid() = user_id);

drop policy if exists "contacts_insert_own" on public.contacts;
create policy "contacts_insert_own" on public.contacts
  for insert with check (auth.uid() = user_id);

drop policy if exists "contacts_update_own" on public.contacts;
create policy "contacts_update_own" on public.contacts
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "contacts_delete_own" on public.contacts;
create policy "contacts_delete_own" on public.contacts
  for delete using (auth.uid() = user_id);

-- activities policies
drop policy if exists "activities_select_own" on public.activities;
create policy "activities_select_own" on public.activities
  for select using (auth.uid() = user_id);

drop policy if exists "activities_insert_own" on public.activities;
create policy "activities_insert_own" on public.activities
  for insert with check (auth.uid() = user_id);

drop policy if exists "activities_update_own" on public.activities;
create policy "activities_update_own" on public.activities
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "activities_delete_own" on public.activities;
create policy "activities_delete_own" on public.activities
  for delete using (auth.uid() = user_id);

-- email_templates policies
drop policy if exists "templates_select_own" on public.email_templates;
create policy "templates_select_own" on public.email_templates
  for select using (auth.uid() = user_id);

drop policy if exists "templates_insert_own" on public.email_templates;
create policy "templates_insert_own" on public.email_templates
  for insert with check (auth.uid() = user_id);

drop policy if exists "templates_update_own" on public.email_templates;
create policy "templates_update_own" on public.email_templates
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "templates_delete_own" on public.email_templates;
create policy "templates_delete_own" on public.email_templates
  for delete using (auth.uid() = user_id);
