-- Quem é o único membro ativo pode apagar o ambiente (antes só o criador; se ele saísse, ninguém apagava).
-- Listas, itens, histórico, preços e notas saem junto (on delete cascade).
create policy "unico membro apaga o ambiente" on public.envs
  for delete using (
    public.is_member(id) and not exists (
      select 1 from public.env_members m
      where m.env_id = envs.id and m.user_id <> auth.uid() and not m.removed));
