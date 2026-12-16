-- Excluir a própria conta (app: menu do avatar → "Excluir conta").
-- Ambiente só meu: apagado com tudo dentro. Ambiente com mais gente: fica; se eu era o dono ou o
-- único admin, outra pessoa assume. Sem isso, o "on delete cascade" de envs.created_by apagaria o
-- ambiente de todo mundo.
create function public.delete_account() returns void
language plpgsql security definer set search_path = public as $$
declare
  eu uuid := auth.uid();
  e record;
  herdeiro uuid;
begin
  if eu is null then raise exception 'nao_autenticado'; end if;
  for e in
    select id, created_by from envs
    where created_by = eu
       or id in (select env_id from env_members where user_id = eu and not removed)
    for update
  loop
    select user_id into herdeiro from env_members
      where env_id = e.id and user_id <> eu and not removed
      order by (role = 'admin') desc, joined_at limit 1;
    if herdeiro is null then
      delete from envs where id = e.id;
    else
      if e.created_by = eu then
        update envs set created_by = herdeiro where id = e.id;
        update env_members set creator = true, role = 'admin' where env_id = e.id and user_id = herdeiro;
      elsif not exists (select 1 from env_members where env_id = e.id and user_id <> eu and not removed and role = 'admin') then
        update env_members set role = 'admin' where env_id = e.id and user_id = herdeiro;
      end if;
    end if;
  end loop;
  -- perfil, participações e sugestões saem em cascata; os itens criados ficam sem autor
  delete from auth.users where id = eu;
end $$;
revoke all on function public.delete_account() from public, anon;
grant execute on function public.delete_account() to authenticated;

-- os prints das sugestões são apagados pelo app antes (o Storage não aceita delete por SQL)
create policy "ver os proprios prints" on storage.objects
  for select to authenticated
  using (bucket_id = 'feedback' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "apagar os proprios prints" on storage.objects
  for delete to authenticated
  using (bucket_id = 'feedback' and (storage.foldername(name))[1] = auth.uid()::text);
