-- CMS multimedia: almacenamiento público de medios editoriales.
-- El contenido y sus metadatos siguen protegidos por RLS en editorial_content.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'editorial-media',
  'editorial-media',
  true,
  52428800,
  array['image/jpeg','image/png','image/webp','image/gif','image/avif','video/mp4','video/webm','video/quicktime']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public can view editorial media" on storage.objects;
create policy "Public can view editorial media"
on storage.objects for select
to anon, authenticated
using (bucket_id = 'editorial-media');

drop policy if exists "Admins upload editorial media" on storage.objects;
create policy "Admins upload editorial media"
on storage.objects for insert
to authenticated
with check (bucket_id = 'editorial-media' and public.current_user_is_admin());

drop policy if exists "Admins update editorial media" on storage.objects;
create policy "Admins update editorial media"
on storage.objects for update
to authenticated
using (bucket_id = 'editorial-media' and public.current_user_is_admin())
with check (bucket_id = 'editorial-media' and public.current_user_is_admin());

drop policy if exists "Admins delete editorial media" on storage.objects;
create policy "Admins delete editorial media"
on storage.objects for delete
to authenticated
using (bucket_id = 'editorial-media' and public.current_user_is_admin());
