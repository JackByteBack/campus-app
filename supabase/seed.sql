-- Demo seed for a TCET/BCA pilot. Safe to run after migrations.
-- Does not create auth users; create them in Supabase Auth, then update roles/divisions as needed.

insert into public.divisions(id, department, year, name)
values
  ('11111111-1111-4111-8111-111111111111', 'BCA', 3, 'A'),
  ('22222222-2222-4222-8222-222222222222', 'BCA', 3, 'B')
on conflict (department, year, name) do nothing;

insert into public.batches(id, division_id, name)
values
  ('a1a1a1a1-a1a1-4a1a-8a1a-a1a1a1a1a1a1', '11111111-1111-4111-8111-111111111111', 'A1'),
  ('a2a2a2a2-a2a2-4a2a-8a2a-a2a2a2a2a2a2', '11111111-1111-4111-8111-111111111111', 'A2'),
  ('a3a3a3a3-a3a3-4a3a-8a3a-a3a3a3a3a3a3', '11111111-1111-4111-8111-111111111111', 'A3'),
  ('b1b1b1b1-b1b1-4b1b-8b1b-b1b1b1b1b1b1', '22222222-2222-4222-8222-222222222222', 'B1'),
  ('b2b2b2b2-b2b2-4b2b-8b2b-b2b2b2b2b2b2', '22222222-2222-4222-8222-222222222222', 'B2'),
  ('b3b3b3b3-b3b3-4b3b-8b3b-b3b3b3b3b3b3', '22222222-2222-4222-8222-222222222222', 'B3')
on conflict (division_id, name) do nothing;

insert into public.subjects(id, name, code, division_id)
values
  ('10000000-0000-4000-8000-000000000001', 'Web Technology', 'BCA301', '11111111-1111-4111-8111-111111111111'),
  ('10000000-0000-4000-8000-000000000002', 'Database Systems', 'BCA302', '11111111-1111-4111-8111-111111111111'),
  ('10000000-0000-4000-8000-000000000003', 'Java Programming', 'BCA303', '11111111-1111-4111-8111-111111111111'),
  ('10000000-0000-4000-8000-000000000004', 'Software Engineering', 'BCA304', '11111111-1111-4111-8111-111111111111'),
  ('10000000-0000-4000-8000-000000000005', 'Web Technology Lab', 'BCA301L', '11111111-1111-4111-8111-111111111111')
on conflict (division_id, code) do nothing;
