-- Private buckets and storage policies. No-op outside Supabase where storage does not exist.
-- Paths:
--   documents/{division_id}/{uploader_id}/{file}
--   print-files/{division_id}/{job_id}/{file}
--   proofs/{division_id}/{payment_id}/{file}

do $$ begin
  if exists (select 1 from pg_namespace where nspname = 'storage') then
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    values
      ('documents', 'documents', false, 10485760, array['application/pdf','application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/vnd.openxmlformats-officedocument.presentationml.presentation','image/png','image/jpeg']),
      ('print-files', 'print-files', false, 10485760, array['application/pdf','application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/vnd.openxmlformats-officedocument.presentationml.presentation','image/png','image/jpeg']),
      ('proofs', 'proofs', false, 5242880, array['image/png','image/jpeg','application/pdf'])
    on conflict (id) do nothing;
  end if;
end $$;

do $$ begin
  if not exists (select 1 from pg_namespace where nspname = 'storage') then
    return;
  end if;

  execute 'drop policy if exists "users upload documents to own division path" on storage.objects';
  execute 'create policy "users upload documents to own division path" on storage.objects for insert to authenticated with check (
    bucket_id = ''documents''
    and (storage.foldername(name))[1] = public.my_division()::text
    and (storage.foldername(name))[2] = auth.uid()::text
  )';

  execute 'drop policy if exists "authorized document downloads" on storage.objects';
  execute 'create policy "authorized document downloads" on storage.objects for select to authenticated using (
    bucket_id = ''documents'' and public.can_download_document(name)
  )';

  execute 'drop policy if exists "owners delete pending uploads" on storage.objects';
  execute 'create policy "owners delete pending uploads" on storage.objects for delete to authenticated using (
    bucket_id = ''documents''
    and (storage.foldername(name))[2] = auth.uid()::text
  )';

  execute 'drop policy if exists "print job participants upload files" on storage.objects';
  execute 'create policy "print job participants upload files" on storage.objects for insert to authenticated with check (
    bucket_id = ''print-files''
    and (storage.foldername(name))[1] = public.my_division()::text
  )';

  execute 'drop policy if exists "authorized print file downloads" on storage.objects';
  execute 'create policy "authorized print file downloads" on storage.objects for select to authenticated using (
    bucket_id = ''print-files'' and public.can_download_print_file(name)
  )';

  execute 'drop policy if exists "print participants upload proofs" on storage.objects';
  execute 'create policy "print participants upload proofs" on storage.objects for insert to authenticated with check (
    bucket_id = ''proofs''
    and (storage.foldername(name))[1] = public.my_division()::text
  )';

  execute 'drop policy if exists "payment participants read proofs" on storage.objects';
  execute 'create policy "payment participants read proofs" on storage.objects for select to authenticated using (
    bucket_id = ''proofs'' and public.can_download_proof(name)
  )';
end $$;
