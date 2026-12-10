-- RLS and authorization smoke tests. Run through scripts/test-rls.sh.

insert into public.print_jobs(id, leader_id, collector_id, division_id, file_path, copies, color, split, status, total_amount)
values
  ('15000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000004', '00000000-0000-4000-8000-000000000008', '11111111-1111-4111-8111-111111111111', 'division-file-path-not-important-for-rls', 30, false, 'equal', 'confirmed', 1200);

insert into public.print_job_members(id, job_id, student_id, pages, amount)
values
  ('16000000-0000-4000-8000-000000000001', '15000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000005', 40, 200),
  ('16000000-0000-4000-8000-000000000002', '15000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000006', 40, 200);

insert into public.audit_log(actor_id, action, entity_type, entity_id, metadata)
values ('00000000-0000-4000-8000-000000000001', 'test_audit_fixture', 'test', null, '{}'::jsonb);

set role authenticated;

do $$
begin
  perform set_config('app.user_id', '00000000-0000-4000-8000-000000000005', false);
  if (select count(*) from public.profiles) <> 1 then
    raise exception 'student direct profile visibility failed';
  end if;
  if (select count(*) from public.public_profiles) < 5 then
    raise exception 'public profile view visibility failed';
  end if;
  if (select count(*) from public.timetable_slots) <> 2 then
    raise exception 'A1 student timetable visibility failed';
  end if;
  begin
    if (select count(*) from public.feedback) <> 0 then
      raise exception 'student can read anonymous feedback';
    end if;
  exception when insufficient_privilege then
    -- expected: students have no SELECT grant on anonymous feedback
    null;
  end;
end $$;

do $$
begin
  perform set_config('app.user_id', '00000000-0000-4000-8000-000000000007', false);
  if (select count(*) from public.timetable_slots) <> 1 then
    raise exception 'A2 student practical visibility failed';
  end if;
end $$;

-- Student submits own payment, cannot confirm it, CR can.
do $$
declare
  v_payment uuid;
begin
  perform set_config('app.user_id', '00000000-0000-4000-8000-000000000005', false);
  v_payment := public.submit_payment('16000000-0000-4000-8000-000000000001', 'upi', 200, 'TEST123', null);
  if v_payment is null then
    raise exception 'submit_payment did not return an id';
  end if;
  begin
    perform public.confirm_payment(v_payment, true, null);
    raise exception 'member confirmed own payment';
  exception when others then
    if sqlerrm not like '%confirm your own payment%' then
      raise;
    end if;
  end;
end $$;

do $$
declare
  v_payment uuid;
begin
  perform set_config('app.user_id', '00000000-0000-4000-8000-000000000004', false);
  select id into v_payment from public.payments order by created_at desc limit 1;
  perform public.confirm_payment(v_payment, true, 'test confirmed');
  if (select status from public.payments where id = v_payment) <> 'confirmed' then
    raise exception 'CR confirmation failed';
  end if;
end $$;

-- Lecturer can post theory changes; cannot post practical changes.
do $$
begin
  perform set_config('app.user_id', '00000000-0000-4000-8000-000000000002', false);
  insert into public.timetable_changes(slot_id, on_date, new_room, note, posted_by)
  values ('11000000-0000-4000-8000-000000000001', '2026-11-10', '401', 'theory room shifted', '00000000-0000-4000-8000-000000000002');
  begin
    insert into public.timetable_changes(slot_id, on_date, new_room, note, posted_by)
    values ('11000000-0000-4000-8000-000000000003', '2026-11-10', 'Lab 3', 'not assigned to lecturer', '00000000-0000-4000-8000-000000000002');
    raise exception 'theory lecturer posted a practical slot change';
  exception when others then
    if sqlerrm not like '%new row violates row-level security policy%' and sqlerrm not like '%row-level security%' then
      raise;
    end if;
  end;
end $$;

-- Practical lecturer can post the assigned practical slot.
do $$
begin
  perform set_config('app.user_id', '00000000-0000-4000-8000-000000000003', false);
  insert into public.timetable_changes(slot_id, on_date, new_room, new_start, new_end, note, posted_by)
  values ('11000000-0000-4000-8000-000000000003', '2026-11-10', 'Lab 3', '15:00', '17:00', 'A1 lab shifted', '00000000-0000-4000-8000-000000000003');
end $$;

-- Anonymous feedback is write-only for students.
do $$
begin
  perform set_config('app.user_id', '00000000-0000-4000-8000-000000000005', false);
  insert into public.feedback(division_id, body) values ('11111111-1111-4111-8111-111111111111', 'Need more projector time in Lab 2.');
  begin
    if (select count(*) from public.feedback) <> 0 then
      raise exception 'student can read feedback';
    end if;
  exception when insufficient_privilege then
    -- expected: students have no SELECT grant on anonymous feedback
    null;
  end;
end $$;

-- Admin can read feedback and audit log; student cannot.
do $$
begin
  perform set_config('app.user_id', '00000000-0000-4000-8000-000000000001', false);
  if (select count(*) from public.feedback) < 1 then
    raise exception 'admin cannot read feedback';
  end if;
  if (select count(*) from public.audit_log) < 1 then
    raise exception 'admin cannot read audit log';
  end if;
end $$;

do $$
begin
  perform set_config('app.user_id', '00000000-0000-4000-8000-000000000005', false);
  begin
    if (select count(*) from public.audit_log) <> 0 then
      raise exception 'student can read audit log';
    end if;
  exception when insufficient_privilege then
    -- expected: students have no SELECT grant on the audit log
    null;
  end;
end $$;
