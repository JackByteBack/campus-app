-- Row Level Security policies and authorization helpers.

do $$
declare
  table_name text;
begin
  for table_name in select unnest(array[
    'divisions','batches','profiles','allowed_email_domains','subjects','lecturer_assignments',
    'timetable_slots','timetable_changes','announcements','boards','documents','tags','document_tags',
    'print_jobs','print_job_members','payments','payment_log','doubts','feedback','notifications',
    'push_tokens','audit_log'
  ]::text[])
  loop
    execute format('alter table public.%I enable row level security', table_name);
  end loop;
end $$;

create or replace function public.my_role()
returns public.user_role
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid()
$$;

create or replace function public.my_division()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select division_id from public.profiles where id = auth.uid()
$$;

create or replace function public.my_batch()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select batch_id from public.profiles where id = auth.uid()
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((select role = 'admin' from public.profiles where id = auth.uid()), false)
$$;

create or replace function public.is_cr_for_division(p_division_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((select role = 'cr' and division_id = p_division_id from public.profiles where id = auth.uid()), false)
$$;

create or replace function public.can_access_audience(p_division_id uuid, p_batch_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.is_admin()
    or (
      public.my_role() in ('lecturer','practical_lecturer')
      and p_division_id is not distinct from public.my_division()
    )
    or (
      p_division_id is not distinct from public.my_division()
      and (p_batch_id is null or p_batch_id = public.my_batch())
    );
$$;

create or replace function public.can_post_to_audience(p_division_id uuid, p_batch_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.is_admin()
    or (
      p_batch_id is null
      and exists (
        select 1 from public.lecturer_assignments a
        where a.lecturer_id = auth.uid()
          and a.division_id = p_division_id
          and a.kind = 'theory'
      )
    )
    or (
      p_batch_id is not null
      and exists (
        select 1 from public.lecturer_assignments a
        where a.lecturer_id = auth.uid()
          and a.division_id = p_division_id
          and a.kind = 'practical'
          and a.batch_id = p_batch_id
      )
    );
$$;

create or replace function public.can_view_print_job(p_job_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.is_admin()
    or exists (
      select 1
      from public.print_jobs j
      where j.id = p_job_id
        and (
          j.leader_id = auth.uid()
          or j.collector_id = auth.uid()
          or public.is_cr_for_division(j.division_id)
          or exists (
            select 1 from public.print_job_members m
            where m.job_id = j.id and m.student_id = auth.uid()
          )
        )
    );
$$;

create or replace function public.can_download_document(p_file_path text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.is_admin()
    or exists (
      select 1 from public.documents d
      where d.file_path = p_file_path
        and (
          d.uploader_id = auth.uid()
          or (d.status = 'approved' and public.can_access_audience(d.division_id, d.batch_id))
          or public.is_cr_for_division(d.division_id)
          or public.my_role() in ('lecturer','practical_lecturer')
        )
    );
$$;

create or replace function public.can_download_print_file(p_file_path text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.print_jobs j
    where j.file_path = p_file_path
      and j.status not in ('closed')
      and public.can_view_print_job(j.id)
  );
$$;

create or replace function public.can_download_proof(p_file_path text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.payments p
    join public.print_job_members m on m.id = p.member_id
    join public.print_jobs j on j.id = m.job_id
    where p.proof_path = p_file_path
      and public.can_view_print_job(j.id)
  );
$$;

create or replace view public.public_profiles
with (security_invoker = false)
as
select id, full_name, role, division_id, batch_id
from public.profiles
where id = auth.uid()
   or division_id is not distinct from public.my_division()
   or public.is_admin();

grant select on public.public_profiles to authenticated;

-- Idempotent grants: Supabase owns the runtime roles in hosted projects.
grant usage on schema public to authenticated;
grant select on public.divisions, public.batches, public.subjects, public.boards, public.tags to authenticated;
grant select on public.lecturer_assignments to authenticated;
grant select on public.documents, public.document_tags to authenticated;
grant select on public.timetable_slots, public.timetable_changes, public.announcements to authenticated;
grant select on public.profiles to authenticated;
grant select on public.print_jobs, public.print_job_members, public.payments, public.payment_log to authenticated;
grant select on public.doubts, public.notifications, public.push_tokens to authenticated;
grant select on public.feedback, public.audit_log to authenticated;
grant insert on public.documents to authenticated;
grant insert on public.announcements, public.timetable_changes, public.doubts, public.feedback to authenticated;
grant insert, update, delete on public.push_tokens to authenticated;
grant insert, update, delete on public.document_tags to authenticated;

-- Reference data: readable by signed-in users; managed by admins.
drop policy if exists "read reference data" on public.divisions;
create policy "read reference data" on public.divisions for select to authenticated using (true);
drop policy if exists "admin manages divisions" on public.divisions;
create policy "admin manages divisions" on public.divisions for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "read batches" on public.batches;
create policy "read batches" on public.batches for select to authenticated using (true);
drop policy if exists "admin manages batches" on public.batches;
create policy "admin manages batches" on public.batches for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "read subjects" on public.subjects;
create policy "read subjects" on public.subjects for select to authenticated using (true);
drop policy if exists "admin manages subjects" on public.subjects;
create policy "admin manages subjects" on public.subjects for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "read boards" on public.boards;
create policy "read boards" on public.boards for select to authenticated using (true);
drop policy if exists "admin manages boards" on public.boards;
create policy "admin manages boards" on public.boards for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "read tags" on public.tags;
create policy "read tags" on public.tags for select to authenticated using (true);
drop policy if exists "admin manages tags" on public.tags;
create policy "admin manages tags" on public.tags for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "author tags documents" on public.document_tags;
create policy "author tags documents" on public.document_tags for insert to authenticated with check (
  exists (select 1 from public.documents d where d.id = document_id and d.uploader_id = auth.uid())
);
drop policy if exists "read document tags" on public.document_tags;
create policy "read document tags" on public.document_tags for select to authenticated using (true);
drop policy if exists "author removes document tags" on public.document_tags;
create policy "author removes document tags" on public.document_tags for delete to authenticated using (
  exists (select 1 from public.documents d where d.id = document_id and d.uploader_id = auth.uid())
);

-- Profiles: self or admin directly. Others use public_profiles or job-specific RPCs.
drop policy if exists "read own profile" on public.profiles;
create policy "read own profile" on public.profiles for select to authenticated using (id = auth.uid() or public.is_admin());
drop policy if exists "admin no direct update" on public.profiles;
create policy "deny direct update" on public.profiles for update to authenticated using (false) with check (false);
drop policy if exists "admin reads email domains" on public.allowed_email_domains;
create policy "admin reads email domains" on public.allowed_email_domains for select to authenticated using (public.is_admin());
drop policy if exists "admin manages email domains" on public.allowed_email_domains;
create policy "admin manages email domains" on public.allowed_email_domains for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Lecturer assignments.
drop policy if exists "read own assignments or admin" on public.lecturer_assignments;
create policy "read own assignments or admin" on public.lecturer_assignments for select to authenticated using (lecturer_id = auth.uid() or public.is_admin());
drop policy if exists "admin manages lecturer assignments" on public.lecturer_assignments;
create policy "admin manages lecturer assignments" on public.lecturer_assignments for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Timetable.
drop policy if exists "see my slots" on public.timetable_slots;
create policy "see my slots" on public.timetable_slots for select to authenticated using (public.can_access_audience(division_id, batch_id));
drop policy if exists "admin manages slots" on public.timetable_slots;
create policy "admin manages slots" on public.timetable_slots for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "see changes for my slots" on public.timetable_changes;
create policy "see changes for my slots" on public.timetable_changes for select to authenticated using (
  exists (
    select 1 from public.timetable_slots s
    where s.id = timetable_changes.slot_id
      and public.can_access_audience(s.division_id, s.batch_id)
  )
);
drop policy if exists "staff posts assigned slot changes" on public.timetable_changes;
create policy "staff posts assigned slot changes" on public.timetable_changes for insert to authenticated with check (
  posted_by = auth.uid()
  and exists (
    select 1 from public.timetable_slots s
    where s.id = timetable_changes.slot_id
      and public.can_post_to_audience(s.division_id, s.batch_id)
  )
);
drop policy if exists "admin manages changes" on public.timetable_changes;
create policy "admin manages changes" on public.timetable_changes for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Announcements.
drop policy if exists "read announcements for audience" on public.announcements;
create policy "read announcements for audience" on public.announcements for select to authenticated using (public.can_access_audience(division_id, batch_id));
drop policy if exists "staff posts announcements" on public.announcements;
create policy "staff posts announcements" on public.announcements for insert to authenticated with check (
  author_id = auth.uid() and public.can_post_to_audience(division_id, batch_id)
);
drop policy if exists "author or admin deletes announcements" on public.announcements;
create policy "author or admin deletes announcements" on public.announcements for delete to authenticated using (author_id = auth.uid() or public.is_admin());

-- Documents.
drop policy if exists "read approved or own or approver" on public.documents;
create policy "read approved or own or approver" on public.documents for select to authenticated using (
  public.is_admin()
  or uploader_id = auth.uid()
  or public.is_cr_for_division(division_id)
  or public.my_role() in ('lecturer','practical_lecturer')
  or (status = 'approved' and public.can_access_audience(division_id, batch_id))
);
drop policy if exists "upload document" on public.documents;
create policy "upload document" on public.documents for insert to authenticated with check (
  uploader_id = auth.uid()
  and status = 'pending'
  and division_id is not distinct from public.my_division()
  and (batch_id is null or batch_id = public.my_batch())
);
drop policy if exists "no direct document update" on public.documents;
create policy "no direct document update" on public.documents for update to authenticated using (false) with check (false);

-- Print jobs and memberships.
drop policy if exists "view print jobs" on public.print_jobs;
create policy "view print jobs" on public.print_jobs for select to authenticated using (public.can_view_print_job(id));
drop policy if exists "create own print job" on public.print_jobs;
create policy "create own print job" on public.print_jobs for insert to authenticated with check (
  leader_id = auth.uid()
  and public.my_role() in ('student','cr','admin')
  and division_id is not distinct from public.my_division()
);
drop policy if exists "leader or admin updates job shell" on public.print_jobs;
create policy "leader or admin updates job shell" on public.print_jobs for update to authenticated
  using (public.is_admin() or leader_id = auth.uid())
  with check (public.is_admin() or leader_id = auth.uid());

drop policy if exists "view job members" on public.print_job_members;
create policy "view job members" on public.print_job_members for select to authenticated using (
  public.can_view_print_job(job_id)
);
drop policy if exists "leader adds job members" on public.print_job_members;
create policy "leader adds job members" on public.print_job_members for insert to authenticated with check (
  exists (
    select 1 from public.print_jobs j
    where j.id = job_id and (j.leader_id = auth.uid() or public.is_admin())
  )
);
drop policy if exists "leader updates pre-confirmation members" on public.print_job_members;
create policy "leader updates pre-confirmation members" on public.print_job_members for update to authenticated
  using (
    exists (select 1 from public.print_jobs j where j.id = job_id and (j.leader_id = auth.uid() or public.is_admin()))
    and not exists (select 1 from public.payments p where p.member_id = print_job_members.id and p.status = 'confirmed')
  )
  with check (
    exists (select 1 from public.print_jobs j where j.id = job_id and (j.leader_id = auth.uid() or public.is_admin()))
  );

-- Payments: all state changes go through RPCs in 0004_functions.sql.
drop policy if exists "view job payments" on public.payments;
create policy "view job payments" on public.payments for select to authenticated using (
  exists (
    select 1 from public.print_job_members m
    join public.print_jobs j on j.id = m.job_id
    where m.id = payments.member_id
      and (
        m.student_id = auth.uid()
        or j.leader_id = auth.uid()
        or j.collector_id = auth.uid()
        or public.is_cr_for_division(j.division_id)
        or public.is_admin()
      )
  )
);
drop policy if exists "no direct payment update" on public.payments;
create policy "no direct payment update" on public.payments for update to authenticated using (false) with check (false);
drop policy if exists "no direct payment insert" on public.payments;
create policy "no direct payment insert" on public.payments for insert to authenticated with check (false);

drop policy if exists "view payment log" on public.payment_log;
create policy "view payment log" on public.payment_log for select to authenticated using (
  exists (
    select 1 from public.payments p
    join public.print_job_members m on m.id = p.member_id
    join public.print_jobs j on j.id = m.job_id
    where p.id = payment_log.payment_id
      and (
        m.student_id = auth.uid()
        or j.leader_id = auth.uid()
        or j.collector_id = auth.uid()
        or public.is_cr_for_division(j.division_id)
        or public.is_admin()
      )
  )
);

-- Doubts.
drop policy if exists "read division doubts" on public.doubts;
create policy "read division doubts" on public.doubts for select to authenticated using (
  public.is_admin()
  or asker_id = auth.uid()
  or exists (
    select 1 from public.profiles p
    where p.id = doubts.asker_id and p.division_id is not distinct from public.my_division()
  )
);
drop policy if exists "ask doubt" on public.doubts;
create policy "ask doubt" on public.doubts for insert to authenticated with check (asker_id = auth.uid());
drop policy if exists "no direct doubt update" on public.doubts;
create policy "no direct doubt update" on public.doubts for update to authenticated using (false) with check (false);

-- Anonymous feedback: no identifier stored, admin-only reads.
drop policy if exists "submit feedback" on public.feedback;
create policy "submit feedback" on public.feedback for insert to authenticated with check (
  division_id is null or division_id is not distinct from public.my_division()
);
drop policy if exists "admin reads feedback" on public.feedback;
create policy "admin reads feedback" on public.feedback for select to authenticated using (public.is_admin());

-- Notifications and push tokens.
drop policy if exists "read own notifications" on public.notifications;
create policy "read own notifications" on public.notifications for select to authenticated using (user_id = auth.uid());
drop policy if exists "read own push tokens" on public.push_tokens;
create policy "read own push tokens" on public.push_tokens for select to authenticated using (user_id = auth.uid());
drop policy if exists "manage own push tokens" on public.push_tokens;
create policy "manage own push tokens" on public.push_tokens for insert to authenticated with check (user_id = auth.uid());
drop policy if exists "update own push tokens" on public.push_tokens;
create policy "update own push tokens" on public.push_tokens for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "delete own push tokens" on public.push_tokens;
create policy "delete own push tokens" on public.push_tokens for delete to authenticated using (user_id = auth.uid());

-- Audit log is admin-only and written via security-definer helpers.
drop policy if exists "admin reads audit log" on public.audit_log;
create policy "admin reads audit log" on public.audit_log for select to authenticated using (public.is_admin());
