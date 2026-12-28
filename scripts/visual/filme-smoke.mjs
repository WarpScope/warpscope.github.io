// Serve: dono — o roteiro na tela: legenda inteira nas margens, corte certo e o relógio andando
// Custo: ~3,8 min (28/12: a capa e o Sol de perto esperam 40 s de relógio cada, e a tela final abre nas duas línguas; era 2,9 em 22/11, só com a capa)
// O JUIZ DO ROTEIRO NA TELA — texto, cortes, responsividade e movimento.
//
//   node scripts/visual/filme-smoke.mjs
//   FILME_SMOKE_SAIDA=/tmp/depois.png node scripts/visual/filme-smoke.mjs
//
// `?shot=1` mantém o HUD e congela o instante. O gate salta para as duas
// margens das janelas alteradas, lê o DOM que o espectador vê e depois solta
// o relógio em NOVE trechos. A folha de contato é temporária por padrão: o
// repositório não acumula capturas de revisão.
//
// AS DUAS LARGURAS ANDAM NA MESMA SESSÃO de Chrome desde 30/08 (F5c do
// item 113): a segunda vira um `setDeviceMetricsOverride` de 820×900, e a
// abertura a 820 continua provada por RECARGA (o `ir()` da largura boota o
// documento já estreito). E a varredura completa das janelas roda só na
// primeira largura — na segunda vale a SENTINELA (ver o comentário no
// corpo): top-8 legendas mais compridas + abertura + tela final.
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';
import sharp from 'sharp';
import { abrirSessao, APP_PADRAO, esperarPor, folgaDoLimiteGb, julgarFolgaDoLimite } from './chrome.mjs';

const APP = process.env.APP_URL || APP_PADRAO;
/**
 * A LÍNGUA DA CORRIDA (item 130, lista do §19). Sem a variável o juiz
 * corre em pt-BR — `chrome.mjs` põe `lang=pt-BR` sozinho quando a vista
 * não pede língua, e é em português que as legendas abaixo estão
 * PINADAS. `FILME_SMOKE_LANG=en` roda o mesmo juiz com o app em inglês:
 * ali os pinos de TEXTO reprovam de propósito (o inglês não é o texto
 * pinado) e o que se lê é o veredito que independe da língua — a
 * legenda CABER nas margens, que é a medida que a F3 deixou por fazer:
 * a frase mais comprida em inglês tem 90 caracteres contra 82 em pt.
 */
const LANG = process.env.FILME_SMOKE_LANG || '';
const IDIOMA_DA_CORRIDA = LANG === 'en' ? 'en' : 'pt';
const comLang = (query) => (LANG ? `lang=${LANG}&${query}` : query);
const SAIDA = process.env.FILME_SMOKE_SAIDA
  || resolve(tmpdir(), `filme-smoke-${process.pid}.png`);
const falhas = [];
const conferir = (ok, texto) => {
  process.stdout.write(`${ok ? '  OK  ' : '  FALHA '} ${texto}\n`);
  if (!ok) falhas.push(texto);
};

const normalizar = (texto) => String(texto || '').replace(/\s+/g, ' ').trim();

async function lerLegenda(sessao) {
  return sessao.js(`(() => {
    const wrap = document.querySelector('.caption-wrap');
    const title = document.querySelector('.caption-title');
    const sub = document.querySelector('.caption-sub');
    const b = wrap?.getBoundingClientRect();
    return {
      title: (title?.textContent || '').trim(),
      sub: (sub?.textContent || '').trim(),
      dentro: !b || (b.left >= -1 && b.right <= innerWidth + 1 && b.top >= -1 && b.bottom <= innerHeight + 1),
      viewport: innerWidth + 'x' + innerHeight,
    };
  })()`);
}

async function saltar(sessao, t) {
  await sessao.js(`window.__director.seek(${t})`);
  const assentou = await sessao.assentar();
  conferir(assentou.via === 'sinal', `t=${t}: assentou por ${assentou.via}`);
  return lerLegenda(sessao);
}

async function conferirLegenda(sessao, largura, { t, title, sub }) {
  const atual = await saltar(sessao, t);
  conferir(atual.title === title, `${largura}px · t=${t}: título “${atual.title || '—'}”`);
  conferir(atual.sub === (sub ?? ''), `${largura}px · t=${t}: apoio “${atual.sub || '—'}”`);
  conferir(atual.dentro, `${largura}px · t=${t}: legenda dentro de ${atual.viewport}`);
}

async function capturar(sessao) {
  const shot = await sessao.send('Page.captureScreenshot', { format: 'png' });
  return Buffer.from(shot.data, 'base64');
}

const xml = (texto) => String(texto)
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;');

async function cartao(png, rotulo) {
  const frame = await sharp(png).resize(600, 450, {
    fit: 'contain',
    background: '#080b13',
  }).png().toBuffer();
  const faixa = Buffer.from(
    `<svg width="600" height="40" xmlns="http://www.w3.org/2000/svg">`
      + '<rect width="600" height="40" fill="#080b13"/>'
      + `<text x="18" y="27" fill="#f4d8a5" font-size="18" font-family="Arial, sans-serif">${xml(rotulo)}</text>`
      + '</svg>'
  );
  return sharp({
    create: { width: 600, height: 490, channels: 4, background: '#080b13' },
  }).composite([
    { input: faixa, left: 0, top: 0 },
    { input: frame, left: 0, top: 40 },
  ]).png().toBuffer();
}

async function salvarFolha(frames) {
  const cards = await Promise.all(frames.map(({ png, rotulo }) => cartao(png, rotulo)));
  const colunas = 3;
  const linhas = Math.ceil(cards.length / colunas);
  mkdirSync(dirname(SAIDA), { recursive: true });
  await sharp({
    create: {
      width: colunas * 600,
      height: linhas * 490,
      channels: 4,
      background: '#080b13',
    },
  }).composite(cards.map((input, i) => ({
    input,
    left: (i % colunas) * 600,
    top: Math.floor(i / colunas) * 490,
  }))).png().toFile(SAIDA);
}

/**
 * O TETO da espera pelo primeiro quadro em movimento. Não é tolerância de
 * ritmo: é o limite acima do qual "o relógio não anda" deixa de ser máquina
 * ocupada e vira relógio PARADO — o defeito que este veredito procura.
 * Mesmo a 1 quadro/s isto são dez quadros de folga.
 */
const TETO_DO_MOVIMENTO_MS = 10000;

/**
 * O PISO DO MOVIMENTO, em QUADROS do próprio app. Um quadro é epsilon:
 * `currentTime > antes` também é verdade num integrador 10× lento por
 * DEFEITO, que é exatamente o que este veredito existe para pegar. Três
 * quadros é o piso, e ele se converte em segundos de filme pelo grampo
 * do passo que o app publica (`window.__director.grampoDoPasso`) —
 * abaixo de 20 q/s cada quadro vale um grampo inteiro de filme. Redigitar
 * o número aqui faria a régua e o integrador discordarem no dia em que
 * um dos dois mudasse.
 */
const QUADROS_DE_PISO = 3;

/**
 * O RELÓGIO ANDA QUANDO SOLTO — e é ISSO que se mede.
 *
 * A espera é por ESTADO (`esperarPor`), com teto grande e generoso, e a
 * taxa sai como REGISTRO, do jeito que o `a11y.mjs` faz com os cantos
 * fora da faixa. Relógio parado — ou lento demais para andar o piso em
 * dez segundos — reprova; máquina lenta vira número no log, que é o que
 * ela é.
 */
async function conferirMovimento(sessao, nome, t, legenda, grampo) {
  await saltar(sessao, t);
  const antes = await sessao.js('window.__director.currentTime');
  const piso = QUADROS_DE_PISO * grampo;
  const t0 = Date.now();
  const pausouAoSoltar = await sessao.js('window.__director.togglePause()');
  const esperou = await esperarPor(
    sessao,
    `window.__director.currentTime > ${antes + piso}`,
    TETO_DO_MOVIMENTO_MS
  );
  const depois = await sessao.js('window.__director.currentTime');
  const parede = (Date.now() - t0) / 1000;
  const atual = await lerLegenda(sessao);
  await sessao.js('window.__director.togglePause()');
  await sessao.assentar();
  conferir(pausouAoSoltar === false, `${nome}: o relógio foi solto`);
  conferir(
    esperou !== null,
    `${nome}: o relógio ANDOU solto — ${(depois - antes).toFixed(2)} s de filme`
      + ` (piso ${piso.toFixed(2)} s = ${QUADROS_DE_PISO} quadros)`
      + ` em ${parede.toFixed(2)} s de parede`
      + ` (${(parede > 0 ? (depois - antes) / parede : 0).toFixed(2)}× o tempo real)`
  );
  conferir(atual.title === legenda, `${nome}: manteve “${atual.title || '—'}” durante o movimento`);
}

// As margens do corte que o app toca (`corteGalactico`, 27 planos, 202 s):
// um instante DENTRO de cada janela de legenda e um logo DEPOIS dela — os
// números derivam dos inícios e das legendas do corte e morrem junto com
// qualquer retemporização.
const JANELAS = [
  { t: 6.47, title: 'As Três Marias', sub: '' },
  { t: 7.92, title: '', sub: '' },
  { t: 10.86, title: 'Foi o nosso olhar que mudou.', sub: '' },
  { t: 13.01, title: '', sub: '' },
  { t: 19.78, title: 'Do Sol, vemos uma faixa de luz.', sub: '' },
  { t: 23.33, title: '', sub: '' },
  { t: 29.86, title: 'Como seria vê-la de fora?', sub: '' },
  { t: 34.41, title: '', sub: '' },
  { t: 39.9, title: 'Sírius, a 8,6 anos-luz de casa.', sub: '' },
  { t: 43.45, title: '', sub: '' },
  { t: 64.2, title: 'Aquele brilho é o coração da galáxia.', sub: '' },
  { t: 66.5, title: '', sub: '' },
  { t: 67.7, title: 'A poeira esconde o centro da Via Láctea.', sub: '' },
  { t: 73.5, title: '', sub: '' },
  { t: 76.92, title: 'Nos braços da galáxia nascem estrelas.', sub: '' },
  { t: 79.87, title: '', sub: '' },
  { t: 99.46, title: 'Estrelas giram em volta de um buraco negro.', sub: '' },
  { t: 102.51, title: '', sub: '' },
  { t: 104.58, title: 'Cada segundo aqui é um ano.', sub: '' },
  { t: 106.73, title: '', sub: '' },
  { t: 109.06, title: 'O movimento delas dá o peso do buraco:', sub: '' },
  { t: 112.21, title: '', sub: '' },
  { t: 115, title: 'quatro milhões de sóis.', sub: '' },
  { t: 116.75, title: '', sub: '' },
  { t: 119.5, title: 'A gravidade dele dobra a luz.', sub: '' },
  { t: 122.05, title: '', sub: '' },
  { t: 130.7, title: 'Aquela faixa é um disco.', sub: '' },
  { t: 135.25, title: '', sub: '' },
  { t: 154.1, title: 'A Via Láctea', sub: '' },
  { t: 156.9, title: '', sub: '' },
  { t: 159.34, title: 'O Sol fica a 26 mil anos-luz do centro.', sub: '' },
  { t: 163.84, title: '', sub: '' },
  { t: 166.4, title: 'A nossa galáxia não está sozinha.', sub: '' },
  { t: 168.55, title: '', sub: '' },
  { t: 170.45, title: 'Galáxias menores a acompanham.', sub: '' },
  { t: 172.8, title: '', sub: '' },
  { t: 176.3, title: 'Lá longe, outra galáxia inteira: Andrômeda.', sub: '' },
  { t: 178.15, title: '', sub: '' },
  { t: 181.9, title: 'A luz dela leva 2,5 milhões de anos para chegar à Terra.', sub: '' },
  { t: 184.65, title: '', sub: '' },
  { t: 193.03, title: 'Aqui, o céu volta a ser familiar.', sub: '' },
  { t: 194.5, title: '', sub: '' },
];

/**
 * OS CONTROLES DO FILME — velocidade, capítulos e "Ir à galáxia"
 * (`.filme-transporte`, `BarraOuAlcas.tsx`/`Hud.tsx`). Só tinham
 * conferência por LEITURA na matriz de preservação (lista aprovada
 * pelo dono, 08/09/2026) — nenhum clique de verdade.
 *
 * NÃO HÁ BOTÃO "capítulo seguinte/anterior" na tela — só o atalho de
 * teclado (`useAtalhos.ts`). A metade do clique usa o mesmo substituto
 * que `conferirMovimento` já usa para Pausar/Retomar: chamar o método
 * que o botão chamaria (`window.__director.skipChapter`), direto.
 */
async function conferirControles(sessao) {
  const emT100 = await sessao.ir(comLang('q=cinema&shot=1&t=100'));
  conferir(emT100.via === 'sinal', `controles: assentou em t=100 por ${emT100.via}`);

  // ---- VELOCIDADE: o clique cicla o RÓTULO pela lista de taxas ------
  // 1× → 2× → 4× → 1×, e o director muda junto (cyclePlaybackRate).
  const botaoDaVelocidade = () => sessao.js(`(() => {
    const b = document.querySelectorAll('.filme-transporte button')[1].getBoundingClientRect();
    return JSON.stringify({ x: Math.round(b.left + b.width / 2), y: Math.round(b.top + b.height / 2) });
  })()`);
  const lerVelocidade = () => sessao.js(`JSON.stringify({
    rotulo: document.querySelectorAll('.filme-transporte button')[1].textContent.trim(),
    taxa: window.__director.playbackRate,
  })`);
  const ciclo = [];
  for (let i = 0; i < 3; i++) {
    const { x, y } = JSON.parse(await botaoDaVelocidade());
    await sessao.clicar(x, y);
    const assentouClique = await sessao.assentar();
    conferir(assentouClique.via === 'sinal', `velocidade: clique ${i + 1} assentou por ${assentouClique.via}`);
    ciclo.push(JSON.parse(await lerVelocidade()));
  }
  conferir(
    ciclo[0].rotulo === '2×' && ciclo[0].taxa === 2,
    `velocidade: 1º clique cicla 1×→2× (rótulo "${ciclo[0].rotulo}", director ${ciclo[0].taxa})`
  );
  conferir(
    ciclo[1].rotulo === '4×' && ciclo[1].taxa === 4,
    `velocidade: 2º clique cicla 2×→4× (rótulo "${ciclo[1].rotulo}", director ${ciclo[1].taxa})`
  );
  conferir(
    ciclo[2].rotulo === '1×' && ciclo[2].taxa === 1,
    `velocidade: 3º clique fecha a volta e devolve 1× (rótulo "${ciclo[2].rotulo}", director ${ciclo[2].taxa})`
  );

  // ---- CAPÍTULOS: "próximo"/"anterior" e as setas fazem o mesmo -----
  // O observável é o RELÓGIO (`currentTime`), não o índice da legenda:
  // `skipChapter` salta entre TIQUES do roteiro (`rig.ticks`), que não
  // coincidem com a janela de exibição de cada legenda — medido: o
  // índice pode cair em "sem legenda" (-1) num tique válido, então não
  // é régua de "capítulo maior/menor". Reseta a t=100 antes de cada
  // metade para não herdar de onde a anterior parou.
  const relogio = () => sessao.js('window.__director.currentTime');
  await sessao.js('window.__director.seek(100)');
  await sessao.assentar();
  const antesDoProximo = await relogio();
  await sessao.js('window.__director.skipChapter(1)');
  const assentouProximo = await sessao.assentar();
  conferir(assentouProximo.via === 'sinal', `capítulo seguinte: assentou por ${assentouProximo.via}`);
  const depoisDoProximo = await relogio();
  conferir(
    depoisDoProximo > antesDoProximo,
    `"próximo capítulo" avança o relógio (${antesDoProximo} → ${depoisDoProximo})`
  );
  await sessao.js('window.__director.skipChapter(-1)');
  const assentouAnterior = await sessao.assentar();
  conferir(assentouAnterior.via === 'sinal', `capítulo anterior: assentou por ${assentouAnterior.via}`);
  const depoisDoAnterior = await relogio();
  conferir(
    depoisDoAnterior < depoisDoProximo,
    `"capítulo anterior" volta o relógio (${depoisDoProximo} → ${depoisDoAnterior})`
  );

  // as SETAS (`useAtalhos.ts`) são o caminho de teclado de verdade — sem
  // foco em nenhum controle, é a janela inteira quem escuta. Os cliques
  // de velocidade acima deixam o FOCO no botão (Chromium foca ao
  // clicar) — e a guarda do atalho ("dentro de um controle, as setas
  // não são dele") engoliria as setas se o foco não fosse solto antes.
  await sessao.js('document.activeElement && document.activeElement.blur()');
  await sessao.js('window.__director.seek(100)');
  await sessao.assentar();
  const antesDaSetaDireita = await relogio();
  await sessao.teclar('ArrowRight');
  const assentouSetaDireita = await sessao.assentar();
  conferir(assentouSetaDireita.via === 'sinal', `ArrowRight: assentou por ${assentouSetaDireita.via}`);
  const depoisDaSetaDireita = await relogio();
  conferir(
    depoisDaSetaDireita > antesDaSetaDireita,
    `ArrowRight avança o relógio (${antesDaSetaDireita} → ${depoisDaSetaDireita})`
  );
  await sessao.teclar('ArrowLeft');
  const assentouSetaEsquerda = await sessao.assentar();
  conferir(assentouSetaEsquerda.via === 'sinal', `ArrowLeft: assentou por ${assentouSetaEsquerda.via}`);
  const depoisDaSetaEsquerda = await relogio();
  conferir(
    depoisDaSetaEsquerda < depoisDaSetaDireita,
    `ArrowLeft volta o relógio (${depoisDaSetaDireita} → ${depoisDaSetaEsquerda})`
  );

  // ---- VER A GALÁXIA: salta para o Ato IV ---------------------------
  // O alvo é `revealTime` (director.ts, grep revealGalaxy) — lido do
  // app, nunca decorado aqui. O "antes" usa t=99.46 — já provado acima
  // nesta mesma corrida como a frase do buraco negro — em vez de um deslocamento
  // relativo a `revealTime`: os vãos sem legenda deste corte passam de
  // 12 s, e um deslocamento fixo caiu num vão na 1ª tentativa.
  await sessao.js('window.__director.seek(99.46)');
  await sessao.assentar();
  const antesDoReveal = await lerLegenda(sessao);
  const revealTime = await sessao.js('window.__director.revealTime');
  const { x: xReveal, y: yReveal } = JSON.parse(await sessao.js(`(() => {
    const b = document.querySelector('.reveal-btn').getBoundingClientRect();
    return JSON.stringify({ x: Math.round(b.left + b.width / 2), y: Math.round(b.top + b.height / 2) });
  })()`));
  await sessao.clicar(xReveal, yReveal);
  // "Ir à galáxia" solta o relógio (`d.play()` antes do `seek`) — pausa
  // de novo no primeiro tique possível, para o tempo não fugir de
  // `revealTime` enquanto a sessão assenta.
  await sessao.js('window.__director.togglePause()');
  const assentouReveal = await sessao.assentar();
  conferir(assentouReveal.via === 'sinal', `Ir à galáxia: assentou por ${assentouReveal.via}`);
  const tempoDepoisDoReveal = await sessao.js('window.__director.currentTime');
  conferir(
    tempoDepoisDoReveal >= revealTime && tempoDepoisDoReveal - revealTime < 1,
    `Ir à galáxia salta o relógio para o Ato IV `
      + `(t=${tempoDepoisDoReveal.toFixed(2)} contra revealTime=${revealTime.toFixed(2)})`
  );
  // `revealTime` em si é o "único trecho em que nada que dependa do
  // relógio está em quadro" (journey.ts) — de propósito, sem legenda, e o
  // vão muda com o corte: a frase velha tem de sair da tela ali (o `shot=1`
  // a mostra a pleno, como o movimento reduzido), e a que o salto abre se lê
  // na PRIMEIRA janela do roteiro depois dele (`JANELAS`), não a uma
  // distância fixa (3 s caem no vão desde o corte de 19/12).
  const legendaNoSalto = await lerLegenda(sessao);
  conferir(
    legendaNoSalto.title === '',
    `Ir à galáxia tira da tela a legenda de antes ("${antesDoReveal.title || '—'}" → "${legendaNoSalto.title || '—'}")`
  );
  const abre = JANELAS.find((j) => j.title && j.t > revealTime);
  await sessao.js(`window.__director.seek(${abre.t})`);
  await sessao.assentar();
  const legendaDepoisDoReveal = await lerLegenda(sessao);
  conferir(
    antesDoReveal.title !== '' && legendaDepoisDoReveal.title === abre.title && abre.title !== antesDoReveal.title,
    `e o capítulo muda ("${antesDoReveal.title || '—'}" → "${legendaDepoisDoReveal.title || '—'}"; t=${abre.t} pede "${abre.title}")`
  );
}

/**
 * A TELA FINAL DO GALÁCTICO, nas duas línguas. Os textos estão escritos aqui
 * de propósito, sem ler as tabelas do app: trocar a frase lá reprova aqui.
 *
 * O filme fecha com uma linha e um crédito PRÓPRIOS, sem aspas, desde o corte
 * de 18/12 (`5c5a2054`). `CITACAO` é o formato antigo (item 108), que o app
 * ainda sabe encenar (`citacao: true`) e nenhum filme usa: se ela voltar à
 * tela, volta com tudo o que se cobrava dela — aspas, atribuição, fonte e o
 * selo científico (`docs/reference/ASSETS.md`, "Fonte da frase de encerramento").
 */
const ENCERRAMENTO = {
  pt: {
    coda: 'de volta a casa',
    linha: 'O céu também conta onde estamos.',
    credito: 'Posições de catálogo e reconstrução da Via Láctea',
    botoes: ['Reviver a viagem', 'Ficar neste céu', 'Voo livre'],
  },
  en: {
    coda: 'back home',
    linha: 'The sky tells us where we are, too.',
    credito: 'Catalog positions and a reconstruction of the Milky Way',
    botoes: ['Watch it again', 'Stay in this sky', 'Free flight'],
  },
};
// só a 1ª linha e o fecho das aspas: a lista do roteiro pode crescer
const CITACAO = {
  abre: { pt: 'Olhe de novo esse ponto.', en: 'Look again at that dot.' },
  credito: '— Carl Sagan',
  fonte: 'Pale Blue Dot, 1994',
  rodape: {
    pt: 'estrelas nomeadas em posições reais · Via Láctea reconstruída a partir de dados científicos',
    en: 'named stars in real positions · Milky Way rebuilt from scientific data',
  },
};
const OPACIDADE_CHEIA = 0.95;

/**
 * O que está na tela final, peça por peça: o texto, a opacidade efetiva (a dela
 * vezes a de quem a contém), a caixa (do texto desenhado, ou do botão inteiro),
 * se algum contêiner a corta e se outra coisa a cobre.
 */
export const LER_ENCERRAMENTO = `(() => {
  const veu = document.querySelector('.veil-end');
  const limpo = (x) => (x || '').replace(/\\s+/g, ' ').trim();
  const proprio = (e) => [...e.childNodes].filter((n) => n.nodeType === 3);
  const ler = (papel, sel) => [...(veu?.querySelectorAll(sel) || [])].map((e) => {
    const botao = papel === 'botao';
    const nos = botao ? [e] : proprio(e);
    let caixas = [];
    if (botao) caixas = [e.getBoundingClientRect()];
    else for (const n of nos) { const g = document.createRange(); g.selectNodeContents(n); caixas.push(...g.getClientRects()); }
    const c = caixas.length ? {
      x0: Math.min(...caixas.map((b) => b.left)), y0: Math.min(...caixas.map((b) => b.top)),
      x1: Math.max(...caixas.map((b) => b.right)), y1: Math.max(...caixas.map((b) => b.bottom)),
    } : { x0: 0, y0: 0, x1: 0, y1: 0 };
    let op = 1; let cortada = e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflowX !== 'visible';
    for (let n = e; n; n = n.parentElement) {
      const s = getComputedStyle(n);
      if (s.visibility === 'hidden' || s.display === 'none') op = 0;
      op *= Number(s.opacity);
      const b = n.getBoundingClientRect();
      if (n !== document.documentElement && n !== document.body && (s.overflowX !== 'visible' || s.overflowY !== 'visible')
        && (c.x0 < b.left - 1 || c.x1 > b.right + 1 || c.y0 < b.top - 1 || c.y1 > b.bottom + 1)) cortada = true;
    }
    const dono = botao ? e : veu;
    const coberta = [0.02, 0.5, 0.98].some((f) => {
      const alvo = document.elementFromPoint(c.x0 + (c.x1 - c.x0) * f, (c.y0 + c.y1) / 2);
      return !alvo || !dono.contains(alvo);
    });
    return { papel, texto: limpo(nos.map((n) => n.textContent).join('')), op: Number(op.toFixed(3)), caixa: c, cortada, coberta };
  });
  return JSON.stringify({ largura: innerWidth, altura: innerHeight, pecas: [
    ...ler('coda', '.title-kicker'), ...ler('linha', '.encerramento-linha'),
    ...ler('credito', '.encerramento-credito'), ...ler('fonte', '.encerramento-fonte'),
    ...ler('rodape', '.title-sub.encerramento-rodape'), ...ler('botao', '.encerramento-botoes button'),
  ] });
})()`;

/** Os defeitos da tela final lida por `LER_ENCERRAMENTO` (vazio = inteira). */
export function julgarEncerramento({ largura, altura, pecas }, idioma) {
  const esperado = ENCERRAMENTO[idioma];
  const de = (papel) => pecas.filter((p) => p.papel === papel).map((p) => p.texto);
  const f = [];
  const cobrar = (papel, textos) => {
    const lidos = de(papel);
    if (JSON.stringify(lidos) !== JSON.stringify(textos)) {
      f.push(`${papel}: “${lidos.join(' | ') || '—'}”, e o esperado é “${textos.join(' | ') || '—'}”`);
    }
  };
  cobrar('coda', [esperado.coda]);
  cobrar('botao', esperado.botoes);
  const linhas = de('linha');
  const tudo = pecas.map((p) => p.texto).join(' ');
  const citacao = /[“”"]|Sagan|Pale Blue Dot/.test(tudo) || Object.values(CITACAO.abre).some((x) => tudo.includes(x));
  if (citacao) {
    if (!linhas[0]?.startsWith(`“${CITACAO.abre[idioma]}`)) f.push(`a citação não abre com “${CITACAO.abre[idioma]} (“${linhas[0] ?? '—'}”)`);
    if (!linhas.at(-1)?.endsWith('”')) f.push('a citação não fecha as aspas');
    if (linhas.some((l) => !l)) f.push('a citação tem linha vazia');
    cobrar('credito', [CITACAO.credito]);
    cobrar('fonte', [CITACAO.fonte]);
    cobrar('rodape', [CITACAO.rodape[idioma]]);
  } else {
    cobrar('linha', [esperado.linha]);
    cobrar('credito', [esperado.credito]);
  }
  for (const [i, p] of pecas.entries()) {
    const nome = `${p.papel} “${p.texto}”`;
    const { x0, y0, x1, y1 } = p.caixa;
    if (!(p.op >= OPACIDADE_CHEIA)) f.push(`${nome} não está à vista (opacidade ${p.op})`);
    if (!(x1 > x0 && y1 > y0)) f.push(`${nome} não ocupa lugar na tela`);
    if (x0 < -1 || y0 < -1 || x1 > largura + 1 || y1 > altura + 1) f.push(`${nome} sai da tela`);
    if (p.cortada) f.push(`${nome} está cortada`);
    if (p.coberta) f.push(`${nome} está coberta por outra coisa`);
    for (const q of pecas.slice(i + 1)) {
      if (Math.min(x1, q.caixa.x1) - Math.max(x0, q.caixa.x0) > 1 && Math.min(y1, q.caixa.y1) - Math.max(y0, q.caixa.y0) > 1) {
        f.push(`${nome} fica em cima de ${q.papel} “${q.texto}”`);
      }
    }
  }
  return f;
}

/** Solta os últimos 0,2 s do corte e cobra a tela final que ele abre. */
async function conferirEncerramento(sessao, largura, idioma) {
  // A MESMA RÉGUA DO MOVIMENTO: pergunta-se "CHEGOU?", não "passaram 3 s?".
  // Com o passo grampeado, o que falta são uns poucos quadros — cobrar que
  // eles caibam num teto curto de parede é cobrar taxa de quadros da máquina.
  await saltar(sessao, 201.8);
  await sessao.js('window.__director.togglePause()');
  const chegouEm = await esperarPor(sessao, "window.__director.captura.fase === 'end'", TETO_DO_MOVIMENTO_MS);
  const onde = `${largura}px · ${idioma.toUpperCase()}`;
  conferir(
    chegouEm !== null,
    `${onde} · a viagem alcança a tela final` + (chegouEm === null ? '' : ` (em ${(chegouEm / 1000).toFixed(2)} s)`)
  );
  // o véu sobe em 3 s (1,4 de espera e 1,6 de fade); quem não chegar reprova na leitura
  await esperarPor(sessao, `JSON.parse(${LER_ENCERRAMENTO}).pecas.every((p) => p.op >= ${OPACIDADE_CHEIA})`, 8000);
  const lida = JSON.parse(await sessao.js(LER_ENCERRAMENTO));
  const f = julgarEncerramento(lida, idioma);
  const texto = (papel) => lida.pecas.filter((p) => p.papel === papel).map((p) => p.texto).join(' ') || '—';
  conferir(
    f.length === 0,
    `${onde} · tela final inteira e à vista: “${texto('linha')}”, crédito “${texto('credito')}”, `
      + `${lida.pecas.filter((p) => p.papel === 'botao').length} botões${f.length ? ` — ${f.join('; ')}` : ''}`
  );
}

async function julgarLargura(sessao, largura, altura, captura) {
  const frames = [];
  {
    await sessao.send('Emulation.setDeviceMetricsOverride', {
      width: largura,
      height: altura,
      deviceScaleFactor: 1,
      mobile: false,
    });

    const introAssentou = await sessao.ir(comLang('q=cinema&shot=1'));
    conferir(introAssentou.via === 'sinal', `${largura}px · abertura assentou por ${introAssentou.via}`);
    // LOTE 8: as duas frases são dois `.title-sub` (a segunda menor); junta os dois
    const intro = normalizar(await sessao.js("[...document.querySelectorAll('.veil-intro .title-sub')].map((e) => e.textContent).join(' ')"));
    conferir(
      intro.includes('do Sol às supergigantes de Órion, ao coração da galáxia — e de volta'),
      `${largura}px · primeira frase da abertura preservada`
    );
    conferir(
      intro.includes('328.749 estrelas de catálogo · Via Láctea volumétrica reconstruída em tempo real'),
      `${largura}px · promessa técnica da abertura está completa`
    );
    if (captura) frames.push({ png: await capturar(sessao), rotulo: `ABERTURA · ${largura}px` });

    const viagemAssentou = await sessao.ir(comLang('q=cinema&shot=1&t=33'));
    conferir(viagemAssentou.via === 'sinal', `${largura}px · viagem assentou por ${viagemAssentou.via}`);

    // A SENTINELA DA 2ª LARGURA (F5c do item 113, 30/08): a varredura
    // COMPLETA roda na primeira largura, onde texto e corte são o juízo.
    // Na segunda, o único veredito NOVO é "dentro da tela" — e quem
    // estoura borda é COMPRIMENTO. As top-8 legendas mais compridas são
    // escolhidas por contagem de caracteres EM EXECUÇÃO: um texto novo
    // comprido entra sozinho na sentinela, sem ninguém lembrar de
    // listá-lo. Abertura e tela final continuam conferidas nas duas
    // larguras (acima e abaixo deste laço).
    const janelas = captura === 'todas'
      ? JANELAS
      : JANELAS
          .filter((j) => j.title)
          .sort((a, b) => (b.title.length + b.sub.length) - (a.title.length + a.sub.length))
          .slice(0, 8)
          .sort((a, b) => a.t - b.t);
    if (captura !== 'todas') {
      conferir(
        janelas.length === 8,
        `${largura}px · SENTINELA: as ${janelas.length} legendas mais compridas do corte`
          + ` — ${janelas.map((j) => j.title).join(' · ')}`
      );
    }
    for (const janela of janelas) await conferirLegenda(sessao, largura, janela);

    if (captura) {
      const vistas = captura === 'todas' ? [
        [39.9, 'SIRIUS · 39 s'],
        [57.5, 'ANTARES · 57 s'],
        [67.7, 'SAGITÁRIO · 67 s'],
        [76.92, 'SCUTUM · 76 s'],
        [99.46, 'SAGITTARIUS A✱ · 99 s'],
        [141, 'PERFIL · 141 s'],
        [155, 'FACE-ON · 155 s'],
        [159.34, 'Você está aqui · 159 s'],
        [193.03, 'A LUA · 193 s'],
      ] : [
        [99.46, `SAGITTARIUS A✱ · ${largura}px`],
        [193.03, `A LUA · ${largura}px`],
      ];
      for (const [t, rotulo] of vistas) {
        await saltar(sessao, t);
        frames.push({ png: await capturar(sessao), rotulo });
      }

      if (captura === 'todas') {
        // o piso do movimento vem do APP (ver `QUADROS_DE_PISO`); se a
        // porta sumir, reprova aqui em vez de medir com `NaN`
        const grampo = await sessao.js('window.__director.grampoDoPasso');
        conferir(
          typeof grampo === 'number' && grampo > 0,
          `${largura}px · o app publica o grampo do passo (${grampo} s)`
        );
        for (const [nome, t, legenda] of [
          ['Sirius', 39.9, 'Sírius, a 8,6 anos-luz de casa.'],
          ['lançamento', 64.2, 'Aquele brilho é o coração da galáxia.'],
          ['mergulho', 67.7, 'A poeira esconde o centro da Via Láctea.'],
          ['Sagittarius A*', 99.46, 'Estrelas giram em volta de um buraco negro.'],
          ['face-on', 154.1, 'A Via Láctea'],
          ['galáxia final', 159.34, 'O Sol fica a 26 mil anos-luz do centro.'],
          ['a Lua', 193.03, 'Aqui, o céu volta a ser familiar.'],
        ]) await conferirMovimento(sessao, nome, t, legenda, grampo);
      }
    }

    await conferirEncerramento(sessao, largura, IDIOMA_DA_CORRIDA);
    if (captura === 'compacta') {
      frames.push({ png: await capturar(sessao), rotulo: `TELA FINAL · ${largura}px` });
    }
    // a outra língua, por recarga: o texto é outro e a largura das linhas também
    const outra = IDIOMA_DA_CORRIDA === 'pt' ? 'en' : 'pt';
    await sessao.ir(`lang=${outra === 'pt' ? 'pt-BR' : 'en'}&q=cinema&shot=1&t=201`);
    await conferirEncerramento(sessao, largura, outra);
    return frames;
  }
}

/**
 * A CAPA NÃO APAGA COM O TEMPO (22/11, rodada de destravar, item xvii).
 * Todo `ir()` da abertura acima leva `shot=1`, que congela o relógio: o
 * Sol da capa nunca chegava à 1ª ejeção de massa (~8,7 s de Sol), e foi
 * ela que apagou a cena de vez na regressão de `8a054fbe` (o `resetState`
 * da CME deixava a profundidade invertida limpando em 1; consertado em
 * `c88ecf0a`). Aqui a cena abre SEM `shot`, o HUD sai por CSS (a mesma
 * regra do `SO_A_CENA` do `estabilidade-temporal`) e o quadro é medido
 * duas vezes: com 2 s de relógio e quando ele passa de 40 s.
 *
 * SÃO DUAS CENAS DESDE 28/12 (`CENAS_DA_CAPA`), com os mesmos pisos. A capa
 * abre no 1º quadro do filme padrão, que em 18/12 (`5c5a2054`) deixou o Sol
 * e foi para as Três Marias: ali não há Sol nem ejeção, e a cobrança é pelo
 * relógio da capa (`cartazS`) com o trio à vista. A ejeção que apagava a
 * cena continua cobrada onde o Sol é grande e há estrelas em volta: o corpo
 * do Sol no Atlas (a capa de `?filme=solar` tem o Sol de fora a fora, sem
 * estrela para contar).
 *
 * AS DUAS MEDIDAS (`medirQuadroDaCapa`), no quadro sem HUD:
 *  - `luz`: a média de (R+G+B)/3 do quadro, 0..255;
 *  - `estrelas`: os máximos locais (3×3) com pelo menos `PISO_DA_ESTRELA`
 *    e `CONTRASTE_DA_ESTRELA` acima do mais claro do anel a 3 px, fora do
 *    disco do Sol e da coroa (`FATOR_DA_COROA` × o raio projetado).
 * MEDIDO em 22/11, a 1200×900, q=cinema, pt-BR, D3D11 (início → fim):
 *  - com o conserto (c88ecf0a): luz 89,2 → 88,5; estrelas 96 → 138;
 *  - sem ele (92740eaa): luz 89,2 → 9,0 (só a poeira); estrelas 96 → 0.
 * O piso de metade (`FRACAO_QUE_FICA`) fica a 5× do escuro e a 2× do aceso.
 */
export const PISO_DA_ESTRELA = 30;
export const CONTRASTE_DA_ESTRELA = 15;
export const FATOR_DA_COROA = 1.15;
/** o relógio da cena (s) que a medida final espera, e o teto da espera */
export const RELOGIO_DA_CAPA_S = 40;
const TETO_DA_ESPERA_DA_CAPA_MS = 75000;
/** a cena do Sol só cobra com ele grande na tela (o disco, em px de CSS) */
export const SOL_GRANDE_PX = 100;
/** a capa só cobra com as Três Marias desenhadas: um pico a até tantos px de onde cada uma se projeta */
const RAIO_DA_PROCURA_PX = 4;
/** a fração da luz e das estrelas do início que o quadro final tem de manter */
export const FRACAO_QUE_FICA = 0.5;
/** o mínimo de estrelas no quadro inicial: abaixo disso a medida não diz nada */
export const ESTRELAS_NO_INICIO = 20;

/** Mede um quadro cru (`data` com `canais` por pixel); `sol` = { x, y, raioPx } ou null. */
export function medirQuadroDaCapa(data, largura, altura, canais, sol) {
  const L = new Float32Array(largura * altura);
  let soma = 0;
  for (let p = 0, i = 0; p < L.length; p++, i += canais) {
    L[p] = (data[i] + data[i + 1] + data[i + 2]) / 3;
    soma += L[p];
  }
  const fora = sol ? sol.raioPx * FATOR_DA_COROA : 0;
  const R = 3;
  const anel = [[-R, -R], [0, -R], [R, -R], [-R, 0], [R, 0], [-R, R], [0, R], [R, R]];
  let estrelas = 0;
  for (let y = R; y < altura - R; y++) {
    for (let x = R; x < largura - R; x++) {
      const p = y * largura + x;
      const v = L[p];
      if (v < PISO_DA_ESTRELA) continue;
      if (sol && Math.hypot(x - sol.x, y - sol.y) < fora) continue;
      let pico = true;
      for (let dy = -1; dy <= 1 && pico; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const q = p + dy * largura + dx;
          // empate: fica só o primeiro na ordem de leitura
          if (q !== p && (L[q] > v || (L[q] === v && q < p))) { pico = false; break; }
        }
      }
      if (!pico) continue;
      let fundo = 0;
      for (const [dx, dy] of anel) fundo = Math.max(fundo, L[p + dy * largura + dx]);
      if (v - fundo >= CONTRASTE_DA_ESTRELA) estrelas++;
    }
  }
  return { luz: soma / L.length, estrelas };
}

/** Quantos dos `pontos` ({ x, y } em px) têm um pico de estrela onde se projetam. */
export function contarNoLugar(data, largura, altura, canais, pontos) {
  const R = RAIO_DA_PROCURA_PX;
  return pontos.filter((ponto) => {
    const [px, py] = [Math.round(ponto.x), Math.round(ponto.y)];
    for (let y = Math.max(0, py - R); y <= Math.min(altura - 1, py + R); y++) {
      for (let x = Math.max(0, px - R); x <= Math.min(largura - 1, px + R); x++) {
        const i = (y * largura + x) * canais;
        if ((data[i] + data[i + 1] + data[i + 2]) / 3 >= PISO_DA_ESTRELA) return true;
      }
    }
    return false;
  }).length;
}

/**
 * O VEREDITO, puro: `inicio` e `fim` = { luz, estrelas, relogio, solPx, trio }.
 * Devolve as falhas (vazio = a cena ficou acesa). Relógio parado ou a cena
 * errada (Sol pequeno em 'sol', trio incompleto em 'capa') reprovam: sem
 * eles a cobrança passaria sem ter olhado.
 */
export function julgarCapaAcesa({ inicio, fim, cena = 'sol' }) {
  const f = [];
  if (!(fim.relogio >= RELOGIO_DA_CAPA_S && fim.relogio > inicio.relogio)) {
    f.push(`o relógio ${cena === 'sol' ? 'do Sol' : 'da capa'} não andou até ${RELOGIO_DA_CAPA_S} s (${inicio.relogio} → ${fim.relogio})`);
  }
  if (cena === 'capa' && !(inicio.trio === 3 && fim.trio === 3)) {
    f.push(`as Três Marias não estão à vista (${inicio.trio} → ${fim.trio} de 3)`);
  }
  if (cena === 'sol' && !(Math.min(inicio.solPx, fim.solPx) >= SOL_GRANDE_PX)) {
    f.push(`o Sol não está grande na tela (${inicio.solPx} → ${fim.solPx} px, piso ${SOL_GRANDE_PX})`);
  }
  if (!(inicio.estrelas >= ESTRELAS_NO_INICIO)) {
    f.push(`o quadro inicial não tem estrelas para comparar (${inicio.estrelas}, piso ${ESTRELAS_NO_INICIO})`);
  }
  if (!(fim.luz >= FRACAO_QUE_FICA * inicio.luz)) {
    f.push(`a luz do quadro caiu de ${inicio.luz.toFixed(1)} para ${fim.luz.toFixed(1)} (piso ${FRACAO_QUE_FICA} do início)`);
  }
  if (!(fim.estrelas >= FRACAO_QUE_FICA * inicio.estrelas)) {
    f.push(`as estrelas caíram de ${inicio.estrelas} para ${fim.estrelas} (piso ${FRACAO_QUE_FICA} do início)`);
  }
  return f;
}

const CENAS_DA_CAPA = {
  capa: { relogio: 'window.__director.cartazS', nome: 'capa sem shot' },
  sol: {
    relogio: 'window.__director.sun.ctx.elapsed',
    nome: 'o Sol de perto, sem shot,',
    // pela capa, e não por `?foco=sol`: com o Sol vivo o Atlas não assenta e `ir` estouraria o teto
    noAtlas: "window.__director.focarNoCorpo('sun', 'corpo')",
  },
};

const lerCenaDaCapa = (relogio) => `(() => {
  const d = window.__director; const cam = d.engine.camera; const c = d.sun && d.sun.ctx;
  const E = window.__estrelasDoFilme.ESTRELAS_DO_FILME;
  const naTela = (p) => { const v = p.clone().project(cam); return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight }; };
  const w = d.sun.group.getWorldPosition(new cam.position.constructor());
  const dist = w.distanceTo(cam.position);
  const solPx = 2 * Math.atan(d.solRaioPc / dist) * innerHeight / (2 * Math.tan(cam.fov * Math.PI / 360));
  return JSON.stringify({ relogio: ${relogio}, cme: c ? c.cmeCount : null, fase: d.phase, solPx, ...naTela(w),
    trio: ['Alnitak', 'Alnilam', 'Mintaka'].map((n) => naTela(E[n])) });
})()`;

async function medirCapa(sessao, relogio) {
  const lida = JSON.parse(await sessao.js(lerCenaDaCapa(relogio)));
  const { data, info } = await sharp(await capturar(sessao)).raw().toBuffer({ resolveWithObject: true });
  const m = medirQuadroDaCapa(data, info.width, info.height, info.channels, { x: lida.x, y: lida.y, raioPx: lida.solPx / 2 });
  return {
    ...m, relogio: +Number(lida.relogio).toFixed(2), solPx: +lida.solPx.toFixed(1), cme: lida.cme, fase: lida.fase,
    trio: contarNoLugar(data, info.width, info.height, info.channels, lida.trio),
  };
}

/** A cobrança no navegador, numa das `CENAS_DA_CAPA`: sem `shot`, 40 s do relógio dela, as duas medidas. */
export async function conferirCapaAcesa(sessao, cena) {
  const { relogio, nome, noAtlas } = CENAS_DA_CAPA[cena];
  await sessao.send('Emulation.setDeviceMetricsOverride', { width: 1200, height: 900, deviceScaleFactor: 1, mobile: false });
  await sessao.ir(comLang('q=cinema'));
  if (noAtlas) {
    await sessao.js('window.__director.entrarNoAtlas()');
    await esperarPor(sessao, "window.__director.phase === 'atlas'", 10000);
    await sessao.js(noAtlas);
  }
  await sessao.js("(() => { const s = document.createElement('style');"
    + " s.textContent = '.hud-root > *:not(.scene-canvas){display:none !important}';"
    + ' document.head.appendChild(s); return true; })()');
  // onde estão as Três Marias: o módulo do app, como a curva do `atlas-smoke`
  await sessao.js("void import('/src/three/cinematic/filmes/estelar/estrelas.ts').then((m) => { window.__estrelasDoFilme = m; })");
  await esperarPor(sessao, '!!window.__estrelasDoFilme', 10000);
  // o pronto chega antes do 1º quadro da cena (o relógio ainda em 0 e o
  // quadro preto): a medida inicial espera 2 s de cena desenhada
  await esperarPor(sessao, `(${relogio} >= 2)`, TETO_DA_ESPERA_DA_CAPA_MS);
  const inicio = await medirCapa(sessao, relogio);
  await esperarPor(sessao, `(${relogio} >= ${RELOGIO_DA_CAPA_S + 0.5})`, TETO_DA_ESPERA_DA_CAPA_MS);
  const fim = await medirCapa(sessao, relogio);
  const f = julgarCapaAcesa({ inicio, fim, cena });
  const leitura = (m) => `relógio ${m.relogio} s · Sol ${m.solPx} px · trio ${m.trio} · luz ${m.luz.toFixed(1)} · ${m.estrelas} estrelas · CME ${m.cme} · fase ${m.fase}`;
  conferir(f.length === 0, `${nome} depois de ${RELOGIO_DA_CAPA_S} s: a cena não apagou`
    + ` — início: ${leitura(inicio)}; fim: ${leitura(fim)}${f.length ? ` — ${f.join('; ')}` : ''}`);
  return { inicio, fim, falhas: f };
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  // A FOLGA ANTES DE ABRIR (22/11): no D3D11 o processo de GPU chega a ~10,4 GB
  // neste juiz (as duas larguras num documento só, como o visitante assiste);
  // sem folga no limite do Windows ele engasga e o juiz caía calado no prazo.
  const PISO_DA_FOLGA_GB = 14;
  const folga = julgarFolgaDoLimite(folgaDoLimiteGb(), PISO_DA_FOLGA_GB);
  console.log(folga.texto);
  if (!folga.ok) {
    console.log('FALHA ' + folga.texto);
    process.exit(1);
  }

  // UMA sessão de Chrome para as duas larguras (F5c): a segunda largura é
  // override de métricas, e a abertura dela continua provada por recarga —
  // o `ir()` de cada largura boota o documento já no tamanho novo.
  const sessao = await abrirSessao({ janela: '1200x900', app: APP, prefixo: 'filme' });
  try {
    await conferirControles(sessao);
    for (const cena of Object.keys(CENAS_DA_CAPA)) await conferirCapaAcesa(sessao, cena);
    const frames = await julgarLargura(sessao, 1200, 900, 'todas');
    frames.push(...await julgarLargura(sessao, 820, 900, 'compacta'));
    await salvarFolha(frames);
    if (falhas.length === 0) conferir(true, 'gate completo (0 falhas)');
    process.stdout.write(`\nFolha de contato: ${SAIDA}\n`);
  } catch (erro) {
    falhas.push(erro instanceof Error ? erro.message : String(erro));
    process.stderr.write(`\nFALHA INESPERADA: ${falhas.at(-1)}\n`);
  } finally {
    sessao.fechar();
  }

  if (falhas.length) {
    process.stderr.write(`\n${falhas.length} falha(s) no gate do filme.\n`);
    process.exitCode = 1;
  } else {
    process.stdout.write('\nFILME OK — texto, cortes, duas larguras e movimento conferidos.\n');
  }
}
