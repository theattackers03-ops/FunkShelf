insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('mod-covers', 'mod-covers', true, 5242880, array['image/jpeg','image/png','image/webp','image/avif'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

create policy "FunkShelf admin can upload mod covers"
on storage.objects for insert to authenticated
with check (bucket_id = 'mod-covers' and (select auth.uid()) = '9788f8b5-2f8f-4985-8a46-6fa6f8a786be'::uuid);

create policy "FunkShelf admin can delete mod covers"
on storage.objects for delete to authenticated
using (bucket_id = 'mod-covers' and (select auth.uid()) = '9788f8b5-2f8f-4985-8a46-6fa6f8a786be'::uuid);
