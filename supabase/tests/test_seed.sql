-- Demo auth fixtures for the local policy harness.
-- Runs after migrations; the auth trigger creates the profiles.

insert into auth.users(id, email, raw_user_meta_data)
values
  ('00000000-0000-4000-8000-000000000001', 'admin@example.edu', '{"full_name":"Priya Menon"}'),
  ('00000000-0000-4000-8000-000000000002', 'arjun@example.edu', '{"full_name":"Dr. Arjun Rao"}'),
  ('00000000-0000-4000-8000-000000000003', 'kavita@example.edu', '{"full_name":"Ms. Kavita Iyer"}'),
  ('00000000-0000-4000-8000-000000000004', 'neha@example.edu', '{"full_name":"Neha Kulkarni"}'),
  ('00000000-0000-4000-8000-000000000005', 'aarav@example.edu', '{"full_name":"Aarav Shah"}'),
  ('00000000-0000-4000-8000-000000000006', 'ishita@example.edu', '{"full_name":"Ishita Nair"}'),
  ('00000000-0000-4000-8000-000000000007', 'rohan@example.edu', '{"full_name":"Rohan Mehta"}'),
  ('00000000-0000-4000-8000-000000000008', 'sneha@example.edu', '{"full_name":"Sneha Patil"}');

update public.profiles
set role = 'admin', division_id = null, batch_id = null
where id = '00000000-0000-4000-8000-000000000001';

update public.profiles
set role = 'lecturer', division_id = '11111111-1111-4111-8111-111111111111', batch_id = null
where id = '00000000-0000-4000-8000-000000000002';

update public.profiles
set role = 'practical_lecturer', division_id = '11111111-1111-4111-8111-111111111111', batch_id = null
where id = '00000000-0000-4000-8000-000000000003';

update public.profiles
set role = 'cr', division_id = '11111111-1111-4111-8111-111111111111', batch_id = 'a1a1a1a1-a1a1-4a1a-8a1a-a1a1a1a1a1a1', upi_id = 'neha@upi'
where id = '00000000-0000-4000-8000-000000000004';

update public.profiles
set role = 'student', division_id = '11111111-1111-4111-8111-111111111111', batch_id = 'a1a1a1a1-a1a1-4a1a-8a1a-a1a1a1a1a1a1', upi_id = 'aarav@upi'
where id = '00000000-0000-4000-8000-000000000005';

update public.profiles
set role = 'student', division_id = '11111111-1111-4111-8111-111111111111', batch_id = 'a1a1a1a1-a1a1-4a1a-8a1a-a1a1a1a1a1a1', upi_id = 'ishita@upi'
where id = '00000000-0000-4000-8000-000000000006';

update public.profiles
set role = 'student', division_id = '11111111-1111-4111-8111-111111111111', batch_id = 'a2a2a2a2-a2a2-4a2a-8a2a-a2a2a2a2a2a2', upi_id = 'rohan@upi'
where id = '00000000-0000-4000-8000-000000000007';

update public.profiles
set role = 'student', division_id = '11111111-1111-4111-8111-111111111111', batch_id = 'a1a1a1a1-a1a1-4a1a-8a1a-a1a1a1a1a1a1', upi_id = 'sneha@upi'
where id = '00000000-0000-4000-8000-000000000008';

insert into public.lecturer_assignments(lecturer_id, subject_id, division_id, batch_id, kind)
values
  ('00000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111111', null, 'theory'),
  ('00000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000005', '11111111-1111-4111-8111-111111111111', 'a1a1a1a1-a1a1-4a1a-8a1a-a1a1a1a1a1a1', 'practical');

insert into public.timetable_slots(id, subject_id, division_id, batch_id, lecturer_id, weekday, start_time, end_time, room)
values
  ('11000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111111', null, '00000000-0000-4000-8000-000000000002', 1, '09:00', '10:00', '302'),
  ('11000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000005', '11111111-1111-4111-8111-111111111111', 'a1a1a1a1-a1a1-4a1a-8a1a-a1a1a1a1a1a1', '00000000-0000-4000-8000-000000000003', 1, '14:00', '16:00', 'Lab 2');
