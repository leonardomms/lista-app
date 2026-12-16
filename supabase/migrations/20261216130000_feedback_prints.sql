-- Prints anexados em "Enviar sugestão": bucket privado, cada pessoa envia só para a própria pasta.
-- Leitura: painel do Supabase (Storage → feedback) ou admin do app.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('feedback', 'feedback', false, 2097152, array['image/jpeg'])
on conflict (id) do nothing;

create policy "enviar print na propria pasta" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'feedback' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "admin do app ve os prints" on storage.objects
  for select to authenticated
  using (bucket_id = 'feedback' and public.is_app_admin());
