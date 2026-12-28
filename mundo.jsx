// mundo.jsx — O MUNDO EM LIVROS: conquistando o mundo pela voz de quem escreve.
//
// Projeto contínuo, pessoal: cada livro LIDO acende o país do autor no globo
// (regra e dicionário em lib/mundo-paises.jsx). A tela mostra:
//   • o globo (gira com o dedo; toque num país = os livros de lá) e o mapa plano;
//   • o placar (N de 195 países · continentes) e as barras por continente;
//   • a linha das conquistas (primeiro livro de cada país, em ordem) + "Reviver";
//   • os marcos (5, 10, 25… países; todos os continentes);
//   • a PRÓXIMA FRONTEIRA: livros que ela JÁ TEM e que levam a um país novo,
//     na ordem do que mais combina com ela (estante, tradições que mais leu e
//     melhor avaliou, continente novo, Nobel);
//   • "Sem país": lidos cujo autor o app não reconhece — toque para marcar.
// O mapa (world-atlas, 50m) é baixado só ao abrir esta tela e fica no cache.
import { geoOrthographic, geoNaturalEarth1, geoPath, geoGraticule10, geoCentroid, geoContains, geoArea, geoDistance } from 'd3-geo';
import { feature } from 'topojson-client';
import worldUrl from 'world-atlas/countries-50m.json?url';

const MUNDO_TOTAL = 195;
// Forma no mapa sem código ISO → país da tabela (ou território à parte).
const SEM_ID = { 'Kosovo': 'KOS', 'Somaliland': '706', 'N. Cyprus': '196' };

let _mundoGeo = null;          // { feats, porId } — carregado uma vez por sessão
async function carregarMundo() {
  if (_mundoGeo) return _mundoGeo;
  const topo = await (await fetch(worldUrl)).json();
  const feats = feature(topo, topo.objects.countries).features
    .filter(f => f.properties.name !== 'Antarctica')
    .map(f => {
      const id = f.id || SEM_ID[f.properties.name] || null;
      const pais = id && window.mundoPaisPorId ? window.mundoPaisPorId(id) : null;
      const area = geoArea(f);
      return { f, id: pais ? pais.id : null, pais, pequeno: area < 0.00012, centro: geoCentroid(f) };
    });
  const porId = {};
  feats.forEach(x => { if (x.id && (!porId[x.id] || geoArea(x.f) > geoArea(porId[x.id].f))) porId[x.id] = x; });
  _mundoGeo = { feats, porId };
  return _mundoGeo;
}

// ── dados: o que ela leu, por país ─────────────────────────────────────
function mundoLido(b) {
  return b.status === 'read' || (((typeof window.bookMark === 'function') ? window.bookMark(b) : b.mark) === 'read');
}
// A MESMA regra da Retrospectiva (retroDateOf): o fim da leitura; sem fim, o
// início (ex.: A Cabeça do Santo, começado em 1º/abr, cai em abril nos dois);
// sem nenhum, só o ano (readIn); sem nada, null ("antes dos registros").
function mundoDiaDe(b) {
  const fim = String(b.finishedAt || '').slice(0, 10);
  if (/^\d{4}-\d{2}-\d{2}$/.test(fim)) return fim;
  const ini = window.diaLocal ? window.diaLocal(b.startedAt || b.readingSince) : String(b.startedAt || '').slice(0, 10);
  if (/^\d{4}-\d{2}-\d{2}$/.test(ini)) return ini;
  if (b.readIn && parseInt(b.readIn, 10)) return String(parseInt(b.readIn, 10)) + '-00-00';
  return null;
}
const MESES_CURTOS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
function mundoDataBonita(dia) {
  if (!dia) return 'antes dos registros';
  const [y, m, d] = dia.split('-').map(n => parseInt(n, 10));
  if (!m) return String(y);
  return `${d} ${MESES_CURTOS[m - 1]} ${y}`;
}

// Tradições literárias — servem para "o que combina com você": quem leu
// muito (e bem avaliado) de uma tradição recebe primeiro os países vizinhos dela.
const TRADICOES = {
  'de língua portuguesa': ['Brasil', 'Portugal', 'Angola', 'Moçambique', 'Cabo Verde', 'Guiné-Bissau', 'São Tomé e Príncipe', 'Timor-Leste'],
  'de língua espanhola': ['Argentina', 'Chile', 'Uruguai', 'Paraguai', 'Bolívia', 'Peru', 'Equador', 'Colômbia', 'Venezuela', 'México', 'Cuba',
    'República Dominicana', 'Guatemala', 'Honduras', 'El Salvador', 'Nicarágua', 'Costa Rica', 'Panamá', 'Espanha'],
  'de língua francesa': ['França', 'Bélgica', 'Suíça', 'Luxemburgo', 'Mônaco', 'Haiti', 'Senegal', 'Mali', 'Costa do Marfim', 'Argélia', 'Marrocos',
    'Tunísia', 'Camarões', 'Congo', 'República Democrática do Congo', 'Ruanda', 'Burundi', 'Guiné', 'Benin', 'Togo', 'Burkina Faso', 'Níger',
    'Madagascar', 'Líbano', 'Gabão', 'Chade', 'Djibuti', 'Maurício'],
  'de língua inglesa': ['Reino Unido', 'Irlanda', 'Estados Unidos', 'Canadá', 'Austrália', 'Nova Zelândia', 'Jamaica', 'Antígua e Barbuda',
    'Trinidad e Tobago', 'Barbados', 'Santa Lúcia', 'Bahamas', 'Guiana'],
  'africanos de língua inglesa': ['Nigéria', 'Gana', 'Quênia', 'Uganda', 'Tanzânia', 'Zimbábue', 'Zâmbia', 'Malaui', 'África do Sul', 'Botsuana',
    'Serra Leoa', 'Libéria', 'Gâmbia', 'Somália', 'Etiópia', 'Sudão', 'Sudão do Sul', 'Eritreia', 'Namíbia', 'Lesoto', 'Essuatíni'],
  'russos e do Leste Europeu': ['Rússia', 'Ucrânia', 'Belarus', 'Polônia', 'Tchéquia', 'Eslováquia', 'Bulgária', 'Sérvia', 'Croácia', 'Bósnia e Herzegovina',
    'Eslovênia', 'Macedônia do Norte', 'Montenegro', 'Cazaquistão', 'Geórgia', 'Armênia', 'Moldávia', 'Romênia', 'Hungria', 'Albânia', 'Lituânia', 'Letônia', 'Estônia'],
  'de língua alemã': ['Alemanha', 'Áustria', 'Suíça', 'Liechtenstein', 'Luxemburgo', 'Países Baixos'],
  'nórdicos': ['Suécia', 'Noruega', 'Dinamarca', 'Islândia', 'Finlândia'],
  'do Mediterrâneo': ['Itália', 'Grécia', 'Malta', 'Chipre', 'Turquia', 'San Marino', 'Vaticano', 'Espanha', 'Portugal'],
  'do Oriente Médio': ['Israel', 'Palestina', 'Líbano', 'Síria', 'Iraque', 'Irã', 'Jordânia', 'Egito', 'Arábia Saudita', 'Iêmen', 'Turquia', 'Líbia',
    'Kuwait', 'Omã', 'Catar', 'Bahrein', 'Emirados Árabes Unidos', 'Afeganistão'],
  'do Leste Asiático': ['Japão', 'China', 'Coreia do Sul', 'Coreia do Norte', 'Taiwan', 'Mongólia', 'Vietnã'],
  'do Sul e Sudeste Asiático': ['Índia', 'Paquistão', 'Bangladesh', 'Sri Lanka', 'Nepal', 'Butão', 'Mianmar', 'Tailândia', 'Laos', 'Camboja',
    'Malásia', 'Singapura', 'Indonésia', 'Filipinas', 'Vietnã', 'Maldivas'],
};
function tradicoesDe(nome) {
  return Object.keys(TRADICOES).filter(t => TRADICOES[t].indexOf(nome) !== -1);
}

const MARCOS = [
  { n: 5, t: 'Primeiros passos', s: '5 países' },
  { n: 10, t: 'Viajante', s: '10 países' },
  { n: 25, t: 'Cartógrafa', s: '25 países' },
  { n: 50, t: 'Navegante', s: '50 países' },
  { n: 100, t: 'Meio mundo', s: '100 países' },
  { n: 195, t: 'O mundo inteiro', s: '195 países' },
];

function calcularMundo(books) {
  const todos = (books || []).filter(b => b && !b.deleted && b.title);
  const lidos = todos.filter(mundoLido);
  const porPais = {};   // id → { pais, livros:[{b, dia}], primeiro }
  const semPais = [];
  lidos.forEach(b => {
    const p = window.paisDoLivro ? window.paisDoLivro(b) : null;
    if (!p) { semPais.push(b); return; }
    const reg = porPais[p.id] || (porPais[p.id] = { pais: p, livros: [], primeiro: null });
    const dia = mundoDiaDe(b);
    reg.livros.push({ b, dia });
  });
  Object.values(porPais).forEach(r => {
    r.livros.sort((x, y) => String(x.dia || '').localeCompare(String(y.dia || '')));
    // a ordem já põe os sem data na frente: se ela leu algo de lá ANTES dos registros,
    // o país já era dela ("antes dos registros"); senão, vale o primeiro livro com data
    r.primeiro = r.livros[0];
  });
  // A VIAGEM: todos os livros lidos, na ordem da leitura — com chegadas e voltas.
  // tipo: 'antes' (sem data) · 'novo' (primeira vez no país) · 'fica' (mesmo país da parada
  // anterior) · 'volta' (já tinha estado lá)
  const paradas = [];
  Object.values(porPais).forEach(r => r.livros.forEach(l => paradas.push({ b: l.b, dia: l.dia, pais: r.pais })));
  paradas.sort((x, y) => String(x.dia || '').localeCompare(String(y.dia || '')) || x.pais.nome.localeCompare(y.pais.nome, 'pt'));
  const estive = new Set();
  let ultimo = null;
  const viagem = paradas.map(pa => {
    const tipo = !pa.dia ? 'antes' : !estive.has(pa.pais.id) ? 'novo' : ultimo === pa.pais.id ? 'fica' : 'volta';
    estive.add(pa.pais.id);
    if (pa.dia) ultimo = pa.pais.id;
    return { ...pa, tipo };
  });
  const conquistas = Object.values(porPais).sort((a, b) =>
    String(a.primeiro.dia || '').localeCompare(String(b.primeiro.dia || '')) || a.pais.nome.localeCompare(b.pais.nome, 'pt'));
  const contados = conquistas.filter(c => !c.pais.extra);
  const porCont = {};
  (window.MUNDO_CONTINENTES || []).forEach(c => { porCont[c] = { total: 0, feitos: 0 }; });
  (window.MUNDO_PAISES || []).forEach(p => { if (porCont[p[2]]) porCont[p[2]].total++; });
  contados.forEach(c => { if (porCont[c.pais.continente]) porCont[c.pais.continente].feitos++; });

  // ── PRÓXIMA FRONTEIRA ─────────────────────────────────────────────
  // afinidade por tradição: livros lidos pesam pela nota dela (sem nota = 3)
  const afin = {};
  const nTrad = {};      // quantos livros lidos de cada tradição (para o texto)
  const nobelLidos = lidos.filter(b => b.nobel).length;
  lidos.forEach(b => {
    const p = window.paisDoLivro ? window.paisDoLivro(b) : null;
    if (!p) return;
    const peso = (b.rating > 0 ? b.rating : 3) / 3;
    tradicoesDe(p.nome).forEach(t => { afin[t] = (afin[t] || 0) + peso; nTrad[t] = (nTrad[t] || 0) + 1; });
  });
  const conquistados = new Set(conquistas.map(c => c.pais.id));
  const candidatos = [];
  todos.forEach(b => {
    if (mundoLido(b)) return;
    if (b.owned === false) return;                       // só o que ela JÁ TEM
    const p = window.paisDoLivro ? window.paisDoLivro(b) : null;
    if (!p || conquistados.has(p.id)) return;
    const motivos = [];
    let score = 0;
    const mark = (typeof window.bookMark === 'function') ? window.bookMark(b) : b.mark;
    if (b.status === 'reading' || b.status === 'paused') { score += 6; motivos.push([6, 'Você já está lendo']); }
    else if (b.status === 'tbr') { score += 4; motivos.push([4, 'Já está na sua estante de leitura']); }
    else if (mark === 'tbr') { score += 3; motivos.push([3, 'Você marcou "quero ler"']); }
    else score += 1;
    const ts = tradicoesDe(p.nome);
    let melhorT = null, melhorV = 0;
    ts.forEach(t => { if ((afin[t] || 0) > melhorV) { melhorV = afin[t]; melhorT = t; } });
    if (melhorT) {
      const v = Math.min(4, melhorV * 0.7);
      score += v;
      const n = nTrad[melhorT] || 0;
      motivos.push([v, `Combina com você: já leu ${n} ${n === 1 ? 'livro' : 'livros'} de autores ${melhorT}`]);
    }
    if (porCont[p.continente] && porCont[p.continente].feitos === 0) {
      score += 3; motivos.push([3.5, `Acende um continente novo: ${p.continente}`]);
    } else if (porCont[p.continente] && porCont[p.continente].feitos <= 2) {
      score += 1; motivos.push([1, `${p.continente}: continente ainda pouco aceso no seu mapa`]);
    }
    if (b.nobel && nobelLidos >= 3) { score += 1.5; motivos.push([1.5, `Prêmio Nobel (você já leu ${nobelLidos} laureados)`]); }
    candidatos.push({ b, p, score, motivos: motivos.sort((x, y) => y[0] - x[0]).map(m => m[1]) });
  });
  // um livro por país (o melhor), os países mais promissores primeiro
  const melhorPorPais = {};
  candidatos.forEach(c => {
    const atual = melhorPorPais[c.p.id];
    if (!atual || c.score > atual.score) melhorPorPais[c.p.id] = { ...c, outros: (atual ? atual.outros + 1 : 0) };
    else atual.outros++;
  });
  const fronteira = Object.values(melhorPorPais).sort((a, b) => b.score - a.score || a.p.nome.localeCompare(b.p.nome, 'pt'));

  return { lidos, porPais, conquistas, contados, porCont, semPais, fronteira, viagem };
}

// ── O globo (canvas + d3-geo) ─────────────────────────────────────────
const COR = {
  oceano: '#2F2A23', oceanoBorda: 'rgba(247,241,228,0.22)', terra: '#5B5145', fronteira: 'rgba(247,241,228,0.10)',
  grade: 'rgba(247,241,228,0.05)', sel: '#F7F1E4',
  conquista: ['#B0533A', '#C2663A', '#D07E36', '#DE9A3E'],   // 1 · 2 · 3–4 · 5+ livros
};
function corConquista(n) { return COR.conquista[n >= 5 ? 3 : n >= 3 ? 2 : n >= 2 ? 1 : 0]; }

function GloboMundo({ contagem, selecionado, onSelect, modo, foco, acesos, rota }) {
  const wrapRef = React.useRef(null);
  const canvasRef = React.useRef(null);
  const [geo, setGeo] = React.useState(_mundoGeo);
  const [erro, setErro] = React.useState(false);
  const [largura, setLargura] = React.useState(340);
  const rot = React.useRef([20, -12]);        // começa sobre o Atlântico (Brasil, África, Europa)
  const parado = React.useRef(0);             // até quando o giro automático espera
  const anim = React.useRef(null);
  const state = React.useRef({});
  state.current = { contagem, selecionado, modo, acesos, rota };

  React.useEffect(() => {
    if (geo) return;
    carregarMundo().then(setGeo).catch(() => setErro(true));
  }, []);
  React.useEffect(() => {
    const el = wrapRef.current; if (!el) return;
    const medir = () => setLargura(Math.min(520, Math.max(240, el.clientWidth)));
    medir();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(medir) : null;
    if (ro) ro.observe(el);
    return () => ro && ro.disconnect();
  }, []);

  const altura = modo === 'mapa' ? Math.round(largura * 0.52) : largura;
  const projecao = React.useCallback(() => {
    if (state.current.modo === 'mapa') {
      return geoNaturalEarth1().rotate([rot.current[0], 0]).fitExtent([[6, 6], [largura - 6, altura - 6]], { type: 'Sphere' });
    }
    return geoOrthographic().rotate(rot.current).clipAngle(90)
      .translate([largura / 2, largura / 2]).scale(largura / 2 - 8).precision(0.4);
  }, [largura, altura]);

  const desenhar = React.useCallback(() => {
    const cv = canvasRef.current; if (!cv || !geo) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (cv.width !== Math.round(largura * dpr) || cv.height !== Math.round(altura * dpr)) {
      cv.width = Math.round(largura * dpr); cv.height = Math.round(altura * dpr);
    }
    const ctx = cv.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, largura, altura);
    const proj = projecao();
    const path = geoPath(proj, ctx);
    const { contagem: cnt, selecionado: sel, acesos: ac } = state.current;
    const nDe = (id) => !id ? 0 : ac ? (ac.get(id) || 0) : (cnt[id] || 0);   // no Reviver: livros ATÉ ALI
    const aceso = (id) => nDe(id) > 0;
    // halo (só no globo)
    if (state.current.modo !== 'mapa') {
      const r = largura / 2 - 8;
      const g = ctx.createRadialGradient(largura / 2, largura / 2, r * 0.92, largura / 2, largura / 2, r * 1.08);
      g.addColorStop(0, 'rgba(222,154,62,0.18)'); g.addColorStop(1, 'rgba(222,154,62,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(largura / 2, largura / 2, r * 1.08, 0, 2 * Math.PI); ctx.fill();
    }
    ctx.beginPath(); path({ type: 'Sphere' }); ctx.fillStyle = COR.oceano; ctx.fill();
    ctx.beginPath(); path(geoGraticule10()); ctx.strokeStyle = COR.grade; ctx.lineWidth = 0.6; ctx.stroke();
    // terras
    geo.feats.forEach(x => {
      ctx.beginPath(); path(x.f);
      ctx.fillStyle = aceso(x.id) ? corConquista(nDe(x.id)) : COR.terra;
      ctx.fill();
    });
    ctx.beginPath(); geo.feats.forEach(x => path(x.f));
    ctx.strokeStyle = COR.fronteira; ctx.lineWidth = 0.5; ctx.stroke();
    // países pequenos conquistados (Malta, Singapura, Vaticano…) ganham um ponto
    geo.feats.forEach(x => {
      if (!x.pequeno || !aceso(x.id)) return;
      const pt = proj(x.centro);
      if (!pt) return;
      if (state.current.modo !== 'mapa') {      // do outro lado do globo? não desenha
        const r = proj.rotate();
        if (geoDistance(x.centro, [-r[0], -r[1]]) > Math.PI / 2 - 0.02) return;
      }
      ctx.beginPath(); ctx.arc(pt[0], pt[1], 3.2, 0, 2 * Math.PI);
      ctx.fillStyle = corConquista(nDe(x.id)); ctx.fill();
      ctx.strokeStyle = 'rgba(247,241,228,0.7)'; ctx.lineWidth = 0.8; ctx.stroke();
    });
    // a rota da viagem: arco do país anterior até o atual
    const rt = state.current.rota;
    if (rt && geo.porId[rt.de] && geo.porId[rt.para] && rt.de !== rt.para) {
      ctx.beginPath();
      path({ type: 'LineString', coordinates: [geo.porId[rt.de].centro, geo.porId[rt.para].centro] });
      ctx.setLineDash([3, 4]); ctx.strokeStyle = 'rgba(247,241,228,0.85)'; ctx.lineWidth = 1.4; ctx.stroke(); ctx.setLineDash([]);
    }
    // selecionado
    if (sel && geo.porId[sel]) {
      ctx.beginPath(); geo.feats.filter(x => x.id === sel).forEach(x => path(x.f));
      ctx.strokeStyle = COR.sel; ctx.lineWidth = 1.6; ctx.stroke();
    }
    ctx.beginPath(); path({ type: 'Sphere' }); ctx.strokeStyle = COR.oceanoBorda; ctx.lineWidth = 1; ctx.stroke();
  }, [geo, largura, altura, projecao]);

  // laço de animação: giro lento sozinho (pausa quando ela toca), e voo até o foco
  React.useEffect(() => {
    if (!geo) return;
    const calmo = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf;
    const passo = (t) => {
      if (anim.current) {
        const a = anim.current;
        const k = Math.min(1, (t - a.t0) / a.dur);
        const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
        rot.current = [a.de[0] + (a.para[0] - a.de[0]) * e, a.de[1] + (a.para[1] - a.de[1]) * e];
        if (k >= 1) anim.current = null;
      } else if (!calmo && t > parado.current && state.current.modo !== 'mapa') {
        rot.current = [rot.current[0] + 0.06, rot.current[1]];
      }
      desenhar();
      raf = requestAnimationFrame(passo);
    };
    raf = requestAnimationFrame(passo);
    return () => cancelAnimationFrame(raf);
  }, [geo, desenhar]);

  // voar até um país (seleção pela lista, ou o "Reviver")
  React.useEffect(() => {
    if (!geo || !foco || !geo.porId[foco.id]) return;
    const c = geo.porId[foco.id].centro;
    let de = rot.current.slice();
    let para = [-c[0], state.current.modo === 'mapa' ? 0 : Math.max(-50, Math.min(50, -c[1]))];
    // caminho mais curto na longitude
    while (para[0] - de[0] > 180) para[0] -= 360;
    while (para[0] - de[0] < -180) para[0] += 360;
    anim.current = { de, para, t0: performance.now(), dur: foco.rapido ? 650 : 900 };
    parado.current = performance.now() + 7000;
  }, [foco, geo]);

  // arrastar = girar; toque curto = escolher país
  const toque = React.useRef(null);
  const onDown = (e) => {
    e.currentTarget.setPointerCapture && e.currentTarget.setPointerCapture(e.pointerId);
    toque.current = { x: e.clientX, y: e.clientY, r: rot.current.slice(), moveu: false };
    anim.current = null;
    parado.current = Infinity;
  };
  const onMove = (e) => {
    const t = toque.current; if (!t) return;
    const dx = e.clientX - t.x, dy = e.clientY - t.y;
    if (Math.abs(dx) + Math.abs(dy) > 5) t.moveu = true;
    if (!t.moveu) return;
    const k = state.current.modo === 'mapa' ? 360 / largura : 180 / largura;
    rot.current = [t.r[0] + dx * k, state.current.modo === 'mapa' ? 0 : Math.max(-80, Math.min(80, t.r[1] - dy * k))];
  };
  const onUp = (e) => {
    const t = toque.current; toque.current = null;
    parado.current = performance.now() + 6000;
    if (!t || t.moveu || !geo) return;
    const box = canvasRef.current.getBoundingClientRect();
    const px = [e.clientX - box.left, e.clientY - box.top];
    const proj = projecao();
    const ll = proj.invert(px);
    if (!ll || isNaN(ll[0])) { onSelect(null); return; }
    if (state.current.modo !== 'mapa') {
      const dxc = px[0] - largura / 2, dyc = px[1] - largura / 2;
      if (Math.sqrt(dxc * dxc + dyc * dyc) > largura / 2 - 8) { onSelect(null); return; }
    }
    let hit = geo.feats.find(x => x.id && geoContains(x.f, ll));
    if (!hit) {       // perto de um país pequeno conquistado?
      hit = geo.feats.find(x => {
        if (!x.pequeno || !x.id || !state.current.contagem[x.id]) return false;
        if (state.current.modo !== 'mapa') {
          const r = proj.rotate();
          if (geoDistance(x.centro, [-r[0], -r[1]]) > Math.PI / 2) return false;
        }
        const p = proj(x.centro); return p && Math.hypot(p[0] - px[0], p[1] - px[1]) < 12;
      });
    }
    onSelect(hit ? hit.id : null);
  };

  return (
    <div ref={wrapRef} style={{ width: '100%', display: 'flex', justifyContent: 'center', position: 'relative' }}>
      <canvas ref={canvasRef}
        onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={() => { toque.current = null; }}
        role="img" aria-label="Globo com os países dos livros lidos acesos"
        style={{ width: largura, height: altura, touchAction: 'none', cursor: 'grab', display: 'block' }}/>
      {!geo && (
        <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
          color: 'rgba(247,241,228,0.7)', fontFamily: T.serif, fontStyle: 'italic', fontSize: 13 }}>
          {erro ? 'Não consegui abrir o mapa agora — tente de novo com internet.' : 'Desenhando o mundo…'}
        </div>
      )}
    </div>
  );
}

// ── peças da tela ─────────────────────────────────────────────────────
const kicker = { fontSize: 10, letterSpacing: 1.8, textTransform: 'uppercase', color: T.terra, fontWeight: 700, fontFamily: T.sans };
function MundoSecao({ titulo, sub, children }) {
  return (
    <section style={{ margin: '28px 0 0' }}>
      <div style={kicker}>{titulo}</div>
      {sub && <div style={{ fontFamily: T.serif, fontStyle: 'italic', fontSize: 13, color: T.brown, margin: '4px 0 12px', lineHeight: 1.45 }}>{sub}</div>}
      {children}
    </section>
  );
}

function LivroLinha({ b, extra, onClick }) {
  return (
    <button onClick={onClick} style={{
      display: 'flex', gap: 12, alignItems: 'center', width: '100%', textAlign: 'left', background: 'transparent',
      border: 0, borderTop: `1px solid ${T.hairlineSoft}`, padding: '10px 0', cursor: 'pointer',
    }}>
      <BookCover title={b.title} author={b.author} tone={b.tone || 'terra'} cover={b.cover} w={34}/>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontFamily: T.serif, fontSize: 14.5, color: T.ink, lineHeight: 1.25 }}>{b.title}</div>
        <div style={{ fontFamily: T.serif, fontStyle: 'italic', fontSize: 12, color: T.brown, marginTop: 2 }}>{b.author}{window.regiaoDoLivro && window.regiaoDoLivro(b) ? ` · ${window.regiaoDoLivro(b)}` : ''}</div>
        {extra && <div style={{ fontFamily: T.sans, fontSize: 11, color: T.muted, marginTop: 3, lineHeight: 1.35 }}>{extra}</div>}
      </div>
    </button>
  );
}

// ── DESAFIO DO ANO: países novos por mês, com roteiro ─────────────────
// Ela lê ~5–6 livros por mês; a ideia (19/12/2026) é que 1 ou 2 deles sejam de
// países novos. O roteiro é montado UMA vez a partir da Próxima fronteira
// (livros que ela já tem), variando continentes, e fica guardado (MG.setMundoDesafio)
// para não se embaralhar a cada livro lido. Conta como feito QUALQUER país novo
// conquistado no ano (mesmo fora do roteiro); no roteiro, o país ganha ✓.
const MESES_LONGOS_MUNDO = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
const METAS_MUNDO = [
  { meta: 12, t: '12 países', s: '1 país novo por mês, no mínimo' },
  { meta: 20, t: '20 países', s: '2 por mês em quase todos os meses' },
  { meta: 24, t: '24 países', s: '2 países novos por mês' },
];
function hojeMundo() {          // dia de hoje no fuso do aparelho (AAAA-MM-DD)
  const d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
function anoDoDesafio() {
  const hoje = hojeMundo();
  const y = parseInt(hoje.slice(0, 4), 10), m = parseInt(hoje.slice(5, 7), 10);
  return m === 12 ? y + 1 : y;           // em dezembro, já se planeja o ano que vem
}
function vagasPorMes(meta) {
  return MESES_LONGOS_MUNDO.map((_, i) => Math.floor(meta / 12) + (i < meta % 12 ? 1 : 0));
}
// escolhe, mês a mês, os melhores da fronteira variando o continente
function montarRoteiro(ano, meta, fronteira, jaUsados = new Set()) {
  const fila = fronteira.filter(f => !jaUsados.has(f.p.id));
  const roteiro = {};
  let anterior = [];
  vagasPorMes(meta).forEach((n, i) => {
    const chave = `${ano}-${String(i + 1).padStart(2, '0')}`;
    const mes = [];
    for (let k = 0; k < n && fila.length; k++) {
      const usados = new Set([...mes, ...anterior].map(x => x.cont));
      let j = fila.findIndex(f => !usados.has(f.p.continente));
      if (j === -1) j = 0;
      const f = fila.splice(j, 1)[0];
      mes.push({ pais: f.p.id, bookId: f.b.id, cont: f.p.continente });
    }
    anterior = mes;
    roteiro[chave] = mes.map(({ pais, bookId }) => ({ pais, bookId }));
  });
  return roteiro;
}

function DesafioMundo({ M, onAbrir, onPais }) {
  const desafio = (typeof MG !== 'undefined' && MG.getMundoDesafio) ? MG.getMundoDesafio() : null;
  const [escolhendo, setEscolhendo] = React.useState(false);
  const [metaEscolhida, setMetaEscolhida] = React.useState(12);
  const [abertoTodo, setAbertoTodo] = React.useState(false);
  const anoNovo = anoDoDesafio();
  const hoje = hojeMundo();
  const mesHoje = hoje.slice(0, 7);
  const livroPorId = {};
  (window.BOOKS || []).forEach(b => { if (b && b.id) livroPorId[b.id] = b; });

  const criar = (meta) => {
    MG.setMundoDesafio({ ano: anoNovo, meta, roteiro: montarRoteiro(anoNovo, meta, M.fronteira), criadoEm: new Date().toISOString() });
    setEscolhendo(false);
  };

  const caixa = { background: T.cream, border: `1px solid ${T.hairline}`, borderRadius: 14, padding: '16px 16px 14px', marginTop: 18 };

  if (!desafio || escolhendo) {
    return (
      <div style={caixa}>
        <div style={kicker}>✦ Desafio {anoNovo}</div>
        <div style={{ fontFamily: T.serif, fontSize: 21, color: T.ink, margin: '6px 0 4px' }}>Quantos países novos neste ano?</div>
        <div style={{ fontFamily: T.serif, fontStyle: 'italic', fontSize: 13, color: T.brown, lineHeight: 1.45, marginBottom: 12 }}>
          Dos 5 ou 6 livros do mês, 1 ou 2 de um país onde você ainda não esteve. Eu monto o roteiro mês a mês com livros que você já tem.
        </div>
        {METAS_MUNDO.map(m => (
          <button key={m.meta} onClick={() => setMetaEscolhida(m.meta)} style={{
            display: 'flex', width: '100%', alignItems: 'center', gap: 12, textAlign: 'left', cursor: 'pointer', marginBottom: 8,
            padding: '10px 12px', borderRadius: 10, background: metaEscolhida === m.meta ? 'rgba(176,83,58,0.10)' : 'transparent',
            border: `1px solid ${metaEscolhida === m.meta ? T.terra : T.hairline}`,
          }}>
            <span style={{ width: 16, height: 16, borderRadius: '50%', border: `1.5px solid ${T.terra}`, flexShrink: 0,
              background: metaEscolhida === m.meta ? T.terra : 'transparent', boxShadow: `inset 0 0 0 2.5px ${T.cream}` }}/>
            <span style={{ flex: 1 }}>
              <span style={{ display: 'block', fontFamily: T.serif, fontSize: 15, color: T.ink }}>
                {m.t}{m.meta === 12 ? ' · o ritmo que cabe com os outros projetos' : ''}
              </span>
              <span style={{ display: 'block', fontFamily: T.sans, fontSize: 11.5, color: T.muted }}>{m.s}</span>
            </span>
          </button>
        ))}
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginTop: 6 }}>
          <button onClick={() => criar(metaEscolhida)} style={{
            background: T.ink, color: T.cream, border: 0, borderRadius: 999, padding: '10px 18px', cursor: 'pointer',
            fontFamily: T.sans, fontSize: 12, fontWeight: 700, letterSpacing: 0.4,
          }}>Montar meu roteiro de {anoNovo}</button>
          {desafio && (
            <button onClick={() => setEscolhendo(false)} style={{ background: 'transparent', border: 0, color: T.muted, fontFamily: T.sans, fontSize: 12, cursor: 'pointer' }}>Cancelar</button>
          )}
        </div>
      </div>
    );
  }

  // países conquistados NO ANO do desafio (primeiro livro lido com data daquele ano)
  const doAno = M.conquistas.filter(c => !c.pais.extra && c.primeiro.dia && c.primeiro.dia.startsWith(String(desafio.ano)));
  const feitosIds = new Set(doAno.map(c => c.pais.id));
  const conquistadoIds = new Set(M.conquistas.map(c => c.pais.id));
  const doMes = doAno.filter(c => c.primeiro.dia.startsWith(mesHoje));
  const vagas = vagasPorMes(desafio.meta);
  const idxMes = parseInt(mesHoje.slice(5, 7), 10) - 1;
  const anoCorre = mesHoje.startsWith(String(desafio.ano));
  const pct = Math.min(100, (doAno.length / desafio.meta) * 100);
  const chaves = Object.keys(desafio.roteiro || {}).sort();
  // por padrão: o mês corrente e o próximo (ou os dois primeiros, antes do ano começar)
  const visiveis = abertoTodo ? chaves
    : chaves.filter(k => anoCorre ? (k >= mesHoje) : true).slice(0, 2);

  const trocar = (chave, i) => {
    const r = JSON.parse(JSON.stringify(desafio.roteiro));
    const usados = new Set(Object.values(r).flat().map(x => x.pais));
    const novo = M.fronteira.find(f => !usados.has(f.p.id));
    if (!novo) { window.alert('Não há outro país na sua biblioteca para trocar — todos já estão no roteiro.'); return; }
    r[chave][i] = { pais: novo.p.id, bookId: novo.b.id };
    MG.setMundoDesafio({ ...desafio, roteiro: r });
  };

  return (
    <div style={caixa}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <div style={kicker}>✦ Desafio {desafio.ano}</div>
        <button onClick={() => { setMetaEscolhida(desafio.meta); setEscolhendo(true); }} style={{
          background: 'transparent', border: 0, color: T.muted, fontFamily: T.sans, fontSize: 11, cursor: 'pointer', padding: 0,
        }}>mudar meta</button>
      </div>
      <div style={{ fontFamily: T.serif, fontSize: 21, color: T.ink, margin: '6px 0 2px' }}>
        {doAno.length > desafio.meta
          ? `${doAno.length} países novos · meta de ${desafio.meta} cumprida ✦`
          : `${doAno.length} de ${desafio.meta} países novos`}
      </div>
      <div style={{ fontFamily: T.sans, fontSize: 11.5, color: T.muted }}>
        {anoCorre
          ? `Em ${MESES_LONGOS_MUNDO[idxMes].toLowerCase()}: ${doMes.length} ${doMes.length === 1 ? 'país novo' : 'países novos'} (meta: ${vagas[idxMes]})${doMes.length >= vagas[idxMes] ? ' ✦ mês cumprido' : ''}`
          : `Começa em janeiro de ${desafio.ano} — o roteiro já está pronto.`}
      </div>
      <div style={{ height: 6, background: T.parchment, borderRadius: 3, margin: '10px 0 6px', overflow: 'hidden' }}>
        <div style={{ width: `${pct}%`, height: '100%', background: T.terra, borderRadius: 3 }}/>
      </div>

      <div style={{ ...kicker, color: T.olive, marginTop: 14 }}>Roteiro</div>
      {visiveis.map(chave => {
        const mi = parseInt(chave.slice(5, 7), 10) - 1;
        const itens = desafio.roteiro[chave] || [];
        const atual = chave === mesHoje;
        return (
          <div key={chave} style={{ marginTop: 10 }}>
            <div style={{ fontFamily: T.serif, fontSize: 14.5, color: atual ? T.terra : T.ink, fontWeight: atual ? 600 : 400 }}>
              {MESES_LONGOS_MUNDO[mi]}{atual ? ' · este mês' : ''}
              {(() => {
                const nm = doAno.filter(c => c.primeiro.dia.startsWith(chave)).map(c => c.pais.nome);
                return nm.length >= (vagas[mi] || 1)
                  ? <span style={{ fontFamily: T.sans, fontSize: 10.5, color: T.terra, fontWeight: 700, marginLeft: 8 }}>✦ cumprido: {nm.join(', ')}</span>
                  : null;
              })()}
            </div>
            {itens.length === 0 && (
              <div style={{ fontFamily: T.serif, fontStyle: 'italic', fontSize: 12.5, color: T.brown, marginTop: 4 }}>
                Livre — escolha um país novo fora da sua biblioteca.
              </div>
            )}
            {itens.map((it, i) => {
              const pais = window.mundoPaisPorId(it.pais);
              const b = livroPorId[it.bookId];
              const feito = feitosIds.has(it.pais) || conquistadoIds.has(it.pais);
              return (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, borderTop: `1px solid ${T.hairlineSoft}`, padding: '8px 0', marginTop: i ? 0 : 6 }}>
                  <button onClick={() => onPais(it.pais)} style={{
                    width: 26, height: 26, borderRadius: '50%', flexShrink: 0, cursor: 'pointer',
                    border: `1.5px solid ${feito ? T.terra : T.hairline}`, background: feito ? T.terra : 'transparent',
                    color: T.cream, fontSize: 13, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0,
                  }} aria-label={pais ? `Ver ${pais.nome} no globo` : 'Ver no globo'}>{feito ? '✓' : ''}</button>
                  <button onClick={() => b && onAbrir(b)} style={{ flex: 1, minWidth: 0, textAlign: 'left', background: 'transparent', border: 0, padding: 0, cursor: b ? 'pointer' : 'default' }}>
                    <span style={{ display: 'block', fontFamily: T.sans, fontSize: 10, letterSpacing: 1.1, textTransform: 'uppercase', color: T.olive, fontWeight: 700 }}>
                      {pais ? pais.nome : '—'} <span style={{ color: T.muted, fontWeight: 500 }}>· {pais ? pais.continente : ''}</span>
                    </span>
                    <span style={{ display: 'block', fontFamily: T.serif, fontSize: 14, color: T.ink, lineHeight: 1.25, textDecoration: feito ? 'line-through' : 'none', textDecorationColor: 'rgba(42,38,32,0.35)' }}>
                      {b ? b.title : 'livro fora da biblioteca'}
                    </span>
                    {b && <span style={{ display: 'block', fontFamily: T.serif, fontStyle: 'italic', fontSize: 12, color: T.brown }}>{String(b.author || '').split('·')[0].trim()}</span>}
                  </button>
                  {!feito && (
                    <button onClick={() => trocar(chave, i)} style={{
                      background: 'transparent', border: `1px solid ${T.hairline}`, borderRadius: 999, padding: '4px 10px',
                      fontFamily: T.sans, fontSize: 10.5, color: T.brown, cursor: 'pointer', flexShrink: 0,
                    }}>trocar</button>
                  )}
                </div>
              );
            })}
          </div>
        );
      })}
      <button onClick={() => setAbertoTodo(v => !v)} style={{
        marginTop: 12, background: 'transparent', border: 0, color: T.terra, fontFamily: T.sans, fontSize: 12, fontWeight: 700,
        letterSpacing: 0.4, cursor: 'pointer', padding: 0,
      }}>{abertoTodo ? 'Mostrar só os próximos meses' : `Ver o roteiro do ano inteiro →`}</button>
      {doAno.filter(c => !Object.values(desafio.roteiro || {}).flat().some(x => x.pais === c.pais.id)).length > 0 && (
        <div style={{ fontFamily: T.serif, fontStyle: 'italic', fontSize: 12, color: T.brown, marginTop: 10, lineHeight: 1.45 }}>
          Fora do roteiro, também contam: {doAno.filter(c => !Object.values(desafio.roteiro || {}).flat().some(x => x.pais === c.pais.id)).map(c => c.pais.nome).join(', ')}.
        </div>
      )}
    </div>
  );
}

function ScreenMundo({ onNav = () => {} }) {
  const books = window.BOOKS || [];
  const M = React.useMemo(() => calcularMundo(books), [books]);
  const [modo, setModo] = React.useState('globo');
  const [sel, setSel] = React.useState(null);
  const [verPais, setVerPais] = React.useState(12);
  const [procura, setProcura] = React.useState('');
  const [naoAchou, setNaoAchou] = React.useState(false);
  const [foco, setFoco] = React.useState(null);
  const [acesos, setAcesos] = React.useState(null);    // durante o "Reviver": só os já conquistados
  const [reviverAte, setReviverAte] = React.useState(null);   // parada atual da viagem (objeto)
  const [rota, setRota] = React.useState(null);
  const [verMeses, setVerMeses] = React.useState(4);
  const [verTodas, setVerTodas] = React.useState(false);
  const [verFronteira, setVerFronteira] = React.useState(6);
  const timer = React.useRef(null);

  const contagem = React.useMemo(() => {
    const c = {}; Object.keys(M.porPais).forEach(id => { c[id] = M.porPais[id].livros.length; }); return c;
  }, [M]);
  const nPaises = M.contados.length;
  const nCont = Object.values(M.porCont).filter(c => c.feitos > 0).length;
  const abrir = (b) => { if (typeof window.__openBook === 'function') window.__openBook(b); };
  const editar = (b) => { if (typeof window.__editBook === 'function') window.__editBook(b); };
  const escolher = (id) => { setSel(id); setVerPais(12); setNaoAchou(false); if (id) setFoco({ id, t: Date.now() }); };
  const procurar = (texto) => {
    const p = window.paisDaBusca ? (window.paisDaBusca(texto) || window.paisDaRegiao(texto)) : null;
    if (!p) { setNaoAchou(!!texto.trim()); return; }
    parar(); setProcura(''); escolher(p.id);
  };

  // REVIVER A VIAGEM: livro a livro, na ordem da leitura — chega, fica, vai, volta.
  // Os lidos sem data acendem juntos no começo ("antes dos registros").
  const parar = () => { clearTimeout(timer.current); timer.current = null; setAcesos(null); setReviverAte(null); setRota(null); };
  const reviver = () => {
    if (timer.current) { parar(); return; }
    const antes = M.viagem.filter(v => v.tipo === 'antes');
    const datadas = M.viagem.filter(v => v.tipo !== 'antes');
    if (!M.viagem.length) return;
    const n = new Map();
    const somar = (v) => n.set(v.pais.id, (n.get(v.pais.id) || 0) + 1);
    setSel(null);
    let i = 0, anterior = null;
    const passo = () => {
      if (i >= datadas.length) { timer.current = setTimeout(parar, 2600); return; }
      const v = datadas[i];
      somar(v);
      setAcesos(new Map(n));
      setRota(anterior ? { de: anterior, para: v.pais.id } : null);
      setReviverAte({ ...v, numero: i + 1, total: datadas.length });
      setFoco({ id: v.pais.id, t: Date.now(), rapido: true });
      anterior = v.pais.id;
      i++;
      timer.current = setTimeout(passo, v.tipo === 'fica' ? 1000 : 1500);
    };
    if (antes.length) {
      antes.forEach(somar);
      setAcesos(new Map(n));
      setReviverAte({ tipo: 'antes', paises: new Set(antes.map(v => v.pais.id)).size, livros: antes.length });
      timer.current = setTimeout(passo, 2200);
    } else passo();
  };
  React.useEffect(() => () => clearTimeout(timer.current), []);

  const selReg = sel ? M.porPais[sel] : null;
  const selPais = sel ? (selReg ? selReg.pais : window.mundoPaisPorId(sel)) : null;
  // tudo o que ela tem de cada país e ainda não leu (e os desejos), não só o já lido
  const biblioteca = React.useMemo(() => {
    const m = {};
    books.forEach(b => {
      if (!b || b.deleted || !b.title) return;
      const p = window.paisDoLivro ? window.paisDoLivro(b) : null;
      if (!p) return;
      const reg = m[p.id] || (m[p.id] = { pais: p, total: 0, porLer: [], desejos: [] });
      if (b.owned === false) { reg.desejos.push(b); return; }
      reg.total++;
      if (!mundoLido(b)) reg.porLer.push(b);
    });
    const peso = (b) => (b.status === 'reading' || b.status === 'paused') ? 0 : b.status === 'tbr' ? 1 : b.mark === 'tbr' ? 2 : 3;
    Object.values(m).forEach(reg => {
      reg.porLer.sort((x, y) => peso(x) - peso(y) || String(x.author || '').localeCompare(String(y.author || ''), 'pt') || x.title.localeCompare(y.title, 'pt'));
    });
    return m;
  }, [books]);
  const comLivros = React.useMemo(() => Object.values(biblioteca).filter(x => x.total > 0)
    .sort((x, y) => x.pais.nome.localeCompare(y.pais.nome, 'pt')), [biblioteca]);
  const selBib = sel ? biblioteca[sel] : null;
  const situacaoDe = (b) => b.status === 'reading' ? 'Lendo agora' : b.status === 'paused' ? 'Pausado'
    : b.status === 'tbr' ? 'Quero ler · na estante' : b.mark === 'tbr' ? 'Quero ler · no acervo' : 'Adormecido no acervo';
  const marcoAtual = MARCOS.filter(m => nPaises >= m.n).pop();
  const proximoMarco = MARCOS.find(m => nPaises < m.n);
  const emReviver = reviverAte;

  return (
    <div style={{ width: '100%', height: '100%', background: T.bone, overflow: 'auto', paddingBottom: 120 }}>
      <div style={{ padding: '56px 22px 0', maxWidth: 640, margin: '0 auto' }}>
        <button onClick={() => onNav('library')} style={{
          background: 'transparent', border: 0, cursor: 'pointer', fontFamily: T.sans, fontSize: 12, color: T.brown,
          fontWeight: 600, letterSpacing: 0.4, textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: 6, padding: 0,
        }}>
          <Icon name="arrowLeft" size={16}/> Biblioteca
        </button>
        <div style={{ ...kicker, marginTop: 22 }}>✦ Projeto contínuo</div>
        <h1 style={{ fontFamily: T.serif, fontWeight: 500, fontSize: 32, lineHeight: 1.05, color: T.ink, margin: '8px 0 6px' }}>
          O Mundo em Livros
        </h1>
        <div style={{ fontFamily: T.serif, fontStyle: 'italic', fontSize: 14.5, color: T.brown, lineHeight: 1.45 }}>
          Conquistando o mundo pela voz de quem escreve — cada livro lido acende o país do autor.
        </div>
      </div>

      {/* GLOBO */}
      <div style={{ background: T.ink, margin: '22px 0 0', padding: '18px 14px 16px' }}>
        <div style={{ maxWidth: 640, margin: '0 auto' }}>
          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 12, padding: '0 6px 10px' }}>
            <div>
              <div style={{ fontFamily: T.serif, color: T.cream, fontSize: 30, fontWeight: 500, lineHeight: 1 }}>
                {nPaises}<span style={{ fontSize: 15, color: 'rgba(247,241,228,0.6)' }}> de {MUNDO_TOTAL} países</span>
              </div>
              <div style={{ fontFamily: T.sans, fontSize: 11, color: COR.conquista[3], marginTop: 6, letterSpacing: 0.4 }}>
                {nCont} de 6 continentes · {M.lidos.length - M.semPais.length} livros lidos no mapa
              </div>
            </div>
            <div style={{ display: 'flex', background: 'rgba(247,241,228,0.08)', borderRadius: 999, padding: 3, flexShrink: 0 }}>
              {[['globo', 'Globo'], ['mapa', 'Mapa']].map(([k, l]) => (
                <button key={k} onClick={() => setModo(k)} style={{
                  border: 0, borderRadius: 999, padding: '6px 12px', cursor: 'pointer', fontFamily: T.sans, fontSize: 11.5, fontWeight: 600,
                  background: modo === k ? T.cream : 'transparent', color: modo === k ? T.ink : 'rgba(247,241,228,0.75)',
                }}>{l}</button>
              ))}
            </div>
          </div>
          <GloboMundo contagem={contagem} selecionado={emReviver && emReviver.pais ? emReviver.pais.id : sel} onSelect={escolher}
            modo={modo} foco={foco} acesos={acesos} rota={rota}/>
          {emReviver ? (
            <div style={{ textAlign: 'center', color: T.cream, fontFamily: T.serif, marginTop: 10, minHeight: 62 }}>
              {emReviver.tipo === 'antes' ? (
                <>
                  <div style={{ fontSize: 18 }}>Antes dos registros</div>
                  <div style={{ fontStyle: 'italic', fontSize: 12.5, color: 'rgba(247,241,228,0.7)' }}>
                    {emReviver.paises} {emReviver.paises === 1 ? 'país' : 'países'} já visitados · {emReviver.livros} livros sem data
                  </div>
                </>
              ) : (
                <>
                  <div style={{ fontFamily: T.sans, fontSize: 10, letterSpacing: 1.6, textTransform: 'uppercase', fontWeight: 700,
                    color: emReviver.tipo === 'novo' ? COR.conquista[3] : 'rgba(247,241,228,0.6)' }}>
                    {emReviver.tipo === 'novo' ? '✦ Chegada' : emReviver.tipo === 'volta' ? 'De volta' : 'Ainda aqui'}
                  </div>
                  <div style={{ fontSize: 19, marginTop: 2 }}>{emReviver.pais.nome}</div>
                  <div style={{ fontStyle: 'italic', fontSize: 12.5, color: 'rgba(247,241,228,0.7)' }}>
                    {mundoDataBonita(emReviver.dia)} · {emReviver.b.title}
                  </div>
                  <div style={{ fontFamily: T.mono, fontSize: 10, color: 'rgba(247,241,228,0.4)', marginTop: 3 }}>
                    parada {emReviver.numero} de {emReviver.total}
                  </div>
                </>
              )}
            </div>
          ) : (
            <div style={{ display: 'flex', justifyContent: 'center', gap: 14, alignItems: 'center', marginTop: 10, flexWrap: 'wrap' }}>
              {[['1 livro', 0], ['2', 1], ['3–4', 2], ['5 ou mais', 3]].map(([l, i]) => (
                <span key={l} style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontFamily: T.sans, fontSize: 10.5, color: 'rgba(247,241,228,0.65)' }}>
                  <span style={{ width: 9, height: 9, borderRadius: 2, background: COR.conquista[i] }}/>{l}
                </span>
              ))}
            </div>
          )}
          <div style={{ display: 'flex', justifyContent: 'center', marginTop: 12 }}>
            <button onClick={reviver} disabled={!M.viagem.length} style={{
              border: `1px solid rgba(247,241,228,0.3)`, background: 'transparent', color: T.cream, borderRadius: 999,
              padding: '8px 16px', fontFamily: T.sans, fontSize: 11.5, fontWeight: 600, letterSpacing: 0.4, cursor: 'pointer',
            }}>{reviverAte !== null ? '■ Parar' : '▶ Reviver a viagem'}</button>
          </div>
          <div style={{ textAlign: 'center', fontFamily: T.serif, fontStyle: 'italic', fontSize: 11.5, color: 'rgba(247,241,228,0.5)', marginTop: 10 }}>
            Gire com o dedo · toque num país
          </div>
          {/* PROCURAR UM PAÍS — por nome ("Cuba", "cubanos") ou pela lista dos que ela tem */}
          <form onSubmit={e => { e.preventDefault(); procurar(procura); if (document.activeElement) document.activeElement.blur(); }} style={{ display: 'flex', gap: 8, marginTop: 14 }}>
            <input value={procura} onChange={e => { setProcura(e.target.value); setNaoAchou(false); }} placeholder="Procurar um país: Cuba, japoneses…" aria-label="Procurar um país"
              style={{ flex: 1, minWidth: 0, padding: '10px 14px', borderRadius: 999, border: '1px solid rgba(247,241,228,0.3)', background: 'rgba(247,241,228,0.08)', color: T.cream, fontFamily: T.sans, fontSize: 13, outline: 'none' }}/>
            <button type="submit" style={{ border: 0, borderRadius: 999, padding: '0 16px', background: T.cream, color: T.ink, fontFamily: T.sans, fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>Buscar</button>
          </form>
          {naoAchou && <div style={{ fontFamily: T.serif, fontStyle: 'italic', fontSize: 12, color: COR.conquista[3], margin: '8px 6px 0' }}>Não reconheci esse país. Tente o nome dele, ou escolha na lista.</div>}
          <select value={selBib && selBib.total > 0 ? sel : ''} onChange={e => { if (e.target.value) { parar(); escolher(e.target.value); } }} aria-label="Países com livros na sua biblioteca"
            style={{ width: '100%', marginTop: 8, padding: '10px 14px', borderRadius: 999, border: '1px solid rgba(247,241,228,0.3)', background: T.ink, color: T.cream, fontFamily: T.sans, fontSize: 13, outline: 'none' }}>
            <option value="">Países com livros na sua biblioteca ({comLivros.length})</option>
            {comLivros.map(x => <option key={x.pais.id} value={x.pais.id}>{x.pais.nome} ({x.total})</option>)}
          </select>
        </div>
      </div>

      <div style={{ padding: '0 22px', maxWidth: 640, margin: '0 auto' }}>
        {/* PAÍS ESCOLHIDO */}
        {selPais && (
          <div style={{ background: T.cream, border: `1px solid ${T.hairline}`, borderRadius: 14, padding: '16px 16px 6px', marginTop: 18 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
              <div>
                <div style={{ fontFamily: T.serif, fontSize: 22, color: T.ink }}>{selPais.nome}</div>
                <div style={{ fontFamily: T.sans, fontSize: 11, color: T.muted, marginTop: 2 }}>
                  {selPais.continente}{selReg ? ` · conquistado em ${mundoDataBonita(selReg.primeiro.dia)}` : ' · ainda por conquistar'}
                </div>
              </div>
              <button onClick={() => setSel(null)} aria-label="Fechar" style={{ background: 'transparent', border: 0, fontSize: 18, color: T.muted, cursor: 'pointer' }}>×</button>
            </div>
            <div style={{ marginTop: 10 }}>
              {selReg && <div style={{ ...kicker, margin: '6px 0 8px' }}>Já lidos · {selReg.livros.length}</div>}
              {selReg && selReg.livros.map(({ b, dia }) => (
                <LivroLinha key={b.id} b={b} extra={`Lido · ${mundoDataBonita(dia)}`} onClick={() => abrir(b)}/>
              ))}
              {selBib && selBib.porLer.length > 0 && (
                <>
                  <div style={{ ...kicker, margin: '14px 0 8px' }}>Na sua biblioteca, para ler · {selBib.porLer.length}</div>
                  {selBib.porLer.slice(0, verPais).map(b => (
                    <LivroLinha key={b.id} b={b} extra={situacaoDe(b)} onClick={() => abrir(b)}/>
                  ))}
                  {selBib.porLer.length > verPais && (
                    <button onClick={() => setVerPais(v => v + 30)} style={{
                      background: 'transparent', border: 0, color: T.terra, fontFamily: T.sans, fontSize: 12, fontWeight: 700, cursor: 'pointer', padding: '8px 0 12px',
                    }}>Mostrar mais ({selBib.porLer.length - verPais}) →</button>
                  )}
                </>
              )}
              {selBib && selBib.desejos.length > 0 && (
                <>
                  <div style={{ ...kicker, margin: '14px 0 8px' }}>Na lista de desejos · {selBib.desejos.length}</div>
                  {selBib.desejos.map(b => <LivroLinha key={b.id} b={b} onClick={() => abrir(b)}/>)}
                </>
              )}
              {!selReg && !selBib && (
                <div style={{ fontFamily: T.serif, fontStyle: 'italic', fontSize: 13, color: T.brown, padding: '4px 0 12px' }}>
                  Nenhum livro daqui na sua biblioteca ainda.
                </div>
              )}
            </div>
          </div>
        )}

        {/* DESAFIO DO ANO */}
        {typeof MG !== 'undefined' && MG.getMundoDesafio && <DesafioMundo M={M} onAbrir={abrir} onPais={escolher}/>}

        {/* CONTINENTES */}
        <MundoSecao titulo="Por continente">
          {(window.MUNDO_CONTINENTES || []).map(c => {
            const r = M.porCont[c] || { feitos: 0, total: 1 };
            return (
              <div key={c} style={{ marginBottom: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: T.serif, fontSize: 14, color: T.ink }}>
                  <span>{c}</span><span style={{ fontFamily: T.sans, fontSize: 11.5, color: T.muted }}>{r.feitos} de {r.total}</span>
                </div>
                <div style={{ height: 6, background: T.parchment, borderRadius: 3, marginTop: 4, overflow: 'hidden' }}>
                  <div style={{ width: `${Math.max(r.feitos ? 2 : 0, (r.feitos / r.total) * 100)}%`, height: '100%', background: T.terra, borderRadius: 3 }}/>
                </div>
              </div>
            );
          })}
        </MundoSecao>

        {/* MARCOS */}
        <MundoSecao titulo="Marcos" sub={proximoMarco ? `Faltam ${proximoMarco.n - nPaises} países para "${proximoMarco.t}".` : 'O mundo inteiro. ✦'}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {[...MARCOS, { n: -1, t: 'Seis continentes', s: 'todos acesos' }].map(m => {
              const ok = m.n === -1 ? nCont === 6 : nPaises >= m.n;
              return (
                <div key={m.t} style={{
                  padding: '8px 12px', borderRadius: 10, border: `1px solid ${ok ? T.terra : T.hairline}`,
                  background: ok ? T.terra : 'transparent', color: ok ? T.cream : T.muted,
                }}>
                  <div style={{ fontFamily: T.serif, fontSize: 13.5 }}>{ok ? '✦ ' : ''}{m.t}</div>
                  <div style={{ fontFamily: T.sans, fontSize: 10, opacity: 0.85 }}>{m.s}</div>
                </div>
              );
            })}
          </div>
        </MundoSecao>

        {/* PRÓXIMA FRONTEIRA */}
        <MundoSecao titulo="Próxima fronteira"
          sub="Livros que você já tem e que acendem um país novo — primeiro os que mais combinam com você.">
          {M.fronteira.length === 0 && (
            <div style={{ fontFamily: T.serif, fontStyle: 'italic', fontSize: 13, color: T.brown }}>
              Nenhum livro da sua biblioteca leva a um país novo — hora de buscar fora dela.
            </div>
          )}
          {M.fronteira.slice(0, verFronteira).map(f => (
            <div key={f.p.id} style={{ position: 'relative' }}>
              <div style={{ fontFamily: T.sans, fontSize: 10, letterSpacing: 1.2, textTransform: 'uppercase', color: T.olive, fontWeight: 700, marginTop: 8 }}>
                {f.p.nome} <span style={{ color: T.muted, fontWeight: 500 }}>· {f.p.continente}</span>
              </div>
              <LivroLinha b={f.b}
                extra={f.motivos.slice(0, 2).join(' · ') + (f.outros ? ` · e mais ${f.outros} ${f.outros > 1 ? 'livros' : 'livro'} de lá` : '')}
                onClick={() => abrir(f.b)}/>
            </div>
          ))}
          {M.fronteira.length > verFronteira && (
            <button onClick={() => setVerFronteira(v => v + 10)} style={{
              marginTop: 8, background: 'transparent', border: 0, color: T.terra, fontFamily: T.sans, fontSize: 12, fontWeight: 700,
              letterSpacing: 0.4, cursor: 'pointer', padding: 0,
            }}>Ver mais fronteiras ({M.fronteira.length - verFronteira}) →</button>
          )}
        </MundoSecao>

        {/* DIÁRIO DE VIAGEM — mês a mês, com chegadas e voltas */}
        {M.viagem.some(v => v.dia) && (() => {
          const grupos = [];       // [{ chave, titulo, paradas }]
          M.viagem.filter(v => v.dia).forEach(v => {
            const y = v.dia.slice(0, 4), m = parseInt(v.dia.slice(5, 7), 10);
            const chave = m ? v.dia.slice(0, 7) : y + '-00';
            let g = grupos.find(x => x.chave === chave);
            if (!g) { g = { chave, titulo: m ? `${MESES_LONGOS_MUNDO[m - 1]} ${y}` : `${y} · sem mês registrado`, paradas: [] }; grupos.push(g); }
            g.paradas.push(v);
          });
          grupos.reverse();        // o mais recente em cima
          return (
            <MundoSecao titulo="Diário de viagem" sub="Por onde você andou em cada mês — as chegadas a países novos e as voltas aos que você já conhecia.">
              {grupos.slice(0, verMeses).map(g => {
                const paises = [...new Set(g.paradas.map(v => v.pais.id))];
                const novos = g.paradas.filter(v => v.tipo === 'novo').length;
                return (
                  <div key={g.chave} style={{ borderTop: `1px solid ${T.hairlineSoft}`, padding: '12px 0 6px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 10 }}>
                      <span style={{ fontFamily: T.serif, fontSize: 16, color: T.ink }}>{g.titulo}</span>
                      <span style={{ fontFamily: T.sans, fontSize: 11, color: T.muted, flexShrink: 0 }}>
                        {paises.length} {paises.length === 1 ? 'país' : 'países'}{novos ? ` · ${novos} ${novos === 1 ? 'novo' : 'novos'}` : ''}
                      </span>
                    </div>
                    {g.paradas.map((v, i) => (
                      <button key={v.b.id + i} onClick={() => escolher(v.pais.id)} style={{
                        display: 'flex', gap: 10, width: '100%', textAlign: 'left', background: 'transparent', border: 0,
                        padding: '6px 0', cursor: 'pointer', alignItems: 'baseline',
                      }}>
                        <span style={{ width: 78, flexShrink: 0, whiteSpace: 'nowrap', fontFamily: T.sans, fontSize: 9.5, letterSpacing: 0.8, textTransform: 'uppercase', fontWeight: 700,
                          color: v.tipo === 'novo' ? T.terra : T.muted }}>
                          {v.tipo === 'novo' ? '✦ chegada' : v.tipo === 'volta' ? 'de volta' : 'ainda lá'}
                        </span>
                        <span style={{ flex: 1, minWidth: 0 }}>
                          <span style={{ fontFamily: T.serif, fontSize: 14.5, color: T.ink }}>{v.pais.nome}</span>
                          <span style={{ fontFamily: T.serif, fontStyle: 'italic', fontSize: 12.5, color: T.brown }}> · {v.b.title}</span>
                        </span>
                      </button>
                    ))}
                  </div>
                );
              })}
              {grupos.length > verMeses && (
                <button onClick={() => setVerMeses(v => v + 6)} style={{
                  marginTop: 6, background: 'transparent', border: 0, color: T.terra, fontFamily: T.sans, fontSize: 12, fontWeight: 700,
                  letterSpacing: 0.4, cursor: 'pointer', padding: 0,
                }}>Ver os meses anteriores →</button>
              )}
            </MundoSecao>
          );
        })()}

        {/* LINHA DAS CONQUISTAS */}
        <MundoSecao titulo="Linha das conquistas" sub="O primeiro livro de cada país, na ordem em que você chegou lá.">
          {M.conquistas.length === 0 && (
            <div style={{ fontFamily: T.serif, fontStyle: 'italic', fontSize: 13, color: T.brown }}>
              Termine um livro e o primeiro país acende.
            </div>
          )}
          {(verTodas ? M.conquistas : M.conquistas.slice(-8).reverse()).map((c, i) => (
            <button key={c.pais.id} onClick={() => escolher(c.pais.id)} style={{
              display: 'flex', gap: 12, width: '100%', textAlign: 'left', background: 'transparent', border: 0,
              borderTop: `1px solid ${T.hairlineSoft}`, padding: '10px 0', cursor: 'pointer', alignItems: 'baseline',
            }}>
              <span style={{ fontFamily: T.mono, fontSize: 10.5, color: T.muted, width: 78, flexShrink: 0 }}>{mundoDataBonita(c.primeiro.dia)}</span>
              <span style={{ flex: 1, minWidth: 0 }}>
                <span style={{ fontFamily: T.serif, fontSize: 15, color: T.ink }}>{c.pais.nome}</span>
                <span style={{ display: 'block', fontFamily: T.serif, fontStyle: 'italic', fontSize: 12, color: T.brown, marginTop: 1 }}>
                  {c.primeiro.b.title} — {String(c.primeiro.b.author || '').split('·')[0].trim()}
                  {c.livros.length > 1 ? ` · ${c.livros.length} livros` : ''}
                </span>
              </span>
            </button>
          ))}
          {M.conquistas.length > 8 && (
            <button onClick={() => setVerTodas(v => !v)} style={{
              marginTop: 8, background: 'transparent', border: 0, color: T.terra, fontFamily: T.sans, fontSize: 12, fontWeight: 700,
              letterSpacing: 0.4, cursor: 'pointer', padding: 0,
            }}>{verTodas ? 'Mostrar só as recentes' : `Ver as ${M.conquistas.length} conquistas, desde o começo →`}</button>
          )}
        </MundoSecao>

        {/* SEM PAÍS */}
        {M.semPais.length > 0 && (
          <MundoSecao titulo={`Sem país (${M.semPais.length})`}
            sub="Lidos cujo autor eu ainda não reconheço. Toque e escreva o país do autor em Editar livro para acender o mapa.">
            {M.semPais.map(b => <LivroLinha key={b.id} b={b} extra="Marcar o país →" onClick={() => editar(b)}/>)}
          </MundoSecao>
        )}
      </div>
    </div>
  );
}

// Portal da Home — convite para o globo (mesmo desenho dos outros portais)
function PortalMundo({ onNav = () => {} }) {
  const M = React.useMemo(() => calcularMundo(window.BOOKS || []), [window.BOOKS]);
  return (
    <button onClick={() => onNav('mundo')} style={{
      display: 'block', width: '100%', textAlign: 'left', border: 0, cursor: 'pointer', padding: 0, marginBottom: 22, background: 'transparent',
    }}>
      <div style={{ background: T.ink, color: T.cream, borderRadius: 14, padding: '18px 18px 16px', position: 'relative', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', right: -24, top: -24, opacity: 0.14, pointerEvents: 'none' }}>
          <svg viewBox="0 0 36 36" width="118" height="118" fill="none" stroke={T.cream} strokeWidth="0.9">
            <circle cx="18" cy="18" r="16.5"/>
            <ellipse cx="18" cy="18" rx="7" ry="16.5"/>
            <path d="M1.5 18h33M4 9.5h28M4 26.5h28"/>
          </svg>
        </div>
        <div style={{ fontSize: 9, letterSpacing: 1.8, textTransform: 'uppercase', color: T.ochre, fontWeight: 700, marginBottom: 8 }}>
          ✦ Projeto contínuo
        </div>
        <div style={{ fontFamily: T.serif, fontSize: 20, fontWeight: 500, lineHeight: 1.15, marginBottom: 8 }}>O Mundo em Livros</div>
        <div style={{ fontFamily: T.serif, fontStyle: 'italic', fontSize: 13, lineHeight: 1.5, color: 'rgba(247,241,228,0.82)', marginBottom: 12, maxWidth: '92%' }}>
          {M.contados.length
            ? `${M.contados.length} de ${MUNDO_TOTAL} países acesos pela voz de quem você leu.${M.fronteira[0] ? ` Próxima fronteira: ${M.fronteira[0].p.nome}.` : ''}`
            : 'Cada livro lido acende o país de quem escreveu. Conquiste o mundo pela leitura.'}
        </div>
        <div style={{ fontSize: 11, letterSpacing: 0.6, fontWeight: 700, color: T.ochre, textTransform: 'uppercase' }}>Abrir o globo →</div>
      </div>
    </button>
  );
}

Object.assign(window, { ScreenMundo, PortalMundo, calcularMundo });
