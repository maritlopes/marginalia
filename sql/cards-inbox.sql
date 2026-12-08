-- CARDS DO LIVRO (Personagens · O autor · Enredo até aqui): caixa de entrada (aplicada no Supabase
-- em 2026-12-08, migração "cards_inbox"). Mesmo desenho do marcador_inbox: os projetos de leitura do
-- claude.ai gravam aqui SÓ pela função cards_enviar (pelo conector, com acesso de administradora;
-- anon/authenticated não podem chamá-la). Conteúdo é JSON estruturado de TEXTO (nunca HTML); o app
-- mostra como texto. O projeto manda o card INTEIRO; o app guarda só a versão mais recente de cada
-- tipo no livro e marca consumed_at.
--
-- Formatos (campos de texto; os opcionais podem faltar):
--   personagens: {"grupos":[{"nome":"Família Rostov","personagens":[{"nome":"Natacha Rostova",
--                 "outros_nomes":["Natacha","Natália Ilínitchna"],"primeira_vez":"Livro 1, Parte 1, Cap. 7",
--                 "quem":"…","liga_se":"filha de…; amiga de…","ate_agora":"…"}]}]}
--   autor:       {"nome":"Liev Tolstói","datas":"Iásnaia Poliana, 1828 – Astápovo, 1910",
--                 "resumo":"…","para_esta_obra":"…","fatos":["…","…"]}
--   enredo:      {"sinopse":"…"}  — sinopse de contracapa, sem spoilers (desde 2026-12-08, pedido dela: cards estáveis,
--                 enviados uma vez). Ainda aceito: {"capitulos":[{"onde":"Cap. 1","resumo":"…"}, …]}.
--   personagens: desde 2026-12-08 é o ELENCO COMPLETO, cada um só como entra na história (sem "ate_agora").
create table if not exists public.cards_inbox (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  book_title text not null check (char_length(book_title) between 1 and 300),
  tipo text not null check (tipo in ('personagens', 'autor', 'enredo')),
  ate_onde text not null default '' check (char_length(ate_onde) <= 300),   -- até onde o card vai (sem spoiler)
  conteudo jsonb not null check (jsonb_typeof(conteudo) = 'object' and octet_length(conteudo::text) <= 80000),
  origem text not null default 'claude',
  created_at timestamptz not null default now(),
  consumed_at timestamptz
);
create index if not exists cards_inbox_pendentes on public.cards_inbox (user_id) where consumed_at is null;

alter table public.cards_inbox enable row level security;
create policy "cards_inbox: dona lê" on public.cards_inbox for select to authenticated
  using (user_id = auth.uid());
create policy "cards_inbox: dona marca recebido" on public.cards_inbox for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

create or replace function public.cards_enviar(
  p_email text, p_book_title text, p_tipo text, p_ate_onde text, p_conteudo jsonb
) returns uuid
language plpgsql security definer set search_path = public, auth
as $$
declare
  v_user uuid;
  v_id uuid;
  v_tipo text := lower(btrim(coalesce(p_tipo, '')));
  v_g jsonb;
begin
  select id into v_user from auth.users where lower(email) = lower(btrim(p_email)) limit 1;
  if v_user is null then raise exception 'Leitora não encontrada para o e-mail %', p_email; end if;
  if btrim(coalesce(p_book_title, '')) = '' then raise exception 'Falta o título do livro'; end if;
  if v_tipo not in ('personagens', 'autor', 'enredo') then
    raise exception 'Tipo de card inválido: % (use personagens, autor ou enredo)', p_tipo;
  end if;
  if p_conteudo is null or jsonb_typeof(p_conteudo) <> 'object' then raise exception 'O conteúdo deve ser um objeto JSON'; end if;
  if octet_length(p_conteudo::text) > 80000 then raise exception 'Card grande demais (máx. 80 mil caracteres)'; end if;
  if position('<' in p_conteudo::text) > 0 then raise exception 'O card vai em texto, sem HTML (tire os sinais < >)'; end if;

  if v_tipo = 'personagens' then
    if jsonb_typeof(p_conteudo->'grupos') <> 'array' or jsonb_array_length(p_conteudo->'grupos') = 0 then
      raise exception 'Personagens: falta "grupos" (lista de {nome, personagens:[…]})';
    end if;
    for v_g in select * from jsonb_array_elements(p_conteudo->'grupos') loop
      if jsonb_typeof(v_g->'personagens') <> 'array' then
        raise exception 'Personagens: cada grupo precisa de "personagens" (lista)';
      end if;
      if exists (select 1 from jsonb_array_elements(v_g->'personagens') x
                 where jsonb_typeof(x) <> 'object' or btrim(coalesce(x->>'nome', '')) = '') then
        raise exception 'Personagens: cada personagem precisa de "nome"';
      end if;
    end loop;
  elsif v_tipo = 'autor' then
    if btrim(coalesce(p_conteudo->>'nome', '')) = '' or btrim(coalesce(p_conteudo->>'resumo', '')) = '' then
      raise exception 'Autor: faltam "nome" e "resumo"';
    end if;
  else
    -- enredo: de preferência a SINOPSE sem spoilers (texto); a lista por capítulo continua aceita
    if btrim(coalesce(p_conteudo->>'sinopse', '')) = '' then
      if jsonb_typeof(p_conteudo->'capitulos') is distinct from 'array' or jsonb_array_length(p_conteudo->'capitulos') = 0 then
        raise exception 'Enredo: falta "sinopse" (texto)';
      end if;
      if exists (select 1 from jsonb_array_elements(p_conteudo->'capitulos') x
                 where jsonb_typeof(x) <> 'object' or btrim(coalesce(x->>'resumo', '')) = '') then
        raise exception 'Enredo: cada capítulo precisa de "resumo"';
      end if;
    end if;
  end if;

  insert into public.cards_inbox (user_id, book_title, tipo, ate_onde, conteudo)
  values (v_user, btrim(p_book_title), v_tipo, btrim(coalesce(p_ate_onde, '')), p_conteudo)
  returning id into v_id;
  return v_id;
end;
$$;
revoke all on function public.cards_enviar(text, text, text, text, jsonb) from public, anon, authenticated;
