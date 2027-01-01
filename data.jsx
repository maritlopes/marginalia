// data.jsx — seeded content (PT-BR) for a personal study book club

// Capas reais via Open Library — usamos cover ID (mais confiável que ISBN).
// `?default=false` força 404 quando o arquivo de imagem não existe,
// ativando o fallback do BookCover (placeholder de papel).
const COVER = (id) => `https://covers.openlibrary.org/b/id/${id}-L.jpg?default=false`;

// status do livro:
//   'reading' — em leitura agora
//   'read'    — lido (em "Lidos")
//   'tbr'     — to-be-read / vou ler (em "TBR")
//   'paused'  — pausado, talvez voltar
const BOOK_STATUS = {
  reading: { id: 'reading', label: 'Lendo', color: '#B0533A' },
  read:    { id: 'read',    label: 'Lido',  color: '#5E6B3E' },
  tbr:     { id: 'tbr',     label: 'TBR',   color: '#C48A2C' },
  paused:  { id: 'paused',  label: 'Pausado', color: '#8A7E6B' },
};

// ─────────────────────────────────────────────────────────────
// AS TRÊS VISÕES DA BIBLIOTECA — eixos ortogonais sobre UM só livro
//   posse   →  owned : true  = tenho (Minha biblioteca / catálogo)
//                      false = Lista de desejos (quero comprar)
//   leitura →  status: null/ausente = dorme (só no catálogo)
//                      'tbr'=quero ler · 'reading'/'paused'=lendo · 'read'=lido
// A Estante de leitura é o subconjunto "aceso" (status ≠ null), curado e curto;
// o catálogo é a verdade e o histórico. Um livro pode estar em mais de uma visão.
// Retrocompat (migração virtual, sem reescrever dado): livro sem o campo `owned`
// conta como owned:true — todo livro antigo é um livro que a leitora tem.
// O desejo nasce com owned:false EXPLÍCITO; ao "comprar", vira owned:true (dorme).
// ─────────────────────────────────────────────────────────────
const SHELF_STATUS = ['reading', 'paused', 'tbr', 'read'];
function bookOwned(b)   { return !!b && b.owned !== false; }
function bookOnShelf(b) { return !!b && SHELF_STATUS.indexOf(b.status) !== -1; }
function bookDormant(b) { return bookOwned(b) && !bookOnShelf(b); } // no catálogo, ainda dorme
// MARCA DE LEITURA do acervo (campo `mark`: 'tbr'/'reading'/'read'): intenção que a
// leitora registra fora da Estante — ex.: marcando um laureado na /nobel/. Só vale
// enquanto o livro dorme (sem status); ao "tirar a poeira", vira status real + capa.
function bookMark(b) { return (b && bookDormant(b) && b.mark) ? b.mark : null; }
// Reparte uma lista de livros nas três visões (e nas seções da Estante),
// sem duplicar nenhum dado — tudo derivado dos eixos owned × status.
function libraryViews(books) {
  const bs = Array.isArray(books) ? books : [];
  return {
    desejos:  bs.filter(b => !bookOwned(b)),                              // Lista de desejos
    catalogo: bs.filter(bookOwned),                                      // Minha biblioteca (tudo que tem)
    estante:  bs.filter(bookOnShelf),                                    // Estante de leitura (aceso)
    dormem:   bs.filter(bookDormant),                                    // "Os que ainda dormem"
    lendo:    bs.filter(b => b.status === 'reading' || b.status === 'paused'),
    quero:    bs.filter(b => b.status === 'tbr'),
    lidos:    bs.filter(b => b.status === 'read'),
  };
}

const BOOK_CURRENT = {
  id: 'meditacoes',
  title: 'Meditações',
  author: 'Marco Aurélio',
  tone: 'terra',
  pages: 304,
  currentPage: 182,
  started: '12 mar',
  startedAt: '2026-03-12',
  theme: 'Estoicismo',
  pct: 60,
  status: 'reading',
  chapter: 'Livro IV — Sobre a natureza',
  blurb: 'Anotações pessoais do imperador romano sobre virtude, razão e a brevidade da vida.',
  nextSession: '22 abr · quinta · 20h',
  cover: COVER(13264786),  // Marco Aurélio — Meditações (edição PT-BR com louro)
};

// Os seeds (exceto Meditações) ficam com placeholders de papel — a busca
// automática do Open Library devolve falsos positivos com frequência (ISBNs
// reciclados, título parecido em livros diferentes). É mais honesto deixar
// o placeholder e a usuária trocar a capa quando quiser (clica → upload/URL).
const BOOKS = [
  BOOK_CURRENT,
  { id: 'etica', title: 'Ética a Nicômaco', author: 'Aristóteles', tone: 'olive', pct: 100, status: 'read', theme: 'Ética clássica', pages: 352, finishedAt: '2025-11-08' },
  { id: 'tao', title: 'Tao Te Ching', author: 'Lao Tsé', tone: 'cream', pct: 100, status: 'read', theme: 'Taoísmo', pages: 144, finishedAt: '2024-05-15' },
  { id: 'carta', title: 'Cartas a Lucílio', author: 'Sêneca', tone: 'ochre', pct: 35, status: 'paused', theme: 'Estoicismo', pages: 488, startedAt: '2026-02-01' },
  { id: 'rep', title: 'A República', author: 'Platão', tone: 'ink', pct: 0, status: 'tbr', theme: 'Filosofia política', pages: 512 },
  { id: 'bhag', title: 'Bhagavad Gita', author: 'Anônimo', tone: 'rose', pct: 0, status: 'tbr', theme: 'Espiritualidade', pages: 208 },
  { id: 'montaigne', title: 'Ensaios', author: 'Montaigne', tone: 'sage', pct: 0, status: 'tbr', theme: 'Humanismo', pages: 640 },
];

const NOTES = [
  {
    id: 'n1',
    book: 'Meditações',
    page: 176,
    chapter: 'IV, 3',
    kind: 'reflexão',
    text: 'Buscar retiros na natureza ou à beira-mar é desnecessário — pode-se, a qualquer hora, retirar-se para dentro de si mesmo. A fortaleza interior.',
    date: 'ontem',
  },
  {
    id: 'n2',
    book: 'Meditações',
    page: 162,
    chapter: 'IV, 17',
    kind: 'citação',
    text: 'Não vivas como se tivesses dez mil anos pela frente. A morte te espreita. Enquanto vives, enquanto é possível — sê bom.',
    date: 'ter, 15 abr',
  },
  {
    id: 'n3',
    book: 'Meditações',
    page: 148,
    chapter: 'III, 10',
    kind: 'pergunta',
    text: 'Por que Marco Aurélio insiste no exercício da morte? Cruzar com "Sobre a brevidade da vida" (Sêneca) p. 42.',
    date: 'sáb, 12 abr',
  },
  {
    id: 'n4',
    book: 'Meditações',
    page: 120,
    chapter: 'II, 11',
    kind: 'resumo',
    text: 'Livro II em 3 pontos: (1) a razão é o guia, (2) o tempo é emprestado, (3) a virtude é o único bem próprio.',
    date: 'qua, 9 abr',
  },
];

const THEMES_STUDY = [
  { id: 'estoi', title: 'Estoicismo', count: 3, color: 'terra', summary: 'Virtude, razão, aceitação do que não se controla.' },
  { id: 'etica', title: 'Ética da virtude', count: 2, color: 'olive', summary: 'Aristóteles e o caráter formado pelo hábito.' },
  { id: 'oriente', title: 'Filosofias do Oriente', count: 2, color: 'ochre', summary: 'Tao, Bhagavad Gita — não-ação e dever.' },
  { id: 'brev', title: 'Brevidade da vida', count: 4, color: 'rose', summary: 'Tema recorrente em Sêneca, Marco Aurélio, Montaigne.' },
];


const ACTIVITY = [
  { t: 'há 2h', text: '12 páginas lidas de Meditações', kind: 'read' },
  { t: 'ontem', text: 'Nova nota em IV, 3 — "fortaleza interior"', kind: 'note' },
  { t: 'ter', text: 'Tema "Brevidade da vida" cruzado com Sêneca', kind: 'link' },
  { t: 'sáb', text: 'Resumo do Livro III registrado', kind: 'summary' },
];

// ─────────────────────────────────────────────────────────────
// PONTES — ecos interdisciplinares (camada Marginália)
// Cada ponte conecta a passagem atual a filosofia / música / arte / cinema / história / literatura
// ─────────────────────────────────────────────────────────────
const PONTES = [
  {
    id: 'p1',
    cat: 'filosofia',
    where: 'Holanda · 1677',
    title: 'Ética, Parte V — De libertate humana',
    author: 'Spinoza',
    why: 'A "fortaleza interior" de Marco Aurélio prefigura a liberdade espinosista: livre é quem age pela razão, não pelas paixões externas.',
    quote: 'A mente humana é parte do intelecto infinito de Deus.',
    nivel: 'profundo',
  },
  {
    id: 'p2',
    cat: 'filosofia',
    where: 'Roma · ~65 d.C.',
    title: 'Cartas a Lucílio, Carta 28',
    author: 'Sêneca',
    why: 'Mesmo gesto: você leva a si mesmo para todo lugar — não é a viagem que cura, é o trabalho interior.',
    quote: 'Animum debes mutare, non caelum.',
    nivel: 'todos',
  },
  {
    id: 'p3',
    cat: 'literatura',
    where: 'Índia · séc. II a.C.',
    title: 'Bhagavad Gita, cap. II',
    author: 'Anônimo',
    why: 'Krishna ensina a Arjuna a "ação sem apego ao fruto" — o estoicismo encontra seu paralelo oriental no karma yoga.',
    quote: 'Cumpre o dever; renuncia ao fruto da ação.',
    nivel: 'intermediario',
  },
  {
    id: 'p4',
    cat: 'musica',
    where: 'Alemanha · 1824',
    title: 'Sinfonia nº 9 — Adagio molto e cantabile',
    author: 'Beethoven',
    why: 'A serenidade que Marco Aurélio descreve como "boa ordem da mente" tem som — meditação melódica, hino interior antes do júbilo coletivo.',
    spotify: true,
    nivel: 'todos',
  },
  {
    id: 'p5',
    cat: 'arte',
    where: 'Itália · 1514',
    title: 'São Jerônimo no estúdio',
    author: 'Albrecht Dürer',
    why: 'O retiro para dentro de si feito imagem — luz, livros, silêncio, a cela como câmara da razão.',
    nivel: 'todos',
  },
  {
    id: 'p6',
    cat: 'cinema',
    where: 'EUA · 2014',
    title: 'Interstellar — cena do silêncio',
    author: 'Christopher Nolan',
    why: 'O "retiro para dentro de si" como plano cinematográfico: o tempo se dilata, o ego se reorganiza diante do cosmos.',
    nivel: 'iniciante',
  },
  {
    id: 'p7',
    cat: 'historia',
    where: 'Império Romano · 161–180',
    title: 'O reinado de Marco Aurélio',
    author: 'contexto histórico',
    why: 'Estas páginas foram escritas em campanha militar contra os marcomanos — o estoicismo prático, não a filosofia de gabinete.',
    nivel: 'todos',
  },
  {
    id: 'p8',
    cat: 'literatura',
    where: 'França · 1580',
    title: 'Ensaios, Livro I — "Da solidão"',
    author: 'Montaigne',
    why: 'Montaigne lê Marco Aurélio e responde com prosa — a cela interior vira o ensaio, gênero próprio do pensar consigo.',
    nivel: 'profundo',
  },
];

// ─────────────────────────────────────────────────────────────
// ECOS CURADOS — ressonâncias feitas à mão para obras canônicas.
// Quando o livro aberto casa com uma chave aqui, o app mostra ESTES ecos
// (curadoria do clube) no lugar de gerar com IA. Somamos obras lote a lote.
// Casa pelo título (ignora acentos/pontuação; basta o miolo do título bater).
// ─────────────────────────────────────────────────────────────
function _normTitle(s) {
  return (s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
}
const ECOS_CURADOS = {
  'grande sertao': [
    { id: 'gs1', cat: 'literatura', where: 'Alemanha · 1808',
      title: 'Fausto, Primeira Parte', author: 'Goethe',
      why: 'O suposto pacto de Riobaldo nas Veredas-Mortas ecoa o mito fáustico — só que aqui "o diabo existe é que não existe", e a alma fica na dúvida para sempre.',
      quote: 'Duas almas, ai!, habitam o meu peito.', nivel: 'profundo' },
    { id: 'gs2', cat: 'filosofia', where: 'Grécia · séc. V a.C.',
      title: 'Fragmentos — sobre o rio', author: 'Heráclito',
      why: 'A "travessia" de Riobaldo é o rio de Heráclito: ninguém atravessa o mesmo sertão duas vezes — viver é mudar de margem. Por isso "viver é muito perigoso".',
      quote: 'Não se entra duas vezes no mesmo rio.', nivel: 'profundo' },
    { id: 'gs3', cat: 'literatura', where: 'Brasil · 1902',
      title: 'Os Sertões', author: 'Euclides da Cunha',
      why: 'O mesmo sertão que Euclides mede com a ciência, Rosa atravessa com o mito — a reportagem e a epopeia do mesmo Brasil profundo.',
      nivel: 'intermediario' },
    { id: 'gs4', cat: 'musica', where: 'Brasil · 1930',
      title: 'Bachianas Brasileiras nº 2 — O Trenzinho do Caipira', author: 'Villa-Lobos',
      why: 'O interior do Brasil feito som: Villa-Lobos veste Bach de sertão, como Rosa veste a epopeia de fala roceira.',
      spotify: true, nivel: 'todos' },
    { id: 'gs5', cat: 'arte', where: 'Brasil · 1944',
      title: 'Os Retirantes', author: 'Candido Portinari',
      why: 'A dureza do sertão em tinta — os corpos secos, os urubus, a terra de pedra: o avesso trágico da epopeia de Rosa.',
      nivel: 'todos' },
    { id: 'gs6', cat: 'cinema', where: 'Brasil · 1964',
      title: 'Deus e o Diabo na Terra do Sol', author: 'Glauber Rocha',
      why: 'O sertão místico do Cinema Novo — beato, cangaceiro e coronel; o mesmo bem-e-mal sem fronteira que atormenta Riobaldo, virado imagem.',
      nivel: 'intermediario' },
    { id: 'gs7', cat: 'historia', where: 'Sertão · início do séc. XX',
      title: 'O mundo dos jagunços e do cangaço', author: 'contexto histórico',
      why: 'Riobaldo e Diadorim vivem o sertão dos bandos armados, coronéis e vinganças — o chão de Lampião, antes do asfalto e da lei do Estado.',
      nivel: 'todos' },
  ],
  'doutor fausto': [
    { id: 'df1', cat: 'literatura', where: 'Alemanha · 1808',
      title: 'Fausto, Primeira Parte', author: 'Goethe',
      why: 'A fonte do mito que Mann revisita: o pacto pela grandeza. Em Leverkühn, o diabo não compra a alma — compra vinte e quatro anos de genialidade, ao preço de jamais amar.',
      nivel: 'todos' },
    { id: 'df2', cat: 'musica', where: 'Viena · 1923',
      title: 'Suíte para piano, op. 25', author: 'Arnold Schoenberg',
      why: 'A primeira obra inteiramente dodecafônica — o método que Mann empresta a Leverkühn. Schoenberg protestou, e o romance ganhou uma nota final devolvendo ao "contemporâneo" a invenção.',
      spotify: true, nivel: 'profundo' },
    { id: 'df3', cat: 'filosofia', where: 'Alemanha · 1888',
      title: 'Ecce Homo', author: 'Nietzsche',
      why: 'A vida de Leverkühn refaz a de Nietzsche quase cena a cena — a infecção, o colapso, o longo silêncio. Mann dizia ter escrito, em segredo, um romance sobre ele.',
      nivel: 'profundo' },
    { id: 'df4', cat: 'musica', where: 'Viena · 1822',
      title: 'Sonata para piano nº 32, op. 111', author: 'Beethoven',
      why: 'A conferência de Kretzschmar — "por que Beethoven não escreveu um terceiro movimento" — é uma das grandes páginas do romance: a despedida da forma, antes de Leverkühn despedir-se da harmonia.',
      spotify: true, nivel: 'intermediario' },
    { id: 'df5', cat: 'filosofia', where: 'Alemanha · 1949',
      title: 'Filosofia da Nova Música', author: 'Theodor Adorno',
      why: 'Adorno leu os capítulos musicais do romance ainda em manuscrito e emprestou a Mann sua teoria — o próprio diabo, no capítulo XXV, fala por trechos que ecoam o filósofo.',
      nivel: 'profundo' },
    { id: 'df6', cat: 'cinema', where: 'Hungria · 1981',
      title: 'Mephisto', author: 'István Szabó',
      why: 'Do romance de Klaus Mann, filho de Thomas: o ator que vende o talento ao Reich. O mesmo pacto do pai, descido do mito à carreira — e ao aplauso.',
      nivel: 'intermediario' },
    { id: 'df7', cat: 'historia', where: 'Alemanha · 1933–1945',
      title: 'O pacto de uma nação', author: 'contexto histórico',
      why: 'Mann escreve no exílio californiano enquanto a Alemanha arde: a biografia de Leverkühn é alegoria do país que entregou a alma — música e barbárie na mesma partitura.',
      nivel: 'todos' },
  ],
  'dom casmurro': [
    { id: 'dc1', cat: 'literatura', where: 'Londres · c. 1603',
      title: 'Otelo, o Mouro de Veneza', author: 'Shakespeare',
      why: 'O próprio Bento assiste a Otelo e sai do teatro armando o paralelo: Capitu como Desdêmona. Mas em Machado o lenço não aparece — a prova do ciúme é só o olhar de quem acusa.',
      quote: 'Cuidado, senhor, com o ciúme: é o monstro de olhos verdes.', nivel: 'todos' },
    { id: 'dc2', cat: 'musica', where: 'Milão · 1887',
      title: 'Otello', author: 'Giuseppe Verdi',
      why: 'No capítulo IX, o tenor Marcolini ensina: "a vida é uma ópera". O romance inteiro canta essa partitura — e Verdi acabara de estrear a sua tragédia do ciúme na Scala.',
      spotify: true, nivel: 'intermediario' },
    { id: 'dc3', cat: 'literatura', where: 'EUA · 1960',
      title: 'The Brazilian Othello of Machado de Assis', author: 'Helen Caldwell',
      why: 'O livro que virou a mesa: uma helenista americana releu Bento como narrador que se condena ao narrar. Desde então, a pergunta "Capitu traiu?" trocou de réu.',
      nivel: 'profundo' },
    { id: 'dc4', cat: 'literatura', where: 'França · 1913',
      title: 'Um amor de Swann', author: 'Marcel Proust',
      why: 'Swann e Bento sofrem do mesmo mal: o ciúme que fabrica as próprias provas. Nos dois, a mulher amada importa menos que o tribunal interior que a julga.',
      nivel: 'profundo' },
    { id: 'dc5', cat: 'cinema', where: 'Brasil · 2008',
      title: 'Capitu', author: 'Luiz Fernando Carvalho',
      why: 'A microssérie veste o Rio oitocentista de ópera e anacronismo — e devolve a Capitu os "olhos de ressaca" em close: a força que arrasta, sem nunca confessar.',
      nivel: 'todos' },
    { id: 'dc6', cat: 'historia', where: 'Rio de Janeiro · Segundo Reinado',
      title: 'A corte dos agregados e bacharéis', author: 'contexto histórico',
      why: 'Engenho Novo, Glória, missas e favores: o Brasil de Bento é o da dependência pessoal — José Dias vive de agradar, e até o amor se negocia entre vizinhos de sobrado.',
      nivel: 'todos' },
  ],
  'montanha magica': [
    { id: 'mm1', cat: 'musica', where: 'Viena · 1827',
      title: 'Der Lindenbaum (A tília), do ciclo Winterreise', author: 'Franz Schubert',
      why: 'A canção que Hans Castorp ama acima de todas — e que leva consigo para a guerra, na última cena. Mann a chama de "fruto da morte": a beleza que seduz para o abismo.',
      spotify: true, nivel: 'intermediario' },
    { id: 'mm2', cat: 'literatura', where: 'França · 1913–1927',
      title: 'Em busca do tempo perdido', author: 'Marcel Proust',
      why: 'Os dois grandes romances do tempo, escritos em paralelo: lá embaixo o tempo galopa, na montanha ele dilata — sete anos que passam como sete dias, e vice-versa.',
      nivel: 'profundo' },
    { id: 'mm3', cat: 'filosofia', where: 'Alemanha · 1918',
      title: 'O declínio do Ocidente', author: 'Oswald Spengler',
      why: 'O duelo Settembrini × Naphta respira este ar de fim de civilização: razão iluminista e absolutismo místico disputando a alma de um engenheiro burguês.',
      nivel: 'profundo' },
    { id: 'mm4', cat: 'arte', where: 'Suíça · 1914–1915',
      title: 'A agonia de Valentine Godé-Darel', author: 'Ferdinand Hodler',
      why: 'Enquanto Mann inventava seu sanatório, Hodler pintava, tela após tela, a amada morrendo — a doença como paisagem íntima, na mesma Suíça do romance.',
      nivel: 'intermediario' },
    { id: 'mm5', cat: 'cinema', where: 'Itália · 2015',
      title: 'A Juventude (Youth)', author: 'Paolo Sorrentino',
      why: 'Um hotel nos Alpes suíços onde o tempo paira: velhos artistas, curas e varandas — o sanatório de Davos reencarnado em imagem contemporânea.',
      nivel: 'todos' },
    { id: 'mm6', cat: 'historia', where: 'Sarajevo · 28 de junho de 1914',
      title: 'O estopim da Grande Guerra', author: 'contexto histórico',
      why: 'O "trovão" que encerra o romance: o tiro de Sarajevo esvazia o sanatório e atira Hans Castorp, depois de sete anos suspensos, na lama das trincheiras.',
      nivel: 'todos' },
  ],
  'hora da estrela': [
    { id: 'he1', cat: 'musica', where: 'Milão · 1832',
      title: 'Una furtiva lagrima (O elixir do amor)', author: 'Gaetano Donizetti',
      why: 'A ária que Macabéa ouve na Rádio Relógio e que a faz chorar sem saber por quê — a beleza atravessando, por um instante, uma vida a que quase nada foi dado.',
      spotify: true, nivel: 'todos' },
    { id: 'he2', cat: 'cinema', where: 'Brasil · 1985',
      title: 'A Hora da Estrela', author: 'Suzana Amaral',
      why: 'Marcélia Cartaxo deu rosto a Macabéa e levou o Urso de Prata em Berlim: o filme encontra a dignidade exata — sem piedade, sem caricatura — que o romance exige.',
      nivel: 'todos' },
    { id: 'he3', cat: 'literatura', where: 'Brasil · 1938',
      title: 'Vidas Secas', author: 'Graciliano Ramos',
      why: 'Antes de Macabéa, Fabiano: nordestinos a quem faltam as palavras. Graciliano seca a frase, Clarice a inunda — dois caminhos opostos para dizer quem não sabe se dizer.',
      quote: 'Você é um bicho, Fabiano.', nivel: 'intermediario' },
    { id: 'he4', cat: 'filosofia', where: 'França · 1947',
      title: 'A gravidade e a graça', author: 'Simone Weil',
      why: 'Rodrigo S.M. se obriga a olhar Macabéa devagar, sem desviar — o exercício que Weil chamou de atenção: a forma mais rara de generosidade, e a única que salva.',
      quote: 'A atenção é a forma mais rara e mais pura da generosidade.', nivel: 'profundo' },
    { id: 'he5', cat: 'historia', where: 'Brasil · anos 1950–1970',
      title: 'O êxodo nordestino', author: 'contexto histórico',
      why: 'Macabéa, alagoana datilógrafa no Rio, é uma entre milhões: as décadas em que o Nordeste se despejou no Sudeste — e a cidade grande aprendeu a não os ver.',
      nivel: 'todos' },
  ],
};
// casa pelo miolo do título (ex.: "Grande Sertão: Veredas" → 'grande sertao')
function curatedEcos(book) {
  const t = _normTitle(book && book.title);
  if (!t) return null;
  for (const key in ECOS_CURADOS) {
    if (t.indexOf(key) !== -1) return ECOS_CURADOS[key];
  }
  return null;
}

// ─────────────────────────────────────────────────────────────
// PONTES ENTRE OBRAS — liga os livros DA SUA ESTANTE entre si
// ─────────────────────────────────────────────────────────────
// O diferencial da leitora: enquanto os ECOS apontam para FORA (música, arte,
// cinema), as PONTES ligam DOIS LIVROS. Duas fontes:
//   1. curadas à mão (pares canônicos abaixo) — `a`/`b` = miolos de título
//      normalizados que casam o livro aberto; `aT/aA` e `bT/bA` = título/autor
//      de exibição de cada lado; `motif` = rótulo curto; `why` = por que
//      conversam. Se o OUTRO livro está na estante → vira link pra ele; se NÃO
//      está → vira SUGESTÃO com "+ quero ler" (estantes crescem devagar — a
//      ponte é também um convite de leitura).
//   2. automática por MESMO AUTOR (rótulo "Mesma pena", só dentro da estante).
const PONTES_OBRAS = [
  { a: 'doutor fausto', aT: 'Doutor Fausto', aA: 'Thomas Mann',
    b: 'fausto', bX: 'doutor fausto', bT: 'Fausto', bA: 'Goethe', motif: 'O pacto',
    why: 'O "Fausto" de Goethe é a fonte do mito — o sábio que vende a alma ao diabo. Mann reescreve a lenda no século XX e faz dela a alegoria de uma Alemanha que pactua com a própria ruína.' },
  { a: 'doutor fausto', aT: 'Doutor Fausto', aA: 'Thomas Mann',
    b: 'grande sertao', bT: 'Grande Sertão: Veredas', bA: 'João Guimarães Rosa', motif: 'O pacto e a travessia',
    why: 'Riobaldo crê ter vendido a alma nas Veredas-Mortas; o compositor de Mann assina o seu pacto pela música. Dois homens à beira do abismo — só que no sertão "o diabo existe é que não existe".' },
  { a: 'grande sertao', aT: 'Grande Sertão: Veredas', aA: 'João Guimarães Rosa',
    b: 'cabeca do santo', bT: 'A Cabeça do Santo', bA: 'Socorro Acioli', motif: 'O Brasil profundo',
    why: 'O sertão mítico de Rosa e a cidadezinha de milagres de Socorro Acioli pisam o mesmo chão: o Nordeste onde o sagrado popular, o sonho e a violência se misturam sem fronteira.' },
  { a: 'montanha magica', aT: 'A Montanha Mágica', aA: 'Thomas Mann',
    b: 'graca infinita', bT: 'Graça Infinita', bA: 'David Foster Wallace', motif: 'O romance-mundo',
    why: 'Um sanatório nos Alpes, uma clínica na América: dois romances-enciclopédia que prendem o leitor num lugar fechado e o transformam num mundo inteiro — o tempo, a doença e o tédio como matéria de arte.' },
  { a: 'intermitencias da morte', aT: 'As Intermitências da Morte', aA: 'José Saramago',
    b: 'mattia pascal', bT: 'O Falecido Mattia Pascal', bA: 'Luigi Pirandello', motif: 'A morte que falha',
    why: 'Em Saramago a morte simplesmente para de agir; em Pirandello um homem é dado por morto e ganha uma vida nova. Duas fábulas sobre o que acontece quando a morte erra a página.' },
  { a: 'grande sertao', aT: 'Grande Sertão: Veredas', aA: 'João Guimarães Rosa',
    b: 'guimaraes rosa biografia', bT: 'João Guimarães Rosa — Biografia', bA: 'Leonencio Nossa', motif: 'A obra e a vida',
    why: 'O romance e a biografia de quem o escreveu — atravesse a ficção e depois o sertão real de João Guimarães Rosa: diplomata, médico e ouvinte incansável da fala do interior.' },
  // pares canônicos universais — para estantes que ainda estão começando
  { a: 'dom casmurro', aT: 'Dom Casmurro', aA: 'Machado de Assis',
    b: 'otelo', bT: 'Otelo', bA: 'Shakespeare', motif: 'O ciúme',
    why: 'O ciúme que corrói Bentinho ecoa o mouro de Veneza — e Machado cita a peça dentro do próprio romance. Ler os dois é ver a mesma dúvida com trezentos anos de distância.' },
  { a: 'cem anos de solidao', aT: 'Cem Anos de Solidão', aA: 'Gabriel García Márquez',
    b: 'pedro paramo', bT: 'Pedro Páramo', bA: 'Juan Rulfo', motif: 'A semente do realismo mágico',
    why: 'García Márquez dizia saber "Pedro Páramo" de cor — a cidade de mortos de Rulfo abriu a porta por onde Macondo entrou na literatura.' },
  { a: 'ensaio sobre a cegueira', aT: 'Ensaio sobre a Cegueira', aA: 'José Saramago',
    b: 'a peste', bT: 'A Peste', bA: 'Albert Camus', motif: 'A epidemia como espelho',
    why: 'Uma cidade posta em quarentena, uma cegueira branca que se alastra: duas alegorias em que a doença revela o que as pessoas são quando a ordem cai.' },
  { a: 'crime e castigo', aT: 'Crime e Castigo', aA: 'Dostoiévski',
    b: 'o estrangeiro', bT: 'O Estrangeiro', bA: 'Albert Camus', motif: 'O crime e a consciência',
    why: 'Raskólnikov mata por ideia e é devorado pela culpa; Meursault mata por sol e indiferença. Dois assassinos diante do tribunal — um por dentro, outro por fora.' },
  { a: '1984', aT: '1984', aA: 'George Orwell',
    b: 'admiravel mundo novo', bT: 'Admirável Mundo Novo', bA: 'Aldous Huxley', motif: 'Duas distopias',
    why: 'Orwell temia os que proibiriam livros; Huxley, um mundo em que ninguém quereria lê-los. As duas profecias conversam — e cada época decide qual acertou mais.' },
  { a: 'a hora da estrela', aT: 'A Hora da Estrela', aA: 'Clarice Lispector',
    b: 'vidas secas', bT: 'Vidas Secas', bA: 'Graciliano Ramos', motif: 'Os esquecidos',
    why: 'Macabéa e a família de Fabiano: retirantes nordestinos diante de um país que não os vê. Graciliano os narra por fora, com a secura do chão; Clarice, por dentro, até o último suspiro.' },
];
const _PONTE_AUTOR_IGNORA = ['', 'anonimo', 'anonymous', 'varios', 'vario', 'desconhecido', 'contexto historico'];
// Pontes para o livro aberto. Curadas: na estante → {book}; fora → {suggest}.
function pontesNaEstante(book, allBooks) {
  if (!book) return [];
  const me = _normTitle(book.title);
  const mine = allBooks || (typeof window !== 'undefined' ? window.BOOKS : []) || [];
  const out = [];
  const usados = new Set([book.id]);
  const sugeridos = new Set();
  // 1) curadas — casa o título aberto com um dos lados do par e busca o outro
  // (`aX`/`bX` = exclusão: 'fausto' casa Goethe mas NÃO 'doutor fausto' de Mann)
  const _hit = (t, inc, exc) => t.indexOf(inc) !== -1 && (!exc || t.indexOf(exc) === -1);
  for (const p of PONTES_OBRAS) {
    let alvo = null, alvoX = null, alvoT = null, alvoA = null;
    if (_hit(me, p.a, p.aX)) { alvo = p.b; alvoX = p.bX; alvoT = p.bT; alvoA = p.bA; }
    else if (_hit(me, p.b, p.bX)) { alvo = p.a; alvoX = p.aX; alvoT = p.aT; alvoA = p.aA; }
    if (!alvo) continue;
    const outro = mine.find((x) => !usados.has(x.id) && _hit(_normTitle(x.title), alvo, alvoX));
    if (outro) {
      out.push({ book: outro, motif: p.motif, why: p.why, kind: 'curada' });
      usados.add(outro.id);
    } else if (!sugeridos.has(alvo)) {
      // o outro lado não está na estante → ponte vira convite de leitura
      out.push({ suggest: { title: alvoT, author: alvoA }, motif: p.motif, why: p.why, kind: 'sugestao' });
      sugeridos.add(alvo);
    }
  }
  // 2) mesmo autor (ignora autorias genéricas)
  const myA = _normTitle(book.author);
  if (myA && _PONTE_AUTOR_IGNORA.indexOf(myA) === -1) {
    for (const x of mine) {
      if (usados.has(x.id)) continue;
      if (_normTitle(x.author) === myA) {
        out.push({ book: x, motif: 'Mesma pena', why: 'Outra obra de ' + (book.author || 'mesmo autor') + ' na sua estante.', kind: 'autor' });
        usados.add(x.id);
      }
    }
  }
  return out;
}

const PONTE_CATS = [
  { id: 'todos', label: 'Todos', color: 'terra' },
  { id: 'filosofia', label: 'Filosofia', color: 'plum' },
  { id: 'literatura', label: 'Literatura', color: 'terra' },
  { id: 'musica', label: 'Música', color: 'olive' },
  { id: 'arte', label: 'Arte', color: 'ochre' },
  { id: 'cinema', label: 'Cinema', color: 'ink' },
  { id: 'historia', label: 'História', color: 'rose' },
];

// ─────────────────────────────────────────────────────────────
// GLOSSÁRIO contextual — termos da obra atual
// ─────────────────────────────────────────────────────────────
const GLOSSARIO = [
  { term: 'daimon', def: 'Em estoicismo: a parte divina/racional dentro de cada homem; o "guia interior" que deve dirigir as ações.' },
  { term: 'ataraxia', def: 'Estado de tranquilidade da alma, livre de paixões perturbadoras. Ideal estoico e epicurista.' },
  { term: 'logos', def: 'Razão universal que ordena o cosmos. Para os estoicos, participar do logos é a virtude.' },
  { term: 'hegemonikon', def: 'A faculdade dirigente da alma — onde reside o juízo, a vontade e a assentimento aos impulsos.' },
];


// SEEDS — listas iniciais (usadas como fallback quando não há nada em Storage)
const NOTES_SEED = NOTES;
const BOOKS_SEED = BOOKS;

// Bridges com Storage — quando o Storage está disponível, mescla persistido + seed.
// Re-execute _refreshLive() depois de addNote/addBook para propagar ao próximo render.
function _refreshLive() {
  if (typeof MG !== 'undefined' && MG.getNotes) {
    // tombstones (deleted:true) ficam no estado só para o sync propagar a
    // remoção aos outros aparelhos — nunca aparecem na interface nem nos exports
    const storedBooks = MG.getBooks([]).filter(b => b && !b.deleted);
    const storedNotes = MG.getNotes([]);
    if (storedBooks.length === 0) {
      // Estante ainda vazia: mostramos os livros de exemplo como vitrine,
      // para a leitora ver como o app funciona antes de cadastrar os seus.
      window.BOOKS = BOOKS_SEED;
      window.__demoShelf = true;   // vitrine: não contar nas estatísticas
    } else {
      window.__demoShelf = false;
      // A leitora já tem livros próprios: a estante passa a mostrar SÓ os dela
      // (os exemplos desaparecem). Um seed que ela tenha editado/adotado
      // continua aparecendo, com as edições aplicadas.
      const storedById = new Map(storedBooks.map(b => [b.id, b]));
      const seedIds = new Set(BOOKS_SEED.map(s => s.id));
      const newBooks = storedBooks.filter(b => !seedIds.has(b.id));
      const adoptedSeeds = BOOKS_SEED
        .filter(s => storedById.has(s.id))
        .map(s => ({ ...s, ...storedById.get(s.id) }));
      window.BOOKS = [...newBooks, ...adoptedSeeds];
    }
    // Mesma lógica para as notas: exemplos só enquanto não há nota própria.
    window.NOTES = storedNotes.length ? storedNotes : NOTES_SEED;
  } else {
    window.NOTES = NOTES_SEED;
    window.BOOKS = BOOKS_SEED;
    window.__demoShelf = true;
  }
}

// Livro "atual" mostrado na home e no detalhe quando nenhum livro específico
// foi escolhido: o que está em leitura; se nenhum, o primeiro pausado; senão o
// primeiro da estante; e, por fim, o livro de exemplo (estante vazia).
function currentBook() {
  const bs = window.BOOKS || [];
  const reading = bs.filter(b => b.status === 'reading');
  if (reading.length) {
    // 1º critério: o livro que ela REGISTROU por último no diário (é o que está na mão);
    // 2º: o marcado como "Lendo" mais recentemente
    const log = (typeof MG !== 'undefined' && MG.getReadingLog) ? MG.getReadingLog() : [];
    const ultimo = {};
    for (const e of log) {
      if (!e) continue;
      const carimbo = (e.date || '') + '|' + (e.updatedAt || '');
      const ids = e.books ? Object.keys(e.books).filter(id => (e.books[id].pages || 0) + (e.books[id].minutes || 0) > 0) : (e.bookId ? [e.bookId] : []);
      // o livro principal do dia (o último que somou) vence os outros do mesmo dia
      for (const id of ids) { const c = carimbo + (id === e.bookId ? '~' : ''); if (!ultimo[id] || c > ultimo[id]) ultimo[id] = c; }
    }
    reading.sort((a, b) => {
      const ua = ultimo[a.id] || '', ub = ultimo[b.id] || '';
      if (ua !== ub) return ub.localeCompare(ua);
      return String(b.readingSince || '').localeCompare(String(a.readingSince || ''));
    });
    return reading[0];
  }
  return bs.find(b => b.status === 'paused') || bs[0] || BOOK_CURRENT;
}

// ─────────────────────────────────────────────────────────────
// CLUBES DE LEITURA com calendário — o app conhece as datas e cuida das contas.
// Cada livro: janela [abre, fim] e metas semanais (sábado). Quando a meta vem em
// página, o app pode preencher a "Meta da semana" do Plano. `keys` casam com o
// título normalizado do livro no acervo (substring) — o cartão só aparece para
// quem tem pelo menos um livro do clube na biblioteca.
// ─────────────────────────────────────────────────────────────
const CLUBES = [
  {
    id: 'elt06', nome: 'Entre Luz e Trevas 06', sub: 'Ingens Mundi · CLSL', tema: 'Uma virada de século',
    inicio: '2026-09-12', fim: '2027-05-29',
    encontroNaMeta: true, // encontro ao vivo no próprio dia da meta (exceto as marcadas semEncontro)
    livros: [
      { title: 'Os Devaneios do Caminhante Solitário', author: 'Jean-Jacques Rousseau', keys: ['devaneios do caminhante'], abre: '2026-09-12', fim: '2026-09-26',
        metas: [{ data: '2026-09-19', meta: 'até a Quinta Caminhada' }, { data: '2026-09-26', meta: 'até o final' }] },
      { title: 'As Ligações Perigosas', author: 'Pierre Choderlos de Laclos', keys: ['ligacoes perigosas', 'relacoes perigosas'], abre: '2026-09-26', fim: '2026-10-30',
        metas: [{ data: '2026-10-03', meta: 'até a carta 24' }, { data: '2026-10-10', meta: 'até a carta 65' }, { data: '2026-10-17', meta: 'até a carta 94' }, { data: '2026-10-24', meta: 'até a carta 124' }, { data: '2026-10-30', meta: 'até o final + cartas adicionais' }] },
      { title: 'Maria Antonieta', author: 'Stefan Zweig', keys: ['maria antonieta'], abre: '2026-10-30', fim: '2026-12-05',
        metas: [{ data: '2026-11-07', meta: 'até a página 106', page: 106 }, { data: '2026-11-14', meta: 'até a página 206', page: 206 }, { data: '2026-11-21', meta: 'até a página 306', page: 306 }, { data: '2026-11-28', meta: 'até a página 399', page: 399 }, { data: '2026-12-05', meta: 'até o final' }] },
      { title: 'Um Conto de Duas Cidades', author: 'Charles Dickens', keys: ['conto de duas cidades'], abre: '2026-12-05', fim: '2027-01-09',
        metas: [{ data: '2026-12-12', meta: 'Livro 2, capítulo 3' }, { data: '2026-12-19', meta: 'Livro 2, capítulo 12' }, { data: '2026-12-26', meta: 'Livro 2, capítulo 22', semEncontro: true }, { data: '2027-01-02', meta: 'Livro 3, capítulo 7', semEncontro: true }, { data: '2027-01-09', meta: 'até o final' }] },
      { title: 'Guerra e Paz', author: 'Liev Tolstói', keys: ['guerra e paz'], abre: '2027-01-09', fim: '2027-04-17',
        metas: [{ data: '2027-01-16', meta: 'Vol. 1 · Tomo 1 · Parte 1 · cap. 19' }, { data: '2027-01-23', meta: 'Vol. 1 · Tomo 1 · Parte 2 · cap. 13' }, { data: '2027-01-30', meta: 'Vol. 1 · Tomo 1 · Parte 3 · cap. 10' }, { data: '2027-02-06', meta: 'Vol. 1 · Tomo 2 · Parte 1 · cap. 16' }, { data: '2027-02-13', meta: 'Vol. 1 · Tomo 2 · Parte 3 · cap. 4' }, { data: '2027-02-20', meta: 'Vol. 1 · Tomo 2 · Parte 4 · cap. 7' }, { data: '2027-02-27', meta: 'até o final do Volume 1' }, { data: '2027-03-06', meta: 'Vol. 2 · Tomo 3 · Parte 2 · cap. 5' }, { data: '2027-03-13', meta: 'Vol. 2 · Tomo 3 · Parte 2 · cap. 27' }, { data: '2027-03-20', meta: 'Vol. 2 · Tomo 3 · Parte 3 · cap. 14' }, { data: '2027-03-27', meta: 'Vol. 2 · Tomo 4 · Parte 1 · cap. 10' }, { data: '2027-04-03', meta: 'Vol. 2 · Tomo 4 · Parte 3 · cap. 5' }, { data: '2027-04-10', meta: 'Vol. 2 · Epílogo · Parte 1 · cap. 4' }, { data: '2027-04-17', meta: 'até o final do Volume 2' }] },
      { title: 'O Vermelho e o Negro', author: 'Stendhal', keys: ['vermelho e o negro'], abre: '2027-04-17', fim: '2027-05-29',
        metas: [{ data: '2027-04-24', meta: 'Livro I · capítulo XVII' }, { data: '2027-05-01', meta: 'Livro I · capítulo XXVII' }, { data: '2027-05-08', meta: 'Livro II · capítulo VII' }, { data: '2027-05-15', meta: 'Livro II · capítulo XX' }, { data: '2027-05-22', meta: 'Livro II · capítulo XXXVI' }, { data: '2027-05-29', meta: 'até o final' }] },
    ],
  },
  {
    id: 'horror07', nome: 'Horror [na literatura]', sub: '07 · Ingens Liber · CLSL', tema: 'O medo como forma literária',
    // sem calendário publicado: os livros vêm na ordem de leitura, sem janela nem meta.
    // O livro em curso é o que estiver 'lendo' na estante (ou o que ela marcar no app),
    // e as datas entram pelo editor dos Círculos quando o clube as divulgar.
    livros: [
      { title: 'Drácula', author: 'Bram Stoker', keys: ['dracula'] },
      { title: 'A Volta do Parafuso', author: 'Henry James', keys: ['volta do parafuso'] },
      { title: 'A Assombração da Casa da Colina', author: 'Shirley Jackson', keys: ['casa da colina'] },
      { title: 'Os Perigos de Fumar na Cama', author: 'Mariana Enríquez', keys: ['perigos de fumar'] },
      { title: 'Voladoras', author: 'Mónica Ojeda', keys: ['voladoras'] },
      { title: 'O Médico e o Monstro', author: 'Robert Louis Stevenson', keys: ['medico e o monstro'] },
      { title: 'Kappa e o Levante Imaginário', author: 'Ryūnosuke Akutagawa', keys: ['kappa e o levante'] },
      { title: 'O Corvo', author: 'Edgar Allan Poe', keys: ['o corvo'], extra: true },
    ],
  },
  {
    id: 'nabokov27', nome: 'Expresso Vladimir Nabokov', sub: 'Edição Expresso · CLSL', tema: 'Três livros, um grande autor',
    inicio: '2027-01-10', fim: '2027-03-31',
    livros: [
      { title: 'Lolita', author: 'Vladimir Nabokov', bookId: 'cat-cc8dcc01a3', keys: ['lolita'], abre: '2027-01-10', fim: '2027-02-14',
        metas: [{ data: '2027-01-25', meta: 'até a Parte I, capítulo 33 · encontro ao vivo em 26/01' }, { data: '2027-02-13', meta: 'até a Parte II, capítulo 35 · encontro ao vivo em 14/02' }] },
      { title: 'Glória', author: 'Vladimir Nabokov', bookId: 'cat-794e185e95', keys: ['gloria'], abre: '2027-02-14', fim: '2027-03-07',
        metas: [{ data: '2027-03-06', meta: 'livro completo · encontro ao vivo em 07/03' }] },
      { title: 'Fogo Pálido', author: 'Vladimir Nabokov', bookId: 'cat-c033d19748', keys: ['fogo palido'], abre: '2027-03-07', fim: '2027-03-31',
        metas: [{ data: '2027-03-30', meta: 'livro completo · encontro final ao vivo em 31/03' }] },
    ],
  },
  {
    id: 'japao08', nome: 'Japão', sub: '08 · Ingens Liber · CLSL', tema: 'O país do sol nascente',
    inicio: '2027-04-04', fim: '2027-08-14',
    livros: [
      { title: 'Kokoro', author: 'Natsume Sōseki', bookId: 'cat-8a5958ad4e', keys: ['kokoro'], abre: '2027-04-04', fim: '2027-04-30',
        metas: [{ data: '2027-04-15', meta: 'até a Parte II, capítulo 13 · encontro ao vivo em 16/04' }, { data: '2027-04-29', meta: 'até o final · encontro ao vivo em 30/04' }] },
      { title: 'O País das Neves', author: 'Yasunari Kawabata', bookId: 'cat-0aa7b42962', keys: ['pais das neves'], abre: '2027-04-30', fim: '2027-05-14',
        metas: [{ data: '2027-05-13', meta: 'livro completo · encontro ao vivo em 14/05' }] },
      { title: 'Confissões de uma Máscara', author: 'Yukio Mishima', bookId: 'cat-c27454851f', keys: ['confissoes de uma mascara'], abre: '2027-05-14', fim: '2027-06-04',
        metas: [{ data: '2027-05-23', meta: 'até o capítulo 3 · encontro ao vivo em 24/05' }, { data: '2027-06-03', meta: 'até o final · encontro ao vivo em 04/06' }] },
      { title: 'Território da Luz', author: 'Yūko Tsushima', bookId: 'cat-c71f518c37', keys: ['territorio da luz'], abre: '2027-06-04', fim: '2027-06-18',
        metas: [{ data: '2027-06-17', meta: 'livro completo · encontro ao vivo em 18/06' }] },
      { title: 'Kitchen', author: 'Banana Yoshimoto', bookId: 'cat-d59a0dbf70', keys: ['kitchen'], abre: '2027-06-18', fim: '2027-07-02',
        metas: [{ data: '2027-07-01', meta: 'livro completo · encontro ao vivo em 02/07' }] },
      { title: 'Não Me Abandone Jamais', author: 'Kazuo Ishiguro', bookId: 'nob-f5d78a005a', keys: ['nao me abandone jamais'], abre: '2027-07-02', fim: '2027-07-30',
        metas: [{ data: '2027-07-15', meta: 'até o capítulo 11 · encontro ao vivo em 16/07' }, { data: '2027-07-29', meta: 'até o final · encontro ao vivo em 30/07' }] },
      { title: 'Querida Konbini', author: 'Sayaka Murata', bookId: 'cat-3505dc858a', keys: ['querida konbini'], abre: '2027-07-30', fim: '2027-08-13',
        metas: [{ data: '2027-08-12', meta: 'livro completo · encontro ao vivo em 13/08 (festa de encerramento em 14/08)' }] },
      // leituras extras, em paralelo: ficam no fim da lista e nunca viram "o livro em curso" sozinhas
      { title: 'O Livro do Travesseiro', author: 'Sei Shōnagon', bookId: 'cat-2964f0849c', keys: ['livro do travesseiro'], extra: true, abre: '2027-04-11', fim: '2027-06-19',
        metas: [{ data: '2027-06-19', meta: 'até o final · 50 páginas por semana, com um áudio a cada 3 semanas' }] },
      { title: 'Morte na Água', author: 'Kenzaburō Ōe', bookId: 'nob-753a8ab8ff', keys: ['morte na agua'], extra: true, abre: '2027-06-20', fim: '2027-08-14',
        metas: [{ data: '2027-08-14', meta: 'até o final · 55 páginas por semana, com um áudio a cada 3 semanas' }] },
    ],
  },
  {
    // Clube dos Desencalhados — calendário 2027 enviado por ela em 19/12/2026: um livro (ou dois
    // meses, ou três) por vez, sem encontros nem metas publicados. As metas abaixo são só os
    // marcos do fim de cada mês (sugestão); se o clube divulgar datas, entram pelo editor dos Círculos.
    id: 'desencalhados27', nome: 'Clube dos Desencalhados', sub: 'Calendário 2027', tema: 'Os livros que esperavam na estante',
    inicio: '2027-01-01', fim: '2027-12-31',
    livros: [
      { title: 'Nó de Víboras', author: 'François Mauriac', bookId: 'nob-b17c443dbb', keys: ['no de viboras'], abre: '2027-01-01', fim: '2027-01-31',
        metas: [{ data: '2027-01-31', meta: 'livro completo' }] },
      { title: 'Pachinko', author: 'Min Jin Lee', bookId: 'cat-7f7a3ecb6a', keys: ['pachinko'], abre: '2027-02-01', fim: '2027-03-31',
        metas: [{ data: '2027-02-28', meta: 'metade do livro (sugestão)' }, { data: '2027-03-31', meta: 'até o final' }] },
      { title: 'A Cor Púrpura', author: 'Alice Walker', bookId: 'cat-6bb6a5ec48', keys: ['cor purpura'], abre: '2027-04-01', fim: '2027-04-30',
        metas: [{ data: '2027-04-30', meta: 'livro completo' }] },
      { title: 'Dom Quixote', author: 'Miguel de Cervantes', bookId: 'cat-ed48f9e7c7', keys: ['dom quixote'], abre: '2027-05-01', fim: '2027-07-31',
        metas: [{ data: '2027-05-31', meta: 'um terço do livro (sugestão)' }, { data: '2027-06-30', meta: 'dois terços do livro (sugestão)' }, { data: '2027-07-31', meta: 'até o final' }] },
      { title: 'Herdeiras do Mar', author: 'Mary Lynn Bracht', bookId: 'cat-4eb794b699', keys: ['herdeiras do mar'], abre: '2027-08-01', fim: '2027-08-31',
        metas: [{ data: '2027-08-31', meta: 'livro completo' }] },
      { title: 'Doutor Jivago', author: 'Boris Pasternak', bookId: 'nob-205523c0de', keys: ['doutor jivago'], abre: '2027-09-01', fim: '2027-10-31',
        metas: [{ data: '2027-09-30', meta: 'metade do livro (sugestão)' }, { data: '2027-10-31', meta: 'até o final' }] },
      { title: 'A Paixão Segundo G.H.', author: 'Clarice Lispector', bookId: 'cat-70b4959953', keys: ['paixao segundo g'], abre: '2027-11-01', fim: '2027-11-30',
        metas: [{ data: '2027-11-30', meta: 'livro completo' }] },
      { title: 'Cinzas do Norte', author: 'Milton Hatoum', bookId: 'cat-9cb736587f', keys: ['cinzas do norte'], abre: '2027-12-01', fim: '2027-12-31',
        metas: [{ data: '2027-12-31', meta: 'livro completo' }] },
    ],
  },
];
const _normTitulo = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
// o livro do acervo que corresponde a um livro do clube (prefere quem está na Estante)
function livroDoClubeNoAcervo(lc) {
  const bs = (window.BOOKS || []).filter(b => b && !b.deleted);
  if (lc.bookId) { const exato = bs.find(b => b.id === lc.bookId); if (exato) return exato; }
  const chaves = (lc.keys && lc.keys.length) ? lc.keys : [_normTitulo(lc.title)];
  const hits = bs.filter(b => { const n = _normTitulo(b.title); return chaves.some(k => k && n.includes(k)); });
  if (!hits.length) return null;
  return hits.find(b => b.status) || hits[0];
}
// OS DESAFIOS DELA (challenges type 'series') no mesmo formato dos clubes: uma lista
// de livros que conversam entre si. Desafio é dela; vira clube quando outras pessoas
// leem junto. Os clubes prontos vêm de CLUBES; estes, do estado (sincroniza).
function seriesDaLeitora() {
  const cs = (window.MG && window.MG.getChallenges) ? window.MG.getChallenges() : [];
  return cs.filter(c => c && c.type === 'series').map(c => ({
    id: 'ch:' + c.id, chId: c.id, origem: 'minha',
    nome: c.title || 'Sem nome', sub: c.theme || '', tema: c.theme || '',
    livros: Array.isArray(c.livros) ? c.livros : [],
    // disponibilizado = virou círculo: aí ele também aparece nos Círculos
    compartilhado: !!c.sharedGroupId,
    sharedGroupId: c.sharedGroupId || null, sharedGroupName: c.sharedGroupName || null,
    sharedGroupCode: c.sharedGroupCode || null, sharedChallengeId: c.sharedChallengeId || null,
  }));
}
// o calendário do clube com os ajustes dela por cima (MG.getClubeAjustes): o seed
// de CLUBES é o calendário publicado; se o clube mudar uma data ou uma meta, ela
// corrige no app e é a correção que manda. Livro ajustado ganha `ajustado: true`.
function clubeAjustado(c) {
  const aj = (window.MG && window.MG.getClubeAjustes) ? (window.MG.getClubeAjustes()[c.id] || null) : null;
  if (!aj) return c;
  let livros = c.livros.map((l) => {
    const a = aj[l.title];   // as chaves que começam com '_' são controle (ex.: _atual), não livro
    if (!a || typeof a !== 'object') return l;
    const metas = Array.isArray(a.metas)
      ? a.metas.slice().sort((x, y) => String(x.data).localeCompare(String(y.data)))
      : l.metas;
    return { ...l, abre: a.abre || l.abre, fim: a.fim || l.fim, metas, ajustado: true };
  });
  // só reordena por data quando TODOS têm janela; clube sem calendário mantém a ordem de leitura
  // as leituras extras (paralelas) ficam sempre no fim
  if (livros.every((l) => l.abre)) livros = livros.slice().sort((x, y) => ((x.extra ? 1 : 0) - (y.extra ? 1 : 0)) || String(x.abre).localeCompare(String(y.abre)));
  const comData = livros.filter((l) => l.abre && l.fim);
  return { ...c, livros,
    inicio: comData.length ? comData[0].abre : c.inicio,
    fim: comData.length === livros.length ? comData[comData.length - 1].fim : c.fim };
}
// todos os clubes já ajustados — para as telas que mostram o calendário inteiro
function clubesCalendario() { return CLUBES.map(clubeAjustado); }

// estado do clube HOJE: livro em curso (ou o próximo, antes do início), próxima meta semanal, próximo livro
function clubeAgora(hojeISO) {
  const hoje = hojeISO || (() => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); })();
  const out = [];
  const todos = CLUBES.map(c => ({ ...c, origem: 'clube' })).concat(seriesDaLeitora());
  for (const c0 of todos) {
    const c = c0.origem === 'minha' ? c0 : clubeAjustado(c0);
    if (!c.livros || !c.livros.length) continue;
    if (c.fim && hoje > c.fim) continue;      // clube inteiro já terminou (só quando tem calendário)
    const livrosComBook = c.livros.map(l => ({ l, b: livroDoClubeNoAcervo(l) }));
    // clube pronto só aparece para quem tem algum dos livros; o desafio dela é dela, aparece sempre
    if (c.origem !== 'minha' && !livrosComBook.some(x => x.b)) continue;
    const lido = (x) => !!(x.b && (x.b.status === 'read' || (!x.b.status && x.b.mark === 'read')));
    const lendo = (x) => !!(x.b && (x.b.status === 'reading' || x.b.status === 'paused'));
    // qual livro está em curso: a marca dela primeiro, depois a janela do calendário,
    // depois o que está aberto na estante, depois o próximo por ler.
    const marcado = (window.MG && window.MG.getClubeAtual) ? window.MG.getClubeAtual(c.id) : null;
    let idx = marcado ? c.livros.findIndex(l => l.title === marcado) : -1;
    if (idx < 0) idx = c.livros.findIndex(l => !l.extra && l.abre && l.fim && hoje >= l.abre && hoje < l.fim);
    if (idx < 0) idx = livrosComBook.findIndex(x => !x.l.extra && lendo(x));
    if (idx < 0) idx = c.livros.findIndex(l => !l.extra && l.abre && hoje < l.abre);
    // calendário já no último dia (depois do último encontro): fica o último livro que abriu
    if (idx < 0) { for (let i = c.livros.length - 1; i >= 0; i--) { const l = c.livros[i]; if (!l.extra && l.abre && l.abre <= hoje) { idx = i; break; } } }
    if (idx < 0) idx = livrosComBook.findIndex(x => !x.l.extra && !lido(x));
    if (idx < 0) idx = livrosComBook.findIndex(x => !lido(x));
    if (idx < 0) idx = c.livros.length - 1;
    const livro = c.livros[idx];
    const dias = (iso) => (iso ? Math.round((new Date(iso + 'T00:00:00') - new Date(hoje + 'T00:00:00')) / 86400000) : null);
    // antes da abertura, a próxima data é a própria abertura (Lendo ao vivo)
    const meta = (livro.abre && hoje < livro.abre)
      ? { data: livro.abre, meta: c.origem === 'minha' ? 'Começo da leitura' : 'Lendo ao vivo — as primeiras páginas', abertura: true }
      : ((livro.metas || []).find(m => m.data >= hoje) || null);
    const proximo = c.livros.slice(idx + 1).find(l => !l.extra) || null;
    out.push({ clube: c, minha: c.origem === 'minha', compartilhado: !!c.compartilhado, livro, semCalendario: !c.livros.some(l => l.abre && l.fim),
      aindaNaoAbriu: !!(livro.abre && hoje < livro.abre), meta,
      diasMeta: meta ? dias(meta.data) : null, diasFim: dias(livro.fim), proximo,
      book: livrosComBook[idx].b, lidos: livrosComBook.filter(lido).length, total: c.livros.length });
  }
  return out;
}

// METAS DE LEITURA COLETIVA com prazo próximo — a fonte da linha de aviso na Home.
// Hoje vem só do calendário dos clubes (as únicas metas de grupo que têm data);
// quando um desafio de círculo ganhar data, é aqui que ele entra, sem mexer na Home.
// dia do encontro ligado a uma meta: o que o texto diz ("encontro ao vivo em 26/01") ou,
// nos clubes com encontroNaMeta, o próprio dia da meta; null = meta sem encontro
function encontroDaMeta(clube, meta) {
  const m = String(meta.meta || '').match(/encontro[^·]*? em (\d{2})\/(\d{2})/);
  if (m) {
    const ano = parseInt(meta.data.slice(0, 4), 10) + (m[2] < meta.data.slice(5, 7) ? 1 : 0);
    return ano + '-' + m[2] + '-' + m[1];
  }
  return clube.encontroNaMeta && !meta.semEncontro ? meta.data : null;
}
function metasColetivasProximas(janela, hojeISO) {
  const lim = (janela == null ? 4 : janela); // janela curta: aviso, não ruído fixo na Home
  const out = [];
  for (const c of clubeAgora(hojeISO)) {
    if (!c.meta || c.diasMeta == null || c.diasMeta < 0) continue;
    // livro que ela JÁ LEU não cobra leitura: fica só o lembrete do encontro, quando há um
    const lido = !!(c.book && (c.book.status === 'read' || (!c.book.status && c.book.mark === 'read')));
    if (lido && !c.meta.abertura) {
      const enc = encontroDaMeta(c.clube, c.meta);
      if (!enc) continue;
      const dias = c.diasMeta + Math.round((new Date(enc + 'T00:00:00') - new Date(c.meta.data + 'T00:00:00')) / 86400000);
      if (dias > lim) continue;
      out.push({
        origem: c.minha ? 'minha' : 'clube', id: c.clube.id + ':' + c.meta.data,
        grupo: c.clube.nome, titulo: c.livro.title, autor: c.livro.author,
        meta: 'você já terminou ✓', encontro: true, abertura: false,
        data: enc, dias, rota: c.minha ? 'metas' : 'grupos',
      });
      continue;
    }
    if (c.diasMeta > lim) continue;
    out.push({
      origem: c.minha ? 'minha' : 'clube', id: c.clube.id + ':' + c.meta.data,
      grupo: c.clube.nome, titulo: c.livro.title, autor: c.livro.author,
      meta: c.meta.meta, abertura: !!c.meta.abertura,
      data: c.meta.data, dias: c.diasMeta, rota: c.minha ? 'metas' : 'grupos',
    });
  }
  return out.sort((a, b) => a.dias - b.dias);
}

// ─────────────────────────────────────────────────────────────
// FRASES MARCANTES — citações de livros para a seção "Para guardar".
// A home escolhe uma por dia (gira pela coleção). { pt, en, autor, obra }
// ─────────────────────────────────────────────────────────────
const FRASES_MARCANTES = [
  { pt: 'O que procuro é uma Sabedoria: nenhum poder, um pouco de saber, tanto sabor quanto possível.', en: 'What I seek is a Wisdom: no power, a little knowledge, as much savour as possible.', autor: 'Roland Barthes', obra: 'Aula (leçon inaugurale, Collège de France, 1977)' },
  { pt: 'Eu canto porque o instante existe / e a minha vida está completa. / Não sou alegre nem sou triste: / sou poeta.', en: 'I sing because the instant exists / and my life is complete. / I am not happy nor am I sad: / I am a poet.', autor: 'Cecília Meireles', obra: 'Motivo (Viagem, 1939)' },
  { pt: 'A atenção é a forma mais rara e mais pura de generosidade.', en: 'Attention is the rarest and purest form of generosity.', autor: 'Simone Weil', obra: 'À Espera de Deus' },
  { pt: 'Eu é um outro.', en: 'I is an other.', autor: 'Arthur Rimbaud', obra: 'Carta do Vidente (Lettre du Voyant), 1871' },
  { pt: 'Caminhávamos sem nos procurar, mas sabendo que andávamos para nos encontrar.', en: 'We walked without searching for each other, but knowing we were walking to find each other.', autor: 'Julio Cortázar', obra: 'O Jogo do Amarelinho (Rayuela)' },
  { pt: 'Cinzenta, meu caro, é toda teoria; e verde é a árvore dourada da vida.', en: 'Grey, dear friend, is all theory, and green alone is life\'s golden tree.', autor: 'Goethe', obra: 'Fausto, Primeira Parte' },
  { pt: 'Contar histórias revela o sentido sem cometer o erro de defini-lo.', en: 'Storytelling reveals meaning without committing the error of defining it.', autor: 'Hannah Arendt', obra: 'Men in Dark Times' },
  { pt: 'Respirei fundo e ouvi o velho orgulho do meu coração: existo, existo, existo.', en: 'I took a deep breath and listened to the old brag of my heart: I am, I am, I am.', autor: 'Sylvia Plath', obra: 'The Bell Jar' },
  { pt: 'Tenha paciência com tudo o que não está resolvido em seu coração e tente amar as próprias questões como se fossem quartos fechados ou livros escritos numa língua estrangeira.', en: 'Be patient toward all that is unsolved in your heart and try to love the questions themselves as if they were locked rooms and books written in a very foreign language.', autor: 'Rainer Maria Rilke', obra: 'Cartas a um Jovem Poeta' },
  { pt: 'Um clássico é um livro que nunca terminou de dizer o que tinha para dizer.', en: 'A classic is a book that has never finished saying what it has to say.', autor: 'Italo Calvino', obra: 'Por Que Ler os Clássicos' },
  { pt: 'Tudo que não invento é falso.', en: 'Everything I do not invent is false.', autor: 'Manoel de Barros', obra: 'Memórias Inventadas' },
  { pt: 'A casa é o nosso canto do mundo.', en: 'Home is our corner of the world.', autor: 'Gaston Bachelard', obra: 'A Poética do Espaço' },
  { pt: 'Um leitor vive mil vidas antes de morrer. Quem nunca lê vive uma só.', en: 'A reader lives a thousand lives before dying. The man who never reads lives only one.', autor: 'George R. R. Martin', obra: 'Uma Dança com Dragões' },
  { pt: 'Os verdadeiros analfabetos são os que aprenderam a ler e não leem.', en: 'The true illiterates are those who learned to read and do not read.', autor: 'Mario Quintana', obra: 'Da Preguiça como Método de Trabalho' },
  { pt: 'Se podes olhar, vê. Se podes ver, repara.', en: 'If you can look, see. If you can see, observe.', autor: 'José Saramago', obra: 'Ensaio sobre a Cegueira' },
  { pt: 'O poeta é um fingidor. Finge tão completamente que chega a fingir que é dor a dor que deveras sente.', en: 'The poet is a faker. He fakes so completely that he even fakes the pain he truly feels.', autor: 'Fernando Pessoa', obra: 'Autopsicografia' },
  { pt: 'Um livro deve ser o machado para o mar congelado dentro de nós.', en: 'A book must be the axe for the frozen sea within us.', autor: 'Franz Kafka', obra: 'Carta a Oskar Pollak' },
  { pt: 'Verde, que te quero verde.', en: 'Green, how I want you green.', autor: 'Federico García Lorca', obra: 'Romance Sonâmbulo' },
  { pt: 'Viver é muito perigoso.', en: 'Living is very dangerous.', autor: 'Guimarães Rosa', obra: 'Grande Sertão: Veredas' },
  { pt: 'Tudo no mundo começou com um sim.', en: 'Everything in the world began with a yes.', autor: 'Clarice Lispector', obra: 'A Hora da Estrela' },
  { pt: 'Ao vencedor, as batatas.', en: 'To the victor, the potatoes.', autor: 'Machado de Assis', obra: 'Quincas Borba' },
  { pt: 'O essencial é invisível aos olhos.', en: 'What is essential is invisible to the eye.', autor: 'Saint-Exupéry', obra: 'O Pequeno Príncipe' },
  { pt: 'Navegar é preciso; viver não é preciso.', en: 'To sail is necessary; to live is not.', autor: 'Fernando Pessoa', obra: 'Navegar é Preciso' },
  { pt: 'A liberdade é pouco. O que desejo ainda não tem nome.', en: 'Freedom is not enough. What I want still has no name.', autor: 'Clarice Lispector', obra: 'Perto do Coração Selvagem' },
  { pt: 'A beleza salvará o mundo.', en: 'Beauty will save the world.', autor: 'Dostoiévski', obra: 'O Idiota' },
  { pt: 'Todas as famílias felizes se parecem; cada infeliz o é à sua maneira.', en: 'All happy families are alike; each unhappy family is unhappy in its own way.', autor: 'Tolstói', obra: 'Anna Kariênina' },
  { pt: 'Sempre imaginei o Paraíso como uma espécie de biblioteca.', en: 'I have always imagined that Paradise will be a kind of library.', autor: 'Jorge Luis Borges', obra: 'Poema dos Dons' },
  { pt: 'No meio do caminho tinha uma pedra.', en: 'In the middle of the road there was a stone.', autor: 'Carlos Drummond de Andrade', obra: 'No Meio do Caminho' },
  { pt: 'É a tua hora e a tua vez. É hora e vez. De abrir a casa para a alegria.', en: 'It is your hour and your turn — to open the house to joy.', autor: 'Cora Coralina', obra: 'Vintém de Cobre' },
  { pt: 'Um quarto só seu — e dinheiro — para escrever ficção.', en: 'A room of one’s own and money, to write fiction.', autor: 'Virginia Woolf', obra: 'Um Teto Todo Seu' },
  { pt: 'A vida inteira que podia ter sido e que não foi.', en: 'The whole life that could have been and was not.', autor: 'Manuel Bandeira', obra: 'Pneumotórax' },
  { pt: 'As estirpes condenadas a cem anos de solidão não tinham uma segunda oportunidade sobre a terra.', en: 'Lineages condemned to one hundred years of solitude did not have a second chance on earth.', autor: 'Gabriel García Márquez', obra: 'Cem Anos de Solidão' },
  { pt: 'Quando nasci, um anjo esbelto, desses que tocam trombeta, anunciou: vai carregar bandeira.', en: 'When I was born, a lean angel, the kind that plays the trumpet, announced: she will carry a flag.', autor: 'Adélia Prado', obra: 'Com Licença Poética' },
];

// ─────────────────────────────────────────────────────────────
// HOJE NA MARGINÁLIA — banner rotativo (curadoria editorial)
// Cada item: {kind, headline_pt, headline_en, sub_pt, sub_en, accent}
// kind: 'premio' | 'lancamento' | 'efemeride' | 'reedicao' | 'citacao' | 'resenha'
// ─────────────────────────────────────────────────────────────
// Semente enxuta e ATEMPORAL (revisada 2026-07-27): só efemérides perenes
// (aparecem apenas no mês do fato — ver curInSeason). Prêmios, citações e
// lançamentos vivem na nuvem (curadoria_items), onde são renovados e retirados
// sem deploy. NÃO acrescentar aqui item que envelhece (ano de prêmio, "há N anos").
const HOJE_BANNER = [
  {
    id: 'h1', kind: 'premio', accent: 'ochre',
    headline_pt: 'Nobel de Literatura 2026 · Anne Carson, do Canadá',
    headline_en: 'Nobel Prize in Literature 2026 · Anne Carson, from Canada',
    sub_pt: 'Poeta, ensaísta e tradutora de clássicos gregos — a Academia Sueca elogiou uma obra "audaciosa e inventiva, em diálogo lúdico com a tradição clássica".',
    sub_en: 'Poet, essayist and translator of Greek classics — the Swedish Academy praised work "bold and inventive, in playful dialogue with the classical tradition".',
  },
  {
    id: 'h2', kind: 'premio', accent: 'terra',
    headline_pt: 'Booker Prize 2026 · seis finalistas; vencedor em 9 de novembro',
    headline_en: 'Booker Prize 2026 · six shortlisted; winner on 9 November',
    sub_pt: 'Marlon James, Douglas Stuart, Elizabeth Strout, M. John Harrison, Luke Kennard e Rebecca Perry disputam £ 50.000. Júri presidido por Mary Beard.',
    sub_en: 'Marlon James, Douglas Stuart, Elizabeth Strout, M. John Harrison, Luke Kennard and Rebecca Perry vie for £50,000. Jury chaired by Mary Beard.',
  },
  {
    id: 'h3', kind: 'premio', accent: 'plum',
    headline_pt: 'Jabuti 2026 · cerimônia em 27 de outubro, na Sala São Paulo',
    headline_en: 'Jabuti 2026 · ceremony on 27 October at Sala São Paulo',
    sub_pt: 'Adélia Prado (Poesia), Milton Hatoum e Itamar Vieira Junior (Romance Literário) entre os finalistas do 68º Jabuti.',
    sub_en: 'Adélia Prado (Poetry), Milton Hatoum and Itamar Vieira Junior (Literary Fiction) among the finalists for the 68th Jabuti Prize.',
  },
  {
    id: 'h4', kind: 'efemeride', accent: 'sage',
    headline_pt: '20 de outubro · Arthur Rimbaud nasce em Charleville (1854)',
    headline_en: 'October 20 · Arthur Rimbaud is born in Charleville (1854)',
    sub_pt: 'Escreveu toda a sua obra antes dos 20 anos — depois abandonou a literatura pela África.',
    sub_en: 'He wrote his entire body of work before turning 20 — then abandoned literature for Africa.',
  },
  {
    id: 'h5', kind: 'efemeride', accent: 'olive',
    headline_pt: '21 de outubro · Samuel Taylor Coleridge nasce (1772)',
    headline_en: 'October 21 · Samuel Taylor Coleridge is born (1772)',
    sub_pt: '"A Balada do Velho Marinheiro" e o ópio — pai do Romantismo inglês.',
    sub_en: '"The Rime of the Ancient Mariner" and opium — father of English Romanticism.',
  },
  {
    id: 'h6', kind: 'premio', accent: 'rose',
    headline_pt: 'Prêmio Camões 2026 · Lídia Jorge, Portugal',
    headline_en: 'Camões Prize 2026 · Lídia Jorge, Portugal',
    sub_pt: '"O Dia dos Prodígios", "Misericórdia" (Prix Médicis estrangeiro) — maior prêmio da língua portuguesa.',
    sub_en: '"O Dia dos Prodígios", "Misericórdia" (Prix Médicis for foreign fiction) — the greatest prize of the Portuguese language.',
  },
];

// ─────────────────────────────────────────────────────────────
// CURADORIA — lista mais longa (visualizada em "ver mais")
// ─────────────────────────────────────────────────────────────
// Semente ATEMPORAL (regra 2026-07-27): só efemérides perenes e curiosidades sem data.
// Conteúdo de prêmio/semana vive na nuvem (curadoria_items) e entra/sai sem deploy.
// CURADORIA = voz editorial do clube: curiosidades, conexões, contexto, tema do mês.
// ÂNCORA EDITORIAL: cada card diz POR QUE existe — por um RÓTULO ou por uma DATA.
//  • `anchor_pt`/`anchor_en` → rótulo contextual (você sabia?, conexão literária, contexto…).
//  • `date` → quando a DATA é o argumento: toda EFEMÉRIDE (a tarja mostra o dia do fato,
//    ex.: '03 jun') e anos que enquadram a obra (ex.: '1947'). ATEMPORAL: a efeméride traz
//    a data do próprio fato, nunca "hoje"/"esta semana" (o conteúdo não é atualizado todo dia).
const CURADORIA = [
  { id: 'c1', kind: 'tematica', anchor_pt: 'Nobel de Literatura · 2026', anchor_en: 'Nobel Prize in Literature · 2026',
    title_pt: 'Anne Carson: onde a poesia encontra o mito grego',
    title_en: 'Anne Carson: where poetry meets Greek myth',
    desc_pt: 'A canadense Anne Carson, laureada em 2026, é poeta, ensaísta e tradutora de clássicos. Em "Autobiografia de Vermelho" (1998), refaz um mito de Estesícoro como romance em versos; em "Eros o Amargo", mergulha em Safo. A Academia Sueca a elogiou por uma obra "audaciosa e inventiva, em diálogo lúdico com a tradição clássica" — um convite a redescobrir a Antiguidade como literatura viva.',
    desc_en: 'Canadian poet Anne Carson, the 2026 laureate, is also essayist and translator of classics. "Autobiography of Red" (1998) retells a Stesichorus myth as a novel in verse; "Eros the Bittersweet" dives into Sappho. The Swedish Academy praised work "bold and inventive, in playful dialogue with the classical tradition" — an invitation to rediscover Antiquity as living literature.' },
  { id: 'c2', kind: 'efemeride', date: '20 out',
    title_pt: 'Rimbaud: o gênio que abandonou a literatura aos 20 anos',
    title_en: 'Rimbaud: the genius who abandoned literature at 20',
    desc_pt: 'Nascido em 20 de outubro de 1854, Arthur Rimbaud escreveu "Uma Estação no Inferno" e as "Iluminações" antes dos 20 anos. Depois abandonou a poesia e tornou-se comerciante no Yemen e na Abissínia. Quando morreu, em 1891, mal sabia que havia mudado a poesia do século XX.',
    desc_en: 'Born on October 20, 1854, Arthur Rimbaud wrote "A Season in Hell" and the "Illuminations" before turning 20. He then abandoned poetry and became a merchant in Yemen and Abyssinia. When he died in 1891, he barely knew he had transformed twentieth-century poetry.' },
  { id: 'c3', kind: 'curiosidade', anchor_pt: 'você sabia?', anchor_en: 'did you know?',
    title_pt: 'Jabuti 2026: Adélia Prado, Milton Hatoum e Itamar Vieira Junior finalistas',
    title_en: 'Jabuti 2026: Adélia Prado, Milton Hatoum and Itamar Vieira Junior as finalists',
    desc_pt: 'A 68ª edição do Jabuti reúne três gerações da prosa brasileira. Adélia Prado, aos 90 anos, concorre em Poesia com "O Jardim das Oliveiras". Na categoria Romance Literário, Milton Hatoum traz "Dança de Enganos" e Itamar Vieira Junior, "Coração Sem Medo". A cerimônia é em 27 de outubro, na Sala São Paulo.',
    desc_en: 'The 68th Jabuti Prize brings together three generations of Brazilian prose. Adélia Prado, at 90, competes in Poetry with "O Jardim das Oliveiras". In Literary Fiction, Milton Hatoum presents "Dança de Enganos" and Itamar Vieira Junior, "Coração Sem Medo". The ceremony is on 27 October at Sala São Paulo.' },
  { id: 'c4', kind: 'conexao', anchor_pt: 'conexão literária', anchor_en: 'literary connection',
    title_pt: 'Leu Saramago? Descubra Lídia Jorge',
    title_en: 'Read Saramago? Discover Lídia Jorge',
    desc_pt: 'José Saramago e Lídia Jorge são os dois pilares do romance português contemporâneo. Saramago venceu o Nobel (1998); Jorge ganhou o Camões 2026 e o Prix Médicis estrangeiro com "Misericórdia". Os dois partem da história para iluminar o presente — mas com vozes radicalmente distintas: Saramago, a frase longa e o ceticismo; Jorge, o lirismo e a memória da terra.',
    desc_en: 'José Saramago and Lídia Jorge are the twin pillars of contemporary Portuguese fiction. Saramago won the Nobel (1998); Jorge took the Camões 2026 and the Prix Médicis for foreign fiction with "Misericórdia". Both use history to illuminate the present — but in radically different voices: Saramago, long sentences and scepticism; Jorge, lyricism and the memory of the land.' },
  { id: 'c5', kind: 'contexto', anchor_pt: 'contexto histórico', anchor_en: 'historical context',
    title_pt: 'O Nobel que Sartre recusou — e o que isso diz sobre os prêmios',
    title_en: 'The Nobel Sartre refused — and what that says about prizes',
    desc_pt: 'Em outubro de 1964, Jean-Paul Sartre recusou o Nobel de Literatura — o único caso na história do prêmio. Argumentou que aceitar tornaria o escritor uma instituição e comprometeria sua liberdade intelectual. Toda temporada de prêmios é também uma pergunta: quem define o valor de uma obra?',
    desc_en: 'In October 1964, Jean-Paul Sartre refused the Nobel Prize in Literature — the only such refusal in the history of the award. He argued that accepting would turn a writer into an institution. Every prize season is also a question: who decides the value of a work?' },
];

// ─────────────────────────────────────────────────────────────
// SAZONALIDADE — efeméride só aparece no MÊS dela
// ─────────────────────────────────────────────────────────────
// Regra (Radar e Curadoria): um card com `kind:'efemeride'` só entra na
// rotação do dia DENTRO do seu mês (em junho, só efemérides de junho). Todo o
// resto — você sabia?, conexão, contexto, no radar, citação, lançamento — é
// ATEMPORAL e aparece em qualquer mês (a data ali, quando há, é curiosidade,
// não o argumento do card). O mês da efeméride vem de, nesta ordem:
//   1. `item.month` (1–12, override explícito — opcional, à prova de futuro);
//   2. `item.date` no formato 'DD mmm' (ex.: '21 jun') — usado na Curadoria;
//   3. "DD de <mês>" no texto (headline/título) — usado no Radar (sem `date`).
// Efeméride sem mês legível nunca é escondida (fallback seguro).
const _CUR_MAB = { jan: 1, fev: 2, mar: 3, abr: 4, mai: 5, jun: 6, jul: 7, ago: 8, set: 9, out: 10, nov: 11, dez: 12 };
const _CUR_MFULL = { janeiro: 1, fevereiro: 2, 'março': 3, marco: 3, abril: 4, maio: 5, junho: 6, julho: 7, agosto: 8, setembro: 9, outubro: 10, novembro: 11, dezembro: 12 };
function _curEfemerideMonth(item) {
  if (!item) return null;
  if (item.month >= 1 && item.month <= 12) return item.month;
  if (item.date) {
    const m = String(item.date).toLowerCase().match(/\b(jan|fev|mar|abr|mai|jun|jul|ago|set|out|nov|dez)\b/);
    if (m) return _CUR_MAB[m[1]];
  }
  const txt = (item.headline_pt || item.title_pt || '').toLowerCase();
  const t = txt.match(/\b\d{1,2}\s+de\s+(janeiro|fevereiro|mar[çc]o|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro)\b/);
  if (t) return _CUR_MFULL[t[1].replace('marco', 'março')] || _CUR_MFULL[t[1]] || null;
  return null;
}
// true = pode aparecer agora. Atemporal sempre; efeméride só no mês corrente.
function curInSeason(item, now) {
  if (!item || item.kind !== 'efemeride') return true;
  const m = _curEfemerideMonth(item);
  if (m == null) return true;
  return m === ((now || new Date()).getMonth() + 1);
}
window.curInSeason = curInSeason;

// Expõe os blocos editoriais (sementes) no window para que a rotina/nuvem
// possa FUNDIR itens validados da tabela curadoria_items nos mesmos arrays
// que a home renderiza (ver loadCuradoria em lib/cloud.jsx). Mesma referência:
// dar push aqui faz a home enxergar o conteúdo novo após um re-render.
window.HOJE_BANNER = HOJE_BANNER;
window.CURADORIA = CURADORIA;
window.FRASES_MARCANTES = FRASES_MARCANTES;
window.ECOS_CURADOS = ECOS_CURADOS;
window.PONTES_OBRAS = PONTES_OBRAS;
window.pontesNaEstante = pontesNaEstante;

// ─────────────────────────────────────────────────────────────
// PARA VOCÊ — sugestões personalizadas por livro lido
// chave: id do livro → array de sugestões
// ─────────────────────────────────────────────────────────────
const SUGESTOES_POR_LIVRO = {
  'meditacoes': [
    { title: 'Cartas a Lucílio', author: 'Sêneca', why_pt: 'O outro pilar do estoicismo romano — em forma epistolar.', why_en: 'The other pillar of Roman stoicism — in letter form.' },
    { title: 'Manual de Epicteto', author: 'Epicteto', why_pt: 'O estoicismo praticado por um ex-escravo. Curto e direto.', why_en: 'Stoicism practiced by a former slave. Short and direct.' },
    { title: 'Bhagavad Gita', author: 'Anônimo', why_pt: 'O paralelo oriental: ação sem apego ao fruto.', why_en: 'The Eastern parallel: action without attachment to fruit.' },
  ],
};

// ─────────────────────────────────────────────────────────────
// Helpers para metas (challenges) — calcula janela de cada período
// ─────────────────────────────────────────────────────────────
function periodWindow(period, ref = new Date(), customStart, customEnd) {
  const y = ref.getFullYear();
  const m = ref.getMonth();
  const pad = (n) => String(n).padStart(2, '0');
  const fmt = (d) => `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
  switch (period) {
    case 'month': {
      const s = new Date(y, m, 1);
      const e = new Date(y, m+1, 0);
      return { startsAt: fmt(s), endsAt: fmt(e), label: ref.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }) };
    }
    case 'bimester': {
      const s = new Date(y, m, 1);
      const e = new Date(y, m+2, 0);
      return { startsAt: fmt(s), endsAt: fmt(e), label: 'Bimestre' };
    }
    case 'trimester': {
      const s = new Date(y, m, 1);
      const e = new Date(y, m+3, 0);
      return { startsAt: fmt(s), endsAt: fmt(e), label: 'Trimestre' };
    }
    case 'semester': {
      const s = new Date(y, m, 1);
      const e = new Date(y, m+6, 0);
      return { startsAt: fmt(s), endsAt: fmt(e), label: 'Semestre' };
    }
    case 'year': {
      return { startsAt: `${y}-01-01`, endsAt: `${y}-12-31`, label: `Ano ${y}` };
    }
    case 'custom': {
      return { startsAt: customStart || fmt(ref), endsAt: customEnd || fmt(ref), label: 'Personalizado' };
    }
    case 'open':
    default:
      return { startsAt: null, endsAt: null, label: 'Sem prazo' };
  }
}

// Tipos de meta disponíveis no editor
const CHALLENGE_TYPES = [
  { id: 'count',  label_pt: 'Por número de livros',  label_en: 'By number of books',  hint_pt: 'ex.: 12 livros em 2026', icon: 'book' },
  { id: 'pages',  label_pt: 'Por número de páginas', label_en: 'By total pages',      hint_pt: 'ex.: 5.000 páginas',     icon: 'list' },
  { id: 'theme',  label_pt: 'Por tema',              label_en: 'By theme',            hint_pt: 'ex.: 4 livros de filosofia oriental', icon: 'tag' },
  { id: 'author', label_pt: 'Por autor',             label_en: 'By author',           hint_pt: 'ex.: toda obra de Clarice Lispector', icon: 'user' },
  { id: 'free',   label_pt: 'Personalizada',         label_en: 'Custom',              hint_pt: 'meta livre, com seu nome e descrição', icon: 'pen' },
];

const CHALLENGE_PERIODS = [
  { id: 'month',     label_pt: 'Mensal',         label_en: 'Monthly' },
  { id: 'bimester',  label_pt: 'Bimensal',       label_en: 'Bimonthly' },
  { id: 'trimester', label_pt: 'Trimestral',     label_en: 'Quarterly' },
  { id: 'semester',  label_pt: 'Semestral',      label_en: 'Semestral' },
  { id: 'year',      label_pt: 'Anual',          label_en: 'Yearly' },
  { id: 'custom',    label_pt: 'Personalizado',  label_en: 'Custom dates' },
  { id: 'open',      label_pt: 'Sem prazo',      label_en: 'Open ended' },
];

// Sugestões de seed de metas (não persistidas — apenas inspiração no editor)
const CHALLENGE_SUGESTOES = [
  { title_pt: '12 livros em 2026', type: 'count', target: 12, period: 'year' },
  { title_pt: '6.000 páginas em 2026', type: 'pages', target: 6000, period: 'year' },
  { title_pt: 'Mês de estoicismo', type: 'theme', target: 2, period: 'month', filter: { theme: 'estoicismo' } },
  { title_pt: 'Trimestre de Clarice', type: 'author', target: 3, period: 'trimester', filter: { author: 'Lispector' } },
  { title_pt: 'Vozes femininas — bimestre', type: 'count', target: 2, period: 'bimester' },
];

// ─────────────────────────────────────────────────────────────
// MEMÓRIA — gera frases sobre o tempo que passa entre você e os livros
// "Faz X dias que abriu Meditações", "Há Y meses você terminou Tao",
// "Esta semana faz 1 ano de Z" — convite poético, não notificação.
// ─────────────────────────────────────────────────────────────
function computeMemorias({ books, notes, today = new Date() } = {}) {
  // na vitrine (estante de exemplos) não há memórias reais
  if (typeof window !== 'undefined' && window.__demoShelf) return [];
  const out = [];
  const dayMs = 1000 * 60 * 60 * 24;

  function daysBetween(d1, d2) {
    return Math.floor((d2.getTime() - new Date(d1).getTime()) / dayMs);
  }

  function plural(n, sing, plur) { return n === 1 ? sing : plur; }

  function timeWord(days) {
    if (days < 7) return `${days} ${plural(days, 'dia', 'dias')}`;
    if (days < 30) {
      const w = Math.round(days / 7);
      return `${w} ${plural(w, 'semana', 'semanas')}`;
    }
    if (days < 365) {
      const m = Math.round(days / 30);
      return `${m} ${plural(m, 'mês', 'meses')}`;
    }
    let y = Math.floor(days / 365);
    let restMonths = Math.round((days - y * 365) / 30);
    if (restMonths >= 12) { y += Math.floor(restMonths / 12); restMonths = restMonths % 12; }
    if (restMonths === 0) return `${y} ${plural(y, 'ano', 'anos')}`;
    return `${y} ${plural(y, 'ano', 'anos')} e ${restMonths} ${plural(restMonths, 'mês', 'meses')}`;
  }

  // 1. Livros em leitura — quanto tempo desde abertura
  const reading = (books || []).filter(b => b.status === 'reading' && b.startedAt);
  reading.forEach(b => {
    const days = daysBetween(b.startedAt, today);
    if (days < 0) return;
    let text;
    if (days === 0) text = `Você começou *${b.title}* hoje.`;
    else if (days < 7) text = `Faz ${days} ${plural(days, 'dia', 'dias')} que abriu *${b.title}*.`;
    else if (days < 30) text = `Há ${timeWord(days)} você lê *${b.title}*. Sem pressa.`;
    else if (days < 90) text = `${timeWord(days)} caminhando com *${b.title}*.`;
    else if (days < 180) text = `*${b.title}* te acompanha há ${timeWord(days)}. Vale uma sessão hoje?`;
    else text = `Faz ${timeWord(days)} desde a primeira página de *${b.title}*. O ritmo é seu.`;
    out.push({ kind: 'leitura_em_curso', text, days, bookId: b.id });
  });

  // 2. Livros lidos — quanto tempo desde o término
  const finished = (books || []).filter(b => b.status === 'read' && b.finishedAt);
  finished.forEach(b => {
    const days = daysBetween(b.finishedAt, today);
    if (days < 0) return;
    let text;
    if (days === 0) text = `Hoje você terminou *${b.title}*.`;
    else if (days === 30) text = `Faz um mês que terminou *${b.title}*. O que ficou?`;
    else if (days === 180) text = `Há seis meses você fechou *${b.title}*.`;
    else if (days === 365) text = `Faz exatamente um ano de *${b.title}*. Releia uma página.`;
    else if (days % 365 === 0 && days >= 365) text = `${days/365} ${plural(days/365, 'ano', 'anos')} desde *${b.title}*.`;
    else if (days < 30) text = `Há ${timeWord(days)} você fechou *${b.title}*.`;
    else if (days < 365) text = `*${b.title}* fechou há ${timeWord(days)}.`;
    else text = `*${b.title}* — lido faz ${timeWord(days)}.`;
    out.push({ kind: 'lido_passado', text, days, bookId: b.id });
  });

  // 3. Pausados há muito — convite suave
  const paused = (books || []).filter(b => b.status === 'paused' && b.startedAt);
  paused.forEach(b => {
    const days = daysBetween(b.startedAt, today);
    if (days < 30) return;
    out.push({
      kind: 'pausado',
      text: `*${b.title}* está em pausa há ${timeWord(days)}. Voltar ou liberar?`,
      days, bookId: b.id,
    });
  });

  return out;
}

// ─── Laureados do Nobel de Literatura ────────────────────────────────────
// Fonte: a lista da página /nobel/ (defaultData), categorias dos VENCEDORES
// (1901–2026). Serve para acender a medalha 🏅 quando a leitora adiciona à
// Biblioteca um livro de autor laureado. Triplas [autor, ano, país].
// ⚠️ Espelho manual: ao incluir um novo laureado, atualizar aqui E em /nobel/.
const NOBEL_LAUREATES = [
  ['Sully Prudhomme',1901,'França'],['Theodor Mommsen',1902,'Alemanha'],
  ['Bjørnstjerne Bjørnson',1903,'Noruega'],['Frédéric Mistral',1904,'França'],
  ['José Echegaray',1904,'Espanha'],['Henryk Sienkiewicz',1905,'Polônia'],
  ['Giosuè Carducci',1906,'Itália'],['Rudyard Kipling',1907,'Reino Unido'],
  ['Rudolf Eucken',1908,'Alemanha'],['Selma Lagerlöf',1909,'Suécia'],
  ['Paul Heyse',1910,'Alemanha'],['Maurice Maeterlinck',1911,'Bélgica'],
  ['Gerhart Hauptmann',1912,'Alemanha'],['Rabindranath Tagore',1913,'Índia'],
  ['Romain Rolland',1915,'França'],['Verner von Heidenstam',1916,'Suécia'],
  ['Karl Gjellerup',1917,'Dinamarca'],['Henrik Pontoppidan',1917,'Dinamarca'],
  ['Carl Spitteler',1919,'Suíça'],['Knut Hamsun',1920,'Noruega'],
  ['Anatole France',1921,'França'],['Jacinto Benavente',1922,'Espanha'],
  ['W.B. Yeats',1923,'Irlanda'],['William Butler Yeats',1923,'Irlanda'],
  ['Władysław Reymont',1924,'Polônia'],['George Bernard Shaw',1925,'Irlanda'],
  ['Grazia Deledda',1926,'Itália'],['Henri Bergson',1927,'França'],
  ['Sigrid Undset',1928,'Noruega'],['Thomas Mann',1929,'Alemanha'],
  ['Sinclair Lewis',1930,'EUA'],['Erik Axel Karlfeldt',1931,'Suécia'],
  ['John Galsworthy',1932,'Reino Unido'],['Ivan Bunin',1933,'Rússia'],
  ['Luigi Pirandello',1934,'Itália'],['Eugene O\'Neill',1936,'EUA'],
  ['Roger Martin du Gard',1937,'França'],['Pearl S. Buck',1938,'EUA'],
  ['Frans Eemil Sillanpää',1939,'Finlândia'],['Johannes V. Jensen',1944,'Dinamarca'],
  ['Gabriela Mistral',1945,'Chile'],['Hermann Hesse',1946,'Alemanha'],
  ['Herman Hesse',1946,'Alemanha'], // alias p/ o typo comum (um 'n' só) — sem ambiguidade

  ['André Gide',1947,'França'],['T.S. Eliot',1948,'Reino Unido'],
  ['Thomas Stearns Eliot',1948,'Reino Unido'],['William Faulkner',1949,'EUA'],
  ['Bertrand Russell',1950,'Reino Unido'],['Pär Lagerkvist',1951,'Suécia'],
  ['François Mauriac',1952,'França'],['Winston Churchill',1953,'Reino Unido'],
  ['Ernest Hemingway',1954,'EUA'],['Halldór Laxness',1955,'Islândia'],
  ['Juan Ramón Jiménez',1956,'Espanha'],['Albert Camus',1957,'França'],
  ['Boris Pasternak',1958,'URSS'],['Salvatore Quasimodo',1959,'Itália'],
  ['Saint-John Perse',1960,'França'],['Ivo Andrić',1961,'Iugoslávia'],
  ['John Steinbeck',1962,'EUA'],['Giorgos Seferis',1963,'Grécia'],
  ['Jean-Paul Sartre',1964,'França'],['Mikhail Sholokhov',1965,'URSS'],
  ['Shmuel Yosef Agnon',1966,'Israel'],['Nelly Sachs',1966,'Alemanha/Suécia'],
  ['Miguel Ángel Asturias',1967,'Guatemala'],['Yasunari Kawabata',1968,'Japão'],
  ['Samuel Beckett',1969,'Irlanda'],['Aleksandr Solzhenitsyn',1970,'URSS'],
  ['Pablo Neruda',1971,'Chile'],['Heinrich Böll',1972,'Alemanha'],
  ['Patrick White',1973,'Austrália'],['Eyvind Johnson',1974,'Suécia'],
  ['Harry Martinson',1974,'Suécia'],['Eugenio Montale',1975,'Itália'],
  ['Saul Bellow',1976,'EUA'],['Vicente Aleixandre',1977,'Espanha'],
  ['Isaac Bashevis Singer',1978,'EUA'],['Odysseas Elytis',1979,'Grécia'],
  ['Czesław Miłosz',1980,'Polônia'],['Elias Canetti',1981,'Bulgária/Reino Unido'],
  ['Gabriel García Márquez',1982,'Colômbia'],['William Golding',1983,'Reino Unido'],
  ['Jaroslav Seifert',1984,'Tcheco-Eslováquia'],['Claude Simon',1985,'França'],
  ['Wole Soyinka',1986,'Nigéria'],['Joseph Brodsky',1987,'URSS/EUA'],
  ['Naguib Mahfouz',1988,'Egito'],['Camilo José Cela',1989,'Espanha'],
  ['Octavio Paz',1990,'México'],['Nadine Gordimer',1991,'África do Sul'],
  ['Derek Walcott',1992,'Santa Lúcia'],['Toni Morrison',1993,'EUA'],
  ['Kenzaburō Ōe',1994,'Japão'],['Seamus Heaney',1995,'Irlanda'],
  ['Wisława Szymborska',1996,'Polônia'],['Dario Fo',1997,'Itália'],
  ['José Saramago',1998,'Portugal'],['Günter Grass',1999,'Alemanha'],
  ['Gao Xingjian',2000,'China/França'],['V.S. Naipaul',2001,'Trinidad/Reino Unido'],
  ['Vidiadhar Surajprasad Naipaul',2001,'Trinidad/Reino Unido'],
  ['Imre Kertész',2002,'Hungria'],['J.M. Coetzee',2003,'África do Sul'],
  ['John Maxwell Coetzee',2003,'África do Sul'],['Elfriede Jelinek',2004,'Áustria'],
  ['Harold Pinter',2005,'Reino Unido'],['Orhan Pamuk',2006,'Turquia'],
  ['Doris Lessing',2007,'Reino Unido'],['J.M.G. Le Clézio',2008,'França'],
  ['Jean-Marie Gustave Le Clézio',2008,'França'],['Herta Müller',2009,'Romênia/Alemanha'],
  ['Mario Vargas Llosa',2010,'Peru'],['Tomas Tranströmer',2011,'Suécia'],
  ['Mo Yan',2012,'China'],['Alice Munro',2013,'Canadá'],
  ['Patrick Modiano',2014,'França'],['Svetlana Alexievich',2015,'Bielorrússia'],
  ['Bob Dylan',2016,'EUA'],['Kazuo Ishiguro',2017,'Reino Unido'],
  ['Olga Tokarczuk',2018,'Polônia'],['Peter Handke',2019,'Áustria'],
  ['Louise Glück',2020,'EUA'],['Abdulrazak Gurnah',2021,'Tanzânia/Reino Unido'],
  ['Annie Ernaux',2022,'França'],['Jon Fosse',2023,'Noruega'],
  ['Han Kang',2024,'Coreia do Sul'],['László Krasznahorkai',2025,'Hungria'],
  ['Anne Carson',2026,'Canadá'],
];

function _normNobelName(s) {
  return (s || '').toString().normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().replace(/\s+/g, ' ');
}
const _NOBEL_BY_NAME = {};
const _NOBEL_TOKENS = [];
NOBEL_LAUREATES.forEach(([author, ano, pais]) => {
  const n = _normNobelName(author);
  if (!_NOBEL_BY_NAME[n]) _NOBEL_BY_NAME[n] = { ano, pais };
  const toks = n.split(' ');
  _NOBEL_TOKENS.push({ first: toks[0], last: toks[toks.length - 1], ano, pais });
});

// Devolve { ano, pais } se o autor for laureado, senão null.
// Match: nome normalizado exato; depois primeiro+último nome ambos presentes
// (cobre acentos perdidos, ordem trocada e nomes do meio extra; exige os dois
// para não confundir parentes homônimos — ex. Heinrich ≠ Thomas Mann).
function nobelForAuthor(author) {
  const n = _normNobelName(author);
  if (!n) return null;
  if (_NOBEL_BY_NAME[n]) return _NOBEL_BY_NAME[n];
  const toks = n.split(' ');
  for (const L of _NOBEL_TOKENS) {
    if (L.first.length >= 2 && L.last.length >= 3
        && toks.indexOf(L.first) !== -1 && toks.indexOf(L.last) !== -1) {
      return { ano: L.ano, pais: L.pais };
    }
  }
  return null;
}

// PROJETOS DE LEITURA no claude.ai — onde mora a conversa sobre cada livro (e o "onde paramos").
// O app não conversa: no livro, leva de volta ao projeto. [título do projeto, uuid, ...outros nomes do livro no app]
// Livro novo: acrescentar aqui, ou colar o link em Editar livro (campo projetoUrl, que vence esta lista).
const PROJETOS_LEITURA = [
  ['Nó de víboras', '01a2d1d1-9e98-7397-8ad5-29e3bf3614d8'],
  ['Vamos comprar um poeta', '01a2cd22-8449-7326-99d2-9d345228c623'],
  ['Nossas noites', '01a2cbc7-b8a6-799e-89ff-91a670059170'],
  ['Teoria geral do esquecimento', '01a2bf8a-3a52-7757-85bc-56c19bb5a7c0'],
  ['O verão em que mamãe teve olhos verdes', '01a2b94c-f360-7bad-99c1-d0f808b08f99'],
  ['Crônica de uma morte anunciada', '01a2b4e1-beeb-7564-88c4-a33fe9e52947'],
  ['Eu que nunca conheci os homens', '01a2b4d7-aae0-7133-94ab-0ea1f7ac40fd'],
  ['A luzinha', '01a2b4d3-095e-792d-a204-ad5b3362d47b'],
  ['A honra perdida de Katharina Blum', '01a2aa3d-d947-7795-90a8-f4d31a3be9c7'],
  ['As meninas', '01a298ad-c044-707e-bd96-9e471c4e7a9b'],
  ['Lolita', '01a27272-349c-7123-811f-fb7a924f7d6d'],
  ['Jane Eyre', '01a250eb-dced-76f0-a97d-c3ee8435f0f7'],
  ['Os Imortais', '01a1fc08-1656-7140-9e34-690601aa27f3'],
  ['Meridiana', '01a1fc01-c2e2-766d-9efe-d94d4f9d711c'],
  ['Voladoras', '01a1fc01-31a0-770b-b567-dd81abb7df13'],
  ['O Deserto dos Tártaros', '01a1bdc6-25f0-732e-a5ae-2baaa44b7d56'],
  ['O Processo', '01a1bdc4-ba11-74ee-84ac-ccf9b9c6c2f2'],
  ['A Vida pela Frente', '01a18f14-dd96-75bd-9da0-b367aba40f56'],
  ['A Peste', '01a163e7-40b0-7575-a788-7c036a179af7'],
  ['Kappa e o Levante Imaginário', '01a15e73-c8ac-7701-8f59-08b4172501e5'],
  ['O Mundo se Despedaça', '01a14b06-e5e3-748b-919f-862eead6fc60'],
  ['Autobiografia do Vermelho', '01a12643-26f0-74b7-ae03-9e0162ec6948'],
  ['As Brasas', '01a0f1f6-f856-74d4-9358-2e876c333e88'],
  ['O Retrato de Dorian Gray', '01a0f1f6-3de7-7190-b601-782851621a51'],
  ['O Médico e o Monstro', '01a0f1f5-506f-7780-bde7-934c1675c9bb'],
  ['Ilíada', '01a0bc84-ab15-7291-b3b3-0cbf0d19f509'],
  ['Memórias do Subsolo', '01a0bc83-236f-70a7-ad0c-803d53988fb8'],
  ['Os perigos de fumar na cama', '01a0b706-d1c1-740b-80d6-94c9d55499ef'],
  ['Kentukis', '01a0973d-4b7b-7537-9bce-a68d63121e3e'],
  ['A Assombração da Casa da Colina', '01a05aee-2275-7684-bec9-c632af1511ca'],
  ['O Vermelho e o Negro', '01a02b6a-9177-73b4-9b63-bb5235cba543'],
  ['Guerra e Paz', '01a02b69-26c8-72ef-b1dc-391c918e67a2'],
  ['Um Conto de Duas Cidades', '01a02b67-708c-7546-bc17-5eb6a6c491b6'],
  ['Maria Antonieta', '01a02b65-c6d2-73cf-92b5-c8d945470217'],
  ['Relações Perigosas', '01a02b64-7836-76ff-a7ed-b4923987c65d', 'As Ligações Perigosas', 'Ligações Perigosas'],
  ['Os Devaneios do Caminhante Solitário', '01a02b61-3a11-7079-86cb-13eb51b26f52', 'Devaneios do caminhante solitário'],
  ['A Descida', '01a00c5e-fd8b-705b-acfb-abafafc0da6f'],
  ['A Volta do Parafuso', '01a00c5b-be3a-7065-b40d-dc4aed72c2af', 'A Outra Volta do Parafuso'],
  ['O Mestre e a Margarida', '019fbf36-eb49-7048-9991-cfb0223d7769', 'O mestre e Margarida'],
  ['O Som e a Fúria', '019f89dd-c3c8-7311-b273-27038346a70e'],
  ['Drácula', '019f89da-bf75-7764-bc23-be3ced5854dc'],
  ['Doutor Fausto', '019e1d38-1317-762f-9b45-3f83ad1140b2'],
  ['Pedro Páramo', '019f8471-cdb7-7173-a47c-72c6074c499b'],
  ['As Vinhas da Ira', '019f7040-1f79-753f-8090-11b036f384a7'],
  ['O Jogo da Amarelinha', '019f703e-c101-7539-b058-de2e5e7ec9c6'],
  ['Grande Sertão: Veredas', '019eefe5-426a-769b-baa3-c35bdeee5130'],
  ['A Montanha Mágica', '019eac34-6337-71f5-85b3-c4e39092afff'],
];
// link do projeto de leitura de um livro: o que ela colou no livro vence; senão, pelo título
// (igual, ou o título do app começa pelo do projeto: "Drácula Dark Edition…", "A descida: Um romance").
function projetoDeLeitura(book) {
  if (!book) return null;
  const proprio = String(book.projetoUrl || '').trim();
  if (/^https:\/\/claude\.ai\/project\//.test(proprio)) return proprio;
  const norm = (x) => String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
  const t = norm(book.title);
  if (!t) return null;
  for (const [titulo, uuid, ...outros] of PROJETOS_LEITURA) {
    for (const nome of [titulo, ...outros]) {
      const n = norm(nome);
      if (t === n || t.startsWith(n + ' ')) return 'https://claude.ai/project/' + uuid;
    }
  }
  return null;
}

Object.assign(window, { CLUBES, clubeAgora, PROJETOS_LEITURA, projetoDeLeitura, livroDoClubeNoAcervo, clubeAjustado, clubesCalendario, seriesDaLeitora, metasColetivasProximas,
  NOBEL_LAUREATES, nobelForAuthor,
  BOOK_CURRENT, NOTES_SEED, BOOKS_SEED, THEMES_STUDY, ACTIVITY,
  PONTES, PONTE_CATS, GLOSSARIO, ECOS_CURADOS, curatedEcos,
  PONTES_OBRAS, pontesNaEstante,
  BOOK_STATUS, SHELF_STATUS, bookOwned, bookOnShelf, bookDormant, bookMark, libraryViews,
  HOJE_BANNER, FRASES_MARCANTES, CURADORIA, SUGESTOES_POR_LIVRO,
  CHALLENGE_TYPES, CHALLENGE_PERIODS, CHALLENGE_SUGESTOES, periodWindow,
  computeMemorias,
  _refreshLive,
  currentBook,
});

_refreshLive();
