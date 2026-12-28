// Serve: dono — um lugar por nome: quem colide some, o clique só acha quem está escrito na tela, e o lado da vaga viaja com o objeto
// ============================================================
// UMA LISTA SÓ — o desenho dos rótulos e o alvo do clique (pendência 30,
// fechada em 2026-08-14; sintoma: o defeito 1 do commit `51d7777`,
// "o rótulo do Sol diz FOBOS").
//
// Quem DESENHA joga fora quase tudo na vista de abertura do Atlas: os
// dez corpos e as 21 luas projetam a menos de 1% de tela uns dos outros
// e só o vencedor de cada colisão fica. Quem RECEBIA o clique lia a
// lista inteira, inclusive o que nunca foi desenhado — e no ponto exato
// onde está escrito "SOL" o rótulo invisível de Fobos ficava mais perto
// do ponteiro.
//
// AS COORDENADAS DESTE TESTE FORAM MEDIDAS, não inventadas: são as que
// a última projeção do director devolveu em `?atlas=1`, 1200×1200, na
// época (hoje o caminho de console é `__director.rotulos.alvos` —
// corte 7 da onda da arquitetura; Sol em 0,5000/0,4575; Marte, Fobos e
// Deimos empilhados em
// 0,5033/0,4525). O teste prova as duas metades: que a armadilha é real
// (o rótulo mais PERTO é o de Fobos) e que a marca a desarma (o mais
// perto entre os DESENHADOS está de fato escrito na tela).
//
// EM 22/08 (item 73) o desenho ganhou SETE lugares por nome — a âncora
// e três de cada lado — e TRÊS pesos visuais. EM 24/08 (item 82) os
// sete lugares MORRERAM: o dono viu a teia de traços que eles desenham
// (*"fica uma confusao na tela"*) e a lei virou a dos atlas de
// referência — um lugar por nome, e quem não cabe SOME. As duas metades
// acima continuam valendo palavra por palavra: o que muda é que agora
// some MAIS gente, e a marca é ainda mais necessária.
//
// O runner da casa é `node`: o canvas 2D é um duplo mínimo — o que se
// julga aqui é a decisão de colisão, que é aritmética, não pintura.
// ============================================================
import { describe, expect, it } from 'vitest';
import type { StarLabel } from '../three/world/labels';
import type { RotuloComVaga } from '../three/world/rotulos3d';

// O DUPLO DA JANELA. `location.search` entrou junto com a cadeia de
// import que chega em `shaders/common.ts` (ele lê uma porta de URL na
// carga do módulo): sem ela o arquivo INTEIRO deixava de coletar, e a
// suíte acusava zero teste em vez de um teste vermelho.
(globalThis as { window?: unknown }).window = {
  devicePixelRatio: 1,
  location: { search: '' },
  // o relógio do acento entra e sai da lista de `movimentoDaGaveta.ts`,
  // que pendura nela os ouvintes da preferência e do resize
  addEventListener: () => {},
  removeEventListener: () => {},
};

/**
 * O DUPLO DO RELÓGIO DO ACENTO — o acento da seleção mede o tempo numa
 * animação SEM ALVO (`relogio`, movimentoDaGaveta.ts), a mesma lista que
 * "reduzir movimento" e o resize assentam. O runner da casa é `node` e
 * não tem WAAPI: este duplo entrega as quatro coisas que `LabelCanvas`
 * lê dela — `currentTime`, `playState`, `cancel()` e `finished` — e
 * nada mais. Ele fica PARADO em 0 ms, que é o pico do acento: o quadro
 * seguinte à troca de alvo, que é o que estes testes julgam. `finish()`
 * é o que `assentarTudo` faria ao ligar a preferência no meio.
 */
class RelogioFalso {
  currentTime: number | null = 0;
  playState = 'running';
  private acabar: () => void = () => {};
  finished = new Promise<void>((resolve) => {
    this.acabar = resolve;
  });
  constructor() {
    relogioEmCurso.atual = this;
  }
  play(): void {}
  cancel(): void {
    this.playState = 'idle';
    this.acabar();
  }
  finish(): void {
    this.playState = 'finished';
    this.acabar();
  }
}
/** o último relógio que o desenho pediu — por onde o teste liga a
 *  preferência no meio dos 200 ms (uma caixa, e não uma variável solta:
 *  o construtor guarda a si mesmo, e o linter da casa não deixa `this`
 *  virar identificador) */
const relogioEmCurso: { atual: RelogioFalso | null } = { atual: null };
(globalThis as { Animation?: unknown }).Animation = RelogioFalso;
(globalThis as { KeyframeEffect?: unknown }).KeyframeEffect = class {};
(globalThis as { document?: unknown }).document = { timeline: {} };

const {
  LabelCanvas,
  PESOS_DO_ROTULO,
  pesoVisual,
  QuadtreeDeRotulos,
  JULGAMENTOS_POR_QUADRO,
  VALORES_POR_NO,
  PROFUNDIDADE_MAXIMA,
  acentoDaSelecao,
  DURACAO_DO_ACENTO_MS,
} = await import('./LabelCanvas');
const { RampasDeRotulo, RAMPA_DO_DETALHE_S } = await import('../three/world/labels');

/** o que o desenho escreveu: texto e onde ele pousou */
interface Pintada {
  texto: string;
  x: number;
  y: number;
  /** o alfa VIGENTE no instante da pintura (item 125, F2 · A8) */
  alfa: number;
}

/** contexto 2D de mentira: mede texto por caractere e ANOTA o que pinta. */
function contextoFalso() {
  const nada = () => {};
  const pintadas: Pintada[] = [];
  /** os anéis pintados: onde, de que tamanho, com que tinta */
  const aneis: {
    x: number;
    y: number;
    r: number;
    alfa: number;
    cor: string;
    largura: number;
  }[] = [];
  /** quantas vezes o desenho PREENCHEU um miolo (na F5, nenhuma) */
  const preenchimentos = { conta: 0 };
  /** as pontas de traço pedidas ao contexto (na F5, nenhuma) */
  const riscos: { x: number; y: number }[] = [];
  const contornadas: string[] = [];
  /** quantas vezes `measureText` foi chamado de verdade */
  const medicoes = { conta: 0 };
  const ctx = {
    pintadas,
    aneis,
    riscos,
    contornadas,
    preenchimentos,
    medicoes,
    measureText: (t: string) => {
      medicoes.conta++;
      return { width: t.length * 7 };
    },
    setTransform: nada,
    clearRect: () => {
      pintadas.splice(0, pintadas.length);
      aneis.splice(0, aneis.length);
      riscos.splice(0, riscos.length);
    },
    beginPath: nada,
    moveTo: nada,
    // O RISCO DE 10 px (morto na F5 · T12) — anotado para que a sua
    // volta reprove um veredito, e não passe calada.
    lineTo: (x: number, y: number) => {
      riscos.push({ x, y });
    },
    // a tinta e a largura só se conhecem no `stroke`, que é depois do
    // `arc` — é lá que o anel do quadro fecha
    stroke: () => {
      const ultimo = aneis[aneis.length - 1];
      if (!ultimo || ultimo.cor !== '') return;
      ultimo.cor = ctx.strokeStyle;
      ultimo.largura = ctx.lineWidth;
    },
    // O ANEL DO ÍCONE (item 89; a forma do Eyes na F5) — anotado, porque
    // desde a F5 ele tem dois tamanhos, alfa próprio e cor por classe, e
    // isso é lei que se mede.
    arc: (x: number, y: number, r: number) =>
      aneis.push({ x, y, r, alfa: ctx.globalAlpha, cor: '', largura: 0 }),
    fill: () => {
      preenchimentos.conta++;
    },
    // o recorte do contorno apaga tinta, não escreve: fora da lista
    fillText: (texto: string, x: number, y: number) => {
      if (ctx.globalCompositeOperation === 'source-over')
        pintadas.push({ texto, x, y, alfa: ctx.globalAlpha });
    },
    strokeText: (texto: string) => contornadas.push(texto),
    font: '',
    fillStyle: '',
    strokeStyle: '',
    textAlign: '',
    textBaseline: '',
    lineCap: '',
    lineWidth: 0,
    shadowColor: '',
    shadowBlur: 0,
    globalAlpha: 1,
    globalCompositeOperation: 'source-over',
  };
  return ctx;
}

function canvasFalso(largura = 1200, altura = largura) {
  const ctx = contextoFalso();
  return {
    clientWidth: largura,
    clientHeight: altura,
    width: 0,
    height: 0,
    getContext: () => ctx,
  } as unknown as HTMLCanvasElement;
}

/** um canvas de rótulos com o contexto de mentira à mão */
function bancada(largura = 1200, altura = largura) {
  const canvas = canvasFalso(largura, altura);
  const ctx = (canvas as unknown as { getContext: () => ReturnType<typeof contextoFalso> })
    .getContext();
  return { canvas, ctx, rotulos: new LabelCanvas(canvas) };
}

function rotulo(
  key: string,
  name: string,
  x: number,
  y: number,
  prioridade?: number
): RotuloComVaga {
  return { name, spect: '', detalhe: 'corpo', distPc: 0, x, y, opacity: 0.95, key, prioridade };
}

/**
 * A vista de abertura MEDIDA: o Sol, os planetas e as luas de Marte.
 *
 * OS PESOS SÃO OS DA CASA (item 125, F3): Sol 100, planeta 50, lua 25.
 * Até 01/09 a lista vinha sem eles e a disputa era por ORDEM DE CHEGADA;
 * hoje ela é pareada e o peso é o primeiro critério, então uma cena de
 * teste sem peso mede outra coisa (o desempate alfabético).
 */
function aberturaDoAtlas(): StarLabel[] {
  return [
    rotulo('corpo:sun', 'Sol', 0.5, 0.4575, 100),
    rotulo('corpo:mercury', 'Mercúrio', 0.5028, 0.4567, 50),
    rotulo('corpo:venus', 'Vênus', 0.5022, 0.455, 50),
    rotulo('corpo:earth', 'Terra', 0.4973, 0.461, 50),
    rotulo('corpo:mars', 'Marte', 0.5033, 0.4525, 50),
    rotulo('corpo:neptune', 'Netuno', 0.3326, 0.4031, 50),
    rotulo('corpo:moon', 'Lua', 0.4973, 0.4611, 25),
    rotulo('corpo:phobos', 'Fobos', 0.5033, 0.4525, 25),
    rotulo('corpo:deimos', 'Deimos', 0.5033, 0.4525, 25),
  ];
}

/** a lei do hit-test do Director: o mais perto dentro de ~6% da tela */
const RAIO2_DO_CLIQUE = 0.0035;
function maisPerto(labels: readonly StarLabel[], x: number, y: number): StarLabel | null {
  let best: StarLabel | null = null;
  let bestD = RAIO2_DO_CLIQUE;
  for (const l of labels) {
    const dx = l.x - x;
    const dy = l.y - y;
    const d = dx * dx + dy * dy;
    if (d < bestD) {
      bestD = d;
      best = l;
    }
  }
  return best;
}

/**
 * A ABERTURA CHEIA — o que a projeção realmente entrega: os dez corpos
 * MAIS as 21 luas, empilhadas sobre os planetas delas. É esta lista que
 * torna a disputa real: catorze lugares por âncora não bastam para 31
 * nomes no mesmo punhado de pixels, e alguém continua ficando de fora.
 */
function aberturaCheia(): StarLabel[] {
  const base = aberturaDoAtlas();
  // as luas espalhadas por um DÉCIMO de pixel: o desenho continua as
  // vendo empilhadas (a caixa tem 24 px), e o hit-test passa a
  // distingui-las — que é o que a armadilha da pendência 30 precisa
  for (let i = 0; i < 22; i++) {
    base.push(rotulo(`corpo:lua${i}`, `Lua ${i}`, 0.5033 + i * 2e-5, 0.4525, 6));
  }
  return base;
}

describe('o clique bate com o nome escrito na tela', () => {
  it('o desenho MARCA quem sobreviveu — no aglomerado fica quem PESA mais', () => {
    const labels = aberturaDoAtlas();
    new LabelCanvas(canvasFalso()).draw(labels);
    // A LEI DO ITEM 82: um lugar por nome, e colidiu — some. Quem decide
    // (desde o item 125, F3) é a comparação PAREADA do Eyes: peso, depois
    // profundidade, depois alfabética. O Sol pesa 100 e fica; os quatro
    // rochosos e as três luas caem DENTRO da caixa dele e somem; Netuno,
    // longe do nó, fica.
    const desenhados = labels.filter((l) => l.desenhado).map((l) => l.key);
    expect(desenhados).toContain('corpo:sun');
    expect(desenhados).toContain('corpo:neptune');
    // e o que morreu morreu por ESTAR EM CIMA: cada perdedor projeta a
    // menos de 8 px do Sol, que é menos que a altura da caixa
    for (const l of labels) {
      if (l.desenhado) continue;
      const sol = labels[0];
      const dx = (l.x - sol.x) * 1200;
      const dy = (l.y - sol.y) * 1200;
      expect(Math.hypot(dx, dy), l.key).toBeLessThan(24);
    }
  });

  it('A ARMADILHA É REAL: sem a marca, o clique acha um invisível', () => {
    // com a abertura CHEIA (os dez mais as 21 luas) a disputa volta a
    // ter perdedores, e é sobre eles que a pendência 30 fala
    const labels = aberturaCheia();
    const canvas = new LabelCanvas(canvasFalso());
    // DOIS QUADROS, e a razão é o RODÍZIO (item 125, F3 · P7): o
    // `LabelQuadtree` julga 20 nomes por quadro, e são 31 aqui. Quem não
    // foi julgado mantém o veredito anterior — que num canvas recém-nascido
    // é "ainda não perdeu". A volta inteira leva dois quadros; a rampa de
    // 750 ms é que absorve essa latência na tela.
    canvas.draw(labels);
    canvas.draw(labels);
    const perdedores = labels.filter((l) => l.desenhado === false);
    expect(perdedores.length).toBeGreaterThan(0);
    // o ponteiro em cima do ÚLTIMO da fila — quem perdeu a vaga; lendo
    // a lista INTEIRA, o mais perto é justamente ele
    const ultimo = labels.at(-1)!;
    const cru = maisPerto(labels, ultimo.x, ultimo.y)!;
    expect(cru.desenhado).toBe(false);
  });

  it('com a marca, o clique nunca acha um INVISÍVEL', () => {
    const labels = aberturaCheia();
    const canvas = new LabelCanvas(canvasFalso());
    canvas.draw(labels); // a volta do rodízio, como acima
    canvas.draw(labels);
    const alvos = labels.filter((l) => l.desenhado !== false);
    const ultimo = labels.at(-1)!;
    const achado = maisPerto(alvos, ultimo.x, ultimo.y)!;
    // a promessa da pendência 30, palavra por palavra: o que o clique
    // acha É o que está escrito na tela
    expect(achado.desenhado).toBe(true);
  });

  it('NINGUÉM sai do desenho sem resposta — e a resposta vai no objeto do Director', () => {
    // Esta promessa era medida em `cinematic/atlasRig.test.ts` lendo o
    // TEXTO do laço deste arquivo (que `label.desenhado = false` viesse
    // antes do primeiro `continue`). Em 24/08 ela passou a ser medida
    // pelo comportamento: o que importa é que nenhum rótulo volte com a
    // marca `undefined`, porque o clique só descarta o `false` explícito
    // — um `undefined` faria o "SOL" escrito na tela valer Fobos.
    const labels = [
      rotulo('corpo:sun', 'Sol', 0.5, 0.4575, 100),
      // este some por ser quase transparente (a lua colada no pai)
      { ...rotulo('corpo:moon', 'Lua', 0.2, 0.3, 25), opacity: 0.01 },
      // este some porque a régua de aparição já o cedeu (F2 · A5)
      { ...rotulo('star:kdra', 'κ Dra', 0.8, 0.7, 5), causaDoSumico: 'tamanho' as const },
      // e este some por colidir com o Sol, que pesa mais
      rotulo('corpo:mercury', 'Mercúrio', 0.5028, 0.4567, 50),
    ];
    new LabelCanvas(canvasFalso()).draw(labels);
    for (const l of labels) expect(typeof l.desenhado, l.key).toBe('boolean');
    expect(labels.map((l) => l.desenhado)).toEqual([true, false, false, false]);
  });

  it('a marca é reescrita a cada quadro — rótulo que volta à tela volta a ser alvo', () => {
    const canvas = new LabelCanvas(canvasFalso());
    const juntos = aberturaCheia();
    canvas.draw(juntos);
    const perdedor = juntos.find((l) => l.desenhado === false)!;
    expect(perdedor).toBeDefined();
    // o mesmo nome, agora sozinho no quadro (a câmera desceu e o resto
    // saiu de perto): desenhado, e portanto clicável
    const sozinho = [rotulo(perdedor.key, perdedor.name, 0.5033, 0.4525)];
    canvas.draw(sozinho);
    expect(sozinho[0].desenhado).toBe(true);
  });
});

// ============================================================
// O HUD FIXO AFASTA O NOME (item 56, 2026-08-20). O flagrante do dono
// foi a 375 px: o rodapé do Atlas vira coluna única e ocupa um terço da
// altura, e "E IND · 11,9 anos-luz" saiu escrito atravessado na data do
// céu. A margem de composição deste arquivo só corta a partir de 0,76
// da altura; a coluna começa em ~0,61. Quem cobre a diferença é o
// retângulo MEDIDO que o App publica (`AREAS_RESERVADAS`), e o que se
// prova aqui é que ele manda no desenho.
//
// A tela é 375×812 (a do flagrante) e o retângulo é o do rodapé real
// medido lá: 15..360 × 495..752.
// ============================================================
describe('o HUD fixo afasta o nome (item 56)', () => {
  const RODAPE = { left: 15, right: 360, top: 495, bottom: 752 };
  /** as duas do flagrante, em fração de tela: sobre a data e sobre a dica */
  const sobreORodape = () => [
    rotulo('star:eind', 'E IND', 0.29, 0.622),
    rotulo('star:lang', 'LANG-EXSTER', 0.24, 0.742),
  ];

  it('sem reserva o nome nasce por cima do rodapé — o defeito do dono', () => {
    const labels = sobreORodape();
    new LabelCanvas(canvasFalso(375, 812)).draw(labels);
    // 0,622 e 0,742 passam longe da margem de 0,76: as duas são
    // desenhadas, e é isso que a foto de 20/08 mostra
    expect(labels.map((l) => l.desenhado)).toEqual([true, true]);
  });

  it('com o retângulo do rodapé reservado, as duas cedem', () => {
    const canvas = new LabelCanvas(canvasFalso(375, 812));
    canvas.reservar([RODAPE]);
    const labels = sobreORodape();
    canvas.draw(labels);
    // NÃO HÁ SEGUNDO LUGAR PARA QUEM ESTÁ ATRÁS DO PAINEL, e é o
    // certo: as duas âncoras estão DENTRO do retângulo do rodapé, e o
    // traço que ligaria o texto ao ponto teria de atravessar tinta
    // opaca para chegar lá. Um nome apontando para um ponto invisível é
    // ruído, não informação (item 73 — a conferência do traço).
    expect(labels.map((l) => l.desenhado)).toEqual([false, false]);
  });

  it('e quem está ACIMA do rodapé continua na tela', () => {
    const canvas = new LabelCanvas(canvasFalso(375, 812));
    canvas.reservar([RODAPE]);
    // PEACOCK, no mesmo quadro do flagrante, bem acima da coluna
    const labels = [rotulo('star:peacock', 'Peacock', 0.61, 0.49)];
    canvas.draw(labels);
    expect(labels[0].desenhado).toBe(true);
  });

  it('a reserva é lista viva: trocar de arranjo troca quem cede', () => {
    const canvas = new LabelCanvas(canvasFalso(375, 812));
    canvas.reservar([RODAPE]);
    const estreita = sobreORodape();
    canvas.draw(estreita);
    expect(estreita[0].desenhado).toBe(false);
    // a janela alargou, o selo voltou ao canto e a coluna encolheu: o
    // App republica, e o mesmo nome volta a ser desenhado
    canvas.reservar([{ left: 15, right: 360, top: 700, bottom: 752 }]);
    const larga = sobreORodape();
    canvas.draw(larga);
    expect(larga[0].desenhado).toBe(true);
  });
});


// ============================================================
// UM LUGAR POR NOME (item 82, N1) — a lei que substituiu os catorze
// lugares do item 73. O que se julga é a DECISÃO: onde o texto pousa, se
// ele pousa, e quem cede quando dois se atropelam. A pintura é do
// navegador; aqui só entra aritmética.
//
// Estes vereditos são de COMPORTAMENTO de propósito: nenhum deles
// pergunta o nome de uma constante nem conta linhas de tabela. Trocar a
// implementação inteira é permitido; mudar o que o visitante VÊ, não.
// ============================================================
describe('um lugar por nome — ou cabe ali, ou some', () => {
  it('o roteiro abre lugar para todos os assuntos e o fundo continua cedendo', () => {
    const canvas = new LabelCanvas(canvasFalso());
    const juntos = ['Alnitak', 'Alnilam', 'Mintaka'].map((name, i) =>
      rotulo(name, name, 0.4 + i * 0.005, 0.45)
    );
    canvas.draw(juntos);
    // três nomes empilhados, mesmo peso e mesma distância: quem fica é o
    // ÚLTIMO no alfabeto — o terceiro critério do Eyes (F3 · P3), e é
    // contraintuitivo de propósito (`localeCompare < 0 ⇒ é o ocluído`)
    expect(juntos.filter((l) => l.desenhado).map((l) => l.name)).toEqual(['Mintaka']);

    const dirigidos = juntos.map((l) => ({ ...l, dirigido: true }));
    const fundo = rotulo('fundo', 'Fundo', 0.407, 0.45);
    canvas.draw([...dirigidos, fundo]);
    expect(dirigidos.filter((l) => l.desenhado).map((l) => l.name))
      .toEqual(['Alnitak', 'Alnilam', 'Mintaka']);
    expect(fundo.desenhado).toBe(false);

    const { rotulos } = bancada();
    rotulos.reservar([{ left: 610, right: 800, top: 400, bottom: 680 }]);
    const semLugarDoLadoNatural = rotulo('dirigido', 'Dirigido', 0.5, 0.45);
    semLugarDoLadoNatural.dirigido = true;
    rotulos.draw([semLugarDoLadoNatural]);
    expect(semLugarDoLadoNatural.desenhado).toBe(true);
  });

  it('no 1º quadro depois do corte, o assunto novo nasce na linha dele: a caixa de quem saiu não o empurra', () => {
    const alturaDe = (rotulos: InstanceType<typeof LabelCanvas>, ctx: ReturnType<typeof contextoFalso>) => {
      const b = { ...rotulo('corpo:b', 'Andromeda', 0.5, 0.45), dirigido: true };
      rotulos.draw([b]);
      return ctx.pintadas.find((p) => p.texto === 'ANDROMEDA')?.y;
    };
    const sozinho = bancada();
    const naTelaVazia = alturaDe(sozinho.rotulos, sozinho.ctx);
    expect(naTelaVazia).toBeDefined();
    const corte = bancada();
    const a = { ...rotulo('corpo:a', 'Magalhaes', 0.5, 0.45), dirigido: true };
    corte.rotulos.draw([a]);
    expect(a.desenhado).toBe(true);
    expect(alturaDe(corte.rotulos, corte.ctx)).toBe(naTelaVazia);
  });

  it('irmãos com `outroLado` cabem os dois: um escreve do outro lado, na mesma linha (13/11)', () => {
    // dois planetas do sistema em quadro a 15 px e 24 px um do outro
    const par = (outroLado: boolean) => {
      const { rotulos } = bancada();
      const a = { ...rotulo('exoplaneta:b', 'b', 0.3, 0.3, 21), detalhe: '', comAnel: true, outroLado };
      const d = { ...rotulo('exoplaneta:d', 'd', 0.3 - 15 / 1200, 0.3 - 24 / 1200, 21), detalhe: '', comAnel: true, outroLado };
      for (let i = 0; i < 4; i++) rotulos.draw([a, d]);
      return [a, d];
    };
    expect(par(false).filter((l) => l.desenhado).length).toBe(1);
    const [a, d] = par(true);
    expect([a.desenhado, d.desenhado]).toEqual([true, true]);
    expect(a.ladoEsquerdo === d.ladoEsquerdo).toBe(false);
  });

  it('o planeta cujo nome encosta no anel do Sol escreve do outro lado, e fica lá (02/12)', () => {
    // "URANUS" é mais largo que "URANO": do lado natural encosta no anel do Sol
    const cena = (outroLado: boolean) => {
      const { rotulos } = bancada();
      const sol = { ...rotulo('corpo:sun', 'Sun', 0.5, 0.45, 100), comAnel: true };
      const urano = { ...rotulo('corpo:uranus', 'Uranus', 0.5 - 60 / 1200, 0.45, 50), comAnel: true, outroLado };
      const lados: (boolean | undefined)[] = [];
      for (let i = 0; i < 3; i++) {
        rotulos.draw([sol, urano]);
        lados.push(urano.ladoEsquerdo);
      }
      return { sol, urano, lados };
    };
    expect(cena(false).urano.desenhado).toBe(false);
    const { sol, urano, lados } = cena(true);
    expect([sol.desenhado, urano.desenhado]).toEqual([true, true]);
    expect(lados).toEqual([true, true, true]);
  });

  it('o nome menor que chegou antes não segura o outro lado do planeta (27/12)', () => {
    // voando até Haumea, o de Plutão já estava escrito onde o de Saturno cabia
    const { rotulos } = bancada();
    const sol = { ...rotulo('corpo:sun', 'Sol', 0.5, 0.45, 100), comAnel: true };
    const saturno = { ...rotulo('corpo:saturn', 'Saturno', 0.5 - 60 / 1200, 0.45, 50), comAnel: true, outroLado: true };
    const plutao = { ...rotulo('corpo:pluto', 'Plutão', 0.5 - 180 / 1200, 0.45, 28), comAnel: true };
    rotulos.draw([sol, plutao]);
    expect(plutao.desenhado).toBe(true);
    for (let i = 0; i < 3; i++) rotulos.draw([sol, saturno, plutao]);
    expect([saturno.desenhado, plutao.desenhado]).toEqual([true, false]);
    expect(saturno.ladoEsquerdo).toBe(true);
  });

  it('dois planetas que podem trocar de lado não se revezam: com a câmera parada, nada pisca (27/12)', () => {
    const { rotulos } = bancada();
    const em = (key: string, nome: string, dx: number, dy: number, peso: number) => ({
      ...rotulo(key, nome, 0.5 + dx / 1200, 0.45 + dy / 1200, peso),
      detalhe: '',
      comAnel: true,
      ...(peso === 50 ? { outroLado: true } : {}),
    });
    // Saturno e Netuno quase na mesma direção do Sol, como em 2026
    const ceu = [em('corpo:sun', 'Sol', 0, 0, 100), em('corpo:neptune', 'Netuno', -52, 10, 50), em('corpo:saturn', 'Saturno', -44, 6, 50)];
    const vistas = new Set<string>();
    for (let i = 0; i < 24; i++) {
      rotulos.draw(ceu);
      if (i >= 8) vistas.add(ceu.map((l) => (l.desenhado ? l.name : '')).join());
    }
    expect([...vistas]).toHaveLength(1);
  });

  it('o planeta sem lugar não tranca a vaga de outro quadro sim, quadro não (27/12)', () => {
    // Urano, já derrotado, fechava a vaga de Saturno só nos quadros em que o
    // rodízio punha os dois juntos: com mais de 20 nomes em quadro, piscava
    const { rotulos } = bancada();
    const em = (key: string, nome: string, dx: number, dy: number, distPc: number) => ({
      ...rotulo(key, nome, 0.5 + dx / 1200, 0.45 + dy / 1200, dx ? 50 : 100),
      distPc,
      detalhe: '',
      comAnel: true,
      ...(dx ? { outroLado: true } : {}),
    });
    // à direita dos três está o Sol; à esquerda, Urano fica no meio dos outros dois
    const sol = em('corpo:sun', 'Sol', 0, 0, 1);
    const netuno = em('corpo:neptune', 'Netuno', -30, -26, 1);
    const urano = em('corpo:uranus', 'Urano', -30, -8, 2);
    const saturno = em('corpo:saturn', 'Saturno', -30, 10, 3);
    const estrelas = Array.from({ length: 41 }, (_, i) => rotulo(`e${i}`, 'E', 0.05 + (i % 9) * 0.04, 0.05 + Math.floor(i / 9) * 0.05, 5));
    const ceu = [sol, netuno, urano, ...estrelas.slice(0, 5), saturno, ...estrelas.slice(5)];
    const vistas = new Set<string>();
    for (let i = 0; i < 30; i++) {
      estrelas[40].x += 0.001; // o relógio corre: sempre há algo andando em quadro
      rotulos.draw(ceu);
      if (i >= 12) vistas.add([sol, netuno, urano, saturno].map((l) => (l.desenhado ? l.name : '-')).join(' '));
    }
    expect([...vistas]).toEqual(['Sol Netuno - Saturno']);
  });

  it('religados os nomes, o planeta escreve do lado dele: a marca sozinha não tem lado (27/12)', () => {
    const { rotulos } = bancada();
    const marte = { ...rotulo('corpo:mars', 'Marte', 0.8, 0.45, 50), detalhe: '', comAnel: true, outroLado: true };
    rotulos.draw([{ ...marte, icone: true }]);
    rotulos.draw([marte]);
    expect([marte.desenhado, marte.ladoEsquerdo]).toEqual([true, true]);
  });

  it('o nome pousa na MESMA ALTURA da âncora: acabaram os traços em diagonal', () => {
    // A TEIA QUE O DONO VIU eram os deslocamentos verticais: um nome que
    // não cabia subia até 102 px e puxava um risco diagonal até o ponto.
    // Com um lugar só, todo texto pousa na linha da própria âncora — e
    // é isso que faz o traço voltar a ser o risco horizontal de 10 px.
    const { ctx, rotulos } = bancada();
    const espalhados = Array.from({ length: 6 }, (_, i) =>
      rotulo(`corpo:c${i}`, `Corpo ${i}`, 0.2 + i * 0.1, 0.2 + i * 0.09)
    );
    rotulos.draw(espalhados);
    const desenhados = espalhados.filter((l) => l.desenhado);
    expect(desenhados.length).toBe(6);
    for (const l of desenhados) {
      const alturaDaAncora = l.y * 1200;
      const escritos = ctx.pintadas.filter((p) => Math.abs(p.y - alturaDaAncora) < 0.5);
      // o nome E o detalhe, os dois na linha da âncora
      expect(escritos.length, l.key).toBe(2);
    }
  });

  it('empilhados, sobra UM — e não catorze', () => {
    const { rotulos } = bancada();
    // quinze nomes no MESMO ponto: até 23/08 catorze deles achavam um
    // lugar e a tela virava uma coluna de texto saindo de um pixel
    const muitos = Array.from({ length: 15 }, (_, i) =>
      rotulo(`corpo:c${i}`, `Corpo ${i}`, 0.5, 0.45)
    );
    rotulos.draw(muitos);
    expect(muitos.filter((l) => l.desenhado).length).toBe(1);
    // e o sobrevivente é o mesmo em toda execução: chave por chave, a
    // ordem do P3 é TOTAL, e o último no alfabeto é quem fica
    expect(muitos.find((l) => l.desenhado)!.key).toBe('corpo:c9');
  });

  it('COLIDIU, O MENOR SOME: quem PESA mais é quem fica', () => {
    const { rotulos } = bancada();
    // a comparação é pareada (F3 · P3): o Sol pesa 100, a designação de
    // Bayer pesa 5 — e a ordem da lista não tem parte nenhuma nisso
    const doisNoMesmoPonto = [
      rotulo('star:kdra', 'κ Dra', 0.5, 0.45, 5),
      rotulo('corpo:sun', 'Sol', 0.5, 0.45, 100),
    ];
    rotulos.draw(doisNoMesmoPonto);
    expect(doisNoMesmoPonto[1].desenhado).toBe(true);
    expect(doisNoMesmoPonto[0].desenhado).toBe(false);
  });

  it('A DERROTA NÃO É PERPÉTUA: o perdedor continua sendo julgado', () => {
    // A LEI MUDOU EM 01/09 (item 125, F3). Até então `cortadoPelaRegua`
    // era veto: o rótulo nem chegava à geometria. Agora ele é o
    // `hiddenByLabelQuadtree` deles — a marca do quadro anterior — e o
    // nome tem de ser julgado de novo, senão nunca voltaria à tela
    // quando o vencedor saísse de perto.
    const { rotulos } = bancada();
    const perdedor = rotulo('star:kdra', 'κ Dra', 0.3, 0.3, 5);
    perdedor.cortadoPelaRegua = true;
    const vizinho = rotulo('star:vega', 'Vega', 0.7, 0.6, 10);
    rotulos.draw([vizinho, perdedor]);
    // ninguém disputa o canto dele: ele volta
    expect(perdedor.desenhado).toBe(true);
    expect(perdedor.perdeuAVaga).toBe(false);
    expect(vizinho.desenhado).toBe(true);
  });

  it('perto da borda direita o nome cresce para DENTRO da tela', () => {
    const { ctx, rotulos } = bancada();
    const naBorda = [rotulo('star:x', 'X', 0.9, 0.45)];
    rotulos.draw(naBorda);
    expect(naBorda[0].desenhado).toBe(true);
    // o texto pousa à ESQUERDA da âncora: do outro lado ele sairia do
    // quadro. O lado não é vaga alternativa — é a borda mandando.
    const ancora = 0.9 * 1200;
    expect(ctx.pintadas.every((p) => p.x < ancora)).toBe(true);
  });

  it('E4c: perto da borda o nome INTEIRO fica dentro da tela — vira de lado, e só em último caso é empurrado', () => {
    // o defeito do celular: SATURNO, dirigido, a 70 % da largura de 375
    // px — antes dos 72 % da regra do lado, e com texto que passava da
    // borda direita
    const { rotulos } = bancada(375, 812);
    const saturno: StarLabel = {
      ...rotulo('corpo:saturn', 'Saturno', 0.7, 0.45), detalhe: 'planeta', dirigido: true,
    };
    rotulos.draw([saturno]);
    expect(saturno.desenhado).toBe(true);
    expect((saturno as RotuloComVaga).ladoEsquerdo).toBe(true);
    expect(saturno.caixaDaDisputa!.left).toBeGreaterThanOrEqual(0);
    expect(saturno.caixaDaDisputa!.right).toBeLessThanOrEqual(375);

    // NÃO CABE DE LADO NENHUM: o texto é empurrado para dentro, do lado
    // que precisa do menor empurrão, e nenhum pixel dele sai da tela
    const outro = bancada(375, 812);
    const nome = 'Um nome comprido demais para caber em lado algum';
    const longo: StarLabel = { ...rotulo('star:longo', nome, 0.5, 0.45), detalhe: '' };
    outro.rotulos.draw([longo]);
    const pintado = outro.ctx.pintadas.find((p) => p.texto === nome.toLocaleUpperCase('pt-BR'))!;
    expect((longo as RotuloComVaga).ladoEsquerdo).toBe(false);
    expect(pintado.x).toBeGreaterThanOrEqual(0);
    expect(pintado.x + nome.length * 7).toBeLessThanOrEqual(375);

    // E A BORDA TEM FOLGA (13/11): "SAGITTARIUS A✱" no celular terminava
    // no último pixel — a caixa inteira, com a folga dela, fica na tela
    expect(longo.caixaDaDisputa!.left).toBeGreaterThanOrEqual(0);
    expect(longo.caixaDaDisputa!.right).toBeLessThanOrEqual(375);
  });

  it('no alto da tela o nome esmaece antes de sair cortado — e o do filme fica como era', () => {
    const noAlto = (y: number, prioridade?: number) => {
      const { rotulos, ctx } = bancada(1200, 1200);
      const estrela = { ...rotulo('Genghe', 'Genghe', 0.3, y / 1200, prioridade), detalhe: '' };
      rotulos.draw([estrela]);
      return [estrela.desenhado, ctx.pintadas[0]?.alfa ?? 0];
    };
    expect(noAlto(6, 10)).toEqual([false, 0]);
    expect(noAlto(12, 10)).toEqual([true, 0.95 / 2]);
    expect(noAlto(16, 10)).toEqual([true, 0.95]);
    expect(noAlto(6)).toEqual([true, 0.95]);
  });

  it('E4c: o detalhe cede antes do nome — no meio de um celular sai só o nome, sem empurrão sobre o corpo', () => {
    // a folha de 07/10: SATURNO no meio dos 375 px, com o detalhe longo,
    // não cabia de lado nenhum e o empurrão o escrevia em cima do planeta
    const { rotulos, ctx } = bancada(375, 812);
    const saturno: StarLabel = {
      ...rotulo('corpo:saturn', 'Saturno', 0.5, 0.45),
      detalhe: 'planeta gasoso de anéis largos',
      dirigido: true,
    };
    rotulos.draw([saturno]);
    const nome = ctx.pintadas.find((p) => p.texto === 'SATURNO')!;
    expect(ctx.pintadas.some((p) => p.texto.includes('planeta'))).toBe(false);
    expect(nome.x).toBeGreaterThan(0.5 * 375);
    expect(saturno.caixaDaDisputa!.right).toBeLessThanOrEqual(375);
  });

  it('o detalhe cede à ficha aberta antes do nome — o alvo em foco não some por causa da distância', () => {
    // Sagittarius A✱ em inglês (12/11): o nome cabia à esquerda da ficha,
    // o detalhe comprido corria por baixo dela e a disputa tirava tudo
    const { rotulos, ctx } = bancada(1280, 800);
    rotulos.reservar([{ left: 825, right: 1222, top: 80, bottom: 714 }]);
    const centro: StarLabel = {
      ...rotulo('sgr-a', 'Sagittarius A✱', 412 / 1280, 0.45),
      detalhe: 'buraco negro supermassivo, a trinta mil anos-luz daqui',
      dirigido: true,
    };
    rotulos.draw([centro]);
    expect(centro.desenhado).toBe(true);
    expect(ctx.pintadas.some((p) => p.texto.includes('buraco'))).toBe(false);
  });

  it('o texto não atravessa o disco de um corpo NA FRENTE: vira de lado, ou perde a vaga (13/11)', () => {
    // o Sol enche o meio da tela; Betelgeuse rente ao limbo, à direita
    // (âncora além dos 72 %): o lado natural escreveria sobre o Sol
    const sol = { x: 0.5, y: 0.5, raio: 0.3, alem: 1e-7, chave: 'corpo:sun' };
    const estrela = (x: number, y: number): StarLabel => ({
      ...rotulo('Betelgeuse', 'Betelgeuse', x, y, 10), detalhe: '', distPc: 150, discos: [sol],
    });
    const rente = estrela(0.8, 0.5);
    bancada(1200, 1200).rotulos.draw([rente]);
    expect([rente.desenhado, (rente as RotuloComVaga).ladoEsquerdo]).toEqual([true, false]);
    // sem disco, o mesmo nome escreve para a esquerda — é o disco que vira
    const semDisco = { ...estrela(0.8, 0.5), discos: undefined };
    bancada(1200, 1200).rotulos.draw([semDisco]);
    expect((semDisco as RotuloComVaga).ladoEsquerdo).toBe(true);
    // na borda, o outro lado não cabe: o nome perde a vaga para o disco
    const naBorda = { ...estrela(0.97, 0.5), discos: [{ ...sol, x: 0.69 }] };
    bancada(1200, 1200).rotulos.draw([naBorda]);
    expect(naBorda.desenhado).toBe(false);
    // o disco do PRÓPRIO corpo, ou de um corpo atrás do nome, não conta
    const proprio = { ...estrela(0.8, 0.5), key: 'corpo:sun' };
    const atras = { ...estrela(0.8, 0.5), distPc: 1e-8 };
    for (const l of [proprio, atras]) {
      bancada(1200, 1200).rotulos.draw([l]);
      expect([l.desenhado, (l as RotuloComVaga).ladoEsquerdo], l.key).toEqual([true, true]);
    }
  });

  it('A5: o nome dirigido conta o recuo do LIMBO do próprio disco — o texto não cai sobre ele', () => {
    // a Lua da chegada no meio de uma tela de 1080 linhas, com o disco de
    // 16 a 65 px de raio: o texto pintado e a caixa dele ficam fora do disco
    for (const raioPx of [16, 25, 40, 65]) {
      const disco = { x: 0.5, y: 0.5, raio: raioPx / 1080, alem: 1, chave: 'corpo:moon' };
      const lua: StarLabel = {
        ...rotulo('corpo:moon', 'Lua', 0.5, 0.5, 25), detalhe: 'lua', dirigido: true, discos: [disco],
      };
      const { rotulos, ctx } = bancada(1920, 1080);
      rotulos.draw([lua]);
      expect(lua.desenhado, `${raioPx} px`).toBe(true);
      const nome = ctx.pintadas.find((p) => p.texto.toUpperCase() === 'LUA')!;
      expect(Math.abs(nome.x - 960), `${raioPx} px`).toBeGreaterThanOrEqual(raioPx + 8);
      const c = lua.caixaDaDisputa!;
      const dx = Math.min(Math.max(960, c.left), c.right) - 960;
      const dy = Math.min(Math.max(540, c.top), c.bottom) - 540;
      expect(Math.hypot(dx, dy), `${raioPx} px`).toBeGreaterThan(raioPx);
    }
    // com o disco menor que o recuo, e fora do filme, o texto fica onde sempre esteve
    const xDoNome = (dirigido: boolean, raioPx: number | null) => {
      const l: StarLabel = {
        ...rotulo('corpo:moon', 'Lua', 0.5, 0.5, 25), detalhe: 'lua', dirigido,
        discos: raioPx === null ? undefined : [{ x: 0.5, y: 0.5, raio: raioPx / 1080, alem: 1, chave: 'corpo:moon' }],
      };
      const { rotulos, ctx } = bancada(1920, 1080);
      rotulos.draw([l]);
      return ctx.pintadas.find((p) => p.texto.toUpperCase() === 'LUA')!.x;
    };
    expect(xDoNome(true, 6)).toBe(xDoNome(true, null));
    expect(xDoNome(false, 40)).toBe(xDoNome(false, null));
  });

  it('A5: o nome dirigido conta o recuo do ASSUNTO inteiro — em Saturno o texto começa fora do anel', () => {
    // o disco próprio é só o planeta (30 px); o anel leva o assunto a 70 px
    const planeta = { x: 0.5, y: 0.5, raio: 30 / 1080, alem: 1, chave: 'corpo:saturn' };
    const saturno: StarLabel = {
      ...rotulo('corpo:saturn', 'Saturno', 0.5, 0.5, 25), detalhe: 'planeta', dirigido: true,
      discos: [planeta], raioDoAssunto: 70 / 1080,
    };
    const { rotulos, ctx } = bancada(1920, 1080);
    rotulos.draw([saturno]);
    expect(saturno.desenhado).toBe(true);
    const nome = ctx.pintadas.find((p) => p.texto.toUpperCase() === 'SATURNO')!;
    expect(Math.abs(nome.x - 960)).toBeGreaterThanOrEqual(70 + 8);
    // fora do filme o raio do assunto não move o nome
    const xFora = (raioDoAssunto?: number) => {
      const l: StarLabel = { ...rotulo('corpo:saturn', 'Saturno', 0.5, 0.5, 25), detalhe: 'planeta', raioDoAssunto };
      const b = bancada(1920, 1080);
      b.rotulos.draw([l]);
      return b.ctx.pintadas.find((p) => p.texto.toUpperCase() === 'SATURNO')!.x;
    };
    expect(xFora(70 / 1080)).toBe(xFora());
  });

  it('A5: no retrato, o nome dirigido que não cabe fora do disco sai — e com folga ele fica', () => {
    const desenhado = (raioPx: number) => {
      const disco = { x: 0.5, y: 0.5, raio: raioPx / 844, alem: 1, chave: 'corpo:moon' };
      const l: StarLabel = {
        ...rotulo('corpo:moon', 'Hiperion de Saturno', 0.5, 0.5, 25), detalhe: 'lua', dirigido: true,
        discos: [disco], raioDoAssunto: raioPx / 844,
      };
      bancada(390, 844).rotulos.draw([l]);
      return l.desenhado;
    };
    expect(desenhado(60)).toBe(false);
    expect(desenhado(20)).toBe(true);
  });

  it('A5: o nome dirigido esmaece sem estalo ao deixar de caber fora do disco', () => {
    // "esmaece sem estalo" (dono, 21/11): o disco cresce em passos de meio
    // pixel no retrato de 390 px; o alfa pintado do nome desce sem salto e
    // chega a zero onde ele deixa de caber — nunca some aceso
    const nome = 'Hiperion de Saturno';
    // a fronteira pela régua da bancada (7 px por letra): meia tela menos a
    // margem de 13, os 8 px do limbo e o nome
    const fronteira = 390 / 2 - 13 - 8 - 7 * nome.length;
    // UM canvas só, como no app: o nome parado com o disco crescendo não
    // pode cair no atalho do quadro que não mudou
    const { rotulos, ctx } = bancada(390, 844);
    const alfaEm = (raioPx: number) => {
      const disco = { x: 0.5, y: 0.5, raio: raioPx / 844, alem: 1, chave: 'corpo:moon' };
      const l: StarLabel = {
        ...rotulo('corpo:moon', nome, 0.5, 0.5, 25), detalhe: 'lua', dirigido: true,
        discos: [disco], raioDoAssunto: raioPx / 844,
      };
      rotulos.draw([l]);
      return ctx.pintadas.find((p) => p.texto === nome.toUpperCase())?.alfa ?? 0;
    };
    const passo = 0.5;
    const limiar = 0.05;
    const serie: number[] = [];
    for (let r = fronteira - 30; r <= fronteira + 10; r += passo) serie.push(alfaEm(r));
    expect(serie[0]).toBeCloseTo(0.95, 6);
    for (let i = 1; i < serie.length; i++) {
      expect(serie[i], `passo ${i}`).toBeLessThanOrEqual(serie[i - 1] + 1e-9);
      expect(serie[i - 1] - serie[i], `passo ${i}`).toBeLessThanOrEqual(limiar);
    }
    // o último quadro aceso já está quase apagado, e o que não cabe é zero
    const ultimoAceso = serie.filter((a) => a > 0).pop()!;
    expect(ultimoAceso).toBeLessThanOrEqual(limiar);
    for (let r = fronteira + passo; r <= fronteira + 10; r += passo) expect(alfaEm(r), `${r} px`).toBe(0);
  });

  it('A5: o nome que já não cabe não salta quando o disco passa a mandar no recuo', () => {
    // um nome que nem com o recuo de base cabe inteiro: até o disco passar
    // dos 18 px ele é empurrado e fica aceso; daí a rampa entra aos poucos
    const nome = 'Hiperion de Saturno, lua';
    const { rotulos, ctx } = bancada(390, 844);
    const alfaEm = (raioPx: number) => {
      const disco = { x: 0.5, y: 0.5, raio: raioPx / 844, alem: 1, chave: 'corpo:moon' };
      const l: StarLabel = {
        ...rotulo('corpo:moon', nome, 0.5, 0.5, 25), detalhe: 'lua', dirigido: true,
        discos: [disco], raioDoAssunto: raioPx / 844,
      };
      rotulos.draw([l]);
      return ctx.pintadas.find((p) => p.texto === nome.toUpperCase())?.alfa ?? 0;
    };
    const serie: number[] = [];
    for (let r = 2; r <= 40; r += 0.5) serie.push(alfaEm(r));
    expect(serie[0]).toBeCloseTo(0.95, 6);
    expect(alfaEm(10)).toBeCloseTo(0.95, 6);
    for (let i = 1; i < serie.length; i++) {
      expect(Math.abs(serie[i] - serie[i - 1]), `passo ${i}`).toBeLessThanOrEqual(0.1);
    }
    expect(serie[serie.length - 1]).toBe(0);
  });

  /**
   * O DETALHE DO DIRIGIDO NO TEMPO (B.0): um canvas e a rampa de PRODUÇÃO,
   * quadro a quadro, com a realimentação do produtor — o `detalheCabe` que o
   * desenho deixa num quadro vira o `alfaDoDetalhe` do seguinte. A Lua no
   * meio de um retrato de 390 px, "LUA" (21 px) e o detalhe à direita: com o
   * vão de 9 px o conteúdo cabe enquanto recuo + 30 + detalhe ≤ 182 px.
   */
  const DT = 1 / 60;
  /** o maior degrau PINTADO de um quadro: a rampa vezes a opacidade 0,95 */
  const DEGRAU = (0.95 * DT) / RAMPA_DO_DETALHE_S + 1e-9;
  function filmeDoDetalhe() {
    const { rotulos, ctx } = bancada(390, 844);
    const rampas = new RampasDeRotulo();
    let anterior: StarLabel | null = null;
    return (raioPx: number, detalhe = 'lua · 106 mil km') => {
      const disco = { x: 0.5, y: 0.5, raio: raioPx / 844, alem: 1, chave: 'corpo:moon' };
      const l: StarLabel = {
        ...rotulo('corpo:moon', 'Lua', 0.5, 0.5, 25), detalhe, dirigido: true,
        discos: [disco], raioDoAssunto: raioPx / 844,
      };
      const cabe = new Map<string, boolean>();
      if (anterior?.detalheCabe !== undefined) cabe.set(anterior.key, anterior.detalheCabe);
      rampas.aplicarAoDetalhe([l], cabe, DT);
      rotulos.draw([l]);
      anterior = l;
      const nome = ctx.pintadas.find((p) => p.texto === 'LUA')!;
      return { nome, detalhe: ctx.pintadas.find((p) => p.texto === detalhe)?.alfa ?? 0, cabe: l.detalheCabe };
    };
  }

  it('B.0: o detalhe que deixa de caber desce a zero em 300 ms, sem degrau, e o nome fica onde estaria sem ele', () => {
    // 30 px de raio: recuo 38 e conteúdo de 142 px, cabe; 42 px: não cabe
    const quadro = filmeDoDetalhe();
    for (let i = 0; i < 5; i++) expect(quadro(30).detalhe).toBeCloseTo(0.95, 9);
    const serie: number[] = [];
    for (let i = 0; i < 30; i++) {
      const { nome, detalhe } = quadro(42);
      // o nome segue aceso e no lugar do nome sozinho: o detalhe que desce
      // não o empurra
      expect(nome.alfa, `quadro ${i}`).toBeCloseTo(0.95, 9);
      expect(nome.x, `quadro ${i}`).toBe(195 + 42 + 8);
      serie.push(detalhe);
    }
    // um quadro de latência (o veredito chega no seguinte), e 18 de 1/60 s
    expect(serie[0]).toBeCloseTo(0.95, 9);
    expect(serie.indexOf(0)).toBe(18);
    for (let i = 1; i < serie.length; i++) {
      expect(serie[i], `quadro ${i}`).toBeLessThanOrEqual(serie[i - 1]);
      expect(serie[i - 1] - serie[i], `quadro ${i}`).toBeLessThanOrEqual(DEGRAU);
    }
    // e apagado fica apagado, com o quadro parado
    expect(serie.slice(18).every((a) => a === 0)).toBe(true);
  });

  it('B.0: o detalhe que volta a caber sobe em 300 ms, do mesmo jeito', () => {
    const quadro = filmeDoDetalhe();
    for (let i = 0; i < 30; i++) quadro(42);
    expect(quadro(42).detalhe).toBe(0);
    const serie: number[] = [];
    for (let i = 0; i < 30; i++) serie.push(quadro(30).detalhe);
    expect(serie[0]).toBe(0);
    expect(serie.findIndex((a) => Math.abs(a - 0.95) < 1e-9)).toBe(18);
    for (let i = 1; i < serie.length; i++) {
      expect(serie[i], `quadro ${i}`).toBeGreaterThanOrEqual(serie[i - 1]);
      expect(serie[i] - serie[i - 1], `quadro ${i}`).toBeLessThanOrEqual(DEGRAU);
    }
  });

  it('B.0: parado e cabendo com 2 px de folga (o caso de Titã), o detalhe fica aceso', () => {
    const quadro = filmeDoDetalhe();
    for (let i = 0; i < 60; i++) {
      const { detalhe, cabe } = quadro(30);
      expect(detalhe, `quadro ${i}`).toBeCloseTo(0.95, 9);
      // o veredito sai TODO quadro, inclusive no que o atalho não repinta:
      // sem ele o produtor esqueceria a rampa no meio do rótulo parado
      expect(cabe, `quadro ${i}`).toBe(true);
    }
  });

  it('B.0: a distância que perde um algarismo não mexe no alfa enquanto o conteúdo cabe', () => {
    // 15 px de raio: "1.000 mil km" cabe com 3 px de folga, "999 mil km" com 17
    const quadro = filmeDoDetalhe();
    for (let i = 0; i < 40; i++) {
      const detalhe = i % 2 === 0 ? 'lua · 1.000 mil km' : 'lua · 999 mil km';
      expect(quadro(15, detalhe).detalhe, `quadro ${i}`).toBeCloseTo(0.95, 9);
    }
  });

  it('o HUD ocupa PRIMEIRO, e não há segundo lugar para furá-lo', () => {
    const { rotulos } = bancada(1200, 900);
    // um painel no meio da tela: até 23/08 o nome procurava outra vaga
    // e podia contornar a borda dele
    rotulos.reservar([{ left: 500, right: 1100, top: 300, bottom: 560 }]);
    const labels = [rotulo('star:x', 'X', 0.52, 0.48)];
    rotulos.draw(labels);
    expect(labels[0].desenhado).toBe(false);
  });
});

// ============================================================
// O QUADRO QUE NÃO MUDOU NÃO SE REPINTA (item 82, N1) — os dois
// consertos baratos que vieram junto com a lei nova.
//
// `draw` limpava 3,7 M px e repintava tudo sessenta vezes por segundo,
// inclusive com o Atlas parado, e media cada string duas vezes por
// rótulo por quadro. O que NÃO pode mudar é o que o visitante vê e o que
// o clique acha — e é isso que estes vereditos guardam.
// ============================================================
describe('o quadro parado não se repinta', () => {
  it('o mesmo quadro duas vezes: a segunda não pinta nada', () => {
    const { ctx, rotulos } = bancada();
    const primeiro = aberturaDoAtlas();
    rotulos.draw(primeiro);
    const quantoPintou = ctx.pintadas.length;
    expect(quantoPintou).toBeGreaterThan(0);
    // a projeção do quadro seguinte é uma lista NOVA de objetos, com os
    // mesmos nomes nos mesmos pixels — é o Atlas parado
    rotulos.draw(aberturaDoAtlas());
    expect(ctx.pintadas.length).toBe(quantoPintou);
  });

  it('…e ainda assim a MARCA do clique é reescrita nos objetos novos', () => {
    // o defeito silencioso que este atalho poderia criar: a lista é
    // nova, e sem a marca ela nasceria `undefined` — que o clique lê
    // como "pode ser alvo". O "SOL" escrito na tela voltaria a valer
    // Fobos (pendência 30).
    const { rotulos } = bancada();
    const primeiro = aberturaDoAtlas();
    rotulos.draw(primeiro);
    const segundo = aberturaDoAtlas();
    rotulos.draw(segundo);
    // quadro pulado ou não, as marcas são as MESMAS, e nenhuma fica sem
    // resposta — é a lista única do desenho e do clique
    expect(segundo.map((l) => l.desenhado)).toEqual(primeiro.map((l) => l.desenhado));
    for (const l of segundo) expect(typeof l.desenhado, l.key).toBe('boolean');
  });

  it('o nome que ANDA repinta — o atalho é sobre o que não mudou', () => {
    const { ctx, rotulos } = bancada();
    rotulos.draw([rotulo('corpo:mars', 'Marte', 0.5, 0.45)]);
    expect(ctx.pintadas[0].x).toBe(600 + 18);
    // meio por cento de tela: seis pixels, que o olho vê. O dente está
    // em cobrar ONDE o texto foi pintado, e não quantas pinceladas
    // houve: a contagem passa com e sem o defeito, porque um quadro
    // pulado deixa na lista exatamente as pinceladas do quadro anterior.
    rotulos.draw([rotulo('corpo:mars', 'Marte', 0.505, 0.45)]);
    expect(ctx.pintadas[0].x).toBe(606 + 18);
  });

  it('o HUD que muda de forma repinta, ainda com os nomes parados', () => {
    const { ctx, rotulos } = bancada(1200, 900);
    const primeiro = [rotulo('star:x', 'X', 0.52, 0.48)];
    rotulos.draw(primeiro);
    expect(primeiro[0].desenhado).toBe(true);
    // um painel abriu debaixo do nome: os pixels do rótulo são os
    // mesmos, e mesmo assim o quadro é outro
    rotulos.reservar([{ left: 500, right: 1100, top: 300, bottom: 560 }]);
    const segundo = [rotulo('star:x', 'X', 0.52, 0.48)];
    rotulos.draw(segundo);
    expect(segundo[0].desenhado).toBe(false);
    expect(segundo[0].perdeuAVaga).toBe(true);
    // O QUE MUDOU EM 01/09 (item 125, F3): o perdedor não some no mesmo
    // quadro, ele SAI pela rampa de 750 ms — no Eyes a quadtree põe a
    // classe e a transição do CSS faz o resto, com o div pintando o
    // caminho todo. Aqui a rampa mora no produtor, então neste teste
    // unitário o nome continua sendo pintado; o que não pode é a decisão
    // ficar congelada pelo atalho da assinatura.
    expect(ctx.pintadas.length).toBeGreaterThan(0);
  });

  it('a mesma string não se mede duas vezes', () => {
    const { ctx, rotulos } = bancada();
    // dois quadros com os nomes ANDANDO: sem cache seriam duas medições
    // por rótulo por quadro, e as strings são exatamente as mesmas
    rotulos.draw([rotulo('corpo:mars', 'Marte', 0.3, 0.3)]);
    const medidoNoPrimeiro = ctx.medicoes.conta;
    expect(medidoNoPrimeiro).toBe(2); // o nome e o detalhe
    rotulos.draw([rotulo('corpo:mars', 'Marte', 0.6, 0.5)]);
    expect(ctx.medicoes.conta).toBe(medidoNoPrimeiro);
  });
});

// ============================================================
// A VAGA TEM LADO, E O LADO VIAJA NO OBJETO (item 109, 30/08).
//
// O contrato da beta 3D é "o 2D decide a vaga, o 3D só pinta nela" — mas
// o lado da vaga (a caixa reservada à ESQUERDA da âncora quando a borda
// direita manda) morria dentro deste arquivo, e o pintor 3D crescia
// sempre para a direita: nos 28% direitos da tela o nome saía clipado.
// Aqui se prova que o lado é escrito no MESMO objeto que `desenhado` —
// inclusive no quadro pulado pela assinatura, em que os objetos são
// novos — e que o rótulo da beta (`textoInvisivel`) o recebe mesmo sem
// um glifo 2D ser pintado.
// ============================================================
describe('a vaga tem lado, e o lado viaja no objeto (item 109)', () => {
  it('borda direita ⇒ vaga à esquerda; meio da tela ⇒ vaga à direita', () => {
    const { rotulos } = bancada();
    const naBorda = rotulo('corpo:x', 'X', 0.9, 0.45);
    const noMeio = rotulo('corpo:y', 'Y', 0.3, 0.3);
    rotulos.draw([naBorda, noMeio]);
    expect(naBorda.ladoEsquerdo).toBe(true);
    expect(noMeio.ladoEsquerdo).toBe(false);
  });

  it('o rótulo da beta (textoInvisivel) ocupa a vaga COM lado — sem pintar glifo', () => {
    const { ctx, rotulos } = bancada();
    const beta = { ...rotulo('corpo:earth', 'Terra', 0.9, 0.45), textoInvisivel: true };
    rotulos.draw([beta]);
    expect(beta.desenhado).toBe(true);
    expect((beta as RotuloComVaga).ladoEsquerdo).toBe(true);
    // o texto é do pintor 3D; aqui não sai pincelada de glifo nenhuma
    expect(ctx.pintadas).toHaveLength(0);
  });

  it('no quadro pulado pela assinatura, os objetos NOVOS repetem o lado', () => {
    // sem a lembrança, o pintor 3D veria `ladoEsquerdo` vazio num quadro
    // parado e o nome pulava de lado — o mesmo gênero de defeito
    // silencioso que a marca `desenhado` já desarma
    const { rotulos } = bancada();
    rotulos.draw([rotulo('corpo:x', 'X', 0.9, 0.45)]);
    const segundo = rotulo('corpo:x', 'X', 0.9, 0.45);
    rotulos.draw([segundo]);
    expect(segundo.desenhado).toBe(true);
    expect(segundo.ladoEsquerdo).toBe(true);
  });

  it('a entrada só-ícone não tem texto, logo não tem lado', () => {
    const { rotulos } = bancada();
    const so = { ...rotulo('corpo:z', 'Z', 0.9, 0.45), icone: true };
    rotulos.draw([so]);
    expect(so.desenhado).toBe(true);
    expect((so as RotuloComVaga).ladoEsquerdo).toBeUndefined();
    // e num quadro pulado o ícone segue sem lado
    const denovo = { ...rotulo('corpo:z', 'Z', 0.9, 0.45), icone: true };
    rotulos.draw([denovo]);
    expect(denovo.desenhado).toBe(true);
    expect((denovo as RotuloComVaga).ladoEsquerdo).toBeUndefined();
  });
});

describe('os níveis tipográficos do céu', () => {
  /** um rótulo com a CLASSE do corpo, que é o que escolhe o nível */
  const daClasse = (classe: string, prioridade: number): StarLabel => ({
    ...rotulo('corpo:x', 'X', 0.4, 0.4, prioridade),
    detalhe: classe,
    canalPrimario: classe === 'planeta' || classe === 'estrela',
  });

  it('a CLASSE escolhe o nível, não a prioridade', () => {
    expect(pesoVisual(daClasse('planeta', 50))).toBe(PESOS_DO_ROTULO.primario);
    expect(pesoVisual({ ...daClasse('estrela', 100), key: 'corpo:sun' })).toBe(PESOS_DO_ROTULO.sol);
    expect(pesoVisual(daClasse('lua', 25))).toBe(PESOS_DO_ROTULO.base);
    expect(pesoVisual(daClasse('planeta anão', 30))).toBe(PESOS_DO_ROTULO.base);
    expect(pesoVisual(daClasse('asteroide', 20))).toBe(PESOS_DO_ROTULO.base);
    // e o FOCO não muda de nível: promover a 201 dá peso na disputa, não
    // um corpo tipográfico novo
    expect(pesoVisual(daClasse('lua', 201))).toBe(PESOS_DO_ROTULO.base);
  });

  it('mundo e lugar na serifa, estrela e sonda na letra do texto (27/12)', () => {
    for (const chave of ['corpo:moon', 'cometa:halley', 'exoplaneta:proxima-b', 'lugar:m31', 'companheira:m32']) {
      expect(pesoVisual(rotulo(chave, 'X', 0, 0, 25))).toBe(PESOS_DO_ROTULO.base);
    }
    for (const chave of ['Sirius', 'sonda:voyager-1']) {
      expect(pesoVisual(rotulo(chave, 'X', 0, 0, 10))).toBe(PESOS_DO_ROTULO.estrela);
    }
    const { primario, sol, base, estrela } = PESOS_DO_ROTULO;
    for (const peso of [primario, sol, base]) expect(peso.familia).toContain('Fraunces');
    expect(estrela.familia).toContain('Inter');
  });

  it('o Sol veste o nível do Sol em qualquer língua e em foco (02/12)', () => {
    // em inglês a classe chega 'star'; a chave do corpo não muda com a língua
    const sol = { ...daClasse('star', 100), key: 'corpo:sun', canalPrimario: true };
    expect(pesoVisual(sol)).toBe(PESOS_DO_ROTULO.sol);
    expect(pesoVisual({ ...sol, prioridade: 201 })).toBe(PESOS_DO_ROTULO.sol);
  });

  it('Sol > planeta > lua > estrela em toda tela, e nada abaixo de 11 px', () => {
    const { primario, sol, base, estrela } = PESOS_DO_ROTULO;
    for (const tela of ['grande', 'pequeno'] as const) {
      const degraus = [sol, primario, base, estrela].map((p) => p.tamanho[tela]);
      expect(degraus).toEqual([...new Set(degraus)].sort((a, b) => b - a));
      expect(Math.min(...degraus)).toBeGreaterThanOrEqual(11);
    }
    for (const p of [sol, primario, base, estrela]) expect(p.tamanhoDoDetalhe).toBeGreaterThanOrEqual(11);
  });

  it('o anel colorido é do planeta; o pequeno é BRANCO (T4/T5)', () => {
    expect(PESOS_DO_ROTULO.primario.iconeBranco).toBe(false);
    expect(PESOS_DO_ROTULO.sol.iconeBranco).toBe(false);
    expect(PESOS_DO_ROTULO.base.iconeBranco).toBe(true);
  });

  it('SEM prioridade cai no FILME, intocado — número por número', () => {
    const doFilme = pesoVisual(rotulo('star:x', 'X', 0, 0));
    expect(doFilme).toBe(PESOS_DO_ROTULO.filme);
    expect(doFilme.tamanho.grande).toBe(12);
    expect(doFilme.tamanho.pequeno).toBe(12);
    expect(doFilme.familia).toBe('"Segoe UI", Arial, sans-serif');
    expect(doFilme.familiaDoDetalhe).toBe(doFilme.familia);
    expect(doFilme.pesoDoNome).toBe('500');
    expect(doFilme.caixaAlta).toBe(true);
    expect(doFilme.recuoDoTexto).toBe(18);
    expect(doFilme.corDoNome).toBe('rgba(240, 244, 251, 0.96)');
    expect(doFilme.tamanhoDoDetalhe).toBe(9);
    expect(doFilme.corDoDetalhe).toBe('rgba(159, 176, 201, 0.88)');
  });

  it('E4c: o assunto DIRIGIDO com classe continua no desenho do filme, no holofote', () => {
    // o corpo da casa dirigido traz `prioridade` (passa inteiro pela
    // projeção do Atlas), e mesmo assim é escrito como o filme escreve
    // os assuntos: caixa alta, legenda, alfa do ponteiro
    const { ctx, rotulos } = bancada();
    const lua: StarLabel = {
      ...rotulo('corpo:titan', 'Titã', 0.4, 0.4, 25), detalhe: 'lua', dirigido: true, alfaDoTexto: 1,
    };
    expect(pesoVisual(lua)).toBe(PESOS_DO_ROTULO.filme);
    rotulos.draw([lua]);
    const escritos = ctx.pintadas.filter((p) => p.texto !== '');
    expect(escritos.map((p) => p.texto)).toEqual(['TITÃ', 'lua']);
    expect(escritos[0].alfa).toBeCloseTo(0.95, 12);
  });

  it('no Atlas o nome sai como veio; a caixa alta é só do filme', () => {
    const { ctx, rotulos } = bancada();
    rotulos.draw([{ ...rotulo('corpo:earth', 'Terra', 0.3, 0.4, 50), canalPrimario: true }]);
    expect(ctx.pintadas.map((p) => p.texto)).toContain('Terra');
    rotulos.draw([rotulo('corpo:earth', 'Terra', 0.3, 0.4)]);
    expect(ctx.pintadas.map((p) => p.texto)).toContain('TERRA');
  });

  it('o céu navegado tem contorno na letra; o filme fica com a sombra', () => {
    const { ctx, rotulos } = bancada();
    rotulos.draw([rotulo('Vega', 'Vega', 0.3, 0.4, 10)]);
    expect(ctx.contornadas).toContain('Vega');
    ctx.contornadas.length = 0;
    rotulos.draw([rotulo('Vega', 'Vega', 0.3, 0.4)]);
    expect(ctx.contornadas).toEqual([]);
  });

  it('ξ Aquarii não se escreve pelo nome oficial, e o clique continua a achá-la por ele', () => {
    const { ctx, rotulos } = bancada();
    const estrela = rotulo('Bunda', 'Bunda', 0.3, 0.4, 10);
    rotulos.draw([estrela]);
    expect(ctx.pintadas.map((p) => p.texto)).toContain('ξ Aqr');
    expect(estrela.name).toBe('Bunda');
  });
});

describe('os DOIS canais, ícone e texto (item 125, F5 · T1/T2/T3/T5/T7/T12)', () => {
  const corpo = (
    key: string,
    nome: string,
    classe: string,
    prioridade: number,
    extras: Partial<StarLabel> = {}
  ): StarLabel => ({
    ...rotulo(key, nome, 0.4, 0.4, prioridade),
    detalhe: classe,
    canalPrimario: classe === 'planeta' || classe === 'estrela',
    ...extras,
  });

  it('o ANEL do planeta é o do sprite: r 9,25, traço 1,5, VAZADO', () => {
    const { ctx, rotulos } = bancada();
    const terra = corpo('corpo:earth', 'Terra', 'planeta', 50, {
      comAnel: true,
      corDoAnel: '#09C',
    });
    rotulos.draw([terra]);
    expect(ctx.aneis.length).toBe(1);
    expect(ctx.aneis[0].r).toBeCloseTo(9.25, 6);
    expect(ctx.aneis[0].largura).toBeCloseTo(1.5, 6);
    expect(ctx.aneis[0].cor).toBe('#09C');
    // o miolo escuro morreu com a forma: nenhum preenchimento
    expect(ctx.preenchimentos.conta).toBe(0);
  });

  it('o anel dos MENORES é o pequeno e BRANCO', () => {
    const { ctx, rotulos } = bancada();
    const lua = corpo('corpo:titan', 'Titã', 'lua', 25, {
      comAnel: true,
      corDoAnel: '#D5C187',
    });
    rotulos.draw([lua]);
    expect(ctx.aneis.length).toBe(1);
    expect(ctx.aneis[0].r).toBeCloseTo(7.25, 6);
    expect(ctx.aneis[0].cor).toBe('#fff');
  });

  it('T7: a estrela do céu não tem ícone — e não tem risco (T12)', () => {
    const { ctx, rotulos } = bancada();
    rotulos.draw([rotulo('star:sirius', 'Sirius', 0.4, 0.4, 10)]);
    expect(ctx.pintadas.some((p) => p.texto === 'Sirius')).toBe(true);
    expect(ctx.aneis.length).toBe(0);
    expect(ctx.riscos.length).toBe(0);
  });

  it('ÍCONE SEM TEXTO e TEXTO SEM ÍCONE — os dois canais separados', () => {
    const soIcone = bancada();
    soIcone.rotulos.draw([
      corpo('corpo:earth', 'Terra', 'planeta', 50, { comAnel: true, icone: true }),
    ]);
    expect(soIcone.ctx.aneis.length).toBe(1);
    expect(soIcone.ctx.pintadas.filter((p) => p.texto !== '').length).toBe(0);

    const soTexto = bancada();
    soTexto.rotulos.draw([corpo('corpo:earth', 'Terra', 'planeta', 50)]);
    expect(soTexto.ctx.aneis.length).toBe(0);
    expect(soTexto.ctx.pintadas.some((p) => p.texto === 'Terra')).toBe(true);
    expect(soTexto.ctx.riscos.length).toBe(0);
  });

  it('cada canal usa o ALFA DELE (o fio que a F2 deixou esticado)', () => {
    const { ctx, rotulos } = bancada();
    rotulos.draw([
      corpo('corpo:earth', 'Terra', 'planeta', 50, {
        comAnel: true,
        alfaDoIcone: 0.75,
        alfaDoTexto: 0.2,
      }),
    ]);
    // 0,95 de fora × o alfa de dentro de cada canal
    expect(ctx.aneis[0].alfa).toBeCloseTo(0.95 * 0.75, 6);
    const nome = ctx.pintadas.find((p) => p.texto === 'Terra');
    expect(nome?.alfa).toBeCloseTo(0.95 * 0.2, 6);
  });

  it('T13: o pixel inteiro sai pela PARIDADE do lado da janela', () => {
    // 480,7 px de âncora nas duas janelas: lado ÍMPAR trunca (480), lado
    // PAR arredonda (481). O texto da estrela começa 12 px à direita disso.
    const impar = bancada(1201, 901);
    impar.rotulos.draw([rotulo('star:a', 'A', 480.7 / 1201, 360.4 / 901, 10)]);
    const naImpar = impar.ctx.pintadas.find((p) => p.texto === 'A');
    expect(naImpar?.x).toBe(480 + 12);
    expect(naImpar?.y).toBe(360);

    const par = bancada(1200, 900);
    par.rotulos.draw([rotulo('star:a', 'A', 480.7 / 1200, 360.4 / 900, 10)]);
    const naPar = par.ctx.pintadas.find((p) => p.texto === 'A');
    expect(naPar?.x).toBe(481 + 12);
    expect(naPar?.y).toBe(360);
  });

  it('o HOVER escala o ícone em 1,2 (o `scale(1.2)` da folha deles)', () => {
    const parado = bancada();
    parado.rotulos.draw([corpo('corpo:earth', 'Terra', 'planeta', 50, { comAnel: true })]);
    const apontado = bancada();
    apontado.rotulos.draw([
      corpo('corpo:earth', 'Terra', 'planeta', 50, { comAnel: true, apontado: true }),
    ]);
    expect(apontado.ctx.aneis[0].r / parado.ctx.aneis[0].r).toBeCloseTo(1.2, 6);
  });
});

describe('o detalhe "classe · distância" só no corpo focado (item 125, F5)', () => {
  const comDistancia = (key: string, nome: string, x: number, p?: number): StarLabel => ({
    ...rotulo(key, nome, x, 0.4, p),
    detalhe: 'planeta',
    canalPrimario: true,
    distPc: 0.00002,
  });

  it('o corpo comum escreve SÓ o nome; o focado escreve os dois', () => {
    const { ctx, rotulos } = bancada();
    rotulos.draw([comDistancia('corpo:earth', 'Terra', 0.3, 50)]);
    const comuns = ctx.pintadas.map((p) => p.texto).filter((t) => t !== '');
    expect(comuns).toEqual(['Terra']);

    const outro = bancada();
    outro.rotulos.draw([comDistancia('corpo:earth', 'Terra', 0.3, 201)]);
    const focado = outro.ctx.pintadas.map((p) => p.texto).filter((t) => t !== '');
    expect(focado.length).toBe(2);
    expect(focado[0]).toBe('Terra');
    expect(focado[1]).toContain('planeta');
  });

  it('o FILME não é tocado: sem prioridade, o detalhe fica', () => {
    const { ctx, rotulos } = bancada();
    const doFilme: StarLabel = {
      ...rotulo('star:betelgeuse', 'Betelgeuse', 0.3, 0.4),
      detalhe: undefined,
      spect: 'M2Ib',
      distPc: 15.2,
    };
    rotulos.draw([doFilme]);
    const escritos = ctx.pintadas.map((p) => p.texto).filter((t) => t !== '');
    expect(escritos.length).toBe(2);
    expect(escritos[1]).toContain('M2Ib');
  });
});

// ============================================================
// O NOME QUE ESTÁ SAINDO É IMAGEM, NÃO OCUPANTE (item 115, bloco B).
//
// A rampa de 250/750 ms devolve à pintura o rótulo que a régua de
// relevância CORTOU, para ele esvair em vez de sumir num quadro. A lei
// que faz disso o COMO e não o QUEM mora aqui: o `saindo` pinta e não
// reserva vaga, não vira alvo de clique e não guarda lado. Apagar a
// porta do `saindo` no desenho faz os três vereditos abaixo reprovarem.
// ============================================================
describe('o nome que sai pinta, mas não ocupa (item 115)', () => {
  it('pinta na tela como qualquer outro', () => {
    const { ctx, rotulos } = bancada();
    const indo = rotulo('star:indo', 'INDO', 0.4, 0.4);
    indo.saindo = true;
    rotulos.draw([indo]);
    expect(ctx.pintadas.map((p) => p.texto)).toContain('INDO');
  });

  it('não reserva a vaga: o vizinho VIVO entra por cima dele', () => {
    const { rotulos } = bancada();
    // o de saída pesa MAIS e mesmo assim cede: quem está escondido não
    // derruba ninguém (F3 · P9), e é essa linha que impede a rampa de
    // virar régua
    const indo = rotulo('star:indo', 'INDO', 0.4, 0.4, 50);
    indo.saindo = true;
    indo.cortadoPelaRegua = true;
    const vivo = rotulo('star:vivo', 'VIVO', 0.4, 0.4, 10);
    rotulos.draw([indo, vivo]);
    expect(vivo.desenhado).toBe(true);
  });

  it('não vira alvo de clique: quem perdeu a vaga não é alvo', () => {
    const { rotulos } = bancada();
    // os dois no mesmo pixel: o de peso menor perde e, perdendo, sai da
    // lista única do clique (pendência 30) e não guarda lado
    const indo = rotulo('star:indo', 'INDO', 0.4, 0.4, 5);
    const fica = rotulo('star:fica', 'FICA', 0.4, 0.4, 100);
    rotulos.draw([indo, fica]);
    expect(indo.desenhado).toBe(false);
    expect(indo.perdeuAVaga).toBe(true);
    expect(indo.ladoEsquerdo).toBeUndefined();
    expect(fica.desenhado).toBe(true);
  });
});

// ============================================================
// A8 — O PRODUTO DAS DUAS CAMADAS chega ao PIXEL (item 125, F2).
//
// A conta das camadas mora em `world/labels.ts` e é julgada lá. O que se
// prova aqui é o último elo: que o desenho pinta o TEXTO com o produto e
// que o anel/risco fica na camada de fora — o canal de ícone é da F5.
// ============================================================
describe('A8 — o texto pinta o produto das duas camadas', () => {
  it('o nome sai com `opacity × alfaDoTexto`, e o ausente vale 1', () => {
    const { ctx, rotulos } = bancada();
    const l = rotulo('corpo:earth', 'Terra', 0.5, 0.5);
    l.opacity = 0.8;
    l.alfaDoTexto = 0.35;
    rotulos.draw([l]);
    const nome = ctx.pintadas.find((p) => p.texto === 'TERRA')!;
    expect(nome.alfa).toBeCloseTo(0.8 * 0.35, 12);

    // SEM O CAMPO vale 1: quem não passou pela tabela pinta com a
    // opacidade de fora, pixel a pixel.
    const { ctx: ctx2, rotulos: r2 } = bancada();
    const semCanal = rotulo('corpo:earth', 'Terra', 0.5, 0.5);
    semCanal.opacity = 0.8;
    r2.draw([semCanal]);
    expect(ctx2.pintadas.find((p) => p.texto === 'TERRA')!.alfa).toBeCloseTo(0.8, 12);
    // SABOTAGEM QUE ISTO MORDE: pintar só `opacity` (ou só o alfa do
    // canal) muda o primeiro número e deixa o segundo igual.
  });

  it('o alfa do canal entra na ASSINATURA — o fade não congela no atalho', () => {
    const { ctx, rotulos } = bancada();
    const l = rotulo('corpo:earth', 'Terra', 0.5, 0.5);
    l.opacity = 0.8;
    l.alfaDoTexto = 0.35;
    rotulos.draw([l]);
    const primeiro = ctx.pintadas.find((p) => p.texto === 'TERRA')!.alfa;
    // mesmo pixel, mesma opacidade de fora, SÓ o canal de dentro andou
    const l2 = rotulo('corpo:earth', 'Terra', 0.5, 0.5);
    l2.opacity = 0.8;
    l2.alfaDoTexto = 0.75;
    rotulos.draw([l2]);
    const segundo = ctx.pintadas.find((p) => p.texto === 'TERRA')!.alfa;
    expect(segundo).not.toBeCloseTo(primeiro, 6);
    expect(segundo).toBeCloseTo(0.8 * 0.75, 12);
    // SABOTAGEM QUE ISTO MORDE: tirar `alfaDoTexto` da assinatura faz o
    // segundo desenho ser pulado e os dois números coincidirem.
  });
});

// ============================================================
// A QUADTREE DA COLISÃO (item 125, F3 · P5/P6/P7) — a estrutura do
// `LabelQuadtree` do NASA Eyes, com os literais dele.
//
// Estes vereditos são os únicos do arquivo que olham a estrutura por
// dentro, e é deliberado: a fase inteira é "adote a quadtree deles", e
// uma varredura linear com o nome de árvore passaria em todo teste de
// comportamento. O que se cobra aqui são os NÚMEROS (8 valores por nó,
// profundidade 8, colapso em 4) e a lei de descida (um valor só desce
// para o filho que o CONTENHA inteiro).
// ============================================================
describe('a quadtree — a estrutura, com os números deles', () => {
  const caixa = (x: number, y: number, lado = 2) => ({
    left: x, right: x + lado, top: y, bottom: y + lado,
  });

  it('os literais são 8 valores por nó, profundidade 8 e colapso em 4', () => {
    expect(VALORES_POR_NO).toBe(8);
    expect(PROFUNDIDADE_MAXIMA).toBe(8);
    expect(JULGAMENTOS_POR_QUADRO).toBe(20);
  });

  it('acha quem cruza e ignora quem não cruza — o contrato mínimo', () => {
    const arvore = new QuadtreeDeRotulos(1000, 1000);
    arvore.inserir('a', 'a', caixa(10, 10));
    arvore.inserir('b', 'b', caixa(900, 900));
    expect(arvore.consultar(caixa(11, 11), []).map((v) => v.nome)).toEqual(['a']);
    expect(arvore.consultar(caixa(500, 500), [])).toEqual([]);
    expect(arvore.tamanho).toBe(2);
  });

  it('NOVE valores no mesmo canto estouram o nó — e todos continuam achados', () => {
    // a prova de que a subdivisão não PERDE ninguém: é o defeito clássico
    // de quadtree, e ele some em silêncio (um nome deixa de derrubar o
    // vizinho e a tela ganha uma sobreposição que ninguém explica)
    const arvore = new QuadtreeDeRotulos(1000, 1000);
    for (let i = 0; i < 9; i++) arvore.inserir(`v${i}`, `v${i}`, caixa(10 + i, 10));
    expect(arvore.tamanho).toBe(9);
    const achados = arvore.consultar({ left: 0, right: 100, top: 0, bottom: 100 }, []);
    expect(achados.length).toBe(9);
    // e a busca larga acha os nove pelos QUATRO quadrantes também
    expect(arvore.consultar({ left: 0, right: 1000, top: 0, bottom: 1000 }, []).length).toBe(9);
  });

  it('quem NÃO cabe num filho fica no pai — e continua sendo achado', () => {
    // um retângulo que cruza o meio da tela não desce: `bounds.surrounds`
    // é a lei, e um valor mal colocado num filho sumiria das consultas
    // feitas pelo filho vizinho
    const arvore = new QuadtreeDeRotulos(1000, 1000);
    for (let i = 0; i < 9; i++) arvore.inserir(`v${i}`, `v${i}`, caixa(10 + i, 10));
    arvore.inserir('meio', 'meio', { left: 400, right: 600, top: 400, bottom: 600 });
    expect(arvore.consultar(caixa(590, 590), []).map((v) => v.nome)).toEqual(['meio']);
  });

  it('remover devolve a árvore ao estado anterior — e o valor some das buscas', () => {
    const arvore = new QuadtreeDeRotulos(1000, 1000);
    for (let i = 0; i < 9; i++) arvore.inserir(`v${i}`, `v${i}`, caixa(10 + i, 10));
    for (let i = 0; i < 9; i++) arvore.remover(`v${i}`);
    expect(arvore.tamanho).toBe(0);
    expect(arvore.consultar({ left: 0, right: 1000, top: 0, bottom: 1000 }, [])).toEqual([]);
    // e a árvore volta a funcionar depois do colapso
    arvore.inserir('novo', 'novo', caixa(10, 10));
    expect(arvore.consultar(caixa(11, 11), []).map((v) => v.nome)).toEqual(['novo']);
  });

  it('o COLAPSO recolhe os valores para o pai — ninguém se perde na volta', () => {
    // a árvore estoura em quatro filhos com nove valores e volta a ser um
    // nó só quando a subárvore cai abaixo de quatro (`maxValuesPerNode/2`).
    // O defeito que isto pega é o do colapso que DESCARTA em vez de
    // recolher: a árvore encolhe, as buscas ficam mudas e a colisão para
    // de acontecer sem que nada acuse.
    const arvore = new QuadtreeDeRotulos(1000, 1000);
    for (let i = 0; i < 9; i++) arvore.inserir(`v${i}`, `v${i}`, caixa(10 + i * 3, 10));
    for (let i = 0; i < 6; i++) arvore.remover(`v${i}`);
    expect(arvore.tamanho).toBe(3);
    const achados = arvore.consultar({ left: 0, right: 1000, top: 0, bottom: 1000 }, []);
    expect(achados.map((v) => v.nome).sort()).toEqual(['v6', 'v7', 'v8']);
  });

  it('inserir o mesmo nome duas vezes SUBSTITUI — a caixa nova manda', () => {
    // é assim que o rodízio atualiza a caixa de um nome que se moveu; sem
    // isto a árvore acumularia fantasmas do quadro anterior
    const arvore = new QuadtreeDeRotulos(1000, 1000);
    arvore.inserir('a', 'a', caixa(10, 10));
    arvore.inserir('a', 'a', caixa(900, 900));
    expect(arvore.tamanho).toBe(1);
    expect(arvore.consultar(caixa(11, 11), [])).toEqual([]);
    expect(arvore.consultar(caixa(901, 901), []).map((v) => v.nome)).toEqual(['a']);
  });

  it('a janela nova reconstrói a raiz — caixa de quadro velho não sobrevive', () => {
    const arvore = new QuadtreeDeRotulos(1000, 1000);
    arvore.inserir('a', 'a', caixa(10, 10));
    arvore.redimensionar(400, 300);
    expect(arvore.tamanho).toBe(0);
  });
});

// ============================================================
// O RODÍZIO E OS DOIS RETÂNGULOS (item 125, F3 · P6/P7) — vistos pelo
// desenho, que é onde eles decidem o que o visitante vê.
// ============================================================
describe('o rodízio julga 20 por quadro (item 125, F3 · P7)', () => {
  /** um nome pesado e `n` leves, todos no mesmo ponto */
  const empilhados = (n: number): StarLabel[] => [
    rotulo('corpo:sun', 'Sol', 0.5, 0.45, 100),
    ...Array.from({ length: n }, (_, i) =>
      rotulo(`star:s${String(i).padStart(2, '0')}`, `S${i}`, 0.5, 0.45, 5)
    ),
  ];

  it('num quadro só, quem ficou FORA da janela não é julgado — e continua na tela', () => {
    const { rotulos } = bancada();
    const labels = empilhados(24); // 25 nomes, janela de 20
    rotulos.draw(labels);
    const desenhados = labels.filter((l) => l.desenhado);
    // o Sol mais os CINCO que o rodízio ainda não alcançou
    expect(desenhados.length).toBe(1 + (25 - JULGAMENTOS_POR_QUADRO));
    expect(desenhados[0].key).toBe('corpo:sun');
  });

  it('no quadro seguinte a volta se completa e sobra UM', () => {
    const { rotulos } = bancada();
    const labels = empilhados(24);
    rotulos.draw(labels);
    const segundos = empilhados(24); // objetos NOVOS, como na projeção
    rotulos.draw(segundos);
    expect(segundos.filter((l) => l.desenhado).map((l) => l.key)).toEqual(['corpo:sun']);
  });

  it('quem não foi julgado MANTÉM o veredito anterior, não o perde', () => {
    const { rotulos } = bancada();
    rotulos.draw(empilhados(24));
    rotulos.draw(empilhados(24));
    // terceiro quadro: a janela cobre outros vinte, e os que ficaram de
    // fora continuam derrotados — sem isto o nome voltaria a piscar a
    // cada volta do rodízio
    const terceiros = empilhados(24);
    rotulos.draw(terceiros);
    expect(terceiros.filter((l) => l.desenhado).map((l) => l.key)).toEqual(['corpo:sun']);
  });

  it('o atalho da assinatura NÃO congela um rodízio pela metade', () => {
    // o quadro de entrada é idêntico nos dois desenhos; se o atalho
    // valesse já no segundo, os cinco não julgados ficariam na tela para
    // sempre
    const { rotulos } = bancada();
    rotulos.draw(empilhados(24));
    const segundos = empilhados(24);
    rotulos.draw(segundos);
    expect(segundos.filter((l) => l.desenhado).length).toBe(1);
  });
});

describe('dois retângulos por nome (item 125, F3 · P6)', () => {
  it('o NOME que pousa em cima da marca de outro objeto cede', () => {
    const { rotulos } = bancada(1200, 900);
    // o Sol tem a marca dele no ponto; a estrela está à ESQUERDA, e o
    // texto dela cresce para a direita, por cima da marca do Sol
    // desde a F5 a MARCA é o anel (T3): sem ícone não há retângulo de
    // âncora nenhum — o ponto do objeto tem tamanho zero, como no Eyes
    const sol = { ...rotulo('corpo:sun', 'Sol', 0.5, 0.45, 100), comAnel: true };
    const vizinha = rotulo('star:v', 'V', 0.47, 0.45, 5);
    rotulos.draw([sol, vizinha]);
    expect(sol.desenhado).toBe(true);
    expect(vizinha.desenhado).toBe(false);
    // e o inverso: longe da marca, o mesmo par convive
    const { rotulos: r2 } = bancada(1200, 900);
    const sol2 = { ...rotulo('corpo:sun', 'Sol', 0.5, 0.45, 100), comAnel: true };
    const longe = rotulo('star:v', 'V', 0.2, 0.2, 5);
    r2.draw([sol2, longe]);
    expect(longe.desenhado).toBe(true);
  });

  it('a marca NÃO é quem perde: dois objetos vizinhos guardam os dois ícones', () => {
    // entrada só-ícone (item 89): a marca é o rótulo, e aí sim ela
    // disputa — dois ícones no mesmo pixel não podem ficar os dois
    const { rotulos } = bancada();
    const a = { ...rotulo('corpo:a', 'A', 0.5, 0.45, 50), icone: true };
    const b = { ...rotulo('corpo:b', 'B', 0.5, 0.45, 25), icone: true };
    rotulos.draw([a, b]);
    expect(a.desenhado).toBe(true);
    expect(b.desenhado).toBe(false);
  });
});

describe('os retângulos são do CANVAS, não do dispositivo', () => {
  it('o mesmo quadro em dpr 2 decide igual — a árvore não dobra de lado', () => {
    const janela = globalThis.window as unknown as { devicePixelRatio: number };
    const labels1 = aberturaDoAtlas();
    janela.devicePixelRatio = 1;
    new LabelCanvas(canvasFalso()).draw(labels1);
    const labels2 = aberturaDoAtlas();
    janela.devicePixelRatio = 2;
    new LabelCanvas(canvasFalso()).draw(labels2);
    janela.devicePixelRatio = 1;
    expect(labels2.map((l) => l.desenhado)).toEqual(labels1.map((l) => l.desenhado));
  });
});

// ============================================================
// A CAIXA JULGADA SAI NO OBJETO (item 125, F3) — o contrato que o juiz
// de imagem do `atlas-smoke` lê. Sem ele o juiz teria de recalcular a
// geometria por fora, com a fonte, o lado e a largura do texto: uma
// segunda régua, que mede a cópia e não a tela.
// ============================================================
describe('a caixa da disputa viaja no rótulo', () => {
  it('quem disputou tem caixa; quem está fora da disputa NÃO tem', () => {
    const { rotulos } = bancada(1200, 900);
    const vivo = rotulo('corpo:sun', 'Sol', 0.5, 0.45, 100);
    const cedido = { ...rotulo('corpo:x', 'X', 0.3, 0.3, 50), causaDoSumico: 'tamanho' as const };
    const apagado = { ...rotulo('corpo:y', 'Y', 0.7, 0.3, 50), opacity: 0.01 };
    rotulos.draw([vivo, cedido, apagado]);
    expect(vivo.caixaDaDisputa).toBeDefined();
    expect(vivo.caixaDaDisputa!.right).toBeGreaterThan(vivo.caixaDaDisputa!.left);
    expect(vivo.caixaDaDisputa!.folga).toBe(8);
    expect(cedido.caixaDaDisputa).toBeUndefined();
    expect(apagado.caixaDaDisputa).toBeUndefined();
    // e a MARCA viaja junto (item 132): é oponente de todo mundo, e o
    // juiz precisa dela para achar quem venceu um nome cortado
    expect(vivo.caixaDaMarca).toBeDefined();
    expect(vivo.caixaDaMarca!.folga).toBe(2);
    // sem anel a marca é o PONTO do objeto, de tamanho (0,0) como no Eyes
    expect(vivo.caixaDaMarca!.right).toBe(vivo.caixaDaMarca!.left);
    expect(cedido.caixaDaMarca).toBeUndefined();
    expect(apagado.caixaDaMarca).toBeUndefined();
  });

  it('NENHUM par de caixas desenhadas se sobrepõe — a lei nova, medida', () => {
    const { rotulos } = bancada(1200, 900);
    const labels = aberturaCheia();
    rotulos.draw(labels);
    rotulos.draw(labels); // a volta do rodízio
    const naTela = labels.filter((l) => l.desenhado).map((l) => l.caixaDaDisputa!);
    expect(naTela.length).toBeGreaterThan(1);
    for (let i = 0; i < naTela.length; i++) {
      for (let j = i + 1; j < naTela.length; j++) {
        const a = naTela[i];
        const b = naTela[j];
        const cruza =
          a.right > b.left && a.left < b.right && a.bottom > b.top && a.top < b.bottom;
        expect(cruza, `caixas ${i} e ${j} se sobrepõem`).toBe(false);
      }
    }
  });

  it('quem PERDEU tem, no mesmo espaço, um desenhado que o vence', () => {
    const { rotulos } = bancada(1200, 900);
    const labels = aberturaCheia();
    rotulos.draw(labels);
    rotulos.draw(labels);
    const naTela = labels.filter((l) => l.desenhado);
    const perdedores = labels.filter((l) => l.perdeuAVaga && l.caixaDaDisputa);
    expect(perdedores.length).toBeGreaterThan(0);
    for (const p of perdedores) {
      const c = p.caixaDaDisputa!;
      const vencedor = naTela.find((v) => {
        const b = v.caixaDaDisputa!;
        return (
          c.right + c.folga > b.left && c.left - c.folga < b.right
          && c.bottom + c.folga > b.top && c.top - c.folga < b.bottom
        );
      });
      expect(vencedor, `${p.key} perdeu para ninguém`).toBeDefined();
    }
  });

  it('e a caixa sobrevive ao quadro pulado pela assinatura', () => {
    const { rotulos } = bancada(1200, 900);
    const primeiro = [rotulo('corpo:sun', 'Sol', 0.5, 0.45, 100)];
    rotulos.draw(primeiro);
    rotulos.draw([rotulo('corpo:sun', 'Sol', 0.5, 0.45, 100)]);
    const terceiro = [rotulo('corpo:sun', 'Sol', 0.5, 0.45, 100)];
    rotulos.draw(terceiro); // este sai pelo atalho: objetos NOVOS
    expect(terceiro[0].caixaDaDisputa).toEqual(primeiro[0].caixaDaDisputa);
  });
});

// ============================================================
// §4 ENCOBRIMENTO — o nome que o globo esconde (item 125, F4 · O1-O5).
//
// Ele é o TERCEIRO estado desta bancada, e não existia antes: não é
// candidato (não entra na árvore, não ocupa vaga, não recebe clique) e
// mesmo assim PINTA, porque a rampa de 750 ms corre sobre o globo. No
// Eyes é o `<div>` com `hidden`: alfa a zero em 750 ms,
// `pointer-events: none`, desenhando onde estava.
// ============================================================
describe('F4 — o nome ocluído pinta sem ocupar', () => {
  /** o mesmo rótulo, marcado como o produtor o entrega quando o globo o pega */
  const atrasDoGlobo = (l: StarLabel): StarLabel => ({
    ...l,
    causaDoSumico: 'oclusao',
    saindo: true,
    opacity: 0.5,
  });

  it('PINTA a rampa, mas não é alvo de clique nem tem caixa julgada', () => {
    const { rotulos, ctx } = bancada(1200, 900);
    const preso = atrasDoGlobo(rotulo('corpo:x', 'Sol', 0.5, 0.45, 100));
    rotulos.draw([preso]);
    expect(ctx.pintadas.map((p) => p.texto)).toContain('Sol');
    // ...com a tinta da rampa, não com a cheia
    expect(ctx.pintadas.find((p) => p.texto === 'Sol')!.alfa).toBeCloseTo(0.5, 10);
    // e nada mais: sem clique, sem caixa, sem veredito de disputa
    expect(preso.desenhado).toBe(false);
    expect(preso.caixaDaDisputa).toBeUndefined();
    expect(preso.perdeuAVaga).toBe(false);
  });

  it('NÃO reserva espaço: o vizinho mais fraco no mesmo lugar continua na tela', () => {
    const { rotulos } = bancada(1200, 900);
    // dois nomes no MESMO ponto: o forte (peso 100) e o fraco (peso 25)
    const forte = rotulo('corpo:sun', 'Sol', 0.5, 0.45, 100);
    const fraco = rotulo('corpo:moon', 'Lua', 0.5, 0.45, 25);
    rotulos.draw([forte, fraco]);
    expect(forte.desenhado).toBe(true);
    expect(fraco.desenhado).toBe(false); // a lei de sempre: quem colide some
    // agora o forte está atrás de um globo — ele sai da árvore, e a vaga
    // que ele ocupava fica livre para o fraco
    const { rotulos: outro } = bancada(1200, 900);
    const escondido = atrasDoGlobo(rotulo('corpo:sun', 'Sol', 0.5, 0.45, 100));
    const livre = rotulo('corpo:moon', 'Lua', 0.5, 0.45, 25);
    outro.draw([escondido, livre]);
    expect(livre.desenhado).toBe(true);
    expect(escondido.desenhado).toBe(false);
  });

  it('a MARGEM da composição continua valendo — ocluído no rodapé não pinta', () => {
    // a causa de fora não é passe livre: quem cai na faixa do HUD não
    // desenha, ocluído ou não
    const { rotulos, ctx } = bancada(1200, 900);
    rotulos.draw([atrasDoGlobo(rotulo('corpo:sun', 'Sol', 0.5, 0.95, 100))]);
    expect(ctx.pintadas).toHaveLength(0);
  });
});

// ============================================================
// O ACENTO DA SELEÇÃO (C5 do plano de motion · U29–U30) — 200 ms no
// anel do corpo que ACABOU de virar o alvo, nunca no que já nasceu em
// foco (a abertura do Atlas não é uma escolha do visitante).
// ============================================================
describe('o acento da seleção (U29–U30): sobe cheio e some em 200 ms', () => {
  it('a curva pura: cheia ao nascer, ZERO antes de começar e depois da janela', () => {
    expect(acentoDaSelecao(0)).toBeCloseTo(1, 6);
    const meio = acentoDaSelecao(DURACAO_DO_ACENTO_MS / 2);
    expect(meio).toBeGreaterThan(0);
    expect(meio).toBeLessThan(1);
    expect(acentoDaSelecao(DURACAO_DO_ACENTO_MS)).toBe(0);
    expect(acentoDaSelecao(DURACAO_DO_ACENTO_MS + 50)).toBe(0);
    expect(acentoDaSelecao(-1)).toBe(0);
    // a janela que a entrega pede é 180–220 ms
    expect(DURACAO_DO_ACENTO_MS).toBeGreaterThanOrEqual(180);
    expect(DURACAO_DO_ACENTO_MS).toBeLessThanOrEqual(220);
  });

  it('o anel só ganha o acento quando o ALVO TROCA — nunca no primeiro quadro (nascer não é escolher)', () => {
    const { ctx, rotulos } = bancada();
    // 201 é `PRIORIDADE_DO_ROTULO.foco` (world/labels.ts) — o mesmo
    // literal que os outros testes deste arquivo já usam para o foco
    const terra = { ...rotulo('corpo:earth', 'Terra', 0.4, 0.4, 201), comAnel: true };
    rotulos.draw([terra]);
    // PRIMEIRA seleção observada: só o anel de sempre — nascer não é
    // escolher
    expect(ctx.aneis.length).toBe(1);

    const marte = { ...rotulo('corpo:mars', 'Marte', 0.6, 0.6, 201), comAnel: true };
    const semFoco = { ...terra, prioridade: 50 };
    rotulos.draw([semFoco, marte]);
    // Terra perdeu o foco: continua com um anel, sem acento
    const deTerra = ctx.aneis.filter((a) => a.x === 480 && a.y === 480);
    expect(deTerra.length).toBe(1);
    // Marte ACABOU de virar o alvo: ganha um segundo traço âmbar por
    // cima do anel de sempre, no mesmo ponto
    const deMarte = ctx.aneis.filter((a) => a.x === 720 && a.y === 720);
    expect(deMarte.length).toBe(2);
    expect(deMarte[1].cor).toBe('#e2b872');
  });

  it('"reduzir movimento" LIGADO no meio apaga o acento no quadro seguinte — e a próxima escolha volta a acender', () => {
    const { ctx, rotulos } = bancada();
    const terra = { ...rotulo('corpo:earth', 'Terra', 0.4, 0.4, 201), comAnel: true };
    const marte = { ...rotulo('corpo:mars', 'Marte', 0.6, 0.6, 201), comAnel: true };
    const netuno = { ...rotulo('corpo:neptune', 'Netuno', 0.3, 0.7, 201), comAnel: true };
    rotulos.draw([terra]);
    // Marte vira o alvo: o acento acende e o relógio dele começa
    rotulos.draw([{ ...terra, prioridade: 50 }, marte]);
    expect(ctx.aneis.filter((a) => a.x === 720 && a.y === 720).length).toBe(2);
    const relogio = relogioEmCurso.atual;
    expect(relogio?.playState).toBe('running');

    // A PREFERÊNCIA LIGA NO MEIO: `assentarTudo` (movimentoDaGaveta.ts)
    // termina toda animação viva, inclusive este relógio.
    relogio?.finish();
    ctx.aneis.length = 0;
    rotulos.draw([{ ...terra, prioridade: 50 }, marte]);
    // o quadro REPINTOU (a assinatura perdeu o sufixo do acento) e Marte
    // ficou só com o anel de sempre — posição e alvo do clique intactos
    const marteDepois = ctx.aneis.filter((a) => a.x === 720 && a.y === 720);
    expect(marteDepois.length).toBe(1);
    expect(marteDepois[0].cor).not.toBe('#e2b872');
    expect(marte.desenhado).toBe(true);

    // DESLIGAR a preferência não repete a escolha antiga: o mesmo alvo,
    // mais um quadro, e nenhum acento nasce
    ctx.aneis.length = 0;
    rotulos.draw([{ ...terra, prioridade: 50 }, { ...marte }]);
    expect(ctx.aneis.filter((a) => a.cor === '#e2b872').length).toBe(0);

    // A PRÓXIMA ESCOLHA volta a animar normalmente
    ctx.aneis.length = 0;
    rotulos.draw([{ ...terra, prioridade: 50 }, { ...marte, prioridade: 50 }, netuno]);
    const deNetuno = ctx.aneis.filter((a) => a.x === 360 && a.y === 840);
    expect(deNetuno.length).toBe(2);
    expect(deNetuno[1].cor).toBe('#e2b872');
    expect(relogioEmCurso.atual).not.toBe(relogio);
    expect(relogioEmCurso.atual?.playState).toBe('running');
  });
});
