// lib/cloud.jsx — sincronização opcional na nuvem (Supabase) — Fase 1
// Modelo simples: uma linha por usuária (tabela marginalia_state), com o
// estado completo do app em JSON. Mescla nuvem x local pela data mais recente.
// Login por código de 6 dígitos (OTP) — ideal para PWA no iPhone.
(function () {
  const SUPABASE_URL = 'https://rpsiewnsvqpeadwaqsib.supabase.co';
  const SUPABASE_KEY = 'sb_publishable_QyDwy0ZCCRYzSFfTXCXQYQ_h3vEAL3I';
  const ADMIN_EMAIL = 'maritei2010@gmail.com'; // administradora do app (aprova quem entra)

  if (!window.supabase || !window.supabase.createClient || typeof MG === 'undefined') {
    console.warn('[Marginália] nuvem indisponível (supabase-js ou MG ausente).');
    window.MGCloud = { available: false };
    return;
  }

  const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: false,
      storageKey: 'marginalia-auth',
    },
  });

  let pushTimer = null;

  function setStatus(s) {
    window.__cloudStatus = s;
    if (typeof window.__rerender === 'function') window.__rerender();
  }

  async function currentUser() {
    try { const { data } = await sb.auth.getUser(); return data && data.user ? data.user : null; }
    catch { return null; }
  }

  // lê a nuvem. Devolve { ok: true, row } — row null = ainda não há linha (conta nova) —
  // ou { ok: false } quando a leitura FALHOU (rede, token). Falha nunca pode ser tratada
  // como "nuvem vazia": subir o estado local por cima apagaria o que está lá.
  async function pull() {
    try {
      const { data, error } = await sb
        .from('marginalia_state')
        .select('data, updated_at')
        .maybeSingle();
      if (error) { console.warn('[nuvem] pull:', error.message); return { ok: false }; }
      return { ok: true, row: data || null };
    } catch (e) { console.warn('[nuvem] pull:', e && e.message); return { ok: false }; }
  }

  // grava localmente o resultado de um merge SEM agendar outro envio (evita laço)
  let silencio = false;
  function salvarSilencioso(st) { silencio = true; try { MG.setState(st); } finally { silencio = false; } }
  function atualizarTela() {
    if (typeof window._refreshLive === 'function') window._refreshLive();
    if (typeof window.__rerender === 'function') window.__rerender();
  }
  // o que importa comparar entre o estado local e o mesclado (ignora carimbos do estado)
  const essencial = (st) => { try { return JSON.stringify([st.books, st.notes, st.readingLog, st.ficou, st.challenges, st.progress, st.ecos, st.dailyGoal, st.weeklyGoal, st.clubeAjustes, st.joinedGrupos, st.joinedDesafios, st.mundoDesafio]); } catch (e) { return String(Math.random()); } };

  // ENVIO SEGURO: antes de subir, puxa a nuvem e mescla. Assim um aparelho que ficou dias
  // aberto em segundo plano nunca sobe um estado velho por cima do que outro aparelho gravou.
  // Se a leitura falhar, não sobe nada (fica guardado aqui e tenta de novo depois).
  let enviando = false, enviarDeNovo = false, retryTimer = null;
  async function push() {
    const user = await currentUser();
    if (!user) return;
    if (enviando) { enviarDeNovo = true; return; }
    enviando = true;
    try {
      setStatus('Sincronizando…');
      const r = await pull();
      if (!r.ok) {
        setStatus('Sem conexão — guardado neste aparelho; tento de novo em instantes');
        if (retryTimer) clearTimeout(retryTimer);
        retryTimer = setTimeout(() => { retryTimer = null; push(); }, 30000);
        return;
      }
      const local = MG.getState();
      const merged = r.row ? mergeStates(local, r.row.data) : local;
      if (r.row && essencial(merged) !== essencial(local)) { salvarSilencioso(merged); atualizarTela(); }
      const { error } = await sb.from('marginalia_state').upsert({
        user_id: user.id,
        data: merged,
        updated_at: new Date().toISOString(),
      });
      if (error) { console.warn('[nuvem] push:', error.message); setStatus('Erro ao sincronizar'); }
      else setStatus('Sincronizado');
    } finally {
      enviando = false;
      if (enviarDeNovo) { enviarDeNovo = false; schedulePush(); }
    }
  }

  function schedulePush() {
    if (silencio) return;
    if (pushTimer) clearTimeout(pushTimer);
    pushTimer = setTimeout(() => { pushTimer = null; push(); }, 1500);
  }

  // Se o app for pro fundo (troca de app no iPhone, fechar a aba) com um push
  // ainda agendado, despacha na hora — senão a edição fica só neste aparelho
  // até a próxima abertura, e pode perder pro merge de outro aparelho.
  function flushPush() {
    if (!pushTimer) return;
    clearTimeout(pushTimer);
    pushTimer = null;
    push();
  }
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flushPush();
  });
  window.addEventListener('pagehide', flushPush);

  // Mesclagem SEGURA por união: nunca apaga itens de um lado.
  // Livros/notas/desafios são unidos por id; em conflito, prevalece a versão
  // do estado com updatedAt mais recente. Progresso/prefs também mesclados.
  function mergeStates(localS, cloudS) {
    if (!cloudS) return localS;
    if (!localS) return cloudS;
    const newer = (cloudS.updatedAt || '') > (localS.updatedAt || '') ? cloudS : localS;
    const older = newer === cloudS ? localS : cloudS;
    // União por id. Em CONFLITO (mesmo id nos dois lados), vence o item com
    // `updatedAt` mais recente — assim a última edição DAQUELE livro prevalece,
    // mesmo que o outro aparelho tenha o estado mais novo no geral. Itens sem
    // carimbo (legado) caem no comportamento antigo: prevalece o estado mais novo.
    const unionById = (key) => {
      const m = new Map();
      const consider = (x) => {
        if (!x || x.id == null) return;
        const prev = m.get(x.id);
        if (!prev) { m.set(x.id, x); return; }
        const xu = x.updatedAt || '';
        const pu = prev.updatedAt || '';
        if (xu && xu > pu) m.set(x.id, x);   // este item é mais recente → vence
      };
      (newer[key] || []).forEach(consider);  // estado mais novo entra primeiro
      (older[key] || []).forEach(consider);  // só sobrescreve se o item for mais recente
      return [...m.values()];
    };
    const bothNull = (k) => localS[k] === null && cloudS[k] === null;
    // chaves "inteiras" (meta diária, ajustes dos clubes, círculos/desafios em que entrou):
    // vence a versão com o carimbo DAQUELA chave mais recente — não a do estado inteiro,
    // senão marcar uma página num aparelho desfazia a meta mudada no outro
    const carA = localS._carimbos || {}, carB = cloudS._carimbos || {};
    const porCarimbo = {};
    for (const k of ['dailyGoal', 'weeklyGoal', 'clubeAjustes', 'joinedGrupos', 'joinedDesafios', 'mundoDesafio']) {
      const a = carA[k] || '', b = carB[k] || '';
      if (!a && !b) continue;                       // sem carimbo nos dois: comportamento antigo
      const src = a >= b ? localS : cloudS;
      if (src[k] !== undefined) porCarimbo[k] = src[k];
    }
    const carimbos = { ...carB, ...carA };
    for (const k of Object.keys(carB)) if ((carB[k] || '') > (carA[k] || '')) carimbos[k] = carB[k];
    return {
      ...older, ...newer,
      ...porCarimbo,
      _carimbos: carimbos,
      books: bothNull('books') ? null : unionById('books'),
      notes: bothNull('notes') ? null : unionById('notes'),
      challenges: unionById('challenges'),
      readingLog: mergeDiario(newer.readingLog, older.readingLog),
      ficou: unionById('ficou'),
      progress: { ...(older.progress || {}), ...(newer.progress || {}) },
      ecos: { ...(older.ecos || {}), ...(newer.ecos || {}) },
      prefs: { ...(older.prefs || {}), ...(newer.prefs || {}) },
      updatedAt: new Date().toISOString(),
    };
  }

  // DIÁRIO: a linha do dia ('d_<data>') é uma só por dia, mas pode ter sido mexida em dois
  // aparelhos. Em vez de escolher a linha inteira, junta LIVRO a LIVRO pelo carimbo de cada
  // um — leitura de um livro num aparelho e de outro livro no outro, no mesmo dia, somam.
  // (O mesmo livro mexido nos dois sem sincronizar fica com o registro mais recente.)
  function mergeDiario(a, b) {
    const m = new Map();
    const juntar = (x, y) => {
      if (!x) return y; if (!y) return x;
      const nx = x.updatedAt || '', ny = y.updatedAt || '';
      const novo = nx >= ny ? x : y, velho = novo === x ? y : x;
      if (novo.deleted || velho.deleted || !String(novo.id || '').startsWith('d_')) return novo;
      const bn = novo.books || {}, bv = velho.books || {};
      if (!Object.keys(bn).length || !Object.keys(bv).length) return novo;
      const books = { ...bn };
      for (const id of Object.keys(bv)) {
        const pn = bn[id], pv = bv[id];
        if (!pn) books[id] = pv;
        else if ((pv.updatedAt || '') > (pn.updatedAt || '')) books[id] = pv;
      }
      const soma = (campo, bk) => Object.keys(bk).reduce((s, id) => s + ((bk[id] && bk[id][campo]) || 0), 0);
      // o que o total da linha mais nova tinha fora da repartição continua contando
      const forap = Math.max(0, (novo.pages || 0) - soma('pages', bn));
      const foram = Math.max(0, (novo.minutes || 0) - soma('minutes', bn));
      return { ...novo, books, pages: soma('pages', books) + forap, minutes: soma('minutes', books) + foram };
    };
    for (const x of (a || [])) if (x && x.id != null) m.set(x.id, juntar(m.get(x.id), x));
    for (const x of (b || [])) if (x && x.id != null) m.set(x.id, juntar(m.get(x.id), x));
    return [...m.values()];
  }

  // registra/checa a aprovação no nível do app e guarda o status (porta única)
  // FALHA-FECHADO: convidado/leitor só vira 'approved' quando o servidor confirma;
  // na dúvida (erro/sem resposta) fica 'pending'. A admin (e-mail dela) é sempre
  // 'approved' — nunca se tranca fora.
  async function checkAppApproval(user) {
    const isAdmin = (user.email === ADMIN_EMAIL);
    window.__isAppAdmin = isAdmin;
    try {
      const nm = (user.user_metadata && user.user_metadata.name) || (user.email || '').split('@')[0] || '';
      const { data, error } = await sb.rpc('register_app_member', { p_name: nm });
      window.__appStatus = isAdmin ? 'approved'
        : (!error && data === 'approved' ? 'approved' : 'pending');
    } catch (e) {
      window.__appStatus = isAdmin ? 'approved' : 'pending';
    }
    if (typeof window.__rerender === 'function') window.__rerender();
  }

  // O QUE FICOU vindo do Claude: a skill grava em ficou_inbox; aqui o app busca o que
  // chegou, acha o livro pelo título, guarda como "O que ficou" e marca como recebido.
  // Livro não encontrado fica pendente (window.__ficouPendentes) para ela escolher.
  async function pullFicouInbox() {
    try {
      const { data, error } = await sb.from('ficou_inbox')
        .select('id, day, book_title, sentimento, frase, created_at')
        .is('consumed_at', null).order('created_at', { ascending: true });
      if (error || !data) return;
      const recebidos = [], pendentes = [];
      for (const r of data) {
        const b = MG.acharLivroPorTitulo ? MG.acharLivroPorTitulo(r.book_title) : null;
        if (!b || !r.day) { pendentes.push(r); continue; }
        // já existe um "o que ficou" escrito no app para esse livro e dia, e diferente?
        // não sobrescreve sem perguntar — vira pendente para ela escolher
        const atual = MG.getFicou ? MG.getFicou({ day: r.day, bookId: b.id })[0] : null;
        const igual = atual && (atual.sentimento || '') === (r.sentimento || '') && (atual.frase || '') === (r.frase || '');
        if (atual && !igual && atual.origem !== 'claude') { pendentes.push({ ...r, conflito: true, bookId: b.id }); continue; }
        const ok = MG.setFicou(r.day, b.id, { sentimento: r.sentimento, frase: r.frase, origem: 'claude' });
        if (ok) recebidos.push(r.id); else pendentes.push(r);   // só marca recebido o que gravou
      }
      if (recebidos.length) await marcarFicouRecebido(recebidos);
      window.__ficouPendentes = pendentes;
      if (typeof window.__rerender === 'function') window.__rerender();
    } catch (e) { console.warn('[nuvem] ficou_inbox:', e && e.message); }
  }
  async function marcarFicouRecebido(ids) {
    if (!ids || !ids.length) return;
    const { error } = await sb.from('ficou_inbox').update({ consumed_at: new Date().toISOString() }).in('id', ids);
    if (error) console.warn('[nuvem] ficou_inbox recebido:', error.message);
    window.__ficouPendentes = (window.__ficouPendentes || []).filter(r => !ids.includes(r.id));
    if (typeof window.__rerender === 'function') window.__rerender();
  }
  // ONDE PARAMOS vindo do Claude: os projetos de leitura gravam em marcador_inbox (função
  // marcador_enviar); aqui o app acha o livro pelo título, aplica (MG.aplicarMarcador) e marca
  // como recebido, na ordem em que chegaram. Livro não encontrado fica esperando (não some).
  async function pullMarcadorInbox() {
    try {
      const { data, error } = await sb.from('marcador_inbox')
        .select('id, day, book_title, onde, pagina, da_ultima_vez, ultimos_capitulos, pergunta, created_at')
        .is('consumed_at', null).order('created_at', { ascending: true });
      if (error || !data || !data.length) return;
      const recebidos = [], pendentes = [];
      for (const r of data) {
        const b = MG.acharLivroPorTitulo ? MG.acharLivroPorTitulo(r.book_title) : null;
        if (!b || !MG.aplicarMarcador) { pendentes.push(r); continue; }
        if (MG.aplicarMarcador(b.id, r)) recebidos.push(r.id); else pendentes.push(r);
      }
      if (recebidos.length) {
        const { error: e2 } = await sb.from('marcador_inbox').update({ consumed_at: new Date().toISOString() }).in('id', recebidos);
        if (e2) console.warn('[nuvem] marcador_inbox recebido:', e2.message);
      }
      window.__marcadorPendentes = pendentes;
      if (typeof window.__rerender === 'function') window.__rerender();
    } catch (e) { console.warn('[nuvem] marcador_inbox:', e && e.message); }
  }
  // CARDS DO LIVRO vindos do Claude (Personagens · O autor · Enredo até aqui): os projetos de
  // leitura gravam em cards_inbox (função cards_enviar), sempre o card inteiro; aqui o app acha o
  // livro pelo título, guarda a versão mais recente de cada tipo (MG.aplicarCard) e marca recebido.
  // Livro não encontrado fica esperando na caixa (window.__cardsPendentes).
  async function pullCardsInbox() {
    try {
      const { data, error } = await sb.from('cards_inbox')
        .select('id, book_title, tipo, ate_onde, conteudo, created_at')
        .is('consumed_at', null).order('created_at', { ascending: true });
      if (error || !data || !data.length) return;
      const recebidos = [], pendentes = [];
      for (const r of data) {
        const b = MG.acharLivroPorTitulo ? MG.acharLivroPorTitulo(r.book_title) : null;
        if (!b || !MG.aplicarCard) { pendentes.push(r); continue; }
        if (MG.aplicarCard(b.id, r)) recebidos.push(r.id); else pendentes.push(r);
      }
      if (recebidos.length) {
        const { error: e2 } = await sb.from('cards_inbox').update({ consumed_at: new Date().toISOString() }).in('id', recebidos);
        if (e2) console.warn('[nuvem] cards_inbox recebido:', e2.message);
      }
      window.__cardsPendentes = pendentes;
      if (typeof window.__rerender === 'function') window.__rerender();
    } catch (e) { console.warn('[nuvem] cards_inbox:', e && e.message); }
  }
  // ao voltar para o app: traz o que mudou em outros aparelhos (puxa + mescla + envia)
  // e o que chegou do Claude — no máximo a cada 20 s
  let ultimaVolta = 0;
  document.addEventListener('visibilitychange', async () => {
    if (document.visibilityState !== 'visible' || window.__appStatus !== 'approved') return;
    if (Date.now() - ultimaVolta < 20000) return;
    ultimaVolta = Date.now();
    await pullFicouInbox();
    await pullMarcadorInbox();
    await pullCardsInbox();
    push();
  });

  async function syncOnLogin() {
    const user = await currentUser();
    if (!user) return;
    await checkAppApproval(user);            // porta do app: define window.__appStatus
    if (window.__appStatus === 'pending') return; // pendente: não sincroniza dados ainda
    // propaga o nome de exibição às memberships (para os outros verem o nome certo)
    try { const nm = (user.user_metadata && user.user_metadata.name); if (nm) await sb.rpc('set_my_member_name', { p_name: nm }); } catch (e) { /* ok */ }
    setStatus('Sincronizando…');
    const r = await pull();
    if (!r.ok) {
      // leitura falhou: NÃO sobe nada (subir o local por cima apagaria a nuvem); tenta depois
      setStatus('Sem conexão — seus dados estão guardados neste aparelho');
      setTimeout(() => { syncOnLogin(); }, 30000);
      return;
    }
    const local = MG.getState();
    const merged = mergeStates(local, r.row ? r.row.data : null);
    salvarSilencioso(merged);
    atualizarTela();
    await pullFicouInbox();                    // o que ficou, vindo do Claude
    await pullMarcadorInbox();                 // onde paramos, vindo dos projetos de leitura
    await pullCardsInbox();                    // personagens, autor e enredo, vindos dos projetos
    await push();                              // sobe o resultado mesclado
    // UMA VEZ por aparelho, e só DEPOIS do merge (para não carimbar livro velho como novo):
    // grava o país do autor nos livros da Estante e nos lidos (O Mundo em Livros)
    try {
      if (!localStorage.getItem('mg_pais_backfill_v1') && MG.backfillPaises) {
        const n = MG.backfillPaises();
        localStorage.setItem('mg_pais_backfill_v1', new Date().toISOString());
        if (n) await push();
      }
    } catch (e) { console.warn('[mundo] países:', e && e.message); }
    setStatus('Sincronizado');
    // depois de sincronizar, as capas embutidas vão para o armazenamento (em segundo plano)
    setTimeout(() => { offloadCovers().catch(() => {}); }, 4000);
  }

  window.MGCloud = {
    available: true,
    currentUser,
    async sendCode(email) {
      return sb.auth.signInWithOtp({ email: String(email).trim(), options: { shouldCreateUser: true } });
    },
    async verifyCode(email, code) {
      const r = await sb.auth.verifyOtp({ email: String(email).trim(), token: String(code).trim(), type: 'email' });
      if (!r.error) await syncOnLogin();
      return r;
    },
    async signOut() {
      await sb.auth.signOut();
      window.__appStatus = undefined; window.__isAppAdmin = false;
      setStatus('');
      if (typeof window.__rerender === 'function') window.__rerender();
    },
    // define o nome de exibição (avatar + autoria dos recados no grupo)
    async setName(name) {
      const nm = String(name || '').trim();
      const r = await sb.auth.updateUser({ data: { name: nm } });
      try { if (nm) await sb.rpc('set_my_member_name', { p_name: nm }); } catch (e) { /* ok */ }
      if (typeof window.__rerender === 'function') window.__rerender();
      return r;
    },
    // entrar como convidado(a): conta anônima com um nome de exibição (sem e-mail)
    // (não sincroniza aqui para não disparar re-render no meio do fluxo de ingresso;
    //  quem chama cuida de atualizar a tela depois)
    async signInGuest(name) {
      return sb.auth.signInAnonymously({
        options: { data: { name: String(name || '').trim() || 'Convidado(a)' } },
      });
    },
    // ─── porta única do app: administradora aprova quem entra ───
    async appPending() {
      const { data, error } = await sb.from('app_members')
        .select('user_id, name, email, created_at').eq('status', 'pending')
        .order('created_at', { ascending: true });
      return error ? [] : (data || []);
    },
    async appApprove(userId) { return sb.rpc('app_approve', { p_user: userId }); },
    async appReject(userId) { return sb.rpc('app_reject', { p_user: userId }); },
    async refreshAppStatus() {
      const u = await currentUser();
      if (u) await checkAppApproval(u);
      return window.__appStatus;
    },
    schedulePush,
    syncOnLogin,
    pullFicouInbox,
    marcarFicouRecebido,
  };

  // ─── capas na nuvem (bucket público "covers") ─────────────────
  // Capa embutida (base64) viaja inteira em cada sincronização e pesa no
  // localStorage; na nuvem, o estado guarda só o link. O caminho é o hash
  // do conteúdo — o mesmo arquivo vindo de dois aparelhos cai no mesmo lugar.
  async function uploadCover(dataUrl) {
    if (typeof dataUrl !== 'string' || !dataUrl.startsWith('data:image/')) return dataUrl;
    const u = await currentUser();
    if (!u) return dataUrl;                      // sem sessão: fica embutida (vai depois)
    const blob = await (await fetch(dataUrl)).blob();
    const hash = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', await blob.arrayBuffer())))
      .slice(0, 16).map(x => x.toString(16).padStart(2, '0')).join('');
    const ext = blob.type === 'image/png' ? 'png' : blob.type === 'image/webp' ? 'webp' : 'jpg';
    const path = `${u.id}/${hash}.${ext}`;
    const { error } = await sb.storage.from('covers').upload(path, blob, { contentType: blob.type, upsert: true, cacheControl: '31536000' });
    if (error) { console.warn('[nuvem] capa:', error.message); return dataUrl; }
    return sb.storage.from('covers').getPublicUrl(path).data.publicUrl;
  }

  // Migração: tira da estante as capas embutidas, uma a uma, e troca pelo link.
  // Idempotente (só toca capas data:) e cuidadosa: se a capa mudou no meio do
  // envio, não sobrescreve.
  let offloading = false;
  async function offloadCovers() {
    if (offloading) return 0;
    offloading = true;
    let done = 0;
    try {
      const books = MG.getBooks([]).filter(b => b && typeof b.cover === 'string' && b.cover.startsWith('data:image/'));
      for (const b of books) {
        try {
          let src = b.cover;
          if (src.length > 60000 && MG.compressCover) { try { src = await MG.compressCover(src); } catch (e) { /* vai como está */ } }
          const url = await uploadCover(src);
          if (!url || url.startsWith('data:')) continue;
          const atual = MG.getBooks([]).find(x => x && x.id === b.id);
          if (atual && atual.cover === b.cover) { MG.updateBook(b.id, { cover: url }); done++; }
        } catch (e) { console.warn('[nuvem] capa não enviada:', b.title, e); }
      }
    } finally { offloading = false; }
    if (done) console.info('[Marginália] capas levadas para a nuvem:', done);
    return done;
  }
  window.MGCloud.uploadCover = uploadCover;
  window.MGCloud.offloadCovers = offloadCovers;

  // ─── Fase 2: círculos de leitura (grupos) ───────────────────
  window.MGCloud.groups = {
    async list() {
      // SÓ os círculos onde sou MEMBRO (via group_members) — não os abertos.
      // (a política RLS "groups select open" faria um select('*') vazar os abertos)
      const u = await currentUser(); if (!u) return [];
      const { data, error } = await sb.from('group_members')
        .select('group:groups(*)').eq('user_id', u.id);
      if (error) { console.warn('[nuvem] list:', error.message); return []; }
      return (data || []).map((r) => r.group).filter(Boolean)
        .sort((a, b) => String(a.created_at).localeCompare(String(b.created_at)));
    },
    async create(name) {
      return sb.rpc('create_group', { p_name: String(name || '').trim() });
    },
    async join(code, name) {
      return sb.rpc('join_group', {
        p_code: String(code || '').trim(),
        p_name: name ? String(name).trim() : null,
      });
    },
    // ─── aprovação da dona: pedir para entrar + aprovar/recusar ───
    async requestJoin(code, name) {
      const { data, error } = await sb.rpc('request_join', {
        p_code: String(code || '').trim(),
        p_name: name ? String(name).trim() : null,
      });
      if (error) return { error };
      return { result: (data && data[0]) || null }; // {group_id, group_name, status}
    },
    async pendingRequests(groupId) {
      const { data, error } = await sb.from('group_join_requests')
        .select('user_id, requester_name, created_at').eq('group_id', groupId)
        .order('created_at', { ascending: true });
      return error ? [] : (data || []);
    },
    async approveRequest(groupId, userId) {
      return sb.rpc('approve_request', { p_group: groupId, p_user: userId });
    },
    async rejectRequest(groupId, userId) {
      return sb.rpc('reject_request', { p_group: groupId, p_user: userId });
    },
    async members(groupId) {
      const { data, error } = await sb.from('group_members')
        .select('user_id, display_name, role, joined_at').eq('group_id', groupId)
        .order('joined_at', { ascending: true });
      return error ? [] : (data || []);
    },
    async leave(groupId) {
      const u = await currentUser(); if (!u) return;
      return sb.from('group_members').delete().eq('group_id', groupId).eq('user_id', u.id);
    },
    // ─── círculos abertos (descobríveis por todos) ───
    async setOpen(groupId, open) {
      return sb.rpc('set_group_open', { p_group: groupId, p_open: open !== false });
    },
    async openGroups() {
      // não traz invite_code (segurança): entra-se pelo id via join_open_group
      const { data, error } = await sb.from('groups')
        .select('id, name, owner_id, created_at')
        .eq('is_open', true).order('created_at', { ascending: false });
      return error ? [] : (data || []);
    },
    // entrar num círculo aberto por id (exige aprovação no app + grupo aberto)
    async joinOpenGroup(groupId) {
      return sb.rpc('join_open_group', { p_group: groupId });
    },
    async challenges(groupId) {
      const { data, error } = await sb.from('group_challenges')
        .select('*').eq('group_id', groupId).order('created_at', { ascending: true });
      return error ? [] : (data || []);
    },
    async createChallenge(groupId, c) {
      const u = await currentUser(); if (!u) return { error: { message: 'sem sessão' } };
      return sb.from('group_challenges').insert({
        group_id: groupId, title: c.title, type: c.type || 'count',
        kind: c.kind || 'count', description: c.description || null,
        target: c.target || 6, created_by: u.id,
      }).select().single();
    },
    async deleteChallenge(challengeId) {
      return sb.from('group_challenges').delete().eq('id', challengeId);
    },
    // ─── desafios curados: livros do desafio + marcações de "li" ───
    async challengeBooks(challengeId) {
      const { data, error } = await sb.from('group_challenge_books')
        .select('*').eq('challenge_id', challengeId)
        .order('position', { ascending: true }).order('created_at', { ascending: true });
      return error ? [] : (data || []);
    },
    async addChallengeBook(challengeId, b) {
      const u = await currentUser(); if (!u) return { error: { message: 'sem sessão' } };
      return sb.from('group_challenge_books').insert({
        challenge_id: challengeId, created_by: u.id,
        title: b.title, author: b.author,
        year: b.year || null, country: b.country || null, position: b.position || 0,
      }).select().single();
    },
    async removeChallengeBook(bookId) {
      return sb.from('group_challenge_books').delete().eq('id', bookId);
    },
    // todas as marcações de "li" dos livros deste desafio (para o placar)
    async challengeDones(challengeId) {
      const books = await this.challengeBooks(challengeId);
      const ids = books.map((b) => b.id);
      if (!ids.length) return [];
      const { data, error } = await sb.from('group_challenge_book_done')
        .select('book_id, user_id').in('book_id', ids);
      return error ? [] : (data || []);
    },
    async toggleBookDone(bookId, done) {
      const u = await currentUser(); if (!u) return { error: { message: 'sem sessão' } };
      if (done) return sb.from('group_challenge_book_done')
        .upsert({ book_id: bookId, user_id: u.id, done_at: new Date().toISOString() });
      return sb.from('group_challenge_book_done').delete().eq('book_id', bookId).eq('user_id', u.id);
    },
    async progress(challengeId) {
      const { data, error } = await sb.from('group_challenge_progress')
        .select('user_id, value, updated_at').eq('challenge_id', challengeId);
      return error ? [] : (data || []);
    },
    async pushProgress(challengeId, value) {
      const u = await currentUser(); if (!u) return;
      return sb.from('group_challenge_progress').upsert({
        challenge_id: challengeId, user_id: u.id, email: u.email,
        value: value, updated_at: new Date().toISOString(),
      });
    },
    // ─── mural do círculo (recados + notas compartilhadas) ───
    async posts(groupId) {
      const { data, error } = await sb.from('group_posts')
        .select('*').eq('group_id', groupId).order('created_at', { ascending: true });
      return error ? [] : (data || []);
    },
    async post(groupId, p) {
      const u = await currentUser();
      if (!u) return { error: { message: 'sem sessão' } };
      const author = (u.user_metadata && u.user_metadata.name) || (u.email || '').split('@')[0] || 'Membro';
      return sb.from('group_posts').insert({
        group_id: groupId, user_id: u.id, author_name: author,
        kind: p.kind || 'mensagem', body: p.body, book_title: p.book_title || null,
      });
    },
  };

  // ─── Ecos (IA) ──────────────────────────────────────────────
  // chama a função 'ecos' no Supabase, que pede ao Gemini as ressonâncias do livro
  window.MGCloud.gerarEcos = async function (title, author) {
    try {
      const { data, error } = await sb.functions.invoke('ecos', { body: { title, author } });
      if (error) return { error };
      if (data && data.error) return { error: { message: data.error } };
      return { ecos: (data && data.ecos) || [] };
    } catch (e) {
      return { error: { message: String(e) } };
    }
  };

  // situa o livro no tempo (narrativa + narrador) — modo 'tempo' da função 'ecos'
  // Vai ANCORADO nos ecos curados do livro: são eles que dizem de QUAL obra se
  // trata. Sem isso o modelo reconhece o autor e cai na obra mais famosa dele —
  // foi assim que "A descida" virou o furacão Katrina de outro romance da Ward.
  window.MGCloud.tempoDaObra = async function (book) {
    try {
      const curados = (typeof window.curatedEcos === 'function') ? (window.curatedEcos(book) || []) : [];
      const ancora = curados.slice(0, 8).map(e => ({ title: e.title, author: e.author, why: e.why }));
      const { data, error } = await sb.functions.invoke('ecos', {
        body: { title: book && book.title, author: book && book.author, tempo: true, ecos: ancora },
      });
      if (error) return { error };
      if (data && data.error) return { error: { message: data.error } };
      if (data && data.incerto) return { incerto: true, motivo: data.motivo || '' };
      return {
        original: (data && data.original) || '',
        narrativa: (data && data.narrativa) || '',
        narrador: (data && data.narrador) || '',
      };
    } catch (e) {
      return { error: { message: String(e) } };
    }
  };

  // aprofunda UM eco específico (modo 'aprofundar' da função 'ecos')
  window.MGCloud.aprofundarEco = async function (book, eco) {
    try {
      const { data, error } = await sb.functions.invoke('ecos', {
        body: { title: book && book.title, author: book && book.author, eco },
      });
      if (error) return { error };
      if (data && data.error) return { error: { message: data.error } };
      return { deep: (data && data.deep) || '' };
    } catch (e) {
      return { error: { message: String(e) } };
    }
  };

  // ─── Curadoria do clube (conteúdo editorial: rascunho → validado) ───
  // Lê os itens VALIDADOS da tabela curadoria_items e os funde nas sementes
  // (HOJE_BANNER / CURADORIA / FRASES_MARCANTES / ECOS_CURADOS). Conteúdo
  // validado é público (RLS), então roda mesmo deslogada. Pendentes nunca
  // entram aqui — só aparecem no painel da admin.
  let _curadoriaMerged = false;
  async function loadCuradoria() {
    if (_curadoriaMerged) return;
    try {
      const { data, error } = await sb
        .from('curadoria_items')
        .select('id, block, data, book_key')
        .eq('status', 'validated')
        .order('created_at', { ascending: true });
      if (error) { console.warn('[curadoria] load:', error.message); return; }
      if (!data || !data.length) { _curadoriaMerged = true; return; }
      _curadoriaMerged = true;
      let merged = 0;
      for (const row of data) {
        const d = row.data || {};
        if (row.block === 'radar' && Array.isArray(window.HOJE_BANNER)) {
          if (!d.id) d.id = 'db-' + row.id;
          window.HOJE_BANNER.push(d); merged++;
        } else if (row.block === 'curadoria' && Array.isArray(window.CURADORIA)) {
          if (!d.id) d.id = 'db-' + row.id;
          window.CURADORIA.push(d); merged++;
        } else if (row.block === 'para_guardar' && Array.isArray(window.FRASES_MARCANTES)) {
          window.FRASES_MARCANTES.push(d); merged++;
        } else if (row.block === 'ecos' && row.book_key && window.ECOS_CURADOS) {
          const k = row.book_key;
          window.ECOS_CURADOS[k] = window.ECOS_CURADOS[k] || [];
          if (!d.id) d.id = 'db-' + row.id;
          window.ECOS_CURADOS[k].push(d); merged++;
        } else if (row.block === 'pontes' && Array.isArray(window.PONTES_OBRAS)) {
          // par {a,aT,aA,b,bT,bA,motif,why} — mesmo formato dos curados em data.jsx
          window.PONTES_OBRAS.push(d); merged++;
        }
      }
      if (merged && typeof window.__rerender === 'function') window.__rerender();
    } catch (e) { console.warn('[curadoria] load:', e); }
  }
  window.MGCloud.loadCuradoria = loadCuradoria;
  loadCuradoria();

  // métodos de aprovação (só admin — RLS exige is_app_admin)
  window.MGCloud.curadoria = {
    pending: async function () {
      const { data, error } = await sb
        .from('curadoria_items')
        .select('id, block, data, book_key, created_by, source, created_at')
        .eq('status', 'pending')
        .order('created_at', { ascending: true });
      if (error) { console.warn('[curadoria] pending:', error.message); return []; }
      return data || [];
    },
    validate: async function (id) {
      const { error } = await sb
        .from('curadoria_items')
        .update({ status: 'validated', validated_at: new Date().toISOString() })
        .eq('id', id);
      if (error) { console.warn('[curadoria] validate:', error.message); return { error }; }
      return {};
    },
    discard: async function (id) {
      const { error } = await sb.from('curadoria_items').delete().eq('id', id);
      if (error) { console.warn('[curadoria] discard:', error.message); return { error }; }
      return {};
    },
    // itens JÁ publicados (validated) — para a admin gerir sem SQL
    published: async function () {
      const { data, error } = await sb
        .from('curadoria_items')
        .select('id, block, data, book_key, created_by, source, validated_at, created_at')
        .eq('status', 'validated')
        .order('block', { ascending: true })
        .order('validated_at', { ascending: false });
      if (error) { console.warn('[curadoria] published:', error.message); return []; }
      return data || [];
    },
    // remove de vez um item publicado (some da home no próximo carregamento)
    remove: async function (id) {
      const { error } = await sb.from('curadoria_items').delete().eq('id', id);
      if (error) { console.warn('[curadoria] remove:', error.message); return { error }; }
      return {};
    },
  };

  // ───────── TRAVESSIA: o livro que acorda ganha lugar no tempo ─────────
  // Quando um livro sai do acervo e entra na Estante (ganha status), ele é
  // situado no mapa da Travessia. Assim o mapa se preenche PELA LEITURA, aos
  // poucos, em vez de um lote de centenas de livros de uma vez só.
  // ⚠️ Escreve SÓ o mapa.aloc, relendo o estado antes de gravar: a página da
  // Travessia é dona do resto (carimbos, mala, notas) e não pode ser atropelada.
  function normViagem(s) {
    return (s || '').toLowerCase().normalize('NFD')
      .replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  }

  async function _situar(livros) {
    const lista = (Array.isArray(livros) ? livros : [livros])
      .filter(b => b && b.title && !b.deleted)
      .map(b => ({ k: normViagem(b.title), t: b.title, a: String(b.author || '').split('·')[0].trim() }))
      .filter(b => b.k);
    if (!lista.length) return 'nada-novo';

    const { data: ses } = await sb.auth.getSession();
    const user = ses && ses.session && ses.session.user;
    if (!user) return 'sem-conta';           // sem conta não há mapa

    const { data: row } = await sb.from('viagem_state')
      .select('data').eq('user_id', user.id).maybeSingle();
    const estado = (row && row.data && typeof row.data === 'object') ? row.data : {};
    if (!estado.mapa) estado.mapa = {};
    if (!estado.mapa.aloc) estado.mapa.aloc = {};
    const aloc = estado.mapa.aloc;

    const vistos = {};
    const fila = lista.filter(b => {
      if (aloc[b.k] || vistos[b.k]) return false;   // idempotente: não re-situa
      vistos[b.k] = 1; return true;
    });
    if (!fila.length) return 'nada-novo';    // tudo já situado

    let gravou = false;
    for (let i = 0; i < fila.length; i += 40) {
      const chunk = fila.slice(i, i + 40);
      const r = await sb.functions.invoke('ecos', {
        body: { lote: chunk.map((b, j) => ({ i: j, t: b.t, a: b.a })) },
      });
      const d = r && r.data && r.data.alocacao;
      if (r.error || !Array.isArray(d)) break;      // a IA tropeçou: fica pra próxima
      d.forEach(x => {
        const b = chunk[x.i]; if (!b) return;
        const e = parseInt(x.est, 10);
        // est 0 = fora do mapa (fantasia sem tempo, ou obra que a IA não conhece).
        // Gravamos assim mesmo, para não perguntar de novo a cada abertura.
        aloc[b.k] = { t: b.t, a: b.a, est: (e >= 0 && e <= 12) ? e : 0 };
        gravou = true;
      });
    }
    if (!gravou) return 'falhou';            // a IA tropeçou: tenta na próxima
    estado.mapa.at = new Date().toISOString().slice(0, 10);
    await sb.from('viagem_state').upsert(
      { user_id: user.id, data: estado, updated_at: new Date().toISOString() },
      { onConflict: 'user_id' });
    return 'ok';
  }

  // fila serial: duas gravações simultâneas se atropelariam no read-modify-write
  let cadeiaTravessia = Promise.resolve();
  function situarNaTravessia(livros) {
    cadeiaTravessia = cadeiaTravessia
      .then(() => _situar(livros))
      .catch(e => console.warn('[travessia] situar:', e && e.message));
    return cadeiaTravessia;
  }
  window.__situarNaTravessia = situarNaTravessia;

  // UMA VEZ por aparelho: situa os livros que JÁ estavam na Estante antes
  // desta versão, para o mapa não nascer vazio.
  const TRAVESSIA_BACKFILL = 'mg_travessia_backfill_v1';
  setTimeout(() => {
    try {
      if (localStorage.getItem(TRAVESSIA_BACKFILL)) return;
      const naEstante = (window.BOOKS || []).filter(b => b && b.status && !b.deleted);
      if (!naEstante.length) return;
      situarNaTravessia(naEstante).then(r => {
        // só dá por encerrado se de fato rodou: deslogada ou IA fora do ar,
        // tenta de novo na próxima abertura.
        if (r !== 'ok' && r !== 'nada-novo') return;
        try { localStorage.setItem(TRAVESSIA_BACKFILL, '1'); } catch (e) {}
      });
    } catch (e) { /* silencioso: é conforto, não função crítica */ }
  }, 6000);

  // sempre que o app salva localmente, agenda um envio à nuvem (se logada)
  window.__onLocalSave = schedulePush;

  // ao abrir, se já houver sessão, sincroniza
  sb.auth.getSession().then(({ data }) => { if (data && data.session) syncOnLogin(); });
})();
