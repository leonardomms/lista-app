-- Convite com prazo e limite de pessoas. Antes, o link do ambiente valia para sempre e para qualquer um:
-- quem recebesse podia repassar. Agora cada link vale 48 h e para até 10 pessoas novas, e o admin
-- encerra quando quiser. Quem já é membro reabre o link sem gastar vaga.
alter table public.envs
  add column invite_expires_at timestamptz,            -- null = sem convite ativo (links antigos deixam de valer)
  add column invite_max        int not null default 10,
  add column invite_uses       int not null default 0;
-- as colunas novas só mudam pelas funções abaixo (o grant de update em envs não as inclui)

create or replace function public.join_env(token text) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  e uuid;
  m env_members%rowtype;
begin
  if auth.uid() is null then raise exception 'nao_autenticado'; end if;
  select id into e from envs where invite_token = token;
  if e is null then raise exception 'convite_invalido'; end if;
  select * into m from env_members where env_id = e and user_id = auth.uid();
  if found and m.removed then raise exception 'removido'; end if;
  if found then return e; end if;
  -- reserva a vaga de forma atômica (dois convidados ao mesmo tempo não passam do limite)
  update envs set invite_uses = invite_uses + 1
   where id = e and invite_expires_at > now() and invite_uses < invite_max;
  if not found then
    if exists (select 1 from envs where id = e and invite_expires_at > now()) then raise exception 'convite_lotado'; end if;
    raise exception 'convite_expirado';
  end if;
  insert into env_members (env_id, user_id, role) values (e, auth.uid(), 'member');
  return e;
end $$;

-- gera (ou renova) o convite: link novo, 48 h, 10 vagas. Só admin. Devolve o token.
create or replace function public.novo_convite(e uuid) returns text
language plpgsql security definer set search_path = public as $$
declare t text;
begin
  if not is_admin(e) then raise exception 'sem_permissao'; end if;
  t := encode(extensions.gen_random_bytes(16), 'hex');
  update envs set invite_token = t, invite_expires_at = now() + interval '48 hours', invite_max = 10, invite_uses = 0
   where id = e;
  return t;
end $$;

-- encerra o convite na hora (o link deixa de funcionar). Só admin.
create or replace function public.encerrar_convite(e uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_admin(e) then raise exception 'sem_permissao'; end if;
  update envs set invite_expires_at = now() where id = e;
end $$;

grant execute on function public.novo_convite(uuid) to authenticated;
grant execute on function public.encerrar_convite(uuid) to authenticated;
-- rotate_invite (versão antiga, sem prazo) não é mais usada pelo app
revoke execute on function public.rotate_invite(uuid) from authenticated, anon, public;
