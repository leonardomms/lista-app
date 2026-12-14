-- Correções da revisão de segurança.

-- 1) Quem foi removido não apaga o próprio registro (antes: apagava e entrava de novo com o mesmo convite).
drop policy "sair do ambiente ou admin readmitir" on public.env_members;
create policy "sair do ambiente ou admin readmitir" on public.env_members
  for delete using ((user_id = auth.uid() and not removed) or (public.is_admin(env_id) and not creator));

-- 2) Admin só altera as colunas que o app usa. Antes podia trocar created_by (virar dono e apagar o
--    ambiente), o invite_token, ou mover um registro de membro para outra pessoa/ambiente.
--    As funções security definer (rotate_invite, update_env_prefs, join_env) não são afetadas.
revoke update on public.envs from anon, authenticated;
grant update (name, custom_categories, category_overrides, learned, places, cat_places) on public.envs to authenticated;
revoke update on public.env_members from anon, authenticated;
grant update (role, removed) on public.env_members to authenticated;
