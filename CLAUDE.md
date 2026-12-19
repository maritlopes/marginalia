# Marginália — memória do projeto

App de leitura (PWA) do Clube Marginália, em português do Brasil. Site: clubemarginalia.com.br
(GitHub Pages; o workflow `.github/workflows/deploy.yml` publica a cada push na `main`).
A dona do projeto não é programadora: explique em linguagem simples, faça o merge quando ela pedir
e confirme antes de mexer no banco de produção.

## Como o código funciona
- React 18 + Vite, mas os arquivos conversam por **globais no `window`** (ordem de carga em `src/main.jsx`):
  `lib/storage.jsx` (estado em localStorage, objeto `MG`) → `tokens.jsx` → `data.jsx` → `home-variants.jsx`
  (Home, calendário, cartão do dia, O que ficou) → `screens.jsx` (livro, Diário, biblioteca, acervo,
  Retrospectiva, círculos, desafios) → `lib/cloud.jsx` (Supabase) → `src/app-main.jsx` (rotas).
- **A cada mudança visível, suba a versão do cache em `sw.js`** (`marginalia-vNNN`), senão o celular fica com a versão velha.
- Build: `npx vite build`. Testes de tela: Playwright com Chromium já instalado; abrir `/?app=1` (sem isso a raiz vai para `/clube/`).
- Datas: use `diaLocal`, `inicioDoDia`, `fimDoDia` (em `lib/storage.jsx`). Nunca `new Date('AAAA-MM-DD')` nem `toISOString().slice(0,10)` para dias (fuso de Brasília).

## Dados e sincronização
- Estado único `marginalia.v1` (books, notes, readingLog, ficou, challenges, progress, prefs…), sincronizado
  inteiro na tabela `marginalia_state` (Supabase, projeto `rpsiewnsvqpeadwaqsib`).
- `lib/cloud.jsx`: todo envio **puxa e mescla antes** de subir; falha de leitura nunca é tratada como nuvem vazia.
  Listas unidas por id (vence o `updatedAt` do item); apagar é **lápide** (`deleted:true`), nunca remover do array.
  Diário (`d_<data>`) mesclado livro a livro; chaves inteiras (`dailyGoal`, `clubeAjustes`, `joinedGrupos`,
  `joinedDesafios`) pelo carimbo em `_carimbos`.
- Gatilho `protect_marginalia_state` no banco impede zerar books/notes/challenges/readingLog/ficou/progress/ecos.
- Backup diário: `take_daily_snapshot()` às 06:00 UTC (cron), guarda 30 dias em `db_snapshots`.

## "O que ficou" (diário de sentimentos)
- Um registro por livro por dia: sentimento (até **60 palavras**) + frase opcional. Aparece no cartão do dia
  (recolhido até tocar no livro), na aba **Diário** do livro (que absorveu as antigas Notas) e em
  "O ano em frases" na Retrospectiva.
- Entrada direta do Claude: skill `skills/o-que-ficou/SKILL.md` (instalada à parte na conta da dona) chama
  `select public.ficou_enviar(email, dia, título, sentimento, frase)` → tabela `ficou_inbox` → o app busca ao
  sincronizar e marca como recebido. SQL em `sql/ficou-inbox.sql`. Para as outras pessoas: "Trazer de outra margem" (colar texto).

## "Onde paramos" (marcador dos projetos de leitura)
- Os projetos de leitura do claude.ai fecham toda nota com o bloco "ONDE PARAMOS — <slug>" e o mandam sozinhos por
  `select public.marcador_enviar(email, dia, título, onde, página, da_última_vez, últimos_capítulos, pergunta)` → tabela
  `marcador_inbox` (SQL em `sql/marcador-inbox.sql`). O app (`pullMarcadorInbox` em `lib/cloud.jsx`) aplica com
  `MG.aplicarMarcador`: página só AVANÇA (nunca volta; livro lido não mexe), a diferença entra no diário do dia (`src:'claude'`),
  `chapter` recebe o "onde" e o cartão **Onde paramos** (`book.ondeParamos`) aparece na aba Sobre do livro. Marcador mais
  antigo que o cartão não o substitui. Livro não achado fica na caixa (window.__marcadorPendentes).
- A conversa (e o "onde paramos") mora nos PROJETOS do claude.ai, não no app: o cartão leva de volta ao projeto
  ("Continuar no projeto de leitura ↗"). Links em `PROJETOS_LEITURA` (data.jsx) por título; `projetoDeLeitura(book)` casa
  pelo título (igual ou começando pelo do projeto) e o campo `projetoUrl` de Editar livro vence a lista. Livro lido mostra
  "Projeto de leitura" com o link; livro sem projeto não mostra cartão. Projeto novo → acrescentar na lista.
- Caminho de volta: na abertura de cada conversa (e quando ela pergunta onde estamos) o projeto consulta, só leitura,
  `select public.leitura_no_app(email, título)` (SQL em `sql/leitura-no-app.sql`) → página atual, total, %, capítulo e último
  dia do diário daquele livro no app; se o app estiver à frente do último marcador, o projeto diz "No app você está na pág X".

## Cards do livro (Personagens · O autor · Enredo)
- Os projetos de leitura mandam os três cards UMA VEZ (na primeira conversa do projeto; de novo só se ela pedir
  "manda os cards" ou se houver erro) por `select public.cards_enviar(email, título, tipo, até_onde, conteúdo::jsonb)` →
  tabela `cards_inbox` (SQL em `sql/cards-inbox.sql`; tipo `personagens` | `autor` | `enredo`; JSON de texto, sem HTML —
  a função recusa `<`). Decisão dela (08/12/2026): cards ESTÁVEIS e sem spoilers, em vez de atualizar a cada capítulo.
  Formatos: personagens = ELENCO COMPLETO, cada um só como entra na história
  `{grupos:[{nome, personagens:[{nome, outros_nomes[], primeira_vez, quem, liga_se}]}]}`;
  autor `{nome, datas, resumo, para_esta_obra, fatos[]}`; enredo = sinopse de contracapa `{sinopse}`
  (a lista antiga `{capitulos:[{onde, resumo}]}` ainda é aceita e mostrada).
- O app (`pullCardsInbox` em `lib/cloud.jsx`, no login e ao voltar ao app) aplica com `MG.aplicarCard`: limpa tudo para texto,
  guarda só a versão mais recente de cada tipo em `book.cards[tipo]` ({ateOnde, conteudo, enviadoEm}); envio mais antigo não
  substitui. Componente `CardsDoLivro` (screens.jsx) logo abaixo do Onde paramos, na aba Sobre: três pílulas que começam RECOLHIDAS (toque abre, novo toque recolhe; pedido dela 09/12/2026); personagens por
  grupo (toque abre ligações, "até agora" se houver e onde aparece); enredo mostra a sinopse.
- Sem spoiler é responsabilidade do projeto; o app só mostra o que chegou.

## O Mundo em Livros (globo dos países lidos)
- Projeto contínuo e PESSOAL (decisão dela, 19/12/2026): cada livro lido acende o país do AUTOR ("a voz de quem escreve",
  não onde a história se passa). Tela `ScreenMundo` (`mundo.jsx`, rota `mundo`), aberta pelo portal na Home e pelo cartão na Biblioteca.
- País do livro: `book.country` (campo "País do autor" em Editar livro) vence; senão o dicionário `AUTOR_PAIS`
  (`lib/mundo-paises.jsx`); senão o país do Nobel. Autor novo sem país → aparece em "Sem país" na tela; acrescentar no dicionário.
- País GRAVADO no livro (pedido dela 19/12/2026: "sempre que passar por um livro sem essa informação, a gente coloca"):
  `enrichPais` (lib/storage.jsx) preenche `country` + `countryAuto:true` ao adicionar/editar livro; o que ela escreve vence.
  Ficha do livro mostra "🌐 País · continente" ou o botão "Marcar o país do autor". `MG.backfillPaises()` roda UMA vez por
  aparelho depois do sync do login (flag `mg_pais_backfill_v1`) só para Estante e lidos.
- 195 países (ONU + Vaticano + Palestina) com continente em `MUNDO_PAISES`; Taiwan e Kosovo acendem mas não contam.
  Mapa `world-atlas` 50m (d3-geo + topojson-client), baixado só ao abrir a tela.
- "Próxima fronteira": livros que ela JÁ TEM (owned) de países ainda não acesos, ordenados por estante, tradições que mais leu
  (peso da nota), continente novo e Nobel.
- Desafio do ano: meta 12, 20 ou 24. Decisão dela (19/12/2026): **12 — um país novo por mês, no mínimo** (há os projetos Japão,
  Rússia e um-livro-de-cada-Nobel); o roteiro é SUGESTÃO, qualquer país novo vale e o que passar da meta também conta.
  Roteiro mês a mês montado UMA vez a partir da Próxima fronteira, variando continentes, guardado em `mundoDesafio`
  (chave inteira com carimbo em `_carimbos`; `MG.get/setMundoDesafio`); "trocar" substitui um país. Conta qualquer país novo
  do ano (primeiro livro lido com data no ano), mesmo fora do roteiro. Em dezembro, planeja o ano seguinte.
- A viagem: datas iguais às da Retrospectiva (fim; sem fim, o início; sem nenhum, só o ano; sem nada = "antes dos registros").
  País com livro sem data conta como conquistado antes dos registros. "Reviver a viagem" passa por TODOS os livros lidos, na
  ordem (chegada ✦ / de volta / ainda lá, com arco da rota); "Diário de viagem" agrupa as paradas por mês.

## Decisões de texto
- **Círculos** (não "Grupos"); "clube" só para a Marginália; **a** Marginália; linguagem **neutra**.
- Convite da Maratona Nobel **adormecido** até `2027-07-01` (`MARATONA_CONVITE` em `screens.jsx` e
  `data-convite-desde` em `clube/index.html`). Quando voltar, revisar o texto para a edição de 2027.

## Histórico
- 2026-11-04: calendário por meses + cartão do dia; Retrospectiva tocável e "O ano em frases"; O que ficou + skill;
  Diário único; constância; auditoria completa (dados, datas, banco, textos). PRs #2 a #11.

## Ideias em espera
- Ritmo do clube nos Círculos ("você está N páginas à frente da meta do clube").
- Comparar anos na Retrospectiva.
- Avaliar se quem ainda não foi aprovado pode criar círculo / entrar por código de convite (`create_group`, `join_group`).
- "Começar do zero" ainda zera livros sem lápide (o gatilho do banco protege a nuvem).
