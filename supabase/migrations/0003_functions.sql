-- Security-definer RPCs, auth bootstrap and notification fan-out.

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_full_name text;
  v_domain text;
begin
  v_domain := lower(split_part(coalesce(new.email, ''), '@', 2));

  if v_domain is null or not exists (
    select 1 from public.allowed_email_domains d where d.domain = v_domain and d.enabled
  ) then
    raise exception 'email domain % is not allowed for Campus App', coalesce(v_domain, '<missing>');
  end if;

  v_full_name := nullif(trim(coalesce(new.raw_user_meta_data ->> 'full_name', '')), '');
  if v_full_name is null then
    v_full_name := initcap(replace(split_part(coalesce(new.email, 'student'), '@', 1), '.', ' '));
  end if;

  insert into public.profiles(id, full_name, role)
  values (new.id, v_full_name, 'student')
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

create or replace function public.complete_onboarding(p_division_id uuid, p_batch_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not exists (select 1 from public.divisions d where d.id = p_division_id) then
    raise exception 'division not found';
  end if;
  if p_batch_id is not null and not exists (
    select 1 from public.batches b where b.id = p_batch_id and b.division_id = p_division_id
  ) then
    raise exception 'batch does not belong to division';
  end if;

  update public.profiles
  set division_id = p_division_id,
      batch_id = p_batch_id
  where id = auth.uid();

  if not found then
    raise exception 'profile not found';
  end if;

  perform public.log_audit('complete_onboarding', 'profile', auth.uid()::text, jsonb_build_object('division_id', p_division_id, 'batch_id', p_batch_id));
end;
$$;

create or replace function public.update_my_upi(p_upi_id text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_upi_id is not null and p_upi_id !~* '^[a-z0-9.\-_]{2,256}@[a-z][a-z0-9.\-_]{1,64}$' then
    raise exception 'invalid UPI VPA';
  end if;

  update public.profiles set upi_id = nullif(trim(p_upi_id), '') where id = auth.uid();
  perform public.log_audit('update_upi', 'profile', auth.uid()::text, '{}'::jsonb);
end;
$$;

create or replace function public.job_collector_upi(p_job_id uuid)
returns text
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.can_view_print_job(p_job_id) then
    raise exception 'not allowed';
  end if;

  return (
    select p.upi_id
    from public.print_jobs j
    join public.profiles p on p.id = j.collector_id
    where j.id = p_job_id
  );
end;
$$;

create or replace function public.review_document(p_document_id uuid, p_status public.approval_status)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_doc public.documents%rowtype;
begin
  select * into v_doc from public.documents where id = p_document_id for update;
  if not found then
    raise exception 'document not found';
  end if;
  if v_doc.uploader_id = auth.uid() and not public.is_admin() then
    raise exception 'you cannot review your own upload';
  end if;
  if not (public.is_admin()
          or public.is_cr_for_division(v_doc.division_id)
          or public.my_role() in ('lecturer','practical_lecturer')) then
    raise exception 'not allowed';
  end if;
  if p_status not in ('approved','rejected') then
    raise exception 'invalid review status';
  end if;

  update public.documents
  set status = p_status,
      approved_by = auth.uid()
  where id = p_document_id;

  perform public.log_audit('review_document', 'document', p_document_id::text, jsonb_build_object('status', p_status));
end;
$$;

create or replace function public.answer_doubt(p_doubt_id uuid, p_answer text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_asker uuid;
  v_division uuid;
begin
  if char_length(trim(coalesce(p_answer, ''))) < 2 then
    raise exception 'answer is too short';
  end if;

  select asker_id into v_asker from public.doubts where id = p_doubt_id for update;
  if not found then
    raise exception 'doubt not found';
  end if;
  select division_id into v_division from public.profiles where id = v_asker;

  if not (
    public.is_admin()
    or (
      public.my_role() in ('lecturer','practical_lecturer')
      and v_division is not distinct from public.my_division()
    )
    or exists (
      select 1 from public.doubts d
      join public.subjects s on s.id = d.subject_id
      join public.lecturer_assignments a on a.subject_id = s.id and a.lecturer_id = auth.uid()
      where d.id = p_doubt_id
    )
  ) then
    raise exception 'not allowed';
  end if;

  update public.doubts
  set answer = trim(p_answer),
      answered_by = auth.uid(),
      answered_at = now()
  where id = p_doubt_id;

  perform public.log_audit('answer_doubt', 'doubt', p_doubt_id::text, '{}'::jsonb);
end;
$$;

create or replace function public.submit_payment(
  p_member_id uuid,
  p_method public.pay_method,
  p_amount numeric,
  p_txn_id text default null,
  p_proof_path text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_job_id uuid;
  v_student uuid;
  v_owed numeric;
  v_paid numeric;
  v_pending numeric;
  v_payment_id uuid;
  v_status public.pay_status;
begin
  if p_amount is null or p_amount <= 0 then
    raise exception 'amount must be greater than zero';
  end if;

  select m.job_id, m.student_id, m.amount
    into v_job_id, v_student, v_owed
  from public.print_job_members m
  where m.id = p_member_id;

  if not found then
    raise exception 'print member not found';
  end if;
  if v_student is distinct from auth.uid() then
    raise exception 'you can only submit payment for your own share';
  end if;

  select coalesce(sum(amount_paid), 0) into v_paid
  from public.payments
  where member_id = p_member_id and status = 'confirmed';

  select coalesce(sum(amount_paid), 0) into v_pending
  from public.payments
  where member_id = p_member_id and status in ('pending','awaiting_check','cash_promised');

  if v_paid + v_pending + p_amount > v_owed then
    raise exception 'payment exceeds remaining share';
  end if;

  v_status := case
    when p_method = 'cash' then 'cash_promised'::public.pay_status
    when nullif(trim(coalesce(p_txn_id, '')), '') is not null then 'awaiting_check'::public.pay_status
    else 'pending'::public.pay_status
  end;

  insert into public.payments(member_id, method, amount_paid, txn_id, proof_path, status)
  values (p_member_id, p_method, p_amount, nullif(trim(coalesce(p_txn_id, '')), ''), p_proof_path, v_status)
  returning id into v_payment_id;

  insert into public.payment_log(payment_id, action, amount, method, by_user)
  values (v_payment_id, 'submitted_' || p_method::text, p_amount, p_method, auth.uid());

  return v_payment_id;
end;
$$;

create or replace function public.confirm_payment(p_payment_id uuid, p_approved boolean, p_note text default null)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_member_id uuid;
  v_job_id uuid;
  v_student uuid;
  v_amount numeric;
  v_method public.pay_method;
  v_division uuid;
  v_owed numeric;
  v_paid numeric;
begin
  select p.member_id, p.amount_paid, p.method
    into v_member_id, v_amount, v_method
  from public.payments p
  where p.id = p_payment_id
  for update;

  if not found then
    raise exception 'payment not found';
  end if;

  select m.job_id, m.student_id, m.amount, j.division_id
    into v_job_id, v_student, v_owed, v_division
  from public.print_job_members m
  join public.print_jobs j on j.id = m.job_id
  where m.id = v_member_id;

  if v_student = auth.uid() then
    raise exception 'you cannot confirm your own payment';
  end if;

  if not (
    public.is_cr_for_division(v_division)
    or exists (
      select 1 from public.print_jobs j
      where j.id = v_job_id and j.leader_id = auth.uid()
    )
    or exists (
      select 1 from public.print_jobs j
      where j.id = v_job_id and j.collector_id = auth.uid()
    )
  ) then
    raise exception 'not allowed';
  end if;

  if p_approved then
    select coalesce(sum(amount_paid), 0) into v_paid
    from public.payments
    where member_id = v_member_id and status = 'confirmed';

    if v_paid + v_amount > v_owed then
      raise exception 'confirmed total exceeds share';
    end if;

    update public.payments
    set status = 'confirmed', confirmed_by = auth.uid(), confirmed_at = now()
    where id = p_payment_id;

    insert into public.payment_log(payment_id, action, amount, method, by_user, note)
    values (p_payment_id, 'confirmed', v_amount, v_method, auth.uid(), p_note);
  else
    update public.payments
    set status = 'rejected', confirmed_by = auth.uid(), confirmed_at = now()
    where id = p_payment_id;

    insert into public.payment_log(payment_id, action, amount, method, by_user, note)
    values (p_payment_id, 'rejected', v_amount, v_method, auth.uid(), p_note);
  end if;
end;
$$;

create or replace function public.mark_notification_read(p_notification_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.notifications
  set read = true
  where id = p_notification_id and user_id = auth.uid();
end;
$$;

create or replace function public.admin_set_profile(
  p_profile_id uuid,
  p_full_name text,
  p_role public.user_role,
  p_division_id uuid,
  p_batch_id uuid,
  p_upi_id text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'admin only';
  end if;
  if p_batch_id is not null and not exists (
    select 1 from public.batches b where b.id = p_batch_id and b.division_id = p_division_id
  ) then
    raise exception 'batch does not belong to division';
  end if;

  update public.profiles
  set full_name = trim(p_full_name),
      role = p_role,
      division_id = p_division_id,
      batch_id = p_batch_id,
      upi_id = nullif(trim(coalesce(p_upi_id, '')), '')
  where id = p_profile_id;

  perform public.log_audit('admin_set_profile', 'profile', p_profile_id::text, jsonb_build_object('role', p_role));
end;
$$;

create or replace function public.enqueue_audience_notifications()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.notifications(user_id, title, body, link)
  select p.id, left(coalesce(new.title, 'Timetable update'), 160), left(coalesce(new.body, new.note, ''), 240),
         case when tg_table_name = 'announcements' then '/' else '/timetable' end
  from public.profiles p
  where p.division_id = new.division_id
    and (new.batch_id is null or p.batch_id = new.batch_id)
    and p.id <> coalesce(new.author_id, new.posted_by);
  return new;
end;
$$;

create or replace function public.enqueue_timetable_change_notifications()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_division uuid;
  v_batch uuid;
  v_subject text;
begin
  select s.division_id, s.batch_id, coalesce(sub.name, 'Timetable')
    into v_division, v_batch, v_subject
  from public.timetable_slots s
  left join public.subjects sub on sub.id = s.subject_id
  where s.id = new.slot_id;

  insert into public.notifications(user_id, title, body, link)
  select p.id,
         case when new.cancelled then v_subject || ' cancelled' else v_subject || ' updated' end,
         coalesce(new.note, 'Check the timetable for details.'),
         '/timetable'
  from public.profiles p
  where p.division_id = v_division
    and (v_batch is null or p.batch_id = v_batch)
    and p.id <> coalesce(new.posted_by, '00000000-0000-0000-0000-000000000000'::uuid);

  return new;
end;
$$;

drop trigger if exists announcements_notify on public.announcements;
create trigger announcements_notify
after insert on public.announcements
for each row execute function public.enqueue_audience_notifications();

drop trigger if exists timetable_changes_notify on public.timetable_changes;
create trigger timetable_changes_notify
after insert on public.timetable_changes
for each row execute function public.enqueue_timetable_change_notifications();
