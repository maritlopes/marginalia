// screens.jsx — full prototype screens (non-home)

// Busca sem acento: "zafon" acha "Zafón", "jose" acha "José". No celular
// ninguém digita acento — sem isto a busca esconde livro que existe.
function buscaNorm(s) {
  return (s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
}

// ─────────────────────────────────────────────────────────────
// Datas de leitura (início/fim) — formatação e legenda da estante
// Parse por string (sem new Date) pra fuso horário não deslocar o dia.
// ─────────────────────────────────────────────────────────────
const MESES_CURTOS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
function fmtDataLeitura(v, omitYear = false) {
  const m = String(v || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return null;
  const mes = MESES_CURTOS[parseInt(m[2], 10) - 1];
  if (!mes) return null;
  return `${parseInt(m[3], 10)} ${mes}${omitYear ? '' : ' ' + m[1]}`;
}
// legenda das datas na estante: lendo/pausado → "desde …"; lido → "início — fim"
// (livro sem data fica sem legenda — nunca inventamos data)
function shelfDatesLabel(b) {
  const iniRaw = b.startedAt || b.readingSince;
  if (b.status === 'read') {
    const fim = fmtDataLeitura(b.finishedAt);
    const sameYear = iniRaw && b.finishedAt && String(iniRaw).slice(0, 4) === String(b.finishedAt).slice(0, 4);
    const ini = fmtDataLeitura(iniRaw, sameYear);
    if (ini && fim) return `${ini} — ${fim}`;
    if (fim) return `terminado em ${fim}`;
    if (ini) return `iniciado em ${ini}`;
    if (b.readIn) return `lido em ${b.readIn}`;
    return null;
  }
  if (b.status === 'reading' || b.status === 'paused') {
    const ini = fmtDataLeitura(iniRaw);
    return ini ? `desde ${ini}` : null;
  }
  return null;
}
// data de hoje no fuso local (toISOString é UTC — à noite no Brasil já é "amanhã")
function hojeLocalISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// ─────────────────────────────────────────────────────────────
// Book detail — deep reading view with progress, chapters, theme
// ─────────────────────────────────────────────────────────────
// ONDE PARAMOS — cartão do marcador que chega dos projetos de leitura (marcador_inbox →
// MG.aplicarMarcador). Mostra onde ela está e a pergunta em aberto; "da última vez" e o
// resumo dos últimos capítulos ficam recolhidos (sem spoiler: param onde ela parou).
function OndeParamos({ op, projeto, lido }) {
  const [aberto, setAberto] = React.useState(false);
  const temMarcador = !!(op && (op.onde || op.pagina != null)) && !lido;
  if (!temMarcador && !projeto) return null;
  const dia = temMarcador && op.day ? (window.fmtDiaCurto ? window.fmtDiaCurto(op.day) : op.day) : '';
  const temMais = temMarcador && !!(op.daUltimaVez || op.ultimosCapitulos);
  return (
    <div style={{ background: T.paper, border: `1px solid ${T.hairline}`, borderLeft: `3px solid ${T.olive}`, borderRadius: 12, padding: '14px 16px', marginBottom: 22 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 10 }}>
        <span style={{ fontFamily: T.serif, fontSize: 17, fontWeight: 600, color: T.ink }}>{lido ? 'Projeto de leitura' : 'Onde paramos'}</span>
        {dia && <span style={{ fontSize: 11, color: T.muted, whiteSpace: 'nowrap' }}>{dia} · no projeto</span>}
      </div>
      {temMarcador ? (
        <div style={{ fontFamily: T.serif, fontSize: 15, color: T.ink, marginTop: 6, lineHeight: 1.4 }}>
          {op.onde}{op.onde && op.pagina != null ? ' · ' : ''}{op.pagina != null ? `pág ${op.pagina}` : ''}
        </div>
      ) : (
        <div style={{ fontFamily: T.serif, fontStyle: 'italic', fontSize: 14.5, color: T.brown, marginTop: 6, lineHeight: 1.45 }}>
          {lido ? 'As conversas e notas deste livro ficaram no projeto de leitura do Claude.' : 'A conversa sobre este livro acontece no projeto de leitura do Claude. É lá que se pergunta onde paramos.'}
        </div>
      )}
      {temMarcador && op.pergunta && (
        <div style={{ fontFamily: T.serif, fontStyle: 'italic', fontSize: 14.5, color: T.brown, marginTop: 10, lineHeight: 1.45 }}>
          <span style={{ fontStyle: 'normal', fontFamily: T.sans, fontSize: 11, fontWeight: 600, color: T.olive, display: 'block', marginBottom: 2 }}>Pergunta em aberto</span>
          {op.pergunta}
        </div>
      )}
      {temMais && (
        <>
          <button onClick={() => setAberto(!aberto)} style={{ marginTop: 10, background: 'transparent', border: 0, padding: '6px 0', color: T.terra, fontSize: 12, fontWeight: 600, cursor: 'pointer', fontFamily: T.sans }}>
            {aberto ? 'Recolher ▴' : 'Da última vez e últimos capítulos ▾'}
          </button>
          {aberto && (
            <div style={{ fontSize: 13.5, color: T.brown, lineHeight: 1.5 }}>
              {op.daUltimaVez && <p style={{ margin: '4px 0 8px' }}><strong style={{ color: T.ink }}>Da última vez.</strong> {op.daUltimaVez}</p>}
              {op.ultimosCapitulos && <p style={{ margin: '4px 0 0' }}><strong style={{ color: T.ink }}>Nos últimos capítulos.</strong> {op.ultimosCapitulos}</p>}
            </div>
          )}
        </>
      )}
      {projeto && (
        <a href={projeto} target="_blank" rel="noopener noreferrer" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, marginTop: 12, background: T.olive, color: T.cream, borderRadius: 8, padding: '9px 14px', fontSize: 13, fontWeight: 600, textDecoration: 'none', fontFamily: T.sans }}>
          {lido ? 'Abrir o projeto de leitura' : 'Continuar no projeto de leitura'} ↗
        </a>
      )}
    </div>
  );
}

// CARDS DO LIVRO — Personagens · O autor · Enredo até aqui, vindos dos projetos de leitura
// (cards_inbox → MG.aplicarCard → book.cards). Só texto, sem spoiler: elenco completo (cada um como
// entra na história) e sinopse de contracapa; a lista por capítulo antiga ainda é mostrada. Uma aba por card; aba sem conteúdo diz que ainda não chegou.
function CardsDoLivro({ cards }) {
  const c = cards || {};
  const abas = [['personagens', 'Personagens'], ['autor', 'O autor'], ['enredo', 'Enredo']];
  const primeira = (abas.find(([k]) => c[k]) || [null])[0];
  // começa RECOLHIDO: o card só abre no toque; tocar de novo na mesma pílula recolhe.
  const [aba, setAba] = React.useState(null);
  const [abertoP, setAbertoP] = React.useState(null);
  const [anteriores, setAnteriores] = React.useState(false);
  if (!primeira) return null;
  const card = aba ? c[aba] : null;
  const dia = card && card.enviadoEm ? (window.fmtDiaCurto ? window.fmtDiaCurto(String(card.enviadoEm).slice(0, 10)) : String(card.enviadoEm).slice(0, 10)) : '';
  const rot = { fontFamily: T.sans, fontSize: 11, fontWeight: 600, color: T.olive };
  const corpo = { fontSize: 13.5, color: T.brown, lineHeight: 1.5 };
  let conteudo = null;
  if (!aba) {
    conteudo = null;
  } else if (!card) {
    conteudo = <div style={{ fontFamily: T.serif, fontStyle: 'italic', fontSize: 14, color: T.muted, lineHeight: 1.45 }}>Ainda não chegou do projeto de leitura.</div>;
  } else if (aba === 'personagens') {
    conteudo = (card.conteudo.grupos || []).map((g, gi) => (
      <div key={gi} style={{ marginTop: gi ? 14 : 0 }}>
        {g.nome && <div style={{ ...rot, textTransform: 'uppercase', letterSpacing: 0.6, marginBottom: 4 }}>{g.nome}</div>}
        {g.personagens.map((p, pi) => {
          const id = gi + '.' + pi;
          const aberto = abertoP === id;
          const temMais = !!(p.ligaSe || p.ateAgora || p.primeiraVez);
          return (
            <div key={pi} onClick={() => temMais && setAbertoP(aberto ? null : id)}
              style={{ padding: '8px 0', borderTop: pi ? `1px solid ${T.hairlineSoft}` : 0, cursor: temMais ? 'pointer' : 'default' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                <span style={{ fontFamily: T.serif, fontSize: 15.5, fontWeight: 600, color: T.ink, overflowWrap: 'anywhere' }}>{p.nome}</span>
                {temMais && <span style={{ fontSize: 11, color: T.terra, flexShrink: 0 }}>{aberto ? '▴' : '▾'}</span>}
              </div>
              {p.outrosNomes && p.outrosNomes.length > 0 && <div style={{ fontFamily: T.serif, fontStyle: 'italic', fontSize: 13, color: T.muted, marginTop: 1, overflowWrap: 'anywhere' }}>também {p.outrosNomes.join(' · ')}</div>}
              {p.quem && <div style={{ ...corpo, marginTop: 3 }}>{p.quem}</div>}
              {aberto && (
                <div style={{ ...corpo, marginTop: 6 }}>
                  {p.ligaSe && <p style={{ margin: '0 0 6px' }}><strong style={{ color: T.ink }}>Liga-se a.</strong> {p.ligaSe}</p>}
                  {p.ateAgora && <p style={{ margin: '0 0 6px' }}><strong style={{ color: T.ink }}>Até agora.</strong> {p.ateAgora}</p>}
                  {p.primeiraVez && <p style={{ margin: 0, fontSize: 12, color: T.muted }}>Aparece em: {p.primeiraVez}</p>}
                </div>
              )}
            </div>
          );
        })}
      </div>
    ));
  } else if (aba === 'autor') {
    const a = card.conteudo;
    conteudo = (
      <div>
        <div style={{ fontFamily: T.serif, fontSize: 17, fontWeight: 600, color: T.ink }}>{a.nome}</div>
        {a.datas && <div style={{ fontSize: 12, color: T.muted, marginTop: 2 }}>{a.datas}</div>}
        <p style={{ ...corpo, margin: '8px 0 0', whiteSpace: 'pre-line' }}>{a.resumo}</p>
        {a.paraEstaObra && <div style={{ marginTop: 10 }}><span style={{ ...rot, display: 'block', marginBottom: 2 }}>Para esta obra</span><p style={{ ...corpo, margin: 0, whiteSpace: 'pre-line' }}>{a.paraEstaObra}</p></div>}
        {a.fatos && a.fatos.length > 0 && <ul style={{ ...corpo, margin: '10px 0 0', paddingLeft: 18 }}>{a.fatos.map((f, i) => <li key={i} style={{ marginBottom: 3 }}>{f}</li>)}</ul>}
      </div>
    );
  } else if (card.conteudo.sinopse) {
    conteudo = <p style={{ ...corpo, fontSize: 14, margin: 0, whiteSpace: 'pre-line' }}>{card.conteudo.sinopse}</p>;
  } else {
    const caps = card.conteudo.capitulos || [];
    const VIS = 3;
    const ocultos = anteriores ? 0 : Math.max(0, caps.length - VIS);
    conteudo = (
      <div>
        {ocultos > 0 && (
          <button onClick={() => setAnteriores(true)} style={{ background: 'transparent', border: 0, padding: '0 0 8px', color: T.terra, fontSize: 12, fontWeight: 600, cursor: 'pointer', fontFamily: T.sans }}>
            Capítulos anteriores ({ocultos}) ▾
          </button>
        )}
        {caps.slice(ocultos).map((x, i) => (
          <div key={i} style={{ padding: '7px 0', borderTop: (i || ocultos) ? `1px solid ${T.hairlineSoft}` : 0 }}>
            {x.onde && <div style={{ ...rot, marginBottom: 2 }}>{x.onde}</div>}
            <div style={corpo}>{x.resumo}</div>
          </div>
        ))}
        {anteriores && caps.length > VIS && (
          <button onClick={() => setAnteriores(false)} style={{ background: 'transparent', border: 0, padding: '6px 0 0', color: T.terra, fontSize: 12, fontWeight: 600, cursor: 'pointer', fontFamily: T.sans }}>Recolher ▴</button>
        )}
      </div>
    );
  }
  return (
    <div style={{ background: T.paper, border: `1px solid ${T.hairline}`, borderLeft: `3px solid ${T.terra}`, borderRadius: 12, padding: aba ? '12px 14px 14px' : '12px 14px', marginBottom: 22 }}>
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: aba ? 10 : 0 }}>
        {abas.map(([k, nome]) => (
          <button key={k} onClick={() => { setAba(aba === k ? null : k); setAbertoP(null); setAnteriores(false); }} aria-expanded={aba === k} style={{
            border: `1px solid ${aba === k ? T.terra : T.hairline}`, background: aba === k ? T.terra : 'transparent',
            color: aba === k ? T.cream : (c[k] ? T.ink : T.muted), borderRadius: 999, padding: '6px 11px',
            fontSize: 12.5, fontWeight: 600, fontFamily: T.sans, cursor: 'pointer' }}>{nome} {aba === k ? '▴' : '▾'}</button>
        ))}
      </div>
      {card && (card.ateOnde || dia) && (
        <div style={{ fontSize: 11, color: T.muted, marginBottom: 8 }}>
          {card.ateOnde ? `${aba === 'enredo' ? 'resumo ' : ''}até ${card.ateOnde}` : (aba === 'enredo' && card.conteudo.sinopse ? 'sinopse sem spoilers' : '')}{(card.ateOnde || (aba === 'enredo' && card.conteudo.sinopse)) && dia ? ' · ' : ''}{dia ? `${dia} · do projeto` : ''}
        </div>
      )}
      {conteudo}
    </div>
  );
}

function ScreenBookDetail({ book = null, onNav = () => {}, onOpenSummary = () => {}, back = 'home' }) {
  // relê sempre a versão viva do livro na estante (para refletir edições recentes),
  // caindo para o objeto recebido e, por fim, para o livro atual / exemplo.
  const liveBook = (book && book.id) ? (window.BOOKS || []).find(x => x.id === book.id) : null;
  const b = liveBook || book || (typeof currentBook === 'function' ? currentBook() : BOOK_CURRENT);
  const isDemo = !b || (typeof BOOK_CURRENT !== 'undefined' && b.id === BOOK_CURRENT.id);
  const bookNotes = (window.NOTES || []).filter(n => (n.bookId && n.bookId === b.id) || (!n.bookId && n.book === b.title));
  // livro LIDO é 100% por definição (marcado pelo Editar pode ter ficado com pct antigo)
  const pct = b.status === 'read' ? 100 : (typeof b.pct === 'number' ? b.pct : 0);
  const currentPage = b.status === 'read' ? (b.pages || b.currentPage || 0) : (b.currentPage || 0);
  const openEditor = () => { if (typeof window.__editBook === 'function') window.__editBook(b); };
  // Devolver à estante → acervo: inverso do "tirar a poeira". O livro sai da
  // estante (status → null) e volta a ser adormecido, guardando a marca de leitura
  // equivalente (lido/lendo/quero) e a capa (não se perde). Reversível pelo ritual.
  const guardarNoAcervo = () => {
    if (typeof MG === 'undefined' || !MG.updateBook || !b.id) return;
    // confirma antes — um toque sem querer tirava o livro em leitura da estante
    if (window.confirm && !window.confirm(`Tirar “${b.title}” da estante?\n\nEle volta para o acervo como adormecido; dá para despertá-lo depois.`)) return;
    const mk = b.status === 'read' ? 'read' : (b.status === 'reading' || b.status === 'paused') ? 'reading' : 'tbr';
    MG.updateBook(b.id, { status: null, mark: mk });
    onNav(back);
  };

  // aba inicial normalmente 'sobre'; a "primeira porta" abre o livro já em 'ecos'
  // (window.__openBookTab) — lê uma vez e limpa, pra não afetar próximas aberturas.
  const [tab, setTab] = React.useState(() => {
    try { const t = window.__openBookTab; if (t) { window.__openBookTab = null; return t; } } catch (e) {}
    return 'sobre';
  });
  const demoChapters = [
    { n: 'I', title: 'Dívidas e gratidão', pages: '1–24', done: true },
    { n: 'II', title: 'O tempo emprestado', pages: '25–62', done: true },
    { n: 'III', title: 'Sobre o exercício', pages: '63–116', done: true },
    { n: 'IV', title: 'Sobre a natureza', pages: '117–172', done: false, current: true },
    { n: 'V', title: 'Dever e trabalho', pages: '173–218', done: false },
    { n: 'VI', title: 'Indiferença aos bens', pages: '219–262', done: false },
    { n: 'VII', title: 'A cidadania do mundo', pages: '263–304', done: false },
  ];
  const chapters = isDemo ? demoChapters : [];
  // abas: 'sobre', 'diário' (o que ficou + notas) e 'ecos'; 'capítulos' e 'notas' só no livro de exemplo
  const tabs = isDemo ? ['sobre', ...(chapters.length ? ['capítulos'] : []), 'notas', 'ecos'] : ['sobre', 'diário', 'ecos'];
  const [diarioNovo, setDiarioNovo] = React.useState(false);
  const diasNoDiario = (!isDemo && b) ? montarDiario(b).lista.length : 0;
  const outrosLivros = (window.BOOKS || []).filter(x => x.id !== b.id);

  return (
    <div style={{
      width: '100%', height: '100%', background: T.bone,
      fontFamily: T.sans, color: T.ink, position: 'relative', overflow: 'auto',
    }}>
      {/* header — warm with cover */}
      <div style={{
        background: T.cream, padding: '56px 24px 24px', position: 'relative',
        borderBottom: `1px solid ${T.hairline}`,
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 22 }}>
          <button onClick={() => onNav(back)} style={{
            width: 36, height: 36, borderRadius: '50%', background: T.bone,
            border: `1px solid ${T.hairline}`, display: 'flex', alignItems: 'center', justifyContent: 'center',
            cursor: 'pointer',
          }}>
            <Icon name="arrowLeft" size={18}/>
          </button>
          <button onClick={openEditor} aria-label="Editar livro" title="Editar livro" style={{
            display: 'flex', alignItems: 'center', gap: 6,
            background: T.bone, border: `1px solid ${T.hairline}`, borderRadius: 999,
            padding: '7px 14px', cursor: 'pointer', color: T.brown,
            fontFamily: T.sans, fontSize: 12, fontWeight: 600, letterSpacing: 0.3,
          }}>
            <Icon name="pen" size={15} color={T.terra}/> Editar
          </button>
        </div>
        <div style={{ display: 'flex', gap: 20 }}>
          <BookCover title={b.title} author={b.author} tone={b.tone} cover={b.cover} isbn={b.isbn} w={110} book={b}/>
          <div style={{ flex: 1, paddingTop: 4 }}>
            <div style={{ fontSize: 10, letterSpacing: 1.6, textTransform: 'uppercase', color: T.terra, marginBottom: 6, fontWeight: 600 }}>
              {b.theme || 'Sem tema'}
            </div>
            <div style={{ fontFamily: T.serif, fontSize: 24, fontWeight: 500, lineHeight: 1.05, letterSpacing: -0.4, marginBottom: 4 }}>
              {b.title}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
              {typeof AuthorPortrait !== 'undefined' && <AuthorPortrait name={b.author} size={28}/>}
              <div style={{ fontFamily: T.serif, fontStyle: 'italic', fontSize: 14, color: T.brown }}>
                {b.author}{b.nobel && <NobelMark nobel={b.nobel} size={14}/>}
              </div>
            </div>
            {!isDemo && typeof window.paisDoLivro === 'function' && <PaisDoLivroLinha b={b} onEdit={openEditor}/>}
            <div style={{ display: 'flex', gap: 14, fontSize: 10, color: T.muted, letterSpacing: 0.4, flexWrap: 'wrap' }}>
              <div><span style={{ color: T.ink, fontWeight: 600 }}>{b.pages || '—'}</span> pág</div>
              {isDemo
                ? <div><span style={{ color: T.ink, fontWeight: 600 }}>{bookNotes.length}</span> notas</div>
                : <div><span style={{ color: T.ink, fontWeight: 600 }}>{diasNoDiario}</span> {diasNoDiario === 1 ? 'dia' : 'dias'} no diário</div>}
              <div><span style={{ color: T.ink, fontWeight: 600 }}>{fmtDataLeitura(b.startedAt || b.readingSince) || b.started || '—'}</span> início</div>
              {(fmtDataLeitura(b.finishedAt) || b.readIn) ? (
                <div><span style={{ color: T.ink, fontWeight: 600 }}>{fmtDataLeitura(b.finishedAt) || b.readIn}</span> fim</div>
              ) : null}
            </div>
            {b.rating > 0 && (
              <div style={{ marginTop: 8 }}>
                <StarRating value={b.rating} size={15}/>
              </div>
            )}
          </div>
        </div>

        {/* progress bar */}
        <div style={{ marginTop: 22 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 6 }}>
            <div style={{ color: T.muted }}>Leitura</div>
            <div style={{ fontFamily: T.mono, fontVariantNumeric: 'tabular-nums', color: T.ink, fontWeight: 600 }}>
              {currentPage}<span style={{ color: T.muted, fontWeight: 400 }}> / {b.pages || '—'}</span> · {pct}%
            </div>
          </div>
          <LinearProgress pct={pct} height={6}/>
        </div>
      </div>

      {/* tabs */}
      <div style={{ display: 'flex', padding: '0 24px', borderBottom: `1px solid ${T.hairline}`, background: T.bone, position: 'sticky', top: 0, zIndex: 10 }}>
        {tabs.map(t => (
          <button key={t} onClick={() => setTab(t)} style={{
            background: 'transparent', border: 0, padding: '14px 18px 12px',
            borderBottom: `2px solid ${tab === t ? T.terra : 'transparent'}`,
            color: tab === t ? T.ink : T.muted,
            fontFamily: T.sans, fontSize: 12, fontWeight: 600, letterSpacing: 0.4,
            textTransform: 'uppercase', cursor: 'pointer',
          }}>{t}</button>
        ))}
      </div>

      <div style={{ padding: '20px 24px 120px' }}>
        {tab === 'sobre' && (
          <>
            {b.blurb ? (
              <div style={{ fontFamily: T.serif, fontSize: 16, lineHeight: 1.5, color: T.ink, marginBottom: 22 }}>
                {b.blurb}
              </div>
            ) : !isDemo && (
              <div style={{ fontFamily: T.serif, fontStyle: 'italic', fontSize: 14, lineHeight: 1.5, color: T.muted, marginBottom: 22 }}>
                Ainda sem resumo. Toque em <strong style={{ color: T.brown }}>Editar livro</strong> para acrescentar detalhes deste livro.
              </div>
            )}

            {/* onde paramos — o marcador que chega dos projetos de leitura do Claude */}
            {!isDemo && <OndeParamos op={b.ondeParamos} projeto={window.projetoDeLeitura ? window.projetoDeLeitura(b) : null} lido={b.status === 'read'}/>}

            {/* personagens · o autor · enredo até aqui — os cards dos projetos de leitura */}
            {!isDemo && <CardsDoLivro key={b.id} cards={b.cards}/>}

            {/* abertura: o tempo da obra (narrativa + narrador), com link à Linha do Tempo */}
            <TempoDaObra book={b}/>

            {/* nos livros lidos, a avaliação vem primeiro (protagonista) */}
            {!isDemo && b.status === 'read' && <MinhaAvaliacao book={b}/>}

            {/* plano de leitura real — atualizar página + cronograma por data-alvo */}
            <PlanoLeitura book={b} isDemo={isDemo}/>

            {/* nos demais (lendo/tbr/pausado), a avaliação vem depois do plano */}
            {!isDemo && b.status !== 'read' && <MinhaAvaliacao book={b}/>}

            {/* quick actions */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 22 }}>
              {isDemo
                ? <QuickCard icon="note" title="Escrever nota" sub={`${bookNotes.length} ${bookNotes.length === 1 ? 'nota' : 'notas'}`} primary onClick={() => { if (typeof window !== 'undefined') window.__editingNote = null; onNav('note'); }}/>
                : <QuickCard icon="note" title="O que ficou hoje" sub={`${diasNoDiario} ${diasNoDiario === 1 ? 'dia' : 'dias'} no diário`} primary onClick={() => { setDiarioNovo(true); setTab('diário'); }}/>}
              <QuickCard icon="clock" title="Foco" sub="Sessão com timer" onClick={() => onNav('foco')}/>
              <QuickCard icon="pen" title="Editar livro" sub="Status, páginas, capa" onClick={openEditor}/>
              {!isDemo && b.status && (
                <QuickCard icon="moon" title="Devolver ao acervo" sub="Sai da estante, vira adormecido" onClick={guardarNoAcervo}/>
              )}
            </div>

            {/* temas */}
            {isDemo ? (
              <>
                <SectionTitle>Temas encontrados</SectionTitle>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 22 }}>
                  {['Virtude', 'Natureza', 'Morte', 'Razão', 'Tempo', 'Dever'].map(t => (
                    <div key={t} style={{
                      padding: '6px 12px', background: T.paper, borderRadius: 999,
                      border: `1px solid ${T.hairline}`, fontSize: 12, color: T.brown,
                      fontFamily: T.serif, fontStyle: 'italic',
                    }}>{t}</div>
                  ))}
                </div>
              </>
            ) : (b.theme && b.theme !== 'Sem tema') && (
              <>
                <SectionTitle>Tema</SectionTitle>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 22 }}>
                  <div style={{
                    padding: '6px 12px', background: T.paper, borderRadius: 999,
                    border: `1px solid ${T.hairline}`, fontSize: 12, color: T.brown,
                    fontFamily: T.serif, fontStyle: 'italic',
                  }}>{b.theme}</div>
                </div>
              </>
            )}

            {/* pontes entre obras da sua estante (curadas + mesmo autor) */}
            {!isDemo && <PontesEstante book={b}/>}

            {/* leituras cruzadas (exemplo) / outros na estante (real) */}
            {isDemo ? (
              <>
                <SectionTitle>Leituras cruzadas</SectionTitle>
                <div style={{ display: 'flex', gap: 12, overflowX: 'auto', marginLeft: -24, paddingLeft: 24, paddingRight: 24, paddingBottom: 4 }}>
                  {BOOKS.slice(1,5).map(k => (
                    <div key={k.id} style={{ width: 80, flexShrink: 0 }}>
                      <BookCover title={k.title} author={k.author} tone={k.tone} cover={k.cover} isbn={k.isbn} w={80}/>
                      <div style={{ fontSize: 11, fontFamily: T.serif, fontWeight: 500, marginTop: 8, lineHeight: 1.15 }}>
                        {k.title}
                      </div>
                      <div style={{ fontSize: 10, color: T.muted, fontStyle: 'italic' }}>{k.author}</div>
                    </div>
                  ))}
                </div>
              </>
            ) : outrosLivros.length > 0 && (
              <>
                <SectionTitle>Outros na sua estante</SectionTitle>
                <div style={{ display: 'flex', gap: 12, overflowX: 'auto', marginLeft: -24, paddingLeft: 24, paddingRight: 24, paddingBottom: 4 }}>
                  {outrosLivros.slice(0, 6).map(k => (
                    <div key={k.id} onClick={() => { if (typeof window.__openBook === 'function') window.__openBook(k); }}
                         style={{ width: 80, flexShrink: 0, cursor: 'pointer' }}>
                      <BookCover title={k.title} author={k.author} tone={k.tone} cover={k.cover} isbn={k.isbn} w={80}/>
                      <div style={{ fontSize: 11, fontFamily: T.serif, fontWeight: 500, marginTop: 8, lineHeight: 1.15 }}>
                        {k.title}
                      </div>
                      <div style={{ fontSize: 10, color: T.muted, fontStyle: 'italic' }}>{k.author}</div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </>
        )}

        {tab === 'capítulos' && (
          <div style={{ background: T.cream, borderRadius: 12, border: `1px solid ${T.hairline}`, overflow: 'hidden' }}>
            {chapters.map((c, i) => (
              <div key={c.n} style={{
                display: 'flex', alignItems: 'center', gap: 14,
                padding: '14px 18px',
                borderTop: i === 0 ? 'none' : `1px solid ${T.hairline}`,
                background: c.current ? T.paper : 'transparent',
              }}>
                <div style={{
                  width: 32, height: 32, borderRadius: '50%',
                  background: c.done ? T.olive : (c.current ? T.terra : 'transparent'),
                  color: c.done || c.current ? T.cream : T.muted,
                  border: c.done || c.current ? 'none' : `1px solid ${T.hairline}`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontFamily: T.serif, fontSize: 12, fontWeight: 500,
                }}>{c.done ? '✓' : c.n}</div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontFamily: T.serif, fontSize: 15, fontWeight: 500, color: T.ink }}>
                    Livro {c.n} — <span style={{ fontStyle: 'italic' }}>{c.title}</span>
                  </div>
                  <div style={{ fontSize: 11, color: T.muted, marginTop: 2 }}>
                    pág {c.pages} {c.current && '· lendo agora'}
                  </div>
                </div>
                {c.current && <div style={{ fontSize: 10, color: T.terra, fontWeight: 600, letterSpacing: 0.4, textTransform: 'uppercase' }}>atual</div>}
              </div>
            ))}
          </div>
        )}

        {tab === 'diário' && !isDemo && <DiarioDoLivro book={b} onNav={onNav} iniciarNovo={diarioNovo}/>}

        {tab === 'notas' && (
          bookNotes.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <button onClick={() => { window.location.href = buildNotesMailto(bookNotes, b); }} style={{
                alignSelf: 'flex-start', display: 'flex', alignItems: 'center', gap: 7,
                background: 'transparent', border: `1px solid ${T.hairline}`, borderRadius: 999,
                padding: '8px 14px', cursor: 'pointer', color: T.brown,
                fontFamily: T.sans, fontSize: 12, fontWeight: 600, letterSpacing: 0.3,
              }}>
                <Icon name="note" size={14} color={T.terra}/> Enviar todas por e-mail
              </button>
              {bookNotes.map(n => <NoteCard key={n.id} n={n} onClick={() => { if (typeof window !== 'undefined') window.__editingNote = n; onNav('note'); }}/>)}
            </div>
          ) : (
            <div style={{ textAlign: 'center', padding: '40px 16px' }}>
              <div style={{ fontFamily: T.serif, fontStyle: 'italic', fontSize: 15, color: T.muted, marginBottom: 16, lineHeight: 1.5 }}>
                Nenhuma nota neste livro ainda.<br/>A margem está em branco, à sua espera.
              </div>
              <button onClick={() => { if (typeof window !== 'undefined') window.__editingNote = null; onNav('note'); }} style={{
                background: T.terra, color: T.cream, border: 0, borderRadius: 999,
                padding: '10px 18px', fontSize: 13, fontWeight: 600, cursor: 'pointer',
                fontFamily: T.sans, letterSpacing: 0.3,
              }}>Escrever a primeira nota</button>
            </div>
          )
        )}

        {tab === 'ecos' && <EcosPanel book={b} isDemo={isDemo} onNav={onNav}/>}
      </div>
    </div>
  );
}

// PlanoLeitura — "onde estou" (atualizar página) + cronograma por data-alvo.
// O ritmo sugerido se recalcula sozinho conforme a página avança.
// StarRating — fileira de 5 estrelas. Interativa quando recebe onChange; só exibe quando não.
function StarRating({ value = 0, onChange = null, size = 26, color }) {
  const [hover, setHover] = React.useState(0);
  const active = hover || value;
  const c = color || T.terra;
  return (
    <div style={{ display: 'inline-flex', gap: 4 }} onMouseLeave={onChange ? () => setHover(0) : undefined}>
      {[1, 2, 3, 4, 5].map(n => (
        <button key={n} type="button"
          onClick={onChange ? () => onChange(n === value ? 0 : n) : undefined}
          onMouseEnter={onChange ? () => setHover(n) : undefined}
          aria-label={`${n} ${n === 1 ? 'estrela' : 'estrelas'}`}
          style={{
            background: 'transparent', border: 0, padding: 0, lineHeight: 1,
            cursor: onChange ? 'pointer' : 'default',
            color: n <= active ? c : 'rgba(176,83,58,0.25)',
            fontSize: size, transition: 'color .12s',
          }}>★</button>
      ))}
    </div>
  );
}

// MinhaAvaliacao — estrelas + texto de recomendação no detalhe do livro.
// Grava rating/recommendation no livro (sincroniza) e abre o cartão compartilhável.
function MinhaAvaliacao({ book }) {
  const b = book || {};
  const [rating, setRating] = React.useState(b.rating || 0);
  const [rec, setRec] = React.useState(b.recommendation || '');
  const [editing, setEditing] = React.useState(false);
  const isRead = b.status === 'read';

  React.useEffect(() => { setRating(b.rating || 0); setRec(b.recommendation || ''); }, [b.id]);

  const setStars = (n) => {
    setRating(n);
    if (typeof MG !== 'undefined' && MG.updateBook) MG.updateBook(b.id, { rating: n });
  };
  const salvarRec = () => {
    const v = rec.trim();
    if (typeof MG !== 'undefined' && MG.updateBook) MG.updateBook(b.id, { recommendation: v || null });
    setEditing(false);
  };
  const abrirCartao = () => {
    if (typeof window.__shareRecommendation === 'function') {
      window.__shareRecommendation({ ...b, rating, recommendation: rec.trim() });
    }
  };

  return (
    <>
      <SectionTitle>Sua avaliação</SectionTitle>
      <div style={{ background: T.cream, borderRadius: 12, padding: '16px 18px', border: `1px solid ${T.hairline}`, marginBottom: 22 }}>
        {/* estrelas */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ fontSize: 11, color: T.muted }}>{isRead ? 'O que você achou?' : 'Já vai avaliando'}</div>
          <StarRating value={rating} onChange={setStars} size={28}/>
        </div>

        {/* recomendação */}
        <div style={{ marginTop: 14, borderTop: `1px solid ${T.hairline}`, paddingTop: 14 }}>
          <div style={{ fontSize: 11, color: T.muted, marginBottom: 6 }}>Por que vale a pena</div>
          {editing ? (
            <div>
              <textarea value={rec} onChange={e => setRec(e.target.value)} autoFocus rows={4}
                placeholder="Em poucas linhas: para quem você recomenda este livro e por quê…"
                style={{ width: '100%', boxSizing: 'border-box', padding: '10px 12px', border: `1px solid ${T.hairline}`, borderRadius: 10, background: T.bone, color: T.ink, fontFamily: T.serif, fontSize: 15, lineHeight: 1.5, resize: 'vertical', outline: 'none' }}/>
              <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                <button onClick={salvarRec} style={{ background: T.terra, color: T.cream, border: 0, borderRadius: 8, padding: '8px 16px', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>Salvar</button>
                <button onClick={() => { setRec(b.recommendation || ''); setEditing(false); }} style={{ background: 'transparent', color: T.brown, border: `1px solid ${T.hairline}`, borderRadius: 8, padding: '8px 16px', fontSize: 12, cursor: 'pointer' }}>Cancelar</button>
              </div>
            </div>
          ) : rec ? (
            <div onClick={() => setEditing(true)} style={{ cursor: 'pointer' }}>
              <div style={{ fontFamily: T.serif, fontSize: 15, lineHeight: 1.5, color: T.ink, fontStyle: 'italic' }}>“{rec}”</div>
              <div style={{ fontSize: 11, color: T.terra, fontWeight: 600, marginTop: 4 }}>tocar para editar</div>
            </div>
          ) : (
            <button onClick={() => setEditing(true)} style={{ background: 'transparent', color: T.brown, border: `1px dashed ${T.hairline}`, borderRadius: 8, padding: '10px 12px', fontSize: 13, fontFamily: T.serif, fontStyle: 'italic', cursor: 'pointer', width: '100%', textAlign: 'left' }}>
              Escrever uma recomendação…
            </button>
          )}
        </div>

        {/* cartão compartilhável */}
        {(rating > 0 || rec.trim()) && (
          <button onClick={abrirCartao} style={{ marginTop: 16, width: '100%', padding: '12px', borderRadius: 10, background: T.ink, color: T.cream, border: 0, cursor: 'pointer', fontFamily: T.sans, fontSize: 13, fontWeight: 600, letterSpacing: 0.3, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
            <Icon name="share" size={15} color={T.cream}/> Criar cartão de recomendação
          </button>
        )}
      </div>
    </>
  );
}

// TempoDaObra — a "abertura": situa o livro no tempo da narrativa e do narrador (IA),
// com link para a Linha do Tempo. O tempo do leitor fica curto, no PlanoLeitura abaixo.
function TempoDaObra({ book }) {
  const b = book || {};
  const [tempo, setTempo] = React.useState(b.tempo || null);
  const [busy, setBusy] = React.useState(false);
  const [err, setErr] = React.useState(null);
  React.useEffect(() => { setTempo(b.tempo || null); }, [b.id]);
  const pode = !!(b.title && typeof window !== 'undefined' && window.MGCloud
    && window.MGCloud.available && window.MGCloud.tempoDaObra);
  const gerar = async () => {
    const cloud = window.MGCloud;
    const u = cloud.currentUser ? await cloud.currentUser() : null;
    if (!u) { setErr('Para situar no tempo, entre na sua conta em Biblioteca → Sincronização.'); return; }
    setBusy(true); setErr(null);
    const r = await cloud.tempoDaObra(b);
    setBusy(false);
    if (r.incerto) {
      // melhor não dizer nada do que descrever outro livro (ver âncora em cloud.jsx)
      setErr('Não reconheci esta obra com segurança' + (r.motivo ? ' — ' + r.motivo : '') + '. Confira o título e o autor.');
      return;
    }
    if (r.error || (!r.narrativa && !r.narrador)) { setErr('Não consegui situar agora. Tente de novo.'); return; }
    const t = { original: r.original || '', narrativa: r.narrativa, narrador: r.narrador };
    setTempo(t);
    if (typeof MG !== 'undefined' && MG.updateBook && b.id) MG.updateBook(b.id, { tempo: t });
  };
  if (!tempo && !pode) return null;
  const linha = (label, txt) => (
    <div style={{ marginBottom: 12 }}>
      <div style={{ fontSize: 10, letterSpacing: 1.2, textTransform: 'uppercase', color: T.terra, fontWeight: 700, marginBottom: 3 }}>{label}</div>
      <div style={{ fontFamily: T.serif, fontSize: 14, lineHeight: 1.5, color: T.ink }}>{txt}</div>
    </div>
  );
  return (
    <div style={{ marginBottom: 24, background: T.cream, border: `1px solid ${T.hairline}`, borderRadius: 14, padding: '16px 18px' }}>
      <div style={{ fontSize: 10, letterSpacing: 1.6, textTransform: 'uppercase', color: T.muted, fontWeight: 600, marginBottom: 12 }}>O tempo da obra</div>
      {tempo ? (
        <>
          {tempo.original && (
            <div style={{ fontSize: 10, letterSpacing: .5, color: T.muted, marginBottom: 10 }}>
              obra identificada: <b style={{ fontWeight: 600 }}>{tempo.original}</b>
            </div>
          )}
          {tempo.narrativa && linha('A narrativa', tempo.narrativa)}
          {tempo.narrador && linha('O narrador · a escrita', tempo.narrador)}
          <a href="/linha-do-tempo/" style={{ display: 'inline-block', marginTop: 4, color: T.terra,
            fontFamily: T.sans, fontSize: 12, fontWeight: 700, textDecoration: 'none', letterSpacing: 0.2 }}>
            Veja o que acontecia no mundo →
          </a>
        </>
      ) : (
        <>
          <div style={{ fontFamily: T.serif, fontStyle: 'italic', fontSize: 13, color: T.brown, lineHeight: 1.5, marginBottom: 12 }}>
            Situe <strong>{b.title}</strong> no tempo: quando a história se passa, quando foi escrita, e o que acontecia no mundo.
          </div>
          <button type="button" onClick={gerar} disabled={busy} style={{
            background: T.ink, color: T.cream, border: 0, borderRadius: 999, padding: '10px 18px',
            fontSize: 12, fontWeight: 600, cursor: 'pointer', fontFamily: T.sans, letterSpacing: 0.3,
            WebkitAppearance: 'none', appearance: 'none', WebkitTapHighlightColor: 'transparent', opacity: busy ? 0.7 : 1,
          }}>{busy ? 'situando…' : '✦ Situar no tempo'}</button>
        </>
      )}
      {err && <div style={{ marginTop: 10, fontSize: 12, color: '#8E3E2A', lineHeight: 1.4 }}>{err}</div>}
    </div>
  );
}

function PlanoLeitura({ book, isDemo = false }) {
  const b = book || {};
  const pages = b.pages || 0;
  const cur = b.currentPage || 0;
  const isRead = b.status === 'read';
  const [editingPage, setEditingPage] = React.useState(false);
  const [pageInput, setPageInput] = React.useState(String(cur));
  const [goal, setGoal] = React.useState(b.goalFinishBy || '');

  // meta da semana — definida à mão, por livro: "chegar à pág X até tal dia".
  // Independente da data final: dá pra adiantar um livro e ir devagar noutro.
  const wg = b.weekGoal || null;
  const [wgEditing, setWgEditing] = React.useState(false);
  const [wgPage, setWgPage] = React.useState('');
  const [wgDate, setWgDate] = React.useState('');

  // término — livro LIDO: a data em que terminou (editável, "Terminado em");
  // livro em leitura: o gesto "terminei" (data sugerida = hoje, sempre visível e ajustável).
  const fimISO = String(b.finishedAt || '').slice(0, 10);
  const iniISO = window.diaLocal(b.startedAt || b.readingSince);
  const [fimInput, setFimInput] = React.useState(fimISO);
  const [fimErro, setFimErro] = React.useState('');
  const [terminando, setTerminando] = React.useState(false);
  const [fimNovo, setFimNovo] = React.useState(hojeLocalISO());

  React.useEffect(() => {
    setGoal(b.goalFinishBy || ''); setEditingPage(false); setWgEditing(false);
    setTerminando(false); setFimErro(''); setFimNovo(hojeLocalISO());
  }, [b.id]);
  React.useEffect(() => { setFimInput(fimISO); }, [b.id, fimISO]);

  const abrirMetaSemana = () => {
    const d = new Date(); d.setDate(d.getDate() + 6);
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    setWgPage(wg ? String(wg.page) : '');
    setWgDate(wg && wg.until ? wg.until : iso);
    setWgEditing(true);
  };
  const salvarMetaSemana = () => {
    let p = parseInt(wgPage) || 0;
    if (pages) p = Math.min(p, pages);
    if (p <= cur || !wgDate) return;
    if (typeof MG !== 'undefined' && MG.updateBook) MG.updateBook(b.id, { weekGoal: { from: cur, page: p, until: wgDate } });
    setWgEditing(false);
  };
  const limparMetaSemana = () => {
    if (typeof MG !== 'undefined' && MG.updateBook) MG.updateBook(b.id, { weekGoal: null });
    setWgEditing(false);
  };

  // estado da meta da semana (recalcula a cada render, conforme a página avança)
  let metaSemana = null;
  if (wg && wg.page) {
    const hoje0 = new Date(); hoje0.setHours(0, 0, 0, 0);
    const ate = new Date(wg.until + 'T00:00:00');
    const diasSem = Math.round((ate - hoje0) / 86400000);
    const dataFmt = ate.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });
    const de = wg.from || 0;
    const pctSem = wg.page > de ? Math.max(0, Math.min(100, Math.round(((cur - de) / (wg.page - de)) * 100))) : 0;
    if (cur >= wg.page) {
      metaSemana = { tipo: 'cumprida', dataFmt, pctSem: 100 };
    } else if (diasSem < 0) {
      metaSemana = { tipo: 'vencida', dataFmt, pctSem, faltam: wg.page - cur };
    } else {
      const dd = Math.max(1, diasSem);
      metaSemana = { tipo: 'ativa', dataFmt, pctSem, faltam: wg.page - cur, dias: dd, ritmo: Math.ceil((wg.page - cur) / dd) };
    }
  }

  const salvarPagina = () => {
    let p = Math.max(0, parseInt(pageInput) || 0);
    if (pages) p = Math.min(p, pages);
    const pct = pages ? Math.min(100, Math.round((p / pages) * 100)) : (b.pct || 0);
    // avançou → as páginas entram no diário de hoje (um registro só, sem digitar duas vezes)
    if (p > cur && !isDemo && typeof MG !== 'undefined' && MG.logReading) MG.logReading(p - cur, b.id, { src: 'plano' });
    if (typeof MG !== 'undefined' && MG.updateBook) MG.updateBook(b.id, { currentPage: p, pct });
    setEditingPage(false);
  };

  const definirMeta = (val) => {
    setGoal(val);
    if (typeof MG !== 'undefined' && MG.updateBook) MG.updateBook(b.id, { goalFinishBy: val || null });
  };

  // livro lido: editar a data de término (vazio = sem data; nunca inventamos)
  const definirFim = (val) => {
    setFimInput(val);
    if (val && iniISO && val < iniISO) { setFimErro(`O fim não pode vir antes do início (${fmtDataLeitura(iniISO)}).`); return; }
    setFimErro('');
    if (typeof MG !== 'undefined' && MG.updateBook) MG.updateBook(b.id, { finishedAt: val || null });
  };
  // gesto "terminei": vira lido, com a data escolhida (hoje por padrão), 100%,
  // e a meta da semana se encerra. A data-alvo fica guardada para o balanço.
  const marcarTerminado = () => {
    if (fimNovo && iniISO && fimNovo < iniISO) { setFimErro(`O fim não pode vir antes do início (${fmtDataLeitura(iniISO)}).`); return; }
    setFimErro('');
    const patch = { status: 'read', finishedAt: fimNovo || null, pct: 100, weekGoal: null };
    if (pages) patch.currentPage = pages;
    if (pages > cur && !isDemo && typeof MG !== 'undefined' && MG.logReading) MG.logReading(pages - cur, b.id, { src: 'plano', ...(fimNovo && fimNovo < hojeLocalISO() ? { date: fimNovo } : {}) });
    if (typeof MG !== 'undefined' && MG.updateBook) MG.updateBook(b.id, patch);
    setTerminando(false);
  };

  const pct = isRead ? 100 : (pages ? Math.min(100, Math.round((cur / pages) * 100)) : 0);
  const chegouAoFim = !isRead && pages > 0 && cur >= pages;

  const cardStyle = { background: T.cream, borderRadius: 12, padding: '16px 18px', border: `1px solid ${T.hairline}`, marginBottom: 22 };
  const dateStyle = { padding: '8px 10px', border: `1px solid ${T.hairline}`, borderRadius: 8, background: T.bone, color: T.ink, fontFamily: T.sans, fontSize: 13 };
  const hintStyle = { marginTop: 8, fontSize: 12, color: T.muted, fontFamily: T.serif, fontStyle: 'italic' };
  const erroStyle = { marginTop: 8, fontSize: 12, color: T.terra, fontFamily: T.sans };

  // ── livro LIDO: "Terminado em" no lugar do "Quero terminar até" ──
  if (isRead) {
    const partes = [];
    if (iniISO && fimISO && fimISO >= iniISO) {
      const dias = Math.round((new Date(fimISO + 'T00:00:00') - new Date(iniISO + 'T00:00:00')) / 86400000) + 1;
      partes.push(`Iniciado em ${fmtDataLeitura(iniISO)} · ${dias} ${dias === 1 ? 'dia' : 'dias'} de leitura`);
    } else if (iniISO) {
      partes.push(`Iniciado em ${fmtDataLeitura(iniISO)}`);
    }
    if (pages) partes.push(`${pages} páginas`);
    let balanco = null;
    if (b.goalFinishBy && fimISO) {
      const diff = Math.round((new Date(fimISO + 'T00:00:00') - new Date(b.goalFinishBy + 'T00:00:00')) / 86400000);
      const mf = fmtDataLeitura(b.goalFinishBy);
      const n = Math.abs(diff);
      balanco = diff === 0 ? `Terminou no dia da meta (${mf}).`
        : diff < 0 ? `Terminou ${n} ${n === 1 ? 'dia' : 'dias'} antes da meta (${mf}).`
        : `Terminou ${n} ${n === 1 ? 'dia' : 'dias'} depois da meta (${mf}).`;
    }
    return (
      <>
        <SectionTitle>Plano de leitura</SectionTitle>
        <div style={cardStyle}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <div>
              <div style={{ fontSize: 11, color: T.muted, marginBottom: 2 }}>Leitura</div>
              <div style={{ fontFamily: T.serif, fontSize: 19, fontWeight: 500, color: T.olive }}>✓ concluída</div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: 11, color: T.muted, marginBottom: 2 }}>Progresso</div>
              <div style={{ fontFamily: T.serif, fontSize: 19, fontWeight: 500 }}>100%</div>
            </div>
          </div>
          <LinearProgress pct={100} height={4}/>

          <div style={{ marginTop: 14, borderTop: `1px solid ${T.hairline}`, paddingTop: 14 }}>
            <div style={{ fontSize: 11, color: T.muted, marginBottom: 6 }}>Terminado em</div>
            <input type="date" value={fimInput} onChange={e => definirFim(e.target.value)} style={dateStyle}/>
            {fimErro && <div style={erroStyle}>{fimErro}</div>}
            {!fimInput && !fimErro && (
              <div style={hintStyle}>
                {b.readIn
                  ? `Lido em ${b.readIn}. Se lembrar o dia, registre aqui — senão, deixe em branco.`
                  : 'Não lembra a data? Deixe em branco — melhor sem data do que com data errada.'}
              </div>
            )}
            {partes.length > 0 && (
              <div style={{ marginTop: 10, fontSize: 12, color: T.brown, fontFamily: T.sans, lineHeight: 1.5 }}>{partes.join(' · ')}.</div>
            )}
            {balanco && (
              <div style={{ marginTop: 4, fontSize: 13, fontFamily: T.serif, fontStyle: 'italic', color: T.ink }}>{balanco}</div>
            )}
          </div>
        </div>
      </>
    );
  }

  // cronograma
  let plano = null;
  if (pages && goal) {
    const hoje = new Date(); hoje.setHours(0, 0, 0, 0);
    const fim = new Date(goal + 'T00:00:00');
    const pagsRestantes = Math.max(0, pages - cur);
    const diasRestantes = Math.round((fim - hoje) / 86400000);
    if (pagsRestantes === 0) {
      plano = { tipo: 'fim', msg: 'Você chegou ao fim. Travessia concluída. 🏁' };
    } else if (diasRestantes < 0) {
      plano = { tipo: 'passou', msg: 'A data escolhida já passou — ajuste a meta acima.' };
    } else {
      const dias = Math.max(1, diasRestantes);
      // metas semanais: reparte as páginas restantes pelos dias e corta em blocos de 7,
      // então cada semana ganha "até a página X" — recalcula conforme a página avança
      const semanas = [];
      const nSem = Math.ceil(dias / 7);
      let ini = cur + 1;
      for (let k = 1; k <= nSem; k++) {
        const diasAte = Math.min(7 * k, dias);
        const alvo = (k === nSem) ? pages : cur + Math.round(pagsRestantes * diasAte / dias);
        const data = new Date(hoje); data.setDate(hoje.getDate() + diasAte);
        semanas.push({
          k, ini, alvo,
          data: data.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' }),
        });
        ini = alvo + 1;
      }
      plano = {
        tipo: 'ok',
        ritmo: Math.ceil(pagsRestantes / dias),
        pagsRestantes, dias, semanas,
        // sem o ponto do mês abreviado ('set.') — a frase já fecha com ponto
        fim: fim.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' }).replace(/\.$/, ''),
      };
    }
  }

  // ritmo REAL — do diário (Onde estou / Foco / Li hoje), últimos 7 dias corridos.
  // Prefere o registro deste livro; sem ele, usa todas as leituras (avisando).
  const st = (!isDemo && typeof MG !== 'undefined' && MG.readingStats) ? MG.readingStats(b.id) : null;
  let ritmo = null;
  if (st && pages) {
    const usaLivro = st.book7.pages > 0;
    const src = usaLivro ? st.book7 : st.last7;
    if (src.pages > 0) {
      const porDia = src.pages / 7;
      const restantes = Math.max(0, pages - cur);
      let previsao = null;
      if (restantes > 0 && porDia > 0) {
        const d = new Date(); d.setDate(d.getDate() + Math.ceil(restantes / porDia));
        previsao = d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' }).replace(/\.$/, '');
      }
      ritmo = { porDia: Math.round(porDia * 10) / 10, dias: src.days, geral: !usaLivro, pph: st.pagesPerHour, previsao };
    }
  }

  // caixa "terminei": em destaque quando chegou à última página; discreta (via link) nos demais
  const caixaTerminar = (destaque) => (
    <div style={destaque
      ? { background: 'rgba(94,107,62,0.08)', border: '1px solid rgba(94,107,62,0.35)', borderRadius: 10, padding: '12px 14px' }
      : { marginTop: 12 }}>
      {destaque && (
        <div style={{ fontFamily: T.serif, fontSize: 15, color: T.ink, marginBottom: 8 }}>Você chegou ao fim. Travessia concluída. 🏁</div>
      )}
      <div style={{ fontSize: 11, color: T.muted, marginBottom: 6 }}>Terminado em</div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <input type="date" value={fimNovo} onChange={e => setFimNovo(e.target.value)} style={dateStyle}/>
        <button onClick={marcarTerminado} style={{ background: T.terra, color: T.cream, border: 0, borderRadius: 8, padding: '8px 14px', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>Marcar como lido</button>
        {!destaque && (
          <button onClick={() => { setTerminando(false); setFimErro(''); }} style={{ background: 'transparent', color: T.muted, border: 0, padding: '8px 6px', fontSize: 12, cursor: 'pointer', textDecoration: 'underline' }}>cancelar</button>
        )}
      </div>
      {fimErro && <div style={erroStyle}>{fimErro}</div>}
      <div style={hintStyle}>A data já vem como hoje — ajuste se terminou antes. O livro passa a "lido" na estante.</div>
    </div>
  );

  return (
    <>
      <SectionTitle>Plano de leitura</SectionTitle>
      <div style={cardStyle}>
        {/* onde estou */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <div>
            <div style={{ fontSize: 11, color: T.muted, marginBottom: 2 }}>Onde estou</div>
            {editingPage ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <input type="number" value={pageInput} onChange={e => setPageInput(e.target.value)} autoFocus
                  onKeyDown={e => { if (e.key === 'Enter') salvarPagina(); }}
                  style={{ width: 66, padding: '6px 8px', border: `1px solid ${T.hairline}`, borderRadius: 8, background: T.bone, color: T.ink, fontFamily: T.sans, fontSize: 14 }}/>
                <span style={{ fontSize: 12, color: T.muted }}>/ {pages || '—'}</span>
                <button onClick={salvarPagina} style={{ background: T.terra, color: T.cream, border: 0, borderRadius: 8, padding: '6px 12px', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>OK</button>
              </div>
            ) : (
              <div onClick={() => { setPageInput(String(cur)); setEditingPage(true); }} style={{ cursor: 'pointer', display: 'flex', alignItems: 'baseline', gap: 6 }}>
                <span style={{ fontFamily: T.serif, fontSize: 19, fontWeight: 500 }}>pág {cur}</span>
                <span style={{ fontSize: 11, color: T.terra, fontWeight: 600 }}>· tocar para atualizar</span>
              </div>
            )}
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: 11, color: T.muted, marginBottom: 2 }}>Progresso</div>
            <div style={{ fontFamily: T.serif, fontSize: 19, fontWeight: 500 }}>{pct}%</div>
          </div>
        </div>
        <LinearProgress pct={pct} height={4}/>

        {/* meta da semana — planejamento semanal à mão, livro a livro (some ao chegar ao fim) */}
        {!chegouAoFim && (
        <div style={{ marginTop: 14, borderTop: `1px solid ${T.hairline}`, paddingTop: 14 }}>
          <div style={{ fontSize: 10, letterSpacing: 1.4, textTransform: 'uppercase', color: T.muted, fontWeight: 600, marginBottom: 8 }}>
            Meta da semana
          </div>
          {wgEditing ? (
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <span style={{ fontSize: 13, fontFamily: T.serif, color: T.ink }}>chegar à pág</span>
                <input type="number" value={wgPage} onChange={e => setWgPage(e.target.value)} autoFocus
                  onKeyDown={e => { if (e.key === 'Enter') salvarMetaSemana(); }}
                  placeholder={pages ? `até ${pages}` : ''}
                  style={{ width: 70, padding: '6px 8px', border: `1px solid ${T.hairline}`, borderRadius: 8, background: T.bone, color: T.ink, fontFamily: T.sans, fontSize: 14 }}/>
                <span style={{ fontSize: 13, fontFamily: T.serif, color: T.ink }}>até</span>
                <input type="date" value={wgDate} onChange={e => setWgDate(e.target.value)}
                  style={{ padding: '6px 8px', border: `1px solid ${T.hairline}`, borderRadius: 8, background: T.bone, color: T.ink, fontFamily: T.sans, fontSize: 13 }}/>
              </div>
              {(parseInt(wgPage) || 0) > cur && wgDate && (() => {
                const h = new Date(); h.setHours(0, 0, 0, 0);
                const dd = Math.max(1, Math.round((new Date(wgDate + 'T00:00:00') - h) / 86400000));
                return (
                  <div style={{ marginTop: 8, fontSize: 12, color: T.muted, fontFamily: T.serif, fontStyle: 'italic' }}>
                    ~{Math.ceil(((pages ? Math.min(parseInt(wgPage), pages) : parseInt(wgPage)) - cur) / dd)} páginas por dia, a partir da pág {cur}.
                  </div>
                );
              })()}
              <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
                <button onClick={salvarMetaSemana} style={{ background: T.terra, color: T.cream, border: 0, borderRadius: 8, padding: '8px 16px', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>Salvar</button>
                <button onClick={() => setWgEditing(false)} style={{ background: 'transparent', color: T.brown, border: `1px solid ${T.hairline}`, borderRadius: 8, padding: '8px 16px', fontSize: 12, cursor: 'pointer' }}>Cancelar</button>
                {wg && <button onClick={limparMetaSemana} style={{ background: 'transparent', color: T.muted, border: 0, padding: '8px 10px', fontSize: 12, cursor: 'pointer', textDecoration: 'underline' }}>remover meta</button>}
              </div>
            </div>
          ) : metaSemana ? (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 6 }}>
                <div style={{ fontFamily: T.serif, fontSize: 15, color: T.ink }}>
                  Chegar à <strong style={{ color: T.terra }}>pág {wg.page}</strong> até {metaSemana.dataFmt}
                </div>
                <button onClick={abrirMetaSemana} style={{ background: 'transparent', border: 0, color: T.terra, fontSize: 11, fontWeight: 600, cursor: 'pointer', padding: '2px 4px' }}>ajustar</button>
              </div>
              <LinearProgress pct={metaSemana.pctSem} height={4}/>
              {metaSemana.tipo === 'ativa' && (
                <div style={{ marginTop: 8, fontSize: 12, color: T.brown, fontFamily: T.sans, lineHeight: 1.5 }}>
                  Faltam <strong>{metaSemana.faltam} páginas</strong> em {metaSemana.dias} {metaSemana.dias === 1 ? 'dia' : 'dias'} — ~<strong style={{ color: T.terra }}>{metaSemana.ritmo} por dia</strong>. Você partiu da pág {wg.from || 0} · {metaSemana.pctSem}% da meta.
                </div>
              )}
              {metaSemana.tipo === 'cumprida' && (
                <div style={{ marginTop: 8, fontSize: 13, color: T.olive || '#6B6B3A', fontFamily: T.serif, fontStyle: 'italic' }}>
                  ✓ Meta cumprida — pág {wg.page} alcançada. <button onClick={abrirMetaSemana} style={{ background: 'transparent', border: 0, color: T.terra, fontSize: 12, fontWeight: 600, cursor: 'pointer', padding: 0, textDecoration: 'underline' }}>Definir a próxima</button>
                </div>
              )}
              {metaSemana.tipo === 'vencida' && (
                <div style={{ marginTop: 8, fontSize: 12, color: T.brown, fontFamily: T.serif, fontStyle: 'italic' }}>
                  A semana terminou a {metaSemana.faltam} páginas da meta. <button onClick={abrirMetaSemana} style={{ background: 'transparent', border: 0, color: T.terra, fontSize: 12, fontWeight: 600, cursor: 'pointer', padding: 0, textDecoration: 'underline' }}>Definir a próxima</button>
                </div>
              )}
            </div>
          ) : (
            <button onClick={abrirMetaSemana} style={{ background: 'transparent', color: T.brown, border: `1px dashed ${T.hairline}`, borderRadius: 8, padding: '10px 12px', fontSize: 13, fontFamily: T.serif, fontStyle: 'italic', cursor: 'pointer', width: '100%', textAlign: 'left' }}>
              ✎ Definir a meta desta semana — chegar à pág…
            </button>
          )}
        </div>
        )}

        {/* meta de término — ou, na última página, o gesto de terminar */}
        <div style={{ marginTop: 14, borderTop: `1px solid ${T.hairline}`, paddingTop: 14 }}>
          {chegouAoFim && !isDemo ? caixaTerminar(true) : (
            <>
              <div style={{ fontSize: 11, color: T.muted, marginBottom: 6 }}>Quero terminar até</div>
              <input type="date" value={goal} onChange={e => definirMeta(e.target.value)} style={dateStyle}/>
              {plano && plano.tipo === 'ok' && (
                <div style={{ marginTop: 12, fontFamily: T.serif, fontSize: 15, lineHeight: 1.45, color: T.ink }}>
                  Leia <strong style={{ color: T.terra }}>~{plano.ritmo} páginas por dia</strong> para terminar até {plano.fim}.
                  <div style={{ fontSize: 11, color: T.muted, fontFamily: T.sans, marginTop: 4 }}>
                    Faltam {plano.pagsRestantes} páginas em {plano.dias} {plano.dias === 1 ? 'dia' : 'dias'}.
                  </div>
                </div>
              )}
              {plano && plano.tipo === 'ok' && plano.semanas.length > 1 && (
                <div style={{ marginTop: 14, borderTop: `1px dashed ${T.hairline}`, paddingTop: 12 }}>
                  <div style={{ fontSize: 10, letterSpacing: 1.4, textTransform: 'uppercase', color: T.muted, fontWeight: 600, marginBottom: 8 }}>
                    Metas semanais
                  </div>
                  {plano.semanas.map(s => (
                    <div key={s.k} style={{
                      display: 'flex', justifyContent: 'space-between', alignItems: 'baseline',
                      padding: '6px 8px', borderRadius: 8, marginBottom: 2,
                      background: s.k === 1 ? 'rgba(176,83,58,0.07)' : 'transparent',
                    }}>
                      <div style={{ fontSize: 12, color: s.k === 1 ? T.terra : T.brown, fontWeight: s.k === 1 ? 700 : 400 }}>
                        {s.k === 1 ? 'Esta semana' : `Semana ${s.k}`}
                        <span style={{ color: T.muted, fontWeight: 400 }}> · até {s.data}</span>
                      </div>
                      <div style={{ fontSize: 12, color: T.ink }}>
                        pág {s.ini}–<strong style={{ color: T.terra }}>{s.alvo}</strong>
                      </div>
                    </div>
                  ))}
                  <div style={{ fontSize: 11, color: T.muted, fontFamily: T.serif, fontStyle: 'italic', marginTop: 6 }}>
                    As metas se reajustam conforme você atualiza a página.
                  </div>
                </div>
              )}
              {plano && plano.tipo !== 'ok' && (
                <div style={{ marginTop: 12, fontFamily: T.serif, fontSize: 14, fontStyle: 'italic', color: T.brown }}>{plano.msg}</div>
              )}
              {/* seu ritmo real — o que o diário diz, ao lado do que a meta pede */}
              {pages > 0 && !isDemo && (
                <div style={{ marginTop: 14, borderTop: `1px dashed ${T.hairline}`, paddingTop: 12 }}>
                  <div style={{ fontSize: 10, letterSpacing: 1.4, textTransform: 'uppercase', color: T.muted, fontWeight: 600, marginBottom: 8 }}>
                    Seu ritmo real
                  </div>
                  {ritmo ? (
                    <>
                      <div style={{ fontFamily: T.serif, fontSize: 15, lineHeight: 1.45, color: T.ink }}>
                        Nos últimos 7 dias: <strong style={{ color: T.terra }}>~{String(ritmo.porDia).replace('.', ',')} páginas por dia</strong>
                        {ritmo.pph ? <span style={{ color: T.brown }}> · {ritmo.pph} pág/hora</span> : null}
                      </div>
                      <div style={{ fontSize: 11, color: T.muted, fontFamily: T.sans, marginTop: 4 }}>
                        {ritmo.dias} {ritmo.dias === 1 ? 'dia' : 'dias'} com leitura registrada{ritmo.geral ? ' (todas as leituras)' : ' neste livro'}.
                      </div>
                      {ritmo.previsao && (
                        <div style={{ marginTop: 8, fontSize: 13, fontFamily: T.serif, fontStyle: 'italic', color: T.ink }}>
                          No ritmo atual, você termina por volta de <strong>{ritmo.previsao}</strong>.
                        </div>
                      )}
                      {plano && plano.tipo === 'ok' && (() => {
                        const diff = plano.ritmo - ritmo.porDia;
                        const minDia = ritmo.pph ? Math.ceil((plano.ritmo / ritmo.pph) * 60) : null;
                        return diff > 0.5 ? (
                          <div style={{ marginTop: 6, fontSize: 12, color: T.brown, fontFamily: T.sans, lineHeight: 1.5 }}>
                            Para fechar até {plano.fim} são ~{plano.ritmo} por dia{minDia ? ` (≈ ${minDia} min)` : ''} — <strong style={{ color: T.terra }}>{Math.ceil(diff)} acima</strong> do seu ritmo atual.
                          </div>
                        ) : (
                          <div style={{ marginTop: 6, fontSize: 12, color: T.olive, fontFamily: T.sans, lineHeight: 1.5 }}>
                            ✓ Seu ritmo atual dá conta da meta{minDia ? ` — ≈ ${minDia} min por dia` : ''}.
                          </div>
                        );
                      })()}
                    </>
                  ) : (
                    <div style={{ fontSize: 12, color: T.muted, fontFamily: T.serif, fontStyle: 'italic' }}>
                      Registre o que lê — no "Onde estou", no Foco ou no "Li hoje" da página Hoje — e eu mostro seu ritmo real e a previsão de término.
                    </div>
                  )}
                </div>
              )}
              {!goal && pages > 0 && (
                <div style={hintStyle}>Escolha uma data e eu sugiro um ritmo diário.</div>
              )}
              {!pages && (
                <div style={hintStyle}>Adicione o total de páginas (em Editar livro) para eu calcular o ritmo.</div>
              )}
              {!isDemo && (terminando ? caixaTerminar(false) : (
                <button onClick={() => setTerminando(true)} style={{ marginTop: 12, background: 'transparent', border: 0, color: T.olive, fontSize: 12, fontWeight: 600, cursor: 'pointer', padding: 0, textDecoration: 'underline' }}>
                  ✓ Terminei este livro
                </button>
              ))}
            </>
          )}
        </div>
      </div>
    </>
  );
}

// EcosPanel — ressonâncias do livro. No exemplo, mostra a curadoria (PONTES).
// Nos livros reais, gera com IA (função 'ecos' no Supabase) e guarda no livro.
function EcosPanel({ book, isDemo, onNav = () => {} }) {
  const b = book || {};
  const seed = isDemo ? (window.PONTES || []) : (b.ecos || []);
  const [ecos, setEcos] = React.useState(seed);
  const [busy, setBusy] = React.useState(false);
  const [err, setErr] = React.useState(null);

  const gerar = async () => {
    const cloud = window.MGCloud;
    if (!cloud || !cloud.available || !cloud.gerarEcos) {
      setErr('A geração de ecos precisa da nuvem. Tente mais tarde.'); return;
    }
    const u = await cloud.currentUser();
    if (!u) { setErr('Para gerar ecos, entre na sua conta em Biblioteca → Sincronização.'); return; }
    setBusy(true); setErr(null);
    const r = await cloud.gerarEcos(b.title, b.author);
    setBusy(false);
    if (r.error) { setErr('Não consegui gerar agora. Tente novamente em instantes.'); return; }
    const novos = r.ecos || [];
    if (!novos.length) { setErr('Nenhum eco veio desta vez. Tente novamente.'); return; }
    setEcos(novos);
    if (typeof MG !== 'undefined' && MG.updateBook) MG.updateBook(b.id, { ecos: novos });
  };

  // ecos CURADOS À MÃO (obras canônicas) — têm prioridade sobre IA e exemplo
  const curados = (typeof curatedEcos === 'function') ? curatedEcos(b) : null;
  if (curados && curados.length) {
    return (
      <div>
        <div style={{ fontSize: 10, letterSpacing: 1.4, textTransform: 'uppercase', color: T.terra, fontWeight: 700, marginBottom: 4 }}>✦ Curadoria do clube</div>
        <div style={{ fontSize: 11, color: T.muted, fontStyle: 'italic', fontFamily: T.serif, marginBottom: 12 }}>
          Ecos escolhidos à mão para esta obra.
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {curados.map((p, i) => <PonteCard key={p.id || i} p={p} book={b}/>)}
        </div>
      </div>
    );
  }

  // exemplo (Meditações): curadoria fixa
  if (isDemo) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {ecos.slice(0, 6).map((p, i) => <PonteCard key={p.id || i} p={p} book={b}/>)}
      </div>
    );
  }

  // livro real, ainda sem ecos → convite para gerar
  if (!ecos.length) {
    return (
      <div style={{ textAlign: 'center', padding: '28px 16px' }}>
        <Icon name="sparkle" size={26} color={T.ochre}/>
        <div style={{ fontFamily: T.serif, fontSize: 15, lineHeight: 1.5, color: T.brown, margin: '12px 0 18px' }}>
          Descubra os <em>ecos</em> de <strong>{b.title}</strong> — outros livros, filmes, música,
          arte e história que ressoam com ele.
        </div>
        <button onClick={gerar} disabled={busy} style={{
          background: T.ink, color: T.cream, border: 0, borderRadius: 999,
          padding: '12px 22px', fontSize: 13, fontWeight: 600, cursor: 'pointer',
          fontFamily: T.sans, letterSpacing: 0.3, opacity: busy ? 0.7 : 1,
        }}>{busy ? 'Buscando ressonâncias…' : '✨ Gerar ecos'}</button>
        {err && <div style={{ marginTop: 14, fontSize: 12, color: '#8E3E2A', lineHeight: 1.4 }}>{err}</div>}
      </div>
    );
  }

  // livro real com ecos
  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
        <div style={{ fontSize: 11, color: T.muted, fontStyle: 'italic', fontFamily: T.serif }}>
          {ecos.length} ecos deste livro
        </div>
        <button onClick={gerar} disabled={busy} style={{
          background: 'transparent', border: 0, color: T.terra, fontFamily: T.sans,
          fontSize: 12, fontWeight: 600, cursor: 'pointer',
        }}>{busy ? '…' : '↻ regenerar'}</button>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {ecos.map((p, i) => <PonteCard key={i} p={p} book={b}/>)}
      </div>
      {err && <div style={{ marginTop: 12, fontSize: 12, color: '#8E3E2A' }}>{err}</div>}
    </div>
  );
}

// Cartão de Ponte (usado no BookDetail / ecos)
function PonteCard({ p, onClick, book }) {
  const [deep, setDeep] = React.useState(p.deep || null);
  const [busy, setBusy] = React.useState(false);
  const [err, setErr] = React.useState(null);
  const podeAprofundar = !!(book && book.title && typeof window !== 'undefined'
    && window.MGCloud && window.MGCloud.available && window.MGCloud.aprofundarEco);
  const aprofundar = async (e) => {
    if (e && e.stopPropagation) e.stopPropagation();
    if (busy || deep) return;
    const cloud = window.MGCloud;
    const u = cloud.currentUser ? await cloud.currentUser() : null;
    if (!u) { setErr('Para aprofundar, entre na sua conta em Biblioteca → Sincronização.'); return; }
    setBusy(true); setErr(null);
    const r = await cloud.aprofundarEco(book, p);
    setBusy(false);
    if (r.error || !r.deep) { setErr('Não consegui aprofundar agora. Tente de novo.'); return; }
    setDeep(r.deep);
  };
  const catColors = {
    filosofia: '#6E3F4E', literatura: T.terra, musica: T.olive,
    arte: T.ochre, cinema: T.ink, historia: '#C9836E',
  };
  const c = catColors[p.cat] || T.terra;
  return (
    <div onClick={onClick} style={{
      background: T.cream, borderRadius: 12, padding: '14px 16px',
      border: `1px solid ${T.hairline}`, cursor: onClick ? 'pointer' : 'default',
      position: 'relative', overflow: 'hidden',
    }}>
      <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 3, background: c }}/>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
        <div style={{
          fontSize: 9, letterSpacing: 1.4, textTransform: 'uppercase',
          color: c, fontWeight: 700,
        }}>{p.cat}</div>
        <div style={{ fontSize: 10, color: T.muted, fontStyle: 'italic' }}>· {p.where}</div>
      </div>
      <div style={{ fontFamily: T.serif, fontSize: 16, fontWeight: 500, lineHeight: 1.15, marginBottom: 2 }}>
        {p.title}
      </div>
      <div style={{ fontFamily: T.serif, fontStyle: 'italic', fontSize: 12, color: T.brown, marginBottom: 8 }}>
        {p.author}
      </div>
      <div style={{ fontSize: 12, color: T.ink, lineHeight: 1.45, fontFamily: T.serif, marginBottom: p.quote ? 8 : 0 }}>
        {p.why}
      </div>
      {p.quote && (
        <div style={{
          fontFamily: T.serif, fontStyle: 'italic', fontSize: 12,
          color: T.brown, borderLeft: `2px solid ${c}`, paddingLeft: 10, marginTop: 8,
          lineHeight: 1.4,
        }}>
          “{p.quote}”
        </div>
      )}
      {deep && (
        <div style={{ marginTop: 10, paddingTop: 10, borderTop: `1px solid ${T.hairline}`,
          fontFamily: T.serif, fontSize: 12.5, lineHeight: 1.5, color: T.ink }}>
          {deep}
        </div>
      )}
      {!deep && podeAprofundar && (
        <button type="button" onClick={aprofundar} disabled={busy} style={{
          marginTop: 10, background: 'transparent', border: 0, color: T.terra,
          fontFamily: T.sans, fontSize: 10, fontWeight: 700, letterSpacing: 0.5, textTransform: 'uppercase',
          cursor: 'pointer', padding: 0, WebkitAppearance: 'none', appearance: 'none', WebkitTapHighlightColor: 'transparent',
        }}>{busy ? 'aprofundando…' : 'aprofundar →'}</button>
      )}
      {err && <div style={{ marginTop: 8, fontSize: 11, color: '#8E3E2A', lineHeight: 1.4 }}>{err}</div>}
    </div>
  );
}

// PontesEstante — livros que conversam com o livro aberto.
// Curadas (pares canônicos) + mesmo autor; cada uma diz POR QUE conversam.
// Ponte com livro DA estante → tocar abre o livro. Ponte com livro FORA da
// estante → vira convite de leitura com "+ quero ler" (adiciona como tbr) —
// estantes crescem devagar, a ponte chega antes do livro.
function PontesEstante({ book }) {
  const b = book || {};
  const pontes = (typeof pontesNaEstante === 'function')
    ? pontesNaEstante(b, (typeof window !== 'undefined' && window.BOOKS) || [])
    : [];
  if (!pontes.length) return null;
  const quererLer = (e, s) => {
    if (e && e.stopPropagation) e.stopPropagation();
    if (typeof MG === 'undefined' || !MG.addBook) return;
    const id = (s.title || 'livro').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 30) + '-' + Date.now().toString(36).slice(-4);
    MG.addBook({ id, title: s.title, author: s.author, pages: null, pct: 0, currentPage: 0, status: 'tbr' });
  };
  return (
    <>
      <SectionTitle>Pontes</SectionTitle>
      <div style={{ fontSize: 11, color: T.muted, fontStyle: 'italic', fontFamily: T.serif, marginTop: -6, marginBottom: 12 }}>
        Livros que conversam com este.
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 22 }}>
        {pontes.map((p, i) => {
          const ehSugestao = p.kind === 'sugestao';
          const alvo = ehSugestao ? p.suggest : p.book;
          return (
            <div key={(p.book && p.book.id) || (alvo && alvo.title) || i}
                 onClick={ehSugestao ? undefined : () => { if (typeof window.__openBook === 'function') window.__openBook(p.book); }}
                 style={{
                   display: 'flex', gap: 12, alignItems: 'flex-start', background: T.cream,
                   borderRadius: 12, padding: '12px 14px', border: `1px solid ${T.hairline}`,
                   cursor: ehSugestao ? 'default' : 'pointer', position: 'relative', overflow: 'hidden',
                 }}>
              <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 3, background: ehSugestao ? T.ochre : T.terra }}/>
              <div style={{ flexShrink: 0 }}>
                <BookCover title={alvo.title} author={alvo.author} tone={alvo.tone} cover={alvo.cover} isbn={alvo.isbn} w={46}/>
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 9, letterSpacing: 1.3, textTransform: 'uppercase', color: ehSugestao ? T.ochre : T.terra, fontWeight: 700, marginBottom: 3 }}>{p.motif}</div>
                <div style={{ fontFamily: T.serif, fontSize: 15, fontWeight: 500, lineHeight: 1.15 }}>{alvo.title}</div>
                <div style={{ fontSize: 10, color: T.muted, fontStyle: 'italic', marginBottom: p.why ? 5 : 0 }}>{alvo.author}</div>
                {p.why && <div style={{ fontSize: 12, color: T.brown, lineHeight: 1.45, fontFamily: T.serif }}>{p.why}</div>}
                {ehSugestao && (
                  <button type="button" onClick={(e) => quererLer(e, alvo)} style={{
                    marginTop: 8, background: 'transparent', border: `1px solid ${T.hairline}`,
                    borderRadius: 999, padding: '5px 12px', color: T.brown, cursor: 'pointer',
                    fontFamily: T.sans, fontSize: 11, fontWeight: 600, letterSpacing: 0.3,
                    WebkitAppearance: 'none', appearance: 'none', WebkitTapHighlightColor: 'transparent',
                  }}>＋ quero ler</button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}

function SectionTitle({ children }) {
  return (
    <div style={{
      fontSize: 10, letterSpacing: 2, textTransform: 'uppercase', color: T.muted,
      fontWeight: 600, marginBottom: 10,
    }}>{children}</div>
  );
}

function QuickCard({ icon, title, sub, primary, onClick }) {
  return (
    <div onClick={onClick} style={{
      padding: '14px 14px', borderRadius: 12, cursor: 'pointer',
      background: primary ? T.ink : T.cream,
      color: primary ? T.cream : T.ink,
      border: primary ? 'none' : `1px solid ${T.hairline}`,
    }}>
      <Icon name={icon} size={20} color={primary ? T.cream : T.terra}/>
      <div style={{ fontFamily: T.serif, fontSize: 15, fontWeight: 500, marginTop: 10, lineHeight: 1.05 }}>{title}</div>
      <div style={{ fontSize: 11, color: primary ? 'rgba(247,241,228,0.6)' : T.muted, marginTop: 2 }}>{sub}</div>
    </div>
  );
}

// monta um link mailto: com uma ou várias notas — para enviar/arquivar por e-mail
// ─────────────────────────────────────────────────────────────
// Taxonomia da margem — vocabulário ÚNICO de tipo+cor de nota.
// Tudo (editor, cartão, exportação) lê daqui. id estável.
// ─────────────────────────────────────────────────────────────
const NOTE_KINDS = [
  { id: 'citação',     label: 'Citação',     color: '#5E6B3E', hint: 'Uma passagem transcrita', italic: true },
  { id: 'ressonância', label: 'Ressonância', color: '#B0533A', hint: 'O que ecoou em você' },
  { id: 'dúvida',      label: 'Dúvida',      color: '#C48A2C', hint: 'Uma pergunta em aberto' },
  { id: 'conexão',     label: 'Conexão',     color: '#2E3E55', hint: 'Uma ponte com outra obra ou ideia' },
];
// notas antigas → novo vocabulário (não reescreve os dados; só traduz na exibição)
const NOTE_KIND_ALIAS = {
  'reflexão': 'ressonância', 'marginal': 'ressonância', 'resumo': 'citação',
  'pergunta': 'dúvida', 'mapa': 'conexão',
};
function noteKind(id) {
  const key = NOTE_KIND_ALIAS[id] || id;
  return NOTE_KINDS.find(k => k.id === key) || null;
}
function noteKindColor(id) {
  const k = noteKind(id);
  return k ? k.color : '#9A8E7B'; // neutro p/ tipo desconhecido (nunca fica sem cor)
}
function noteKindLabel(id) {
  const k = noteKind(id);
  return k ? k.label : (id || 'Nota');
}

function buildNotesMailto(notes, book) {
  const list = Array.isArray(notes) ? notes : [notes];
  const title = (book && book.title) || 'leitura';
  const author = (book && book.author) || '';
  const subject = list.length > 1
    ? `Marginália — minhas notas de ${title} (${list.length})`
    : `Marginália — nota sobre ${title}`;
  const blocks = list.map(n => {
    const meta = [];
    if (n.kind) meta.push(noteKindLabel(n.kind));
    if (n.page) meta.push('pág ' + n.page);
    return `"${(n.text || '').trim()}"` + (meta.length ? `\n  ${meta.join(' · ')}` : '');
  });
  const header = list.length > 1 ? `Minhas notas de "${title}"${author ? ' — ' + author : ''}\n\n` : '';
  const footer = `\n\n— ${title}${author ? ', ' + author : ''}\nAnotado na Marginália · Clube de Leitura`;
  const body = header + blocks.join('\n\n———\n\n') + footer;
  return `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

// Monta as notas em Markdown (pronto para colar/importar no Obsidian),
// agrupadas por livro, cada nota como blockquote com sua margem (cor/cap./pág./data).
function buildNotesMarkdown(notes, books) {
  const list = (Array.isArray(notes) ? notes : [notes]).filter(Boolean);
  const byId = {};
  (books || []).forEach(b => { if (b && b.id) byId[b.id] = b; });
  const grupos = {};
  list.forEach(n => {
    const key = n.bookId || n.book || '__sem-livro';
    (grupos[key] = grupos[key] || []).push(n);
  });
  const data = new Date().toISOString().slice(0, 10);
  let out = `# Notas de leitura — Marginália\n\n*Exportado em ${data}*\n`;
  Object.keys(grupos).forEach(key => {
    const arr = grupos[key];
    const bk = byId[key];
    const title = (bk && bk.title) || arr[0].book || 'Sem título';
    const author = (bk && bk.author) || '';
    out += `\n## ${title}${author ? ' — ' + author : ''}\n`;
    arr.forEach(n => {
      const meta = [];
      if (n.kind) meta.push(noteKindLabel(n.kind));
      if (n.chapter) meta.push(n.chapter);
      if (n.page) meta.push('pág. ' + n.page);
      if (n.date) meta.push(n.date);
      const body = (n.text || '').trim().replace(/\n/g, '\n> ');
      out += `\n> ${body}\n`;
      if (meta.length) out += `>\n> — *${meta.join(' · ')}*\n`;
    });
  });
  return out;
}

function NoteCard({ n, onClick }) {
  const kindColor = noteKindColor(n.kind);
  const kindLabel = noteKindLabel(n.kind);
  const handleShare = (e) => {
    e.stopPropagation();
    if (typeof window.__shareNote === 'function') {
      // procura o livro pelo título da nota; fallback: BOOK_CURRENT
      const matched = (window.BOOKS || []).find(b => (n.bookId && b.id === n.bookId) || b.title === n.book) || BOOK_CURRENT;
      window.__shareNote(n, matched);
    }
  };
  return (
    <div onClick={onClick} style={{
      background: T.cream, borderRadius: 12, padding: '14px 16px',
      border: `1px solid ${T.hairline}`, cursor: 'pointer',
      position: 'relative', overflow: 'hidden',
    }}>
      <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 3, background: kindColor }}/>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
        <div style={{ fontSize: 9, letterSpacing: 1.4, textTransform: 'uppercase', color: kindColor, fontWeight: 600 }}>
          {kindLabel}{n.chapter ? ' · ' + n.chapter : ''}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ fontSize: 10, color: T.muted }}>{n.date}</div>
          <button onClick={handleShare} aria-label="Compartilhar" title="Compartilhar margem"
            style={{
              background: 'transparent', border: 0, cursor: 'pointer',
              padding: 4, color: T.muted, lineHeight: 0,
            }}>
            <Icon name="share" size={14} color={T.muted}/>
          </button>
        </div>
      </div>
      <div style={{
        fontFamily: T.serif, fontSize: 14, lineHeight: 1.4,
        fontStyle: n.kind === 'citação' ? 'italic' : 'normal',
        color: T.ink,
      }}>{n.text}</div>
      <div style={{ fontSize: 10, color: T.muted, marginTop: 8, letterSpacing: 0.3 }}>
        {n.book} · pág {n.page}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// Reader — focused reading view, page of the book
// ─────────────────────────────────────────────────────────────
function ScreenNoteEditor({ onNav = () => {} }) {
  // se veio de tocar numa nota, edita ela; senão, é nota nova
  const editing = (typeof window !== 'undefined') ? window.__editingNote : null;
  const initialKind = editing
    ? ((typeof noteKind === 'function' && noteKind(editing.kind) && noteKind(editing.kind).id) || editing.kind || 'ressonância')
    : 'ressonância';
  const [kind, setKind] = React.useState(initialKind);
  const [text, setText] = React.useState(editing ? (editing.text || '') : '');
  const [saved, setSaved] = React.useState(false);
  // o livro REAL ao qual a nota pertence (não o exemplo)
  const cur = window.__viewBook || (typeof currentBook === 'function' ? currentBook() : BOOK_CURRENT) || {};
  const kinds = NOTE_KINDS;
  const kindInfo = noteKind(kind);

  const fechar = () => { if (typeof window !== 'undefined') window.__editingNote = null; onNav('book'); };

  const handleSave = () => {
    const trimmed = text.trim();
    if (!trimmed) { fechar(); return; }
    if (typeof MG !== 'undefined') {
      if (editing && editing.id && MG.updateNote) {
        MG.updateNote(editing.id, { kind, text: trimmed });
      } else if (MG.addNote) {
        MG.addNote({
          bookId: cur.id,
          book: cur.title,
          page: cur.currentPage || 0,
          chapter: cur.chapter || '',
          kind,
          text: trimmed,
        });
      }
    }
    if (typeof window !== 'undefined') window.__editingNote = null;
    setSaved(true);
    setTimeout(() => onNav('book'), 400);
  };

  const apagar = () => {
    if (!editing || !editing.id) return;
    if (typeof window !== 'undefined' && window.confirm && !window.confirm('Apagar esta nota? Não dá para desfazer.')) return;
    if (typeof MG !== 'undefined' && MG.removeNote) MG.removeNote(editing.id);
    if (typeof window !== 'undefined') window.__editingNote = null;
    onNav('book');
  };

  return (
    <div style={{
      width: '100%', height: '100%', background: T.paper,
      fontFamily: T.sans, color: T.ink, position: 'relative',
      display: 'flex', flexDirection: 'column',
    }}>
      <div style={{
        padding: '56px 20px 14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        borderBottom: `1px solid ${T.hairline}`,
      }}>
        <button onClick={fechar} style={{
          background: 'transparent', border: 0, cursor: 'pointer',
          fontSize: 14, color: T.brown,
        }}>Cancelar</button>
        <div style={{ fontFamily: T.serif, fontSize: 15, fontWeight: 500 }}>
          {saved ? 'Salvo na margem' : (editing ? 'Editar nota' : 'Nova nota')}
        </div>
        <button onClick={handleSave} disabled={saved} style={{
          background: saved ? T.olive : T.ink, color: T.cream, border: 0, borderRadius: 999,
          padding: '7px 14px', fontSize: 12, fontWeight: 600, cursor: saved ? 'default' : 'pointer',
          letterSpacing: 0.3, opacity: saved ? 0.85 : 1,
        }}>{saved ? '✓' : 'Salvar'}</button>
      </div>

      <div style={{ padding: '18px 20px 10px' }}>
        <div style={{ fontSize: 10, letterSpacing: 1.6, textTransform: 'uppercase', color: T.muted, marginBottom: 8, fontWeight: 600 }}>
          Tipo de nota
        </div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {kinds.map(k => {
            const on = kind === k.id;
            return (
              <button key={k.id} onClick={() => setKind(k.id)} style={{
                padding: '7px 12px', borderRadius: 999,
                background: on ? k.color : 'transparent',
                color: on ? T.cream : T.ink,
                border: `1px solid ${on ? k.color : T.hairline}`,
                fontFamily: T.sans, fontSize: 12, fontWeight: 500, cursor: 'pointer',
                display: 'flex', alignItems: 'center', gap: 6,
              }}>
                <span style={{
                  width: 8, height: 8, borderRadius: '50%', flexShrink: 0,
                  background: on ? T.cream : k.color,
                }}/>
                {k.label}
              </button>
            );
          })}
        </div>
        {kindInfo && (
          <div style={{ fontSize: 11, color: T.muted, fontFamily: T.serif, fontStyle: 'italic', marginTop: 8 }}>
            {kindInfo.hint}
          </div>
        )}
      </div>

      <div style={{ padding: '12px 20px', borderBottom: `1px solid ${T.hairline}`, display: 'flex', gap: 10, alignItems: 'center' }}>
        <BookCover title={cur.title} author={cur.author} tone={cur.tone} cover={cur.cover} isbn={cur.isbn} w={36}/>
        <div style={{ flex: 1 }}>
          <div style={{ fontFamily: T.serif, fontSize: 13, fontWeight: 500, overflowWrap: 'anywhere' }}>{cur.title || 'Sua leitura'}</div>
          <div style={{ fontSize: 10, color: T.muted }}>{cur.chapter ? cur.chapter + ' · ' : ''}{cur.currentPage ? 'pág ' + cur.currentPage : (cur.author || '')}</div>
        </div>
        <Icon name="chevron" size={16} color={T.muted}/>
      </div>

      <div style={{ flex: 1, padding: '20px', position: 'relative' }}>
        <textarea value={text} onChange={e => setText(e.target.value)}
          placeholder={kind === 'citação' ? 'Transcrever a passagem…' : 'Escreva na margem…'}
          style={{
            width: '100%', height: '100%', border: 0, outline: 0,
            background: 'transparent', resize: 'none',
            fontFamily: T.serif,
            fontSize: 17, lineHeight: 1.5, color: T.ink,
            fontStyle: (kindInfo && kindInfo.italic) ? 'italic' : 'normal',
          }}/>
      </div>

      {editing && (
        <div style={{ padding: '0 20px 4px' }}>
          <button onClick={apagar} style={{
            background: 'transparent', border: `1px solid ${T.hairline}`, color: '#8E3E2A',
            borderRadius: 10, padding: '9px 14px', fontSize: 12, fontWeight: 600,
            cursor: 'pointer', fontFamily: T.sans,
          }}>Apagar nota</button>
        </div>
      )}

      <div style={{
        padding: '12px 20px 16px', borderTop: `1px solid ${T.hairline}`,
        background: T.cream, fontSize: 11, color: T.muted,
        fontFamily: T.serif, fontStyle: 'italic', lineHeight: 1.45,
      }}>
        Esta nota fica na sua margem, privada. Para dividir com um círculo, use
        “Compartilhar uma nota de leitura” no mural do círculo.
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// Themes map — all study themes with book lineage
// ─────────────────────────────────────────────────────────────
function SectionLabel({ children, color }) {
  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 8,
      paddingBottom: 8, borderBottom: `1px solid ${T.hairline}`,
    }}>
      <div style={{ width: 6, height: 6, borderRadius: '50%', background: color }}/>
      <div style={{
        fontSize: 11, letterSpacing: 1.6, textTransform: 'uppercase',
        color: color, fontWeight: 700,
      }}>
        {children}
      </div>
    </div>
  );
}

// WelcomeNewMember — saudação calorosa na PRIMEIRA entrada, logo após a
// curadora aprovar. Arremata o funil do onboarding (link → login → espera →
// AQUI). Mostrada uma única vez (controlada por 'mg_was_pending' + app-main).
function WelcomeNewMember({ onClose = () => {} }) {
  return (
    <div style={{ position: 'absolute', inset: 0, zIndex: 95, background: T.bone, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '40px 30px', textAlign: 'center', fontFamily: T.sans, color: T.ink }}>
      <div style={{ marginBottom: 18 }}>{typeof BrandMark !== 'undefined' ? <BrandMark size={54}/> : null}</div>
      <div style={{ fontSize: 10, letterSpacing: 1.6, textTransform: 'uppercase', color: T.terra, fontWeight: 700, marginBottom: 10 }}>Acesso aprovado</div>
      <div style={{ fontFamily: T.serif, fontSize: 27, fontWeight: 500, letterSpacing: -0.5, marginBottom: 12 }}>Boas-vindas à Marginália</div>
      <div style={{ fontFamily: T.serif, fontSize: 15, lineHeight: 1.6, color: T.brown, maxWidth: 330, marginBottom: 24 }}>
        Que bom ter você aqui. Cada livro é uma porta — e aqui ninguém lê só. Monte sua estante, guarde suas notas à margem e siga os ecos entre as obras.
      </div>
      <button onClick={onClose} style={{ padding: '13px 26px', borderRadius: 11, border: 0, background: T.ink, color: T.cream, fontSize: 14, fontWeight: 600, cursor: 'pointer' }}>Começar a ler</button>
    </div>
  );
}

// ── A PRIMEIRA PORTA — sequência de chegada que ENTREGA a alma antes de pedir
// trabalho. Mostrada uma vez ao novo membro logo após WelcomeNewMember: abre com
// Grande Sertão já trabalhado à mão (Ecos curados) + a nota da curadora, e
// convida a primeira margem (um livro só, que a IA enche de ecos ao vivo pelo
// fluxo normal). Gating: localStorage 'mg_seen_chegada' (mostra uma vez).
function ChegadaSequence({ onClose = () => {} }) {
  const gs = { title: 'Grande Sertão: Veredas', author: 'João Guimarães Rosa', tone: 'terra' };
  const todos = (typeof curatedEcos === 'function') ? (curatedEcos(gs) || []) : [];
  // 3 ecos que atravessam disciplinas distintas: filosofia · música · cinema
  const destaque = ['gs2', 'gs4', 'gs6'].map(id => todos.find(e => e.id === id)).filter(Boolean);
  const mostra = destaque.length ? destaque : todos.slice(0, 3);

  const fechar = (abrirEditor) => {
    try { localStorage.setItem('mg_seen_chegada', '1'); } catch (e) {}
    onClose();
    if (abrirEditor && typeof window.__editBook === 'function') {
      // marca pra que, ao salvar, o editor leve direto ao livro (onde os ecos esperam)
      window.__afterAddOpenBook = true;
      setTimeout(() => window.__editBook({}), 90);
    }
  };

  return (
    <div style={{ position: 'absolute', inset: 0, zIndex: 95, background: T.bone, overflow: 'auto', fontFamily: T.sans, color: T.ink }}>
      <div style={{ maxWidth: 460, margin: '0 auto', padding: '40px 26px 40px' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 10, letterSpacing: 1.6, textTransform: 'uppercase', color: T.terra, fontWeight: 700, marginBottom: 10 }}>A primeira porta</div>
          <div style={{ fontFamily: T.serif, fontSize: 25, fontWeight: 500, letterSpacing: -0.4, lineHeight: 1.12, marginBottom: 8 }}>
            Como a Marginália <span style={{ fontStyle: 'italic', color: T.terra }}>lê</span>
          </div>
          <div style={{ fontFamily: T.serif, fontSize: 14, lineHeight: 1.55, color: T.brown, maxWidth: 360, margin: '0 auto 24px' }}>
            Antes de você trazer seus livros, deixa a gente te mostrar — com um só.
          </div>
        </div>

        {/* o livro + os três tempos */}
        <div style={{ display: 'flex', gap: 16, alignItems: 'center', marginBottom: 18 }}>
          <BookCover title={gs.title} author={gs.author} tone={gs.tone} w={76}/>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontFamily: T.serif, fontSize: 19, fontWeight: 500, lineHeight: 1.12 }}>Grande Sertão: Veredas</div>
            <div style={{ fontFamily: T.serif, fontStyle: 'italic', fontSize: 13, color: T.brown, marginTop: 3 }}>João Guimarães Rosa · 1956</div>
            <div style={{ fontSize: 11.5, color: T.muted, fontFamily: T.serif, marginTop: 8, lineHeight: 1.5 }}>
              Todo livro tem três tempos — o do autor, o da história e o seu.
            </div>
          </div>
        </div>

        {/* nota da curadora (RASCUNHO — Mariana edita com as próprias palavras) */}
        <div style={{ background: 'rgba(176,83,58,0.07)', border: `1px solid ${T.hairline}`, borderRadius: 14, padding: '14px 16px', marginBottom: 24 }}>
          <div style={{ fontSize: 9.5, letterSpacing: 1.4, textTransform: 'uppercase', color: T.terra, fontWeight: 700, marginBottom: 6 }}>Nota da curadora</div>
          <div style={{ fontFamily: T.serif, fontStyle: 'italic', fontSize: 14, lineHeight: 1.6, color: T.ink }}>
            "Escolhi abrir a porta com o Grande Sertão porque é um livro que ensina a ler: uma frase puxa Heráclito, um causo puxa Goethe, e o sertão vira o mundo inteiro. É isso que a Marginália faz com cada livro — não deixa ninguém lendo só."
          </div>
          <div style={{ fontFamily: T.serif, fontSize: 12, color: T.brown, marginTop: 8, textAlign: 'right' }}>— Mariana</div>
        </div>

        {/* os ecos */}
        <div style={{ fontSize: 10, letterSpacing: 1.4, textTransform: 'uppercase', color: T.terra, fontWeight: 700, marginBottom: 4 }}>✦ Ecos desta obra</div>
        <div style={{ fontSize: 11.5, color: T.muted, fontStyle: 'italic', fontFamily: T.serif, marginBottom: 12 }}>
          Outras obras que ressoam com ele — filosofia, música, cinema.
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 14 }}>
          {mostra.map((p, i) => <PonteCard key={p.id || i} p={p} book={gs}/>)}
        </div>
        <div style={{ fontSize: 11.5, color: T.muted, fontFamily: T.serif, fontStyle: 'italic', textAlign: 'center', marginBottom: 28 }}>
          …e ainda Goethe, Euclides, Portinari e o cangaço. Cada livro seu vira uma porta dessas.
        </div>

        {/* convite — a primeira margem */}
        <button onClick={() => fechar(true)} style={{ width: '100%', padding: '14px', borderRadius: 12, border: 0, background: T.ink, color: T.cream, fontFamily: T.sans, fontSize: 14, fontWeight: 600, cursor: 'pointer', marginBottom: 10 }}>
          Qual livro está com você agora?
        </button>
        <button onClick={() => fechar(false)} style={{ width: '100%', padding: '11px', borderRadius: 12, border: 0, background: 'transparent', color: T.brown, fontFamily: T.sans, fontSize: 13, cursor: 'pointer' }}>
          Explorar primeiro
        </button>
        <button onClick={() => { fechar(false); if (typeof window.__abrirGuia === 'function') setTimeout(() => window.__abrirGuia(), 120); }} style={{ width: '100%', padding: '9px', borderRadius: 12, border: 0, background: 'transparent', color: T.terra, fontFamily: T.sans, fontSize: 12.5, fontWeight: 600, cursor: 'pointer' }}>
          ✦ Conhecer o app inteiro — guia rápido
        </button>
      </div>
    </div>
  );
}

// ── GUIA DA MARGINÁLIA — passeio didático por todas as funcionalidades, passo a
// passo, na voz da casa. Sem gating: abre quantas vezes a leitora quiser, pelo
// botão "✦ Guia do app" (Conta, rodapé da Biblioteca / avatar da Home) ou pelo
// link na Primeira porta. Cada passo pode ter um "experimentar" que fecha o guia
// e leva direto à tela/ação ensinada.
function GuiaMarginalia({ onClose = () => {} }) {
  const [i, setI] = React.useState(0);

  const irRota = (rota) => { onClose(); if (typeof window.__setRoute === 'function') setTimeout(() => window.__setRoute(rota), 80); };
  const abrirMais = () => { onClose(); setTimeout(() => { if (typeof window.__alimentar === 'function') window.__alimentar(); }, 120); };

  const passos = [
    {
      icon: 'compass', titulo: 'Um passeio pela Marginália',
      corpo: 'Cada livro é uma porta — e aqui ninguém lê só. Este guia percorre o app inteiro, canto a canto, em treze passos curtos. Pode fechar e voltar quando quiser: ele mora na página Hoje e na sua Conta.',
      chips: ['Hoje', 'Biblioteca', 'Desafios', 'Círculos'],
      nota: 'As quatro áreas do app, na barra de navegação — mais o botão "+" para acrescentar livros.',
    },
    {
      icon: 'home', titulo: 'Hoje — sua página principal',
      corpo: 'O Radar literário abre o dia (efemérides, prêmios, achados); os cartões de Curadoria trazem conexões e contextos; e o "Para guardar" deixa uma frase para levar. Seu livro em leitura aparece aqui, com o progresso e o registro "Li hoje".',
      nota: 'Toque na bolinha com suas iniciais, no topo, para chegar à sua conta.',
    },
    {
      icon: 'user', titulo: 'Entre na sua conta — para não perder nada',
      corpo: 'Sem conta, seus livros e notas vivem só neste aparelho — e podem se perder se o navegador limpar os dados. Entrando com seu e-mail, tudo fica guardado na nuvem e sincroniza entre celular, tablet e computador. Você recebe um código de 6 dígitos — sem senha para decorar.',
      nota: 'O login fica na bolinha com suas iniciais (topo da página Hoje) e no rodapé da Biblioteca, em "Sincronização na nuvem".',
    },
    {
      icon: 'plus', titulo: 'Acrescentar livros — o botão "+"',
      corpo: 'Busque por título ou por autor (ou preencha a ficha à mão) e escolha para onde o livro vai: Estante, Quero ler, Acervo, Lido ou Desejo. O painel fica aberto para você emendar vários de uma vez.',
      tenta: { rotulo: 'Experimentar o "+" agora', acao: abrirMais },
    },
    {
      icon: 'book', titulo: 'Estante — o que pede presença agora',
      corpo: 'A estante da Biblioteca é curta e com capa, de propósito: o que você está lendo, o que quer ler logo e os lidos recentes. Ela não é o acervo inteiro — é a mesa de cabeceira.',
      nota: 'Se houver laureado do Nobel na estante, o filtro 🏅 aparece sozinho.',
      tenta: { rotulo: 'Abrir a Biblioteca', acao: () => irRota('library') },
    },
    {
      icon: 'moon', titulo: 'Acervo — "minha biblioteca, meu mundo"',
      corpo: 'Todos os seus livros, numa lista leve e buscável — inclusive os adormecidos, que esperam a vez sem capa e sem pressa. Filtre por situação (adormecidos · quero ler · lendo · lidos) e, na dúvida, peça o sorteio: "✨ Qual livro desperto hoje?".',
      nota: 'O cartão "Meu acervo" fica na Biblioteca. A lista de Desejos guarda o que você ainda quer comprar — e "comprei" leva o livro ao acervo.',
      tenta: { rotulo: 'Abrir o Acervo', acao: () => irRota('acervo') },
    },
    {
      icon: 'wind', titulo: 'Tirar a poeira — o ritual',
      corpo: 'Para despertar um adormecido, toque em "tirar a poeira": você escolhe a situação (quero ler · lendo · já li) e a capa nasce nesse momento — o livro sobe para a Estante. O caminho inverso também existe: "Devolver ao acervo", na página do livro.',
    },
    {
      icon: 'sparkle', titulo: 'Ecos — a alma da Marginália',
      corpo: 'Na página de um livro, a aba Ecos abre pontes com filosofia, música, arte, cinema e história. Toque em "✨ Gerar ecos" para a curadoria buscar as ressonâncias da obra — e em "aprofundar" para mergulhar numa delas.',
      nota: 'Algumas obras têm ecos escolhidos à mão pela curadora.',
    },
    {
      icon: 'clock', titulo: 'O tempo da obra',
      corpo: 'Todo livro tem três tempos: o de quem escreveu, o da história e o seu. A aba Sobre mostra os três — e a Linha do Tempo da Civilização deixa você viajar entre eles, situando o livro entre a filosofia, a arte e a ciência da época.',
    },
    {
      icon: 'pen', titulo: 'Diário — o que o livro deixou',
      corpo: 'Na aba Diário de cada livro, registre o que ficou de cada dia — um sentimento curto e uma frase — e, se quiser, notas livres: trechos, perguntas, pontes. Dá para editar, apagar e compartilhar uma nota num círculo. O diário do livro se forma aos poucos, dia a dia.',
    },
    {
      icon: 'flame', titulo: 'Desafios & Foco',
      corpo: 'Crie desafios de leitura no seu ritmo e registre as páginas do dia no "Li hoje". E quando quiser silêncio, o modo Foco é um relógio de leitura (25 a 50 minutos) para afundar no livro sem o telefone puxar você.',
      tenta: { rotulo: 'Abrir os Desafios', acao: () => irRota('desafios') },
    },
    {
      icon: 'share', titulo: 'Círculos — a camada social, discreta',
      corpo: 'Os círculos são grupos pequenos, por convite: um mural para recados, notas compartilhadas e recomendações entre quem lê junto. Nada de feed infinito — é conversa de clube de leitura.',
      tenta: { rotulo: 'Abrir os Círculos', acao: () => irRota('grupos') },
    },
    {
      icon: 'globe', titulo: 'Nobel, seu ano & suas cópias',
      corpo: 'Livro de laureado ganha a medalha 🏅 sozinho, e a página Nobel guarda a estante dos prêmios. Em "✨ Seu ano em livros", a Retrospectiva conta o que você atravessou. E, no rodapé da Biblioteca, dá para exportar sua biblioteca inteira (planilha, Word, Obsidian) — mais uma cópia sua, fora do app.',
      nota: 'Ali também dá para rever a primeira porta e reabrir este guia quando quiser.',
    },
  ];

  const p = passos[i];
  const ultimo = i === passos.length - 1;

  return (
    <div style={{ position: 'absolute', inset: 0, zIndex: 95, background: T.bone, overflow: 'auto', fontFamily: T.sans, color: T.ink }}>
      <div style={{ maxWidth: 460, margin: '0 auto', minHeight: '100%', display: 'flex', flexDirection: 'column', padding: '30px 26px 26px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
          <div style={{ fontSize: 10, letterSpacing: 1.6, textTransform: 'uppercase', color: T.terra, fontWeight: 700 }}>
            Guia da Marginália · {i + 1} de {passos.length}
          </div>
          <button onClick={onClose} style={{ background: 'transparent', border: 0, color: T.muted, fontSize: 12, cursor: 'pointer', textDecoration: 'underline' }}>fechar</button>
        </div>

        <div style={{ flex: 1 }}>
          <div style={{ width: 54, height: 54, borderRadius: '50%', background: 'rgba(176,83,58,0.10)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 16 }}>
            {typeof Icon !== 'undefined' ? <Icon name={p.icon} size={26} color={T.terra}/> : null}
          </div>
          <div style={{ fontFamily: T.serif, fontSize: 23, fontWeight: 500, letterSpacing: -0.4, lineHeight: 1.15, marginBottom: 12 }}>{p.titulo}</div>
          <div style={{ fontFamily: T.serif, fontSize: 15, lineHeight: 1.62, color: T.brown, marginBottom: 14 }}>{p.corpo}</div>
          {p.chips && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
              {p.chips.map(c => (
                <span key={c} style={{ padding: '6px 12px', borderRadius: 999, border: `1px solid ${T.hairline}`, background: T.cream, fontFamily: T.sans, fontSize: 12, fontWeight: 600, color: T.ink }}>{c}</span>
              ))}
            </div>
          )}
          {p.nota && (
            <div style={{ fontSize: 12, color: T.muted, fontFamily: T.serif, fontStyle: 'italic', lineHeight: 1.5, marginBottom: 12 }}>{p.nota}</div>
          )}
          {p.tenta && (
            <button onClick={p.tenta.acao} style={{ padding: '10px 14px', borderRadius: 10, border: `1px solid ${T.terra}`, background: 'transparent', color: T.terra, fontFamily: T.sans, fontSize: 12.5, fontWeight: 600, cursor: 'pointer' }}>
              {p.tenta.rotulo} →
            </button>
          )}
        </div>

        <div style={{ marginTop: 26 }}>
          <div style={{ display: 'flex', justifyContent: 'center', gap: 6, marginBottom: 16 }}>
            {passos.map((_, k) => (
              <button key={k} onClick={() => setI(k)} aria-label={'passo ' + (k + 1)} style={{ width: k === i ? 18 : 7, height: 7, borderRadius: 99, border: 0, padding: 0, cursor: 'pointer', background: k === i ? T.terra : T.hairline, transition: 'width 200ms' }}/>
            ))}
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            {i > 0 && (
              <button onClick={() => setI(i - 1)} style={{ flex: 1, padding: '13px', borderRadius: 12, border: `1px solid ${T.hairline}`, background: 'transparent', color: T.brown, fontFamily: T.sans, fontSize: 14, fontWeight: 600, cursor: 'pointer' }}>Voltar</button>
            )}
            <button onClick={() => (ultimo ? onClose() : setI(i + 1))} style={{ flex: 2, padding: '13px', borderRadius: 12, border: 0, background: T.ink, color: T.cream, fontFamily: T.sans, fontSize: 14, fontWeight: 600, cursor: 'pointer' }}>
              {ultimo ? 'Começar a ler' : 'Continuar'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function ScreenAguardandoApp() {
  const cloud = (typeof window !== 'undefined') ? window.MGCloud : null;
  const [checking, setChecking] = React.useState(false);

  // marca que este aparelho passou pela fila — usado para saudar uma vez quando
  // a aprovação chegar (inclusive se a pessoa fechar e voltar já aprovada).
  React.useEffect(() => { try { localStorage.setItem('mg_was_pending', '1'); } catch (e) {} }, []);

  const finalizar = async () => {
    try { localStorage.removeItem('mg_was_pending'); } catch (e) {}
    // aprovada: se veio de um convite, entra no círculo em SEGUNDO PLANO — mas a
    // recepção agora é a MESMA pra todo mundo: a saudação + a Primeira porta.
    // (Antes o convite pulava a chegada e caía direto no círculo; decisão de
    // 2026-06-16: todo novo membro vê a entrada de impacto, venha por e-mail ou
    // por convite. O círculo continua lá, é só achar em Círculos.)
    const jc = (typeof window !== 'undefined') ? window.__pendingJoin : null;
    if (jc && cloud && cloud.groups) {
      window.__pendingJoin = null;
      try { await cloud.groups.join(jc); } catch (e) { /* segue mesmo se o convite falhar */ }
    }
    if (window.__rerender) window.__rerender();
    // saúda na Home (o onClose do WelcomeNewMember encadeia a Primeira porta)
    if (typeof window !== 'undefined' && typeof window.__welcomeNewMember === 'function') window.__welcomeNewMember();
  };

  React.useEffect(() => {
    let alive = true;
    const id = setInterval(async () => {
      if (!cloud || !cloud.refreshAppStatus) return;
      const s = await cloud.refreshAppStatus();
      if (alive && s && s !== 'pending') finalizar();
    }, 6000);
    return () => { alive = false; clearInterval(id); };
  }, []);

  const verificar = async () => {
    setChecking(true);
    const s = (cloud && cloud.refreshAppStatus) ? await cloud.refreshAppStatus() : null;
    setChecking(false);
    if (s && s !== 'pending') finalizar(); else if (window.__rerender) window.__rerender();
  };
  const sair = async () => { if (cloud && cloud.signOut) await cloud.signOut(); if (window.__rerender) window.__rerender(); };

  return (
    <div style={{ width: '100%', height: '100%', background: T.bone, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '40px 28px', textAlign: 'center', fontFamily: T.sans, color: T.ink }}>
      <div style={{ marginBottom: 18 }}>{typeof BrandMark !== 'undefined' ? <BrandMark size={52} opacity={0.85}/> : null}</div>
      <div style={{ fontFamily: T.serif, fontSize: 25, fontWeight: 500, letterSpacing: -0.4, marginBottom: 12 }}>Quase lá!</div>
      <div style={{ fontFamily: T.serif, fontSize: 15, lineHeight: 1.5, color: T.brown, maxWidth: 300, marginBottom: 8 }}>
        Seu acesso à Marginália está <strong>aguardando aprovação</strong> de Mariana, a curadora. Assim que ela liberar, o app abre sozinho.
      </div>
      <div style={{ fontSize: 12, color: T.muted, fontFamily: T.serif, fontStyle: 'italic', marginBottom: 26 }}>Pode fechar e voltar depois — seu lugar está guardado.</div>
      <button onClick={verificar} disabled={checking} style={{ padding: '12px 22px', borderRadius: 10, border: 0, background: T.ink, color: T.cream, fontSize: 13, fontWeight: 600, cursor: 'pointer', marginBottom: 12, opacity: checking ? 0.6 : 1 }}>{checking ? 'verificando…' : 'Já tenho acesso? Verificar'}</button>
      <button onClick={sair} style={{ background: 'transparent', border: 0, color: T.muted, fontSize: 12, cursor: 'pointer', textDecoration: 'underline' }}>sair</button>
    </div>
  );
}

// Painel da administradora — aprova/recusa quem entrou no app (porta única)
function AppAdminPanel() {
  const cloud = (typeof window !== 'undefined') ? window.MGCloud : null;
  const [pending, setPending] = React.useState([]);
  const [grupos, setGrupos] = React.useState([]);
  const [copied, setCopied] = React.useState(false);
  const [curPending, setCurPending] = React.useState([]);
  const load = async () => {
    if (cloud && cloud.appPending) setPending(await cloud.appPending());
    if (cloud && cloud.groups) setGrupos(await cloud.groups.list());
    if (cloud && cloud.curadoria) setCurPending(await cloud.curadoria.pending());
  };
  React.useEffect(() => { load(); }, []);
  // hooks SEMPRE antes do return condicional (sair da conta com o painel aberto derrubava o app)
  const [curPub, setCurPub] = React.useState(null); // null=não carregado | [] | [itens]
  const [pubConfirm, setPubConfirm] = React.useState(null); // id aguardando confirmação de remoção
  if (!cloud || !cloud.available || !(typeof window !== 'undefined' && window.__isAppAdmin)) return null;

  const inviteBase = window.location.origin + window.location.pathname.replace(/(index|Marginalia)\.html$/, '');
  const g0 = grupos[0];
  const inviteLink = inviteBase + (g0 && g0.invite_code ? '?join=' + g0.invite_code : '');
  const copiar = () => { if (navigator.clipboard) navigator.clipboard.writeText(inviteLink).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2500); }); };

  const nome = (m) => (m.name && m.name.trim()) || ((m.email || '').split('@')[0]) || 'Leitor(a)';
  const ini = (m) => { const n = nome(m).replace(/[^A-Za-zÀ-ÿ ]/g, ' ').trim().split(/\s+/).filter(Boolean); return ((n.length >= 2 ? n[0][0] + n[n.length - 1][0] : nome(m).slice(0, 2)) || '?').toUpperCase(); };
  const aprovar = async (id) => { setPending((p) => p.filter((x) => x.user_id !== id)); await cloud.appApprove(id); await load(); };
  const recusar = async (id) => { setPending((p) => p.filter((x) => x.user_id !== id)); await cloud.appReject(id); await load(); };

  // curadoria do clube — aprovação de conteúdo editorial (rascunho → validado)
  const CUR_BLOCKS = { radar: 'Radar', curadoria: 'Curadoria', para_guardar: 'Para guardar', ecos: 'Ecos', pontes: 'Pontes' };
  const curPreview = (it) => {
    const d = it.data || {};
    if (it.block === 'para_guardar') return '“' + (d.pt || '') + '” — ' + [d.autor, d.obra].filter(Boolean).join(', ');
    if (it.block === 'radar') return d.headline_pt || '(sem título)';
    if (it.block === 'curadoria') return d.title_pt || '(sem título)';
    if (it.block === 'ecos') { const bk = it.book_key ? it.book_key.replace(/\b\w/g, (c) => c.toUpperCase()) : ''; return (bk ? bk + ' · ' : '') + (d.title || '') + (d.author ? ' (' + d.author + ')' : ''); }
    if (it.block === 'pontes') return (d.aT || '?') + ' ↔ ' + (d.bT || '?') + (d.motif ? ' · ' + d.motif : '') + (d.why ? ' — ' + d.why : '');
    return '(item)';
  };
  const validarCur = async (id) => { setCurPending((p) => p.filter((x) => x.id !== id)); await cloud.curadoria.validate(id); setCurPub(null); };
  const descartarCur = async (id) => { setCurPending((p) => p.filter((x) => x.id !== id)); await cloud.curadoria.discard(id); };

  // gerir itens JÁ publicados (validated) — sem SQL
  const togglePub = async () => {
    if (curPub !== null) { setCurPub(null); return; } // fecha
    if (cloud && cloud.curadoria && cloud.curadoria.published) setCurPub(await cloud.curadoria.published());
  };
  const removerPub = async (id) => {
    setCurPub((p) => (p || []).filter((x) => x.id !== id));
    setPubConfirm(null);
    if (cloud && cloud.curadoria && cloud.curadoria.remove) await cloud.curadoria.remove(id);
  };

  return (
    <div style={{ marginBottom: 22, borderBottom: `1px solid ${T.hairline}`, paddingBottom: 20 }}>
      {/* convidar para o clube — link do app (porta única) */}
      <div style={{ background: T.cream, border: `1px solid ${T.hairline}`, borderRadius: 12, padding: '14px 16px', marginBottom: 18 }}>
        <div style={{ fontSize: 10, letterSpacing: 1.4, textTransform: 'uppercase', color: T.terra, fontWeight: 700, marginBottom: 6 }}>Convidar para o clube</div>
        <div style={{ fontSize: 12, color: T.brown, fontFamily: T.serif, lineHeight: 1.45, marginBottom: 10 }}>
          Mande este link. Quem abrir entra no app e <strong>aguarda a sua aprovação</strong> (aqui em cima). Depois da aprovação, a pessoa já participa dos círculos e maratonas. Pode reencaminhar à vontade — ninguém entra sem o seu ok.
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <div style={{ flex: 1, fontFamily: T.mono, fontSize: 11, color: T.ink, background: T.bone, border: `1px solid ${T.hairline}`, borderRadius: 8, padding: '9px 10px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{inviteLink}</div>
          <button onClick={copiar} style={{ padding: '9px 14px', borderRadius: 8, border: 0, background: T.ink, color: T.cream, fontFamily: T.sans, fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>{copied ? 'Copiado!' : 'Copiar'}</button>
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
        <div style={{ fontSize: 10, letterSpacing: 1.4, textTransform: 'uppercase', color: T.terra, fontWeight: 700 }}>Administradora · pessoas aguardando</div>
        <button onClick={load} style={{ background: 'transparent', border: 0, color: T.terra, fontFamily: T.sans, fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>↻ atualizar</button>
      </div>
      {pending.length === 0 ? (
        <div style={{ fontSize: 12, color: T.muted, fontFamily: T.serif, fontStyle: 'italic' }}>Ninguém aguardando aprovação no momento. Quem abrir o app aparece aqui.</div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {pending.map((m) => (
            <div key={m.user_id} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <div style={{ width: 28, height: 28, borderRadius: '50%', background: T.ink, color: T.cream, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: T.serif, fontSize: 11, flexShrink: 0 }}>{ini(m)}</div>
              <div style={{ flex: 1, fontSize: 13, color: T.ink, fontFamily: T.serif, overflowWrap: 'anywhere' }}>{nome(m)}{m.email ? <span style={{ fontSize: 11, color: T.muted }}> · {m.email}</span> : null}</div>
              <button onClick={() => aprovar(m.user_id)} style={{ padding: '6px 12px', borderRadius: 8, border: 0, background: T.olive, color: T.cream, fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>Aprovar</button>
              <button onClick={() => recusar(m.user_id)} style={{ padding: '6px 10px', borderRadius: 8, border: `1px solid ${T.hairline}`, background: 'transparent', color: T.brown, fontSize: 12, cursor: 'pointer' }}>Recusar</button>
            </div>
          ))}
        </div>
      )}

      {/* curadoria do clube — conteúdo editorial a aprovar (rotina semanal) */}
      <div style={{ marginTop: 20, paddingTop: 18, borderTop: `1px solid ${T.hairline}` }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
          <div style={{ fontSize: 10, letterSpacing: 1.4, textTransform: 'uppercase', color: T.terra, fontWeight: 700 }}>Curadoria do clube · a aprovar</div>
          <button onClick={load} style={{ background: 'transparent', border: 0, color: T.terra, fontFamily: T.sans, fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>↻ atualizar</button>
        </div>
        <div style={{ fontSize: 12, color: T.brown, fontFamily: T.serif, lineHeight: 1.45, marginBottom: 10 }}>
          Conteúdo novo (Radar, Curadoria, Para guardar, Ecos) proposto pela rotina. <strong>Validar</strong> publica para todos; <strong>Descartar</strong> remove.
        </div>
        {curPending.length === 0 ? (
          <div style={{ fontSize: 12, color: T.muted, fontFamily: T.serif, fontStyle: 'italic' }}>Nada para aprovar agora. Itens novos da rotina aparecem aqui.</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {curPending.map((it) => (
              <div key={it.id} style={{ display: 'flex', alignItems: 'flex-start', gap: 8, background: T.cream, border: `1px solid ${T.hairline}`, borderRadius: 10, padding: '10px 12px' }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 9, letterSpacing: 1, textTransform: 'uppercase', color: T.terra, fontWeight: 700, marginBottom: 3 }}>{CUR_BLOCKS[it.block] || it.block}</div>
                  <div style={{ fontSize: 12.5, color: T.ink, fontFamily: T.serif, lineHeight: 1.4, overflowWrap: 'anywhere' }}>{curPreview(it)}</div>
                </div>
                <button onClick={() => validarCur(it.id)} style={{ padding: '6px 12px', borderRadius: 8, border: 0, background: T.olive, color: T.cream, fontSize: 12, fontWeight: 600, cursor: 'pointer', flexShrink: 0 }}>Validar</button>
                <button onClick={() => descartarCur(it.id)} style={{ padding: '6px 10px', borderRadius: 8, border: `1px solid ${T.hairline}`, background: 'transparent', color: T.brown, fontSize: 12, cursor: 'pointer', flexShrink: 0 }}>Descartar</button>
              </div>
            ))}
          </div>
        )}

        {/* gerir o que já está publicado — remover sem SQL */}
        <button onClick={togglePub} style={{ marginTop: 12, background: 'transparent', border: 0, color: T.terra, fontFamily: T.sans, fontSize: 12, fontWeight: 600, cursor: 'pointer', padding: 0 }}>
          {curPub === null ? '⚙ Gerenciar o que já está publicado' : '▾ Publicados (' + curPub.length + ') — toque fora pra fechar'}
        </button>
        {curPub !== null && (
          <div style={{ marginTop: 8 }}>
            <div style={{ fontSize: 11.5, color: T.brown, fontFamily: T.serif, lineHeight: 1.4, marginBottom: 8 }}>
              O que está no ar agora. <strong>Remover</strong> tira de vez (some da home no próximo carregamento do app).
            </div>
            {curPub.length === 0 ? (
              <div style={{ fontSize: 12, color: T.muted, fontFamily: T.serif, fontStyle: 'italic' }}>Nada publicado pela rotina ainda.</div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 320, overflowY: 'auto' }}>
                {curPub.map((it) => (
                  <div key={it.id} style={{ display: 'flex', alignItems: 'flex-start', gap: 8, background: T.bone, border: `1px solid ${T.hairlineSoft}`, borderRadius: 9, padding: '8px 10px' }}>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 8.5, letterSpacing: 1, textTransform: 'uppercase', color: T.muted, fontWeight: 700, marginBottom: 2 }}>{CUR_BLOCKS[it.block] || it.block}</div>
                      <div style={{ fontSize: 12, color: T.ink, fontFamily: T.serif, lineHeight: 1.35, overflowWrap: 'anywhere' }}>{curPreview(it)}</div>
                    </div>
                    {pubConfirm === it.id ? (
                      <div style={{ display: 'flex', gap: 4, flexShrink: 0 }}>
                        <button onClick={() => removerPub(it.id)} style={{ padding: '5px 9px', borderRadius: 7, border: 0, background: T.terra, color: T.cream, fontSize: 11, fontWeight: 600, cursor: 'pointer' }}>Confirmar</button>
                        <button onClick={() => setPubConfirm(null)} style={{ padding: '5px 8px', borderRadius: 7, border: `1px solid ${T.hairline}`, background: 'transparent', color: T.brown, fontSize: 11, cursor: 'pointer' }}>Não</button>
                      </div>
                    ) : (
                      <button onClick={() => setPubConfirm(it.id)} style={{ padding: '5px 10px', borderRadius: 7, border: `1px solid ${T.hairline}`, background: 'transparent', color: T.brown, fontSize: 11, cursor: 'pointer', flexShrink: 0 }}>Remover</button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// LEITURAS DO CLUBE — o calendário do clube (data.jsx CLUBES + os ajustes dela)
// vive aqui, nos Círculos: leitura de clube é leitura com gente. A Home só guarda
// uma linha de aviso quando a meta está perto. Só aparece para quem tem livro do
// clube na biblioteca. Mostra o livro EM CURSO e o PRÓXIMO (que já tem data), e
// deixa corrigir datas e metas quando o clube muda o calendário.
// ─────────────────────────────────────────────────────────────
const _fmtDiaMes = (iso) => { const m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? `${parseInt(m[3], 10)}/${m[2]}` : (iso || ''); };
const _diasAte = (iso) => (iso ? Math.round((new Date(String(iso) + 'T00:00:00') - new Date(new Date().toDateString())) / 86400000) : null);
const _quandoTxt = (d) => (d == null || isNaN(d) ? '' : (d === 0 ? 'é hoje' : (d === 1 ? 'amanhã' : (d < 0 ? 'já passou' : `faltam ${d} dias`))));
const _clubeLido = (bk) => !!(bk && (bk.status === 'read' || (!bk.status && bk.mark === 'read')));

// editor das datas e metas de UM livro — serve tanto ao clube pronto (grava nos
// ajustes) quanto ao desafio dela (grava dentro da própria lista).
function ClubeLivroEditor({ livro, onSalvar, onRestaurar, onFechar }) {
  const [abre, setAbre] = React.useState(livro.abre || '');
  const [fim, setFim] = React.useState(livro.fim || '');
  const [metas, setMetas] = React.useState((livro.metas || []).map((m) => ({ data: m.data || '', meta: m.meta || '', page: m.page || '' })));
  const [erro, setErro] = React.useState(null);

  const inp = { padding: '6px 8px', border: `1px solid ${T.hairline}`, borderRadius: 8, background: T.bone, color: T.ink, fontFamily: T.sans, fontSize: 12 };
  const btnSalvar = { background: T.terra, color: T.cream, border: 0, borderRadius: 8, padding: '8px 16px', fontSize: 12, fontWeight: 600, cursor: 'pointer' };
  const btnGhost = { background: 'transparent', color: T.brown, border: `1px solid ${T.hairline}`, borderRadius: 8, padding: '8px 14px', fontSize: 12, cursor: 'pointer' };

  const mudarMeta = (i, campo, v) => setMetas((ms) => ms.map((m, j) => (j === i ? { ...m, [campo]: v } : m)));
  const salvar = () => {
    if ((abre && !fim) || (!abre && fim)) { setErro('Ponha as duas datas — ou deixe as duas em branco.'); return; }
    if (abre && fim && fim < abre) { setErro('O fim não pode vir antes da abertura.'); return; }
    const ms = metas
      .filter((m) => m.data && String(m.meta || '').trim())
      .map((m) => { const o = { data: m.data, meta: String(m.meta).trim() }; const p = parseInt(m.page, 10); if (p > 0) o.page = p; return o; })
      .sort((x, y) => x.data.localeCompare(y.data));
    onSalvar({ abre, fim, metas: ms });
    onFechar();
  };

  return (
    <div style={{ marginTop: 10, background: T.bone, border: `1px solid ${T.hairline}`, borderRadius: 10, padding: '12px 12px 10px' }}>
      <div style={{ fontSize: 10, letterSpacing: 1, textTransform: 'uppercase', color: T.muted, fontWeight: 700, marginBottom: 8 }}>
        Datas e metas — {livro.title}
      </div>
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', fontSize: 11.5, color: T.brown, fontFamily: T.sans }}>
        <label style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>abre em
          <input type="date" value={abre} onChange={(e) => setAbre(e.target.value)} style={inp}/>
        </label>
        <label style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>termina em
          <input type="date" value={fim} onChange={(e) => setFim(e.target.value)} style={inp}/>
        </label>
      </div>

      <div style={{ fontSize: 10, letterSpacing: 1, textTransform: 'uppercase', color: T.muted, fontWeight: 700, margin: '12px 0 6px' }}>Metas</div>
      {metas.length === 0 && <div style={{ fontSize: 11.5, color: T.muted, fontFamily: T.serif, fontStyle: 'italic', marginBottom: 6 }}>Nenhuma meta — acrescente abaixo.</div>}
      {metas.map((m, i) => (
        <div key={i} style={{ border: `1px dashed ${T.hairline}`, borderRadius: 8, padding: 8, marginBottom: 6 }}>
          <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
            <input type="date" value={m.data} onChange={(e) => mudarMeta(i, 'data', e.target.value)} style={{ ...inp, flex: 1, minWidth: 0 }}/>
            <button onClick={() => setMetas((ms) => ms.filter((_, j) => j !== i))} title="remover esta meta" style={{ background: 'transparent', border: 0, color: T.muted, fontSize: 16, cursor: 'pointer', padding: '0 4px', lineHeight: 1 }}>×</button>
          </div>
          <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
            <input value={m.meta} onChange={(e) => mudarMeta(i, 'meta', e.target.value)} placeholder="até o capítulo…" style={{ ...inp, flex: 1, minWidth: 0 }}/>
            <input value={m.page} onChange={(e) => mudarMeta(i, 'page', e.target.value)} inputMode="numeric" placeholder="pág" title="página (opcional) — é o que deixa o app preencher a Meta da semana no plano" style={{ ...inp, width: 54, textAlign: 'center' }}/>
          </div>
        </div>
      ))}
      <button onClick={() => setMetas((ms) => [...ms, { data: '', meta: '', page: '' }])} style={{ ...btnGhost, borderStyle: 'dashed', marginTop: 2 }}>+ acrescentar meta</button>

      {erro && <div style={{ marginTop: 10, padding: '8px 10px', background: '#F4D9D0', borderRadius: 8, fontSize: 11.5, color: '#8E3E2A' }}>{erro}</div>}
      <div style={{ display: 'flex', gap: 8, marginTop: 12, flexWrap: 'wrap', alignItems: 'center' }}>
        <button onClick={salvar} style={btnSalvar}>Salvar</button>
        <button onClick={onFechar} style={btnGhost}>Cancelar</button>
        {livro.ajustado && onRestaurar && <button onClick={() => { onRestaurar(); onFechar(); }} style={{ background: 'transparent', border: 0, padding: '8px 4px', color: T.muted, fontSize: 11.5, cursor: 'pointer', textDecoration: 'underline' }}>voltar ao calendário do clube</button>}
      </div>
    </div>
  );
}

// criar/editar um DESAFIO dela: nome, tema e a lista de livros que conversam entre si
function SerieEditor({ serie, onFechar }) {
  const ch = serie || null;
  const [nome, setNome] = React.useState(ch ? ch.nome : '');
  const [tema, setTema] = React.useState(ch ? ch.tema : '');
  const [livros, setLivros] = React.useState(ch ? (ch.livros || []).slice() : []);
  const [busca, setBusca] = React.useState('');
  const [manual, setManual] = React.useState(false);
  const [mt, setMt] = React.useState('');
  const [ma, setMa] = React.useState('');
  const [erro, setErro] = React.useState(null);

  const inp = { width: '100%', padding: '8px 10px', border: `1px solid ${T.hairline}`, borderRadius: 8, background: T.bone, color: T.ink, fontFamily: T.sans, fontSize: 13, outline: 'none' };
  const btnSalvar = { background: T.terra, color: T.cream, border: 0, borderRadius: 8, padding: '9px 18px', fontSize: 12.5, fontWeight: 600, cursor: 'pointer' };
  const btnGhost = { background: 'transparent', color: T.brown, border: `1px solid ${T.hairline}`, borderRadius: 8, padding: '9px 14px', fontSize: 12.5, cursor: 'pointer' };

  const jaTem = (t) => livros.some((l) => buscaNorm(l.title) === buscaNorm(t));
  const achados = busca.trim().length >= 2
    ? (window.BOOKS || []).filter((b) => b && !b.deleted && (buscaNorm(b.title).includes(buscaNorm(busca)) || buscaNorm(b.author || '').includes(buscaNorm(busca)))).filter((b) => !jaTem(b.title)).slice(0, 6)
    : [];
  const addDoAcervo = (b) => { setLivros((ls) => [...ls, { title: b.title, author: b.author || '', bookId: b.id }]); setBusca(''); };
  const addManual = () => { if (!mt.trim()) return; setLivros((ls) => [...ls, { title: mt.trim(), author: ma.trim() }]); setMt(''); setMa(''); };
  const mover = (i, d) => setLivros((ls) => { const n = ls.slice(); const j = i + d; if (j < 0 || j >= n.length) return ls; const t = n[i]; n[i] = n[j]; n[j] = t; return n; });

  const salvar = () => {
    if (!nome.trim()) { setErro('Dê um nome ao desafio.'); return; }
    if (!livros.length) { setErro('Acrescente ao menos um livro.'); return; }
    if (typeof MG === 'undefined') return;
    if (ch) MG.updateChallenge(ch.chId, { title: nome.trim(), theme: tema.trim(), livros });
    else MG.addChallenge({ type: 'series', title: nome.trim(), theme: tema.trim(), livros, period: 'open' });
    onFechar();
  };
  const apagar = () => {
    if (!ch || !window.confirm('Apagar este desafio? Os livros continuam na sua biblioteca.')) return;
    MG.removeChallenge(ch.chId); onFechar();
  };

  return (
    <div style={{ background: T.cream, border: `1px solid ${T.terra}`, borderRadius: 14, padding: '16px 18px', marginBottom: 12 }}>
      <div style={{ fontSize: 10, letterSpacing: 1.4, textTransform: 'uppercase', color: T.terra, fontWeight: 700, marginBottom: 10 }}>
        {ch ? 'Editar o desafio' : 'Novo desafio — uma lista de livros que conversam'}
      </div>
      <input value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Nome (ex.: Os épicos, de Homero a Dante)" autoFocus style={{ ...inp, marginBottom: 8 }}/>
      <input value={tema} onChange={(e) => setTema(e.target.value)} placeholder="O fio que os liga (ex.: epopeia e tragédia)" style={{ ...inp, marginBottom: 12 }}/>

      <div style={{ fontSize: 10, letterSpacing: 1, textTransform: 'uppercase', color: T.muted, fontWeight: 700, marginBottom: 6 }}>
        Os livros {livros.length ? `· ${livros.length}` : ''}
      </div>
      {livros.length === 0 && <div style={{ fontSize: 12, color: T.muted, fontFamily: T.serif, fontStyle: 'italic', marginBottom: 8 }}>Nenhum ainda — busque no seu acervo abaixo ou acrescente à mão.</div>}
      {livros.map((l, i) => (
        <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '7px 0', borderTop: `1px solid ${T.hairline}` }}>
          <span style={{ fontFamily: T.mono, fontSize: 11, color: T.muted, width: 16, flexShrink: 0 }}>{i + 1}</span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontFamily: T.serif, fontSize: 14, color: T.ink, lineHeight: 1.2, overflowWrap: 'anywhere' }}>{l.title}</div>
            <div style={{ fontSize: 11, color: T.muted, fontFamily: T.serif, fontStyle: 'italic' }}>{l.author || 'sem autor'}{l.bookId ? ' · do seu acervo' : ''}</div>
          </div>
          <button onClick={() => mover(i, -1)} title="subir" style={{ background: 'transparent', border: 0, color: T.muted, fontSize: 13, cursor: 'pointer', padding: '0 2px' }}>↑</button>
          <button onClick={() => mover(i, 1)} title="descer" style={{ background: 'transparent', border: 0, color: T.muted, fontSize: 13, cursor: 'pointer', padding: '0 2px' }}>↓</button>
          <button onClick={() => setLivros((ls) => ls.filter((_, j) => j !== i))} title="tirar da lista" style={{ background: 'transparent', border: 0, color: T.muted, fontSize: 16, lineHeight: 1, cursor: 'pointer', padding: '0 2px' }}>×</button>
        </div>
      ))}

      <div style={{ marginTop: 12 }}>
        <input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="buscar no meu acervo…" style={inp}/>
        {achados.map((b) => (
          <button key={b.id} onClick={() => addDoAcervo(b)} style={{ width: '100%', textAlign: 'left', background: T.bone, border: `1px solid ${T.hairline}`, borderRadius: 8, padding: '8px 10px', marginTop: 6, cursor: 'pointer' }}>
            <div style={{ fontFamily: T.serif, fontSize: 13.5, color: T.ink }}>{b.title}</div>
            <div style={{ fontSize: 11, color: T.muted, fontFamily: T.serif, fontStyle: 'italic' }}>{b.author || 'sem autor'}</div>
          </button>
        ))}
        {busca.trim().length >= 2 && achados.length === 0 && (
          <div style={{ fontSize: 11.5, color: T.muted, fontFamily: T.serif, fontStyle: 'italic', marginTop: 6 }}>Nada no acervo com esse nome — acrescente à mão.</div>
        )}
      </div>

      {manual ? (
        <div style={{ marginTop: 10, background: T.bone, border: `1px solid ${T.hairline}`, borderRadius: 10, padding: 10 }}>
          <input value={mt} onChange={(e) => setMt(e.target.value)} placeholder="título" style={{ ...inp, marginBottom: 6 }}/>
          <input value={ma} onChange={(e) => setMa(e.target.value)} placeholder="autor" onKeyDown={(e) => e.key === 'Enter' && addManual()} style={{ ...inp, marginBottom: 8 }}/>
          <div style={{ display: 'flex', gap: 8 }}>
            <button onClick={addManual} style={btnSalvar}>Acrescentar</button>
            <button onClick={() => setManual(false)} style={btnGhost}>fechar</button>
          </div>
        </div>
      ) : (
        <button onClick={() => setManual(true)} style={{ ...btnGhost, borderStyle: 'dashed', width: '100%', marginTop: 8 }}>+ acrescentar um livro à mão</button>
      )}

      {erro && <div style={{ marginTop: 10, padding: '8px 10px', background: '#F4D9D0', borderRadius: 8, fontSize: 11.5, color: '#8E3E2A' }}>{erro}</div>}
      <div style={{ display: 'flex', gap: 8, marginTop: 14, flexWrap: 'wrap', alignItems: 'center' }}>
        <button onClick={salvar} style={btnSalvar}>{ch ? 'Salvar' : 'Criar o desafio'}</button>
        <button onClick={onFechar} style={btnGhost}>Cancelar</button>
        {ch && <button onClick={apagar} style={{ background: 'transparent', border: 0, padding: '9px 4px', color: T.muted, fontSize: 11.5, cursor: 'pointer', textDecoration: 'underline' }}>apagar este desafio</button>}
      </div>
      <div style={{ fontSize: 11, color: T.muted, fontFamily: T.serif, fontStyle: 'italic', marginTop: 10, lineHeight: 1.45 }}>
        Datas e metas de cada livro entram depois, no cartão — e são opcionais.
      </div>
    </div>
  );
}

// DISPONIBILIZAR um desafio seu para o círculo — é o gesto que o faz virar clube:
// cria um círculo com o nome do desafio, publica a LISTA CURADA com os seus livros
// (cada membro marca o que leu) e deixa o círculo aberto para quem quiser entrar.
function DisponibilizarDesafio({ c }) {
  const [busy, setBusy] = React.useState(false);
  const [msg, setMsg] = React.useState(null);
  const shared = c.clube.compartilhado
    ? { id: c.clube.sharedGroupId, name: c.clube.sharedGroupName, invite_code: c.clube.sharedGroupCode }
    : null;

  const disponibilizar = async () => {
    const cloud = (typeof window !== 'undefined') ? window.MGCloud : null;
    setMsg(null);
    if (!cloud || !cloud.available) { setMsg('A nuvem não está disponível agora.'); return; }
    const user = await cloud.currentUser();
    if (!user) { setMsg('Entre na sua conta (Biblioteca → Sincronização) para disponibilizar.'); return; }
    setBusy(true);
    const nome = c.clube.nome || 'Círculo de leitura';
    const cg = await cloud.groups.create(nome);
    if (!cg || cg.error || !cg.data || !cg.data.id) { setBusy(false); setMsg('Não consegui criar o círculo agora. Tente de novo.'); return; }
    const grupo = cg.data;
    const r = await cloud.groups.createChallenge(grupo.id, {
      title: nome, kind: 'list', type: 'count',
      description: c.clube.tema || null, target: (c.clube.livros || []).length,
    });
    const chId = (r && r.data && r.data.id) || null;
    if (chId) {
      const ls = c.clube.livros || [];
      for (let i = 0; i < ls.length; i++) {
        try { await cloud.groups.addChallengeBook(chId, { title: ls[i].title, author: ls[i].author || '', position: i }); } catch (e) { /* segue */ }
      }
    } else if (r && r.error) {
      setMsg('Círculo criado, mas a lista não entrou: ' + (r.error.message || 'erro'));
    }
    try { await cloud.groups.setOpen(grupo.id, true); } catch (e) { /* ok */ }
    let full = grupo;
    try { const all = await cloud.groups.list(); const f = (all || []).find((g) => g.id === grupo.id); if (f) full = f; } catch (e) { /* ok */ }
    if (typeof MG !== 'undefined') MG.updateChallenge(c.clube.chId, {
      sharedGroupId: full.id, sharedGroupName: full.name,
      sharedGroupCode: full.invite_code || null, sharedChallengeId: chId,
    });
    setBusy(false);
  };

  const abrir = async () => {
    if (!shared || typeof window.__openGrupo !== 'function') return;
    let g = shared;
    const cloud = window.MGCloud;
    try { const all = await cloud.groups.list(); const f = (all || []).find((x) => x.id === shared.id); if (f) g = f; } catch (e) { /* ok */ }
    window.__openGrupo(g);
  };

  return (
    <div style={{ marginTop: 14, paddingTop: 12, borderTop: `1px solid ${T.hairline}` }}>
      {shared ? (
        <>
          <div style={{ fontSize: 11.5, color: T.brown, fontFamily: T.serif, lineHeight: 1.45, marginBottom: 8 }}>
            ✦ Disponibilizado: virou o círculo <strong>{shared.name}</strong>. Quem entrar marca o que já leu.
          </div>
          <button onClick={abrir} style={{ padding: '8px 14px', borderRadius: 8, border: `1px solid ${T.hairline}`, background: 'transparent', color: T.ink, fontFamily: T.sans, fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>Abrir o círculo →</button>
        </>
      ) : (
        <>
          <div style={{ fontSize: 11.5, color: T.brown, fontFamily: T.serif, lineHeight: 1.45, marginBottom: 8 }}>
            Cria um círculo com este nome e leva a lista inteira para lá — cada um marca o que leu. O desafio continua seu.
          </div>
          <button onClick={disponibilizar} disabled={busy} style={{ padding: '9px 16px', borderRadius: 8, border: 0, background: T.olive, color: T.cream, fontFamily: T.sans, fontSize: 12, fontWeight: 600, cursor: busy ? 'wait' : 'pointer', opacity: busy ? 0.6 : 1 }}>
            {busy ? 'Criando o círculo…' : 'Disponibilizar para o círculo'}
          </button>
        </>
      )}
      {msg && <div style={{ marginTop: 8, padding: '8px 10px', background: '#F6EFE0', border: `1px solid ${T.hairline}`, borderRadius: 8, fontSize: 11.5, color: T.brown, fontFamily: T.serif }}>{msg}</div>}
    </div>
  );
}

// um livro do percurso: em curso (completo) ou a seguir (enxuto)
function ClubeLivroBloco({ livro, meta, book, emCurso, editando, onEditar, onSalvarDatas, onRestaurarDatas }) {
  const bk = book;
  const cur = (bk && bk.currentPage) || 0;
  const tot = (bk && bk.pages) || 0;
  const naEstante = !!(bk && bk.status);
  const lido = _clubeLido(bk);
  const temJanela = !!(livro.abre && livro.fim);
  const diasFim = _diasAte(livro.fim);
  const diasAbre = _diasAte(livro.abre);
  const diasMeta = meta ? _diasAte(meta.data) : null;
  const ritmo = (tot && cur < tot && diasFim > 0) ? Math.ceil((tot - cur) / diasFim) : null;
  const metaJa = !!(bk && livro.fim && bk.goalFinishBy === livro.fim);
  const wgJa = !!(bk && bk.weekGoal && meta && meta.page && bk.weekGoal.page === meta.page);
  const btn = { padding: '7px 12px', borderRadius: 8, border: `1px solid ${T.terra}`, background: 'transparent', color: T.terra, fontFamily: T.sans, fontSize: 11.5, fontWeight: 600, cursor: 'pointer' };
  const ok = { fontSize: 11.5, color: T.olive, fontFamily: T.sans, fontWeight: 600, padding: '7px 0' };
  const eyebrow = emCurso
    ? 'Lendo agora'
    : (livro.abre ? `A seguir · abre ${_fmtDiaMes(livro.abre)}${diasAbre >= 0 ? ` · ${_quandoTxt(diasAbre)}` : ''}` : 'A seguir');

  return (
    <div style={emCurso ? null : { marginTop: 14, paddingTop: 14, borderTop: `1px solid ${T.hairline}` }}>
      <div style={{ fontSize: 9.5, letterSpacing: 1.4, textTransform: 'uppercase', color: emCurso ? T.terra : T.muted, fontWeight: 700 }}>
        {eyebrow}{livro.extra ? ' · extra' : ''}
      </div>
      <div onClick={() => { if (bk && typeof window.__openBook === 'function') window.__openBook(bk); }} style={{ fontFamily: T.serif, fontSize: emCurso ? 19 : 17, lineHeight: 1.15, fontWeight: 500, letterSpacing: -0.3, marginTop: 3, color: T.ink, cursor: bk ? 'pointer' : 'default' }}>{livro.title}</div>
      <div style={{ fontFamily: T.serif, fontStyle: 'italic', fontSize: 12.5, color: T.brown, marginTop: 2 }}>
        {livro.author}{temJanela ? ` · de ${_fmtDiaMes(livro.abre)} a ${_fmtDiaMes(livro.fim)}` : ''}{livro.ajustado ? ' · ajustado por você' : ''}
      </div>

      {meta && (
        <div style={{ marginTop: 10, padding: '8px 10px', background: emCurso ? 'rgba(176,83,58,0.07)' : T.bone, borderRadius: 8 }}>
          <div style={{ fontSize: 10, letterSpacing: 1, textTransform: 'uppercase', color: emCurso ? T.terra : T.brown, fontWeight: 700 }}>
            {meta.abertura ? 'Abertura' : (emCurso ? 'Meta da semana' : 'Primeira meta')} · {_fmtDiaMes(meta.data)}{diasMeta != null ? ` · ${_quandoTxt(diasMeta)}` : ''}
          </div>
          <div style={{ fontFamily: T.serif, fontSize: emCurso ? 15 : 14, color: T.ink, marginTop: 2 }}>{meta.meta}</div>
        </div>
      )}

      {!emCurso && (livro.metas || []).length > 1 && (
        <details style={{ marginTop: 8 }}>
          <summary style={{ fontSize: 11.5, color: T.terra, cursor: 'pointer', fontFamily: T.sans, fontWeight: 600 }}>as {livro.metas.length} metas deste livro</summary>
          <div style={{ marginTop: 6 }}>
            {livro.metas.map((m, i) => (
              <div key={i} style={{ fontSize: 11.5, color: T.brown, fontFamily: T.sans, padding: '3px 0' }}>
                <span style={{ color: T.muted }}>{_fmtDiaMes(m.data)}</span> · {m.meta}
              </div>
            ))}
          </div>
        </details>
      )}

      {emCurso && (
        <>
          <div style={{ fontSize: 12, color: T.brown, marginTop: 10, fontFamily: T.sans, lineHeight: 1.5 }}>
            {!bk ? 'Ainda não está na sua biblioteca.'
              : lido ? '✓ Você já leu este.'
              : !naEstante ? 'Está no seu acervo, adormecido.'
              : tot ? <>Você está na <strong>pág {cur}</strong> de {tot}{ritmo ? <> · ~<strong style={{ color: T.terra }}>{ritmo} pág/dia</strong> até {_fmtDiaMes(livro.fim)}</> : null}</>
              : 'Na sua estante — sem total de páginas (ponha em Editar livro para eu calcular o ritmo).'}
          </div>
          <div style={{ display: 'flex', gap: 8, marginTop: 10, flexWrap: 'wrap', alignItems: 'center' }}>
            {bk && !naEstante && <button onClick={() => { if (typeof window.__tirarPoeira === 'function') window.__tirarPoeira(bk); }} style={btn}>Despertar para a estante</button>}
            {bk && naEstante && !lido && livro.fim && !metaJa && <button onClick={() => { if (typeof MG !== 'undefined') MG.updateBook(bk.id, { goalFinishBy: livro.fim }); }} style={btn}>Meta no plano: terminar até {_fmtDiaMes(livro.fim)}</button>}
            {bk && naEstante && !lido && livro.fim && metaJa && <span style={ok}>✓ Meta do plano: até {_fmtDiaMes(livro.fim)}</span>}
            {bk && naEstante && !lido && meta && meta.page && !wgJa && meta.page > cur && <button onClick={() => { if (typeof MG !== 'undefined') MG.updateBook(bk.id, { weekGoal: { from: cur, page: meta.page, until: meta.data } }); }} style={btn}>Meta da semana: pág {meta.page}</button>}
            {bk && naEstante && !lido && wgJa && <span style={ok}>✓ Meta da semana: pág {meta.page}</span>}
          </div>
        </>
      )}

      {!editando && (
        <button onClick={onEditar} style={{ background: 'transparent', border: 0, padding: '8px 0 0', color: T.muted, fontSize: 11.5, cursor: 'pointer', textDecoration: 'underline', fontFamily: T.sans }}>
          {temJanela ? '✎ ajustar datas e metas' : '✎ pôr datas e metas'}
        </button>
      )}
      {editando && <ClubeLivroEditor livro={livro} onSalvar={onSalvarDatas} onRestaurar={onRestaurarDatas} onFechar={onEditar}/>}
    </div>
  );
}

// DESAFIOS E CLUBES — a mesma coisa em dois estados: a lista de livros que você
// montou (desafio seu) e a que veio pronta de um clube. Vira clube quando há gente
// lendo junto. Os clubes prontos ficam em data.jsx; os seus, no seu estado.
function ListasDeLeitura({ apenas = 'todas' }) {
  const [editando, setEditando] = React.useState(null); // `${id}|${título}`
  const [verTudo, setVerTudo] = React.useState(null);
  const [editSerie, setEditSerie] = React.useState(null); // null | 'nova' | id da série
  const todasAsListas = (!window.__demoShelf && typeof window.clubeAgora === 'function') ? window.clubeAgora() : [];
  const lista = apenas === 'clubes' ? todasAsListas.filter((c) => !c.minha || c.compartilhado)
              : apenas === 'minhas' ? todasAsListas.filter((c) => c.minha)
              : todasAsListas;
  const souCirculos = apenas === 'clubes';
  if (window.__demoShelf) return null;
  if (souCirculos && !lista.length) return null;
  const chave = (cid, t) => cid + '|' + t;
  const alterna = (k) => setEditando((cur) => (cur === k ? null : k));

  // onde cada edição de datas vai parar: nos ajustes (clube pronto) ou dentro da lista (desafio seu)
  const salvarDatas = (c, titulo) => (aj) => {
    if (typeof MG === 'undefined') return;
    if (c.minha) {
      const ch = (MG.getChallenges() || []).find((x) => x.id === c.clube.chId);
      if (!ch) return;
      const livros = (ch.livros || []).map((l) => (l.title === titulo ? { ...l, abre: aj.abre || '', fim: aj.fim || '', metas: aj.metas || [] } : l));
      MG.updateChallenge(c.clube.chId, { livros });
    } else {
      MG.setClubeAjuste(c.clube.id, titulo, aj);
    }
  };
  const restaurarDatas = (c, titulo) => (c.minha ? null : () => MG.setClubeAjuste(c.clube.id, titulo, null));

  const btnNovo = { width: '100%', padding: '12px 0', background: 'transparent', color: T.ink, border: `1px dashed ${T.hairline}`, borderRadius: 12, fontFamily: T.sans, fontSize: 12.5, fontWeight: 600, cursor: 'pointer' };

  return (
    <div style={{ padding: '18px 24px 0' }}>
      <div style={{ fontSize: 10, letterSpacing: 1.6, textTransform: 'uppercase', color: T.muted, fontWeight: 600, marginBottom: 4 }}>
        {souCirculos ? 'Clubes' : 'Seus desafios'}
      </div>
      <div style={{ fontSize: 12, color: T.brown, fontFamily: T.serif, fontStyle: 'italic', marginBottom: 12, lineHeight: 1.45 }}>
        {souCirculos
          ? 'Listas que você lê com gente — os calendários dos círculos de que participa.'
          : 'Livros que conversam entre si, lidos em série. O desafio é seu; quando alguém lê junto, ele vira círculo e aparece nos Círculos.'}
      </div>

      {lista.map((c) => {
        const prox = c.proximo;
        const metaProx = prox ? ((prox.metas || [])[0] || null) : null;
        const todos = (c.clube.livros || []);
        const atualTitulo = c.livro.title;
        const cid = c.clube.id;
        if (editSerie === cid) {
          return <SerieEditor key={cid} serie={c.clube} onFechar={() => setEditSerie(null)}/>;
        }
        return (
          <div key={cid} style={{ background: T.cream, border: `1px solid ${T.hairline}`, borderRadius: 14, padding: '16px 18px', marginBottom: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'baseline' }}>
              <div style={{ fontSize: 10, letterSpacing: 1.4, textTransform: 'uppercase', color: c.minha ? T.olive : T.terra, fontWeight: 600 }}>
                {c.minha ? (souCirculos ? 'Seu desafio · compartilhado' : `${c.total} livros`) : `${c.clube.nome} · ${c.clube.sub}`}
              </div>
              {c.minha && <button onClick={() => setEditSerie(cid)} style={{ background: 'transparent', border: 0, color: T.muted, fontSize: 11.5, cursor: 'pointer', textDecoration: 'underline', whiteSpace: 'nowrap' }}>✎ a lista</button>}
            </div>
            {c.minha && <div style={{ fontFamily: T.serif, fontSize: 17, color: T.ink, marginTop: 2, lineHeight: 1.15 }}>{c.clube.nome}</div>}
            {c.minha && c.clube.tema && <div style={{ fontSize: 12, color: T.brown, fontFamily: T.serif, fontStyle: 'italic', marginTop: 1 }}>{c.clube.tema}</div>}
            <div style={{ fontSize: 11, color: T.muted, fontFamily: T.sans, marginTop: 3, marginBottom: 8 }}>
              {c.lidos} de {c.total} lidos{c.semCalendario ? ' · sem calendário' : ''}
            </div>

            <ClubeLivroBloco livro={c.livro} meta={c.meta} book={c.book} emCurso
              editando={editando === chave(cid, atualTitulo)} onEditar={() => alterna(chave(cid, atualTitulo))}
              onSalvarDatas={salvarDatas(c, atualTitulo)} onRestaurarDatas={restaurarDatas(c, atualTitulo)}/>

            {prox && (
              <ClubeLivroBloco livro={prox} meta={metaProx} book={window.livroDoClubeNoAcervo ? window.livroDoClubeNoAcervo(prox) : null} emCurso={false}
                editando={editando === chave(cid, prox.title)} onEditar={() => alterna(chave(cid, prox.title))}
                onSalvarDatas={salvarDatas(c, prox.title)} onRestaurarDatas={restaurarDatas(c, prox.title)}/>
            )}

            {todos.length > 2 && (
              <div style={{ marginTop: 14, paddingTop: 12, borderTop: `1px solid ${T.hairline}` }}>
                <button onClick={() => setVerTudo((v) => (v === cid ? null : cid))} style={{ background: 'transparent', border: 0, padding: 0, color: T.terra, fontSize: 11.5, fontWeight: 600, cursor: 'pointer', fontFamily: T.sans }}>
                  {verTudo === cid ? 'esconder a lista completa' : `a lista completa · ${todos.length} livros →`}
                </button>
                {verTudo === cid && (
                  <div style={{ marginTop: 10 }}>
                    {todos.map((l) => {
                      const k = chave(cid, l.title);
                      const atual = l.title === atualTitulo;
                      const bkL = window.livroDoClubeNoAcervo ? window.livroDoClubeNoAcervo(l) : null;
                      const lidoL = _clubeLido(bkL);
                      const estado = atual ? 'lendo agora' : (lidoL ? '✓ lido' : (bkL ? (bkL.status ? 'na estante' : 'no acervo') : 'fora da biblioteca'));
                      return (
                        <div key={l.title} style={{ padding: '8px 0', borderBottom: `1px solid ${T.hairline}` }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'baseline' }}>
                            <div style={{ fontFamily: T.serif, fontSize: 14, color: atual ? T.terra : (lidoL ? T.muted : T.ink), lineHeight: 1.2 }}>
                              {l.title}{l.extra ? ' · extra' : ''}
                            </div>
                            <button onClick={() => alterna(k)} style={{ background: 'transparent', border: 0, color: T.muted, fontSize: 11.5, cursor: 'pointer', textDecoration: 'underline', whiteSpace: 'nowrap', fontFamily: T.sans }}>✎ datas</button>
                          </div>
                          <div style={{ fontSize: 11, color: T.muted, fontFamily: T.sans, marginTop: 2 }}>
                            {(l.abre && l.fim) ? `${_fmtDiaMes(l.abre)} — ${_fmtDiaMes(l.fim)} · ` : ''}
                            {(l.metas || []).length ? `${l.metas.length} ${l.metas.length === 1 ? 'meta' : 'metas'} · ` : ''}
                            <span style={{ color: atual ? T.terra : T.muted }}>{estado}</span>
                            {l.ajustado ? ' · ajustado' : ''}
                          </div>
                          {!atual && !lidoL && (
                            <button onClick={() => { if (typeof MG !== 'undefined') MG.setClubeAtual(cid, l.title); }} style={{ background: 'transparent', border: 0, padding: '4px 0 0', color: T.terra, fontSize: 11, cursor: 'pointer', fontFamily: T.sans, fontWeight: 600 }}>
                              é este que estamos lendo →
                            </button>
                          )}
                          {editando === k && <ClubeLivroEditor livro={l} onSalvar={salvarDatas(c, l.title)} onRestaurar={restaurarDatas(c, l.title)} onFechar={() => alterna(k)}/>}
                        </div>
                      );
                    })}
                    {(typeof MG !== 'undefined' && MG.getClubeAtual && MG.getClubeAtual(cid)) && (
                      <button onClick={() => MG.setClubeAtual(cid, null)} style={{ background: 'transparent', border: 0, padding: '10px 0 0', color: T.muted, fontSize: 11, cursor: 'pointer', textDecoration: 'underline', fontFamily: T.sans }}>
                        deixar o app escolher o livro em curso
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}

            {c.minha && !souCirculos && <DisponibilizarDesafio c={c}/>}
            {c.minha && souCirculos && (
              <div style={{ marginTop: 14, paddingTop: 12, borderTop: `1px solid ${T.hairline}`, fontSize: 11.5, color: T.muted, fontFamily: T.serif, fontStyle: 'italic' }}>
                Seu desafio, disponibilizado — a lista está no círculo {c.clube.sharedGroupName || ''}.
              </div>
            )}
          </div>
        );
      })}

      {!souCirculos && (editSerie === 'nova'
        ? <SerieEditor onFechar={() => setEditSerie(null)}/>
        : <button onClick={() => setEditSerie('nova')} style={btnNovo}>+ Criar um desafio — uma lista de livros</button>)}
    </div>
  );
}

function ScreenGruposCloud({ onNav = () => {} }) {
  const cloud = (typeof window !== 'undefined') ? window.MGCloud : null;
  const [user, setUser] = React.useState(undefined);
  const [groups, setGroups] = React.useState([]);
  const [loading, setLoading] = React.useState(true);
  const [pane, setPane] = React.useState(null); // null | 'criar' | 'entrar'
  const [name, setName] = React.useState('');
  const [code, setCode] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [msg, setMsg] = React.useState(null);
  const [memberCounts, setMemberCounts] = React.useState({});
  const [openList, setOpenList] = React.useState([]); // círculos abertos p/ entrar

  const entrarAberto = async (g) => {
    setBusy(true); setMsg(null);
    const { data, error } = await cloud.groups.joinOpenGroup(g.id);
    setBusy(false);
    if (error) { setMsg('Não consegui entrar agora. Tente de novo.'); return; }
    await refresh();
    if (data && window.__openGrupo) window.__openGrupo(data);
  };

  const refresh = async () => {
    if (!cloud || !cloud.available) { setLoading(false); return; }
    const u = await cloud.currentUser();
    setUser(u || null);
    if (u) {
      const gs = await cloud.groups.list();
      setGroups(gs);
      const counts = {};
      for (const g of gs) {
        try { counts[g.id] = (await cloud.groups.members(g.id)).length; } catch { counts[g.id] = null; }
      }
      setMemberCounts(counts);
      // círculos abertos que ainda não sou membro
      try {
        const og = await cloud.groups.openGroups();
        const meus = new Set(gs.map((g) => g.id));
        setOpenList((og || []).filter((g) => !meus.has(g.id)));
      } catch (e) { setOpenList([]); }
    }
    setLoading(false);
  };
  React.useEffect(() => { refresh(); }, []);

  const criar = async () => {
    if (!name.trim()) { setMsg('Dê um nome ao círculo.'); return; }
    setBusy(true); setMsg(null);
    const { data, error } = await cloud.groups.create(name);
    setBusy(false);
    if (error) { setMsg('Erro: ' + error.message); return; }
    setName(''); setPane(null); await refresh();
    if (data && window.__openGrupo) window.__openGrupo(data);
  };
  const entrar = async () => {
    if (!code.trim()) { setMsg('Cole o código do convite.'); return; }
    setBusy(true); setMsg(null);
    // círculos são livres para quem já é aprovado no app — entra direto
    const { data, error } = await cloud.groups.join(code);
    setBusy(false);
    if (error) { setMsg('Código inválido. Confira e tente de novo.'); return; }
    setCode(''); setPane(null); await refresh();
    if (data && window.__openGrupo) window.__openGrupo(data);
  };

  const pendingInvite = (typeof window !== 'undefined') && !!window.__pendingJoin;

  const inputStyle = { flex: 1, padding: '11px 12px', border: `1px solid ${T.hairline}`, borderRadius: 10, background: T.cream, color: T.ink, fontFamily: T.sans, fontSize: 14, outline: 'none' };
  const btnDark = { padding: '11px 16px', borderRadius: 10, border: 0, background: T.ink, color: T.cream, fontFamily: T.sans, fontSize: 13, fontWeight: 600, cursor: 'pointer', opacity: busy ? 0.6 : 1 };
  const btnGhost = { width: '100%', padding: '13px 0', background: 'transparent', color: T.ink, border: `1px dashed ${T.hairline}`, borderRadius: 12, fontFamily: T.sans, fontSize: 13, fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 };

  return (
    <div style={{ width: '100%', height: '100%', background: T.bone, overflow: 'auto', paddingBottom: 120 }}>
      <div style={{ padding: '56px 24px 16px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 6 }}>
          <div style={{ fontSize: 11, letterSpacing: 1.6, textTransform: 'uppercase', color: T.muted, fontWeight: 600 }}>
            Aqui ninguém lê só
          </div>
          <BrandMark size={22}/>
        </div>
        <div style={{ fontFamily: T.serif, fontSize: 30, fontWeight: 400, letterSpacing: -0.6, lineHeight: 1.05 }}>
          Seus <span style={{ fontStyle: 'italic', color: T.terra }}>círculos</span>
        </div>
        <div style={{ fontSize: 13, color: T.brown, marginTop: 8, lineHeight: 1.45, fontFamily: T.serif }}>
          Pequenas rodas de leitura com amigos. Crie uma e convide; ou entre com um código.
        </div>
      </div>

      {(!cloud || !cloud.available) ? (
        <div style={{ padding: '20px 24px', fontFamily: T.serif, fontStyle: 'italic', color: T.muted, fontSize: 13 }}>
          A nuvem não está disponível agora.
        </div>
      ) : loading ? (
        <div style={{ padding: '20px 24px', color: T.muted, fontSize: 13, fontFamily: T.serif, fontStyle: 'italic' }}>Carregando…</div>
      ) : !user ? (
        <div style={{ padding: '8px 24px 0' }}>
          <div style={{ background: T.cream, border: `1px solid ${T.hairline}`, borderRadius: 14, padding: '18px' }}>
            <div style={{ textAlign: 'center', marginBottom: 14 }}>
              <div style={{ marginBottom: 8, opacity: 0.85 }}>{typeof BrandMark !== 'undefined' ? <BrandMark size={32}/> : null}</div>
              <div style={{ fontFamily: T.serif, fontSize: 18, fontWeight: 500, letterSpacing: -0.3, color: T.ink, marginBottom: 6 }}>
                {pendingInvite ? 'Você recebeu um convite para a Marginália' : 'Entre para ler em círculo'}
              </div>
              <div style={{ fontFamily: T.serif, fontSize: 14, color: T.brown, lineHeight: 1.5, maxWidth: 320, margin: '0 auto' }}>
                {pendingInvite
                  ? 'Um clube de leitura íntimo e curado, onde cada livro é uma porta. Entre com seu e-mail para participar — Mariana confirma seu acesso e o seu lugar fica guardado.'
                  : 'Os círculos são rodas de leitura com amigos. Entre com seu e-mail para criar o seu ou participar de um — um código de 6 dígitos chega no e-mail, sem senha.'}
              </div>
            </div>
            {typeof EmailLoginCard !== 'undefined' ? <EmailLoginCard onLoggedIn={(u) => { setUser(u); refresh(); }}/> : null}
          </div>
        </div>
      ) : (
        <>
          <ListasDeLeitura apenas="clubes"/>

          <div style={{ padding: '18px 24px 0', display: 'flex', flexDirection: 'column', gap: 12 }}>
            {groups.length === 0 && (
              <div style={{ padding: '12px 2px', fontFamily: T.serif, fontStyle: 'italic', color: T.muted, fontSize: 14, lineHeight: 1.5 }}>
                Você ainda não tem círculos. Crie o primeiro ou entre com um código de convite.
              </div>
            )}
            {groups.map((g) => (
              <div key={g.id} onClick={() => window.__openGrupo && window.__openGrupo(g)} style={{
                background: T.cream, borderRadius: 14, padding: '16px 18px',
                border: `1px solid ${T.hairline}`, cursor: 'pointer',
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
                  <div style={{ fontFamily: T.serif, fontSize: 18, fontWeight: 500, lineHeight: 1.15 }}>{g.name}</div>
                  {memberCounts[g.id] != null && (
                    <div style={{ fontSize: 11, color: T.terra, fontWeight: 600, whiteSpace: 'nowrap' }}>
                      {memberCounts[g.id]} {memberCounts[g.id] === 1 ? 'membro' : 'membros'}
                    </div>
                  )}
                </div>
                <div style={{ fontSize: 11, color: T.muted, marginTop: 4, fontFamily: T.mono, letterSpacing: 0.3 }}>
                  convite: {g.invite_code}
                </div>
              </div>
            ))}
          </div>

          {/* círculos abertos para entrar (desafios disponibilizados por outras pessoas) */}
          {openList.length > 0 && (
            <div style={{ padding: '22px 24px 0' }}>
              <div style={{ fontSize: 10, letterSpacing: 1.6, textTransform: 'uppercase', color: T.muted, fontWeight: 600, marginBottom: 4 }}>
                Abertos para entrar · {openList.length}
              </div>
              <div style={{ fontSize: 12, color: T.brown, fontFamily: T.serif, fontStyle: 'italic', marginBottom: 12, lineHeight: 1.45 }}>
                Desafios disponibilizados no círculo. Entre e leiam juntos.
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {openList.map((g) => (
                  <div key={g.id} style={{
                    background: T.cream, borderRadius: 14, padding: '14px 16px',
                    border: `1px solid ${T.hairline}`, display: 'flex', alignItems: 'center', gap: 10,
                  }}>
                    <div style={{ width: 34, height: 34, borderRadius: '50%', background: '#E5E5D2', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Icon name="share" size={16} color={T.olive}/></div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontFamily: T.serif, fontSize: 16, fontWeight: 500, lineHeight: 1.15, overflowWrap: 'anywhere' }}>{g.name}</div>
                      <div style={{ fontSize: 10, color: T.muted, fontFamily: T.sans, letterSpacing: 0.3, marginTop: 2 }}>círculo aberto</div>
                    </div>
                    <button onClick={() => entrarAberto(g)} disabled={busy} style={{
                      padding: '8px 16px', borderRadius: 999, border: 0, background: T.olive, color: T.cream,
                      fontFamily: T.sans, fontSize: 13, fontWeight: 600, cursor: busy ? 'wait' : 'pointer', flexShrink: 0, opacity: busy ? 0.6 : 1,
                    }}>Entrar</button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div style={{ padding: '20px 24px 0', display: 'flex', flexDirection: 'column', gap: 10 }}>
            {pane === 'criar' ? (
              <div style={{ display: 'flex', gap: 8 }}>
                <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Nome do círculo (ex.: Maratona Nobel)" onKeyDown={(e) => e.key === 'Enter' && criar()} autoFocus style={inputStyle}/>
                <button onClick={criar} disabled={busy} style={btnDark}>{busy ? '…' : 'Criar'}</button>
              </div>
            ) : pane === 'entrar' ? (
              <div style={{ display: 'flex', gap: 8 }}>
                <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="código do convite" onKeyDown={(e) => e.key === 'Enter' && entrar()} autoFocus style={inputStyle}/>
                <button onClick={entrar} disabled={busy} style={btnDark}>{busy ? '…' : 'Entrar'}</button>
              </div>
            ) : (
              <>
                <button onClick={() => { setPane('criar'); setMsg(null); }} style={btnGhost}><Icon name="plus" size={16}/> Criar um círculo</button>
                <button onClick={() => { setPane('entrar'); setMsg(null); }} style={btnGhost}><Icon name="user" size={16}/> Entrar com um código</button>
              </>
            )}
            {pane && <button onClick={() => { setPane(null); setMsg(null); }} style={{ background: 'transparent', border: 0, color: T.brown, fontFamily: T.sans, fontSize: 11, cursor: 'pointer', textDecoration: 'underline', alignSelf: 'flex-start' }}>cancelar</button>}
            {msg && <div style={{ padding: '10px 12px', background: '#F4D9D0', borderRadius: 10, fontSize: 12, color: '#8E3E2A' }}>{msg}</div>}
          </div>
        </>
      )}
    </div>
  );
}

// Cartão de desafio curado: 'list' (lista da dona, cada um marca ✓) ou 'theme' (cada um lança os seus)
function ChallengeCardCloud({ ch, members, me, labelFor, onChanged }) {
  const cloud = (typeof window !== 'undefined') ? window.MGCloud : null;
  const [books, setBooks] = React.useState([]);
  const [dones, setDones] = React.useState([]);
  const [adding, setAdding] = React.useState(false);
  const [nt, setNt] = React.useState('');
  const [na, setNa] = React.useState('');
  const [ny, setNy] = React.useState('');
  const [nc, setNc] = React.useState('');
  const [busy, setBusy] = React.useState(false);

  const isOwner = !!(me && ch.created_by === me.id);
  const isList = ch.kind === 'list';

  const reload = async () => {
    if (!cloud) return;
    setBooks(await cloud.groups.challengeBooks(ch.id));
    setDones(await cloud.groups.challengeDones(ch.id));
  };
  React.useEffect(() => { reload(); }, [ch.id]);

  const addBook = async () => {
    if (!nt.trim() || !na.trim()) return;
    setBusy(true);
    const r = await cloud.groups.addChallengeBook(ch.id, {
      title: nt.trim(), author: na.trim(),
      year: ny ? parseInt(ny) : null, country: nc.trim() || null, position: books.length,
    });
    setBusy(false);
    if (!r || !r.error) { setNt(''); setNa(''); setNy(''); setNc(''); setAdding(false); await reload(); }
  };
  const removeBook = async (id) => { if (!window.confirm('Remover este livro do desafio?')) return; await cloud.groups.removeChallengeBook(id); await reload(); };
  const toggleDone = async (bookId, done) => { await cloud.groups.toggleBookDone(bookId, done); await reload(); };
  const iDid = (bookId) => !!(me && dones.some((d) => d.book_id === bookId && d.user_id === me.id));

  const perMember = members.map((m) => ({
    id: m.user_id, label: labelFor(m.user_id, m.email),
    n: isList ? dones.filter((d) => d.user_id === m.user_id).length
              : books.filter((b) => b.created_by === m.user_id).length,
  })).filter((p) => p.n > 0).sort((a, b) => b.n - a.n);

  const target = isList ? books.length : (ch.target || 0);
  const myTotal = isList ? (me ? dones.filter((d) => d.user_id === me.id).length : 0)
                         : (me ? books.filter((b) => b.created_by === me.id).length : 0);
  const myPct = target ? Math.min(100, Math.round((myTotal / target) * 100)) : 0;
  const myBooks = isList ? books : books.filter((b) => me && b.created_by === me.id);
  const canAdd = (isList && isOwner) || !isList;

  const ciStyle = { width: '100%', padding: '8px 10px', border: `1px solid ${T.hairline}`, borderRadius: 8, background: T.bone, color: T.ink, fontFamily: T.sans, fontSize: 13, marginBottom: 6, outline: 'none' };

  return (
    <div style={{ background: T.cream, border: `1px solid ${T.hairline}`, borderRadius: 12, padding: '14px 16px', marginBottom: 12 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
        <div>
          <div style={{ fontFamily: T.serif, fontSize: 17, fontWeight: 500, overflowWrap: 'anywhere' }}>{ch.title}</div>
          <div style={{ fontSize: 9, letterSpacing: 1, textTransform: 'uppercase', color: T.olive, fontWeight: 700, marginTop: 2 }}>{isList ? 'Lista curada' : 'Tema aberto'}</div>
        </div>
        {isOwner && <button onClick={() => { if (window.confirm('Apagar este desafio e todos os seus livros?')) cloud.groups.deleteChallenge(ch.id).then(onChanged); }} style={{ background: 'transparent', border: 0, color: T.muted, fontSize: 11, cursor: 'pointer', flexShrink: 0 }}>apagar</button>}
      </div>
      {ch.description && <div style={{ fontSize: 12, color: T.brown, fontFamily: T.serif, fontStyle: 'italic', marginTop: 4, overflowWrap: 'anywhere' }}>{!isList ? 'Critério: ' : ''}{ch.description}</div>}

      <div style={{ display: 'flex', alignItems: 'center', gap: 10, margin: '10px 0' }}>
        <div style={{ fontFamily: T.serif, fontSize: 22, fontWeight: 500, letterSpacing: -0.5 }}>{myTotal}<span style={{ fontSize: 12, color: T.muted }}> / {target || '—'}</span></div>
        <div style={{ flex: 1 }}><LinearProgress pct={myPct} height={5} color={T.terra}/></div>
        <div style={{ fontSize: 11, color: T.muted, fontFamily: T.mono }}>{isList ? 'que li' : 'meus'}</div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', marginBottom: 8 }}>
        {myBooks.length === 0 && (
          <div style={{ fontSize: 12, color: T.muted, fontStyle: 'italic', fontFamily: T.serif, marginBottom: 6 }}>
            {isList ? (isOwner ? 'Adicione os livros da lista abaixo.' : 'Quem criou ainda não lançou os livros.') : 'Você ainda não lançou livros. Adicione os que leu.'}
          </div>
        )}
        {myBooks.map((b) => (
          <div key={b.id} style={{ display: 'flex', alignItems: 'flex-start', gap: 8, padding: '7px 0', borderTop: `1px solid ${T.hairline}` }}>
            {isList && (
              <button onClick={() => toggleDone(b.id, !iDid(b.id))} title="marcar que li" style={{ width: 20, height: 20, borderRadius: 5, flexShrink: 0, cursor: 'pointer', border: `1px solid ${iDid(b.id) ? T.terra : T.hairline}`, background: iDid(b.id) ? T.terra : 'transparent', color: T.cream, fontSize: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', marginTop: 1 }}>{iDid(b.id) ? '✓' : ''}</button>
            )}
            <div style={{ flex: 1 }}>
              <div style={{ fontFamily: T.serif, fontSize: 14, color: T.ink, overflowWrap: 'anywhere' }}>{b.title}</div>
              <div style={{ fontSize: 11, color: T.muted, fontFamily: T.serif }}>{[b.author, b.year, b.country].filter(Boolean).join(' · ')}</div>
            </div>
            {((isList && isOwner) || (!isList && me && b.created_by === me.id)) && (
              <button onClick={() => removeBook(b.id)} title="remover" style={{ background: 'transparent', border: 0, color: T.muted, fontSize: 16, lineHeight: 1, cursor: 'pointer', flexShrink: 0 }}>×</button>
            )}
          </div>
        ))}
      </div>

      {canAdd && (adding ? (
        <div style={{ background: T.bone, border: `1px solid ${T.hairline}`, borderRadius: 10, padding: 10, marginBottom: 4 }}>
          <input value={nt} onChange={(e) => setNt(e.target.value)} placeholder="Título *" autoFocus style={ciStyle}/>
          <input value={na} onChange={(e) => setNa(e.target.value)} placeholder="Autor *" style={ciStyle}/>
          <div style={{ display: 'flex', gap: 6 }}>
            <input value={ny} onChange={(e) => setNy(e.target.value)} placeholder="Ano" inputMode="numeric" style={{ ...ciStyle, width: 90 }}/>
            <input value={nc} onChange={(e) => setNc(e.target.value)} placeholder="País (opcional)" style={ciStyle}/>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 2 }}>
            <button onClick={() => setAdding(false)} style={{ background: 'transparent', border: 0, color: T.brown, fontSize: 12, cursor: 'pointer' }}>cancelar</button>
            <button onClick={addBook} disabled={busy || !nt.trim() || !na.trim()} style={{ padding: '7px 14px', borderRadius: 8, border: 0, background: T.ink, color: T.cream, fontSize: 12, fontWeight: 600, cursor: 'pointer', opacity: (busy || !nt.trim() || !na.trim()) ? 0.5 : 1 }}>{busy ? '…' : 'Adicionar'}</button>
          </div>
        </div>
      ) : (
        <button onClick={() => setAdding(true)} style={{ background: 'transparent', border: `1px dashed ${T.hairline}`, borderRadius: 8, padding: '8px 12px', width: '100%', color: T.terra, fontFamily: T.sans, fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>+ {isList ? 'adicionar livro à lista' : 'adicionar um livro que li'}</button>
      ))}

      {perMember.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 3, marginTop: 10, borderTop: `1px solid ${T.hairline}`, paddingTop: 8 }}>
          <div style={{ fontSize: 9, letterSpacing: 1.2, textTransform: 'uppercase', color: T.muted, fontWeight: 600, marginBottom: 2 }}>Placar</div>
          {perMember.map((p) => (
            <div key={p.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 10, fontSize: 12, color: T.brown }}>
              <span style={{ fontFamily: T.serif, overflowWrap: 'anywhere' }}>{p.label}</span>
              <span style={{ fontFamily: T.mono, flexShrink: 0 }}>{p.n}{target ? ' / ' + target : ''}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function ScreenGrupoDetalheCloud({ grupo, onClose = () => {} }) {
  const cloud = (typeof window !== 'undefined') ? window.MGCloud : null;
  const [members, setMembers] = React.useState([]);
  const [challenges, setChallenges] = React.useState([]);
  const [progressMap, setProgressMap] = React.useState({}); // challengeId -> [rows]
  const [creating, setCreating] = React.useState(false);
  const [cTitle, setCTitle] = React.useState('');
  const [cTarget, setCTarget] = React.useState(6);
  const [cKind, setCKind] = React.useState('list'); // 'list' (lista curada) | 'theme' (tema aberto)
  const [cDesc, setCDesc] = React.useState(''); // critério/descrição do desafio
  const [copied, setCopied] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [posts, setPosts] = React.useState([]);
  const [msgText, setMsgText] = React.useState('');
  const [notePicker, setNotePicker] = React.useState(false);
  const [me, setMe] = React.useState(null);
  const [pending, setPending] = React.useState([]);

  const myReadCount =((typeof window !== 'undefined' && window.BOOKS) || []).filter((b) => b.status === 'read').length;
  const inviteBase = window.location.origin + window.location.pathname.replace(/(index|Marginalia)\.html$/, '');
  const inviteLink = inviteBase + '?join=' + (grupo.invite_code || '');

  const load = async () => {
    if (!cloud || !cloud.available) return;
    const _u = await cloud.currentUser();
    setMe(_u ? { id: _u.id, name: (_u.user_metadata && _u.user_metadata.name) || '' } : null);
    setMembers(await cloud.groups.members(grupo.id));
    setPending(await cloud.groups.pendingRequests(grupo.id));
    setPosts(await cloud.groups.posts(grupo.id));
    const chs = await cloud.groups.challenges(grupo.id);
    setChallenges(chs);
    const pm = {};
    for (const ch of chs) {
      if (ch.kind && ch.kind !== 'count') continue; // desafios curados cuidam do próprio placar
      await cloud.groups.pushProgress(ch.id, myReadCount); // publica minha contribuição
      pm[ch.id] = await cloud.groups.progress(ch.id);
    }
    setProgressMap(pm);
  };
  React.useEffect(() => { load(); }, []);

  const criarDesafio = async () => {
    if (!cTitle.trim()) return;
    setBusy(true);
    const { error } = await cloud.groups.createChallenge(grupo.id, {
      title: cTitle.trim(),
      kind: cKind,
      type: 'count',
      description: cDesc.trim() || null,
      target: cKind === 'theme' ? (parseInt(cTarget) || 6) : 0, // lista curada: meta = nº de livros
    });
    setBusy(false);
    if (!error) { setCTitle(''); setCDesc(''); setCreating(false); await load(); }
  };

  const copiar = () => {
    if (navigator.clipboard) navigator.clipboard.writeText(inviteLink).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2500); });
  };

  const sair = async () => {
    if (!window.confirm('Sair deste círculo?')) return;
    await cloud.groups.leave(grupo.id);
    onClose();
    if (window.__rerender) window.__rerender();
  };

  const publicar = async () => {
    if (!msgText.trim()) return;
    setBusy(true);
    const r = await cloud.groups.post(grupo.id, { kind: 'mensagem', body: msgText.trim() });
    setBusy(false);
    if (!r || !r.error) { setMsgText(''); await load(); }
  };
  const compartilharNota = async (n) => {
    setNotePicker(false); setBusy(true);
    const r = await cloud.groups.post(grupo.id, { kind: 'nota', body: n.text || '', book_title: n.book || null });
    setBusy(false);
    if (!r || !r.error) await load();
  };
  const minhasNotas = ((typeof window !== 'undefined' && window.NOTES) || []).filter((n) => n && n.text);

  // nome de exibição: nunca mostra e-mail cru (privacidade) — usa só a parte antes do @
  const displayName = (v) => {
    const s = (v || '').trim();
    if (!s) return 'Membro';
    return s.includes('@') ? s.split('@')[0] : s;
  };
  // rótulo do membro: meu nome salvo; nome de exibição guardado no servidor; ou parte antes do @
  const labelFor = (userId, raw) => {
    if (me && userId === me.id && me.name) return me.name;
    const mm = members.find((x) => x.user_id === userId);
    if (mm && mm.display_name && mm.display_name.trim()) return mm.display_name;
    return displayName(raw);
  };
  const initials = (v) => {
    const parts = displayName(v).replace(/[^A-Za-zÀ-ÿ ]/g, ' ').trim().split(/\s+/).filter(Boolean);
    const s = parts.length >= 2 ? (parts[0][0] + parts[parts.length - 1][0]) : displayName(v).slice(0, 2);
    return (s || '?').toUpperCase();
  };

  const isOwner = !!(me && members.some((m) => m.user_id === me.id && m.role === 'owner'));
  const aprovar = async (userId) => { setPending((ps) => ps.filter((p) => p.user_id !== userId)); await cloud.groups.approveRequest(grupo.id, userId); await load(); };
  const recusar = async (userId) => { setPending((ps) => ps.filter((p) => p.user_id !== userId)); await cloud.groups.rejectRequest(grupo.id, userId); await load(); };

  return (
    <div onClick={onClose} style={{ position: 'absolute', inset: 0, background: 'rgba(42,38,32,0.5)', display: 'flex', alignItems: 'flex-end', zIndex: 80 }}>
      <div onClick={(e) => e.stopPropagation()} style={{ width: '100%', background: T.bone, borderRadius: '24px 24px 0 0', padding: '14px 22px 32px', maxHeight: '94%', overflow: 'auto', fontFamily: T.sans, color: T.ink }}>
        <div style={{ width: 36, height: 4, background: T.hairline, borderRadius: 4, margin: '0 auto 16px' }}/>

        <div style={{ fontSize: 10, letterSpacing: 1.6, textTransform: 'uppercase', color: T.muted, fontWeight: 600, marginBottom: 4 }}>Círculo de leitura</div>
        <div style={{ fontFamily: T.serif, fontSize: 26, fontWeight: 500, letterSpacing: -0.4, lineHeight: 1.1, marginBottom: 16 }}>{grupo.name}</div>

        {/* convite agora vive na área de administradora (Biblioteca → Sincronização) */}
        {isOwner && (
          <div style={{ fontSize: 11, color: T.muted, fontFamily: T.serif, fontStyle: 'italic', marginBottom: 18, lineHeight: 1.4 }}>
            Para convidar gente, use o link em <strong style={{ color: T.brown }}>Biblioteca → Sincronização → Convidar para o clube</strong> — é onde você aprova e libera o acesso.
          </div>
        )}

        {/* membros */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <div style={{ fontSize: 10, letterSpacing: 1.6, textTransform: 'uppercase', color: T.muted, fontWeight: 600 }}>Membros · {members.length}</div>
          <button onClick={load} style={{ background: 'transparent', border: 0, color: T.terra, fontFamily: T.sans, fontSize: 12, fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4 }}>↻ atualizar</button>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 22 }}>
          {members.map((m) => (
            <div key={m.user_id} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{ width: 30, height: 30, borderRadius: '50%', background: T.ink, color: T.cream, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: T.serif, fontSize: 12, flexShrink: 0 }}>{initials(labelFor(m.user_id, m.email))}</div>
              <div style={{ flex: 1, fontSize: 13, color: T.ink, fontFamily: T.serif, overflowWrap: 'anywhere' }}>{labelFor(m.user_id, m.email)}{me && m.user_id === me.id ? ' (você)' : ''}</div>
              {m.role === 'owner' && <div style={{ fontSize: 9, letterSpacing: 1, textTransform: 'uppercase', color: T.terra, fontWeight: 700 }}>dona</div>}
            </div>
          ))}
        </div>

        {/* pedidos pendentes — só a dona vê e aprova */}
        {isOwner && pending.length > 0 && (
          <div style={{ background: '#F6EFE0', border: `1px solid ${T.hairline}`, borderRadius: 12, padding: '12px 14px', marginBottom: 22 }}>
            <div style={{ fontSize: 10, letterSpacing: 1.4, textTransform: 'uppercase', color: T.terra, fontWeight: 700, marginBottom: 8 }}>Pedidos para entrar · {pending.length}</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {pending.map((p) => (
                <div key={p.user_id} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div style={{ width: 28, height: 28, borderRadius: '50%', background: T.ink, color: T.cream, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: T.serif, fontSize: 11, flexShrink: 0 }}>{initials(p.requester_name)}</div>
                  <div style={{ flex: 1, fontSize: 13, color: T.ink, fontFamily: T.serif, overflowWrap: 'anywhere' }}>{displayName(p.requester_name)}</div>
                  <button onClick={() => aprovar(p.user_id)} style={{ padding: '6px 12px', borderRadius: 8, border: 0, background: T.olive, color: T.cream, fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>Aprovar</button>
                  <button onClick={() => recusar(p.user_id)} title="recusar" style={{ padding: '6px 10px', borderRadius: 8, border: `1px solid ${T.hairline}`, background: 'transparent', color: T.brown, fontSize: 12, cursor: 'pointer' }}>Recusar</button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* desafios compartilhados */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <div style={{ fontSize: 10, letterSpacing: 1.6, textTransform: 'uppercase', color: T.muted, fontWeight: 600 }}>Desafio do círculo</div>
          {!creating && <button onClick={() => setCreating(true)} style={{ background: 'transparent', border: 0, color: T.terra, fontFamily: T.sans, fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>+ novo</button>}
        </div>

        {creating && (
          <div style={{ background: T.cream, border: `1px solid ${T.hairline}`, borderRadius: 12, padding: '12px 14px', marginBottom: 14 }}>
            <input value={cTitle} onChange={(e) => setCTitle(e.target.value)} placeholder="Nome (ex.: 6 ganhadores do Nobel)" autoFocus style={{ width: '100%', padding: '9px 10px', border: `1px solid ${T.hairline}`, borderRadius: 8, background: T.bone, fontFamily: T.sans, fontSize: 13, marginBottom: 8, outline: 'none' }}/>
            <div style={{ fontSize: 11, color: T.muted, fontWeight: 600, marginBottom: 6 }}>Formato</div>
            <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
              {[
                { id: 'list', icon: 'list', label: 'Lista curada', sub: 'você define os livros' },
                { id: 'theme', icon: 'globe', label: 'Tema aberto', sub: 'cada um lança os seus' },
              ].map((o) => (
                <button key={o.id} onClick={() => setCKind(o.id)} style={{
                  flex: 1, textAlign: 'left', padding: '9px 11px', borderRadius: 10, cursor: 'pointer',
                  border: `1px solid ${cKind === o.id ? T.ink : T.hairline}`,
                  background: cKind === o.id ? T.ink : 'transparent', color: cKind === o.id ? T.cream : T.brown,
                }}>
                  <div style={{ fontFamily: T.sans, fontSize: 12, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 5 }}>
                    <Icon name={o.icon} size={13} color={cKind === o.id ? T.cream : T.brown}/> {o.label}
                  </div>
                  <div style={{ fontSize: 10, opacity: 0.8, marginTop: 1 }}>{o.sub}</div>
                </button>
              ))}
            </div>
            {cKind === 'theme' && (
              <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 10 }}>
                <span style={{ fontSize: 12, color: T.muted }}>Meta (livros por pessoa):</span>
                <input type="number" value={cTarget} onChange={(e) => setCTarget(e.target.value)} style={{ width: 64, padding: '8px', border: `1px solid ${T.hairline}`, borderRadius: 8, background: T.bone, fontFamily: T.sans, fontSize: 13, outline: 'none' }}/>
              </div>
            )}
            <div style={{ fontSize: 11, color: T.muted, fontWeight: 600, marginBottom: 6 }}>Descrição e regras</div>
            <textarea value={cDesc} onChange={(e) => setCDesc(e.target.value)} rows={3}
              placeholder={cKind === 'theme' ? 'Critério e regras — ex.: ser ganhador do Nobel; vale qualquer edição; conta só o que terminar.' : 'Descrição e regras (opcional) — ex.: os títulos premiados; leiam na ordem que quiserem.'}
              style={{ width: '100%', padding: '9px 10px', border: `1px solid ${T.hairline}`, borderRadius: 8, background: T.bone, color: T.ink, fontFamily: T.sans, fontSize: 13, marginBottom: 10, outline: 'none', resize: 'vertical', lineHeight: 1.45 }}/>
            <div style={{ fontSize: 11, color: T.muted, fontFamily: T.serif, fontStyle: 'italic', marginBottom: 10 }}>
              {cKind === 'list' ? 'Depois de criar, você lança os livros (título, autor, ano…) e cada um marca os que leu.' : 'Cada membro adiciona os próprios livros que leu (seguindo o critério) rumo à meta.'}
            </div>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button onClick={() => setCreating(false)} style={{ background: 'transparent', border: 0, color: T.brown, fontSize: 12, cursor: 'pointer' }}>cancelar</button>
              <button onClick={criarDesafio} disabled={busy || !cTitle.trim()} style={{ padding: '8px 14px', borderRadius: 8, border: 0, background: T.ink, color: T.cream, fontSize: 12, fontWeight: 600, cursor: 'pointer', opacity: (busy || !cTitle.trim()) ? 0.5 : 1 }}>{busy ? '…' : 'Criar'}</button>
            </div>
          </div>
        )}

        {challenges.length === 0 && !creating && (
          <div style={{ fontFamily: T.serif, fontStyle: 'italic', color: T.muted, fontSize: 13, marginBottom: 22 }}>
            Nenhum desafio ainda. Crie um e leiam juntos rumo à meta.
          </div>
        )}

        {challenges.map((ch) => {
          // desafios curados (lista / tema): cartão próprio
          if (ch.kind === 'list' || ch.kind === 'theme') {
            return <ChallengeCardCloud key={ch.id} ch={ch} members={members} me={me} labelFor={labelFor} onChanged={load}/>;
          }
          // legado: desafio por contagem
          const rows = progressMap[ch.id] || [];
          const total = rows.reduce((s, r) => s + (r.value || 0), 0);
          const pct = Math.min(100, Math.round((total / Math.max(1, ch.target)) * 100));
          return (
            <div key={ch.id} style={{ background: T.cream, border: `1px solid ${T.hairline}`, borderRadius: 12, padding: '14px 16px', marginBottom: 12 }}>
              <div style={{ fontFamily: T.serif, fontSize: 17, fontWeight: 500, marginBottom: 8 }}>{ch.title}</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
                <div style={{ fontFamily: T.serif, fontSize: 22, fontWeight: 500, letterSpacing: -0.5 }}>{total}<span style={{ fontSize: 12, color: T.muted }}> / {ch.target}</span></div>
                <div style={{ flex: 1 }}><LinearProgress pct={pct} height={5} color={T.terra}/></div>
                <div style={{ fontSize: 11, color: T.muted, fontFamily: T.mono }}>{pct}%</div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                {rows.filter((r) => (r.value || 0) > 0).map((r) => (
                  <div key={r.user_id} style={{ display: 'flex', justifyContent: 'space-between', gap: 10, fontSize: 12, color: T.brown }}>
                    <span style={{ fontFamily: T.serif, overflowWrap: 'anywhere' }}>{labelFor(r.user_id, r.email)}</span>
                    <span style={{ fontFamily: T.mono, flexShrink: 0 }}>{r.value} {r.value === 1 ? 'livro' : 'livros'}</span>
                  </div>
                ))}
              </div>
            </div>
          );
        })}

        {/* mural do círculo — recados + notas compartilhadas */}
        <div style={{ marginTop: 8, borderTop: `1px solid ${T.hairline}`, paddingTop: 18 }}>
          <div style={{ fontSize: 10, letterSpacing: 1.6, textTransform: 'uppercase', color: T.muted, fontWeight: 600, marginBottom: 12 }}>Mural · conversas e notas</div>

          {posts.length === 0 && (
            <div style={{ fontFamily: T.serif, fontStyle: 'italic', color: T.muted, fontSize: 13, marginBottom: 12 }}>
              Ainda sem recados. Comece a conversa ou compartilhe uma nota de leitura.
            </div>
          )}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 14 }}>
            {posts.map((p) => (
              <div key={p.id} style={{ background: p.kind === 'nota' ? T.paper : T.cream, border: `1px solid ${T.hairline}`, borderRadius: 12, padding: '12px 14px', position: 'relative', overflow: 'hidden' }}>
                {p.kind === 'nota' && <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 3, background: T.olive }}/>}
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 5 }}>
                  <div style={{ width: 22, height: 22, borderRadius: '50%', background: T.ink, color: T.cream, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: T.serif, fontSize: 10, flexShrink: 0 }}>{initials(p.author_name)}</div>
                  <div style={{ fontSize: 12, fontWeight: 600, color: T.brown, overflowWrap: 'anywhere' }}>{p.author_name}</div>
                  {p.kind === 'nota' && <div style={{ fontSize: 9, letterSpacing: 1, textTransform: 'uppercase', color: T.olive, fontWeight: 700 }}>nota</div>}
                </div>
                <div style={{ fontFamily: T.serif, fontSize: 14, lineHeight: 1.45, color: T.ink, fontStyle: p.kind === 'nota' ? 'italic' : 'normal', overflowWrap: 'anywhere' }}>{p.body}</div>
                {p.book_title && <div style={{ fontSize: 11, color: T.muted, marginTop: 6, fontFamily: T.serif }}>— sobre {p.book_title}</div>}
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', gap: 8 }}>
            <input value={msgText} onChange={(e) => setMsgText(e.target.value)} placeholder="Escreva um recado…"
              onKeyDown={(e) => e.key === 'Enter' && publicar()}
              style={{ flex: 1, padding: '11px 12px', border: `1px solid ${T.hairline}`, borderRadius: 10, background: T.cream, color: T.ink, fontFamily: T.sans, fontSize: 14, outline: 'none' }}/>
            <button onClick={publicar} disabled={busy} style={{ padding: '11px 16px', borderRadius: 10, border: 0, background: T.ink, color: T.cream, fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>Publicar</button>
          </div>
          <button onClick={() => setNotePicker((v) => !v)} style={{ marginTop: 8, width: '100%', padding: '11px', borderRadius: 10, border: `1px dashed ${notePicker ? T.terra : T.hairline}`, background: notePicker ? T.cream : 'transparent', color: T.terra, fontFamily: T.sans, fontSize: 13, fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
            {notePicker
              ? <><Icon name="x" size={14} color={T.terra}/> fechar</>
              : <><Icon name="note" size={14} color={T.terra}/> Compartilhar uma nota de leitura</>}
          </button>
          {notePicker && (
            <div style={{ marginTop: 8, display: 'flex', flexDirection: 'column', gap: 6 }}>
              {minhasNotas.length === 0
                ? <div style={{ fontSize: 12, color: T.muted, fontStyle: 'italic', fontFamily: T.serif, padding: '4px 2px' }}>Você ainda não tem notas para compartilhar. Escreva uma nota livre no Diário de um livro e ela aparece aqui.</div>
                : <div style={{ fontSize: 11, color: T.muted, fontFamily: T.serif, fontStyle: 'italic', marginBottom: 2 }}>Toque numa nota sua para publicá-la no mural:</div>}
              {minhasNotas.slice(0, 12).map((n, i) => (
                <div key={i} onClick={() => compartilharNota(n)} style={{ cursor: 'pointer', background: T.cream, border: `1px dashed ${T.hairline}`, borderRadius: 10, padding: '10px 12px' }}>
                  <div style={{ fontFamily: T.serif, fontSize: 13, lineHeight: 1.35, color: T.ink, overflowWrap: 'anywhere' }}>{(n.text || '').slice(0, 90)}{(n.text || '').length > 90 ? '…' : ''}</div>
                  {n.book && <div style={{ fontSize: 10, color: T.muted, marginTop: 4 }}>— {n.book}</div>}
                </div>
              ))}
            </div>
          )}
        </div>

        <button onClick={sair} style={{ marginTop: 18, width: '100%', padding: '11px', borderRadius: 10, border: `1px solid ${T.hairline}`, background: 'transparent', color: '#8E3E2A', fontFamily: T.sans, fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>Sair do círculo</button>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// ScreenMetas — tela de Reading Challenges (metas pessoais)
// ─────────────────────────────────────────────────────────────
// Convite da Maratona Nobel: aparece só durante a janela da edição. Entre edições fica
// adormecido (o código e a página /maratona-nobel/ continuam; só o convite some).
const MARATONA_CONVITE = { desde: '2027-07-01', ate: '2027-10-31' };
function maratonaConviteAtivo(hoje = new Date()) {
  const d = hoje.getFullYear() + '-' + String(hoje.getMonth() + 1).padStart(2, '0') + '-' + String(hoje.getDate()).padStart(2, '0');
  return d >= MARATONA_CONVITE.desde && d <= MARATONA_CONVITE.ate;
}

function ScreenMetas({ onNav = () => {} }) {
  const challenges = (typeof MG !== 'undefined' && MG.getChallenges) ? MG.getChallenges() : [];
  // os desafios-lista (type 'series') não são meta numérica — têm seção própria abaixo
  const metasNum = challenges.filter(c => c && c.type !== 'series');
  const ativas = metasNum.filter(c => {
    if (c.period === 'open') return true;
    if (!c.endsAt) return true;
    return window.fimDoDia(c.endsAt) >= Date.now();
  });
  const finalizadas = metasNum.filter(c => {
    if (c.period === 'open') return false;
    return c.endsAt && window.fimDoDia(c.endsAt) < Date.now();
  });

  const handleNew = () => {
    if (typeof window.__editChallenge === 'function') window.__editChallenge({});
  };
  const [showSug, setShowSug] = React.useState(false);
  const sugAbertas = ativas.length === 0 || showSug;

  return (
    <div style={{ width: '100%', height: '100%', background: T.bone, overflow: 'auto', paddingBottom: 120 }}>
      <div style={{ padding: '56px 24px 16px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 6 }}>
          <button onClick={() => onNav('home')} style={{
            background: 'transparent', border: 0, cursor: 'pointer',
            fontFamily: T.sans, fontSize: 12, color: T.brown, fontWeight: 600,
            letterSpacing: 0.4, textTransform: 'uppercase',
            display: 'flex', alignItems: 'center', gap: 6, padding: 0,
          }}>
            <Icon name="arrowLeft" size={16}/> Voltar
          </button>
          <BrandMark size={22}/>
        </div>
        <div style={{ fontSize: 11, letterSpacing: 1.6, textTransform: 'uppercase', color: T.muted, marginBottom: 6, fontWeight: 600 }}>
          Suas metas
        </div>
        <div style={{ fontFamily: T.serif, fontSize: 30, fontWeight: 400, letterSpacing: -0.6, lineHeight: 1.05 }}>
          Desafios <span style={{ fontStyle: 'italic', color: T.terra }}>de leitura</span>
        </div>
        <div style={{ fontSize: 13, color: T.brown, marginTop: 8, lineHeight: 1.45, fontFamily: T.serif }}>
          Pequenos contratos consigo. Sem ostentação.
          <em> Mude, abandone, ajuste — sem culpa.</em>
        </div>
      </div>

      {/* PORTAL — convite para a Maratona Nobel (desafio do clube).
          ADORMECIDO até a próxima edição: volta sozinho em MARATONA_CONVITE.desde (1º/jul/2027).
          Quando voltar, revise o texto (meses, curadoria) para a edição de 2027. */}
      {maratonaConviteAtivo() && (
      <div style={{ padding: '8px 24px 0' }}>
        <a href="/maratona-nobel/" style={{ textDecoration: 'none', display: 'block' }}>
          <div style={{ background: T.ink, color: T.cream, borderRadius: 14, padding: '18px 18px 16px', position: 'relative', overflow: 'hidden' }}>
            <img src="/nobel-medal.png" alt="" style={{ position: 'absolute', right: -16, top: -16, width: 118, height: 118, opacity: 0.18, pointerEvents: 'none' }}/>
            <div style={{ fontSize: 9, letterSpacing: 1.8, textTransform: 'uppercase', color: T.ochre, fontWeight: 700, marginBottom: 8 }}>
              ✦ Convite · desafio do clube
            </div>
            <div style={{ fontFamily: T.serif, fontSize: 20, fontWeight: 500, lineHeight: 1.15, marginBottom: 8 }}>
              Maratona Nobel
            </div>
            <div style={{ fontFamily: T.serif, fontStyle: 'italic', fontSize: 13, lineHeight: 1.5, color: 'rgba(247,241,228,0.82)', marginBottom: 12, maxWidth: '86%' }}>
              O jogo de leitura do Nobel — de junho a outubro. Idealização e curadoria de Jamile e João; acompanhe as leituras por aqui.
            </div>
            <div style={{ fontSize: 11, letterSpacing: 0.6, fontWeight: 700, color: T.ochre, textTransform: 'uppercase' }}>
              Entrar na Maratona →
            </div>
          </div>
        </a>
      </div>
      )}

      {/* SEUS DESAFIOS — as listas de livros que você montou (o cartão inteiro vive aqui) */}
      <ListasDeLeitura apenas="minhas"/>

      {/* metas em curso */}
      {ativas.length > 0 ? (
        <div style={{ padding: '16px 24px 0' }}>
          <SectionLabel color={T.terra}>Em curso · {ativas.length}</SectionLabel>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 10 }}>
            {ativas.map(c => <ChallengeCard key={c.id} challenge={c}/>)}
          </div>
        </div>
      ) : (
        <div style={{ padding: '20px 24px 0', fontFamily: T.serif, fontStyle: 'italic',
                      color: T.muted, fontSize: 13, lineHeight: 1.5, textAlign: 'center' }}>
          Você ainda não tem metas em curso.<br/>
          Toque em <strong>Nova meta</strong>, abaixo, para criar a primeira.
        </div>
      )}

      {/* finalizadas */}
      {finalizadas.length > 0 && (
        <div style={{ padding: '24px 24px 0' }}>
          <SectionLabel color={T.olive}>Finalizadas · {finalizadas.length}</SectionLabel>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 10 }}>
            {finalizadas.map(c => <ChallengeCard key={c.id} challenge={c} finished/>)}
          </div>
        </div>
      )}

      {/* botão criar */}
      <div style={{ padding: '24px 24px 0' }}>
        <button onClick={handleNew} style={{
          width: '100%', padding: '14px 0',
          background: 'transparent', color: T.ink,
          border: `1px dashed ${T.hairline}`, borderRadius: 12,
          fontFamily: T.sans, fontSize: 13, fontWeight: 500, cursor: 'pointer',
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
        }}>
          <Icon name="plus" size={16}/> Nova meta
        </button>
      </div>

      {/* nota sobre compartilhamento futuro */}
      <div style={{ padding: '16px 24px 0' }}>
        <div style={{
          background: T.cream, border: `1px solid ${T.hairline}`, borderRadius: 12,
          padding: '12px 14px', display: 'flex', gap: 10, alignItems: 'flex-start',
        }}>
          <Icon name="sparkle" size={16} color={T.ochre}/>
          <div style={{ fontSize: 12, color: T.brown, fontFamily: T.serif, lineHeight: 1.45 }}>
            Uma meta é um contrato só com você. Uma <em>lista de leitura</em> é um desafio —
            e vira círculo quando há gente lendo junto: monte a sua aqui e disponibilize para um círculo.
          </div>
        </div>
      </div>

      {/* sugestões — sempre acessíveis via botão "pedir sugestão" */}
      <div style={{ padding: '20px 24px 0' }}>
        {ativas.length > 0 && (
          <button onClick={() => setShowSug(v => !v)} style={{
            width: '100%', padding: '12px 0', background: 'transparent', color: T.ochre,
            border: `1px dashed ${T.hairline}`, borderRadius: 12,
            fontFamily: T.sans, fontSize: 13, fontWeight: 600, cursor: 'pointer',
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, letterSpacing: 0.3,
          }}>
            <Icon name="sparkle" size={16} color={T.ochre}/>
            {showSug ? 'Esconder sugestões' : 'Quer uma sugestão de desafio?'}
          </button>
        )}
        {sugAbertas && (
          <div style={{ marginTop: ativas.length > 0 ? 14 : 0 }}>
            <SectionLabel color={T.ochre}>{ativas.length === 0 ? 'Sugestões para começar' : 'Sugestões para você'}</SectionLabel>
            <div style={{ fontSize: 12, color: T.muted, fontFamily: T.serif, fontStyle: 'italic', margin: '6px 0 10px' }}>
              Toque em uma para adotá-la como sua.
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {(window.CHALLENGE_SUGESTOES || []).map((s, i) => (
                <ChallengeSuggestion key={i} suggestion={s} onAdopt={() => setShowSug(true)}/>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function ChallengeCard({ challenge: c, finished }) {
  const progress = MG.computeChallengeProgress(c);
  const periodLabel = (window.CHALLENGE_PERIODS || []).find(p => p.id === c.period)?.label_pt || c.period;
  const expand = () => { if (typeof window.__editChallenge === 'function') window.__editChallenge(c); };

  // dias restantes
  let daysLabel = '';
  if (c.endsAt) {
    const end = window.fimDoDia(c.endsAt);
    const days = Math.ceil((end - Date.now()) / (1000 * 60 * 60 * 24));
    daysLabel = days > 0 ? `${days} ${days === 1 ? 'dia' : 'dias'} restantes` : 'expirou';
  }

  // paleta colorida (mesma do desafio antigo): um tom pastel por desafio,
  // escolhido de forma estável a partir do id/título.
  const TONES = {
    terra: { bg: '#F2D7CB', tag: '#B0533A', border: 'rgba(176,83,58,0.25)' },
    ochre: { bg: '#F2E1BD', tag: '#8E6418', border: 'rgba(142,100,24,0.25)' },
    olive: { bg: '#E5E5D2', tag: '#5E6B3E', border: 'rgba(94,107,62,0.25)' },
    rose:  { bg: '#F3DCD0', tag: '#9E5E4A', border: 'rgba(158,94,74,0.25)' },
    sage:  { bg: '#E0E3D2', tag: '#616E4A', border: 'rgba(97,110,74,0.25)' },
  };
  const order = ['terra', 'ochre', 'olive', 'rose', 'sage'];
  let h = 0; const key = String(c.id || c.title || '');
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0;
  const t = TONES[order[h % order.length]];

  return (
    <div onClick={expand} style={{
      background: finished ? T.cream : t.bg, color: T.ink, borderRadius: 14, padding: '16px 18px',
      border: `1px solid ${finished ? T.hairline : t.border}`, cursor: 'pointer',
      position: 'relative', overflow: 'hidden', opacity: finished ? 0.85 : 1,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
        <div style={{
          fontSize: 9, letterSpacing: 1.4, textTransform: 'uppercase', fontWeight: 700,
          padding: '4px 9px', borderRadius: 999, background: t.tag, color: T.cream,
        }}>{periodLabel}</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          {c.sharedGroupId && (
            <div title={'Disponibilizado' + (c.sharedGroupName ? ' · ' + c.sharedGroupName : '')} style={{
              display: 'inline-flex', alignItems: 'center', gap: 4,
              padding: '3px 8px', borderRadius: 999, background: T.cream,
              border: `1px solid ${t.border}`, color: t.tag,
              fontSize: 9, letterSpacing: 0.6, textTransform: 'uppercase', fontWeight: 700,
            }}><Icon name="share" size={11} color={t.tag}/> disponibilizado</div>
          )}
          {finished && (
            <div style={{
              padding: '3px 8px', borderRadius: 999,
              background: T.olive, color: T.cream,
              fontSize: 9, letterSpacing: 1.2, textTransform: 'uppercase', fontWeight: 700,
            }}>✓ {progress.pct}%</div>
          )}
        </div>
      </div>
      <div style={{ fontFamily: T.serif, fontSize: 20, fontWeight: 500, lineHeight: 1.12, letterSpacing: -0.3, marginBottom: c.description ? 4 : 10 }}>
        {c.title}
      </div>
      {c.description && (
        <div style={{ fontFamily: T.serif, fontSize: 12.5, fontStyle: 'italic', color: T.brown, lineHeight: 1.4, marginBottom: c.sharedGroupId ? 6 : 12 }}>
          {c.description}
        </div>
      )}
      {c.sharedGroupId && (
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 9.5,
                      color: t.tag, fontWeight: 700, letterSpacing: 0.6, textTransform: 'uppercase', marginBottom: 12 }}>
          <Icon name="sparkle" size={12} color={t.tag}/> círculo · {c.sharedGroupName || 'criado'}
        </div>
      )}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
        <div style={{
          fontFamily: T.serif, fontSize: 24, fontWeight: 500, color: T.ink,
          fontVariantNumeric: 'tabular-nums', letterSpacing: -0.5,
        }}>
          {progress.value}<span style={{ fontSize: 13, color: T.brown, fontWeight: 400 }}> / {progress.target}</span>
        </div>
        <div style={{ flex: 1 }}>
          <LinearProgress pct={progress.pct} height={5} color={t.tag}/>
        </div>
        <div style={{ fontSize: 11, color: T.brown, fontFamily: T.mono, fontVariantNumeric: 'tabular-nums' }}>
          {progress.pct}%
        </div>
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: T.brown, letterSpacing: 0.4 }}>
        <span>{progress.unit}</span>
        {daysLabel && <span>{daysLabel}</span>}
      </div>
    </div>
  );
}

function ChallengeSuggestion({ suggestion: s, onAdopt = () => {} }) {
  const [done, setDone] = React.useState(false);
  const adopt = () => {
    if (done || typeof MG === 'undefined') return;
    const win = window.periodWindow(s.period);
    MG.addChallenge({
      title: s.title_pt,
      type: s.type,
      target: s.target,
      period: s.period,
      startsAt: win.startsAt,
      endsAt: win.endsAt,
      filter: s.filter || null,
      color: T.terra,
    });
    setDone(true);
    onAdopt();               // mantém as sugestões abertas para mostrar o feedback
  };
  return (
    <div onClick={adopt} style={{
      padding: '12px 14px', background: done ? '#E5E5D2' : 'transparent',
      border: `1px ${done ? 'solid' : 'dashed'} ${done ? 'rgba(94,107,62,0.4)' : T.hairline}`, borderRadius: 10,
      cursor: done ? 'default' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      transition: 'background 200ms ease',
    }}>
      <div style={{ fontFamily: T.serif, fontSize: 13 }}>{s.title_pt}</div>
      <div style={{ fontSize: 10, color: done ? T.olive : T.terra, fontWeight: 700, letterSpacing: 0.4, textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: 4 }}>
        {done ? <><Icon name="target" size={12} color={T.olive}/> adotada</> : 'adotar →'}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// ChallengeEditorSheet — sheet pra criar/editar meta
// ─────────────────────────────────────────────────────────────
function ChallengeEditorSheet({ challenge = null, onClose = () => {} }) {
  const isEdit = !!challenge?.id;
  const [title, setTitle] = React.useState(challenge?.title || '');
  const [type, setType] = React.useState(challenge?.type || 'count');
  const [target, setTarget] = React.useState(challenge?.target || 12);
  const [period, setPeriod] = React.useState(challenge?.period || 'year');
  const [filterTheme, setFilterTheme] = React.useState(challenge?.filter?.theme || '');
  const [filterAuthor, setFilterAuthor] = React.useState(challenge?.filter?.author || '');
  const [customStart, setCustomStart] = React.useState(challenge?.startsAt || '');
  const [customEnd, setCustomEnd] = React.useState(challenge?.endsAt || '');
  const [description, setDescription] = React.useState(challenge?.description || '');
  const [error, setError] = React.useState(null);

  // disponibilizar: cria um CÍRCULO NOVO (com o nome do desafio) — segue pessoal E abre roda
  const [shareBusy, setShareBusy] = React.useState(false);
  const [shareMsg, setShareMsg] = React.useState(null);
  const [shared, setShared] = React.useState(
    challenge?.sharedGroupId
      ? { id: challenge.sharedGroupId, name: challenge.sharedGroupName, invite_code: challenge.sharedGroupCode }
      : null
  );

  const types = window.CHALLENGE_TYPES || [];
  const periods = window.CHALLENGE_PERIODS || [];

  const shareToCircle = async () => {
    setShareMsg(null);
    const cloud = (typeof window !== 'undefined') ? window.MGCloud : null;
    if (!cloud || !cloud.available) { setShareMsg('A sincronização na nuvem não está disponível agora.'); return; }
    const user = await cloud.currentUser();
    if (!user) { setShareMsg('Entre na sua conta em Biblioteca → Sincronização para disponibilizar o desafio.'); return; }
    const nome = (title.trim() || challenge.title || 'Círculo de leitura');
    setShareBusy(true);
    // 1) cria um CÍRCULO NOVO com o nome do desafio
    const cg = await cloud.groups.create(nome);
    if (cg && cg.error) { setShareBusy(false); setShareMsg('Não consegui criar o círculo: ' + (cg.error.message || 'erro')); return; }
    const grupo = (cg && cg.data) ? cg.data : null;
    if (!grupo || !grupo.id) { setShareBusy(false); setShareMsg('Não consegui criar o círculo agora. Tente de novo.'); return; }
    // 2) cria o desafio dentro do círculo novo (tema aberto: cada um traz os seus)
    let desc = (description || '').trim();
    const crit = filterTheme ? ('Tema: ' + filterTheme.trim())
               : filterAuthor ? ('Autor: ' + filterAuthor.trim()) : '';
    if (crit) desc = desc ? (desc + ' · ' + crit) : crit;
    const tgt = (type === 'pages' || type === 'free') ? 6 : (parseInt(target) || 6);
    const r = await cloud.groups.createChallenge(grupo.id, {
      title: nome, kind: 'theme', type: 'count', description: desc || null, target: tgt,
    });
    if (r && r.error) { setShareMsg('Círculo criado, mas o desafio não entrou: ' + (r.error.message || 'erro')); }
    const chId = (r && r.data && r.data.id) || null;
    // abre o círculo para todos os usuários poderem descobrir e entrar
    try { await cloud.groups.setOpen(grupo.id, true); } catch (e) { /* ok */ }
    // busca o grupo COMPLETO (garante o código de convite, que o create pode não devolver)
    let full = grupo;
    try { const all = await cloud.groups.list(); const f = (all || []).find(g => g.id === grupo.id); if (f) full = f; } catch (e) { /* ok */ }
    setShareBusy(false);
    // 3) marca a meta pessoal como disponibilizada (guarda o círculo p/ reabrir)
    MG.updateChallenge(challenge.id, {
      sharedGroupId: full.id, sharedGroupName: full.name,
      sharedGroupCode: full.invite_code || null, sharedChallengeId: chId,
    });
    setShared({ id: full.id, name: full.name, invite_code: full.invite_code || null });
  };

  const abrirCirculo = async () => {
    if (!shared || typeof window.__openGrupo !== 'function') return;
    let g = shared;
    const cloud = (typeof window !== 'undefined') ? window.MGCloud : null;
    if (cloud && cloud.available && shared.id) {
      try { const all = await cloud.groups.list(); const f = (all || []).find(x => x.id === shared.id); if (f) g = f; } catch (e) { /* ok */ }
    }
    onClose();
    window.__openGrupo(g);
  };

  const handleSave = () => {
    if (!title.trim()) { setError('Dê um nome à sua meta.'); return; }
    if (typeof MG === 'undefined') { onClose(); return; }
    // editar uma meta sem trocar o período mantém a janela original (a meta de outubro,
    // editada em novembro, continua sendo de outubro)
    const win = (isEdit && period === challenge.period && period !== 'custom' && challenge.startsAt && challenge.endsAt)
      ? { startsAt: challenge.startsAt, endsAt: challenge.endsAt }
      : window.periodWindow(period, new Date(), customStart, customEnd);
    const filter = (type === 'theme' && filterTheme) ? { theme: filterTheme.trim() }
                 : (type === 'author' && filterAuthor) ? { author: filterAuthor.trim() }
                 : null;
    const patch = {
      title: title.trim(),
      description: description.trim() || null,
      type,
      target: parseInt(target) || 1,
      period,
      startsAt: win.startsAt,
      endsAt: win.endsAt,
      filter,
    };
    if (isEdit) {
      MG.updateChallenge(challenge.id, patch);
    } else {
      MG.addChallenge({ ...patch, color: T.terra });
    }
    onClose();
  };

  const handleDelete = () => {
    if (!isEdit) return;
    MG.removeChallenge(challenge.id);
    onClose();
  };

  return (
    <div onClick={onClose} style={{
      position: 'absolute', inset: 0, background: 'rgba(42,38,32,0.5)',
      display: 'flex', alignItems: 'flex-end', zIndex: 80,
    }}>
      <div onClick={e => e.stopPropagation()} style={{
        width: '100%', background: T.paper, borderRadius: '24px 24px 0 0',
        padding: '14px 20px 28px', maxHeight: '92%', overflow: 'auto',
        fontFamily: T.sans, color: T.ink,
      }}>
        <div style={{ width: 36, height: 4, background: T.hairline, borderRadius: 4, margin: '0 auto 14px' }}/>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
          <button onClick={onClose} style={{
            background: 'transparent', border: 0, cursor: 'pointer',
            fontSize: 13, color: T.brown,
          }}>Cancelar</button>
          <div style={{ fontFamily: T.serif, fontSize: 15, fontWeight: 500 }}>
            {isEdit ? 'Editar meta' : 'Nova meta'}
          </div>
          <button onClick={handleSave} style={{
            background: T.ink, color: T.cream, border: 0, borderRadius: 999,
            padding: '7px 14px', fontSize: 12, fontWeight: 600, cursor: 'pointer', letterSpacing: 0.3,
          }}>Salvar</button>
        </div>

        {/* tipo de meta */}
        <div style={{ marginBottom: 16 }}>
          <FieldLabel>Tipo de meta</FieldLabel>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {types.map(t => (
              <button key={t.id} onClick={() => setType(t.id)} style={{
                padding: '12px 14px', borderRadius: 10, textAlign: 'left',
                background: type === t.id ? T.ink : T.cream,
                color: type === t.id ? T.cream : T.ink,
                border: `1px solid ${type === t.id ? T.ink : T.hairline}`,
                cursor: 'pointer', fontFamily: T.sans, fontSize: 13,
                display: 'flex', alignItems: 'center', gap: 10,
              }}>
                <Icon name={t.icon} size={14}
                      color={type === t.id ? T.cream : T.brown}/>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600 }}>{t.label_pt}</div>
                  <div style={{ fontSize: 11, opacity: 0.7, fontStyle: 'italic',
                                fontFamily: T.serif, marginTop: 2 }}>{t.hint_pt}</div>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* nome */}
        <FieldLabel>Nome da meta</FieldLabel>
        <input value={title} onChange={e => setTitle(e.target.value)}
          placeholder="ex.: 12 livros em 2026"
          style={{
            width: '100%', padding: '10px 12px', border: `1px solid ${T.hairline}`,
            borderRadius: 8, background: T.cream, color: T.ink,
            fontFamily: T.serif, fontSize: 14, outline: 'none', marginBottom: 14,
          }}/>

        {/* descrição e regras (opcional) */}
        <FieldLabel>Descrição e regras (opcional)</FieldLabel>
        <textarea value={description} onChange={e => setDescription(e.target.value)}
          placeholder={"Para que serve esta meta e como ela vale?\nEx.: Reler os Nobel que me marcaram. Vale relê-los; conta só o que terminar no ano."}
          rows={4}
          style={{
            width: '100%', padding: '10px 12px', border: `1px solid ${T.hairline}`,
            borderRadius: 8, background: T.cream, color: T.ink, resize: 'vertical',
            fontFamily: T.serif, fontSize: 13, outline: 'none', marginBottom: 14, lineHeight: 1.45,
          }}/>

        {/* target — esconde para 'free' */}
        {type !== 'free' && (
          <>
            <FieldLabel>{type === 'pages' ? 'Páginas alvo' : 'Quantos livros'}</FieldLabel>
            <input type="number" value={target} onChange={e => setTarget(e.target.value)}
              placeholder={type === 'pages' ? '6000' : '12'} min={1}
              style={{
                width: '100%', padding: '10px 12px', border: `1px solid ${T.hairline}`,
                borderRadius: 8, background: T.cream, color: T.ink,
                fontFamily: T.serif, fontSize: 14, outline: 'none', marginBottom: 14,
              }}/>
          </>
        )}

        {/* filtros opcionais por tema/autor */}
        {type === 'theme' && (
          <>
            <FieldLabel>Tema (palavra-chave)</FieldLabel>
            <input value={filterTheme} onChange={e => setFilterTheme(e.target.value)}
              placeholder="ex.: estoicismo, sertão, autoras"
              style={{
                width: '100%', padding: '10px 12px', border: `1px solid ${T.hairline}`,
                borderRadius: 8, background: T.cream, color: T.ink,
                fontFamily: T.serif, fontSize: 14, outline: 'none', marginBottom: 14,
              }}/>
          </>
        )}
        {type === 'author' && (
          <>
            <FieldLabel>Autor (palavra-chave)</FieldLabel>
            <input value={filterAuthor} onChange={e => setFilterAuthor(e.target.value)}
              placeholder="ex.: Lispector, Rosa, Marco Aurélio"
              style={{
                width: '100%', padding: '10px 12px', border: `1px solid ${T.hairline}`,
                borderRadius: 8, background: T.cream, color: T.ink,
                fontFamily: T.serif, fontSize: 14, outline: 'none', marginBottom: 14,
              }}/>
          </>
        )}

        {/* período */}
        <FieldLabel>Período</FieldLabel>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 14 }}>
          {periods.map(p => (
            <button key={p.id} onClick={() => setPeriod(p.id)} style={{
              padding: '8px 12px', borderRadius: 999,
              background: period === p.id ? T.ink : 'transparent',
              color: period === p.id ? T.cream : T.brown,
              border: `1px solid ${period === p.id ? T.ink : T.hairline}`,
              fontFamily: T.sans, fontSize: 12, fontWeight: 500, cursor: 'pointer',
            }}>{p.label_pt}</button>
          ))}
        </div>

        {period === 'custom' && (
          <div style={{ display: 'flex', gap: 10, marginBottom: 14 }}>
            <div style={{ flex: 1 }}>
              <FieldLabel>Início</FieldLabel>
              <input type="date" value={customStart} onChange={e => setCustomStart(e.target.value)}
                style={{
                  width: '100%', padding: '10px 12px', border: `1px solid ${T.hairline}`,
                  borderRadius: 8, background: T.cream, color: T.ink,
                  fontFamily: T.sans, fontSize: 13, outline: 'none',
                }}/>
            </div>
            <div style={{ flex: 1 }}>
              <FieldLabel>Fim</FieldLabel>
              <input type="date" value={customEnd} onChange={e => setCustomEnd(e.target.value)}
                style={{
                  width: '100%', padding: '10px 12px', border: `1px solid ${T.hairline}`,
                  borderRadius: 8, background: T.cream, color: T.ink,
                  fontFamily: T.sans, fontSize: 13, outline: 'none',
                }}/>
            </div>
          </div>
        )}

        {error && (
          <div style={{ marginBottom: 12, padding: '8px 10px', background: '#F4D9D0',
                        borderRadius: 6, fontSize: 11, color: '#8E3E2A' }}>
            {error}
          </div>
        )}

        {/* disponibilizar para o círculo — segue pessoal E entra no grupo */}
        {isEdit && (
          <div style={{ marginTop: 16, paddingTop: 16, borderTop: `1px solid ${T.hairline}` }}>
            <FieldLabel>Disponibilizar para o círculo</FieldLabel>
            {shared ? (
              <>
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8, padding: '11px 13px',
                              background: '#E5E5D2', border: `1px solid ${T.hairline}`, borderRadius: 10,
                              fontSize: 12.5, color: T.brown, fontFamily: T.serif, lineHeight: 1.45, marginBottom: 10 }}>
                  <Icon name="sparkle" size={15} color={T.olive}/>
                  <span>Disponibilizado: virou o círculo <strong>{shared.name}</strong>. Ele aparece na aba <strong>Círculos</strong> — convide amigos por lá. Continua sendo seu desafio pessoal.</span>
                </div>
                <button onClick={abrirCirculo} style={{
                  width: '100%', padding: '11px', borderRadius: 10,
                  background: 'transparent', color: T.ink, border: `1px solid ${T.hairline}`, cursor: 'pointer',
                  fontFamily: T.sans, fontSize: 13, fontWeight: 600,
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                }}>Abrir o círculo →</button>
              </>
            ) : (
              <>
                <div style={{ fontSize: 12, color: T.brown, fontFamily: T.serif, lineHeight: 1.45, marginBottom: 10 }}>
                  Cria um <strong>círculo novo</strong> com o nome desta meta. Ele aparece na aba <strong>Círculos</strong>,
                  os amigos entram e cada um traz os próprios livros rumo à meta — e ela continua sendo seu desafio pessoal.
                </div>
                <button onClick={shareToCircle} disabled={shareBusy} style={{
                  width: '100%', padding: '12px', borderRadius: 10,
                  background: T.olive, color: T.cream, border: 0, cursor: shareBusy ? 'wait' : 'pointer',
                  fontFamily: T.sans, fontSize: 13, fontWeight: 600, letterSpacing: 0.3,
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, opacity: shareBusy ? 0.6 : 1,
                }}>
                  <Icon name="sparkle" size={15} color={T.cream}/> {shareBusy ? 'Criando o círculo…' : 'Disponibilizar para o círculo'}
                </button>
              </>
            )}
            {shareMsg && (
              <div style={{ marginTop: 10, padding: '8px 10px', background: '#F6EFE0',
                            border: `1px solid ${T.hairline}`, borderRadius: 8, fontSize: 12,
                            color: T.brown, fontFamily: T.serif, lineHeight: 1.4 }}>
                {shareMsg}
              </div>
            )}
          </div>
        )}

        {isEdit && (
          <button onClick={handleDelete} style={{
            width: '100%', padding: '12px', borderRadius: 10,
            background: 'transparent', color: '#8E3E2A',
            border: `1px solid #F4D9D0`, cursor: 'pointer',
            fontFamily: T.sans, fontSize: 12, fontWeight: 500, marginTop: 14,
          }}>
            Apagar meta
          </button>
        )}
      </div>
    </div>
  );
}

function FieldLabel({ children }) {
  return (
    <div style={{
      fontSize: 10, letterSpacing: 1.4, textTransform: 'uppercase',
      color: T.muted, fontWeight: 600, marginBottom: 6,
    }}>{children}</div>
  );
}

// ─────────────────────────────────────────────────────────────
// ShareNoteSheet — gera card de citação compartilhável
// ─────────────────────────────────────────────────────────────
function ShareNoteSheet({ note, book, onClose = () => {} }) {
  const [canvas, setCanvas] = React.useState(null);
  const [copied, setCopied] = React.useState(false);
  const previewRef = React.useRef(null);
  const fileRef = React.useRef(null); // PNG pronto p/ navigator.share (iOS exige chamar no gesto do toque)

  // Gera o canvas
  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      if (typeof Share === 'undefined') return;
      await Share.preloadSymbol();
      if (cancelled) return;
      const c = await Share.renderQuoteCard({ note, book });
      if (cancelled) return;
      setCanvas(c);
    })();
    return () => { cancelled = true; };
  }, [note, book]);

  // Quando o canvas existe E o ref está pronto, anexa ao preview
  React.useEffect(() => {
    if (!canvas || !previewRef.current) return;
    previewRef.current.innerHTML = '';
    const display = canvas.cloneNode(true);
    display.getContext('2d').drawImage(canvas, 0, 0);
    display.style.width = '100%';
    display.style.height = 'auto';
    display.style.display = 'block';
    display.style.borderRadius = '12px';
    display.style.border = `1px solid ${T.hairline}`;
    previewRef.current.appendChild(display);
  }, [canvas]);

  const loading = !canvas;

  const handleDownload = () => {
    if (!canvas) return;
    const safeTitle = (book.title || 'citacao').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 30);
    Share.download(canvas, `marginalia-${safeTitle}.png`);
  };

  const handleCopy = async () => {
    if (!canvas) return;
    const ok = await Share.copyToClipboard(canvas);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  // pré-gera o PNG quando o card fica pronto — toque em "Compartilhar" chama navigator.share
  // na hora (iOS standalone não abre o menu se houver um await antes da chamada).
  React.useEffect(() => {
    fileRef.current = null;
    if (!canvas) return;
    const safe = (book.title || 'citacao').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 30);
    canvas.toBlob((blob) => {
      if (blob) fileRef.current = new File([blob], `marginalia-${safe}.png`, { type: 'image/png' });
    }, 'image/png');
  }, [canvas]);

  const handleShare = async () => {
    const file = fileRef.current;
    if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: `${book.title} — ${book.author}`, text: note.text });
        return;
      } catch (e) {
        if (e && e.name === 'AbortError') return;
      }
    }
    handleDownload();
  };

  return (
    <div onClick={onClose} style={{
      position: 'absolute', inset: 0, background: 'rgba(42,38,32,0.55)',
      display: 'flex', alignItems: 'flex-end', zIndex: 80,
    }}>
      <div onClick={e => e.stopPropagation()} style={{
        width: '100%', background: T.paper, borderRadius: '24px 24px 0 0',
        padding: '14px 20px 28px', maxHeight: '92%', overflow: 'auto',
        fontFamily: T.sans, color: T.ink,
      }}>
        <div style={{ width: 36, height: 4, background: T.hairline, borderRadius: 4, margin: '0 auto 14px' }}/>

        {/* header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
          <button onClick={onClose} style={{
            background: 'transparent', border: 0, cursor: 'pointer',
            fontSize: 13, color: T.brown,
          }}>Fechar</button>
          <div style={{ fontFamily: T.serif, fontSize: 15, fontWeight: 500 }}>
            Compartilhar margem
          </div>
          <div style={{ width: 50 }}/>
        </div>

        {/* preview do card — sempre renderiza o div ref, mostra placeholder por cima quando carregando */}
        <div style={{ marginBottom: 18, position: 'relative' }}>
          <div ref={previewRef}/>
          {loading && (
            <div style={{
              position: 'absolute', inset: 0,
              width: '100%', aspectRatio: 1, background: T.cream, borderRadius: 12,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: T.muted, fontFamily: T.serif, fontStyle: 'italic',
            }}>gerando…</div>
          )}
        </div>

        {/* explicação */}
        <div style={{
          fontSize: 12, color: T.brown, fontFamily: T.serif, fontStyle: 'italic',
          textAlign: 'center', marginBottom: 18, lineHeight: 1.5,
        }}>
          1080×1080 · pronto para Instagram, WhatsApp, e-mail
        </div>

        {/* ações */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <button onClick={handleShare} style={{
            padding: '14px', borderRadius: 12,
            background: T.ink, color: T.cream, border: 0, cursor: 'pointer',
            fontFamily: T.sans, fontSize: 14, fontWeight: 600, letterSpacing: 0.4,
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
          }}>
            <Icon name="share" size={16} color={T.cream}/> Compartilhar
          </button>
          <div style={{ display: 'flex', gap: 8 }}>
            <button onClick={handleDownload} style={{
              flex: 1, padding: '12px', borderRadius: 12,
              background: T.cream, color: T.ink,
              border: `1px solid ${T.hairline}`, cursor: 'pointer',
              fontFamily: T.sans, fontSize: 13, fontWeight: 500,
            }}>Baixar PNG</button>
            <button onClick={handleCopy} style={{
              flex: 1, padding: '12px', borderRadius: 12,
              background: copied ? T.olive : T.cream,
              color: copied ? T.cream : T.ink,
              border: `1px solid ${copied ? T.olive : T.hairline}`, cursor: 'pointer',
              fontFamily: T.sans, fontSize: 13, fontWeight: 500,
            }}>{copied ? '✓ Copiado' : 'Copiar imagem'}</button>
          </div>
          <button onClick={() => { window.location.href = buildNotesMailto(note, book); }} style={{
            padding: '12px', borderRadius: 12,
            background: 'transparent', color: T.brown,
            border: `1px solid ${T.hairline}`, cursor: 'pointer',
            fontFamily: T.sans, fontSize: 13, fontWeight: 500,
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
          }}>
            <Icon name="note" size={15} color={T.terra}/> Enviar por e-mail (texto)
          </button>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// BrandMark — pequeno selo da Marginália para canto das telas
// ─────────────────────────────────────────────────────────────
function BrandMark({ size = 26, opacity = 0.5 }) {
  return (
    <img src="symbol.png" alt="Marginália"
      width={size} height={size}
      style={{
        display: 'block', objectFit: 'contain',
        opacity, flexShrink: 0,
      }}/>
  );
}

function ScreenFoco({ onNav = () => {} }) {
  const [duration, setDuration] = React.useState(25 * 60); // segundos
  const [remaining, setRemaining] = React.useState(25 * 60);
  const [running, setRunning] = React.useState(false);
  const [done, setDone] = React.useState(false);
  const [customMin, setCustomMin] = React.useState('');
  // registro da sessão: ao terminar (ou encerrar antes), grava minutos + página no diário
  const [reg, setReg] = React.useState(false);
  const [regPage, setRegPage] = React.useState('');
  const [saved, setSaved] = React.useState(null);

  const presets = [25, 30, 40, 50];

  React.useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      setRemaining(r => {
        if (r <= 1) {
          clearInterval(id);
          setRunning(false);
          setDone(true);
          // toca um beep curto via Web Audio
          try {
            const ctx = new (window.AudioContext || window.webkitAudioContext)();
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.frequency.value = 528;
            osc.connect(gain); gain.connect(ctx.destination);
            gain.gain.setValueAtTime(0.0001, ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.2, ctx.currentTime + 0.05);
            gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 1.6);
            osc.start(); osc.stop(ctx.currentTime + 1.6);
          } catch {}
          return 0;
        }
        return r - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [running]);

  const start = () => { setDone(false); setRunning(true); };
  const pause = () => setRunning(false);
  const reset = () => { setRunning(false); setRemaining(duration); setDone(false); setReg(false); setSaved(null); };
  const setMinutes = (m) => {
    const s = m * 60;
    setDuration(s); setRemaining(s); setRunning(false); setDone(false);
  };
  const setCustom = () => {
    const m = parseInt(customMin);
    if (m > 0 && m <= 240) setMinutes(m);
  };

  const mm = String(Math.floor(remaining / 60)).padStart(2, '0');
  const ss = String(remaining % 60).padStart(2, '0');
  const pct = duration ? (1 - remaining / duration) * 100 : 0;

  const b = (typeof window.currentBook === 'function' ? window.currentBook() : null) || BOOK_CURRENT;
  const isDemo = !!window.__demoShelf || (typeof BOOK_CURRENT !== 'undefined' && b && b.id === BOOK_CURRENT.id);

  // páginas previstas: pelo SEU ritmo (pág/hora do diário) quando existe; senão ~30 pág/hora
  const stFoco = (typeof MG !== 'undefined' && MG.readingStats) ? MG.readingStats() : null;
  const ppm = (stFoco && stFoco.pagesPerHour) ? stFoco.pagesPerHour / 60 : 0.5;
  const decorrido = duration - remaining;            // segundos
  const elapsedMin = Math.max(1, Math.round(decorrido / 60));
  const paginasNaSessao = Math.round((decorrido / 60) * ppm);
  const totalPaginas = Math.round((duration / 60) * ppm);

  // abrir o registro: ao completar o tempo, sozinho; ou pelo botão "Encerrar e registrar"
  const abrirRegistro = () => { setRunning(false); setRegPage(String((b && b.currentPage) || '')); setReg(true); };
  React.useEffect(() => { if (done && !saved) abrirRegistro(); }, [done]);
  const salvarSessao = (comPagina) => {
    const cur = (b && b.currentPage) || 0;
    const tot = (b && b.pages) || 0;
    let p = comPagina ? (parseInt(regPage, 10) || 0) : 0;
    if (tot && p > tot) p = tot;
    const lidas = p > cur ? p - cur : 0;
    if (typeof MG !== 'undefined' && MG.logReading) MG.logReading(lidas, isDemo ? null : (b && b.id), { minutes: elapsedMin, src: 'foco' });
    if (!isDemo && p > cur && typeof MG !== 'undefined' && MG.updateBook) {
      MG.updateBook(b.id, { currentPage: p, pct: tot ? Math.min(100, Math.round((p / tot) * 100)) : (b.pct || 0) });
    }
    setSaved({ min: elapsedMin, pages: lidas });
    setReg(false); setDone(true);
  };

  return (
    <div style={{ width: '100%', height: '100%', background: T.bone, overflow: 'auto', paddingBottom: 80, position: 'relative' }}>
      <div style={{ padding: '56px 24px 16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
          <button onClick={() => onNav('home')} style={{
            background: 'transparent', border: 0, cursor: 'pointer',
            fontFamily: T.sans, fontSize: 12, color: T.brown, fontWeight: 600,
            letterSpacing: 0.4, textTransform: 'uppercase',
            display: 'flex', alignItems: 'center', gap: 6, padding: 0,
          }}>
            <Icon name="arrowLeft" size={16}/> Voltar
          </button>
          <BrandMark size={22}/>
        </div>
        <div style={{ fontSize: 11, letterSpacing: 1.6, textTransform: 'uppercase', color: T.muted, marginBottom: 6, fontWeight: 600 }}>
          Sessão de leitura
        </div>
        <div style={{ fontFamily: T.serif, fontSize: 30, fontWeight: 400, letterSpacing: -0.6, lineHeight: 1.05 }}>
          Foco <span style={{ fontStyle: 'italic', color: T.terra }}>na página</span>
        </div>
      </div>

      {/* livro como relógio — o "preenchimento" sobe conforme o tempo passa */}
      <div style={{ display: 'flex', justifyContent: 'center', padding: '20px 0' }}>
        <div style={{ position: 'relative', width: 180, height: 260 }}>
          {/* contorno do livro */}
          <div style={{
            position: 'absolute', inset: 0, borderRadius: 4,
            background: T.parchment, border: `1px solid ${T.hairline}`,
            overflow: 'hidden',
            boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.5), 0 8px 24px rgba(0,0,0,0.1)',
          }}>
            {/* preenchimento "tinta" subindo */}
            <div style={{
              position: 'absolute', left: 0, right: 0, bottom: 0,
              height: `${pct}%`,
              background: 'linear-gradient(180deg, rgba(176,83,58,0.30) 0%, rgba(176,83,58,0.50) 100%)',
              transition: 'height 0.9s ease-out',
            }}/>
            {/* sublinhado horizontal a cada quarto — "linhas do livro" */}
            {[...Array(8)].map((_, i) => (
              <div key={i} style={{
                position: 'absolute', left: '12%', right: '12%',
                top: `${10 + i * 11}%`,
                height: 1,
                background: T.hairline,
                opacity: 0.5,
              }}/>
            ))}
          </div>

          {/* tempo restante centralizado */}
          <div style={{
            position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column',
            alignItems: 'center', justifyContent: 'center', pointerEvents: 'none',
          }}>
            <div style={{ marginBottom: 8, opacity: 0.9 }}>
              <Icon name="hourglass" size={22} color={T.terra} strokeWidth={1.5}/>
            </div>
            <div style={{
              fontFamily: T.serif, fontSize: 48, fontWeight: 500,
              color: T.ink,
              fontVariantNumeric: 'tabular-nums', letterSpacing: -1,
            }}>{mm}:{ss}</div>
            <div style={{
              fontSize: 10, letterSpacing: 1.6, textTransform: 'uppercase',
              color: T.muted,
              fontWeight: 600, marginTop: 4,
            }}>
              {done ? 'sessão concluída' : (running ? 'em curso' : 'pronto')}
            </div>
          </div>
        </div>
      </div>

      {/* contexto do livro */}
      <div style={{ textAlign: 'center', padding: '0 24px 14px' }}>
        <div style={{ fontFamily: T.serif, fontSize: 16, fontWeight: 500 }}>{b.title}</div>
        <div style={{ fontFamily: T.serif, fontStyle: 'italic', fontSize: 12, color: T.brown }}>{b.author}</div>
        <div style={{ fontSize: 11, color: T.muted, marginTop: 8, fontFamily: T.serif }}>
          {running || done
            ? <>~{paginasNaSessao} de ~{totalPaginas} páginas no ritmo</>
            : <>~{totalPaginas} páginas previstas nessa sessão</>}
        </div>
      </div>

      {/* duração */}
      <div style={{ padding: '0 24px 16px' }}>
        <div style={{ fontSize: 10, letterSpacing: 1.4, textTransform: 'uppercase', color: T.muted, marginBottom: 8, fontWeight: 600 }}>
          Duração
        </div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {presets.map(m => (
            <button key={m} onClick={() => setMinutes(m)} disabled={running} style={{
              padding: '8px 14px', borderRadius: 999,
              background: duration === m * 60 ? T.ink : 'transparent',
              color: duration === m * 60 ? T.cream : T.brown,
              border: `1px solid ${duration === m * 60 ? T.ink : T.hairline}`,
              fontFamily: T.sans, fontSize: 12, fontWeight: 500,
              cursor: running ? 'not-allowed' : 'pointer',
              opacity: running ? 0.5 : 1,
            }}>{m} min</button>
          ))}
          <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
            <input type="number" value={customMin} onChange={e => setCustomMin(e.target.value)}
              placeholder="…"
              disabled={running}
              style={{
                width: 50, padding: '8px 10px', borderRadius: 999,
                border: `1px solid ${T.hairline}`,
                background: T.cream, color: T.ink,
                fontFamily: T.sans, fontSize: 12, outline: 'none', textAlign: 'center',
              }}/>
            <button onClick={setCustom} disabled={running || !customMin} style={{
              padding: '8px 12px', borderRadius: 999,
              background: 'transparent', color: T.brown,
              border: `1px solid ${T.hairline}`,
              fontFamily: T.sans, fontSize: 11, fontWeight: 600,
              cursor: (running || !customMin) ? 'not-allowed' : 'pointer',
              opacity: (running || !customMin) ? 0.5 : 1,
            }}>min</button>
          </div>
        </div>
      </div>

      {/* controles */}
      <div style={{ padding: '0 24px', display: 'flex', gap: 10 }}>
        {!running && !done && (
          <button onClick={start} style={{
            flex: 1, padding: '14px', borderRadius: 12,
            background: T.ink, color: T.cream, border: 0, cursor: 'pointer',
            fontFamily: T.sans, fontSize: 14, fontWeight: 600,
            letterSpacing: 0.4, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
          }}>
            <Icon name="play" size={14} color={T.cream}/> Começar leitura
          </button>
        )}
        {running && (
          <button onClick={pause} style={{
            flex: 1, padding: '14px', borderRadius: 12,
            background: T.terra, color: T.cream, border: 0, cursor: 'pointer',
            fontFamily: T.sans, fontSize: 14, fontWeight: 600, letterSpacing: 0.4,
          }}>Pausar</button>
        )}
        {!done && !reg && decorrido >= 30 && (
          <button onClick={abrirRegistro} style={{
            padding: '14px 16px', borderRadius: 12,
            background: 'transparent', color: T.olive,
            border: `1px solid ${T.olive}`, cursor: 'pointer',
            fontFamily: T.sans, fontSize: 13, fontWeight: 600,
          }}>Encerrar e registrar</button>
        )}
        {done && !reg && (
          <button onClick={reset} style={{
            flex: 1, padding: '14px', borderRadius: 12,
            background: T.olive, color: T.cream, border: 0, cursor: 'pointer',
            fontFamily: T.sans, fontSize: 14, fontWeight: 600, letterSpacing: 0.4,
          }}>Nova sessão</button>
        )}
        {!running && remaining !== duration && !done && (
          <button onClick={reset} style={{
            padding: '14px 18px', borderRadius: 12,
            background: 'transparent', color: T.brown,
            border: `1px solid ${T.hairline}`, cursor: 'pointer',
            fontFamily: T.sans, fontSize: 13, fontWeight: 500,
          }}>Reiniciar</button>
        )}
      </div>

      {/* registro da sessão → diário (minutos + páginas) */}
      {reg && (
        <div style={{ margin: '16px 24px 0', background: T.cream, border: `1px solid ${T.hairline}`, borderRadius: 12, padding: '14px 16px' }}>
          <div style={{ fontSize: 10, letterSpacing: 1.4, textTransform: 'uppercase', color: T.muted, fontWeight: 600, marginBottom: 6 }}>Registrar a sessão</div>
          <div style={{ fontFamily: T.serif, fontSize: 16, color: T.ink, marginBottom: 10 }}>
            <strong style={{ color: T.terra }}>{elapsedMin} min</strong> com o livro. Em que página parou?
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 13, fontFamily: T.serif }}>pág</span>
            <input type="number" value={regPage} onChange={e => setRegPage(e.target.value)} autoFocus inputMode="numeric"
              onKeyDown={e => { if (e.key === 'Enter') salvarSessao(true); }}
              placeholder={String((b && b.currentPage) || 0)}
              style={{ width: 80, padding: '8px 10px', border: `1px solid ${T.hairline}`, borderRadius: 8, background: T.bone, color: T.ink, fontFamily: T.sans, fontSize: 14 }}/>
            {b && b.pages ? <span style={{ fontSize: 12, color: T.muted }}>/ {b.pages}</span> : null}
            <button onClick={() => salvarSessao(true)} style={{ background: T.terra, color: T.cream, border: 0, borderRadius: 8, padding: '9px 14px', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>Registrar</button>
            <button onClick={() => salvarSessao(false)} style={{ background: 'transparent', color: T.muted, border: 0, padding: '9px 6px', fontSize: 12, cursor: 'pointer', textDecoration: 'underline' }}>só o tempo</button>
          </div>
          <div style={{ marginTop: 8, fontSize: 11, color: T.muted, fontFamily: T.serif, fontStyle: 'italic' }}>
            Entra no "Li hoje" e atualiza o "Onde estou" do livro.
          </div>
        </div>
      )}
      {saved && (
        <div style={{ margin: '16px 24px 0', textAlign: 'center', fontFamily: T.serif, fontSize: 14, color: T.olive }}>
          ✓ Registrado: {saved.min} min{saved.pages ? ` · ${saved.pages} ${saved.pages === 1 ? 'página' : 'páginas'}` : ''}.
        </div>
      )}

      <div style={{ padding: '20px 24px 0', textAlign: 'center', fontSize: 11, color: T.muted, fontFamily: T.serif, fontStyle: 'italic' }}>
        O livro se preenche conforme o tempo passa. <br/>
        Ao terminar, registre a sessão — ela conta no seu dia.
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// ScreenLibrary — três visões sobre o MESMO livro: Estante (premente) ·
// Catálogo (Minha biblioteca) · Desejos. Abre na Estante. As visões derivam
// dos eixos owned × status via window.libraryViews (ver data.jsx).
// ─────────────────────────────────────────────────────────────
function ScreenLibrary({ onNav = () => {} }) {
  const [tab, setTab] = React.useState('estante'); // estante | catalogo | desejos
  const all = window.BOOKS || [];
  const V = (typeof window.libraryViews === 'function')
    ? window.libraryViews(all)
    : { estante: all, catalogo: all, desejos: [], dormem: [], lendo: [], quero: [], lidos: [] };
  // Estante (premente) e Desejos ficam aqui em abas (listas curtas). O Acervo,
  // que pode crescer pra milhares, ganha PÁGINA PRÓPRIA (rota 'acervo'), aberta
  // pelo cartão-link abaixo — assim esta página não vira uma lista gigante.
  const tabs = [
    { id: 'estante', l: 'Estante', n: V.estante.length },
    { id: 'desejos', l: 'Desejos', n: V.desejos.length },
  ];
  return (
    <div style={{ width: '100%', height: '100%', background: T.bone, overflow: 'auto', paddingBottom: 120 }}>
      <div style={{ padding: '56px 24px 0' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <div style={{ fontSize: 11, letterSpacing: 1.6, textTransform: 'uppercase', color: T.muted, fontWeight: 600 }}>Sua biblioteca</div>
          <BrandMark size={22}/>
        </div>
        <div style={{ display: 'flex', gap: 6, background: T.cream, border: `1px solid ${T.hairline}`, borderRadius: 12, padding: 4 }}>
          {tabs.map(t => {
            const on = tab === t.id;
            return (
              <button key={t.id} onClick={() => setTab(t.id)} style={{ flex: 1, padding: '9px 6px', borderRadius: 9, border: 0, cursor: 'pointer', background: on ? T.terra : 'transparent', color: on ? T.cream : T.brown, fontFamily: T.sans, fontSize: 12.5, fontWeight: 600, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
                {t.l}<span style={{ fontSize: 10, fontFamily: T.mono, opacity: 0.75, fontVariantNumeric: 'tabular-nums' }}>{t.n}</span>
              </button>
            );
          })}
        </div>
        {/* cartão-link pro acervo (página própria) */}
        <button onClick={() => onNav('acervo')} style={{
          width: '100%', marginTop: 10, display: 'flex', alignItems: 'center', gap: 12,
          background: T.cream, border: `1px solid ${T.hairline}`, borderRadius: 12,
          padding: '12px 14px', cursor: 'pointer', textAlign: 'left',
        }}>
          <span style={{ width: 34, height: 34, borderRadius: 9, background: 'rgba(176,83,58,0.12)', color: T.terra, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <Icon name="stack" size={18} color={T.terra}/>
          </span>
          <span style={{ flex: 1, minWidth: 0 }}>
            <span style={{ display: 'block', fontFamily: T.serif, fontSize: 15, fontWeight: 500, color: T.ink }}>Meu acervo</span>
            <span style={{ display: 'block', fontSize: 11.5, color: T.muted }}>
              {V.catalogo.length} {V.catalogo.length === 1 ? 'livro' : 'livros'}{(V.catalogo.length - V.dormem.length) > 0 ? ` · ${V.catalogo.length - V.dormem.length} na estante` : ''}{V.dormem.length > 0 ? ` · ${V.dormem.length} ${V.dormem.length === 1 ? 'adormecido' : 'adormecidos'}` : ''}
            </span>
          </span>
          <Icon name="arrowRight" size={16} color={T.terra}/>
        </button>
        {/* cartão-link pra retrospectiva (some na vitrine de exemplos) */}
        {!(typeof window !== 'undefined' && window.__demoShelf) && (
          <button onClick={() => onNav('retrospectiva')} style={{
            width: '100%', marginTop: 8, display: 'flex', alignItems: 'center', gap: 12,
            background: T.cream, border: `1px solid ${T.hairline}`, borderRadius: 12,
            padding: '12px 14px', cursor: 'pointer', textAlign: 'left',
          }}>
            <span style={{ width: 34, height: 34, borderRadius: 9, background: 'rgba(176,83,58,0.12)', color: T.terra, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, fontSize: 16 }}>✨</span>
            <span style={{ flex: 1, minWidth: 0 }}>
              <span style={{ display: 'block', fontFamily: T.serif, fontSize: 15, fontWeight: 500, color: T.ink }}>Seu ano em livros</span>
              <span style={{ display: 'block', fontSize: 11.5, color: T.muted }}>retrospectiva de leitura</span>
            </span>
            <Icon name="arrowRight" size={16} color={T.terra}/>
          </button>
        )}
        {/* cartão-link pro Mundo em Livros (globo dos países lidos) */}
        {!(typeof window !== 'undefined' && window.__demoShelf) && typeof ScreenMundo !== 'undefined' && (
          <button onClick={() => onNav('mundo')} style={{
            width: '100%', marginTop: 8, display: 'flex', alignItems: 'center', gap: 12,
            background: T.cream, border: `1px solid ${T.hairline}`, borderRadius: 12,
            padding: '12px 14px', cursor: 'pointer', textAlign: 'left',
          }}>
            <span style={{ width: 34, height: 34, borderRadius: 9, background: 'rgba(176,83,58,0.12)', color: T.terra, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <Icon name="globe" size={18} color={T.terra}/>
            </span>
            <span style={{ flex: 1, minWidth: 0 }}>
              <span style={{ display: 'block', fontFamily: T.serif, fontSize: 15, fontWeight: 500, color: T.ink }}>O Mundo em Livros</span>
              <span style={{ display: 'block', fontSize: 11.5, color: T.muted }}>os países que você já conquistou lendo</span>
            </span>
            <Icon name="arrowRight" size={16} color={T.terra}/>
          </button>
        )}
      </div>
      {tab === 'estante' && <EstanteView all={all} V={V} onNav={onNav}/>}
      {tab === 'desejos' && <DesejosView all={all} V={V} onNav={onNav}/>}
      <BackupPanel/>
    </div>
  );
}

// ── Visão 1: Estante de leitura (premente, curada, COM capa) ──
function EstanteView({ all, V, onNav = () => {} }) {
  const [filter, setFilter] = React.useState('all');
  const [view, setView] = React.useState('grid'); // grid | list
  const [sort, setSort] = React.useState('added'); // added | title | progress
  const [query, setQuery] = React.useState('');
  const [showAllRead, setShowAllRead] = React.useState(false);
  const READ_CAP = 20;
  const shelf = V.estante; // só os "acesos" (status ≠ null); os dormentes vivem no catálogo
  const demo = (typeof window !== 'undefined' && window.__demoShelf);

  // estatísticas — na vitrine (estante vazia, exemplos) os números de leitura ficam zerados
  const stats = React.useMemo(() => {
    const counted = (typeof window !== 'undefined' && window.__demoShelf) ? [] : all;
    const thisYear = parseInt(hojeLocalISO().slice(0, 4), 10);
    // mesma regra da Estante e da Retrospectiva (retroYearOf): fim, início ou
    // ano marcado — lido sem ano nenhum não conta (nunca se inventa data)
    const lidosNoAno = counted.filter(b => b.status === 'read' && retroYearOf(b) === thisYear).length;
    const totalLidos = counted.filter(b => b.status === 'read').length;
    const paginasAtravessadas = counted.reduce((sum, b) => {
      if (b.status === 'read') return sum + (b.pages || 0);
      if (b.status === 'reading') return sum + (b.currentPage || Math.round((b.pct || 0) * (b.pages || 0) / 100));
      return sum;
    }, 0);
    return { lidosNoAno, totalLidos, paginasAtravessadas, total: all.length };
  }, [all]);

  // ordenação
  const sortFn = {
    added: (a, b) => (b.addedAt || '').localeCompare(a.addedAt || ''),
    title: (a, b) => (a.title || '').localeCompare(b.title || '', 'pt-BR'),
    progress: (a, b) => (b.pct || 0) - (a.pct || 0),
  }[sort];

  // busca — dentro da estante (os dormentes ficam no catálogo)
  const q = buscaNorm(query.trim());
  const matches = q
    ? shelf.filter(b =>
        buscaNorm(b.title).includes(q) ||
        buscaNorm(b.author).includes(q) ||
        buscaNorm(b.theme).includes(q))
    : shelf;

  // filtro Nobel corta TRANSVERSALMENTE (mantém as seções por status,
  // mas só com os livros de autores laureados — campo b.nobel)
  const pool = filter === 'nobel' ? matches.filter(b => b.nobel) : matches;

  // Lidos é curado/curto: só os do ANO corrente (os anteriores moram na
  // Retrospectiva — a virada do ano recolhe as capas); ~20 à vista, "ver mais"
  // expande no lugar. Lido sem ano conta como do ano em que foi marcado.
  // Buscando, valem todos os anos (pra achar um lido antigo pela estante).
  const anoCorrente = parseInt(hojeLocalISO().slice(0, 4), 10);
  const doAnoCorrente = (b) => {
    const y = retroYearOf(b);
    if (y) return y === anoCorrente;
    return parseInt(String(b.updatedAt || '').slice(0, 4), 10) === anoCorrente;
  };
  const allRead = pool.filter(b => b.status === 'read');
  const readBooks = [...(q ? allRead : allRead.filter(doAnoCorrente))].sort(sortFn);
  const lidosAnteriores = q ? 0 : allRead.length - readBooks.length;
  const readShown = showAllRead ? readBooks : readBooks.slice(0, READ_CAP);
  // total do ANO corrente (mesma conta da Retrospectiva: estante + lidos do acervo),
  // mesmo que só as últimas capas fiquem à vista
  const lidosNoAno = window.__demoShelf ? 0 : (window.BOOKS || []).filter(b => b && !b.deleted
    && (b.status === 'read' || (((typeof window.bookMark === 'function') ? window.bookMark(b) : b.mark) === 'read'))
    && retroYearOf(b) === anoCorrente).length;

  const sections = [
    { id: 'reading', label: 'Lendo agora', accent: T.terra,
      books: [...pool.filter(b => b.status === 'reading')].sort(sortFn) },
    { id: 'tbr', label: 'Quero ler', accent: T.ochre,
      books: [...pool.filter(b => b.status === 'tbr')].sort(sortFn) },
    { id: 'paused', label: 'Pausados', accent: T.muted,
      books: [...pool.filter(b => b.status === 'paused')].sort(sortFn) },
    { id: 'read', label: 'Lidos recentes', accent: T.olive,
      books: readShown, more: readBooks.length - readShown.length,
      total: readBooks.length, countLabel: lidosNoAno > 0 ? `${lidosNoAno} em ${anoCorrente}` : null },
  ].filter(s => s.books.length > 0);

  const filters = [
    { id: 'all', l: 'Tudo' },
    { id: 'reading', l: 'Lendo' },
    { id: 'tbr', l: 'Quero ler' },
    { id: 'read', l: 'Lidos' },
    // só aparece quando a estante tem laureados
    ...(shelf.some(b => b.nobel) ? [{ id: 'nobel', l: '🏅 Nobel' }] : []),
  ];

  const visibleSections = (filter === 'all' || filter === 'nobel')
    ? sections
    : sections.filter(s => s.id === filter);

  return (
    <>
      <div style={{ padding: '14px 24px 2px' }}>
        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 10 }}>
          <div style={{ fontFamily: T.serif, fontSize: 28, fontWeight: 400, letterSpacing: -0.6, lineHeight: 1.05 }}>
            <span style={{ fontVariantNumeric: 'tabular-nums' }}>{shelf.length}</span>{' '}
            <span style={{ fontStyle: 'italic', color: T.terra }}>{demo ? 'exemplos' : 'na estante'}</span>
          </div>
          <button onClick={() => setView(view === 'grid' ? 'list' : 'grid')} style={{
            background: 'transparent', border: `1px solid ${T.hairline}`, borderRadius: 8,
            padding: '6px 8px', cursor: 'pointer', color: T.brown,
          }}>
            <Icon name={view === 'grid' ? 'list' : 'grid'} size={16}/>
          </button>
        </div>
        <div style={{ fontFamily: T.serif, fontStyle: 'italic', fontSize: 13, color: T.terra, marginTop: 2 }}>O que pede presença agora.</div>
      </div>

      {/* estatísticas */}
      <div style={{
        margin: '6px 24px 14px', padding: '14px 16px',
        background: T.cream, border: `1px solid ${T.hairline}`, borderRadius: 12,
        display: 'flex', justifyContent: 'space-between', gap: 14,
      }}>
        <Stat n={stats.lidosNoAno} label={`lidos em ${new Date().getFullYear()}`} accent={T.olive}/>
        <Stat n={stats.totalLidos} label="lidos no total" accent={T.terra}/>
        <Stat n={stats.paginasAtravessadas.toLocaleString('pt-BR')} label="páginas atravessadas" accent={T.ochre} small/>
      </div>

      {/* busca */}
      <div style={{ padding: '0 24px 10px', position: 'relative' }}>
        <div style={{
          position: 'absolute', left: 36, top: '50%', transform: 'translateY(-50%)',
          color: T.muted, pointerEvents: 'none',
        }}>
          <Icon name="search" size={14} color={T.muted}/>
        </div>
        <input value={query} onChange={e => setQuery(e.target.value)}
          placeholder="buscar por título, autor, tema…"
          style={{
            width: '100%', padding: '10px 14px 10px 38px', border: `1px solid ${T.hairline}`,
            borderRadius: 999, background: T.paper, color: T.ink,
            fontFamily: T.sans, fontSize: 13, outline: 'none',
          }}/>
      </div>

      {/* filtros + ordenação */}
      <div style={{ padding: '4px 24px 0', display: 'flex', gap: 6, overflowX: 'auto', alignItems: 'center' }}>
        {filters.map(f => {
          const active = filter === f.id;
          const count = f.id === 'all' ? all.length
            : f.id === 'nobel' ? all.filter(b => b.nobel).length
            : (((x) => x ? (x.total != null ? x.total : x.books.length) : 0)(sections.find(s => s.id === f.id)));
          return (
            <button key={f.id} onClick={() => setFilter(f.id)} style={{
              padding: '8px 12px', borderRadius: 999, flexShrink: 0,
              background: active ? T.ink : 'transparent',
              color: active ? T.cream : T.brown,
              border: `1px solid ${active ? T.ink : T.hairline}`,
              fontFamily: T.sans, fontSize: 12, fontWeight: 500, cursor: 'pointer',
              display: 'inline-flex', alignItems: 'center', gap: 6,
            }}>
              {f.l}
              <span style={{ fontSize: 10, fontFamily: T.mono, opacity: 0.7, fontVariantNumeric: 'tabular-nums' }}>
                {count}
              </span>
            </button>
          );
        })}
        <div style={{ flex: 1 }}/>
        <select value={sort} onChange={e => setSort(e.target.value)} style={{
          padding: '8px 10px', borderRadius: 999, background: 'transparent',
          border: `1px solid ${T.hairline}`, color: T.brown,
          fontFamily: T.sans, fontSize: 11, fontWeight: 500, cursor: 'pointer',
          flexShrink: 0,
        }}>
          <option value="added">Adicionado</option>
          <option value="title">Título A→Z</option>
          <option value="progress">Progresso</option>
        </select>
      </div>

      {/* sections */}
      <div style={{ padding: '20px 0 0' }}>
        {/* Vitrine: estante ainda sem livros próprios → mostra os exemplos com
            um convite claro pra começar a estante de verdade (os exemplos saem
            de cena quando a leitora acrescenta o primeiro livro dela). */}
        {(typeof window !== 'undefined' && window.__demoShelf && !q) && (
          <div style={{ margin: '0 24px 4px', padding: '16px 18px', background: T.cream, border: `1px solid ${T.hairline}`, borderRadius: 14, textAlign: 'center', fontFamily: T.serif }}>
            <div style={{ fontSize: 10, letterSpacing: 1.4, textTransform: 'uppercase', color: T.terra, fontWeight: 700, marginBottom: 6 }}>✦ Estante de exemplo</div>
            <div style={{ fontSize: 14, lineHeight: 1.55, color: T.brown, maxWidth: 340, margin: '0 auto 14px' }}>
              Estes livros são só uma amostra, para você ver a Marginália por dentro. Acrescente o primeiro livro <em>seu</em> — os exemplos saem de cena e a estante passa a ser sua.
            </div>
            <button
              onClick={() => { if (typeof window.__alimentar === 'function') window.__alimentar(); else if (typeof window.__editBook === 'function') window.__editBook({}); }}
              style={{ padding: '11px 20px', borderRadius: 10, border: 0, background: T.ink, color: T.cream, fontFamily: T.sans, fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>
              Começar a minha estante
            </button>
          </div>
        )}
        {visibleSections.length === 0 && (
          // tem livros, mas a busca/filtro atual não devolveu nada
          <div style={{ padding: '40px 24px', textAlign: 'center', color: T.muted, fontFamily: T.serif, fontStyle: 'italic' }}>
            {q ? `Nada encontrado para "${q}".`
               : filter === 'nobel' ? 'Nenhum laureado do Nobel na sua estante ainda.'
               : 'A estante está em silêncio. Tire a poeira de um livro do acervo para trazê-lo aqui.'}
          </div>
        )}
        {visibleSections.map(s => (
          <React.Fragment key={s.id}>
            <LibrarySection section={s} view={view}/>
            {s.id === 'read' && s.more > 0 && !showAllRead && (
              <div style={{ padding: '0 24px 22px', marginTop: -12 }}>
                <button onClick={() => setShowAllRead(true)} style={{
                  width: '100%', padding: '10px', borderRadius: 10, background: 'transparent',
                  border: `1px solid ${T.hairline}`, color: T.brown, fontFamily: T.sans,
                  fontSize: 12, fontWeight: 600, cursor: 'pointer',
                  display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                }}>
                  <Icon name="chevron" size={13}/> ver mais {s.more} {s.more === 1 ? 'lido' : 'lidos'}
                </button>
              </div>
            )}
          </React.Fragment>
        ))}
        {lidosAnteriores > 0 && (filter === 'all' || filter === 'nobel' || filter === 'read') && (
          <div style={{ padding: '0 24px 22px', marginTop: visibleSections.some(x => x.id === 'read') ? -12 : 8 }}>
            <button onClick={() => onNav('retrospectiva')} style={{
              background: 'none', border: 'none', padding: 0, cursor: 'pointer',
              color: T.muted, fontFamily: T.serif, fontStyle: 'italic', fontSize: 12.5,
            }}>
              {lidosAnteriores} {lidosAnteriores === 1 ? 'lido de anos anteriores está' : 'lidos de anos anteriores estão'} na Retrospectiva →
            </button>
          </div>
        )}
      </div>
    </>
  );
}

// ── Linha compacta (catálogo / desejos): SEM capa, só título + autor ──
// Marca de status à esquerda quando showStatus (dorme · em leitura · lido).
// rótulo da MARCA de leitura do acervo (registrada fora da estante, ex.: pela /nobel/)
const MARK_LABEL = { tbr: 'quero ler', reading: 'lendo', read: 'lido' };
function CatalogRow({ b, showStatus = false, right = null }) {
  const open = () => { if (typeof window.__openBook === 'function') window.__openBook(b); };
  let mark = { ic: 'bookmark', c: T.muted };
  if (showStatus) {
    mark = b.status === 'read' ? { ic: 'check', c: T.olive }
      : (b.status === 'reading' || b.status === 'paused') ? { ic: 'reading', c: T.terra }
      : b.status === 'tbr' ? { ic: 'bookmark', c: T.terra }
      : { ic: 'moon', c: T.muted };
  }
  const rmark = (typeof window.bookMark === 'function') ? window.bookMark(b) : null;
  return (
    <div onClick={open} style={{ display: 'flex', gap: 11, alignItems: 'center', padding: '11px 0', borderBottom: `1px solid ${T.hairlineSoft}`, cursor: 'pointer' }}>
      <Icon name={mark.ic} size={15} color={mark.c}/>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontFamily: T.serif, fontSize: 14, fontWeight: 500, lineHeight: 1.2, color: T.ink }}>
          {b.title}{b.nobel && <NobelMark nobel={b.nobel} size={11}/>}
        </div>
        <div style={{ fontFamily: T.serif, fontStyle: 'italic', fontSize: 11, color: T.brown, marginTop: 1 }}>
          {b.author || 'autor desconhecido'}{b.year ? ` · ${b.year}` : ''}
        </div>
      </div>
      {rmark && (
        <span style={{ flexShrink: 0, fontFamily: T.sans, fontSize: 9.5, fontWeight: 600, letterSpacing: 0.3, textTransform: 'uppercase', color: rmark === 'read' ? T.olive : T.terra, border: `1px solid ${rmark === 'read' ? T.olive : T.terra}`, borderRadius: 999, padding: '2px 7px', opacity: 0.85 }}>
          {MARK_LABEL[rmark] || rmark}
        </span>
      )}
      {right}
    </div>
  );
}

// ── Corpo compartilhado do "alimentar": busca por autor/título e insere SEM
// capa, OU à mão. owned=true → acervo (Minha biblioteca); owned=false → desejos.
// Fica aberto após inserir, pra emendar vários. A capa só nasce depois, no
// ritual "tirar a poeira" (a estante é a única visão com capa).
// Reusado por dois invólucros: AlimentarPanel (inline, no Acervo/Desejos) e
// AlimentarSheet (overlay aberto pelo "+" da página principal). `onClose` fecha
// o invólucro (colapsa o inline ou dispensa o sheet) — também é o que dispara
// quando o destino "Estante" abre o "tirar a poeira".
function AlimentarForm({ owned = true, defaultDest, onClose = () => {} }) {
  const [mode, setMode] = React.useState('autor'); // autor | titulo | mao
  const [q, setQ] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [results, setResults] = React.useState(null);
  const [mt, setMt] = React.useState('');
  const [ma, setMa] = React.useState('');
  const [done, setDone] = React.useState([]); // chaves inseridas nesta sessão do painel
  // destino do livro ao inserir. O padrão segue o contexto (Acervo → adormecido,
  // Desejos → desejo, página principal → estante), mas a leitora escolhe a cada
  // vez. "Estante" é a única que pede capa: insere adormecido e abre o "tirar a
  // poeira" pra acender com capa.
  const [dest, setDest] = React.useState(defaultDest || (owned ? 'acervo' : 'desejo'));

  const norm = (s) => (s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  const keyOf = (t, a) => norm(t) + '|' + norm(a || '');
  const existing = new Set((window.BOOKS || []).map(b => keyOf(b.title, b.author)));
  const noun = owned ? 'acervo' : 'lista de desejos';
  const DESTINOS = [
    { id: 'estante', l: 'Estante',   sub: 'com capa',   ic: 'book' },
    { id: 'quero',   l: 'Quero ler', sub: 'no acervo',  ic: 'bookmark' },
    { id: 'acervo',  l: 'Acervo',    sub: 'adormecido', ic: 'moon' },
    { id: 'lido',    l: 'Lido',      sub: 'no acervo',  ic: 'check' },
    { id: 'desejo',  l: 'Desejo',    sub: 'lista',      ic: 'sparkle' },
  ];
  const destEntrou = { estante: 'na estante', quero: 'no acervo · quero ler', acervo: 'no acervo · adormecidos', lido: 'no acervo · lidos', desejo: 'na lista de desejos' };

  const search = async () => {
    if (!q.trim() || typeof Sources === 'undefined') return;
    setBusy(true); setResults(null);
    try {
      const list = mode === 'autor'
        ? await Sources.searchByAuthor(q.trim(), 20)
        : await Sources.searchByTitle(q.trim(), 12);
      setResults(list || []);
    } catch { setResults([]); }
    finally { setBusy(false); }
  };

  const insert = (title, author, extra = {}) => {
    if (typeof MG === 'undefined' || !MG.addBook) return;
    const k = keyOf(title, author);
    if (!String(title || '').trim() || existing.has(k) || done.includes(k)) return;
    const id = (title || 'livro').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 30) + '-' + Date.now().toString(36).slice(-4);
    const base = {
      id, title: String(title).trim(), author: String(author || '').trim(),
      year: extra.year || null, pages: extra.pages || null, isbn: extra.isbn || null,
      tone: ['terra', 'olive', 'ochre', 'sage', 'ink'][Math.floor(Math.random() * 5)],
      addedAt: new Date().toISOString(),
    };
    // Estante (status real, COM capa): insere adormecido e abre o "tirar a poeira",
    // que escolhe a capa e acende o livro na estante. Nunca cai sem capa na estante.
    if (dest === 'estante') {
      const book = { ...base, owned: true, status: null, mark: null, cover: null };
      MG.addBook(book);
      setDone(d => [...d, k]);
      if (typeof window.__tirarPoeira === 'function') { window.__tirarPoeira(book); onClose(); }
      return;
    }
    // Acervo (sem capa): posse + etiqueta de leitura conforme o destino.
    const byDest = {
      quero:  { owned: true,  status: null, mark: 'tbr' },
      acervo: { owned: true,  status: null, mark: null },
      lido:   { owned: true,  status: null, mark: 'read' },
      desejo: { owned: false, status: null, mark: null },
    };
    MG.addBook({ ...base, cover: null, ...(byDest[dest] || byDest.acervo) });
    setDone(d => [...d, k]);
  };

  const insertManual = () => { if (mt.trim()) { insert(mt, ma); setMt(''); setMa(''); } };

  return (
    <div style={{ background: T.cream, border: `1px solid ${T.hairline}`, borderRadius: 14, padding: '14px 14px 16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
          <div style={{ fontFamily: T.serif, fontSize: 15, fontWeight: 500 }}>Adicionar um livro</div>
          <button onClick={() => { setResults(null); setQ(''); setDone([]); onClose(); }} style={{ background: 'transparent', border: 0, cursor: 'pointer', color: T.muted, padding: 4 }} aria-label="fechar">
            <Icon name="x" size={16}/>
          </button>
        </div>

        {/* destino — pra onde o livro vai ao ser inserido */}
        <div style={{ marginBottom: 12 }}>
          <div style={{ fontSize: 10, letterSpacing: 1.4, textTransform: 'uppercase', color: T.muted, marginBottom: 7, fontWeight: 600 }}>Para onde vai</div>
          <div style={{ display: 'flex', gap: 6, overflowX: 'auto', paddingBottom: 4, marginLeft: -2, marginRight: -2, paddingLeft: 2, paddingRight: 2 }}>
            {DESTINOS.map(d => {
              const on = dest === d.id;
              return (
                <button key={d.id} onClick={() => setDest(d.id)} style={{ flex: '1 0 auto', minWidth: 64, padding: '8px 9px', borderRadius: 11, border: `1px solid ${on ? T.terra : T.hairline}`, background: on ? T.terra : 'transparent', color: on ? T.cream : T.brown, fontFamily: T.sans, cursor: 'pointer', display: 'inline-flex', flexDirection: 'column', alignItems: 'center', gap: 3 }}>
                  <Icon name={d.ic} size={15} color={on ? T.cream : (d.id === 'estante' ? T.terra : T.brown)}/>
                  <span style={{ fontSize: 11.5, fontWeight: 600, lineHeight: 1 }}>{d.l}</span>
                  <span style={{ fontSize: 9, opacity: 0.8, lineHeight: 1 }}>{d.sub}</span>
                </button>
              );
            })}
          </div>
          {dest === 'estante' && (
            <div style={{ fontSize: 10.5, color: T.terraDeep, fontFamily: T.serif, fontStyle: 'italic', marginTop: 6 }}>
              Ao adicionar, abre o "tirar a poeira" para você escolher a capa.
            </div>
          )}
        </div>

        <div style={{ display: 'flex', gap: 6, marginBottom: 10 }}>
          {[{ id: 'autor', l: 'Por autor', ic: 'user' }, { id: 'titulo', l: 'Por título', ic: 'book' }, { id: 'mao', l: 'À mão', ic: 'pen' }].map(m => {
            const on = mode === m.id;
            return (
              <button key={m.id} onClick={() => { setMode(m.id); setResults(null); }} style={{ flex: 1, padding: '7px 4px', borderRadius: 9, border: `1px solid ${on ? T.terra : T.hairline}`, background: on ? T.terra : 'transparent', color: on ? T.cream : T.brown, fontFamily: T.sans, fontSize: 11.5, fontWeight: 600, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 5 }}>
                <Icon name={m.ic} size={12} color={on ? T.cream : T.brown}/> {m.l}
              </button>
            );
          })}
        </div>

        {mode === 'mao' ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <input value={mt} onChange={e => setMt(e.target.value)} placeholder="título"
              style={{ padding: '10px 12px', border: `1px solid ${T.hairline}`, borderRadius: 9, background: T.paper, color: T.ink, fontFamily: T.sans, fontSize: 13, outline: 'none' }}/>
            <input value={ma} onChange={e => setMa(e.target.value)} onKeyDown={e => e.key === 'Enter' && insertManual()} placeholder="autor"
              style={{ padding: '10px 12px', border: `1px solid ${T.hairline}`, borderRadius: 9, background: T.paper, color: T.ink, fontFamily: T.sans, fontSize: 13, outline: 'none' }}/>
            <button onClick={insertManual} disabled={!mt.trim()} style={{ padding: '10px', borderRadius: 9, border: 0, background: T.ink, color: T.cream, fontFamily: T.sans, fontSize: 12.5, fontWeight: 600, cursor: 'pointer', opacity: mt.trim() ? 1 : 0.5 }}>Inserir</button>
          </div>
        ) : (
          <div style={{ display: 'flex', gap: 7 }}>
            <input value={q} onChange={e => setQ(e.target.value)} onKeyDown={e => e.key === 'Enter' && search()}
              placeholder={mode === 'autor' ? 'nome do autor (ex.: José Saramago)' : 'título do livro'}
              style={{ flex: 1, padding: '10px 12px', border: `1px solid ${T.hairline}`, borderRadius: 9, background: T.paper, color: T.ink, fontFamily: T.sans, fontSize: 13, outline: 'none' }}/>
            <button onClick={search} disabled={busy || !q.trim()} style={{ background: T.ink, color: T.cream, border: 0, borderRadius: 9, padding: '0 16px', fontFamily: T.sans, fontSize: 12, fontWeight: 600, cursor: busy ? 'wait' : 'pointer', opacity: (busy || !q.trim()) ? 0.6 : 1 }}>{busy ? '…' : 'Buscar'}</button>
          </div>
        )}

        {mode !== 'mao' && results && (
          <div style={{ marginTop: 12 }}>
            {results.length === 0 ? (
              <div style={{ fontSize: 12.5, color: T.muted, fontStyle: 'italic', fontFamily: T.serif, padding: '8px 0' }}>Nada encontrado. Tente outra busca — ou use "À mão".</div>
            ) : (
              <>
                <div style={{ fontSize: 10.5, color: T.muted, marginBottom: 4, fontFamily: T.sans }}>{results.length} {results.length === 1 ? 'título' : 'títulos'} · toque no livro para adicionar — pode adicionar vários</div>
                {results.map((r, i) => {
                  const k = keyOf(r.title, r.author);
                  const inside = existing.has(k) || done.includes(k);
                  const foreign = r.lang && r.lang !== 'pt';
                  return (
                    <button key={i} onClick={() => { if (!inside) insert(r.title, r.author, { year: r.year, pages: r.pages, isbn: r.isbn }); }} disabled={inside}
                      style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 10, padding: '11px 2px', borderBottom: `1px solid ${T.hairlineSoft}`, background: 'transparent', border: 0, textAlign: 'left', cursor: inside ? 'default' : 'pointer', opacity: foreign ? 0.6 : 1 }}>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontFamily: T.serif, fontSize: 13.5, fontWeight: 500, lineHeight: 1.2, color: T.ink }}>
                          {r.title}{foreign && <span style={{ fontSize: 9.5, color: '#9a7b54', border: '1px solid rgba(154,123,84,.4)', borderRadius: 10, padding: '1px 6px', marginLeft: 6 }}>{String(r.lang || '').toUpperCase()}</span>}
                        </div>
                        <div style={{ fontSize: 10.5, color: T.muted, fontFamily: T.sans, marginTop: 1 }}>
                          {mode === 'autor' ? (r.year || '') : ((r.author || 'autor desconhecido') + (r.year ? ` · ${r.year}` : ''))}
                        </div>
                      </div>
                      {inside ? (
                        <span style={{ flexShrink: 0, display: 'inline-flex', alignItems: 'center', gap: 4, fontFamily: T.sans, fontSize: 11, fontWeight: 600, color: T.terra }}>
                          <Icon name="check" size={14} color={T.terra}/> adicionado
                        </span>
                      ) : (
                        <span style={{ flexShrink: 0, display: 'inline-flex', alignItems: 'center', gap: 5, background: T.terra, color: T.cream, borderRadius: 999, padding: '7px 13px', fontFamily: T.sans, fontSize: 11.5, fontWeight: 600 }}>
                          <Icon name="plus" size={13} color={T.cream}/> Adicionar
                        </span>
                      )}
                    </button>
                  );
                })}
              </>
            )}
          </div>
        )}

        {done.length > 0 && (
          <div style={{ marginTop: 12, display: 'flex', alignItems: 'center', gap: 7, background: 'rgba(176,83,58,0.1)', borderRadius: 9, padding: '8px 11px' }}>
            <Icon name="check" size={14} color={T.terra}/>
            <span style={{ fontSize: 11.5, color: T.terraDeep, fontFamily: T.sans }}>
              {done.length} {done.length === 1 ? 'livro entrou' : 'livros entraram'} {destEntrou[dest] || 'no acervo'}
            </span>
          </div>
        )}
    </div>
  );
}

// Invólucro inline (no Acervo/Desejos): botão que expande o formulário no lugar.
function AlimentarPanel({ owned = true }) {
  const [open, setOpen] = React.useState(false);
  if (!open) {
    return (
      <div style={{ padding: '14px 24px 0' }}>
        <button onClick={() => setOpen(true)} style={{ width: '100%', padding: '12px', borderRadius: 12, background: T.terra, color: T.cream, border: 0, fontFamily: T.sans, fontSize: 13, fontWeight: 600, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 7 }}>
          <Icon name="plus" size={16} color={T.cream}/> {owned ? 'Acrescentar ao acervo' : 'Acrescentar um desejo'}
        </button>
      </div>
    );
  }
  return (
    <div style={{ padding: '14px 24px 0' }}>
      <AlimentarForm owned={owned} onClose={() => setOpen(false)}/>
    </div>
  );
}

// Invólucro em overlay (aberto pelo "+" da página principal): o MESMO formulário
// num bottom-sheet. Destino padrão "Estante" — preserva o gesto histórico do "+"
// (acrescentar à estante, com capa pelo "tirar a poeira"), mas agora pelo painel
// unificado de busca + destino, igual ao do Acervo e da /nobel/.
function AlimentarSheet({ onClose = () => {} }) {
  return (
    <div onClick={onClose} style={{ position: 'absolute', inset: 0, zIndex: 80, background: 'rgba(30,26,22,0.45)', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end' }}>
      <div onClick={e => e.stopPropagation()} style={{ background: T.bone, borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: '10px 16px 28px', maxHeight: '88%', overflowY: 'auto', boxShadow: '0 -8px 30px rgba(0,0,0,0.25)' }}>
        <div style={{ width: 38, height: 4, borderRadius: 99, background: T.hairline, margin: '4px auto 12px' }}/>
        <AlimentarForm owned={true} defaultDest="estante" onClose={onClose}/>
      </div>
    </div>
  );
}

// ── Visão 2: Minha biblioteca (catálogo físico, SEM capa, buscável) ──
function CatalogoView({ all, V, onNav = () => {} }) {
  const [query, setQuery] = React.useState('');
  const [filter, setFilter] = React.useState('all'); // all | dormem | quero | lendo | lido
  const catalogo = V.catalogo;
  const dormemCount = V.dormem.length;
  // o acervo é TUDO o que ela tem: os que estão na estante + os adormecidos
  const naEstante = React.useMemo(() => catalogo.filter(b => !window.bookDormant(b)), [catalogo]);

  // situação efetiva no acervo: o status real (estante) ou a marca de leitura
  // (etiqueta dos adormecidos, ex.: marcada na /nobel/)
  const marcas = React.useMemo(() => {
    const m = { quero: [], lendo: [], lido: [] };
    for (const b of catalogo) {
      const s = b.status || ((typeof window.bookMark === 'function') ? window.bookMark(b) : b.mark);
      if (s === 'tbr') m.quero.push(b);
      else if (s === 'reading' || s === 'paused') m.lendo.push(b);
      else if (s === 'read') m.lido.push(b);
    }
    return m;
  }, [catalogo]);

  // PAÍS DO AUTOR (O Mundo em Livros): '' = todos · id do país · 'sem' = ainda sem país
  const [pais, setPais] = React.useState('');
  const paisDe = React.useMemo(() => {
    const m = new Map();
    if (typeof window.paisDoLivro === 'function') catalogo.forEach(b => m.set(b.id, window.paisDoLivro(b)));
    return m;
  }, [catalogo]);
  const paises = React.useMemo(() => {
    const c = {}; let sem = 0;
    catalogo.forEach(b => {
      const p = paisDe.get(b.id);
      if (!p) { sem++; return; }
      (c[p.id] = c[p.id] || { id: p.id, nome: p.nome, n: 0 }).n++;
    });
    return { lista: Object.values(c).sort((x, y) => x.nome.localeCompare(y.nome, 'pt-BR')), sem };
  }, [catalogo, paisDe]);

  const q = buscaNorm(query.trim());
  // "Cuba", "cubanos", "autores cubanos" na busca também trazem os livros de lá
  const paisBuscado = q && typeof window.paisDaBusca === 'function' ? window.paisDaBusca(query) : null;
  const paisBuscadoId = paisBuscado ? paisBuscado.id : null;
  // memoizado: com centenas de livros no acervo, filtrar + ordenar a cada
  // render (cada tecla da busca) pesa no celular
  const list = React.useMemo(() => {
    let l = catalogo;
    if (filter === 'dormem') l = V.dormem;
    else if (filter === 'estante') l = naEstante;
    else if (filter === 'quero') l = marcas.quero;
    else if (filter === 'lendo') l = marcas.lendo;
    else if (filter === 'lido') l = marcas.lido;
    if (pais) l = l.filter(b => { const p = paisDe.get(b.id); return pais === 'sem' ? !p : !!p && p.id === pais; });
    if (q) l = l.filter(b => buscaNorm(b.title).includes(q) || buscaNorm(b.author).includes(q)
      || (window.regiaoDoLivro && buscaNorm(window.regiaoDoLivro(b) || '').includes(q))
      || (paisBuscadoId && (paisDe.get(b.id) || {}).id === paisBuscadoId));
    return [...l].sort((a, b) => (a.title || '').localeCompare(b.title || '', 'pt-BR'));
  }, [catalogo, V.dormem, naEstante, marcas, filter, q, pais, paisDe, paisBuscadoId]);
  const nomePais = pais === 'sem' ? 'Autores ainda sem país' : pais ? (paises.lista.find(p => p.id === pais) || {}).nome : paisBuscado ? paisBuscado.nome : null;

  // "Qual livro desperto hoje?" — sorteia um adormecido para tirar a poeira
  const [sorteado, setSorteado] = React.useState(null);
  const sortear = () => {
    const pool = V.dormem.filter(b => !sorteado || b.id !== sorteado.id);
    if (!pool.length) return;
    setSorteado(pool[Math.floor(Math.random() * pool.length)]);
  };
  const dormeDesde = (b) => {
    const y = b && b.addedAt ? String(b.addedAt).slice(0, 4) : null;
    return y ? `adormecido no seu acervo desde ${y}` : 'à espera da sua vez';
  };

  // paginação: renderizar centenas de linhas de uma vez trava a abertura da
  // página no iPhone; mostra em levas de 60 com "mostrar mais"
  const PAGE = 60;
  const [shown, setShown] = React.useState(PAGE);
  React.useEffect(() => { setShown(PAGE); }, [filter, q, pais]);
  const visible = list.slice(0, shown);
  const restantes = list.length - visible.length;

  return (
    <>
      <div style={{ padding: '14px 24px 0' }}>
        <div style={{ fontFamily: T.serif, fontSize: 28, fontWeight: 400, letterSpacing: -0.6, lineHeight: 1.05 }}>
          Minha <span style={{ fontStyle: 'italic', color: T.terra }}>biblioteca</span>
        </div>
        <div style={{ fontFamily: T.serif, fontStyle: 'italic', fontSize: 12.5, color: T.terra, marginTop: 6, lineHeight: 1.4 }}>
          "Sempre imaginei que o Paraíso fosse uma espécie de biblioteca."
          <span style={{ display: 'block', fontStyle: 'normal', fontSize: 10.5, color: T.muted, marginTop: 2 }}>— Jorge Luis Borges</span>
        </div>
        <div style={{ fontSize: 11, color: T.muted, marginTop: 8, fontFamily: T.sans }}>
          {catalogo.length} {catalogo.length === 1 ? 'livro' : 'livros'} no acervo{naEstante.length > 0 && <> · {naEstante.length} na estante</>}{dormemCount > 0 && <> · {dormemCount} {dormemCount === 1 ? 'adormecido' : 'adormecidos'}</>}
        </div>
      </div>

      <AlimentarPanel owned={true}/>

      <div style={{ padding: '14px 24px 0', position: 'relative' }}>
        <div style={{ position: 'absolute', left: 36, top: '50%', transform: 'translateY(-50%)', color: T.muted, pointerEvents: 'none' }}>
          <Icon name="search" size={14} color={T.muted}/>
        </div>
        <input value={query} onChange={e => setQuery(e.target.value)} placeholder="buscar título, autor ou país…"
          style={{ width: '100%', padding: '10px 14px 10px 38px', border: `1px solid ${T.hairline}`, borderRadius: 999, background: T.paper, color: T.ink, fontFamily: T.sans, fontSize: 13, outline: 'none' }}/>
      </div>
      <div style={{ padding: '10px 24px 0', display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        {[
          { id: 'all', l: 'Todos', n: catalogo.length },
          { id: 'estante', l: 'Na estante', n: naEstante.length },
          { id: 'dormem', l: 'Os adormecidos', n: dormemCount },
          { id: 'quero', l: 'Quero ler', n: marcas.quero.length },
          { id: 'lendo', l: 'Lendo', n: marcas.lendo.length },
          { id: 'lido', l: 'Lidos', n: marcas.lido.length },
        ].map(f => {
          if (f.id !== 'all' && f.n === 0) return null;
          const active = filter === f.id;
          return (
            <button key={f.id} onClick={() => setFilter(f.id)} style={{ padding: '8px 12px', borderRadius: 999, background: active ? T.ink : 'transparent', color: active ? T.cream : T.brown, border: `1px solid ${active ? T.ink : T.hairline}`, fontFamily: T.sans, fontSize: 12, fontWeight: 500, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              {f.id === 'dormem' && <Icon name="moon" size={12} color={active ? T.cream : T.muted}/>}
              {f.l}{f.id !== 'all' && <span style={{ fontSize: 10.5, opacity: 0.7 }}>{f.n}</span>}
            </button>
          );
        })}
      </div>

      {/* país do autor — a mesma informação que acende O Mundo em Livros */}
      {paises.lista.length > 0 && (
        <div style={{ padding: '10px 24px 0' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Icon name="globe" size={15} color={T.terra}/>
            <select value={pais} onChange={e => setPais(e.target.value)} aria-label="País do autor"
              style={{ flex: 1, minWidth: 0, padding: '9px 12px', borderRadius: 999, border: `1px solid ${pais ? T.terra : T.hairline}`, background: T.paper, color: pais ? T.terra : T.brown, fontFamily: T.sans, fontSize: 13, outline: 'none' }}>
              <option value="">País do autor: todos</option>
              {paises.lista.map(p => <option key={p.id} value={p.id}>{p.nome} ({p.n})</option>)}
              {paises.sem > 0 && <option value="sem">Ainda sem país ({paises.sem})</option>}
            </select>
            {pais && <button onClick={() => setPais('')} aria-label="Limpar país" style={{ background: 'transparent', border: 0, color: T.muted, fontSize: 18, cursor: 'pointer', padding: '4px 6px' }}>×</button>}
          </div>
          {nomePais && (
            <div style={{ fontFamily: T.serif, fontStyle: 'italic', fontSize: 13, color: T.brown, marginTop: 9 }}>
              {nomePais} · {list.length} {list.length === 1 ? 'livro' : 'livros'}
              {pais === 'sem' && <span style={{ display: 'block', fontSize: 11.5, color: T.muted, marginTop: 2 }}>Abra o livro e, em Editar, escreva o país do autor.</span>}
            </div>
          )}
        </div>
      )}

      {/* sorteio dos adormecidos — "qual livro desperto hoje?" */}
      {dormemCount > 0 && (
        <div style={{ padding: '12px 24px 0' }}>
          {!sorteado ? (
            <button onClick={sortear} style={{ width: '100%', padding: '11px 14px', background: 'transparent', border: `1px dashed ${T.terra}`, borderRadius: 12, color: T.terra, fontFamily: T.serif, fontStyle: 'italic', fontSize: 13.5, cursor: 'pointer', textAlign: 'left' }}>
              ✨ Qual livro desperto hoje? — me sugira um
            </button>
          ) : (
            <div style={{ background: T.paper, border: `1px solid ${T.hairline}`, borderRadius: 14, padding: '14px 16px' }}>
              <div style={{ fontSize: 9.5, letterSpacing: 1.6, textTransform: 'uppercase', color: T.terra, fontWeight: 700, marginBottom: 8 }}>✨ Do fundo da estante</div>
              <div style={{ fontFamily: T.serif, fontSize: 18, lineHeight: 1.2, color: T.ink }}>{sorteado.title}</div>
              {sorteado.author && <div style={{ fontFamily: T.sans, fontSize: 12.5, color: T.brown, marginTop: 3 }}>{sorteado.author}</div>}
              <div style={{ fontFamily: T.serif, fontStyle: 'italic', fontSize: 12, color: T.muted, marginTop: 6 }}>{dormeDesde(sorteado)}</div>
              <div style={{ display: 'flex', gap: 8, marginTop: 12, alignItems: 'center' }}>
                <button onClick={() => { const b = sorteado; setSorteado(null); if (typeof window.__tirarPoeira === 'function') window.__tirarPoeira(b); }}
                  style={{ background: T.terra, border: 0, color: T.cream, borderRadius: 999, padding: '8px 14px', fontFamily: T.sans, fontSize: 12, fontWeight: 600, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <Icon name="wind" size={13} color={T.cream}/> tirar a poeira
                </button>
                <button onClick={sortear} style={{ background: 'transparent', border: `1px solid ${T.hairline}`, color: T.brown, borderRadius: 999, padding: '8px 14px', fontFamily: T.sans, fontSize: 12, fontWeight: 500, cursor: 'pointer' }}>
                  me sugira outro
                </button>
                <button onClick={() => setSorteado(null)} title="deixar dormir" style={{ background: 'transparent', border: 0, color: T.muted, fontSize: 16, cursor: 'pointer', marginLeft: 'auto', padding: '4px 6px' }}>×</button>
              </div>
            </div>
          )}
        </div>
      )}

      <div style={{ padding: '12px 24px 0' }}>
        {list.length === 0 ? (
          <div style={{ padding: '30px 0', textAlign: 'center', color: T.muted, fontFamily: T.serif, fontStyle: 'italic' }}>
            {q ? `Nada encontrado para "${query.trim()}".` : (pais || filter !== 'all') ? 'Nenhum livro com esses filtros.' : 'O acervo está vazio. Acrescente seus livros acima — título e autor já bastam.'}
          </div>
        ) : visible.map(b => {
          const dormant = (typeof window.bookDormant === 'function') ? window.bookDormant(b) : false;
          return (
            <CatalogRow key={b.id} b={b} showStatus right={dormant ? (
              <button onClick={(e) => { e.stopPropagation(); if (typeof window.__tirarPoeira === 'function') window.__tirarPoeira(b); }}
                style={{ background: 'transparent', border: `1px solid ${T.terra}`, color: T.terra, borderRadius: 999, padding: '5px 11px', fontFamily: T.sans, fontSize: 11, fontWeight: 600, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 5, flexShrink: 0 }}>
                <Icon name="wind" size={13} color={T.terra}/> tirar a poeira
              </button>
            ) : (
              <span style={{ flexShrink: 0, fontFamily: T.sans, fontSize: 9.5, fontWeight: 600, letterSpacing: 0.3, textTransform: 'uppercase', color: T.brown, background: 'rgba(176,83,58,0.10)', borderRadius: 999, padding: '3px 8px' }}>na estante</span>
            )}/>
          );
        })}
        {restantes > 0 && (
          <button onClick={() => setShown(s => s + PAGE)}
            style={{ width: '100%', marginTop: 10, padding: '11px 0', background: 'transparent', border: `1px solid ${T.hairline}`, borderRadius: 12, color: T.brown, fontFamily: T.sans, fontSize: 12.5, fontWeight: 600, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
            <Icon name="chevron" size={13}/> mostrar mais {Math.min(PAGE, restantes)} de {restantes}
          </button>
        )}
      </div>
    </>
  );
}

// ── Visão 3: Lista de desejos (o que quer comprar, SEM capa, leve) ──
function DesejosView({ all, V, onNav = () => {} }) {
  const desejos = [...V.desejos].sort((a, b) => (b.addedAt || '').localeCompare(a.addedAt || ''));
  const comprei = (b) => { if (typeof MG !== 'undefined' && MG.updateBook) MG.updateBook(b.id, { owned: true }); };

  return (
    <>
      <div style={{ padding: '14px 24px 0' }}>
        <div style={{ fontFamily: T.serif, fontSize: 28, fontWeight: 400, letterSpacing: -0.6, lineHeight: 1.05 }}>
          Lista de <span style={{ fontStyle: 'italic', color: T.terra }}>desejos</span>
        </div>
        <div style={{ fontFamily: T.serif, fontStyle: 'italic', fontSize: 13, color: T.terra, marginTop: 4 }}>"Os livros que ainda virão."</div>
        <div style={{ fontSize: 11, color: T.muted, marginTop: 6, fontFamily: T.sans }}>{desejos.length} {desejos.length === 1 ? 'desejo' : 'desejos'}</div>
      </div>

      <AlimentarPanel owned={false}/>

      <div style={{ padding: '14px 24px 0' }}>
        {desejos.length === 0 ? (
          <div style={{ padding: '30px 0', textAlign: 'center', color: T.muted, fontFamily: T.serif, fontStyle: 'italic' }}>
            Nenhum desejo ainda. Anote acima os livros que você quer comprar.
          </div>
        ) : desejos.map(b => (
          <CatalogRow key={b.id} b={b} right={
            <button onClick={(e) => { e.stopPropagation(); comprei(b); }} style={{ background: 'transparent', border: `1px solid ${T.terra}`, color: T.terra, borderRadius: 999, padding: '5px 11px', fontFamily: T.sans, fontSize: 11, fontWeight: 600, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
              comprei <Icon name="arrowRight" size={12} color={T.terra}/>
            </button>
          }/>
        ))}
      </div>
    </>
  );
}

// ── Ritual "TIRAR A POEIRA" — desperta um livro adormecido do acervo e o leva
// para a Estante de leitura. É AQUI que a capa nasce (a estante é a única visão
// com capa): busca no Google/Open Library, ou upload/URL. O livro continua no
// acervo (owned não muda) — só ganha status (quero ler/lendo/lido) e capa.
// Voz acolhedora (Marginália), não Goodreads. Disparado pelo Acervo (rows
// adormecidas) via window.__tirarPoeira.
function TirarPoeiraSheet({ book, onClose }) {
  const b = book || {};
  // pré-seleciona pela MARCA de leitura do acervo (ex.: marcada na /nobel/), se houver
  const seedStatus = (b.mark === 'read' || b.mark === 'reading' || b.mark === 'tbr') ? b.mark : 'tbr';
  const [status, setStatus] = React.useState(seedStatus);
  const [cover, setCover] = React.useState('');
  const [results, setResults] = React.useState(null); // null=buscando | [] | [capas]
  const [urlInput, setUrlInput] = React.useState('');
  const [uploadError, setUploadError] = React.useState(null);
  const fileRef = React.useRef(null);

  // assim que abre, procura capas pelo título + autor — a capa NASCE no ritual
  React.useEffect(() => {
    let alive = true;
    setResults(null); setCover('');
    (async () => {
      if (typeof Sources === 'undefined' || !b.title) { if (alive) setResults([]); return; }
      try {
        const q = [b.title, b.author].filter(x => x && x !== 'Anônimo').join(' ');
        const list = await Sources.searchByTitle(q, 8);
        if (alive) setResults((list || []).filter(r => r.cover));
      } catch { if (alive) setResults([]); }
    })();
    return () => { alive = false; };
  }, [b.id]);

  const handleFile = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (!f.type.startsWith('image/')) { setUploadError('Selecione uma imagem.'); return; }
    if (f.size > 10 * 1024 * 1024) { setUploadError('Imagem muito grande (máx 10 MB).'); return; }
    setUploadError(null);
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const slim = (typeof MG !== 'undefined' && MG.compressCover)
          ? await MG.compressCover(reader.result) : reader.result;
        // logada: a capa vai para a nuvem e o livro guarda só o link
        let final = slim;
        try { if (window.MGCloud && window.MGCloud.uploadCover) final = await window.MGCloud.uploadCover(slim); } catch (e) { /* fica embutida */ }
        setCover(final);
      } catch {
        if (reader.result.length < 60000) setCover(reader.result);
        else setUploadError('Não consegui processar a imagem. Tente outra foto.');
      }
    };
    reader.onerror = () => setUploadError('Erro ao ler o arquivo.');
    reader.readAsDataURL(f);
  };
  const useUrl = () => { const u = urlInput.trim(); if (u) { setCover(u); setUrlInput(''); } };

  const acordar = () => {
    if (typeof MG === 'undefined' || !MG.updateBook) { onClose(); return; }
    const patch = {
      status,
      cover: cover || b.cover || null,
      owned: true, // permanece no acervo — a posse é verdade, não muda
      ...(b.mark ? { mark: null } : {}), // a marca virou status real — não precisa mais
      // em leitura: se o livro já estava sendo lido (marca 'reading', com início e sem fim),
      // volta com a data de início antiga — devolver ao acervo e despertar não é recomeçar.
      // Leitura nova (ou releitura de um livro terminado) começa hoje.
      ...(status === 'reading'
        ? ((b.mark === 'reading' && (b.startedAt || b.readingSince) && !b.finishedAt)
          ? {}
          : { readingSince: new Date().toISOString(), startedAt: hojeLocalISO(),
              // releitura de um livro já terminado: começa do zero (o fim antigo não vale mais)
              ...((b.finishedAt || b.mark === 'read') ? { finishedAt: null, pct: 0, currentPage: 0 } : {}) })
        : {}),
      // "Já li" NÃO carimba data — despertar não é terminar (lido sem data >
      // data falsa); a data real, se lembrada, entra depois em Editar livro
      ...(status === 'read' ? { pct: 100 } : {}),
    };
    MG.updateBook(b.id, patch);
    onClose();
  };

  const STATUSES = [
    { id: 'tbr', l: 'Quero ler', c: T.ochre, ic: 'bookmark' },
    { id: 'reading', l: 'Estou lendo', c: T.terra, ic: 'reading' },
    { id: 'read', l: 'Já li', c: T.olive, ic: 'check' },
  ];

  return (
    <div onClick={onClose} style={{ position: 'absolute', inset: 0, background: 'rgba(42,38,32,0.5)', display: 'flex', alignItems: 'flex-end', zIndex: 82 }}>
      <div onClick={e => e.stopPropagation()} style={{ width: '100%', background: T.paper, borderRadius: '24px 24px 0 0', padding: '14px 20px 28px', maxHeight: '92%', overflow: 'auto', fontFamily: T.sans, color: T.ink }}>
        <div style={{ width: 36, height: 4, background: T.hairline, borderRadius: 4, margin: '0 auto 16px' }}/>

        {/* cabeçalho do ritual */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
          <button onClick={onClose} style={{ background: 'transparent', border: 0, cursor: 'pointer', fontSize: 13, color: T.brown }}>Cancelar</button>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontFamily: T.serif, fontSize: 16, fontWeight: 500 }}>
            <Icon name="wind" size={17} color={T.terra}/> Tirar a poeira
          </div>
          <button onClick={acordar} style={{ background: T.terra, color: T.cream, border: 0, borderRadius: 999, padding: '7px 14px', fontSize: 12, fontWeight: 600, cursor: 'pointer', letterSpacing: 0.3 }}>Despertar</button>
        </div>
        <div style={{ fontFamily: T.serif, fontStyle: 'italic', fontSize: 12.5, color: T.terra, textAlign: 'center', marginBottom: 16 }}>
          Desperte este livro e traga-o para a estante.
        </div>

        {/* o livro + a capa que nasce */}
        <div style={{ display: 'flex', gap: 16, alignItems: 'center', marginBottom: 18 }}>
          <BookCover title={b.title || 'Sem título'} author={b.author || ''} tone={b.tone || 'terra'} cover={cover || b.cover || null} w={86}/>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontFamily: T.serif, fontSize: 19, fontWeight: 500, lineHeight: 1.15, letterSpacing: -0.3 }}>
              {b.title}{b.nobel && <NobelMark nobel={b.nobel} size={12}/>}
            </div>
            <div style={{ fontFamily: T.serif, fontStyle: 'italic', fontSize: 13, color: T.brown, marginTop: 3 }}>
              {b.author || 'autor desconhecido'}{b.year ? ` · ${b.year}` : ''}
            </div>
            <div style={{ fontSize: 11, color: T.muted, fontFamily: T.sans, marginTop: 8, display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <Icon name="moon" size={12} color={T.muted}/> adormecido no acervo
            </div>
          </div>
        </div>

        {/* status — como ele entra na estante */}
        <div style={{ marginBottom: 18 }}>
          <div style={{ fontSize: 10, letterSpacing: 1.6, textTransform: 'uppercase', color: T.muted, marginBottom: 8, fontWeight: 600 }}>Como ele entra na estante</div>
          <div style={{ display: 'flex', gap: 7 }}>
            {STATUSES.map(s => {
              const on = status === s.id;
              return (
                <button key={s.id} onClick={() => setStatus(s.id)} style={{ flex: 1, padding: '11px 6px', borderRadius: 12, background: on ? s.c : 'transparent', color: on ? T.cream : T.brown, border: `1px solid ${on ? s.c : T.hairline}`, fontFamily: T.sans, fontSize: 12.5, fontWeight: 600, cursor: 'pointer', display: 'inline-flex', flexDirection: 'column', alignItems: 'center', gap: 5 }}>
                  <Icon name={s.ic} size={16} color={on ? T.cream : s.c}/> {s.l}
                </button>
              );
            })}
          </div>
        </div>

        {/* a capa nasce — busca + upload + URL + papel */}
        <div style={{ marginBottom: 12 }}>
          <div style={{ fontSize: 10, letterSpacing: 1.6, textTransform: 'uppercase', color: T.muted, marginBottom: 8, fontWeight: 600 }}>A capa</div>
          {results === null ? (
            <div style={{ fontSize: 12.5, color: T.muted, fontStyle: 'italic', fontFamily: T.serif, padding: '6px 0' }}>Procurando capas para este livro…</div>
          ) : results.length > 0 ? (
            <div style={{ display: 'flex', gap: 9, overflowX: 'auto', paddingBottom: 6, marginBottom: 10 }}>
              {results.slice(0, 8).map((r, i) => {
                const on = cover === r.cover;
                return (
                  <button key={i} onClick={() => setCover(on ? '' : r.cover)} style={{ flexShrink: 0, padding: 0, background: 'transparent', border: 0, cursor: 'pointer', borderRadius: 5 }}>
                    <img src={r.cover} alt={r.title} onError={e => { e.target.parentNode.style.display = 'none'; }}
                      style={{ width: 54, height: 81, objectFit: 'cover', borderRadius: 4, boxShadow: on ? `0 0 0 3px ${T.terra}` : '0 1px 4px rgba(0,0,0,0.18)', opacity: on ? 1 : 0.92 }}/>
                  </button>
                );
              })}
            </div>
          ) : (
            <div style={{ fontSize: 12, color: T.muted, fontStyle: 'italic', fontFamily: T.serif, marginBottom: 10 }}>Nenhuma capa encontrada — escolha do seu telefone, cole um link ou deixe em papel.</div>
          )}

          <div style={{ display: 'flex', gap: 6, marginBottom: 8, flexWrap: 'wrap' }}>
            <button onClick={() => fileRef.current?.click()} style={{ flex: 1, minWidth: 90, padding: '10px 8px', borderRadius: 10, background: T.cream, color: T.ink, border: `1px solid ${T.hairline}`, cursor: 'pointer', fontFamily: T.sans, fontSize: 12, fontWeight: 500, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
              <Icon name="stack" size={14}/> Do meu telefone
            </button>
            <input ref={fileRef} type="file" accept="image/*" onChange={handleFile} style={{ display: 'none' }}/>
            <button onClick={() => setCover('')} style={{ flex: 1, minWidth: 90, padding: '10px 8px', borderRadius: 10, background: !cover ? T.ink : T.cream, color: !cover ? T.cream : T.ink, border: `1px solid ${!cover ? T.ink : T.hairline}`, cursor: 'pointer', fontFamily: T.sans, fontSize: 12, fontWeight: 500, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
              <Icon name="book" size={14}/> Capa de papel
            </button>
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            <input value={urlInput} onChange={e => setUrlInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && useUrl()} placeholder="ou cole URL de uma imagem da web"
              style={{ flex: 1, padding: '10px 12px', border: `1px solid ${T.hairline}`, borderRadius: 10, background: T.cream, color: T.ink, fontFamily: T.sans, fontSize: 12, outline: 'none' }}/>
            <button onClick={useUrl} disabled={!urlInput.trim()} style={{ background: T.terra, color: T.cream, border: 0, borderRadius: 10, padding: '0 14px', fontSize: 12, fontWeight: 600, cursor: urlInput.trim() ? 'pointer' : 'default', opacity: urlInput.trim() ? 1 : 0.5, letterSpacing: 0.3 }}>Usar</button>
          </div>
          {uploadError && <div style={{ marginTop: 8, padding: '8px 10px', background: '#F4D9D0', borderRadius: 6, fontSize: 11, color: '#8E3E2A' }}>{uploadError}</div>}
        </div>

        <div style={{ fontSize: 11, color: T.muted, fontFamily: T.serif, fontStyle: 'italic', textAlign: 'center', lineHeight: 1.5 }}>
          O livro continua no acervo — agora também aceso na estante.
        </div>
      </div>
    </div>
  );
}

// ── Página dedicada do Acervo (Minha biblioteca) — rota 'acervo' ──
// O acervo pode crescer pra milhares de livros; em vez de virar uma lista
// gigante dentro da Biblioteca, ganha página própria (link dedicado, ver
// app-main.jsx: rota 'acervo' + deep-link #acervo). Reusa CatalogoView.
function ScreenAcervo({ onNav = () => {} }) {
  const all = window.BOOKS || [];
  const V = (typeof window.libraryViews === 'function')
    ? window.libraryViews(all)
    : { desejos: [], catalogo: all, estante: all, dormem: [], lendo: [], quero: [], lidos: [] };
  return (
    <div style={{ width: '100%', height: '100%', background: T.bone, overflow: 'auto', paddingBottom: 120 }}>
      <div style={{ padding: '56px 24px 0' }}>
        <button onClick={() => onNav('library')} style={{
          background: 'transparent', border: 0, cursor: 'pointer',
          fontFamily: T.sans, fontSize: 12, color: T.brown, fontWeight: 600,
          letterSpacing: 0.4, textTransform: 'uppercase',
          display: 'flex', alignItems: 'center', gap: 6, padding: 0,
        }}>
          <Icon name="arrowLeft" size={16}/> Biblioteca
        </button>
      </div>
      <CatalogoView all={all} V={V} onNav={onNav}/>
    </div>
  );
}

// ── Retrospectiva — "Seu ano em livros" ──────────────────────
// Cronologia da leitura, ano a ano e mês a mês. Cada ano é uma seção
// recolhível: o ano corrente (pela data do aparelho) abre sozinho; os
// anteriores ficam fechados com um resumo — quando 2026 acaba, ele se
// recolhe e 2027 começa aberto (mesmo vazio). Dentro do ano, os lidos
// vão por mês de término, do mais antigo ao mais recente, com início e
// fim editáveis no lugar (as datas são as do próprio livro — startedAt
// e finishedAt — e cada ajuste volta pra estante via MG.updateBook).
// Conta os lidos POR ANO: finishedAt (data real) ou readIn (só o ano, para
// leituras cuja data exata não existe — nunca se inventa data). Lidos sem
// ano nenhum ficam fora da conta, citados num rodapé discreto.
const MESES_LONGOS = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
// A data que situa o livro na cronologia: o fim; sem fim, o início (quem
// tem início vai pro mês do início); sem nenhum, só o ano (readIn).
function retroDateOf(b) {
  const fim = String(b.finishedAt || '').slice(0, 10);
  if (/^\d{4}-\d{2}-\d{2}$/.test(fim)) return fim;
  const ini = window.diaLocal(b.startedAt || b.readingSince);
  if (/^\d{4}-\d{2}-\d{2}$/.test(ini)) return ini;
  return null;
}
function retroYearOf(b) {
  const d = retroDateOf(b);
  if (d) { const y = parseInt(d.slice(0, 4), 10); if (y) return y; }
  if (b.readIn) { const y = parseInt(b.readIn, 10); if (y) return y; }
  return null;
}
function retroMonthOf(b) {
  const d = retroDateOf(b);
  if (!d) return null;
  const i = parseInt(d.slice(5, 7), 10) - 1;
  return (i >= 0 && i < 12) ? i : null;
}

function ScreenRetrospectiva({ onNav = () => {} }) {
  const all = (window.BOOKS || []).filter(b => b && !b.deleted);
  const isRead = (b) => b.status === 'read'
    || (((typeof window.bookMark === 'function') ? window.bookMark(b) : b.mark) === 'read');
  const lidos = all.filter(isRead);
  const anoAtual = parseInt(hojeLocalISO().slice(0, 4), 10);
  // o ano corrente aparece sempre (mesmo sem livro), pra virada do ano abrir a página nova
  const anos = [...new Set([anoAtual, ...lidos.map(retroYearOf).filter(Boolean)])].sort((a, b) => b - a);
  // aberto: só o ano corrente por padrão; os outros, recolhidos (toque pra abrir)
  const [abertos, setAbertos] = React.useState(() => ({ [anoAtual]: true }));
  const toggle = (y) => setAbertos(s => ({ ...s, [y]: !s[y] }));
  const semAno = lidos.filter(b => retroYearOf(b) === null).length;
  const log = (typeof MG !== 'undefined' && MG.getReadingLog) ? MG.getReadingLog() : [];

  return (
    <div style={{ width: '100%', height: '100%', background: T.bone, overflow: 'auto', paddingBottom: 120 }}>
      <div style={{ padding: '56px 24px 0' }}>
        <button onClick={() => onNav('library')} style={{
          background: 'transparent', border: 0, cursor: 'pointer',
          fontFamily: T.sans, fontSize: 12, color: T.brown, fontWeight: 600,
          letterSpacing: 0.4, textTransform: 'uppercase',
          display: 'flex', alignItems: 'center', gap: 6, padding: 0,
        }}>
          <Icon name="arrowLeft" size={16}/> Biblioteca
        </button>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 18, marginBottom: 6 }}>
          <div style={{ fontSize: 11, letterSpacing: 1.6, textTransform: 'uppercase', color: T.muted, fontWeight: 600 }}>✨ Retrospectiva</div>
          <BrandMark size={22}/>
        </div>
        <div style={{ fontFamily: T.serif, fontSize: 28, fontWeight: 400, letterSpacing: -0.6, lineHeight: 1.05 }}>
          Seu ano em <span style={{ fontStyle: 'italic', color: T.terra }}>livros</span>
        </div>
        <div style={{ fontFamily: T.serif, fontStyle: 'italic', fontSize: 12.5, color: T.terra, marginTop: 6 }}>
          "O que você atravessou — e o que atravessou você."
        </div>
        <div style={{ fontSize: 11.5, color: T.muted, fontFamily: T.sans, marginTop: 8, lineHeight: 1.5 }}>
          A cronologia da sua leitura, mês a mês. Toque numa data para corrigir início ou fim.
        </div>

        {anos.map(y => (
          <RetroAno key={y} ano={y} atual={y === anoAtual} aberto={!!abertos[y]} onToggle={() => toggle(y)}
            livros={lidos.filter(b => retroYearOf(b) === y)} log={log}/>
        ))}

        {lidos.length > 0 && !window.__demoShelf && <RetroExport lidos={lidos} anos={anos} anoAtual={anoAtual}/>}

        {semAno > 0 && (
          <div style={{ marginTop: 22, fontSize: 11.5, color: T.muted, fontFamily: T.sans, lineHeight: 1.5 }}>
            {semAno} {semAno === 1 ? 'outro livro lido vive' : 'outros livros lidos vivem'} no acervo sem ano marcado —{' '}
            <button onClick={() => onNav('acervo')} style={{ background: 'transparent', border: 0, padding: 0, color: T.terra, fontSize: 11.5, fontFamily: T.sans, fontWeight: 600, cursor: 'pointer', textDecoration: 'underline' }}>ver no acervo</button>.
          </div>
        )}
      </div>
    </div>
  );
}

// ── Guardar as leituras: os lidos por ano e mês, para salvar ou imprimir ──
// escopo = um ano (número) ou 'todos'. Mesma cronologia da tela (retroYearOf /
// retroMonthOf); livro sem data segue sem data — nada é inventado na exportação.
function retroGrupos(lidos, anos, escopo) {
  const porTitulo = (a, b) => (a.title || '').localeCompare(b.title || '', 'pt-BR');
  const lista = (escopo === 'todos' ? anos : [escopo]).map(ano => {
    const doAno = lidos.filter(b => retroYearOf(b) === ano);
    const meses = [];
    for (let m = 0; m < 12; m++) {
      const doMes = doAno.filter(b => retroMonthOf(b) === m)
        .sort((a, b) => retroDateOf(a).localeCompare(retroDateOf(b)) || porTitulo(a, b));
      if (doMes.length) meses.push({ nome: MESES_LONGOS[m], livros: doMes });
    }
    const semMes = doAno.filter(b => retroMonthOf(b) === null).sort(porTitulo);
    if (semMes.length) meses.push({ nome: 'Sem mês marcado', livros: semMes });
    return { ano, total: doAno.length, paginas: doAno.reduce((t, b) => t + (Number(b.pages) || 0), 0), meses };
  }).filter(g => g.total > 0);
  const semAno = escopo === 'todos' ? lidos.filter(b => retroYearOf(b) === null).sort(porTitulo) : [];
  return { lista, semAno };
}
function retroDatas(b) {
  const ini = window.diaLocal(b.startedAt || b.readingSince);
  const fim = String(b.finishedAt || '').slice(0, 10);
  const ok = (d) => /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : '';
  const i = ok(ini), f = ok(fim);
  const dias = (i && f && f >= i) ? Math.round((new Date(f + 'T00:00:00') - new Date(i + 'T00:00:00')) / 86400000) + 1 : '';
  return { ini: i, fim: f, dias };
}
function buildLeiturasHtml(lidos, anos, escopo) {
  const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const { lista, semAno } = retroGrupos(lidos, anos, escopo);
  const li = (b) => {
    const d = retroDatas(b);
    const datas = (d.ini && d.fim) ? `${fmtDataLeitura(d.ini)} — ${fmtDataLeitura(d.fim)}${d.dias ? ` (${d.dias} ${d.dias === 1 ? 'dia' : 'dias'})` : ''}`
      : d.fim ? `terminado em ${fmtDataLeitura(d.fim)}` : d.ini ? `iniciado em ${fmtDataLeitura(d.ini)}` : '';
    const extras = [datas, Number(b.pages) > 0 ? `${b.pages} pág.` : '', b.nobel ? 'Nobel' + (b.nobel.ano ? ' ' + esc(b.nobel.ano) : '') : '',
      Number(b.rating) > 0 ? '★'.repeat(Number(b.rating)) : ''].filter(Boolean).join(' · ');
    return `<li><b>${esc(b.title || 'Sem título')}</b> — ${esc(b.author || 'autor desconhecido')}${extras ? `<br><span style="font-size:90%;color:#6b6258">${extras}</span>` : ''}</li>`;
  };
  const hoje = fmtDataLeitura(hojeLocalISO());
  const titulo = escopo === 'todos' ? 'Minhas leituras' : `Minhas leituras de ${escopo}`;
  let body = `<h1>${titulo} — Marginália</h1><p><i>Exportado em ${hoje}</i></p>`;
  lista.forEach(g => {
    body += `<h2>${g.ano} — ${g.total} ${g.total === 1 ? 'livro' : 'livros'}${g.paginas ? ` · ${g.paginas.toLocaleString('pt-BR')} páginas` : ''}</h2>`;
    g.meses.forEach(m => { body += `<h3>${esc(m.nome)}</h3><ul>${m.livros.map(li).join('')}</ul>`; });
  });
  if (semAno.length) body += `<h2>Sem ano marcado — ${semAno.length}</h2><ul>${semAno.map(li).join('')}</ul>`;
  return { titulo, body };
}
function buildLeiturasCsv(lidos, anos, escopo) {
  const esc = (v) => { const s = String(v == null ? '' : v); return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  const { lista, semAno } = retroGrupos(lidos, anos, escopo);
  const lines = ['ano,mês,título,autor,início,fim,dias,páginas,estrelas,nobel'];
  const row = (ano, mes, b) => {
    const d = retroDatas(b);
    const nobel = b.nobel ? ('Nobel' + (b.nobel.ano ? ' ' + b.nobel.ano : '')) : '';
    lines.push([ano, esc(mes), esc(b.title), esc(b.author), d.ini, d.fim, d.dias, Number(b.pages) > 0 ? b.pages : '', b.rating || '', esc(nobel)].join(','));
  };
  lista.forEach(g => g.meses.forEach(m => m.livros.forEach(b => row(g.ano, m.nome === 'Sem mês marcado' ? '' : m.nome, b))));
  semAno.forEach(b => row('', '', b));
  return lines.join('\r\n');
}
// Impressão: a folha vai num bloco fora do app, visível só no papel — assim o
// "Imprimir" funciona igual no navegador e no app instalado (dali sai o PDF).
function imprimirLeituras(titulo, body) {
  const velho = document.getElementById('mg-print'); if (velho) velho.remove();
  const box = document.createElement('div');
  box.id = 'mg-print';
  box.innerHTML = `<style>
    @media screen { #mg-print { display: none !important; } }
    @media print {
      html, body { height: auto !important; overflow: visible !important; background: #fff !important; }
      body > *:not(#mg-print) { display: none !important; }
      #mg-print { display: block !important; font-family: Georgia, 'Times New Roman', serif; color: #2A2620; line-height: 1.5; font-size: 11.5pt; }
      #mg-print h1 { font-size: 20pt; font-weight: normal; margin: 0 0 4pt; }
      #mg-print h2 { font-size: 14pt; font-weight: normal; color: #B0533A; border-bottom: 1px solid #B0533A; padding-bottom: 3pt; margin: 18pt 0 6pt; break-after: avoid; }
      #mg-print h3 { font-size: 11.5pt; font-style: italic; font-weight: normal; margin: 10pt 0 4pt; break-after: avoid; }
      #mg-print ul { margin: 0; padding-left: 16pt; }
      #mg-print li { margin-bottom: 5pt; break-inside: avoid; }
    }
  </style>${body}`;
  document.body.appendChild(box);
  const antes = document.title;
  document.title = titulo + ' — Marginália';
  const limpar = () => { document.title = antes; box.remove(); window.removeEventListener('afterprint', limpar); };
  window.addEventListener('afterprint', limpar);
  setTimeout(() => window.print(), 50);
}

function RetroExport({ lidos, anos, anoAtual }) {
  const comLivro = anos.filter(y => lidos.some(b => retroYearOf(b) === y));
  const [escopo, setEscopo] = React.useState(() => comLivro.includes(anoAtual) ? anoAtual : 'todos');
  const nome = `marginalia-leituras-${escopo === 'todos' ? 'todas' : escopo}`;
  const baixar = (content, mime, filename) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const imprimir = () => { const { titulo, body } = buildLeiturasHtml(lidos, anos, escopo); imprimirLeituras(titulo, body); };
  const doc = () => {
    const { titulo, body } = buildLeiturasHtml(lidos, anos, escopo);
    const html = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8"><title>${titulo}</title></head><body style="font-family:Georgia,'Times New Roman',serif;line-height:1.5">${body}</body></html>`;
    baixar('﻿' + html, 'application/msword', nome + '.doc');
  };
  const csv = () => baixar('﻿' + buildLeiturasCsv(lidos, anos, escopo), 'text/csv;charset=utf-8', nome + '.csv');
  const chip = (v, label) => (
    <button key={v} onClick={() => setEscopo(v)} style={{
      padding: '6px 12px', borderRadius: 999, cursor: 'pointer', fontFamily: T.sans, fontSize: 12, fontWeight: 600,
      border: `1px solid ${escopo === v ? T.terra : T.hairline}`,
      background: escopo === v ? T.terra : 'transparent', color: escopo === v ? T.cream : T.brown,
    }}>{label}</button>
  );
  const btn = { flex: 1, padding: '10px 8px', borderRadius: 10, border: `1px solid ${T.hairline}`, background: T.cream, color: T.ink, fontFamily: T.sans, fontSize: 12, fontWeight: 600, cursor: 'pointer' };
  return (
    <div style={{ marginTop: 26, borderTop: `1px solid ${T.hairline}`, paddingTop: 18 }}>
      <div style={{ fontSize: 10, letterSpacing: 1.6, textTransform: 'uppercase', color: T.muted, fontWeight: 600, marginBottom: 6 }}>Guardar as suas leituras</div>
      <div style={{ fontSize: 12, color: T.brown, fontFamily: T.serif, fontStyle: 'italic', lineHeight: 1.45, marginBottom: 12 }}>
        Os livros lidos, mês a mês, com datas, páginas e estrelas — para salvar ou imprimir.
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>
        {comLivro.map(y => chip(y, String(y)))}
        {chip('todos', 'Todos os anos')}
      </div>
      <div style={{ display: 'flex', gap: 8 }}>
        <button onClick={imprimir} style={btn}>Imprimir / PDF</button>
        <button onClick={doc} style={btn}>↓ Word .doc</button>
        <button onClick={csv} style={btn}>↓ Planilha .csv</button>
      </div>
    </div>
  );
}

// Um ano da retrospectiva: cabeçalho recolhível + números + tempo + meses.
function RetroAno({ ano, atual, aberto, onToggle, livros, log }) {
  const doAno = livros;
  const avaliados = doAno.filter(b => Number(b.rating) > 0);
  const media = avaliados.length ? (avaliados.reduce((s, b) => s + Number(b.rating || 0), 0) / avaliados.length) : null;
  const nobels = doAno.filter(b => b.nobel).length;
  const autores = [...new Set(doAno.map(b => (b.author || '').trim()).filter(Boolean))];
  // páginas do ano = a soma das páginas dos LIVROS lidos (o que ela atravessou);
  // se algum livro do ano não tem contagem, o número ganha um "+" (é pelo menos isso).
  // O diário ("Li hoje") é outra medida — aparece como linha secundária.
  const comPaginas = doAno.filter(b => Number(b.pages) > 0);
  const paginas = comPaginas.reduce((s, b) => s + Number(b.pages), 0);
  const paginasIncompletas = comPaginas.length < doAno.length;
  const logAno = (log || []).filter(e => String(e.date || '').startsWith(String(ano)));
  const paginasDiario = logAno.reduce((s, e) => s + (e.pages || 0), 0);
  const diasDiario = new Set(logAno.map(e => e.date)).size;
  // por mês: páginas registradas (barras simples)
  const porMes = Array.from({ length: 12 }, (_, i) => ({ m: i, pages: 0 }));
  for (const e of logAno) { const m = parseInt(String(e.date).slice(5, 7), 10) - 1; if (m >= 0 && m < 12) porMes[m].pages += e.pages || 0; }
  const maxMes = Math.max(1, ...porMes.map(x => x.pages));
  const MESES1 = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];
  // o gráfico responde ao toque: mês → calendário do mês (mais escuro = mais páginas) → cartão do dia
  const [mesSel, setMesSel] = React.useState(null);
  const [diaSelR, setDiaSelR] = React.useState(null);
  const escolherMes = (m) => { setMesSel(mesSel === m ? null : m); setDiaSelR(null); };
  const porDia = {};
  for (const e of logAno) { const d = porDia[e.date] || (porDia[e.date] = { pages: 0, minutes: 0 }); d.pages += e.pages || 0; d.minutes += e.minutes || 0; }
  const diasMes = (m) => {
    const n = new Date(ano, m + 1, 0).getDate(); const out = [];
    for (let d = 1; d <= n; d++) { const k = `${ano}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`; out.push({ d, k, ...(porDia[k] || { pages: 0, minutes: 0 }) }); }
    return out;
  };
  // destaques do ano: melhor mês, maior sequência, dia da semana que mais rende
  // O ANO EM FRASES — o que ficou de cada leitura no ano, mês a mês (frase em destaque;
  // tocar abre o sentimento daquele dia)
  const [frasesAbertas, setFrasesAbertas] = React.useState(false);
  const [fraseSel, setFraseSel] = React.useState(null);
  const ficouAno = ((typeof MG !== 'undefined' && MG.getFicou) ? MG.getFicou() : []).filter(f => String(f.day || '').startsWith(String(ano)));
  const ficouPorMes = [];
  for (let m = 0; m < 12; m++) {
    const doMes = ficouAno.filter(f => parseInt(String(f.day).slice(5, 7), 10) - 1 === m);
    if (doMes.length) ficouPorMes.push({ m, itens: doMes });
  }
  const tituloDe = (id) => { const bk = (window.BOOKS || []).find(x => x && x.id === id); return bk ? bk.title : 'livro'; };
  const destaques = (() => {
    if (!diasDiario) return null;
    const melhor = porMes.reduce((a, x) => x.pages > a.pages ? x : a, porMes[0]);
    const ks = Object.keys(porDia).filter(k => porDia[k].pages > 0 || porDia[k].minutes > 0).sort();
    let maior = 0, corr = 0, prev = null;
    for (const k of ks) {
      const t = new Date(k + 'T12:00:00').getTime();
      corr = (prev !== null && Math.round((t - prev) / 86400000) === 1) ? corr + 1 : 1;
      if (corr > maior) maior = corr; prev = t;
    }
    const dow = [0, 0, 0, 0, 0, 0, 0];
    for (const k of ks) dow[new Date(k + 'T12:00:00').getDay()] += porDia[k].pages;
    const iDow = dow.indexOf(Math.max(...dow));
    const NOMES_DOW = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
    return { melhor: melhor.pages > 0 ? melhor : null, maior, dow: dow[iDow] > 0 ? NOMES_DOW[iDow] : null };
  })();

  // cronologia: meses em ordem (jan → dez), e dentro do mês pela data de término;
  // lido só com o ano (readIn, sem dia) vai pra um grupo à parte no fim.
  const meses = [];
  for (let m = 0; m < 12; m++) {
    const doMes = doAno.filter(b => retroMonthOf(b) === m)
      .sort((a, b) => retroDateOf(a).localeCompare(retroDateOf(b)) || (a.title || '').localeCompare(b.title || '', 'pt-BR'));
    if (doMes.length) meses.push({ m, livros: doMes });
  }
  const semMes = doAno.filter(b => retroMonthOf(b) === null)
    .sort((a, b) => (a.title || '').localeCompare(b.title || '', 'pt-BR'));

  const statBox = (num, label) => (
    <div style={{ flex: 1, background: T.cream, border: `1px solid ${T.hairline}`, borderRadius: 12, padding: '12px 8px', textAlign: 'center' }}>
      <div style={{ fontFamily: T.serif, fontSize: 24, color: T.terra, lineHeight: 1 }}>{num}</div>
      <div style={{ fontSize: 9.5, letterSpacing: 1.2, textTransform: 'uppercase', color: T.muted, fontWeight: 600, marginTop: 5 }}>{label}</div>
    </div>
  );

  const resumo = doAno.length === 0
    ? (atual ? 'em curso' : 'nenhum lido')
    : `${doAno.length} ${doAno.length === 1 ? 'livro' : 'livros'}${atual ? ' · em curso' : ''}`;

  return (
    <div style={{ marginTop: 18, borderTop: `1px solid ${T.hairline}` }}>
      {/* cabeçalho do ano — recolhe/abre */}
      <button onClick={onToggle} aria-expanded={aberto} style={{
        width: '100%', display: 'flex', alignItems: 'center', gap: 10, padding: '14px 0',
        background: 'transparent', border: 0, cursor: 'pointer', textAlign: 'left',
      }}>
        <span style={{ fontFamily: T.serif, fontSize: 24, color: aberto ? T.ink : T.brown, letterSpacing: -0.4, lineHeight: 1 }}>{ano}</span>
        <span style={{ flex: 1, fontSize: 11.5, color: T.muted, fontFamily: T.sans }}>{resumo}</span>
        <span style={{ display: 'inline-flex', transform: aberto ? 'rotate(90deg)' : 'none', transition: 'transform .15s', color: T.terra }}>
          <Icon name="arrowRight" size={16} color={T.terra}/>
        </span>
      </button>

      {aberto && (doAno.length === 0 ? (
        <div style={{ padding: '18px 0 28px', textAlign: 'center', color: T.muted, fontFamily: T.serif, fontStyle: 'italic' }}>
          Nenhum livro concluído em {ano} — ainda. A estante espera.
        </div>
      ) : (
        <div style={{ paddingBottom: 12 }}>
          <div style={{ display: 'flex', gap: 8 }}>
            {statBox(doAno.length, doAno.length === 1 ? 'livro lido' : 'livros lidos')}
            {statBox(autores.length, autores.length === 1 ? 'voz' : 'vozes')}
            {nobels > 0 && statBox(nobels, 'Nobel')}
            {paginas > 0 && statBox(paginas.toLocaleString('pt-BR') + (paginasIncompletas ? '+' : ''), 'páginas')}
          </div>
          {media !== null && (
            <div style={{ marginTop: 10, fontFamily: T.sans, fontSize: 12, color: T.brown, textAlign: 'center' }}>
              média das suas estrelas: <span style={{ color: T.terra, fontWeight: 600 }}>{media.toFixed(1).replace('.', ',')} ★</span>
            </div>
          )}
          {/* o seu diário em {ano} — dias lendo e páginas (horas ficaram de fora: ela quase não registra tempo) */}
          {paginasDiario > 0 && (
            <div style={{ marginTop: 16, background: T.cream, border: `1px solid ${T.hairline}`, borderRadius: 12, padding: '12px 14px' }}>
              <div style={{ fontSize: 10, letterSpacing: 1.4, textTransform: 'uppercase', color: T.muted, fontWeight: 700, marginBottom: 8 }}>Seu diário de leitura em {ano}</div>
              <div style={{ display: 'flex', gap: 8 }}>
                {statBox(diasDiario, diasDiario === 1 ? 'dia lendo' : 'dias lendo')}
                {statBox(paginasDiario.toLocaleString('pt-BR'), 'páginas registradas')}
                {diasDiario > 0 && statBox(Math.round(paginasDiario / diasDiario), 'pág/dia')}
              </div>
              <div style={{ display: 'flex', alignItems: 'flex-end', gap: 4, height: 84, marginTop: 12 }}>
                {porMes.map((x) => {
                  const on = mesSel === x.m;
                  const apagado = mesSel !== null && !on;
                  return (
                    <button key={x.m} type="button" onClick={() => escolherMes(x.m)} aria-label={`${MESES_LONGOS[x.m]}: ${x.pages} páginas`} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-end', height: '100%', background: 'transparent', border: 0, padding: 0, cursor: 'pointer', WebkitTapHighlightColor: 'transparent' }}>
                      <div style={{ fontSize: 8.5, color: on ? T.terra : 'transparent', fontFamily: T.mono, fontWeight: 700, marginBottom: 2, whiteSpace: 'nowrap' }}>{x.pages}</div>
                      <div style={{ width: '100%', height: `${Math.max(x.pages > 0 ? 6 : 2, Math.round((x.pages / maxMes) * 56))}px`, background: x.pages > 0 ? T.terra : T.parchment, opacity: apagado ? 0.35 : 1, borderRadius: 3, outline: on ? `2px solid ${T.ink}` : 'none', outlineOffset: 1, transition: 'opacity .15s' }}/>
                      <div style={{ fontSize: 9, color: on ? T.ink : T.muted, fontWeight: on ? 700 : 400, fontFamily: T.mono, marginTop: 4 }}>{MESES1[x.m]}</div>
                    </button>
                  );
                })}
              </div>
              <div style={{ fontSize: 10.5, color: T.muted, fontFamily: T.serif, fontStyle: 'italic', marginTop: 6 }}>páginas registradas por mês · toque num mês para abrir os dias</div>

              {mesSel !== null && (() => {
                const dm = diasMes(mesSel);
                const lidos = dm.filter(x => x.pages > 0 || x.minutes > 0);
                const pagM = lidos.reduce((a, x) => a + x.pages, 0);
                const maxD = Math.max(1, ...dm.map(x => x.pages));
                const terminados = doAno.filter(b => retroMonthOf(b) === mesSel);
                const dow0 = (new Date(ano, mesSel, 1).getDay() + 6) % 7;
                const hojeK = (() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; })();
                const detalhe = diaSelR && typeof MG !== 'undefined' && MG.dayDetail ? MG.dayDetail(diaSelR) : null;
                const fmtLongo = (k) => new Date(k + 'T12:00:00').toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
                return (
                  <div style={{ marginTop: 12, paddingTop: 12, borderTop: `1px solid ${T.hairline}` }}>
                    <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginBottom: 4 }}>
                      <span style={{ fontFamily: T.serif, fontSize: 16, color: T.terra }}>{MESES_LONGOS[mesSel]}</span>
                      <span style={{ flex: 1 }}/>
                      <button onClick={() => escolherMes(mesSel)} style={{ background: 'transparent', border: 0, padding: 0, color: T.muted, fontSize: 11, cursor: 'pointer' }}>fechar</button>
                    </div>
                    <div style={{ fontSize: 12, color: T.brown, marginBottom: 10 }}>
                      {lidos.length
                        ? <><strong style={{ color: T.terra }}>{pagM.toLocaleString('pt-BR')} pág</strong> em {lidos.length} {lidos.length === 1 ? 'dia' : 'dias'} · ~{Math.round(pagM / lidos.length)} pág/dia</>
                        : <span style={{ fontStyle: 'italic', fontFamily: T.serif }}>nenhuma leitura registrada</span>}
                      {terminados.length > 0 && <> · terminou <em style={{ fontFamily: T.serif }}>{terminados.map(b => b.title).join(', ')}</em></>}
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 3 }}>
                      {['s', 't', 'q', 'q', 's', 's', 'd'].map((l, i) => <div key={'h' + i} style={{ textAlign: 'center', fontSize: 9, color: T.muted, fontWeight: 600 }}>{l}</div>)}
                      {Array.from({ length: dow0 }).map((_, i) => <div key={'v' + i}/>)}
                      {dm.map((x) => {
                        const leu = x.pages > 0 || x.minutes > 0;
                        const futuro = x.k > hojeK;
                        const int = x.pages > 0 ? 0.25 + 0.75 * (x.pages / maxD) : (x.minutes > 0 ? 0.25 : 0);
                        const sel = diaSelR === x.k;
                        return (
                          <button key={x.k} type="button" disabled={futuro} onClick={() => setDiaSelR(sel ? null : x.k)} style={{
                            aspectRatio: '1', minHeight: 28, borderRadius: 5, padding: 0, boxSizing: 'border-box',
                            background: leu ? `rgba(176,83,58,${int.toFixed(2)})` : (futuro ? 'transparent' : T.parchment),
                            color: int > 0.6 ? T.cream : (futuro ? T.muted : T.ink),
                            border: sel ? `2px solid ${T.ink}` : `1px solid ${futuro ? 'transparent' : T.hairline}`,
                            fontFamily: T.sans, fontSize: 10.5, fontWeight: sel ? 700 : 500, cursor: futuro ? 'default' : 'pointer', opacity: futuro ? 0.4 : 1,
                            WebkitTapHighlightColor: 'transparent',
                          }}>{x.d}</button>
                        );
                      })}
                    </div>
                    <div style={{ fontSize: 10.5, color: T.muted, fontFamily: T.serif, fontStyle: 'italic', marginTop: 6 }}>mais escuro = mais páginas · toque num dia para ver o que leu</div>
                    {detalhe && window.DiaCartao && (
                      <div style={{ marginTop: 10, background: T.bone || T.paper, border: `1px solid ${T.hairline}`, borderRadius: 10, padding: '10px 12px' }}>
                        <div style={{ fontSize: 10, letterSpacing: 0.8, textTransform: 'uppercase', color: T.brown, fontWeight: 600, marginBottom: 6 }}>{fmtLongo(diaSelR)}</div>
                        <window.DiaCartao detalhe={detalhe}/>
                      </div>
                    )}
                  </div>
                );
              })()}

              {destaques && (destaques.melhor || destaques.maior > 1 || destaques.dow) && (
                <div style={{ marginTop: 12, fontSize: 11.5, color: T.brown, fontFamily: T.serif, lineHeight: 1.6 }}>
                  {[
                    destaques.melhor ? <>melhor mês: <strong style={{ color: T.terra }}>{MESES_LONGOS[destaques.melhor.m].toLowerCase()}</strong> ({destaques.melhor.pages.toLocaleString('pt-BR')} pág)</> : null,
                    destaques.maior > 1 ? <>maior sequência: <strong style={{ color: T.terra }}>{destaques.maior} dias</strong></> : null,
                    destaques.dow ? <>o dia que mais rende: <strong style={{ color: T.terra }}>{destaques.dow}</strong></> : null,
                  ].filter(Boolean).map((el, i) => <span key={i}>{i > 0 ? ' · ' : ''}{el}</span>)}
                </div>
              )}
            </div>
          )}

          {ficouAno.length > 0 && (
            <div style={{ marginTop: 16, background: T.cream, border: `1px solid ${T.hairline}`, borderRadius: 12, padding: '12px 14px' }}>
              <button onClick={() => setFrasesAbertas(!frasesAbertas)} style={{ width: '100%', display: 'flex', alignItems: 'baseline', gap: 8, background: 'transparent', border: 0, padding: 0, cursor: 'pointer', textAlign: 'left' }}>
                <span style={{ fontSize: 10, letterSpacing: 1.4, textTransform: 'uppercase', color: T.muted, fontWeight: 700 }}>O ano em frases</span>
                <span style={{ flex: 1, fontSize: 11, color: T.brown, fontFamily: T.serif, fontStyle: 'italic' }}>{ficouAno.length} {ficouAno.length === 1 ? 'dia' : 'dias'} com o que ficou</span>
                <span style={{ color: T.terra, fontSize: 12 }}>{frasesAbertas ? '▴' : '▾'}</span>
              </button>
              {!frasesAbertas && (() => {
                // prévia: a frase mais recente do ano
                const ult = [...ficouAno].reverse().find(f => f.frase) || ficouAno[ficouAno.length - 1];
                return (
                  <div onClick={() => setFrasesAbertas(true)} style={{ marginTop: 8, cursor: 'pointer' }}>
                    <div style={{ fontFamily: T.serif, fontStyle: 'italic', fontSize: 15, color: T.ink, lineHeight: 1.4 }}>“{ult.frase || ult.sentimento}”</div>
                    <div style={{ fontSize: 11, color: T.muted, marginTop: 3 }}>{tituloDe(ult.bookId)} · {window.fmtDiaCurto ? window.fmtDiaCurto(ult.day) : ult.day}</div>
                  </div>
                );
              })()}
              {frasesAbertas && ficouPorMes.map(({ m, itens }) => (
                <div key={m} style={{ marginTop: 12 }}>
                  <div style={{ fontFamily: T.serif, fontSize: 14, color: T.terra, borderBottom: `1px solid ${T.hairline}`, paddingBottom: 3, marginBottom: 4 }}>{MESES_LONGOS[m]}</div>
                  {itens.map(f => {
                    const aberto = fraseSel === f.id;
                    return (
                      <div key={f.id} onClick={() => setFraseSel(aberto ? null : f.id)} style={{ padding: '7px 0', cursor: 'pointer', borderBottom: `1px dashed ${T.hairline}` }}>
                        <div style={{ fontFamily: T.serif, fontStyle: f.frase ? 'italic' : 'normal', fontSize: 14, color: T.ink, lineHeight: 1.4 }}>
                          {f.frase ? `“${f.frase}”` : (aberto ? '' : (f.sentimento.length > 90 ? f.sentimento.slice(0, 90).trim() + '…' : f.sentimento))}
                        </div>
                        {aberto && f.sentimento && <div style={{ fontFamily: T.serif, fontSize: 13, color: T.brown, lineHeight: 1.45, marginTop: f.frase ? 6 : 0 }}>{f.sentimento}</div>}
                        <div style={{ fontSize: 10.5, color: T.muted, marginTop: 3 }}>{tituloDe(f.bookId)} · {window.fmtDiaCurto ? window.fmtDiaCurto(f.day) : f.day}{f.frase && !aberto && f.sentimento ? ' · toque para ver o que ficou' : ''}</div>
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          )}

          <div style={{ fontSize: 10, letterSpacing: 1.4, textTransform: 'uppercase', color: T.muted, fontWeight: 700, margin: '22px 0 2px' }}>
            As leituras de {ano}, mês a mês
          </div>
          {meses.map(({ m, livros: doMes }) => (
            <div key={m} style={{ marginTop: 14 }}>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, paddingBottom: 4, borderBottom: `1px solid ${T.terra}` }}>
                <span style={{ fontFamily: T.serif, fontSize: 16, color: T.terra }}>{MESES_LONGOS[m]}</span>
                <span style={{ fontSize: 10.5, color: T.muted, fontFamily: T.mono }}>{doMes.length}</span>
              </div>
              {doMes.map(b => <RetroLivro key={b.id} b={b}/>)}
            </div>
          ))}
          {semMes.length > 0 && (
            <div style={{ marginTop: 14 }}>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, paddingBottom: 4, borderBottom: `1px solid ${T.hairline}` }}>
                <span style={{ fontFamily: T.serif, fontSize: 16, color: T.brown }}>Sem mês marcado</span>
                <span style={{ fontSize: 10.5, color: T.muted, fontFamily: T.mono }}>{semMes.length}</span>
              </div>
              <div style={{ fontSize: 10.5, color: T.muted, fontFamily: T.serif, fontStyle: 'italic', marginTop: 6 }}>
                Lidos em {ano}, mas sem dia nenhum. Se lembrar o início ou o fim, registre — o livro entra no mês certo.
              </div>
              {semMes.map(b => <RetroLivro key={b.id} b={b}/>)}
            </div>
          )}

          {autores.length > 1 && (
            <div style={{ marginTop: 18, fontFamily: T.serif, fontStyle: 'italic', fontSize: 13, color: T.brown, lineHeight: 1.6 }}>
              As vozes que acompanharam você: {autores.join(' · ')}.
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

// DIÁRIO DO LIVRO — o lugar único do que o livro despertou: a travessia dia a dia
// (páginas do diário, começou/terminou), o que ficou (sentimento + frase) e as notas
// livres, cada uma no dia em que foi escrita (o id 'n_<carimbo>' dá o dia); notas sem
// data ficam em "notas soltas". Ordem cronológica.
const _diaDeNota = (n) => {
  const t = n && n.id && String(n.id).match(/^n_(\d{12,14})$/);
  if (!t) return null;
  const d = new Date(parseInt(t[1], 10));
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
function montarDiario(b) {
  const log = (typeof MG !== 'undefined' && MG.getReadingLog) ? MG.getReadingLog() : [];
  const dias = {};
  const dia = (k) => dias[k] || (dias[k] = { k, pages: 0, minutes: 0, ficou: null, marcos: [], notas: [] });
  for (const e of log) {
    if (!e || !e.date) continue;
    const parte = (e.books && e.books[b.id]) ? e.books[b.id] : ((!e.books || !Object.keys(e.books).length) && e.bookId === b.id ? e : null);
    if (parte && ((parte.pages || 0) + (parte.minutes || 0) > 0)) { const d = dia(e.date); d.pages += parte.pages || 0; d.minutes += parte.minutes || 0; }
  }
  for (const f of ((typeof MG !== 'undefined' && MG.getFicou) ? MG.getFicou({ bookId: b.id }) : [])) dia(f.day).ficou = f;
  const ini = window.diaLocal(b.startedAt || b.readingSince);
  const fim = String(b.finishedAt || '').slice(0, 10);
  if (/^\d{4}-\d{2}-\d{2}$/.test(ini)) dia(ini).marcos.push('começou');
  if (/^\d{4}-\d{2}-\d{2}$/.test(fim)) dia(fim).marcos.push('terminou');
  const notas = (window.NOTES || []).filter(n => n && ((n.bookId && n.bookId === b.id) || (!n.bookId && n.book === b.title)));
  const soltas = [];
  for (const n of notas) { const k = _diaDeNota(n); if (k) dia(k).notas.push(n); else soltas.push(n); }
  const lista = Object.values(dias).sort((x, y) => x.k.localeCompare(y.k));
  return { lista, soltas, totalNotas: notas.length };
}
function buildDiarioMailto(b, diario) {
  const title = b.title || 'leitura', author = b.author || '';
  const fmtD = (k) => new Date(k + 'T12:00:00').toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' });
  const blocos = [];
  for (const d of diario.lista) {
    const linhas = [];
    const cab = [fmtD(d.k), (d.pages ? d.pages + ' pág' : null), ...d.marcos].filter(Boolean).join(' · ');
    if (d.ficou && d.ficou.sentimento) linhas.push(d.ficou.sentimento);
    if (d.ficou && d.ficou.frase) linhas.push(`“${d.ficou.frase}”`);
    for (const n of d.notas) linhas.push(`Nota: ${(n.text || '').trim()}`);
    if (linhas.length) blocos.push(cab + '\n' + linhas.join('\n'));
  }
  for (const n of diario.soltas) blocos.push(`Nota: ${(n.text || '').trim()}`);
  const body = `Diário de leitura — "${title}"${author ? ', ' + author : ''}\n\n` + blocos.join('\n\n———\n\n') + `\n\n— Anotado na Marginália · Clube de Leitura`;
  return `mailto:?subject=${encodeURIComponent(`Marginália — meu diário de ${title}`)}&body=${encodeURIComponent(body)}`;
}

function DiarioDoLivro({ book, onNav = () => {}, iniciarNovo = false }) {
  const b = book;
  const hojeK = (() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; })();
  const [editando, setEditando] = React.useState(iniciarNovo ? 'novo' : null); // dia em edição, ou 'novo'
  const [colar, setColar] = React.useState(false);
  const diario = montarDiario(b);
  const { lista, soltas } = diario;
  const comFicou = lista.filter(d => d.ficou).length;
  const temAlgoEscrito = comFicou > 0 || diario.totalNotas > 0;
  const fmtLongo = (k) => new Date(k + 'T12:00:00').toLocaleDateString('pt-BR', { weekday: 'short', day: 'numeric', month: 'short', year: k.slice(0, 4) !== hojeK.slice(0, 4) ? 'numeric' : undefined }).replace(/\./g, '');
  const fmt = (p, m) => [p ? `${p} pág` : null, m ? `${m} min` : null].filter(Boolean).join(' · ');
  const btn = (primario) => ({ background: primario ? T.terra : 'transparent', color: primario ? T.cream : T.brown, border: primario ? 0 : `1px solid ${T.hairline}`, borderRadius: 999, padding: '8px 14px', fontSize: 12, fontWeight: 600, cursor: 'pointer', fontFamily: T.sans });
  const linkBtn = { background: 'transparent', border: 0, padding: 0, color: T.muted, fontSize: 11.5, cursor: 'pointer', fontFamily: T.sans };
  // a nota livre usa o editor de notas de sempre; ao voltar, o livro abre de novo no Diário
  const abrirNota = (n) => { try { window.__editingNote = n || null; window.__openBookTab = 'diário'; } catch (e) {} onNav('note'); };
  const NotaLivre = ({ n }) => (
    <div onClick={() => abrirNota(n)} style={{ cursor: 'pointer', marginTop: 6 }}>
      <span style={{ fontSize: 9.5, letterSpacing: 0.8, textTransform: 'uppercase', color: T.muted, fontWeight: 700 }}>nota{n.page ? ` · pág ${n.page}` : ''}</span>
      <div style={{ fontFamily: T.serif, fontSize: 13.5, color: T.ink, lineHeight: 1.45, whiteSpace: 'pre-wrap', display: '-webkit-box', WebkitLineClamp: 6, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{(n.text || '').trim()}</div>
    </div>
  );
  return (
    <div>
      <div style={{ fontFamily: T.serif, fontSize: 14, color: T.brown, fontStyle: 'italic', lineHeight: 1.5, marginBottom: 12 }}>
        {lista.length ? `${lista.length} ${lista.length === 1 ? 'dia' : 'dias'} com este livro${comFicou ? ` · ${comFicou} com o que ficou` : ''}.` : 'O diário deste livro ainda está em branco.'}
      </div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
        <button onClick={() => setEditando('novo')} style={btn(true)}>＋ O que ficou hoje</button>
        <button onClick={() => setColar(true)} style={btn(false)}>✎ Trazer de outra margem</button>
      </div>
      <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', marginBottom: 14 }}>
        <button onClick={() => abrirNota(null)} style={linkBtn}>＋ nota livre (sem limite)</button>
        {temAlgoEscrito && <button onClick={() => { window.location.href = buildDiarioMailto(b, diario); }} style={linkBtn}>enviar o diário por e-mail</button>}
      </div>
      {editando === 'novo' && (
        <div style={{ marginBottom: 14 }}>
          <window.FicouEditor day={hojeK} bookId={b.id} inicial={MG.getFicou({ day: hojeK, bookId: b.id })[0] || null} comData onFechar={() => setEditando(null)}/>
        </div>
      )}
      <div style={{ position: 'relative', paddingLeft: 18 }}>
        {lista.length > 0 && <div style={{ position: 'absolute', left: 4, top: 6, bottom: 6, width: 1, background: T.hairline }}/>}
        {lista.map((d) => (
          <div key={d.k} style={{ position: 'relative', paddingBottom: 16 }}>
            <div style={{ position: 'absolute', left: -18, top: 5, width: 9, height: 9, borderRadius: 5, background: (d.ficou || d.notas.length) ? T.terra : (d.marcos.length ? T.olive : T.parchment), border: `1px solid ${(d.ficou || d.notas.length) ? T.terra : T.hairline}` }}/>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' }}>
              <span style={{ fontSize: 11, letterSpacing: 0.6, textTransform: 'uppercase', color: T.brown, fontWeight: 700 }}>{fmtLongo(d.k)}</span>
              {(d.pages > 0 || d.minutes > 0) && <span style={{ fontSize: 11.5, color: T.terra, fontWeight: 600 }}>{fmt(d.pages, d.minutes)}</span>}
              {d.marcos.map(m => <span key={m} style={{ fontSize: 11, color: T.olive, fontFamily: T.serif, fontStyle: 'italic' }}>{m === 'terminou' ? '✓ terminou' : '◆ começou'}</span>)}
            </div>
            {editando === d.k ? (
              <window.FicouEditor day={d.k} bookId={b.id} inicial={d.ficou} onFechar={() => setEditando(null)}/>
            ) : d.ficou ? (
              <div onClick={() => setEditando(d.k)} style={{ cursor: 'pointer' }}><window.FicouTexto f={d.ficou}/></div>
            ) : (
              <button onClick={() => setEditando(d.k)} style={{ ...linkBtn, marginTop: 3 }}>＋ O que ficou</button>
            )}
            {d.notas.map(n => <NotaLivre key={n.id} n={n}/>)}
          </div>
        ))}
      </div>
      {soltas.length > 0 && (
        <div style={{ marginTop: 10, paddingTop: 12, borderTop: `1px solid ${T.hairline}` }}>
          <div style={{ fontSize: 10, letterSpacing: 1.2, textTransform: 'uppercase', color: T.muted, fontWeight: 700 }}>Notas livres sem data</div>
          <div style={{ fontSize: 11, color: T.muted, fontFamily: T.serif, fontStyle: 'italic', marginTop: 2 }}>escritas antes de o diário guardar a data</div>
          {soltas.map(n => <NotaLivre key={n.id} n={n}/>)}
        </div>
      )}
      {colar && <window.ColarFicouSheet bookIdPadrao={b.id} onClose={() => setColar(false)}/>}
    </div>
  );
}

// Uma linha da cronologia: título, autor, estrelas e as datas de início/fim.
// As datas vêm do livro (startedAt / finishedAt) e se editam no lugar; vazio =
// sem data (nunca inventamos). Salva só no "salvar" — digitar a data aos
// poucos não faz o livro pular de mês no meio. Fim antes do início não salva.
function RetroLivro({ b }) {
  const iniISO = window.diaLocal(b.startedAt || b.readingSince);
  const fimISO = String(b.finishedAt || '').slice(0, 10);
  const [editando, setEditando] = React.useState(false);
  const [ini, setIni] = React.useState(iniISO);
  const [fim, setFim] = React.useState(fimISO);
  const [erro, setErro] = React.useState('');
  React.useEffect(() => { setIni(iniISO); setFim(fimISO); }, [iniISO, fimISO]);

  const abrir = () => { setIni(iniISO); setFim(fimISO); setErro(''); setEditando(true); };
  const cancelar = () => { setIni(iniISO); setFim(fimISO); setErro(''); setEditando(false); };
  const salvar = () => {
    if (ini && fim && fim < ini) { setErro(`O fim não pode vir antes do início (${fmtDataLeitura(ini)}).`); return; }
    setErro('');
    const patch = {};
    if (ini !== iniISO) patch.startedAt = ini || null;
    if (fim !== fimISO) patch.finishedAt = fim || null;
    if (Object.keys(patch).length && typeof MG !== 'undefined' && MG.updateBook && b.id) MG.updateBook(b.id, patch);
    setEditando(false);
  };

  const legenda = (() => {
    const sameYear = iniISO && fimISO && iniISO.slice(0, 4) === fimISO.slice(0, 4);
    const i = fmtDataLeitura(iniISO, sameYear);
    const f = fmtDataLeitura(fimISO);
    if (i && f) return `${i} — ${f}`;
    if (f) return `terminado em ${f}`;
    if (i) return `iniciado em ${i} · sem fim marcado`;
    return b.readIn ? `lido em ${b.readIn} · sem datas` : 'sem datas';
  })();
  const dias = (iniISO && fimISO && fimISO >= iniISO)
    ? Math.round((new Date(fimISO + 'T00:00:00') - new Date(iniISO + 'T00:00:00')) / 86400000) + 1
    : null;

  const dateStyle = { padding: '7px 8px', border: `1px solid ${T.hairline}`, borderRadius: 8, background: T.cream, color: T.ink, fontFamily: T.sans, fontSize: 12.5, outline: 'none', minWidth: 0, width: '100%' };
  const lbl = { fontSize: 9.5, letterSpacing: 1.2, textTransform: 'uppercase', color: T.muted, fontWeight: 600 };

  return (
    <div style={{ padding: '10px 0', borderBottom: `1px solid ${T.hairline}` }}>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontFamily: T.serif, fontSize: 15, color: T.ink, lineHeight: 1.25 }}>
            {b.title}{b.nobel && <img src="/nobel-medal.png" alt="Nobel" style={{ width: 13, height: 13, marginLeft: 6, verticalAlign: 'baseline', opacity: 0.9 }}/>}
          </div>
          {b.author && <div style={{ fontFamily: T.sans, fontSize: 11.5, color: T.muted, marginTop: 2 }}>{b.author}</div>}
        </div>
        {Number(b.rating) > 0 && (
          <div style={{ color: T.ochre, fontSize: 12, letterSpacing: 1, flexShrink: 0 }}>{'★'.repeat(Number(b.rating))}</div>
        )}
      </div>
      {editando ? (
        <div style={{ marginTop: 8 }}>
          <div style={{ display: 'flex', gap: 8 }}>
            <label style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 3 }}>
              <span style={lbl}>Início</span>
              <input type="date" value={ini} max={fim || undefined} onChange={e => { setIni(e.target.value); setErro(''); }} style={dateStyle}/>
            </label>
            <label style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 3 }}>
              <span style={lbl}>Fim</span>
              <input type="date" value={fim} min={ini || undefined} onChange={e => { setFim(e.target.value); setErro(''); }} style={dateStyle}/>
            </label>
          </div>
          {erro && <div style={{ marginTop: 6, fontSize: 11.5, color: T.terra, fontFamily: T.sans }}>{erro}</div>}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 8 }}>
            <button onClick={salvar} style={{ background: T.terra, color: T.cream, border: 0, borderRadius: 8, padding: '8px 14px', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>salvar</button>
            <button onClick={cancelar} style={{ background: 'transparent', color: T.muted, border: 0, padding: '8px 4px', fontSize: 12, cursor: 'pointer', textDecoration: 'underline' }}>cancelar</button>
          </div>
          {!erro && (
            <div style={{ marginTop: 6, fontSize: 10.5, color: T.muted, fontFamily: T.serif, fontStyle: 'italic' }}>
              Mudou o fim? O livro muda de mês (ou de ano) sozinho. Sem data certa, deixe em branco.
            </div>
          )}
        </div>
      ) : (
        <button onClick={abrir} title="Editar datas de leitura" style={{
          marginTop: 5, background: 'transparent', border: 0, padding: 0, cursor: 'pointer',
          fontFamily: T.sans, fontSize: 11.5, color: (iniISO || fimISO) ? T.brown : T.muted,
          display: 'inline-flex', alignItems: 'center', gap: 6, textAlign: 'left',
        }}>
          <span>{legenda}{dias ? ` · ${dias} ${dias === 1 ? 'dia' : 'dias'}` : ''}</span>
          <span style={{ fontSize: 10, color: T.terra, textDecoration: 'underline' }}>editar</span>
        </button>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// BackupPanel — exportar / importar / começar do zero
// Fica no rodapé da Biblioteca. Tudo é local (localStorage); o backup
// é um arquivo .json que a leitora guarda onde quiser.
// ─────────────────────────────────────────────────────────────
// EmailLoginCard — formulário de entrada por e-mail (código de 6 dígitos).
// Caminho ÚNICO de entrada do app (a conta-convidada temporária saiu do fluxo).
// Reusado na Home (primeira tela) e na seção de Sincronização da Biblioteca.
// Cuida sozinho do envio do código, do estado pendente (a tela de espera
// assume) e, se houver convite guardado (window.__pendingJoin), de entrar no
// círculo logo após conectar. onLoggedIn(user) avisa o pai para atualizar.
function EmailLoginCard({ onLoggedIn = () => {}, intro = null } = {}) {
  const cloud = (typeof window !== 'undefined') ? window.MGCloud : null;
  const [email, setEmail] = React.useState('');
  const [code, setCode] = React.useState('');
  const [step, setStep] = React.useState('idle'); // idle | sent
  const [busy, setBusy] = React.useState(false);
  const [msg, setMsg] = React.useState(null);
  if (!cloud || !cloud.available) return null;

  const enviar = async () => {
    if (!email.trim()) { setMsg('Digite seu e-mail.'); return; }
    setBusy(true); setMsg(null);
    const { error } = await cloud.sendCode(email);
    setBusy(false);
    if (error) setMsg('Não foi possível enviar: ' + error.message);
    else { setStep('sent'); setMsg('Enviamos um código de 6 dígitos para ' + email.trim() + '. Confira seu e-mail (e a caixa de spam).'); }
  };
  const entrar = async () => {
    if (!code.trim()) { setMsg('Digite o código.'); return; }
    setBusy(true); setMsg(null);
    const { error } = await cloud.verifyCode(email, code);
    setBusy(false);
    if (error) { setMsg('Código inválido ou expirado. Tente novamente.'); return; }
    const u = await cloud.currentUser();
    setStep('idle'); setCode('');
    onLoggedIn(u);
    // porta do app: se ficou pendente, a tela de espera assume (mantém o convite guardado)
    if (typeof window !== 'undefined' && window.__appStatus === 'pending') {
      if (window.__rerender) window.__rerender();
      return;
    }
    // veio de um link de convite? entra direto (círculos são livres p/ aprovados)
    if (typeof window !== 'undefined' && window.__pendingJoin && cloud.groups) {
      const jc = window.__pendingJoin; window.__pendingJoin = null;
      setMsg('Conexão feita! Entrando no círculo…');
      const r = await cloud.groups.join(jc);
      if (r && !r.error && r.data && window.__openGrupo) { window.__openGrupo(r.data); return; }
      setMsg('Conexão feita! (não encontrei o círculo do convite — confira o link.)');
      if (window.__rerender) window.__rerender();
      return;
    }
    setMsg('Conexão feita! Seus aparelhos vão sincronizar.');
    if (window.__rerender) window.__rerender();
  };

  const inputStyle = { flex: 1, padding: '11px 12px', border: `1px solid ${T.hairline}`, borderRadius: 10, background: T.cream, color: T.ink, fontFamily: T.sans, fontSize: 14, outline: 'none' };
  const btnDark = { padding: '11px 16px', borderRadius: 10, border: 0, background: T.ink, color: T.cream, fontFamily: T.sans, fontSize: 13, fontWeight: 600, cursor: 'pointer', letterSpacing: 0.2, opacity: busy ? 0.6 : 1, whiteSpace: 'nowrap' };

  return (
    <div>
      {intro}
      {step === 'idle' ? (
        <div style={{ display: 'flex', gap: 8 }}>
          <input type="email" inputMode="email" autoCapitalize="none" placeholder="seu@email.com"
            value={email} onChange={e => setEmail(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && enviar()} style={inputStyle}/>
          <button onClick={enviar} disabled={busy} style={btnDark}>{busy ? '…' : 'Enviar código'}</button>
        </div>
      ) : (
        <div>
          <div style={{ display: 'flex', gap: 8 }}>
            <input type="text" inputMode="numeric" placeholder="código de 6 dígitos"
              value={code} onChange={e => setCode(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && entrar()} style={inputStyle}/>
            <button onClick={entrar} disabled={busy} style={btnDark}>{busy ? '…' : 'Entrar'}</button>
          </div>
          <button onClick={() => { setStep('idle'); setMsg(null); }} style={{
            marginTop: 8, background: 'transparent', border: 0, color: T.brown,
            fontFamily: T.sans, fontSize: 11, cursor: 'pointer', padding: 0, textDecoration: 'underline',
          }}>usar outro e-mail</button>
        </div>
      )}
      {msg && (
        <div style={{ marginTop: 12, padding: '10px 12px', background: '#EFE8DA', borderRadius: 10, fontSize: 12, color: T.brown, lineHeight: 1.4 }}>
          {msg}
        </div>
      )}
    </div>
  );
}

// CloudAccount — entrar/sair da sincronização na nuvem (Supabase, Fase 1).
// Login por código de 6 dígitos enviado por e-mail.
// showAdmin=false esconde o painel de administradora (usado no mini-perfil do avatar).
function CloudAccount({ showAdmin = true } = {}) {
  const cloud = (typeof window !== 'undefined') ? window.MGCloud : null;
  const [user, setUser] = React.useState(null);
  const [busy, setBusy] = React.useState(false);
  const [msg, setMsg] = React.useState(null);
  const [nome, setNome] = React.useState('');
  const status = (typeof window !== 'undefined' && window.__cloudStatus) || '';
  const syncRef = React.useRef(null);
  // quando se chega aqui vindo do cartão/avatar da home, rola até a seção de login
  React.useEffect(() => {
    if (typeof window !== 'undefined' && window.__scrollToSync) {
      window.__scrollToSync = false;
      setTimeout(() => { if (syncRef.current && syncRef.current.scrollIntoView) syncRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 300);
    }
  }, []);

  React.useEffect(() => {
    let alive = true;
    if (cloud && cloud.available) cloud.currentUser().then(u => {
      if (!alive) return;
      setUser(u);
      if (u) setNome((u.user_metadata && u.user_metadata.name) || '');
    });
    return () => { alive = false; };
  }, []);

  const salvarNome = async () => {
    if (!nome.trim() || !cloud.setName) return;
    setBusy(true); setMsg(null);
    const { error } = await cloud.setName(nome.trim());
    setBusy(false);
    if (error) { setMsg('Não foi possível salvar o nome: ' + error.message); return; }
    const u = await cloud.currentUser();
    setUser(u);
    setMsg('Nome salvo! Seu avatar e seus recados nos círculos agora usam "' + nome.trim() + '".');
    if (typeof window !== 'undefined' && window.__rerender) window.__rerender();
  };

  if (!cloud || !cloud.available) return null;

  const sair = async () => {
    await cloud.signOut();
    setUser(null); setMsg('Você saiu. Este aparelho deixa de sincronizar.');
  };

  const inputStyle = {
    flex: 1, padding: '11px 12px', border: `1px solid ${T.hairline}`,
    borderRadius: 10, background: T.cream, color: T.ink,
    fontFamily: T.sans, fontSize: 14, outline: 'none',
  };
  const btnDark = {
    padding: '11px 16px', borderRadius: 10, border: 0, background: T.ink, color: T.cream,
    fontFamily: T.sans, fontSize: 13, fontWeight: 600, cursor: 'pointer', letterSpacing: 0.2,
    opacity: busy ? 0.6 : 1,
  };

  return (
    <>
    {showAdmin && <AppAdminPanel/>}
    <div ref={syncRef} style={{ marginBottom: 22, borderBottom: `1px solid ${T.hairline}`, paddingBottom: 20 }}>
      <div style={{ fontSize: 10, letterSpacing: 1.6, textTransform: 'uppercase', color: T.muted, fontWeight: 600, marginBottom: 6 }}>
        Sincronização na nuvem
      </div>

      {user ? (
        <>
          <div style={{ fontSize: 13, color: T.ink, fontFamily: T.serif, lineHeight: 1.5, marginBottom: 4 }}>
            Conta conectada: <strong>{user.email}</strong>.
          </div>
          <div style={{ fontSize: 12, color: T.brown, fontFamily: T.serif, fontStyle: 'italic', marginBottom: 12 }}>
            Seus livros e notas sincronizam entre seus aparelhos automaticamente.{status ? ` · ${status}` : ''}
          </div>

          <div style={{ fontSize: 11, color: T.muted, fontFamily: T.sans, fontWeight: 600, marginBottom: 6 }}>Seu nome (aparece no avatar e nos recados dos círculos)</div>
          <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
            <input type="text" placeholder="ex.: Mariana Lopes"
              value={nome} onChange={e => setNome(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && salvarNome()} style={inputStyle}/>
            <button onClick={salvarNome} disabled={busy} style={btnDark}>{busy ? '…' : 'Salvar'}</button>
          </div>

          <button onClick={sair} style={{
            padding: '9px 14px', borderRadius: 10, border: `1px solid ${T.hairline}`,
            background: 'transparent', color: T.brown, fontFamily: T.sans, fontSize: 12, fontWeight: 600, cursor: 'pointer',
          }}>Sair desta conta</button>

          <div style={{ marginTop: 16, paddingTop: 14, borderTop: `1px solid ${T.hairline}` }}>
            <button onClick={() => { if (typeof window !== 'undefined' && typeof window.__abrirChegada === 'function') window.__abrirChegada(); }} style={{
              padding: '9px 14px', borderRadius: 10, border: `1px solid ${T.hairline}`,
              background: 'transparent', color: T.terra, fontFamily: T.sans, fontSize: 12, fontWeight: 600, cursor: 'pointer',
            }}>✦ Rever a primeira porta</button>
            <div style={{ fontSize: 11, color: T.muted, fontFamily: T.serif, fontStyle: 'italic', marginTop: 6 }}>
              A apresentação de boas-vindas — como a Marginália lê um livro.
            </div>
            <button onClick={() => { if (typeof window !== 'undefined' && typeof window.__abrirGuia === 'function') window.__abrirGuia(); }} style={{
              marginTop: 12, padding: '9px 14px', borderRadius: 10, border: `1px solid ${T.hairline}`,
              background: 'transparent', color: T.terra, fontFamily: T.sans, fontSize: 12, fontWeight: 600, cursor: 'pointer',
            }}>✦ Guia do app — passo a passo</button>
            <div style={{ fontSize: 11, color: T.muted, fontFamily: T.serif, fontStyle: 'italic', marginTop: 6 }}>
              Um passeio por tudo: do Radar aos Ecos, da Estante ao Acervo.
            </div>
          </div>
        </>
      ) : (
        <EmailLoginCard onLoggedIn={(u) => setUser(u)} intro={
          <div style={{ fontSize: 12, color: T.brown, fontFamily: T.serif, fontStyle: 'italic', lineHeight: 1.45, marginBottom: 12 }}>
            Entre com seu e-mail para que celular e computador fiquem sempre iguais. Você recebe um código de 6 dígitos — sem senha.
          </div>
        }/>
      )}

      {user && msg && (
        <div style={{ marginTop: 12, padding: '10px 12px', background: '#EFE8DA', borderRadius: 10, fontSize: 12, color: T.brown, lineHeight: 1.4 }}>
          {msg}
        </div>
      )}
    </div>
    </>
  );
}

// AccountSheet — mini-perfil deslizante aberto ao tocar no avatar da home.
// Reaproveita o login/sincronização do CloudAccount, sem o painel de admin.
function AccountSheet({ onClose = () => {} }) {
  return (
    <div onClick={onClose} style={{
      position: 'absolute', inset: 0, background: 'rgba(42,38,32,0.55)',
      display: 'flex', alignItems: 'flex-end', zIndex: 90,
    }}>
      <div onClick={e => e.stopPropagation()} style={{
        width: '100%', background: T.paper, borderRadius: '24px 24px 0 0',
        padding: '14px 20px 28px', maxHeight: '92%', overflow: 'auto',
        fontFamily: T.sans, color: T.ink,
      }}>
        <div style={{ width: 36, height: 4, background: T.hairline, borderRadius: 4, margin: '0 auto 14px' }}/>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
          <button onClick={onClose} style={{
            background: 'transparent', border: 0, cursor: 'pointer', fontSize: 13, color: T.brown,
          }}>Fechar</button>
          <div style={{ fontFamily: T.serif, fontSize: 15, fontWeight: 500 }}>Sua conta</div>
          <div style={{ width: 50 }}/>
        </div>
        <CloudAccount showAdmin={false}/>
      </div>
    </div>
  );
}

// ── Exportar a BIBLIOTECA (livros) como documento legível ──
// Agrupa por status (a estante é o subconjunto aceso; o acervo, a verdade).
// Sem duplicar: owned = lendo + quero + lidos + adormecidos; desejos = !owned.
function _libGroups(books) {
  const V = (typeof window.libraryViews === 'function')
    ? window.libraryViews(books || [])
    : { catalogo: books || [], desejos: [], lendo: [], quero: [], lidos: [], dormem: [] };
  return [
    { t: 'Lendo', arr: V.lendo, stars: false },
    { t: 'Quero ler', arr: V.quero, stars: false },
    { t: 'Lidos', arr: V.lidos, stars: true },
    { t: 'Adormecidos no acervo', arr: V.dormem, stars: false },
    { t: 'Lista de desejos', arr: V.desejos, stars: false },
  ].filter(g => g.arr.length);
}
function _libHeader(books) {
  const V = window.libraryViews ? window.libraryViews(books || []) : { catalogo: books || [], desejos: [] };
  return { hoje: new Date().toLocaleDateString('pt-BR'), nAcervo: V.catalogo.length, nDesejos: V.desejos.length };
}
function buildLibraryMarkdown(books) {
  const sorted = (a) => [...a].sort((x, y) => (x.title || '').localeCompare(y.title || '', 'pt-BR'));
  const nobel = (b) => b.nobel ? ' · Nobel' + (b.nobel.ano ? ' ' + b.nobel.ano : '') : '';
  const stars = (b) => b.rating ? ' — ' + '★'.repeat(b.rating) : '';
  const line = (b, withStars) => `- **${b.title || 'Sem título'}** — ${b.author || 'autor desconhecido'}${b.year ? ' (' + b.year + ')' : ''}${nobel(b)}${withStars ? stars(b) : ''}`;
  const h = _libHeader(books);
  let md = `# Minha biblioteca — Marginália\n\n*Exportado em ${h.hoje} · ${h.nAcervo} livros no acervo · ${h.nDesejos} na lista de desejos*\n`;
  _libGroups(books).forEach(g => { md += `\n## ${g.t} (${g.arr.length})\n` + sorted(g.arr).map(b => line(b, g.stars)).join('\n') + '\n'; });
  return md;
}
function buildLibraryDocHtml(books) {
  const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const sorted = (a) => [...a].sort((x, y) => (x.title || '').localeCompare(y.title || '', 'pt-BR'));
  const nobel = (b) => b.nobel ? ' · Nobel' + (b.nobel.ano ? ' ' + esc(b.nobel.ano) : '') : '';
  const stars = (b) => b.rating ? ' — ' + '★'.repeat(b.rating) : '';
  const li = (b, withStars) => `<li><b>${esc(b.title || 'Sem título')}</b> — ${esc(b.author || 'autor desconhecido')}${b.year ? ' (' + esc(b.year) + ')' : ''}${nobel(b)}${withStars ? stars(b) : ''}</li>`;
  const h = _libHeader(books);
  let body = `<h1>Minha biblioteca — Marginália</h1><p><i>Exportado em ${h.hoje} · ${h.nAcervo} livros no acervo · ${h.nDesejos} na lista de desejos</i></p>`;
  _libGroups(books).forEach(g => { body += `<h2>${esc(g.t)} (${g.arr.length})</h2><ul>` + sorted(g.arr).map(b => li(b, g.stars)).join('') + '</ul>'; });
  return `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8"><title>Minha biblioteca</title></head><body style="font-family:Georgia,'Times New Roman',serif;line-height:1.5">${body}</body></html>`;
}
// Situação de um livro (mesma semântica do _libGroups): desejo · lendo · quero
// ler · lido · adormecido (no acervo, sem status). É a coluna-chave do CSV.
function _bookSituacao(b) {
  if (b && b.owned === false) return 'desejo';
  const s = b && b.status;
  if (s === 'reading' || s === 'paused') return 'lendo';
  if (s === 'tbr') return 'quero ler';
  if (s === 'read') return 'lido';
  return 'adormecido';
}
// CSV (planilha): uma linha por livro, colunas título·autor·ano·situação·estrelas·nobel.
// opts.onlyOwned → Minha biblioteca (tenho); opts.onlyDesejos → Lista de desejos.
// Delimitador vírgula, fim de linha CRLF, campos com vírgula/aspas/quebra entre aspas
// (o BOM UTF-8 vai no momento do download, pra o Excel não corromper os acentos).
function buildLibraryCsv(books, opts = {}) {
  const esc = (v) => { const s = String(v == null ? '' : v); return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  let rows = [...(books || [])];
  if (opts.onlyOwned) rows = rows.filter(b => b.owned !== false);
  if (opts.onlyDesejos) rows = rows.filter(b => b.owned === false);
  rows.sort((x, y) => (x.title || '').localeCompare(y.title || '', 'pt-BR'));
  const lines = ['título,autor,ano,situação,estrelas,nobel'];
  rows.forEach(b => {
    const nobel = b.nobel ? ('Nobel' + (b.nobel.ano ? ' ' + b.nobel.ano : '')) : '';
    lines.push([esc(b.title), esc(b.author), esc(b.year), esc(_bookSituacao(b)), esc(b.rating || ''), esc(nobel)].join(','));
  });
  return lines.join('\r\n');
}

function BackupPanel() {
  const fileRef = React.useRef(null);
  const [msg, setMsg] = React.useState(null);
  const flash = (t) => { setMsg(t); setTimeout(() => setMsg(null), 3500); };

  const exportar = () => {
    if (typeof MG === 'undefined' || !MG.exportJSON) return;
    const json = MG.exportJSON();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const d = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `marginalia-backup-${d}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    flash('Backup exportado. Guarde o arquivo .json em lugar seguro.');
  };

  const importar = (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const ok = MG.importJSON(String(reader.result));
      if (ok) {
        if (typeof window._refreshLive === 'function') window._refreshLive();
        if (typeof window.__rerender === 'function') window.__rerender();
        flash('Backup restaurado com sucesso.');
      } else {
        flash('Arquivo inválido — não foi possível restaurar.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const comecarDoZero = () => {
    const ok = window.confirm(
      'Começar do zero?\n\nIsto apaga TODOS os seus livros e anotações deste aparelho. ' +
      'Não dá para desfazer. Exporte um backup antes, por garantia.'
    );
    if (!ok) return;
    MG.setBooks([]);
    MG.setNotes([]);
    const s = MG.getState();
    s.progress = {};
    MG.setState(s);
    if (typeof window._refreshLive === 'function') window._refreshLive();
    if (typeof window.__rerender === 'function') window.__rerender();
    flash('Pronto — estante limpa. Toque no + para acrescentar seus livros.');
  };

  const baixarMd = () => {
    const notes = window.NOTES || [];
    if (!notes.length) { flash('Você ainda não tem notas para exportar.'); return; }
    const md = buildNotesMarkdown(notes, window.BOOKS || []);
    const blob = new Blob([md], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const d = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `marginalia-notas-${d}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    flash('Notas exportadas em Markdown — abra o arquivo no Obsidian.');
  };

  const copiarMd = async () => {
    const notes = window.NOTES || [];
    if (!notes.length) { flash('Você ainda não tem notas para exportar.'); return; }
    const md = buildNotesMarkdown(notes, window.BOOKS || []);
    try {
      await navigator.clipboard.writeText(md);
      flash('Markdown copiado — cole numa nota nova do Obsidian.');
    } catch (e) {
      flash('Não consegui copiar sozinho. Use "Baixar .md".');
    }
  };

  const _download = (content, mime, filename) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const _bibVazia = () => {
    const books = window.BOOKS || [];
    if (!books.length || window.__demoShelf) { flash('Acrescente seus livros antes de exportar a biblioteca.'); return null; }
    return books;
  };
  const baixarBibliotecaMd = () => {
    const books = _bibVazia(); if (!books) return;
    const d = new Date().toISOString().slice(0, 10);
    _download(buildLibraryMarkdown(books), 'text/markdown', `marginalia-biblioteca-${d}.md`);
    flash('Biblioteca exportada em Markdown — abra no Obsidian.');
  };
  const baixarBibliotecaDoc = () => {
    const books = _bibVazia(); if (!books) return;
    const d = new Date().toISOString().slice(0, 10);
    _download('﻿' + buildLibraryDocHtml(books), 'application/msword', `marginalia-biblioteca-${d}.doc`);
    flash('Biblioteca exportada em Word (.doc).');
  };
  const baixarBibliotecaCsv = () => {
    const books = _bibVazia(); if (!books) return;
    const d = new Date().toISOString().slice(0, 10);
    _download('﻿' + buildLibraryCsv(books, { onlyOwned: true }), 'text/csv;charset=utf-8', `marginalia-biblioteca-${d}.csv`);
    flash('Minha biblioteca exportada em CSV (planilha).');
  };
  const baixarDesejosCsv = () => {
    const books = _bibVazia(); if (!books) return;
    const d = new Date().toISOString().slice(0, 10);
    _download('﻿' + buildLibraryCsv(books, { onlyDesejos: true }), 'text/csv;charset=utf-8', `marginalia-desejos-${d}.csv`);
    flash('Lista de desejos exportada em CSV (planilha).');
  };

  const btn = (extra = {}) => ({
    flex: 1, padding: '11px 12px', borderRadius: 10, cursor: 'pointer',
    fontFamily: T.sans, fontSize: 12, fontWeight: 600, letterSpacing: 0.2,
    border: `1px solid ${T.hairline}`, background: T.cream, color: T.ink, ...extra,
  });

  return (
    <div style={{ padding: '28px 24px 8px' }}>
      <CloudAccount/>
      <div style={{ borderTop: `1px solid ${T.hairline}`, paddingTop: 20 }}>
        <div style={{ fontSize: 10, letterSpacing: 1.6, textTransform: 'uppercase', color: T.muted, fontWeight: 600, marginBottom: 6 }}>
          Backup e dados
        </div>
        <div style={{ fontSize: 12, color: T.brown, fontFamily: T.serif, fontStyle: 'italic', lineHeight: 1.45, marginBottom: 12 }}>
          Sem conta, seus dados ficam só neste aparelho. Exporte um backup de tempos em tempos —
          é um arquivo que você pode restaurar aqui depois, ou levar para outro aparelho.
        </div>
        <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
          <button onClick={exportar} style={btn({ background: T.ink, color: T.cream, border: 0 })}>
            ↓ Exportar backup
          </button>
          <button onClick={() => fileRef.current && fileRef.current.click()} style={btn()}>
            ↑ Importar
          </button>
        </div>
        <button onClick={comecarDoZero} style={btn({ width: '100%', flex: 'none', color: '#8E3E2A', background: 'transparent' })}>
          Começar do zero
        </button>
        <input ref={fileRef} type="file" accept="application/json,.json" onChange={importar} style={{ display: 'none' }}/>
        {msg && (
          <div style={{ marginTop: 12, padding: '10px 12px', background: '#EFE8DA', borderRadius: 10, fontSize: 12, color: T.brown, lineHeight: 1.4 }}>
            {msg}
          </div>
        )}
      </div>

      {/* Levar para o Obsidian — exportar notas em Markdown */}
      <div style={{ borderTop: `1px solid ${T.hairline}`, paddingTop: 20, marginTop: 22 }}>
        <div style={{ fontSize: 10, letterSpacing: 1.6, textTransform: 'uppercase', color: T.muted, fontWeight: 600, marginBottom: 6 }}>
          Levar para o Obsidian
        </div>
        <div style={{ fontSize: 12, color: T.brown, fontFamily: T.serif, fontStyle: 'italic', lineHeight: 1.45, marginBottom: 12 }}>
          Exporte suas notas em Markdown, agrupadas por livro — prontas para colar no seu
          caderno digital. A Marginália alimenta o seu sistema, sem virar mais um silo.
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button onClick={baixarMd} style={btn()}>↓ Baixar .md</button>
          <button onClick={copiarMd} style={btn()}>⧉ Copiar</button>
        </div>
      </div>

      {/* Exportar a biblioteca (livros) em documento legível */}
      <div style={{ borderTop: `1px solid ${T.hairline}`, paddingTop: 20, marginTop: 22 }}>
        <div style={{ fontSize: 10, letterSpacing: 1.6, textTransform: 'uppercase', color: T.muted, fontWeight: 600, marginBottom: 6 }}>
          Exportar a biblioteca
        </div>
        <div style={{ fontSize: 12, color: T.brown, fontFamily: T.serif, fontStyle: 'italic', lineHeight: 1.45, marginBottom: 12 }}>
          Seus livros em um documento, agrupados por lendo · quero ler · lidos · adormecidos ·
          desejos. Em Markdown (para o Obsidian) ou Word (.doc), pronto para imprimir ou guardar.
        </div>
        <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
          <button onClick={baixarBibliotecaMd} style={btn()}>↓ Biblioteca .md</button>
          <button onClick={baixarBibliotecaDoc} style={btn()}>↓ Biblioteca .doc</button>
        </div>
        <div style={{ fontSize: 12, color: T.brown, fontFamily: T.serif, fontStyle: 'italic', lineHeight: 1.45, marginBottom: 10 }}>
          Ou em planilha (.csv) — uma linha por livro (título · autor · ano · situação ·
          estrelas · Nobel), para abrir no Excel, Sheets ou Numbers e ordenar à vontade.
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button onClick={baixarBibliotecaCsv} style={btn()}>↓ Minha biblioteca .csv</button>
          <button onClick={baixarDesejosCsv} style={btn()}>↓ Desejos .csv</button>
        </div>
      </div>

      {/* Feedback de teste */}
      <div style={{ borderTop: `1px solid ${T.hairline}`, paddingTop: 20, marginTop: 22 }}>
        <div style={{ fontSize: 10, letterSpacing: 1.6, textTransform: 'uppercase', color: T.muted, fontWeight: 600, marginBottom: 10 }}>
          Em teste
        </div>
        {typeof FeedbackButton !== 'undefined' && <FeedbackButton variant="block"/>}
      </div>
    </div>
  );
}

function Stat({ n, label, accent, small }) {
  return (
    <div style={{ flex: 1, textAlign: 'center', minWidth: 0 }}>
      <div style={{
        fontFamily: T.serif, fontSize: small ? 22 : 28, fontWeight: 500,
        color: accent, lineHeight: 1, letterSpacing: -0.5,
      }}>{n}</div>
      <div style={{
        fontSize: 9, letterSpacing: 0.8, textTransform: 'uppercase',
        color: T.muted, marginTop: 4, fontWeight: 600, lineHeight: 1.2,
      }}>{label}</div>
    </div>
  );
}

function LibrarySection({ section, view }) {
  return (
    <div style={{ marginBottom: 28 }}>
      <div style={{
        padding: '0 24px 10px', display: 'flex', alignItems: 'center', gap: 8,
        borderBottom: `1px solid ${T.hairline}`,
      }}>
        <div style={{ width: 6, height: 6, borderRadius: '50%', background: section.accent }}/>
        <div style={{
          fontSize: 11, letterSpacing: 1.6, textTransform: 'uppercase',
          color: section.accent, fontWeight: 700,
        }}>
          {section.label}
        </div>
        <div style={{ flex: 1 }}/>
        <div style={{ fontSize: 10, color: T.muted, fontFamily: T.mono, fontVariantNumeric: 'tabular-nums' }}>
          {section.countLabel || section.books.length}
        </div>
      </div>

      {view === 'grid' ? (
        <div style={{
          padding: '14px 24px 0', display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)', gap: 16,
        }}>
          {section.books.map(b => (
            <div key={b.id}
                 onClick={() => { if (typeof window.__openBook === 'function') window.__openBook(b); }}
                 style={{ display: 'flex', flexDirection: 'column', gap: 6, cursor: 'pointer' }}>
              <BookCover title={b.title} author={b.author} tone={b.tone}
                         cover={b.cover} isbn={b.isbn} w={94}/>
              <div style={{ fontFamily: T.serif, fontSize: 11, fontWeight: 500, lineHeight: 1.15, color: T.ink }}>
                {b.title}
              </div>
              <div style={{ fontSize: 9, color: T.muted, fontStyle: 'italic', fontFamily: T.serif }}>
                {b.author}{b.nobel && <NobelMark nobel={b.nobel} size={10}/>}
              </div>
              {shelfDatesLabel(b) && (
                <div style={{ fontSize: 8.5, color: T.muted, fontFamily: T.sans, letterSpacing: 0.2, fontVariantNumeric: 'tabular-nums' }}>
                  {shelfDatesLabel(b)}
                </div>
              )}
              {typeof b.pct === 'number' && b.pct > 0 && b.pct < 100 && (
                <LinearProgress pct={b.pct} height={2}/>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div style={{ padding: '6px 24px 0', display: 'flex', flexDirection: 'column' }}>
          {section.books.map(b => (
            <div key={b.id}
              onClick={() => { if (typeof window.__openBook === 'function') window.__openBook(b); }}
              style={{
                display: 'flex', gap: 12, padding: '12px 0',
                borderBottom: `1px solid ${T.hairlineSoft}`, alignItems: 'center', cursor: 'pointer',
              }}>
              <BookCover title={b.title} author={b.author} tone={b.tone}
                         cover={b.cover} isbn={b.isbn} w={42}/>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontFamily: T.serif, fontSize: 14, fontWeight: 500, lineHeight: 1.15 }}>
                  {b.title}
                </div>
                <div style={{ fontFamily: T.serif, fontStyle: 'italic', fontSize: 11, color: T.brown, marginTop: 2 }}>
                  {b.author}{b.nobel && <NobelMark nobel={b.nobel} size={11}/>}
                </div>
                {shelfDatesLabel(b) && (
                  <div style={{ fontSize: 10, color: T.muted, marginTop: 2, fontFamily: T.sans, letterSpacing: 0.2, fontVariantNumeric: 'tabular-nums' }}>
                    {shelfDatesLabel(b)}
                  </div>
                )}
                {typeof b.pct === 'number' && b.pct > 0 && b.pct < 100 && (
                  <div style={{ marginTop: 6, display: 'flex', alignItems: 'center', gap: 8 }}>
                    <LinearProgress pct={b.pct} height={2} style={{ flex: 1 }}/>
                    <span style={{ fontSize: 9, color: T.muted, fontFamily: T.mono, fontVariantNumeric: 'tabular-nums' }}>
                      {b.pct}%
                    </span>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// BookEditorSheet — folha modal para criar OU editar livro
// Aceita um book opcional. Se ausente, cria novo.
// Permite trocar capa por: upload de arquivo · URL · placeholder
// ─────────────────────────────────────────────────────────────
function BookEditorSheet({ book = null, onClose = () => {} }) {
  const isEdit = !!book?.id;
  const [title, setTitle] = React.useState(book?.title || '');
  const [author, setAuthor] = React.useState(book?.author || '');
  const [publisher, setPublisher] = React.useState(book?.publisher || '');
  // O MUNDO EM LIVROS: país da voz (vazio = o app deduz pelo autor)
  const [country, setCountry] = React.useState(book?.country || '');
  const [year, setYear] = React.useState(book?.year || '');
  const [pages, setPages] = React.useState(book?.pages || '');
  const [tone, setTone] = React.useState(book?.tone || 'terra');
  const [status, setStatus] = React.useState(book?.status || 'tbr');
  // livro do ACERVO (adormecido, status null): editar o autor/capa não pode acordá-lo nem
  // apagar as datas — o status só muda se ela tocar num chip de situação
  const doAcervo = isEdit && !book?.status;
  const [statusTocado, setStatusTocado] = React.useState(false);
  const mudarStatus = (v) => { setStatusTocado(true); setStatus(v); };
  const [currentPage, setCurrentPage] = React.useState(book?.currentPage || '');
  const [projetoUrl, setProjetoUrl] = React.useState(book?.projetoUrl || '');
  const [cover, setCover] = React.useState(book?.cover || '');
  // datas de leitura (YYYY-MM-DD) — em branco = sem data; nunca inventamos
  const [startedAt, setStartedAt] = React.useState(window.diaLocal(book?.startedAt || book?.readingSince));
  const [finishedAt, setFinishedAt] = React.useState(String(book?.finishedAt || '').slice(0, 10));
  const [urlInput, setUrlInput] = React.useState('');
  const [uploadError, setUploadError] = React.useState(null);
  const fileRef = React.useRef(null);

  // busca na internet (Open Library) — preenche capa/autor/ano/páginas
  const [bq, setBq] = React.useState('');
  const [bBusy, setBBusy] = React.useState(false);
  const [bResults, setBResults] = React.useState(null); // null | [] | array
  const [bErr, setBErr] = React.useState(null);

  const searchOnline = async () => {
    if (!bq.trim() || typeof Sources === 'undefined') return;
    setBBusy(true); setBErr(null); setBResults(null);
    try {
      const list = await Sources.searchByTitle(bq.trim());
      setBResults(list);
    } catch (e) { setBErr(e.message || 'falha na busca'); }
    finally { setBBusy(false); }
  };
  const applyResult = async (r) => {
    if (r.title) setTitle(r.title);
    if (r.author && r.author !== 'Desconhecido') setAuthor(r.author);
    if (r.year) setYear(String(r.year).slice(0, 4));
    if (r.pages) setPages(String(r.pages));
    if (r.publisher) setPublisher(r.publisher);
    if (r.cover) setCover(r.cover);
    setBResults(null); setBq('');
    // enriquece pela edição (ISBN) o que faltou — páginas/ano/editora/capa
    if (r.isbn && typeof Sources !== 'undefined' && (!r.pages || !r.year || !r.publisher || !r.cover)) {
      try {
        const d = await Sources.lookupISBN(String(r.isbn).replace(/[^0-9X]/gi, ''));
        if (d) {
          if (!r.pages && d.pages) setPages(String(d.pages));
          if (!r.year && d.year) { const m = String(d.year).match(/\d{4}/); if (m) setYear(m[0]); }
          if (!r.publisher && d.publisher) setPublisher(d.publisher);
          if (!r.cover && d.cover) setCover(d.cover);
        }
      } catch (e) { /* segue com o que já tem */ }
    }
  };

  const tones = [
    { id: 'terra', label: 'terra', bg: '#B0533A' },
    { id: 'olive', label: 'azeitona', bg: '#5E6B3E' },
    { id: 'ochre', label: 'ocre', bg: '#C48A2C' },
    { id: 'rose', label: 'rosa', bg: '#C9836E' },
    { id: 'sage', label: 'sálvia', bg: '#8A9670' },
    { id: 'cream', label: 'creme', bg: '#E8DFC9' },
    { id: 'ink', label: 'tinta', bg: '#2A2620' },
  ];

  const handleFile = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (!f.type.startsWith('image/')) { setUploadError('Selecione uma imagem.'); return; }
    if (f.size > 10 * 1024 * 1024) { setUploadError('Imagem muito grande (máx 10 MB).'); return; }
    setUploadError(null);
    const reader = new FileReader();
    reader.onload = async () => {
      // comprime para miniatura — capa embutida grande estoura o
      // localStorage do iOS e a Biblioteca não persiste no iPad
      try {
        const slim = (typeof MG !== 'undefined' && MG.compressCover)
          ? await MG.compressCover(reader.result) : reader.result;
        // logada: a capa vai para a nuvem e o livro guarda só o link
        let final = slim;
        try { if (window.MGCloud && window.MGCloud.uploadCover) final = await window.MGCloud.uploadCover(slim); } catch (e) { /* fica embutida */ }
        setCover(final);
      } catch {
        if (reader.result.length < 60000) setCover(reader.result);
        else setUploadError('Não consegui processar a imagem. Tente outra foto.');
      }
    };
    reader.onerror = () => setUploadError('Erro ao ler o arquivo.');
    reader.readAsDataURL(f);
  };

  const useUrl = () => {
    const u = urlInput.trim();
    if (!u) return;
    setCover(u);
    setUrlInput('');
  };

  const usePlaceholder = () => setCover('');

  const handleSave = () => {
    if (!title.trim()) { setUploadError('Título é obrigatório.'); return; }
    if (startedAt && finishedAt && status === 'read' && finishedAt < startedAt) {
      setUploadError('O fim da leitura vem antes do início — confira as datas.'); return;
    }
    if (typeof MG === 'undefined' || !MG.addBook) { onClose(); return; }
    const pagesNum = parseInt(pages) || null;
    const cpNum = Math.max(0, parseInt(currentPage) || 0);
    const cpClamped = pagesNum ? Math.min(cpNum, pagesNum) : cpNum;
    const pctCalc = pagesNum ? Math.min(100, Math.round((cpClamped / pagesNum) * 100)) : (book?.pct || 0);
    const patch = {
      title: title.trim(),
      author: author.trim() || 'Anônimo',
      publisher: publisher.trim() || null,
      country: (country.trim() && typeof window.mundoPais === 'function' && window.mundoPais(country))
        ? window.mundoPais(country).nome : (country.trim() || null),
      // continua automático só se ela não mexeu no país que o app tinha posto
      countryAuto: !!(book?.countryAuto && country.trim() === (book?.country || '')),
      year: year.toString().trim() || null,
      pages: pagesNum,
      currentPage: cpClamped,
      pct: pctCalc,
      projetoUrl: /^https:\/\/claude\.ai\/project\//.test(projetoUrl.trim()) ? projetoUrl.trim() : null,
      tone,
      status,
      cover: cover || null,
      // datas de leitura — o que a leitora informou (ou limpou); TBR não tem datas
      startedAt: status === 'tbr' ? null : (startedAt || null),
      finishedAt: status === 'read' ? (finishedAt || null) : null,
      // marca quando virou "Lendo", para a home priorizar o mais recente
      // (só na 1ª vez — reeditar um livro em leitura não muda a ordem)
      ...(status === 'reading' && !book?.readingSince ? { readingSince: new Date().toISOString() } : {}),
    };
    if (doAcervo && !statusTocado) {
      // continua adormecido, com as datas e a marca que tinha
      delete patch.status; delete patch.startedAt; delete patch.finishedAt; delete patch.readingSince;
    }
    let novo = null;
    if (isEdit) {
      MG.updateBook(book.id, patch);
    } else {
      const id = (title || 'livro').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 30) + '-' + Date.now().toString(36).slice(-4);
      novo = { id, ...patch, theme: 'Sem tema', addedAt: new Date().toISOString() };
      MG.addBook(novo);
    }
    onClose();
    // vindo da "primeira porta": cai direto no livro recém-criado, onde o convite
    // "✨ Gerar ecos" já espera — é o uau no livro dela, no minuto 3.
    if (novo && typeof window !== 'undefined' && window.__afterAddOpenBook) {
      window.__afterAddOpenBook = false;
      window.__openBookTab = 'ecos'; // cai direto na aba Ecos, onde o convite espera
      if (typeof window.__openBook === 'function') setTimeout(() => window.__openBook(novo), 100);
    }
  };

  return (
    <div onClick={onClose} style={{
      position: 'absolute', inset: 0, background: 'rgba(42,38,32,0.5)',
      display: 'flex', alignItems: 'flex-end', zIndex: 80,
    }}>
      <div onClick={e => e.stopPropagation()} style={{
        width: '100%', background: T.paper, borderRadius: '24px 24px 0 0',
        padding: '14px 20px 28px', maxHeight: '92%', overflow: 'auto',
        fontFamily: T.sans, color: T.ink,
      }}>
        {/* drag handle */}
        <div style={{ width: 36, height: 4, background: T.hairline, borderRadius: 4, margin: '0 auto 14px' }}/>

        {/* header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
          <button onClick={onClose} style={{
            background: 'transparent', border: 0, cursor: 'pointer',
            fontSize: 13, color: T.brown,
          }}>Cancelar</button>
          <div style={{ fontFamily: T.serif, fontSize: 15, fontWeight: 500 }}>
            {isEdit ? 'Editar livro' : 'Novo livro'}
          </div>
          <button onClick={handleSave} style={{
            background: T.ink, color: T.cream, border: 0, borderRadius: 999,
            padding: '7px 14px', fontSize: 12, fontWeight: 600, cursor: 'pointer', letterSpacing: 0.3,
          }}>Salvar</button>
        </div>

        {/* busca na internet — só ao adicionar livro novo */}
        {!isEdit && (
          <div style={{ marginBottom: 18 }}>
            <FieldLabel>Buscar na internet</FieldLabel>
            <div style={{ display: 'flex', gap: 6 }}>
              <input value={bq} onChange={e => setBq(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && searchOnline()}
                placeholder="título e autor — ex.: Mefisto Klaus Mann"
                style={{ flex: 1, padding: '10px 12px', border: `1px solid ${T.hairline}`,
                         borderRadius: 10, background: T.cream, color: T.ink,
                         fontFamily: T.sans, fontSize: 13, outline: 'none' }}/>
              <button onClick={searchOnline} disabled={bBusy || !bq.trim()} style={{
                background: T.terra, color: T.cream, border: 0, borderRadius: 10,
                padding: '0 16px', fontSize: 12, fontWeight: 600, cursor: bBusy ? 'wait' : 'pointer',
                letterSpacing: 0.3, opacity: (bBusy || !bq.trim()) ? 0.6 : 1,
              }}>{bBusy ? '…' : 'Buscar'}</button>
            </div>
            <div style={{ fontSize: 11, color: T.muted, fontFamily: T.serif, fontStyle: 'italic', marginTop: 6, lineHeight: 1.4 }}>
              Acha capa, autor e dados sozinho. Toque num resultado para preencher — depois é só ajustar e salvar.
            </div>
            {bErr && <div style={{ marginTop: 8, padding: '8px 10px', background: '#F4D9D0', borderRadius: 8, fontSize: 11, color: '#8E3E2A' }}>Erro: {bErr}</div>}
            {bResults && bResults.length === 0 && (
              <div style={{ marginTop: 8, fontSize: 12, color: T.muted, fontStyle: 'italic', fontFamily: T.serif }}>
                Nada encontrado. Tente outras palavras ou preencha à mão abaixo.
              </div>
            )}
            {bResults && bResults.length > 0 && (
              <div style={{ marginTop: 10, display: 'flex', flexDirection: 'column', gap: 8 }}>
                {bResults.slice(0, 8).map((r, i) => (
                  <div key={i} onClick={() => applyResult(r)} style={{
                    display: 'flex', gap: 10, padding: 10, background: T.cream,
                    borderRadius: 10, border: `1px solid ${T.hairline}`, cursor: 'pointer', alignItems: 'flex-start',
                  }}>
                    {r.cover
                      ? <img src={r.cover} alt={r.title} style={{ width: 40, height: 60, objectFit: 'cover', borderRadius: 3, flexShrink: 0, boxShadow: '0 1px 4px rgba(0,0,0,0.15)' }} onError={e => e.target.style.display = 'none'}/>
                      : <div style={{ width: 40, height: 60, borderRadius: 3, background: T.bone, border: `1px solid ${T.hairline}`, flexShrink: 0 }}/>}
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontFamily: T.serif, fontSize: 14, fontWeight: 500, lineHeight: 1.2 }}>{r.title}</div>
                      <div style={{ fontFamily: T.serif, fontStyle: 'italic', fontSize: 12, color: T.brown, marginTop: 2 }}>{r.author}</div>
                      <div style={{ fontSize: 10, color: T.muted, fontFamily: T.mono, letterSpacing: 0.3, marginTop: 2 }}>{[r.year, r.pages && (r.pages + ' pág'), r.publisher].filter(Boolean).join(' · ')}</div>
                    </div>
                    <Icon name="plus" size={16} color={T.terra}/>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* preview da capa */}
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 18 }}>
          <BookCover title={title || 'Sem título'} author={author || 'Sem autor'}
                     tone={tone} cover={cover || null} w={120}/>
        </div>

        {/* opções de capa */}
        <div style={{ marginBottom: 18 }}>
          <div style={{ fontSize: 10, letterSpacing: 1.6, textTransform: 'uppercase', color: T.muted, marginBottom: 8, fontWeight: 600 }}>
            Capa
          </div>
          <div style={{ display: 'flex', gap: 6, marginBottom: 10, flexWrap: 'wrap' }}>
            <button onClick={() => fileRef.current?.click()} style={{
              flex: 1, minWidth: 90, padding: '10px 8px', borderRadius: 10,
              background: T.cream, color: T.ink,
              border: `1px solid ${T.hairline}`, cursor: 'pointer',
              fontFamily: T.sans, fontSize: 12, fontWeight: 500,
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
            }}>
              <Icon name="stack" size={14}/> Do meu telefone
            </button>
            <input ref={fileRef} type="file" accept="image/*" onChange={handleFile}
                   style={{ display: 'none' }}/>
            <button onClick={usePlaceholder} style={{
              flex: 1, minWidth: 90, padding: '10px 8px', borderRadius: 10,
              background: !cover ? T.ink : T.cream, color: !cover ? T.cream : T.ink,
              border: `1px solid ${!cover ? T.ink : T.hairline}`, cursor: 'pointer',
              fontFamily: T.sans, fontSize: 12, fontWeight: 500,
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
            }}>
              <Icon name="book" size={14}/> Capa de papel
            </button>
          </div>
          {/* URL da web */}
          <div style={{ display: 'flex', gap: 6 }}>
            <input value={urlInput} onChange={e => setUrlInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && useUrl()}
              placeholder="ou cole URL de uma imagem da web"
              style={{
                flex: 1, padding: '10px 12px', border: `1px solid ${T.hairline}`,
                borderRadius: 10, background: T.cream, color: T.ink,
                fontFamily: T.sans, fontSize: 12, outline: 'none',
              }}/>
            <button onClick={useUrl} disabled={!urlInput.trim()} style={{
              background: T.terra, color: T.cream, border: 0, borderRadius: 10,
              padding: '0 14px', fontSize: 12, fontWeight: 600,
              cursor: urlInput.trim() ? 'pointer' : 'default',
              opacity: urlInput.trim() ? 1 : 0.5, letterSpacing: 0.3,
            }}>Usar</button>
          </div>
          {uploadError && (
            <div style={{ marginTop: 8, padding: '8px 10px', background: '#F4D9D0',
                          borderRadius: 6, fontSize: 11, color: '#8E3E2A' }}>
              {uploadError}
            </div>
          )}
          {!cover && (
            <div style={{ marginTop: 12 }}>
              <div style={{ fontSize: 10, letterSpacing: 1.4, textTransform: 'uppercase', color: T.muted, marginBottom: 6, fontWeight: 600 }}>
                Cor do papel
              </div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {tones.map(c => (
                  <button key={c.id} onClick={() => setTone(c.id)} title={c.label} style={{
                    width: 26, height: 26, borderRadius: '50%', background: c.bg,
                    border: `2px solid ${tone === c.id ? T.ink : 'transparent'}`,
                    cursor: 'pointer',
                  }}/>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* status do livro */}
        <div style={{ marginBottom: 14 }}>
          <div style={{ fontSize: 10, letterSpacing: 1.6, textTransform: 'uppercase', color: T.muted, marginBottom: 8, fontWeight: 600 }}>
            Status
          </div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {[
              { id: 'reading', l: 'Lendo', c: T.terra },
              { id: 'tbr',     l: 'Quero ler', c: T.ochre },
              { id: 'paused',  l: 'Pausado', c: T.muted },
              { id: 'read',    l: 'Lido',  c: T.olive },
            ].map(s => (
              <button key={s.id} onClick={() => {
                mudarStatus(s.id);
                // sugere hoje quando o gesto é "estou começando/terminando agora" —
                // visível e apagável (nunca gravamos data escondida)
                if (s.id === 'reading' && !startedAt) setStartedAt(hojeLocalISO());
                if (s.id === 'read' && !finishedAt && (book?.status === 'reading' || book?.status === 'paused')) setFinishedAt(hojeLocalISO());
              }} style={{
                padding: '8px 14px', borderRadius: 999,
                background: ((!doAcervo || statusTocado) && status === s.id) ? s.c : 'transparent',
                color: ((!doAcervo || statusTocado) && status === s.id) ? T.cream : T.brown,
                border: `1px solid ${((!doAcervo || statusTocado) && status === s.id) ? s.c : T.hairline}`,
                fontFamily: T.sans, fontSize: 12, fontWeight: 500, cursor: 'pointer',
              }}>{s.l}</button>
            ))}
          </div>
        </div>

        {doAcervo && !statusTocado && (
          <div style={{ fontSize: 11.5, color: T.brown, fontFamily: T.serif, fontStyle: 'italic', marginTop: -8, marginBottom: 14 }}>
            Este livro está no acervo (adormecido). Ele continua lá — toque numa situação só se quiser trazê-lo para a estante.
          </div>
        )}

        {/* datas de leitura — aparecem conforme o status; em branco = sem data */}
        {(status !== 'tbr' && !(doAcervo && !statusTocado)) && (
          <>
            <div style={{ display: 'flex', gap: 10 }}>
              <FieldRow label="Início da leitura" value={startedAt} onChange={setStartedAt} small type="date"/>
              {status === 'read' && (
                <FieldRow label="Fim da leitura" value={finishedAt} onChange={setFinishedAt} small type="date"/>
              )}
            </div>
            <div style={{ fontSize: 10.5, color: T.muted, fontFamily: T.serif, fontStyle: 'italic', margin: '-6px 0 12px', lineHeight: 1.4 }}>
              Não lembra? Deixe em branco — melhor sem data do que com data errada.
            </div>
          </>
        )}

        {/* metadata fields */}
        <FieldRow label="Título" value={title} onChange={setTitle} placeholder="ex.: Mefisto"/>
        <FieldRow label="Autor" value={author} onChange={setAuthor} placeholder="ex.: Klaus Mann"/>
        <FieldRow label="Editora" value={publisher} onChange={setPublisher} placeholder="ex.: Companhia das Letras"/>
        <PaisDoAutorField author={author} value={country} onChange={setCountry}/>
        <div style={{ display: 'flex', gap: 10 }}>
          <FieldRow label="Ano" value={year} onChange={setYear} placeholder="2020" small/>
          <FieldRow label="Páginas" value={pages} onChange={setPages} placeholder="304" small type="number"/>
        </div>
        <FieldRow label="Página atual (progresso)" value={currentPage} onChange={setCurrentPage} placeholder="0" type="number"/>
        <FieldRow label="Projeto de leitura no Claude (link)" value={projetoUrl} onChange={setProjetoUrl} placeholder="https://claude.ai/project/…"/>

        {isEdit && (
          <button onClick={() => {
            const ok = window.confirm(`Apagar "${book.title}" da sua biblioteca?\n\nIsto apaga o livro, o diário e as notas dele. Não dá para desfazer. (Para só tirar da estante, use "Devolver ao acervo".)`);
            if (!ok) return;
            if (typeof MG !== 'undefined' && MG.removeBook) MG.removeBook(book.id);
            if (typeof window.__setRoute === 'function') window.__setRoute('library');
            onClose();
          }} style={{
            width: '100%', marginTop: 18, padding: '12px', borderRadius: 10,
            background: 'transparent', border: `1px solid ${T.hairline}`,
            color: '#8E3E2A', fontFamily: T.sans, fontSize: 13, fontWeight: 600,
            letterSpacing: 0.3, cursor: 'pointer',
          }}>Apagar livro da biblioteca</button>
        )}
      </div>
    </div>
  );
}

// País do livro na ficha (abaixo do autor). Sem país gravado mas conhecido pelo autor →
// grava agora (o livro "passou por aqui"); desconhecido → convite para marcar.
function PaisDoLivroLinha({ b, onEdit }) {
  const p = window.paisDoLivro(b);
  React.useEffect(() => {
    if (b && b.id && !b.country && p && typeof MG !== 'undefined' && MG.updateBook) MG.updateBook(b.id, {});
  }, [b && b.id, b && b.country, p && p.id]);
  if (!p) {
    return (
      <button onClick={onEdit} style={{
        display: 'inline-flex', alignItems: 'center', gap: 6, margin: '-6px 0 12px', padding: '5px 10px', borderRadius: 999,
        border: `1px dashed ${T.terra}`, background: 'rgba(176,83,58,0.06)', color: T.terra, cursor: 'pointer',
        fontFamily: T.sans, fontSize: 11, fontWeight: 600,
      }}>
        <Icon name="globe" size={13} color={T.terra}/> Marcar o país do autor
      </button>
    );
  }
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6, margin: '-6px 0 12px', fontFamily: T.sans, fontSize: 11, color: T.muted }}>
      <Icon name="globe" size={13} color={T.terra}/>
      <span><span style={{ color: T.ink, fontWeight: 600 }}>{p.nome}{window.regiaoDoLivro && window.regiaoDoLivro(b) ? '/' + window.regiaoDoLivro(b) : ''}</span> · {p.continente}</span>
    </div>
  );
}

// País do autor — alimenta O Mundo em Livros. Em branco, vale o país que o
// app deduz pelo autor (mostrado como sugestão); escrito, vence sempre.
function PaisDoAutorField({ author, value, onChange }) {
  const deduzido = (typeof window.paisDoAutor === 'function') ? window.paisDoAutor(author) : null;
  const escrito = value.trim();
  const reconhecido = escrito && typeof window.mundoPais === 'function' ? window.mundoPais(escrito) : null;
  const nomes = (window.MUNDO_PAISES || []).map(p => p[1]).concat((window.MUNDO_EXTRAS || []).map(p => p[1]));
  return (
    <div style={{ marginBottom: 12 }}>
      <div style={{ fontSize: 10, letterSpacing: 1.4, textTransform: 'uppercase', color: T.muted, marginBottom: 4, fontWeight: 600 }}>
        País do autor · O Mundo em Livros
      </div>
      <input list="mg-paises" value={value} onChange={e => onChange(e.target.value)}
        placeholder={deduzido ? deduzido.nome : 'ex.: Nigéria'}
        style={{
          width: '100%', padding: '10px 12px', border: `1px solid ${T.hairline}`,
          borderRadius: 8, background: T.cream, color: T.ink,
          fontFamily: T.serif, fontSize: 14, outline: 'none',
        }}/>
      <datalist id="mg-paises">{nomes.sort((x, y) => x.localeCompare(y, 'pt')).map(n => <option key={n} value={n}/>)}</datalist>
      <div style={{ fontSize: 10.5, color: escrito && !reconhecido ? T.terra : T.muted, fontFamily: T.serif, fontStyle: 'italic', marginTop: 4, lineHeight: 1.4 }}>
        {escrito && !reconhecido
          ? 'Não reconheço esse país no mapa — escolha um nome da lista.'
          : escrito
            ? `Conta para ${reconhecido.nome} (${reconhecido.continente}).`
            : deduzido
              ? `Em branco, conta para ${deduzido.nome} — a voz de quem escreveu.`
              : 'Ainda não sei de onde é esta voz — escreva o país para acender o mapa.'}
      </div>
    </div>
  );
}

function FieldRow({ label, value, onChange, placeholder, small, type = 'text' }) {
  return (
    <div style={{ marginBottom: 12, flex: small ? 1 : 'auto' }}>
      <div style={{ fontSize: 10, letterSpacing: 1.4, textTransform: 'uppercase', color: T.muted, marginBottom: 4, fontWeight: 600 }}>
        {label}
      </div>
      <input type={type} value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder}
        style={{
          width: '100%', padding: '10px 12px', border: `1px solid ${T.hairline}`,
          borderRadius: 8, background: T.cream, color: T.ink,
          fontFamily: T.serif, fontSize: 14, outline: 'none',
        }}/>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// FeedbackButton — recado leve de quem está testando (vai por e-mail)
// variant 'inline' = chamada discreta na home; 'block' = botão no painel
// ─────────────────────────────────────────────────────────────
function FeedbackButton({ variant = 'block' }) {
  const [open, setOpen] = React.useState(false);
  const [text, setText] = React.useState('');
  const [nome, setNome] = React.useState('');
  const [sent, setSent] = React.useState(false);

  React.useEffect(() => {
    if (!open) return;
    (async () => {
      try {
        const u = window.MGCloud ? await window.MGCloud.currentUser() : null;
        if (u) setNome((u.user_metadata && u.user_metadata.name) || u.email || '');
      } catch (e) { /* sem conta tudo bem */ }
    })();
  }, [open]);

  const enviar = () => {
    const t = text.trim();
    if (!t) return;
    const ver = window.APP_VERSION || '';
    const subject = 'Marginália — feedback de teste';
    const body = t + '\n\n———\n' +
      (nome ? `De: ${nome}\n` : '') +
      `Enviado de clubemarginalia.com.br${ver ? ' · v' + ver : ''}`;
    window.location.href = 'mailto:maritei2010@gmail.com?subject=' +
      encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
    setSent(true);
    setTimeout(() => { setOpen(false); setSent(false); setText(''); }, 1400);
  };

  const trigger = variant === 'inline' ? (
    <div onClick={() => setOpen(true)} style={{
      padding: '13px 16px', background: 'transparent',
      border: `1px dashed ${T.hairline}`, borderRadius: 12, cursor: 'pointer',
      display: 'flex', alignItems: 'center', gap: 11, marginBottom: 8,
    }}>
      <Icon name="note" size={16} color={T.terra}/>
      <div style={{ minWidth: 0 }}>
        <div style={{ fontFamily: T.serif, fontSize: 14, fontWeight: 500, color: T.ink }}>
          Conte o que você achou
        </div>
        <div style={{ fontSize: 11, color: T.muted, marginTop: 1, lineHeight: 1.3 }}>
          O app está em teste — sua impressão ajuda a moldar o clube.
        </div>
      </div>
    </div>
  ) : (
    <button onClick={() => setOpen(true)} style={{
      width: '100%', padding: '11px 12px', borderRadius: 10, cursor: 'pointer',
      fontFamily: T.sans, fontSize: 12, fontWeight: 600, letterSpacing: 0.2,
      border: `1px solid ${T.hairline}`, background: T.cream, color: T.ink,
      display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
    }}>
      <Icon name="note" size={14} color={T.terra}/> Enviar feedback
    </button>
  );

  return (
    <>
      {trigger}
      {open && (
        <div onClick={() => setOpen(false)} style={{
          position: 'absolute', inset: 0, background: 'rgba(42,38,32,0.55)',
          display: 'flex', alignItems: 'flex-end', zIndex: 90,
        }}>
          <div onClick={e => e.stopPropagation()} style={{
            width: '100%', background: T.paper, borderRadius: '24px 24px 0 0',
            padding: '14px 20px 28px', maxHeight: '92%', overflow: 'auto',
            fontFamily: T.sans, color: T.ink,
          }}>
            <div style={{ width: 36, height: 4, background: T.hairline, borderRadius: 4, margin: '0 auto 14px' }}/>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
              <button onClick={() => setOpen(false)} style={{
                background: 'transparent', border: 0, cursor: 'pointer', fontSize: 13, color: T.brown,
              }}>Fechar</button>
              <div style={{ fontFamily: T.serif, fontSize: 15, fontWeight: 500 }}>Feedback</div>
              <div style={{ width: 50 }}/>
            </div>

            {sent ? (
              <div style={{
                padding: '24px 8px', textAlign: 'center',
                fontFamily: T.serif, fontSize: 15, color: T.ink, lineHeight: 1.5,
              }}>
                Obrigada 💛<br/>
                <span style={{ fontSize: 13, color: T.brown, fontStyle: 'italic' }}>
                  Abrindo seu e-mail para enviar…
                </span>
              </div>
            ) : (
              <>
                <div style={{
                  fontSize: 12, color: T.brown, fontFamily: T.serif, fontStyle: 'italic',
                  marginBottom: 12, lineHeight: 1.5,
                }}>
                  O que está funcionando? O que travou ou incomodou? Toda impressão ajuda.
                </div>
                <textarea
                  value={text}
                  onChange={e => setText(e.target.value)}
                  placeholder="Escreva aqui…"
                  rows={5}
                  style={{
                    width: '100%', padding: '12px 14px', border: `1px solid ${T.hairline}`,
                    borderRadius: 12, background: T.cream, color: T.ink,
                    fontFamily: T.serif, fontSize: 14, lineHeight: 1.5, outline: 'none',
                    resize: 'vertical', boxSizing: 'border-box', marginBottom: 12,
                  }}/>
                <button onClick={enviar} disabled={!text.trim()} style={{
                  width: '100%', padding: '14px', borderRadius: 12,
                  background: text.trim() ? T.ink : T.hairline,
                  color: T.cream, border: 0, cursor: text.trim() ? 'pointer' : 'default',
                  fontFamily: T.sans, fontSize: 14, fontWeight: 600, letterSpacing: 0.4,
                }}>Enviar</button>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}

// ─────────────────────────────────────────────────────────────
// ShareRecommendationSheet — cartão de recomendação (livro + estrelas + texto)
// ─────────────────────────────────────────────────────────────
function ShareRecommendationSheet({ book, onClose = () => {} }) {
  const [canvas, setCanvas] = React.useState(null);
  const [copied, setCopied] = React.useState(false);
  const previewRef = React.useRef(null);
  const fileRef = React.useRef(null); // PNG pronto p/ navigator.share (iOS exige chamar no gesto do toque)

  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      if (typeof Share === 'undefined' || !Share.renderRecommendationCard) return;
      await Share.preloadSymbol();
      if (cancelled) return;
      const c = await Share.renderRecommendationCard({ book });
      if (cancelled) return;
      setCanvas(c);
    })();
    return () => { cancelled = true; };
  }, [book]);

  React.useEffect(() => {
    if (!canvas || !previewRef.current) return;
    previewRef.current.innerHTML = '';
    const display = canvas.cloneNode(true);
    display.getContext('2d').drawImage(canvas, 0, 0);
    display.style.width = '100%';
    display.style.height = 'auto';
    display.style.display = 'block';
    display.style.borderRadius = '12px';
    display.style.border = `1px solid ${T.hairline}`;
    previewRef.current.appendChild(display);
  }, [canvas]);

  const loading = !canvas;
  const note = { text: (book.recommendation || '').trim() || book.title };

  const handleDownload = () => {
    if (!canvas) return;
    const safeTitle = (book.title || 'recomendacao').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 30);
    Share.download(canvas, `marginalia-recomendacao-${safeTitle}.png`);
  };
  const handleCopy = async () => {
    if (!canvas) return;
    const ok = await Share.copyToClipboard(canvas);
    if (ok) { setCopied(true); setTimeout(() => setCopied(false), 2000); }
  };

  // pré-gera o PNG assim que o card fica pronto, para que o toque em "Compartilhar"
  // chame navigator.share IMEDIATAMENTE — no iOS standalone o gesto não pode esperar um await.
  React.useEffect(() => {
    fileRef.current = null;
    if (!canvas) return;
    const safe = (book.title || 'recomendacao').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 30);
    canvas.toBlob((blob) => {
      if (blob) fileRef.current = new File([blob], `marginalia-recomendacao-${safe}.png`, { type: 'image/png' });
    }, 'image/png');
  }, [canvas]);

  const handleShare = async () => {
    const file = fileRef.current;
    if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: `${book.title} — ${book.author}`, text: note.text });
        return;
      } catch (e) {
        if (e && e.name === 'AbortError') return; // a leitora fechou o menu — tudo certo
      }
    }
    handleDownload(); // sem Web Share: cai para baixar o PNG
  };

  return (
    <div onClick={onClose} style={{
      position: 'absolute', inset: 0, background: 'rgba(42,38,32,0.55)',
      display: 'flex', alignItems: 'flex-end', zIndex: 80,
    }}>
      <div onClick={e => e.stopPropagation()} style={{
        width: '100%', background: T.paper, borderRadius: '24px 24px 0 0',
        padding: '14px 20px 28px', maxHeight: '92%', overflow: 'auto',
        fontFamily: T.sans, color: T.ink,
      }}>
        <div style={{ width: 36, height: 4, background: T.hairline, borderRadius: 4, margin: '0 auto 14px' }}/>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
          <button onClick={onClose} style={{ background: 'transparent', border: 0, cursor: 'pointer', fontSize: 13, color: T.brown }}>Fechar</button>
          <div style={{ fontFamily: T.serif, fontSize: 15, fontWeight: 500 }}>Cartão de recomendação</div>
          <div style={{ width: 50 }}/>
        </div>

        <div style={{ marginBottom: 18, position: 'relative' }}>
          <div ref={previewRef}/>
          {loading && (
            <div style={{
              position: 'absolute', inset: 0, width: '100%', aspectRatio: 1,
              background: T.cream, borderRadius: 12, display: 'flex',
              alignItems: 'center', justifyContent: 'center',
              color: T.muted, fontFamily: T.serif, fontStyle: 'italic',
            }}>gerando…</div>
          )}
        </div>

        <div style={{ fontSize: 12, color: T.brown, fontFamily: T.serif, fontStyle: 'italic', textAlign: 'center', marginBottom: 18, lineHeight: 1.5 }}>
          1080×1080 · pronto para Instagram, WhatsApp, e-mail
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <button onClick={handleShare} style={{
            padding: '14px', borderRadius: 12, background: T.ink, color: T.cream,
            border: 0, cursor: 'pointer', fontFamily: T.sans, fontSize: 14, fontWeight: 600,
            letterSpacing: 0.4, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
          }}>
            <Icon name="share" size={16} color={T.cream}/> Compartilhar
          </button>
          <div style={{ display: 'flex', gap: 8 }}>
            <button onClick={handleDownload} style={{
              flex: 1, padding: '12px', borderRadius: 12, background: T.cream, color: T.ink,
              border: `1px solid ${T.hairline}`, cursor: 'pointer', fontFamily: T.sans, fontSize: 13, fontWeight: 500,
            }}>Baixar PNG</button>
            <button onClick={handleCopy} style={{
              flex: 1, padding: '12px', borderRadius: 12,
              background: copied ? T.olive : T.cream, color: copied ? T.cream : T.ink,
              border: `1px solid ${copied ? T.olive : T.hairline}`, cursor: 'pointer',
              fontFamily: T.sans, fontSize: 13, fontWeight: 500,
            }}>{copied ? 'Copiado ✓' : 'Copiar'}</button>
          </div>
        </div>
      </div>
    </div>
  );
}

Object.assign(window, {
  ScreenBookDetail, ScreenNoteEditor,
  ScreenLibrary, ScreenAcervo, ScreenRetrospectiva, ScreenFoco,
  ScreenMetas, ChallengeCard, ChallengeSuggestion, ChallengeEditorSheet, FieldLabel,
  BookEditorSheet, LibrarySection, Stat, BrandMark, ShareNoteSheet,
  ShareRecommendationSheet, StarRating, MinhaAvaliacao,
  PonteCard, PontesEstante, SectionLabel, FeedbackButton, buildNotesMarkdown,
  NOTE_KINDS, noteKind, noteKindColor, noteKindLabel,
  // usados pelo app principal (src/app-main.jsx) — como módulos, função
  // declarada não vira global sozinha; precisa estar neste export
  AccountSheet, ScreenAguardandoApp, ScreenGruposCloud, ScreenGrupoDetalheCloud,
  EmailLoginCard, WelcomeNewMember, TirarPoeiraSheet, ChegadaSequence,
  AlimentarSheet, GuiaMarginalia,
});
