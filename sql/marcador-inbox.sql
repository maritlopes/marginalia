-- ONDE PARAMOS (marcador de leitura): caixa de entrada (aplicada no Supabase em 2026-12-08,
-- migração "marcador_inbox"). Mesmo desenho do ficou_inbox: os projetos de leitura do claude.ai
-- gravam aqui SÓ pela função marcador_enviar (pelo conector, com acesso de administradora;
-- anon/authenticated não podem chamá-la). O app da leitora lê o que é dela (RLS), atualiza o
-- "Onde estou" do livro, soma no diário as páginas novas, guarda o cartão "Onde paramos" e marca consumed_at.
create table if not exists public.marcador_inbox (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null,
  book_title text not null check (char_length(book_title) between 1 and 300),
  onde text not null default '' check (char_length(onde) <= 300),          -- divisão do livro (parte/capítulo/canto)
  pagina int check (pagina is null or (pagina >= 0 and pagina <= 20000)),
  da_ultima_vez text not null default '' check (char_length(da_ultima_vez) <= 1500),
  ultimos_capitulos text not null default '' check (char_length(ultimos_capitulos) <= 2000),
  pergunta text not null default '' check (char_length(pergunta) <= 600),
  origem text not null default 'claude',
  created_at timestamptz not null default now(),
  consumed_at timestamptz
);
create index if not exists marcador_inbox_pendentes on public.marcador_inbox (user_id) where consumed_at is null;

alter table public.marcador_inbox enable row level security;
create policy "marcador_inbox: dona lê" on public.marcador_inbox for select to authenticated
  using (user_id = auth.uid());
create policy "marcador_inbox: dona marca recebido" on public.marcador_inbox for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

create or replace function public.marcador_enviar(
  p_email text, p_day date, p_book_title text, p_onde text, p_pagina int default null,
  p_da_ultima_vez text default '', p_ultimos_capitulos text default '', p_pergunta text default ''
) returns uuid
language plpgsql security definer set search_path = public, auth
as $$
declare
  v_user uuid;
  v_id uuid;
  v_onde text := btrim(coalesce(p_onde, ''));
begin
  select id into v_user from auth.users where lower(email) = lower(btrim(p_email)) limit 1;
  if v_user is null then raise exception 'Leitora não encontrada para o e-mail %', p_email; end if;
  if btrim(coalesce(p_book_title, '')) = '' then raise exception 'Falta o título do livro'; end if;
  if v_onde = '' and p_pagina is null then raise exception 'Falta onde ela está (capítulo/parte ou página)'; end if;
  insert into public.marcador_inbox (user_id, day, book_title, onde, pagina, da_ultima_vez, ultimos_capitulos, pergunta)
  values (v_user, coalesce(p_day, current_date), btrim(p_book_title), v_onde, p_pagina,
          btrim(coalesce(p_da_ultima_vez, '')), btrim(coalesce(p_ultimos_capitulos, '')), btrim(coalesce(p_pergunta, '')))
  returning id into v_id;
  return v_id;
end;
$$;
revoke all on function public.marcador_enviar(text, date, text, text, int, text, text, text) from public, anon, authenticated;
