-- LEITURA NO APP (aplicada no Supabase em 2026-12-08, migração "leitura_no_app").
-- O caminho de volta do marcador: na abertura de cada conversa, os projetos de leitura do claude.ai
-- consultam aqui a página que a leitora lançou no app depois do último ONDE PARAMOS. SÓ LEITURA:
-- não grava nada. Só pelo conector (revoke de anon/authenticated). Livro achado pelo título sem
-- acento/caixa/pontuação (igual, ou um contido no outro), preferindo o que está em leitura.
create or replace function public.leitura_no_app(p_email text, p_book_title text)
returns jsonb
language plpgsql stable security definer set search_path = public, auth
as $$
declare
  v_user uuid;
  v_data jsonb;
  v_book jsonb;
  v_ultimo text;
  v_norm text;
begin
  select id into v_user from auth.users where lower(email) = lower(btrim(p_email)) limit 1;
  if v_user is null then raise exception 'Leitora não encontrada para o e-mail %', p_email; end if;
  select data into v_data from public.marginalia_state where user_id = v_user;
  if v_data is null then return jsonb_build_object('achado', false, 'motivo', 'sem dados no app'); end if;
  v_norm := btrim(regexp_replace(regexp_replace(lower(translate(coalesce(p_book_title, ''),
    'ÁÀÂÃÄÉÈÊËÍÌÎÏÓÒÔÕÖÚÙÛÜÇÑáàâãäéèêëíìîïóòôõöúùûüçñ', 'AAAAAEEEEIIIIOOOOOUUUUCNaaaaaeeeeiiiiooooouuuucn')),
    '[^a-z0-9 ]+', ' ', 'g'), '\s+', ' ', 'g'));
  if v_norm = '' then raise exception 'Falta o título do livro'; end if;
  select b into v_book from (
    select e as b,
      btrim(regexp_replace(regexp_replace(lower(translate(coalesce(e->>'title', ''),
        'ÁÀÂÃÄÉÈÊËÍÌÎÏÓÒÔÕÖÚÙÛÜÇÑáàâãäéèêëíìîïóòôõöúùûüçñ', 'AAAAAEEEEIIIIOOOOOUUUUCNaaaaaeeeeiiiiooooouuuucn')),
        '[^a-z0-9 ]+', ' ', 'g'), '\s+', ' ', 'g')) as t
    from jsonb_array_elements(coalesce(v_data->'books', '[]'::jsonb)) e
    where coalesce((e->>'deleted')::boolean, false) = false
  ) x
  where x.t = v_norm or (length(x.t) > 2 and (position(x.t in v_norm) > 0 or position(v_norm in x.t) > 0))
  order by (x.t = v_norm) desc,
    case x.b->>'status' when 'reading' then 0 when 'paused' then 1 else 2 end
  limit 1;
  if v_book is null then return jsonb_build_object('achado', false, 'motivo', 'livro não encontrado no app'); end if;
  -- último dia do diário com páginas deste livro (registros vivos)
  select max(l->>'date') into v_ultimo
  from jsonb_array_elements(coalesce(v_data->'readingLog', '[]'::jsonb)) l
  where coalesce((l->>'deleted')::boolean, false) = false
    and (l->'books' ? (v_book->>'id') or l->>'bookId' = v_book->>'id');
  return jsonb_build_object(
    'achado', true,
    'titulo', v_book->>'title',
    'status', v_book->>'status',
    'pagina_atual', nullif(v_book->>'currentPage', '')::numeric,
    'paginas', nullif(v_book->>'pages', '')::numeric,
    'pct', nullif(v_book->>'pct', '')::numeric,
    'capitulo', v_book->>'chapter',
    'ultimo_registro', v_ultimo,
    'livro_atualizado_em', v_book->>'updatedAt'
  );
end;
$$;
revoke all on function public.leitura_no_app(text, text) from public, anon, authenticated;
