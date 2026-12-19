-- ============================================================================
-- Rastar IT Desk (سامانه مدیریت تیکت و پشتیبانی فناوری اطلاعات و ارتباطات)
-- Production Supabase / PostgreSQL Schema
-- Follows Supabase Security & Postgres Performance Best Practices:
--   * Non-exposed `private` schema for internal SECURITY DEFINER role helpers
--   * Never relies on user-editable `user_metadata` for authorization
--   * Explicit `TO authenticated` + ownership predicates (no auth.role())
--   * `WITH CHECK` on all UPDATE policies
--   * `WITH (security_invoker = true)` on reporting views
--   * Proper foreign-key & reporting indexes
-- ============================================================================

create extension if not exists pgcrypto;

-- 1) Non-exposed private schema for internal auth helpers
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

-- 2) Custom types
do $$ begin
  create type public.user_role as enum ('user', 'agent', 'admin');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.ticket_status as enum ('new', 'in_progress', 'waiting_user', 'resolved');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.ticket_priority as enum ('low', 'medium', 'high', 'critical');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.ticket_category as enum (
    'network',
    'hardware',
    'software',
    'access',
    'security',
    'communications'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.ticket_event_type as enum (
    'created',
    'status_changed',
    'assigned',
    'priority_changed',
    'comment',
    'internal_note',
    'resolved'
  );
exception when duplicate_object then null; end $$;

-- 3) Profiles table (linked to auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null unique,
  full_name text not null,
  role public.user_role not null default 'user',
  department text not null default 'عمومی',
  job_title text,
  specialties public.ticket_category[] not null default '{}',
  is_online boolean not null default true,
  avatar_color text not null default '#1D4ED8',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_profiles_role on public.profiles (role);

-- 4) Tickets sequence & table
create sequence if not exists public.ticket_number_seq start with 1041;

create table if not exists public.tickets (
  id uuid primary key default gen_random_uuid(),
  ticket_code text not null unique default ('IT-' || nextval('public.ticket_number_seq')::text),
  title text not null check (char_length(title) between 4 and 180),
  description text not null check (char_length(description) between 10 and 4000),
  category public.ticket_category not null default 'software',
  priority public.ticket_priority not null default 'medium',
  status public.ticket_status not null default 'new',
  department text not null default 'عمومی',
  created_by uuid not null references public.profiles (id) on delete restrict,
  assigned_to uuid references public.profiles (id) on delete set null,
  sla_due_at timestamptz not null,
  first_response_at timestamptz,
  resolved_at timestamptz,
  ai_suggested_category public.ticket_category,
  ai_suggested_priority public.ticket_priority,
  ai_confidence numeric(4, 3) check (ai_confidence is null or (ai_confidence >= 0 and ai_confidence <= 1)),
  ai_summary text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Hot indexes for Kanban, User Portal, and Reporting
create index if not exists idx_tickets_status_created on public.tickets (status, created_at desc);
create index if not exists idx_tickets_created_by on public.tickets (created_by, created_at desc);
create index if not exists idx_tickets_assigned_status on public.tickets (assigned_to, status) where assigned_to is not null;
create index if not exists idx_tickets_resolved_at on public.tickets (resolved_at desc) where resolved_at is not null;
create index if not exists idx_tickets_category_created on public.tickets (category, created_at desc);

-- 5) Ticket events (audit log + public comments + internal notes)
create table if not exists public.ticket_events (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references public.tickets (id) on delete cascade,
  actor_id uuid references public.profiles (id) on delete set null,
  event_type public.ticket_event_type not null,
  body text,
  meta jsonb not null default '{}'::jsonb,
  is_internal boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_ticket_events_ticket_created on public.ticket_events (ticket_id, created_at asc);
create index if not exists idx_ticket_events_actor on public.ticket_events (actor_id, created_at desc);

-- 6) Internal SECURITY DEFINER helpers in non-exposed `private` schema
create or replace function private.current_user_role()
returns public.user_role
language sql
stable
security definer
set search_path = ''
as $$
  select p.role
  from public.profiles p
  where p.id = (select auth.uid())
$$;

create or replace function private.is_staff()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select p.role in ('agent', 'admin')
     from public.profiles p
     where p.id = (select auth.uid())),
    false
  )
$$;

create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select p.role = 'admin'
     from public.profiles p
     where p.id = (select auth.uid())),
    false
  )
$$;

-- Restrict execute strictly to authenticated role
revoke all on function private.current_user_role() from public;
revoke all on function private.is_staff() from public;
revoke all on function private.is_admin() from public;
grant execute on function private.current_user_role() to authenticated;
grant execute on function private.is_staff() to authenticated;
grant execute on function private.is_admin() to authenticated;

-- 7) Utility triggers (updated_at, SLA due date, resolved_at, auto-profile)
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create or replace function public.handle_ticket_lifecycle()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  -- Default SLA target based on priority when inserting
  if tg_op = 'INSERT' and new.sla_due_at is null then
    new.sla_due_at := now() + case new.priority
      when 'critical' then interval '2 hours'
      when 'high'     then interval '6 hours'
      when 'medium'   then interval '24 hours'
      else                 interval '48 hours'
    end;
  end if;

  -- Maintain resolved_at consistently
  if new.status = 'resolved' and (tg_op = 'INSERT' or old.status is distinct from 'resolved') then
    new.resolved_at := coalesce(new.resolved_at, now());
  elsif new.status <> 'resolved' and tg_op = 'UPDATE' and old.status = 'resolved' then
    new.resolved_at := null;
  end if;

  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.handle_updated_at();

drop trigger if exists trg_tickets_lifecycle on public.tickets;
create trigger trg_tickets_lifecycle
  before insert or update on public.tickets
  for each row execute function public.handle_ticket_lifecycle();

-- Auto-create profile row for new auth.users (always defaults to 'user' role!)
create or replace function private.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    new.email,
    coalesce(nullif(split_part(new.email, '@', 1), ''), 'کاربر جدید'),
    'user'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_auth_user();

-- 8) Row Level Security (enabled on all exposed tables)
alter table public.profiles enable row level security;
alter table public.tickets enable row level security;
alter table public.ticket_events enable row level security;

-- Explicit grants for Data API exposure
grant select, insert, update on public.profiles to authenticated;
grant select, insert, update on public.tickets to authenticated;
grant select, insert on public.ticket_events to authenticated;
grant usage, select on sequence public.ticket_number_seq to authenticated;

-- PROFILES policies
drop policy if exists "profiles_select_own_or_staff" on public.profiles;
create policy "profiles_select_own_or_staff"
  on public.profiles for select
  to authenticated
  using (
    id = (select auth.uid())
    or role in ('agent', 'admin')
    or (select private.is_staff())
  );

drop policy if exists "profiles_update_own_safe" on public.profiles;
drop policy if exists "profiles_update_admin" on public.profiles;
drop policy if exists "profiles_update_self_or_admin" on public.profiles;
create policy "profiles_update_self_or_admin"
  on public.profiles for update
  to authenticated
  using (id = (select auth.uid()) or (select private.is_admin()))
  with check (
    (select private.is_admin())
    or (id = (select auth.uid()) and role = (select private.current_user_role()))
  );

-- TICKETS policies
drop policy if exists "tickets_select_own_or_staff" on public.tickets;
create policy "tickets_select_own_or_staff"
  on public.tickets for select
  to authenticated
  using (
    created_by = (select auth.uid())
    or (select private.is_staff())
  );

drop policy if exists "tickets_insert_own" on public.tickets;
create policy "tickets_insert_own"
  on public.tickets for insert
  to authenticated
  with check (
    created_by = (select auth.uid())
    or (select private.is_staff())
  );

drop policy if exists "tickets_update_staff" on public.tickets;
drop policy if exists "tickets_update_owner_reply" on public.tickets;
drop policy if exists "tickets_update_staff_or_owner" on public.tickets;
create policy "tickets_update_staff_or_owner"
  on public.tickets for update
  to authenticated
  using ((select private.is_staff()) or created_by = (select auth.uid()))
  with check (
    (select private.is_staff())
    or (created_by = (select auth.uid()) and status in ('in_progress', 'waiting_user', 'resolved'))
  );

-- TICKET_EVENTS policies
drop policy if exists "events_select_visible" on public.ticket_events;
create policy "events_select_visible"
  on public.ticket_events for select
  to authenticated
  using (
    (select private.is_staff())
    or (
      is_internal = false
      and exists (
        select 1 from public.tickets t
        where t.id = ticket_events.ticket_id
          and t.created_by = (select auth.uid())
      )
    )
  );

drop policy if exists "events_insert_staff" on public.ticket_events;
drop policy if exists "events_insert_owner_public_comment" on public.ticket_events;
drop policy if exists "events_insert_staff_or_owner" on public.ticket_events;
create policy "events_insert_staff_or_owner"
  on public.ticket_events for insert
  to authenticated
  with check (
    actor_id = (select auth.uid())
    and (
      (select private.is_staff())
      or (
        is_internal = false
        and event_type = 'comment'
        and exists (
          select 1 from public.tickets t
          where t.id = ticket_events.ticket_id
            and t.created_by = (select auth.uid())
        )
      )
    )
  );

-- 9) Security-invoker Reporting View (Daily/Weekly/Monthly/Yearly pushed to SQL)
create or replace view public.agent_performance_daily
with (security_invoker = true) as
select
  p.id as agent_id,
  p.full_name as agent_name,
  p.email as agent_email,
  date_trunc('day', t.created_at)::date as bucket_date,
  count(t.id) as total_assigned,
  count(t.id) filter (where t.status = 'resolved') as resolved_count,
  count(t.id) filter (where t.status = 'in_progress') as in_progress_count,
  count(t.id) filter (where t.status = 'waiting_user') as waiting_count,
  count(t.id) filter (where t.status = 'resolved' and t.resolved_at <= t.sla_due_at) as sla_met_count,
  round(
    avg(extract(epoch from (t.resolved_at - t.created_at)) / 3600.0)
    filter (where t.resolved_at is not null)::numeric,
    2
  ) as avg_resolution_hours
from public.profiles p
left join public.tickets t on t.assigned_to = p.id
where p.role in ('agent', 'admin')
group by p.id, p.full_name, p.email, date_trunc('day', t.created_at)::date;

grant select on public.agent_performance_daily to authenticated;

-- 10) To promote a user to admin or agent after they sign in with email:
--   update public.profiles set role = 'admin', full_name = 'نام مدیر' where email = 'admin@company.ir';
--   update public.profiles set role = 'agent', specialties = '{network,security}' where email = 'agent1@company.ir';
