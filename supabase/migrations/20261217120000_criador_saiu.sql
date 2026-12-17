-- Quem criou o ambiente e saiu mantinha o poder do dono: continuava vendo o ambiente (e o link de convite)
-- e podia apagá-lo para todo mundo pela API, porque as policies olhavam só envs.created_by.
-- Agora só membro ativo vê o ambiente. O criador recém-criado vê por 1 minuto, só para o
-- "insert ... returning" funcionar (o trigger que o torna membro roda depois da checagem do RETURNING).
-- Apagar: só pela policy "unico membro apaga o ambiente" (20261216120000) ou por delete_account.
drop policy "criador apaga o ambiente" on public.envs;

drop policy "membros veem o ambiente" on public.envs;
create policy "membros veem o ambiente" on public.envs
  for select using (is_member(id) or (created_by = auth.uid() and created_at > now() - interval '1 minute'));
