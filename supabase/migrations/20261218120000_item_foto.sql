-- Foto do item: caminho no bucket privado "itens" (<env_id>/<arquivo>.jpg). Só membro ativo do ambiente envia, vê e apaga.
alter table public.items add column photo text
  check (photo is null or (starts_with(photo, env_id::text || '/') and photo ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.jpg$'));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('itens', 'itens', false, 1048576, array['image/jpeg'])
on conflict (id) do nothing;

-- compara como texto (sem cast para uuid): nome de pasta inválido só não casa
create policy "membro envia foto de item" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'itens' and exists (select 1 from public.env_members m
    where m.env_id::text = (storage.foldername(name))[1] and m.user_id = auth.uid() and not m.removed));
create policy "membro ve foto de item" on storage.objects
  for select to authenticated
  using (bucket_id = 'itens' and exists (select 1 from public.env_members m
    where m.env_id::text = (storage.foldername(name))[1] and m.user_id = auth.uid() and not m.removed));
create policy "membro apaga foto de item" on storage.objects
  for delete to authenticated
  using (bucket_id = 'itens' and exists (select 1 from public.env_members m
    where m.env_id::text = (storage.foldername(name))[1] and m.user_id = auth.uid() and not m.removed));
