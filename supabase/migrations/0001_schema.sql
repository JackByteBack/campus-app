-- Campus App schema (PostgreSQL / Supabase)
-- Apply before 0002_policies.sql and 0003_storage.sql.

create extension if not exists pgcrypto;

do $$ begin
  create type public.user_role as enum ('student','cr','lecturer','practical_lecturer','admin');
exception when duplicate_object then null; end $$;
do $$ begin
  create type public.doc_type as enum ('notes','assignment','pyq','practical_manual','timetable');
exception when duplicate_object then null; end $$;
do $$ begin
  create type public.approval_status as enum ('pending','approved','rejected');
exception when duplicate_object then null; end $$;
do $$ begin
  create type public.print_status as enum ('draft','sent_to_shop','confirmed','ready','collected','closed');
exception when duplicate_object then null; end $$;
do $$ begin
  create type public.split_mode as enum ('equal','per_student');
exception when duplicate_object then null; end $$;
do $$ begin
  create type public.pay_method as enum ('upi','cash');
exception when duplicate_object then null; end $$;
do $$ begin
  create type public.pay_status as enum ('pending','awaiting_check','cash_promised','confirmed','rejected');
exception when duplicate_object then null; end $$;

create table if not exists public.divisions (
  id uuid primary key default gen_random_uuid(),
  department text not null,
  year int not null check (year between 1 and 6),
  name text not null,
  created_at timestamptz not null default now(),
  unique (department, year, name)
);

create table if not exists public.batches (
  id uuid primary key default gen_random_uuid(),
  division_id uuid not null references public.divisions(id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now(),
  unique (division_id, name)
);

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null check (char_length(full_name) between 2 and 120),
  role public.user_role not null default 'student',
  division_id uuid references public.divisions(id) on delete set null,
  batch_id uuid references public.batches(id) on delete set null,
  upi_id text check (upi_id is null or char_length(upi_id) between 3 and 80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.allowed_email_domains (
  domain text primary key check (domain ~ '^[a-z0-9.-]+(\.[a-z0-9-]+)+$'),
  enabled boolean not null default true,
  created_at timestamptz not null default now()
);
insert into public.allowed_email_domains(domain) values ('example.edu') on conflict do nothing;

create table if not exists public.subjects (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  code text,
  division_id uuid references public.divisions(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (division_id, code)
);

create table if not exists public.lecturer_assignments (
  id uuid primary key default gen_random_uuid(),
  lecturer_id uuid references public.profiles(id) on delete cascade,
  subject_id uuid references public.subjects(id) on delete cascade,
  division_id uuid references public.divisions(id) on delete cascade,
  batch_id uuid references public.batches(id) on delete cascade,
  kind text not null check (kind in ('theory','practical')),
  created_at timestamptz not null default now(),
  check ((kind = 'practical' and batch_id is not null) or (kind = 'theory'))
);

create table if not exists public.timetable_slots (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid references public.subjects(id) on delete set null,
  division_id uuid not null references public.divisions(id) on delete cascade,
  batch_id uuid references public.batches(id) on delete cascade,
  lecturer_id uuid references public.profiles(id) on delete set null,
  weekday int not null check (weekday between 1 and 7),
  start_time time not null,
  end_time time not null,
  room text,
  created_at timestamptz not null default now(),
  check (end_time > start_time)
);

create table if not exists public.timetable_changes (
  id uuid primary key default gen_random_uuid(),
  slot_id uuid references public.timetable_slots(id) on delete cascade,
  on_date date not null,
  new_room text,
  new_start time,
  new_end time,
  cancelled boolean not null default false,
  note text,
  posted_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  check (new_end is null or new_start is null or new_end > new_start)
);

create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  author_id uuid references public.profiles(id) on delete set null,
  title text not null check (char_length(title) between 3 and 160),
  body text not null check (char_length(body) between 3 and 4000),
  division_id uuid not null references public.divisions(id) on delete cascade,
  batch_id uuid references public.batches(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.boards (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  description text,
  sort_order int not null default 100,
  created_at timestamptz not null default now()
);

insert into public.boards(name, slug, description, sort_order) values
  ('Exam Notes', 'exam-notes', 'Unit and exam preparation material', 10),
  ('Placement Prep', 'placement-prep', 'Aptitude, interview and coding material', 20),
  ('Practical Manuals', 'practical-manuals', 'Lab manuals and observations', 30),
  ('Assignments', 'assignments', 'Assignment briefs and solutions', 40)
on conflict (slug) do nothing;

create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  uploader_id uuid references public.profiles(id) on delete set null,
  subject_id uuid references public.subjects(id) on delete set null,
  board_id uuid references public.boards(id) on delete set null,
  type public.doc_type not null,
  title text not null check (char_length(title) between 3 and 240),
  file_path text not null,
  division_id uuid references public.divisions(id) on delete cascade,
  batch_id uuid references public.batches(id) on delete cascade,
  status public.approval_status not null default 'pending',
  approved_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  search_vector tsvector generated always as (to_tsvector('simple', coalesce(title, ''))) stored
);

create table if not exists public.tags (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (char_length(name) between 2 and 48)
);

create table if not exists public.document_tags (
  document_id uuid not null references public.documents(id) on delete cascade,
  tag_id uuid not null references public.tags(id) on delete cascade,
  primary key (document_id, tag_id)
);

create table if not exists public.print_jobs (
  id uuid primary key default gen_random_uuid(),
  leader_id uuid references public.profiles(id) on delete set null,
  collector_id uuid references public.profiles(id) on delete set null,
  division_id uuid references public.divisions(id) on delete cascade,
  file_path text not null,
  copies int not null default 1 check (copies between 1 and 10000),
  color boolean not null default false,
  split public.split_mode not null default 'equal',
  deadline timestamptz,
  status public.print_status not null default 'draft',
  total_amount numeric(10,2) check (total_amount is null or total_amount >= 0),
  snap2doc_job_id text,
  created_at timestamptz not null default now(),
  closed_at timestamptz,
  files_deleted_at timestamptz
);

create table if not exists public.print_job_members (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.print_jobs(id) on delete cascade,
  student_id uuid references public.profiles(id) on delete set null,
  pages int check (pages is null or pages >= 0),
  amount numeric(10,2) not null default 0 check (amount >= 0),
  created_at timestamptz not null default now(),
  unique (job_id, student_id)
);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.print_job_members(id) on delete cascade,
  method public.pay_method,
  amount_paid numeric(10,2) not null default 0 check (amount_paid >= 0),
  txn_id text,
  proof_path text,
  status public.pay_status not null default 'pending',
  confirmed_by uuid references public.profiles(id) on delete set null,
  confirmed_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.payment_log (
  id uuid primary key default gen_random_uuid(),
  payment_id uuid references public.payments(id) on delete set null,
  action text not null,
  amount numeric(10,2),
  method public.pay_method,
  by_user uuid references public.profiles(id) on delete set null,
  note text,
  at timestamptz not null default now()
);

create table if not exists public.doubts (
  id uuid primary key default gen_random_uuid(),
  asker_id uuid references public.profiles(id) on delete set null,
  subject_id uuid references public.subjects(id) on delete set null,
  body text not null check (char_length(body) between 3 and 4000),
  answer text,
  answered_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  answered_at timestamptz
);

create table if not exists public.feedback (
  id uuid primary key default gen_random_uuid(),
  division_id uuid references public.divisions(id) on delete cascade,
  body text not null check (char_length(body) between 3 and 4000),
  created_at timestamptz not null default now()
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text,
  body text,
  link text,
  read boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.push_tokens (
  user_id uuid not null references public.profiles(id) on delete cascade,
  token text primary key,
  platform text not null check (platform in ('android','ios','web')),
  created_at timestamptz not null default now()
);

create table if not exists public.audit_log (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id text,
  metadata jsonb not null default '{}'::jsonb,
  at timestamptz not null default now()
);

create index if not exists timetable_slots_division_weekday_idx on public.timetable_slots(division_id, weekday);
create index if not exists timetable_slots_batch_idx on public.timetable_slots(batch_id) where batch_id is not null;
create index if not exists timetable_changes_on_date_idx on public.timetable_changes(on_date);
create index if not exists announcements_division_created_idx on public.announcements(division_id, created_at desc);
create index if not exists documents_status_division_idx on public.documents(status, division_id);
create index if not exists documents_search_idx on public.documents using gin(search_vector);
create index if not exists print_jobs_division_status_idx on public.print_jobs(division_id, status);
create index if not exists print_job_members_job_idx on public.print_job_members(job_id);
create index if not exists print_job_members_student_idx on public.print_job_members(student_id);
create index if not exists payments_member_status_idx on public.payments(member_id, status);
create index if not exists payment_log_payment_idx on public.payment_log(payment_id, at desc);
create index if not exists doubts_subject_idx on public.doubts(subject_id, created_at desc);
create index if not exists notifications_user_read_idx on public.notifications(user_id, read, created_at desc);
create index if not exists audit_log_at_idx on public.audit_log(at desc);

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_touch_updated_at on public.profiles;
create trigger profiles_touch_updated_at
before update on public.profiles
for each row execute function public.touch_updated_at();

create or replace function public.assert_batch_belongs_to_division()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.batch_id is not null and new.division_id is null then
    raise exception 'division_id is required when batch_id is set';
  end if;
  if new.batch_id is not null and not exists (
    select 1 from public.batches b where b.id = new.batch_id and b.division_id = new.division_id
  ) then
    raise exception 'batch does not belong to division';
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_batch_belongs on public.profiles;
create trigger profiles_batch_belongs
before insert or update of division_id, batch_id on public.profiles
for each row execute function public.assert_batch_belongs_to_division();

drop trigger if exists slots_batch_belongs on public.timetable_slots;
create trigger slots_batch_belongs
before insert or update of division_id, batch_id on public.timetable_slots
for each row execute function public.assert_batch_belongs_to_division();

drop trigger if exists announcements_batch_belongs on public.announcements;
create trigger announcements_batch_belongs
before insert or update of division_id, batch_id on public.announcements
for each row execute function public.assert_batch_belongs_to_division();

create or replace function public.log_audit(p_action text, p_entity_type text, p_entity_id text default null, p_metadata jsonb default '{}'::jsonb)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.audit_log(actor_id, action, entity_type, entity_id, metadata)
  values (auth.uid(), p_action, p_entity_type, p_entity_id, coalesce(p_metadata, '{}'::jsonb));
end;
$$;

revoke execute on function public.log_audit(text, text, text, jsonb) from public, authenticated;
