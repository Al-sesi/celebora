-- =============================================================================
-- CELEBRA — PRIVATE MEDIA STORAGE
-- One private bucket. Files are never publicly addressable: the app hands out
-- short-lived signed URLs only after checking project privacy settings.
-- Owner writes are restricted to their own `<auth.uid()>/...` folder.
-- =============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'media',
  'media',
  false,
  83886080, -- 80 MB ceiling per object
  array[
    'image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif',
    'video/mp4', 'video/webm', 'video/quicktime'
  ]
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "media_objects_owner_select" on storage.objects;
create policy "media_objects_owner_select" on storage.objects
  for select to authenticated
  using (bucket_id = 'media' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "media_objects_owner_insert" on storage.objects;
create policy "media_objects_owner_insert" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'media' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "media_objects_owner_update" on storage.objects;
create policy "media_objects_owner_update" on storage.objects
  for update to authenticated
  using (bucket_id = 'media' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'media' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "media_objects_owner_delete" on storage.objects;
create policy "media_objects_owner_delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'media' and (storage.foldername(name))[1] = auth.uid()::text);
