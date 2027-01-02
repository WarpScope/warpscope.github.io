import { escalaDaUi } from '../lib/uiScale';
import { semMovimento } from '../hooks/useGavetas';
import { relogio } from '../hooks/movimentoDaGaveta';
import { idiomaAtual, t } from '../lib/idioma';
import { UA_POR_PC, notaDeDistancia } from '../lib/unidades';
import { numeroDoIdioma } from '../three/tempoDoAtlas';
import { CHAVE_DE_CORPO } from '../three/atlasConfig';
import {
  OPACIDADE_MINIMA_DO_ROTULO,
  PRIORIDADE_DO_ROTULO,
  ordemDaDisputa,
} from '../three/world/labels';
import type { MarcaNaTela } from '../three/cinematic/amostra';
import type { CaixaDaDisputa, StarLabel } from '../three/world/labels';
import type { RotuloComVaga } from '../three/world/rotulos3d';
import { carregarFonte } from './telaDeCarga/rotulos';

interface Rect {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

/**
 * A QUADTREE DA COLISÃO (item 125, F3 · P5) — os literais do
 * `LabelQuadtree`/`Quadtree` do NASA Eyes.
 *
 * `Quadtree(viewport, maxValuesPerNode = 8)`: a raiz tem o tamanho do
 * viewport; um nó estoura em quatro filhos quando passa de **8** valores
 * e **para de subdividir em `depth >= 8`**; um valor só desce para um
 * filho que o CONTENHA INTEIRO, senão fica no nó em que está; a árvore
 * colapsa de volta quando a soma da subárvore cai abaixo de
 * `maxValuesPerNode / 2` (= 4); e a raiz é reconstruída quando o
 * viewport muda de tamanho.
 *
 * O QUE ELA SUBSTITUI: a varredura linear de `occupied` — um `some()`
 * sobre a lista inteira dos já colocados, por candidato, por quadro.
 * Com o orçamento de dez nomes revogado (item 125, F3) a lista deixou de
 * ter teto, e uma varredura quadrática sobre "todo mundo que projetou"
 * é exatamente o que a estrutura deles existe para não fazer.
 *
 * AS COORDENADAS SÃO AS DO CANVAS, em px CSS — as mesmas de
 * `this.width`/`this.height` e do `ctx` já escalado por `dpr`. Guardar
 * px de dispositivo aqui daria uma árvore com o dobro do lado num Mac e
 * o mesmo desenho colidindo diferente por monitor.
 */
export const VALORES_POR_NO = 8;
export const PROFUNDIDADE_MAXIMA = 8;

/** um retângulo na árvore e de quem ele é (P6: dois por nome) */
interface ValorDaArvore {
  /** `<chave>` para o ícone, `<chave>-texto` para o nome */
  nome: string;
  /** a chave do rótulo dono dos dois retângulos */
  dono: string;
  r: Rect;
}

class NoDaArvore {
  readonly valores: ValorDaArvore[] = [];
  filhos: NoDaArvore[] | null = null;
  readonly bounds: Rect;
  readonly profundidade: number;
  readonly pai: NoDaArvore | null;
  constructor(bounds: Rect, profundidade: number, pai: NoDaArvore | null) {
    this.bounds = bounds;
    this.profundidade = profundidade;
    this.pai = pai;
  }
}

/** `a` contém `b` INTEIRO — a condição de descida (`bounds.surrounds`) */
function contem(a: Rect, b: Rect): boolean {
  return a.left <= b.left && a.right >= b.right && a.top <= b.top && a.bottom >= b.bottom;
}

export class QuadtreeDeRotulos {
  private raiz: NoDaArvore;
  private largura: number;
  private altura: number;
  /** em que nó vive cada retângulo — é o que faz a remoção ser O(1) */
  private readonly onde = new Map<string, NoDaArvore>();

  constructor(largura: number, altura: number) {
    this.largura = largura;
    this.altura = altura;
    this.raiz = this.novaRaiz();
  }

  private novaRaiz(): NoDaArvore {
    return new NoDaArvore(
      { left: 0, top: 0, right: this.largura, bottom: this.altura },
      0,
      null
    );
  }

  /** quantos retângulos a árvore guarda — a régua dos testes */
  get tamanho(): number {
    return this.onde.size;
  }

  redimensionar(largura: number, altura: number): void {
    if (largura === this.largura && altura === this.altura) return;
    this.largura = largura;
    this.altura = altura;
    this.raiz = this.novaRaiz();
    this.onde.clear();
  }

  inserir(nome: string, dono: string, r: Rect): void {
    this.remover(nome);
    let no = this.raiz;
    for (;;) {
      const filho = no.filhos?.find((f) => contem(f.bounds, r));
      if (!filho) break;
      no = filho;
    }
    no.valores.push({ nome, dono, r });
    this.onde.set(nome, no);
    this.talvezDividir(no);
  }

  remover(nome: string): void {
    const no = this.onde.get(nome);
    if (!no) return;
    const i = no.valores.findIndex((v) => v.nome === nome);
    if (i >= 0) no.valores.splice(i, 1);
    this.onde.delete(nome);
    this.talvezColapsar(no);
  }

  /** os retângulos que cruzam `r` — a consulta da disputa */
  consultar(r: Rect, saida: ValorDaArvore[]): ValorDaArvore[] {
    this.varrer(this.raiz, r, saida);
    return saida;
  }

  private varrer(no: NoDaArvore, r: Rect, saida: ValorDaArvore[]): void {
    for (const v of no.valores) if (intersects(v.r, r, 0)) saida.push(v);
    if (!no.filhos) return;
    for (const f of no.filhos) if (intersects(f.bounds, r, 0)) this.varrer(f, r, saida);
  }

  private talvezDividir(no: NoDaArvore): void {
    if (no.filhos || no.valores.length <= VALORES_POR_NO) return;
    if (no.profundidade >= PROFUNDIDADE_MAXIMA) return;
    const { left, top, right, bottom } = no.bounds;
    const mx = (left + right) / 2;
    const my = (top + bottom) / 2;
    no.filhos = [
      { left, top, right: mx, bottom: my },
      { left: mx, top, right, bottom: my },
      { left, top: my, right: mx, bottom },
      { left: mx, top: my, right, bottom },
    ].map((b) => new NoDaArvore(b, no.profundidade + 1, no));
    for (let i = no.valores.length - 1; i >= 0; i--) {
      const v = no.valores[i];
      const filho = no.filhos.find((f) => contem(f.bounds, v.r));
      if (!filho) continue;
      no.valores.splice(i, 1);
      filho.valores.push(v);
      this.onde.set(v.nome, filho);
    }
    for (const f of no.filhos) this.talvezDividir(f);
  }

  private talvezColapsar(no: NoDaArvore | null): void {
    if (!no) return;
    if (no.filhos && this.contar(no) < VALORES_POR_NO / 2) {
      this.recolher(no, no);
      no.filhos = null;
    }
    this.talvezColapsar(no.pai);
  }

  private contar(no: NoDaArvore): number {
    let n = no.valores.length;
    if (no.filhos) for (const f of no.filhos) n += this.contar(f);
    return n;
  }

  private recolher(no: NoDaArvore, destino: NoDaArvore): void {
    if (!no.filhos) return;
    for (const f of no.filhos) {
      for (const v of f.valores) {
        destino.valores.push(v);
        this.onde.set(v.nome, destino);
      }
      this.recolher(f, destino);
    }
  }
}

/**
 * O RODÍZIO (item 125, F3 · P7) — `n = Math.min(this._labelNames.length,
 * 20)` no `LabelQuadtree.update` deles, começando em
 * `_labelNamesIndex % length` e avançando `(i + n) % length` no fim.
 *
 * QUEM NÃO FOI JULGADO NESTE QUADRO MANTÉM O VEREDITO ANTERIOR. É por
 * isso que a rampa de 750 ms da F2 é peça DESTA fase também: com 55
 * candidatos a volta leva três quadros (50 ms), e a tinta leva quinze
 * vezes mais que isso para sumir — a latência do rodízio não é
 * visível, e é justamente ela que faz a seleção do Eyes ficar quieta em
 * vez de recalcular tudo sessenta vezes por segundo.
 */
export const JULGAMENTOS_POR_QUADRO = 20;

/** o que a geometria do quadro apurou de um rótulo, antes da disputa */
interface PlanoDoRotulo {
  /** disputa espaço? (fora: escondido por tamanho, transparente, margem) */
  candidato: boolean;
  /**
   * PINTA MESMO SEM DISPUTAR (item 125, F4 · O1-O5) — o nome que um GLOBO
   * esconde.
   *
   * Ele não é candidato: não entra na árvore, não ocupa vaga, não vira
   * alvo de clique e não derruba vizinho. Mas TEM posição na tela e uma
   * rampa de 750 ms correndo, e é sobre o globo que essa rampa se vê —
   * no Eyes o `<div>` ocluído recebe `hidden` (alfa a zero em 750 ms,
   * `pointer-events: none`) e continua desenhando onde estava.
   *
   * Sem esta porta o `!candidato` do laço de pintura mataria a rampa e a
   * oclusão voltaria a ser o corte seco de um quadro.
   */
  pintaSemVaga: boolean;
  caixaDoIcone: Rect | null;
  caixaDoTexto: Rect | null;
  ancoraX: number;
  ancoraY: number;
  textoX: number;
  textoY: number;
  esquerda: boolean;
  larguraDoNome: number;
  peso: PesoDoRotulo;
  /**
   * O QUANTO O NOME DIRIGIDO AINDA CABE FORA DO DISCO (A5, regra do dono:
   * "esmaece sem estalo") — 1 com folga, 0 onde não cabe; multiplica o alfa
   * do nome, do detalhe e da marca. Só do quadro: sem estado, sem relógio.
   */
  alfaDaFolga: number;
}

/**
 * AS LETRAS DO CÉU (27/12/2026): mundo e lugar na serifa da casa, como o
 * nome no alto da tela e na ficha; estrela e sonda na letra do texto. Até
 * aqui a letra era a do sistema, e cada aparelho escrevia o céu de um
 * jeito. São os valores de `--fonte-display` e `--fonte-ui` (01-base.css);
 * o canvas não lê variável CSS.
 */
const SERIFA = "'Fraunces', Georgia, serif";
const TEXTO = "'Inter', system-ui, sans-serif";
/** o filme foi medido nesta, beat a beat, e fica nela (`PESOS_DO_ROTULO`) */
const DO_FILME = '"Segoe UI", Arial, sans-serif';

/**
 * UM LUGAR POR NOME (item 82, N1) — e a lei que substituiu os sete.
 *
 * O item 73 deu a cada nome SETE deslocamentos verticais × dois lados =
 * catorze vagas, com traço de até 102 px ligando o texto ao ponto. A
 * promessa era "encaixar o máximo de nomes", e ela foi cumprida: dez
 * nomes onde cabiam três. O preço foi a queixa do dono em 23/08 —
 * *"acho que precisaria ser um sistema mais inteligente"*, *"fica uma
 * confusao na tela"* —, porque catorze vagas por nome desenham uma teia
 * de traços em volta do sistema em vez de uma legenda.
 *
 * A LEI DE HOJE é a dos atlas que o dono aponta como referência (NASA
 * Eyes, Celestia, SpaceEngine): o nome nasce no lugar dele — ao lado da
 * âncora, do lado que a borda da tela permite — e se ali não couber,
 * ele SOME. Nome não se salva puxando um risco. Como a lista chega
 * ordenada pela régua de relevância (`aplicarReguaDeRelevancia`), quem
 * chega primeiro ocupa e quem some é sempre o MENOR da disputa.
 * A única exceção é a direção do filme: nomes que o roteiro declarou
 * como assunto podem procurar as antigas linhas alternativas. A exceção
 * não alcança o céu de fundo nem o Atlas.
 *
 * E O RISCO MORREU (item 125, F5 · T12). Até 01/09 o caminho SEM anel
 * — as estrelas do céu, e o corpo com a camada de ícones desligada —
 * ainda puxava um traço de 10 px na horizontal, resto do desenho
 * anterior ao item 73. No Eyes o alinhamento é `(0, 0.5)`: a caixa
 * cresce para a direita do ponto, centrada na vertical, e **não há
 * haste, não há traço** (`m08-DivComponent.js:3`). O que diz de que
 * ponto o nome fala é o ÍCONE, quando a classe tem um; quando não tem
 * (estrela: `Star → "no-icon"`, T7), o nome fala sozinho, a doze pixels
 * do ponto.
 */

/**
 * Só os nomes DIRIGIDOS pelo roteiro podem procurar outra linha. São as
 * posições antigas, já medidas no filme; o zero primeiro mantém intacto
 * todo assunto que já cabia no lugar natural.
 */
const DESLOCAMENTOS_DIRIGIDOS = [0, -34, 34, -68, 68, -102, 102] as const;
/** a linha do próprio nome — o único passo de quem só troca de lado */
const MESMA_LINHA = [0] as const;

const COR_DO_CONTORNO = 'rgba(5, 8, 15, 0.7)';

/** o que os quatro níveis do Atlas e do voo livre têm em comum */
const DA_CASA = {
  caixaAlta: false,
  pesoDoNome: '400',
  corDoNome: '#f3eee4',
  familiaDoDetalhe: TEXTO,
  tamanhoDoDetalhe: 12,
  corDoDetalhe: '#b9b2a6',
  /** o contorno escuro em volta da letra, em px; metade fica por fora (0 = sombra) */
  contorno: 2,
} as const;

/** o contorno de quem tem ÓRBITA (31/12): com o fino, a linha do próprio
 *  Plutão e a de Netuno riscavam o nome dele na abertura do Atlas */
const CONTORNO_SOBRE_A_ORBITA = 4;

/**
 * OS NÍVEIS TIPOGRÁFICOS DO CÉU (27/12/2026, direção de interface aceita
 * pelo dono; antes, a folha do NASA Eyes: caixa alta espaçada nos planetas
 * e o mesmo tamanho para todos). A hierarquia é a de um atlas impresso:
 * mundo em serifa, só com a inicial maiúscula, planeta maior que lua, o Sol
 * maior que todos; estrela menor, na letra do texto. Os tamanhos são da
 * escala da casa (12/13/14/16/18/20/24) e mudam com o aparelho (T10):
 * `grande` a partir de 1025×600.
 *
 * Os ANÉIS, os recuos e os deslocamentos continuam os do Eyes (item 125,
 * F5): anel de 20 px na cor da órbita para o planeta, de 16 px branco para
 * o resto. O `sol` é a variante dimensional do primário.
 *
 * E O `filme` É O DESENHO DE SEMPRE, pixel a pixel, deliberadamente:
 * `prioridade` ausente cai nele, e `prioridade` ausente é exatamente o
 * caso do RAMO DO FILME. As legendas do roteiro ("BETELGEUSE · M2Ib · 49,7
 * anos-luz") são identidade da casa e foram medidas beat a beat.
 */
export const PESOS_DO_ROTULO = {
  /** planeta e o que a casa marca como canal primário */
  primario: {
    ...DA_CASA,
    contorno: CONTORNO_SOBRE_A_ORBITA,
    familia: SERIFA,
    tamanho: { grande: 20, pequeno: 18 },
    /** de onde o texto começa, à direita da âncora */
    recuoDoTexto: 18,
    /** o ajuste ótico sobre o centro vertical */
    deslocamentoY: 0,
    /** o traço central do anel de 20 px (r externo 10, interno 8,5) */
    raioDoIcone: 9.25,
    /** o anel veste a cor da ÓRBITA do corpo (T4) */
    iconeBranco: false,
  },
  /** o Sol: abaixo da linha do centro, fora do risco horizontal da lente */
  sol: {
    ...DA_CASA,
    familia: SERIFA,
    tamanho: { grande: 24, pequeno: 20 },
    recuoDoTexto: 20,
    deslocamentoY: 8,
    raioDoIcone: 9.25,
    iconeBranco: false,
  },
  /** lua, anão, asteroide, cometa, exoplaneta e os lugares da galáxia */
  base: {
    ...DA_CASA,
    contorno: CONTORNO_SOBRE_A_ORBITA,
    familia: SERIFA,
    tamanho: { grande: 16, pequeno: 16 },
    recuoDoTexto: 14,
    deslocamentoY: 0,
    /** o traço central do anel pequeno de 16 px (r 8 / 6,5) */
    raioDoIcone: 7.25,
    /** `icon-circle-white-small` — branco, e não a cor do pai (T5) */
    iconeBranco: true,
  },
  /** as estrelas do céu e as sondas */
  estrela: {
    ...DA_CASA,
    familia: TEXTO,
    tamanho: { grande: 14, pequeno: 13 },
    recuoDoTexto: 12,
    deslocamentoY: 0,
    raioDoIcone: 7.25,
    iconeBranco: true,
  },
  /** o RAMO DO FILME — os números de antes da F5, intocados */
  filme: {
    familia: DO_FILME,
    tamanho: { grande: 12, pequeno: 12 },
    caixaAlta: true,
    pesoDoNome: '500',
    recuoDoTexto: 18,
    deslocamentoY: 0,
    raioDoIcone: 3.5,
    iconeBranco: false,
    corDoNome: 'rgba(240, 244, 251, 0.96)',
    familiaDoDetalhe: DO_FILME,
    tamanhoDoDetalhe: 9,
    corDoDetalhe: 'rgba(159, 176, 201, 0.88)',
    contorno: 0,
  },
} as const;

/** os prefixos de chave do que é mundo ou lugar; o resto é estrela ou sonda */
const MUNDO_OU_LUGAR = /^(corpo|cometa|exoplaneta|lugar|companheira):/;

/**
 * O QUE O CÉU ESCREVE no lugar do nome: ξ Aquarii tem um nome oficial (IAU)
 * que em português é outra palavra. A busca e a ficha continuam com ele, e
 * o rótulo também (`name` é por onde o clique acha a estrela).
 */
const NOME_NO_CEU: Readonly<Record<string, string>> = { Bunda: 'ξ Aqr' };

type PesoDoRotulo = (typeof PESOS_DO_ROTULO)[keyof typeof PESOS_DO_ROTULO];

/**
 * QUE NÍVEL ESTE RÓTULO USA — a chave é a CLASSE (T11), que chega em
 * `canalPrimario` (escrito por `projectCorpos` a partir da classe em pt-BR
 * 'planeta' e 'estrela') e no prefixo da chave do rótulo. A ESTRELA da
 * casa se separa pela chave do corpo, e não pelo `detalhe`, que chega
 * TRADUZIDO: em inglês vinha 'star' e o Sol perdia o estilo dele (02/12).
 *
 * O ASSUNTO DIRIGIDO PELO FILME fica no desenho do filme mesmo trazendo
 * `prioridade` (E4c: o corpo da casa passa inteiro pela projeção do
 * Atlas) — estrela, planeta ou lua, em caixa alta, como o filme sempre
 * os escreveu. O que a E4c muda nele é o alfa, não a letra.
 */
export function pesoVisual(label: StarLabel) {
  if (label.dirigido || label.prioridade === undefined) return PESOS_DO_ROTULO.filme;
  if (label.key === `${CHAVE_DE_CORPO}sun`) return PESOS_DO_ROTULO.sol;
  if (label.canalPrimario) return PESOS_DO_ROTULO.primario;
  return MUNDO_OU_LUGAR.test(label.key) ? PESOS_DO_ROTULO.base : PESOS_DO_ROTULO.estrela;
}

/**
 * O LIMBO DO ASSUNTO DO FILME, em fração da altura — o maior entre o disco
 * do próprio corpo e o raio do assunto inteiro (o anel que é disco). Zero
 * fora do filme.
 */
function limboDoDirigido(label: StarLabel): number {
  if (!label.dirigido) return 0;
  const discoProprio = label.discos?.find((d) => d.chave === label.key);
  return Math.max(discoProprio?.raio ?? 0, label.raioDoAssunto ?? 0);
}

/**
 * A RAMPA DO NOME QUE DEIXA DE CABER FORA DO DISCO (A5), em px CSS na
 * escala 1: o nome vai de inteiro a zero nos últimos 16 px de folga. Um
 * pixel de tremor do disco mexe ~6 % do alfa, não acende nem apaga.
 */
const RAMPA_DA_FOLGA = 16;

/**
 * O TAMANHO É DO DISPOSITIVO (T10) — a media query deles, em px CSS do
 * canvas, que é o viewport: `min-width:1025px and min-height:600px`.
 */
const LARGURA_DE_TELA_GRANDE = 1025;
const ALTURA_DE_TELA_GRANDE = 600;

/**
 * O DETALHE "classe · distância" SÓ NO CORPO FOCADO (item 125, F5 —
 * decisão pendente desde o item 82).
 *
 * O Eyes NÃO escreve nada além do nome no céu: a classe e a distância
 * moram na FICHA da entidade, que abre com um clique. A casa escrevia
 * nos dois lugares, e o preço era uma etiqueta de duas colunas em cada
 * ponto da tela. O meio-termo desta fase: o detalhe fica **onde ele
 * responde a uma pergunta viva** — o corpo que o visitante escolheu
 * seguir — e sai de todos os outros.
 *
 * O FILME NÃO É TOCADO (`prioridade === undefined`, ou o assunto
 * `dirigido`): a legenda do beat é a identidade dele, e o item 82 já
 * dizia que tirá-la exigia julgar com o filme na tela.
 */
function escreveDetalhe(label: StarLabel): boolean {
  return (
    label.dirigido === true ||
    label.prioridade === undefined ||
    label.prioridade >= PRIORIDADE_DO_ROTULO.foco
  );
}

/**
 * O ACENTO DA SELEÇÃO (C5 do plano de motion · U29–U30) — 200 ms, dentro
 * da janela de 180–220 ms que a entrega pede, e a mesma lei da regra 8
 * do experimento óptico (`docs/PLANO-MOTION-UI.md`, §7): "um efeito de
 * seleção pertence ao marcador da interface e termina rapidamente". Não
 * é um pulso: `decorridoMs` fora de `[0, DURACAO)` devolve 0 — antes de
 * nascer e depois de morrer o anel é o de sempre, pixel a pixel.
 *
 * A FORMA SEGURA O BRILHO e apaga no fim — `1 − k²`: a primeira versão,
 * `(1 − k)³`, caía para 20 % aos 80 ms, e no Chrome de verdade o anel
 * mostrava dois ou três pixels âmbar (medido, reauditoria de 11/09) — um
 * acento que ninguém vê não confirma nada. Com a curva nova ele ainda
 * vale 84 % aos 80 ms e some inteiro aos 200.
 *
 * PURA e exportada para o teste medir a curva sem montar um canvas.
 */
export const DURACAO_DO_ACENTO_MS = 200;
export function acentoDaSelecao(decorridoMs: number): number {
  if (decorridoMs < 0 || decorridoMs >= DURACAO_DO_ACENTO_MS) return 0;
  const k = decorridoMs / DURACAO_DO_ACENTO_MS;
  return 1 - k * k;
}

/** o âmbar do acento — o `--acento` da casa (01-base.css, `#e2b872`): o
 *  canvas não lê variável CSS, então o literal mora aqui, como o resto
 *  da tabela de tinta deste arquivo. A tinta é FIXA; quem esvai é o
 *  `globalAlpha`, com `acentoDaSelecao` — nunca uma cor interpolada. */
const COR_DO_ACENTO = '#e2b872';
/** quanto o anel do acento se AFASTA do anel de sempre ao longo dos
 *  200 ms, em px CSS: nasce colado (2 px) e abre até 9 px enquanto
 *  apaga — um pulso que sai do marcador, não um ícone novo nem um astro. */
const RAIO_INICIAL_DO_ACENTO = 2;
const RAIO_FINAL_DO_ACENTO = 9;

/**
 * Desenha todos os rótulos em um único canvas.
 *
 * Evita criar/mover nós DOM a 10 Hz e resolve colisões antes do desenho,
 * inclusive estrelas binárias que compartilham a mesma coordenada.
 */
export class LabelCanvas {
  private readonly context: CanvasRenderingContext2D;
  private readonly canvas: HTMLCanvasElement;
  private width = 1;
  private height = 1;
  private dpr = 1;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const context = canvas.getContext('2d', { alpha: true });
    if (!context) throw new Error(t('cena.rotulosIndisponiveis'));
    this.context = context;
    // as letras da casa chegam da rede: enquanto não chegam, vale a
    // reserva, e as larguras medidas nela não servem para a letra certa
    void Promise.all([carregarFonte(`400 20px ${SERIFA}`, 'a'), carregarFonte(`400 14px ${TEXTO}`, 'a')]).then(() => {
      this.larguras.clear();
      this.assinatura = '';
    });
  }

  private lastHadContent = false;

  /** as marcas do plano do filme (`cinematic/amostra.ts`): não disputam vaga com
   *  os nomes, ficam onde o roteiro as põe, e o próximo `draw` as pinta */
  private doFilme: readonly MarcaNaTela[] = [];

  porMarcas(marcas: readonly MarcaNaTela[]): void {
    this.doFilme = marcas;
  }

  private pintarMarcas(ctx: CanvasRenderingContext2D, k: number): void {
    const lingua = idiomaAtual() === 'en' ? 'en' : 'pt';
    const grande = this.width >= LARGURA_DE_TELA_GRANDE && this.height >= ALTURA_DE_TELA_GRANDE;
    ctx.textBaseline = 'middle';
    for (const m of this.doFilme) {
      const [x, y] = [m.x * this.width, m.y * this.height];
      const raio = (m.anel === 'radio' ? 5.5 : 10) * k;
      if (m.anel) {
        ctx.globalAlpha = m.alfa;
        ctx.shadowColor = 'rgba(0, 0, 0, 0.96)';
        ctx.shadowBlur = 5;
        ctx.beginPath();
        ctx.arc(x, y, raio, 0, Math.PI * 2);
        ctx.strokeStyle = m.anel === 'radio' ? 'rgb(148, 236, 224)' : 'rgb(255, 211, 145)';
        ctx.lineWidth = (m.anel === 'radio' ? 1.3 : 2) * k;
        ctx.stroke();
        ctx.shadowBlur = 0;
      }
      if (!m.textos) continue;
      ctx.font = m.nota ? `500 ${(grande ? 17 : 14) * k}px ${TEXTO}` : this.fonteDoNome(PESOS_DO_ROTULO.sol, k);
      ctx.fillStyle = DA_CASA.corDoNome;
      ctx.textAlign = m.nota ? 'center' : 'left';
      const [dx, dy] = m.nota ? [0, 0] : [raio * 0.9 + 6 * k, -raio - 8 * k];
      this.escrever(ctx, m.textos[lingua], x + dx, y + dy, DA_CASA.contorno * k, m.alfa);
    }
    ctx.globalAlpha = 1;
  }

  /**
   * OS RETÂNGULOS QUE O HUD JÁ OCUPA, em pixels de tela — o mesmo
   * sistema de coordenadas deste canvas, que é `inset: 0`. Quem os mede
   * e publica é o App (`AREAS_RESERVADAS`); a lista chega pronta.
   *
   * Por que existem (2026-08-14): o rótulo cedia espaço a DOIS lugares
   * do HUD escritos como fração da tela (a faixa de baixo e o canto dos
   * controles) e a mais nenhum. Painel de Ajustes, gaveta de camadas e
   * paleta de busca são caixas OPACAS que nascem no meio da direita, e
   * os nomes das estrelas eram desenhados por cima deles — em 1600×900
   * uma faixa de ~530×270 px de nome sobre painel.
   *
   * E POR QUE CRESCERAM (2026-08-20, item 56): o HUD FIXO — rodapé,
   * selo, linha de contexto — também não existia para este canvas. A
   * mesma fração de tela que o cobre numa janela de mesa erra por 15%
   * da altura num celular, onde o rodapé do Atlas vira coluna única e
   * ocupa um terço da tela.
   *
   * Fração de tela não resolve NENHUM dos dois: as peças têm largura em
   * `rem`, altura que muda com o conteúdo (a lista da busca cresce a
   * cada tecla, o selo ganha linha a cada desvio) e arranjo que troca
   * com a largura da janela. O que vale é o retângulo MEDIDO.
   */
  private reservadas: readonly Rect[] = [];

  /** Quem publica é o App; lista vazia = nenhum HUD na tela. */
  reservar(areas: readonly Rect[]): void {
    this.reservadas = areas;
    // o HUD mudou de forma: o quadro de agora não é mais o de antes,
    // ainda que os nomes estejam nos mesmos pixels (ver `assinatura`)
    this.assinatura = '';
  }

  /**
   * AS LARGURAS DE TEXTO JÁ MEDIDAS, por fonte + string (item 82, N1).
   *
   * `measureText` é a única conta cara deste arquivo — ela obriga o
   * navegador a moldar o texto — e era chamada DUAS vezes por rótulo por
   * quadro, sempre sobre as mesmas poucas dezenas de strings. O nome de
   * um corpo não muda nunca; o detalhe só muda quando a casa decimal da
   * distância anda.
   */
  private readonly larguras = new Map<string, number>();

  /**
   * O QUADRO ANTERIOR, em uma string — e a razão de ele existir (item
   * 82, N1).
   *
   * `draw` limpava 3,7 M px e repintava TUDO a cada quadro, inclusive
   * com o Atlas parado: o único atalho (`lastHadContent`) só dispara com
   * a tela SEM nome nenhum, que é justamente quando não há o que
   * economizar. A assinatura fecha o buraco certo — mesmos nomes, nos
   * mesmos pixels inteiros, com a mesma tinta e o mesmo HUD ⇒ o canvas
   * já está pintado, e repintá-lo desenharia exatamente o que está lá.
   *
   * O pixel INTEIRO é a granularidade de propósito: é o que o olho vê, e
   * é o que faz um planeta andando devagar pela efeméride repintar
   * quando ele de fato se mexe, e não sessenta vezes por segundo.
   */
  private assinatura = '';

  /**
   * QUEM SOBREVIVEU no quadro anterior — e de que LADO o texto pousou
   * (o valor; `undefined` no só-ícone, que não tem texto). Sem isto o
   * atalho da assinatura seria um defeito silencioso: a projeção cria
   * objetos NOVOS a cada quadro, e um quadro pulado os deixaria com
   * `desenhado: undefined` — que o clique lê como "pode ser alvo" (só o
   * `false` explícito é descartado). O "SOL" escrito na tela voltaria a
   * valer Fobos. Desde o item 109 o LADO viaja junto: o pintor 3D lê
   * `ladoEsquerdo` no objeto do quadro, e um quadro pulado sem a
   * lembrança o faria pintar do lado errado.
   */
  private desenhadosAntes = new Map<string, boolean | undefined>();

  /** o plano do quadro: nome e detalhe prontos, reusados na pintura */
  private readonly nomes: string[] = [];
  private readonly detalhes: string[] = [];

  /**
   * O TAMANHO DA FONTE DESTE NÍVEL, em px CSS — a media query deles
   * (T10), lida do viewport deste canvas.
   */
  private tamanhoDaFonte(peso: PesoDoRotulo): number {
    const grande =
      this.width >= LARGURA_DE_TELA_GRANDE && this.height >= ALTURA_DE_TELA_GRANDE;
    return grande ? peso.tamanho.grande : peso.tamanho.pequeno;
  }

  /** a fonte do NOME, já na escala da UI */
  private fonteDoNome(peso: PesoDoRotulo, k: number): string {
    return `${peso.pesoDoNome} ${this.tamanhoDaFonte(peso) * k}px ${peso.familia}`;
  }

  /** a fonte do DETALHE (classe · distância), já na escala da UI */
  private fonteDoDetalhe(peso: PesoDoRotulo, k: number): string {
    return `400 ${peso.tamanhoDoDetalhe * k}px ${peso.familiaDoDetalhe}`;
  }

  private medir(texto: string, fonte: string): number {
    const chave = `${fonte}\u0000${texto}`;
    const guardada = this.larguras.get(chave);
    if (guardada !== undefined) return guardada;
    this.context.font = fonte;
    const medida = this.context.measureText(texto).width;
    // O TETO, e ele é necessário: o detalhe carrega a distância VIVA e
    // inventa uma string nova a cada casa decimal que anda. Sem teto, um
    // voo longo faria o mapa crescer sem parar.
    if (this.larguras.size > 512) this.larguras.clear();
    this.larguras.set(chave, medida);
    return medida;
  }

  /**
   * O QUE ESTE QUADRO ESCREVERIA — prepara nome e detalhe de cada rótulo
   * (a pintura os reaproveita) e devolve a assinatura do conjunto.
   */
  private planejar(labels: readonly StarLabel[], k: number): string {
    this.nomes.length = 0;
    this.detalhes.length = 0;
    let assinatura = `${this.width}x${this.height}@${this.dpr}:${k}`;
    for (const label of labels) {
      const peso = pesoVisual(label);
      // a caixa alta é só do filme
      const nome = peso.caixaAlta ? label.name.toLocaleUpperCase('pt-BR') : (NOME_NO_CEU[label.name] ?? label.name);
      // o `detalhe` é dos corpos do sistema (a classe em pt-BR, que não
      // cabe no orçamento de 5 do tipo espectral); nas estrelas ele é o
      // tipo espectral — e desde a F5 ele só é ESCRITO no corpo focado e
      // no filme (`escreveDetalhe`)
      const detalhe = escreveDetalhe(label) ? detalheDoRotulo(label) : '';
      this.nomes.push(nome);
      this.detalhes.push(detalhe);
      assinatura +=
        `|${label.key},${Math.round(label.x * this.width)}` +
        `,${Math.round(label.y * this.height)},${label.opacity.toFixed(2)}` +
        `,${label.prioridade ?? ''},${label.cortadoPelaRegua ? 1 : 0}` +
        // o modo do desenho entra na assinatura (item 89): a mesma chave
        // no mesmo pixel como ÍCONE e como TEXTO são quadros diferentes
        // — sem este bit, ligar/desligar os nomes não repintaria
        `,${label.dirigido ? 1 : 0}${label.outroLado ? 'L' : ''},${label.icone ? 1 : 0},${label.comAnel ? 1 : 0}` +
        `,${label.textoInvisivel ? 1 : 0},${label.saindo ? 1 : 0}` +
        // A CAMADA DE DENTRO ENTRA NA ASSINATURA (item 125, F2 · A8): o
        // alfa do texto muda sem que o nome saia do pixel — um hover, ou
        // a rampa de 250 ms subindo de 0,05 a 0,35 — e sem este campo o
        // atalho de repintura diria "já está na tela" e congelaria o fade.
        `,${(label.alfaDoTexto ?? 1).toFixed(3)}` +
        // o LIMBO também (A5): o disco que cresce com o resto parado move o
        // nome e o esmaece — sem ele o quadro pareceria igual ao anterior
        `,${(limboDoDirigido(label) * this.height).toFixed(1)}` +
        // e a rampa do detalhe (B.0), pelo mesmo motivo do alfa do texto
        `,${label.alfaDoDetalhe?.toFixed(3) ?? ''}` +
        `,${label.corDoAnel ?? ''},${label.formaDoIcone ?? ''},${nome},${detalhe}`;
    }
    return assinatura;
  }

  /**
   * A ÁRVORE DA COLISÃO — e ela VIVE ENTRE QUADROS (item 125, F3 · P5/P7).
   *
   * Não é cache: é a memória que o rodízio exige. Só vinte nomes por
   * quadro têm as caixas atualizadas e o veredito revisto; os demais
   * disputam com a caixa que deixaram na árvore da última vez em que
   * foram julgados. Zerá-la por quadro seria voltar à varredura linear
   * com um nome pomposo.
   */
  private arvore = new QuadtreeDeRotulos(1, 1);

  /**
   * O VEREDITO POR CHAVE: `true` = perdeu a vaga. É ele que o rodízio
   * conserva entre quadros (P7) e que diz, na hora da disputa, quem está
   * escondido e portanto NÃO derruba ninguém (P9).
   */
  private readonly veredito = new Map<string, boolean>();

  /** onde o rodízio parou — o `_labelNamesIndex` deles (P7) */
  private indiceDoRodizio = 0;

  /**
   * QUANTOS QUADROS SEGUIDOS SEM UM VEREDITO MUDAR — o que autoriza o
   * atalho da assinatura a valer.
   *
   * Sem isto o atalho seria um defeito silencioso: com mais de vinte
   * nomes, dois quadros de entrada IDÊNTICA têm vereditos diferentes a
   * apurar (o rodízio ainda não deu a volta), e sair pelo atalho
   * congelaria para sempre os nomes que nunca chegaram a ser julgados.
   * O atalho só vale depois de uma volta inteira sem mudança.
   */
  private quadrosSemMudanca = 0;

  /**
   * A CAIXA JULGADA DE CADA NOME, guardada entre quadros — o mesmo motivo
   * de `desenhadosAntes` existir: no quadro pulado pelo atalho da
   * assinatura os objetos são NOVOS e a geometria não roda, e sem esta
   * memória a caixa sumiria do rótulo justamente na tela parada, que é
   * quando o juiz mede. (`StarLabel.caixaDaDisputa`.)
   */
  private readonly caixas = new Map<string, CaixaDaDisputa>();
  /** a marca de cada candidato, pelo mesmo motivo (`StarLabel.caixaDaMarca`) */
  private readonly marcas = new Map<string, CaixaDaDisputa>();
  /** o veredito do detalhe de cada dirigido, pelo mesmo motivo (`StarLabel.detalheCabe`) */
  private readonly detalhesQueCabem = new Map<string, boolean>();

  /** o plano geométrico do quadro, na ordem da lista */
  private readonly plano: PlanoDoRotulo[] = [];
  /** os rótulos deste quadro por chave — o oponente da disputa */
  private readonly porChave = new Map<string, StarLabel>();
  /** os retângulos que a consulta devolveu, reusados por quadro */
  private readonly achados: ValorDaArvore[] = [];
  /** quem já teve a caixa POSTA na árvore neste quadro */
  private readonly colocados = new Set<string>();
  /** o lado em que cada nome da lista foi POSTO da última vez, entre quadros
   *  (`undefined` = só a marca, com os nomes desligados) */
  private readonly ladoPosto = new Map<string, boolean | undefined>();
  /** o retângulo inflado da consulta, reusado (a folga vive aqui) */
  private readonly consulta: Rect = { left: 0, right: 0, top: 0, bottom: 0 };

  /** os dois retângulos deste nome saem da árvore (P9) */
  private esquecer(chave: string): void {
    this.arvore.remover(chave);
    this.arvore.remover(`${chave}-texto`);
  }

  /**
   * O ACENTO DA SELEÇÃO (U29–U30) — quatro variáveis, todas lidas e
   * escritas só por `atualizarAcentoDaSelecao` e por `anel`.
   *
   * `chaveDoFocoAnterior` começa `undefined`: é o "ainda não observei
   * nenhum quadro", o estado que faz a PRIMEIRA seleção não acender nada
   * — nascer não é escolher. Depois do primeiro quadro real ela é sempre
   * `string | null` (a chave em foco, ou nenhuma), nunca mais
   * `undefined`.
   */
  private chaveDoFocoAnterior: string | null | undefined = undefined;
  /** quem está exibindo o acento AGORA — `null` quando nenhum */
  private chaveDoAcento: string | null = null;
  /**
   * O RELÓGIO DO ACENTO — uma animação SEM ALVO (`relogio`,
   * movimentoDaGaveta.ts), na MESMA lista que "reduzir movimento" e o
   * resize já assentam, e não um `performance.now()` só deste arquivo.
   * É o que faz a preferência LIGADA NO MEIO dos 200 ms valer aqui
   * também (§4 do plano: "a preferência vale também se mudar com o app
   * aberto"): antes ela só era lida no quadro da TROCA, e o anel seguia
   * crescendo e apagando até o fim — reproduzido no Chrome visível,
   * ligando a preferência ~30 ms depois de escolher Netuno.
   */
  private relogioDoAcento: Animation | null = null;
  /** `acentoDaSelecao` já calculada NESTE quadro — `anel` e a assinatura
   *  leem o mesmo número, sem repetir a conta nem o relógio */
  private intensidadeDoAcento = 0;

  /**
   * DETECTA A TROCA DE ALVO e conserva o relógio do acento — chamada UMA
   * VEZ por quadro real, nunca dentro do laço de pintura. `semMovimento`
   * só é lido AQUI, e só no exato quadro em que a seleção muda: nunca por
   * quadro, como o contrato pede (§4 do plano de motion) — quem cobre a
   * preferência que muda DEPOIS, com o acento já correndo, é o relógio
   * (`relogioDoAcento`), sem media query nenhuma por quadro.
   */
  private atualizarAcentoDaSelecao(labels: readonly StarLabel[]): void {
    // quem carrega PRIORIDADE_DO_ROTULO.foco (201) é o alvo escolhido —
    // a mesma promoção que `director/rotulos.ts` já escreve; nenhuma
    // identidade nova precisa viajar até aqui.
    let chaveDoFoco: string | null = null;
    for (const l of labels) {
      if (l.prioridade === PRIORIDADE_DO_ROTULO.foco) {
        chaveDoFoco = l.key;
        break;
      }
    }
    const anterior = this.chaveDoFocoAnterior;
    if (
      anterior !== undefined &&
      chaveDoFoco !== null &&
      chaveDoFoco !== anterior &&
      !semMovimento()
    ) {
      this.relogioDoAcento?.cancel();
      this.chaveDoAcento = chaveDoFoco;
      this.relogioDoAcento = relogio(DURACAO_DO_ACENTO_MS);
    }
    // A SELEÇÃO É REGISTRADA SEMPRE, acenda ou não: é ela que impede a
    // preferência DESLIGADA de repetir a escolha antiga — o alvo de
    // agora já é o "anterior" do próximo quadro.
    this.chaveDoFocoAnterior = chaveDoFoco;
    this.intensidadeDoAcento = this.intensidadeDoAcentoAgora();
    // A JANELA FECHOU: o acento sai da conta sozinho, e é isso que
    // devolve a assinatura (via `sufixoDoAcento`) ao estado de sempre —
    // sem esta linha o quadro parado nunca mais voltaria a pular.
    if (this.intensidadeDoAcento === 0) this.esquecerAcento();
  }

  /**
   * QUANTO O ACENTO VALE NESTE QUADRO — lido do RELÓGIO, e não de um
   * cronômetro próprio. Terminado por `assentarTudo` (a preferência que
   * liga, a janela que muda de tamanho), ele deixa de estar `running` e
   * o acento acaba AQUI, no primeiro quadro depois do evento: a
   * assinatura perde o sufixo, o quadro repinta sem a decoração e o
   * marcador de sempre — posição, anel, colisão e alvo do clique —
   * continua exatamente onde estava.
   */
  private intensidadeDoAcentoAgora(): number {
    const relogioDoAcento = this.relogioDoAcento;
    if (this.chaveDoAcento === null || relogioDoAcento === null) return 0;
    const decorridoMs = relogioDoAcento.currentTime;
    if (relogioDoAcento.playState !== 'running' || typeof decorridoMs !== 'number') return 0;
    return acentoDaSelecao(decorridoMs);
  }

  /** O ACENTO SAI DE CENA — o relógio é CANCELADO, e não só esquecido:
   *  é ele que mantém de pé os ouvintes da preferência e do resize
   *  (`relogio`), e um app parado não pode ficar com ouvinte pendurado. */
  private esquecerAcento(): void {
    this.chaveDoAcento = null;
    this.relogioDoAcento?.cancel();
    this.relogioDoAcento = null;
  }

  /** o termo do acento na assinatura (item 82, N1) — SÓ existe enquanto
   *  ele está vivo, então o quadro parado volta a poder pular a
   *  repintura assim que os ~200 ms passam (ver `draw`). */
  private sufixoDoAcento(): string {
    return this.chaveDoAcento === null
      ? ''
      : `|acento:${this.chaveDoAcento}:${this.intensidadeDoAcento.toFixed(3)}`;
  }

  draw(labels: StarLabel[]): void {
    // vazio→vazio (60×/s fora da viagem): não limpar 3,7 M px à toa
    if (labels.length === 0 && this.doFilme.length === 0 && !this.lastHadContent) return;
    this.resizeIfNeeded();
    this.atualizarAcentoDaSelecao(labels);
    // A ESCALA DA UI (F6) alcança ESTES rótulos também. Eles são texto
    // do HUD como a legenda e o selo — só que pintados à mão, e por
    // isso fora do alcance do `font-size` da raiz. Escalam junto o
    // tamanho da fonte E a geometria que posiciona o texto (o traço, o
    // recuo, o vão e a caixa de colisão): mover só a fonte deixaria o
    // nome maior escrito por cima do próprio traço.
    // Em `ui = 1` cada produto é exato (`x * 1 === x` em IEEE754) e o
    // desenho é o de sempre, pixel a pixel.
    const k = escalaDaUi();
    // O ACENTO ENTRA NA ASSINATURA (U29–U30, o mesmo motivo da A8): sem
    // este termo o atalho abaixo prenderia o anel no meio do acento — o
    // quadro pareceria "igual ao anterior" por fora enquanto o relógio
    // dele ainda corre por dentro. Ele SÓ existe enquanto o acento está
    // vivo, então o quadro repinta durante os ~200 ms e volta a poder
    // pular assim que `sufixoDoAcento` volta a ser vazio.
    const assinatura =
      this.planejar(labels, k) +
      this.sufixoDoAcento() +
      this.doFilme.map((m) => `|${(m.x * this.width).toFixed(1)},${(m.y * this.height).toFixed(1)},${m.alfa.toFixed(2)}${m.textos?.en ?? ''}`).join('');
    const parado = assinatura === this.assinatura;
    if (
      parado &&
      this.quadrosSemMudanca >= Math.ceil(labels.length / JULGAMENTOS_POR_QUADRO)
    ) {
      // O QUADRO JÁ ESTÁ NA TELA e o rodízio já deu a volta sem mudar de
      // ideia. Só as MARCAS se reescrevem: os objetos são novos, e a
      // decisão de quem foi desenhado — e de que LADO a vaga ficou (item
      // 109) — é a mesma; a assinatura mais a volta do rodízio são
      // exatamente a prova disso.
      for (const label of labels) {
        label.desenhado = this.desenhadosAntes.has(label.key);
        label.perdeuAVaga = this.veredito.get(label.key) === true;
        label.detalheCabe = this.detalhesQueCabem.get(label.key);
        label.caixaDaDisputa = this.caixas.get(label.key);
        label.caixaDaMarca = this.marcas.get(label.key);
        const lado = this.desenhadosAntes.get(label.key);
        if (lado !== undefined) (label as RotuloComVaga).ladoEsquerdo = lado;
      }
      return;
    }
    this.assinatura = assinatura;
    const ctx = this.context;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, this.width, this.height);
    this.pintarMarcas(ctx, k);
    this.lastHadContent = labels.length > 0 || this.doFilme.length > 0;
    this.desenhadosAntes.clear();
    this.detalhesQueCabem.clear();
    if (labels.length === 0) {
      this.veredito.clear();
      this.ladoPosto.clear();
      this.caixas.clear();
    this.marcas.clear();
      this.arvore = new QuadtreeDeRotulos(this.width, this.height);
      this.quadrosSemMudanca = 0;
      return;
    }
    this.caixas.clear();
    this.marcas.clear();
    ctx.textBaseline = 'middle';
    ctx.lineCap = 'round';

    this.porChave.clear();
    this.colocados.clear();
    for (const l of labels) this.porChave.set(l.key, l);
    // o que saiu de quadro leva os retângulos junto: caixa de nome que
    // já não projeta continuaria derrubando vizinho por quadros a fio. E
    // ANTES da geometria: senão, no 1º quadro depois de um corte, o
    // assunto novo foge da caixa de quem saiu e nasce 34 px acima
    for (const chave of this.ladoPosto.keys()) {
      if (!this.porChave.has(chave)) {
        this.esquecer(chave);
        this.veredito.delete(chave);
        this.ladoPosto.delete(chave);
      }
    }

    // ── 1) A GEOMETRIA, e a primeira passada do rodízio ──────────
    // Onde cada nome pousaria, e se ele sequer disputa. A geometria roda
    // para TODOS todo quadro (no Eyes quem posiciona o `<div>` é o
    // `DivComponent`, que também roda para todos); o que o rodízio
    // limita é a ATUALIZAÇÃO DAS CAIXAS na árvore e o JULGAMENTO — as
    // duas passadas do `LabelQuadtree.update` deles (P7).
    const janela = Math.min(labels.length, JULGAMENTOS_POR_QUADRO);
    const inicio = this.indiceDoRodizio % labels.length;
    const daVez = (i: number) => {
      const d = (i - inicio + labels.length) % labels.length;
      return d < janela;
    };
    this.indiceDoRodizio = (inicio + janela) % labels.length;
    const plano = this.plano;
    plano.length = 0;
    let mudou = false;
    for (let i = 0; i < labels.length; i++) {
      const label = labels[i];
      // A MARCA QUE O CLIQUE LÊ (pendência 30). Ela nasce `false` aqui e
      // só vira `true` na terceira passada, se o rótulo tiver vencido a
      // disputa — é o que faz "o que se vê" e "o que se clica" serem a
      // mesma lista. O objeto é o mesmo que o Director guarda em
      // `lastLabels`, então a escrita chega lá sem plumbing.
      label.desenhado = false;
      const p = this.geometria(label, i, k);
      plano.push(p);
      if (!p.candidato) {
        // P9: quem já está escondido por OUTRA causa sai da disputa E
        // tem a marca da disputa LIMPA — não gasta vaga, não derruba
        // ninguém, e volta a ser julgado do zero quando reaparecer. Só o
        // lado fica na memória: é nele que o nome esvai.
        this.esquecer(label.key);
        this.veredito.delete(label.key);
        continue;
      }
      if (!daVez(i)) continue;
      this.colocados.add(label.key);
      this.arvore.inserir(label.key, label.key, p.caixaDoIcone!);
      if (p.caixaDoTexto) this.arvore.inserir(`${label.key}-texto`, label.key, p.caixaDoTexto);
      else this.arvore.remover(`${label.key}-texto`);
      const lado = p.caixaDoTexto ? p.esquerda : undefined;
      if (this.ladoPosto.get(label.key) !== lado) mudou = true;
      this.ladoPosto.set(label.key, lado);
    }

    // ── 2) A DISPUTA (a segunda passada, sobre os mesmos 20) ─────
    for (let i = 0; i < labels.length; i++) {
      const p = plano[i];
      if (!p.candidato || !daVez(i)) continue;
      const perdeu = this.disputar(labels[i], p, k);
      if ((this.veredito.get(labels[i].key) ?? false) !== perdeu) mudou = true;
      this.veredito.set(labels[i].key, perdeu);
    }
    this.quadrosSemMudanca = mudou || !parado ? 0 : this.quadrosSemMudanca + 1;

    // ── 3) A PINTURA ────────────────────────────────────────────
    for (let i = 0; i < labels.length; i++) {
      const label = labels[i];
      const p = plano[i];
      const perdeu = this.veredito.get(label.key) === true;
      label.perdeuAVaga = perdeu;
      label.detalheCabe = this.detalhesQueCabem.get(label.key);
      if (!p.candidato && !p.pintaSemVaga) continue;
      // A CAIXA QUE FOI JULGADA sai no objeto (item 125, F3): é a mesma
      // que a disputa usou, com a folga que a consulta aplica — não uma
      // cópia recalculada. Quem lê é o juiz de imagem do `atlas-smoke`.
      //
      // SÓ CANDIDATO TEM CAIXA, e o ocluído da F4 não é: ele pinta a
      // rampa sem ocupar nada, e escrever uma caixa para ele faria o juiz
      // de imagem cobrar sobreposição de um nome que não disputou.
      if (p.candidato) {
        const julgada = p.caixaDoTexto ?? p.caixaDoIcone!;
        const caixa: CaixaDaDisputa = {
          left: julgada.left,
          right: julgada.right,
          top: julgada.top,
          bottom: julgada.bottom,
          folga: (p.caixaDoTexto ? 8 : 2) * k,
        };
        label.caixaDaDisputa = caixa;
        this.caixas.set(label.key, caixa);
        const icone = p.caixaDoIcone;
        if (icone) {
          const marca: CaixaDaDisputa = {
            left: icone.left, right: icone.right, top: icone.top, bottom: icone.bottom,
            folga: 2 * k,
          };
          label.caixaDaMarca = marca;
          this.marcas.set(label.key, marca);
        }
      }
      // O NOME QUE PERDEU É IMAGEM, NÃO OCUPANTE (item 115, bloco B;
      // item 125, F3 · P4). Ele pinta enquanto a rampa de 750 ms desce —
      // é isso que faz o nome esvair em vez de sumir num quadro — e não
      // faz mais nada: não vira alvo de clique e não derruba vizinho (a
      // disputa ignora o oponente escondido, P9). Sem esta porta a rampa
      // deixaria de ser o COMO e viraria o QUEM.
      if (!perdeu && p.candidato) {
        label.desenhado = true;
        if (p.caixaDoTexto) {
          // a vaga TEM LADO (item 109): o pintor 3D pinta na MESMA vaga
          (label as RotuloComVaga).ladoEsquerdo = p.esquerda;
          this.desenhadosAntes.set(label.key, p.esquerda);
        } else {
          // só-ícone: sem texto, sem lado — o `undefined` é deliberado
          this.desenhadosAntes.set(label.key, undefined);
        }
      }
      if (label.opacity < OPACIDADE_MINIMA_DO_ROTULO) continue;
      // ── O CANAL DE ÍCONE (item 125, F5 · T1/T2) ─────────────────
      // Os dois canais são independentes de verdade: o ícone existe
      // quando a CLASSE do corpo tem um (`comAnel`, o `_iconMap` deles)
      // e a camada está ligada — com nome ao lado ou sem ele —, e o
      // texto existe quando a camada de nomes está ligada. Estrela do
      // céu não tem ícone (T7) e por isso não pinta nada aqui.
      if (label.comAnel) this.anel(ctx, p, k, label);
      if (!p.caixaDoTexto) continue;

      // BETA 3D (item 109): o rótulo passou por TODAS as leis e ocupou a
      // vaga — mas o texto dele é pintado NA CENA pelo Rotulos3d. Aqui
      // fica só a marca do desenhado (o clique) e o anel lá de cima.
      if (label.textoInvisivel) continue;

      // O PRODUTO DAS DUAS CAMADAS (item 125, F2 · A8/A9). No Eyes a
      // opacidade do nome é `opacity` do `<div>` (0↔1, 250/750 ms) VEZES
      // a opacidade do `.text` de dentro (`alvoDoCanalDeTexto`, com as
      // mesmas durações).
      // É essa curva não-linear que soa orquestrada, e nenhuma das duas
      // camadas sozinha a produz.
      //
      // O CANAL DO ÍCONE TEM O ALFA DELE (F5 · T1), lido dentro de
      // `anel`: os dois nascem do mesmo número, e é o hover — e a
      // possibilidade de desligar um sem o outro — que os separa.
      // Ausente = 1, e é assim que o ramo do FILME — que não passa pelas
      // rampas — continua pintando pixel a pixel o de sempre.
      const alfa = label.opacity * (label.alfaDoTexto ?? 1) * p.alfaDaFolga;
      ctx.textAlign = p.esquerda ? 'right' : 'left';
      // O ALINHAMENTO (0, 0.5) É VERTICALMENTE CENTRADO (F5 · T12): a
      // linha de base seguia a âncora, o que punha o nome meio corpo
      // acima do ponto de que ele fala.
      ctx.textBaseline = 'middle';
      // O FILME PINTA COM SOMBRA, como sempre; o céu navegado, com o
      // contorno fino de `escrever`
      ctx.shadowColor = 'rgba(0, 0, 0, 0.96)';
      ctx.shadowBlur = p.peso.contorno ? 0 : 5;
      ctx.font = this.fonteDoNome(p.peso, k);
      ctx.fillStyle = p.peso.corDoNome;
      this.escrever(ctx, this.nomes[i], p.textoX, p.textoY, p.peso.contorno * k, alfa);

      // O DETALHE (classe · distância) só existe no corpo focado e no
      // filme desde a F5 — nos demais a string vem vazia de `planejar`,
      // e pintar vazio não custa nem sujeita ninguém a um `if`. No dirigido
      // ele leva a rampa do tempo (B.0); ausente = 1.
      ctx.shadowBlur = p.peso.contorno ? 0 : 4;
      ctx.font = this.fonteDoDetalhe(p.peso, k);
      ctx.fillStyle = p.peso.corDoDetalhe;
      const detalheX = p.esquerda
        ? p.textoX - p.larguraDoNome - 9 * k
        : p.textoX + p.larguraDoNome + 9 * k;
      const alfaDoDetalhe = alfa * (label.alfaDoDetalhe ?? 1);
      this.escrever(ctx, this.detalhes[i], detalheX, p.textoY, p.peso.contorno * k, alfaDoDetalhe);
    }

    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
  }

  /**
   * A LETRA E O CONTORNO DELA (27/12/2026). O nome apagado some dentro do
   * braço da galáxia, que é claro; a sombra apagava junto com ele e não
   * ajudava. O contorno é fino e quase não perde força com a letra: no céu
   * preto não se vê, e na cena clara é o que a separa do fundo. E fica SÓ
   * POR FORA: por baixo da letra apagada, o risco a acinzentava.
   */
  private escrever(
    ctx: CanvasRenderingContext2D,
    texto: string,
    x: number,
    y: number,
    contorno: number,
    alfa: number
  ): void {
    if (contorno > 0) {
      ctx.globalAlpha = Math.min(1, 2 * alfa);
      ctx.strokeStyle = COR_DO_CONTORNO;
      ctx.lineWidth = contorno;
      ctx.lineJoin = 'round';
      ctx.strokeText(texto, x, y);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillText(texto, x, y);
      ctx.globalCompositeOperation = 'source-over';
    }
    ctx.globalAlpha = alfa;
    ctx.fillText(texto, x, y);
  }

  /** o rótulo que não disputa nada — a resposta negativa da geometria */
  private static readonly FORA: PlanoDoRotulo = {
    candidato: false,
    pintaSemVaga: false,
    caixaDoIcone: null,
    caixaDoTexto: null,
    ancoraX: 0,
    ancoraY: 0,
    textoX: 0,
    textoY: 0,
    esquerda: false,
    larguraDoNome: 0,
    peso: PESOS_DO_ROTULO.base,
    alfaDaFolga: 0,
  };

  /**
   * ONDE ESTE NOME POUSARIA, e se ele disputa espaço.
   *
   * SÃO DOIS RETÂNGULOS POR NOME (item 125, F3 · P6), como no Eyes: lá
   * são `"<nome>"` (o ponto do objeto) e `"<nome>-div"` (a caixa do
   * texto); aqui são a marca da ÂNCORA — o anel do corpo, ou o risco de
   * 10 px de quem não tem anel — e a caixa do texto. A diferença é
   * declarada: o retângulo do ponto deles tem tamanho (0,0) e não
   * disputa; o nosso ícone é um anel de 7 px que o visitante VÊ, e por
   * ordem do pacote da F3 ele disputa como o texto, testado à parte.
   */
  private geometria(label: StarLabel, i: number, k: number): PlanoDoRotulo {
    // P9 — quem já está escondido por outra causa sai da disputa. A
    // cessão por tamanho aparente (F2 · A5) é o `hidden` deles; o
    // quase-transparente é a lua colada no pai. Já a derrota na disputa
    // NÃO tira ninguém daqui: o perdedor continua sendo julgado, senão
    // nunca voltaria à tela quando o vencedor saísse de perto.
    const perdeuAntes = label.cortadoPelaRegua === true || label.saindo === true;
    if (label.causaDoSumico === 'tamanho') return LabelCanvas.FORA;
    if (!perdeuAntes && label.opacity < OPACIDADE_MINIMA_DO_ROTULO) return LabelCanvas.FORA;
    // O GLOBO NA FRENTE É CAUSA DE FORA (item 125, F4 · O1-O5), e ela não
    // se discute com vizinho: quem está atrás de um planeta não volta à
    // tela porque ganhou a vaga. Ele sai da árvore como o cedido por
    // tamanho — e, ao contrário dele, PINTA, porque a rampa de 750 ms
    // corre sobre o globo (ver `pintaSemVaga`).
    const ocluido = label.causaDoSumico === 'oclusao';
    // O PIXEL INTEIRO, E A PARIDADE DA JANELA (item 125, F5 · T13),
    // literal do `DivComponent` deles:
    //   `n.x = e.size.x % 2 == 0 ? Math.round(n.x) : Math.floor(n.x)`
    // Lado PAR arredonda, lado ÍMPAR trunca — o que mantém o texto a uma
    // distância inteira da borda nas duas paridades, em vez de meio
    // pixel numa delas. É em px CSS, como lá: o canvas está escalado por
    // `dpr`, então num monitor 2× isto é meio pixel de dispositivo, e é
    // exatamente o que o `<div>` deles também faz.
    const ancoraX = inteiroPorParidade(label.x * this.width, this.width);
    const ancoraY = inteiroPorParidade(label.y * this.height, this.height);
    // A MARGEM DA COMPOSIÇÃO — a faixa de baixo e o canto dos
    // controles, onde o HUD mora em QUALQUER arranjo. Não é a régua do
    // HUD (essa é `reservadas`, medida): é o que sobra de pé quando
    // uma peça está entre montar e medir, e é o que mantém a linha de
    // rumo, a distância do Sol e a barra de progresso — três réguas de
    // uma linha coladas na borda — fora do alcance dos nomes sem
    // precisarem de retângulo próprio.
    // As duas áreas CRESCEM com o tamanho do texto (F6), porque o que
    // as delimita são caixas de `rem`. A forma `x − c·(k−1)` não é
    // enfeite: em `ui = 1` o segundo termo é ZERO e o primeiro é o
    // número de sempre, bit a bit — o filme não muda um pixel.
    // AQUI O TESTE É PELA ÂNCORA, e é a diferença entre margem e
    // régua: um rótulo cuja âncora passa mas cujo TEXTO avança para
    // dentro da faixa não morre nesta linha — a margem é grosseira de
    // propósito, é só o piso. Quem mede de verdade é a disputa, que
    // compara a CAIXA do rótulo com os retângulos que o App mediu (item
    // 56) e com as caixas dos vizinhos.
    if (ancoraY > this.height * (0.76 - 0.24 * (k - 1))) return LabelCanvas.FORA;
    if (
      ancoraY < this.height * 0.17 * k &&
      ancoraX > this.width * (0.62 - 0.38 * (k - 1))
    ) {
      return LabelCanvas.FORA;
    }
    const peso = pesoVisual(label);
    // O ANEL TEM DOIS TAMANHOS (item 125, F5 · T3/T5): 20 px no planeta
    // e no Sol, 16 px nos menores. O raio aqui é o do TRAÇO CENTRAL —
    // 9,25 e 7,25 —, porque 20 e 16 são o QUADRO do sprite deles, e o
    // círculo externo lá tem r = 10 (traço de 1,5 para dentro).
    const raio = peso.raioDoIcone * k;
    const anel: Rect = {
      left: ancoraX - raio - 2 * k,
      right: ancoraX + raio + 2 * k,
      top: ancoraY - raio - 2 * k,
      bottom: ancoraY + raio + 2 * k,
    };
    // O PONTO SEM ÍCONE (T7/T12): a estrela do céu é `Star → "no-icon"`,
    // e o retângulo da âncora dela tem tamanho ZERO — é o `size (0,0)`
    // do ponto do objeto deles. Até 01/09 era o retângulo do risco de
    // 10 px, que morreu junto com o risco.
    const ponto: Rect = { left: ancoraX, right: ancoraX, top: ancoraY, bottom: ancoraY };
    if (label.icone) {
      return {
        candidato: !ocluido,
        pintaSemVaga: ocluido,
        caixaDoIcone: label.comAnel ? anel : ponto,
        caixaDoTexto: null,
        ancoraX,
        ancoraY,
        textoX: ancoraX,
        textoY: ancoraY,
        esquerda: false,
        larguraDoNome: 0,
        peso,
        alfaDaFolga: 1,
      };
    }
    // No céu geral, o lado continua sendo a ÚNICA liberdade. O roteiro
    // pode dirigir um assunto: aí, e só aí, ele procura as linhas
    // alternativas antigas e assume a frente dos nomes de fundo.
    const ladoNatural = ancoraX > this.width * 0.72;
    const larguraDoNome = this.medir(this.nomes[i], this.fonteDoNome(peso, k));
    const larguraDoDetalhe = this.medir(this.detalhes[i], this.fonteDoDetalhe(peso, k));
    // O DETALHE CEDE ANTES DO NOME (E4c, 07/10): num celular de 375 px
    // Saturno perto do meio não cabe "SATURNO · planeta · 4370 mil km
    // daqui" de lado nenhum, e empurrar o texto para dentro o escrevia
    // em cima do planeta. Quando o texto inteiro não cabe nem à direita
    // nem à esquerda da âncora, sai só o nome (a pintura lê o mesmo
    // `detalhes[i]`); o empurrão abaixo fica para o nome que nem sozinho
    // cabe.
    //
    // O NOME DIRIGIDO NÃO PISA NO PRÓPRIO DISCO (A5, 21/11): no filme o
    // nome do assunto fica à vista até o corpo virar o retrato do quadro,
    // e com o disco além dos 18 px do recuo o texto caía sobre ele (a Lua
    // da chegada, de 16 a 65 px de raio). O recuo passa a contar do LIMBO:
    // o raio do disco do próprio corpo, que já viaja em `discos`, mais os
    // 8 px que o texto guarda na disputa. Com o disco pequeno vale o recuo
    // de sempre; quando ele entra na lista (0,02 de raio NDC = 1 % da
    // altura) o texto anda no máximo `0,01·altura − 10·k` px — nada até
    // ~1000 linhas CSS, ~4 px numa tela de 1440. O LIMBO É O DO ASSUNTO
    // INTEIRO (`raioDoAssunto`): em Saturno o disco próprio é só o planeta
    // e o nome caía sobre o anel.
    const limbo = limboDoDirigido(label);
    const recuo = Math.max(peso.recuoDoTexto * k, limbo > 0 ? limbo * this.height + 8 * k : 0);
    // A BORDA TEM FOLGA (crítica de 13/11): a mesma distância que o nome
    // guarda de um painel do HUD — os 5 px da caixa mais os 8 da disputa.
    // Sem ela "SAGITTARIUS A✱" no celular terminava no último pixel da
    // tela, colado na borda — dentro dela, mas lido como cortado.
    const margem = 13 * k;
    const larguraCompleta = larguraDoNome + 9 * k + larguraDoDetalhe;
    // E O DETALHE CEDE AO HUD PELA MESMA LEI (crítica de 12/11): o nome do
    // alvo em foco fica no meio da tela e o detalhe dele corria por baixo
    // da ficha aberta — a disputa então tirava o NOME inteiro (Sagittarius
    // A✱ em inglês, cuja distância é mais comprida). Se só o detalhe é
    // que alcança uma área reservada, sai só o nome.
    // (a caixa e a folga são as da disputa: `caixaEm` e os 8 px do texto)
    const naReserva = (largura: number) => {
      const left = ladoNatural ? ancoraX - recuo - largura : ancoraX + recuo;
      const r: Rect = { left: left - 5 * k, right: left + largura + 5 * k, top: ancoraY - 12 * k, bottom: ancoraY + 12 * k };
      return this.reservadas.some((rect) => intersects(r, rect, 8 * k));
    };
    const comDetalhe =
      larguraDoDetalhe > 0 &&
      (ancoraX + recuo + larguraCompleta <= this.width - margem || ancoraX - recuo - larguraCompleta >= margem) &&
      !(naReserva(larguraCompleta) && !naReserva(larguraDoNome));
    // O DETALHE DO DIRIGIDO DESCE NO TEMPO (B.0): o veredito vai ao
    // produtor (`detalheCabe`), que anda o `alfaDoDetalhe` em 300 ms. Enquanto
    // ele desce o texto continua pintado, mas é IMAGEM e não ocupante: o
    // lugar, o lado e a caixa abaixo são os do nome sozinho, e o detalhe sai
    // depois do nome, do lado de fora, cortado pela borda da tela.
    if (label.dirigido && larguraDoDetalhe > 0) this.detalhesQueCabem.set(label.key, comDetalhe);
    if (!comDetalhe && !((label.alfaDoDetalhe ?? 0) > 0)) this.detalhes[i] = '';
    // SEM DETALHE, SEM VÃO: desde a F5 o detalhe é vazio na maioria dos
    // nomes, e somar o vão de 9 px a uma string vazia daria a cada nome
    // uma caixa mais larga do que o que ele escreve.
    const conteudo = comDetalhe ? larguraCompleta : larguraDoNome;
    // A BORDA DA TELA (E4c, 07/10): o nome inteiro fica DENTRO dela. A
    // regra dos 72 % escolhe o lado pela âncora e não sabia o tamanho do
    // texto — num celular de 375 px "SATURNO · planeta · …" a 260 px da
    // esquerda ainda crescia para a direita e saía cortado. Agora o lado
    // natural fica quando o texto cabe; senão vale o outro lado, se ali
    // couber; e só quando nenhum dos dois cabe o texto é EMPURRADO para
    // dentro (`desvioDe`), do lado que precisa do menor empurrão. Quem já
    // cabia não muda de lugar. A conta é sobre o TEXTO mais a `margem`.
    const inicioDoTexto = (esquerda: boolean) =>
      esquerda
        ? ancoraX - recuo - conteudo
        : ancoraX + recuo;
    const desvioDe = (esquerda: boolean) => {
      const inicio = inicioDoTexto(esquerda);
      return Math.min(Math.max(inicio, margem), Math.max(margem, this.width - conteudo - margem)) - inicio;
    };
    // O NOME QUE NÃO CABE FORA DO DISCO ESMAECE ATÉ SAIR (A5; regra do dono
    // de 21/11, "esmaece sem estalo"): se o recuo veio do limbo, o alfa é a
    // FOLGA do NOME no lado que mais sobra — px livres entre o limbo e a
    // `margem` da borda — sobre `RAMPA_DA_FOLGA`. Zero onde `desvioDe` deixa
    // de ser zero nos dois lados: lá o empurrão o poria sobre o disco, e
    // `FORA` o tira com a marca (ficaria no centro do disco). Sem o detalhe,
    // que cai antes e faria a folga saltar.
    const folgaDe = (esquerda: boolean) => {
      const inicio = esquerda ? ancoraX - recuo - larguraDoNome : ancoraX + recuo;
      return Math.min(inicio - margem, this.width - margem - inicio - larguraDoNome);
    };
    // A RAMPA ENTRA AOS POUCOS (auditoria do B.0): com o recuo de base o nome
    // é empurrado e fica inteiro, como sempre; ela pesa à medida que o disco
    // passa desse recuo, na mesma régua de 16·k px — senão o quadro em que o
    // disco começa a mandar saltaria de 1 para a folga/16.
    const entrada = Math.min(1, Math.max(0, (recuo - peso.recuoDoTexto * k) / (RAMPA_DA_FOLGA * k)));
    const rampaDaFolga = Math.min(1, Math.max(0, Math.max(folgaDe(false), folgaDe(true)) / (RAMPA_DA_FOLGA * k)));
    // A BORDA DE CIMA (27/12): o nome saía cortado ao meio ali, desde que a
    // tarja deixou o Atlas (07/09). No céu navegado ele esmaece de 16 a 8 px
    // da borda, que é onde a letra encosta; o filme segue como foi medido.
    const noAlto = peso.contorno ? Math.min(1, Math.max(0, ancoraY / (8 * k) - 1)) : 1;
    const alfaDaFolga = (1 - (1 - rampaDaFolga) * entrada) * noAlto;
    if (alfaDaFolga <= 0) return LabelCanvas.FORA;
    let ladoPreferido =
      desvioDe(ladoNatural) !== 0 &&
      Math.abs(desvioDe(!ladoNatural)) < Math.abs(desvioDe(ladoNatural))
        ? !ladoNatural
        : ladoNatural;
    const caixaEm = (esquerda: boolean, y: number): Rect => {
      const left = inicioDoTexto(esquerda) + desvioDe(esquerda);
      return {
        left: left - 5 * k,
        right: left + conteudo + 5 * k,
        top: y - 12 * k,
        bottom: y + 12 * k,
      };
    };
    // O DESLOCAMENTO ÓTICO do nível (T9: `top:-4px` na base, `-6px` no
    // planeta, `+8px` no Sol) — o alinhamento é (0, 0,5), então a linha
    // do texto nasce no CENTRO vertical da âncora e este número só a
    // ajusta.
    const linhaDoTexto = ancoraY + peso.deslocamentoY * k;
    // O DISCO NA FRENTE TAMBÉM ESCOLHE O LADO (crítica de 13/11): a estrela
    // rente ao limbo do Sol, à direita da tela, escrevia para a esquerda —
    // sobre o Sol. Se o outro lado cabe inteiro e está livre, o nome vai
    // para lá; se nenhum está, ele perde a vaga para o disco (`disputar`).
    if (
      this.sobreDisco(label, caixaEm(ladoPreferido, linhaDoTexto)) &&
      desvioDe(!ladoPreferido) === 0 &&
      !this.sobreDisco(label, caixaEm(!ladoPreferido, linhaDoTexto))
    ) {
      ladoPreferido = !ladoPreferido;
    }
    // QUEM JÁ ESTÁ ESCRITO FICA DO LADO EM QUE ESTÁ (27/12), e é ali que
    // esvai quando perde. Só um nome MAIOR o tira do lugar: o que cada um
    // faz depende apenas dos maiores que ele, e com a câmera parada o céu
    // assenta. Se um menor pudesse mandá-lo para o outro lado, os dois se
    // revezavam: Saturno piscava onze vezes por segundo, a 140% no celular
    const posto = label.outroLado && !label.dirigido ? this.ladoPosto.get(label.key) : undefined;
    let esquerda = posto !== undefined && desvioDe(posto) === 0 ? posto : ladoPreferido;
    let textoY = linhaDoTexto;
    let caixaDoTexto = caixaEm(esquerda, linhaDoTexto);
    if (label.dirigido || label.outroLado) {
      // A EXCEÇÃO DO FILME: só o assunto declarado procura outra linha.
      // Os planetas do sistema em quadro (`outroLado`, 13/11) procuram só
      // o OUTRO LADO da mesma linha: irmãos a 15 px um do outro cabem
      // os dois quando um escreve à esquerda.
      // O que ele evita é ESPAÇO OCUPADO por quem está vivo — o
      // perdedor da disputa não reserva nada, e por isso não conta aqui.
      // SEM VAGA NOS DOIS LADOS, o céu navegado dá uma segunda volta em que
      // o nome MENOR que chegou antes cede (27/12): Plutão, já escrito onde
      // Saturno cabia, tirava Saturno da tela.
      const voltas: [esquerda: boolean, menorCede: boolean][] = [[ladoPreferido, false], [!ladoPreferido, false]];
      if (!label.dirigido) {
        voltas.push([ladoPreferido, true], [!ladoPreferido, true]);
        if (posto !== undefined && !this.escondidoNaDisputa(label.key)) voltas.unshift([posto, true]);
      }
      busca: for (const [esq, menorCede] of voltas) {
        // o outro lado só é vaga se o texto couber nele inteiro (a borda)
        if (esq !== ladoPreferido && desvioDe(esq) !== 0) continue;
        for (const passo of label.dirigido ? DESLOCAMENTOS_DIRIGIDOS : MESMA_LINHA) {
          const y = ancoraY + passo * k;
          const tentativa = caixaEm(esq, y);
          if (this.ocupado(tentativa, 8 * k, label, menorCede) || this.sobreDisco(label, tentativa)) continue;
          const traco: Rect = {
            left: Math.min(ancoraX, ancoraX + (esq ? -1 : 1) * 10 * k),
            right: Math.max(ancoraX, ancoraX + (esq ? -1 : 1) * 10 * k),
            top: Math.min(ancoraY, y),
            bottom: Math.max(ancoraY, y),
          };
          if (this.reservadas.some((rect) => intersects(traco, rect, 0))) continue;
          esquerda = esq;
          textoY = y;
          caixaDoTexto = tentativa;
          break busca;
        }
      }
    }
    const direcao = esquerda ? -1 : 1;
    return {
      candidato: !ocluido,
      pintaSemVaga: ocluido,
      // SEM ANEL, SEM RETÂNGULO DE ÂNCORA (T7/T12): o que sobra é o
      // ponto de tamanho zero deles — o risco de 10 px, que era o
      // retângulo daqui, morreu com o desenho que o justificava.
      caixaDoIcone: label.comAnel ? anel : ponto,
      caixaDoTexto,
      ancoraX,
      ancoraY,
      textoX: ancoraX + direcao * recuo + desvioDe(esquerda),
      textoY,
      esquerda,
      larguraDoNome,
      peso,
      alfaDaFolga,
    };
  }

  /** há alguém VIVO nesta caixa? (a busca de outra vaga, acima) */
  private ocupado(r: Rect, folga: number, label: StarLabel, menorCede: boolean): boolean {
    if (this.reservadas.some((rect) => intersects(r, rect, folga))) return true;
    this.achados.length = 0;
    this.consulta.left = r.left - folga;
    this.consulta.right = r.right + folga;
    this.consulta.top = r.top - folga;
    this.consulta.bottom = r.bottom + folga;
    this.arvore.consultar(this.consulta, this.achados);
    for (const v of this.achados) {
      if (v.dono === label.key) continue;
      const oponente = this.porChave.get(v.dono);
      if (menorCede && oponente && ordemDaDisputa(label, oponente) < 0) continue;
      // quem está escondido não reserva — MAS no filme quem já foi POSTO
      // neste quadro reserva mesmo carregando o veredito velho: ele ainda
      // vai ser julgado hoje, e dois assuntos do roteiro não podem escolher
      // a mesma linha por causa da ordem em que foram planejados
      if (this.escondidoNaDisputa(v.dono) && !(label.dirigido && this.colocados.has(v.dono))) continue;
      return true;
    }
    return false;
  }

  /**
   * ESTE NOME ESTÁ ESCONDIDO PELA DISPUTA? (F3 · P9) — o veredito vivo,
   * ou a marca que o produtor já pôs no objeto (`cortadoPelaRegua` /
   * `saindo`, que são o `hiddenByLabelQuadtree` deles vindo de volta do
   * quadro anterior). As duas dizem a mesma coisa; ler as duas é o que
   * mantém a lei válida no primeiro quadro de um canvas novo.
   */
  private escondidoNaDisputa(chave: string): boolean {
    if (this.veredito.get(chave) === true) return true;
    const l = this.porChave.get(chave);
    return l !== undefined && (l.cortadoPelaRegua === true || l.saindo === true);
  }

  /**
   * A DISPUTA DE UM NOME (item 125, F3 · P3/P4/P9) — e ela é PAREADA,
   * não por ordem de chegada.
   *
   * Até 01/09 quem chegava primeiro na lista ocupava, e a lista chegava
   * ordenada: o resultado era o mesmo na maioria dos casos, mas a
   * decisão dependia de QUEM MAIS estava na lista naquele quadro. No
   * Eyes cada nome consulta a quadtree e compara-se com cada vizinho
   * pelo comparador completo (peso → profundidade → alfabética): a
   * relação é uma ordem total entre DOIS nomes, e não muda porque um
   * terceiro entrou em quadro.
   *
   * O HUD é o oponente que ninguém vence: a mesma lei que faz um nome
   * ceder a outro o faz ceder ao painel, ao rodapé e ao selo — sem caso
   * novo, sem z-index, sem `!important`.
   */
  private disputar(label: StarLabel, p: PlanoDoRotulo, k: number): boolean {
    // QUAL DOS DOIS RETÂNGULOS DISPUTA — e aqui o fonte deles é
    // explícito (P6): *"Só retângulos terminados em `-div` participam da
    // disputa — o outro está lá para consultas de interseção"*. O `-div`
    // é a caixa do TEXTO; o outro é o ponto do objeto, que lá tem
    // tamanho (0,0) e por isso nunca derrubaria nada.
    //
    // OS DOIS ENTRAM NA ÁRVORE assim mesmo, e é isso que a nossa marca
    // de âncora acrescenta ao desenho deles: ela tem 7 px de anel (ou 10
    // de risco) e um NOME não pode pousar em cima dela. Ou seja: a marca
    // é OPONENTE de todo mundo, mas não é ela que perde a vaga — quem
    // perde é sempre o nome que não coube.
    //
    // A entrada SÓ-ÍCONE (item 89) não tem par no Eyes — lá o `<div>`
    // sempre existe e sempre carrega a caixa. Sem texto, a marca É o
    // rótulo, e é ela que disputa.
    const caixa = p.caixaDoTexto ?? p.caixaDoIcone;
    if (caixa === null) return false;
    // o disco de um corpo na frente é oponente que ninguém vence, como o HUD
    if (p.caixaDoTexto && this.sobreDisco(label, p.caixaDoTexto)) return true;
    return this.perdePara(label, caixa, p.caixaDoTexto ? 8 * k : 2 * k);
  }

  /**
   * A CAIXA ATRAVESSA O DISCO DE UM CORPO NA FRENTE DESTE NOME? (crítica de
   * 13/11) — o disco do próprio corpo não conta, nem o de quem está atrás
   * dele (`DiscoNaTela.alem`). Círculo contra retângulo, em px CSS.
   */
  private sobreDisco(label: StarLabel, r: Rect): boolean {
    if (!label.discos) return false;
    for (const d of label.discos) {
      if (d.chave === label.key || !(label.distPc > d.alem)) continue;
      const cx = d.x * this.width;
      const cy = d.y * this.height;
      const dx = Math.min(Math.max(cx, r.left), r.right) - cx;
      const dy = Math.min(Math.max(cy, r.top), r.bottom) - cy;
      const raio = d.raio * this.height;
      if (dx * dx + dy * dy < raio * raio) return true;
    }
    return false;
  }

  private perdePara(label: StarLabel, caixa: Rect, folga: number): boolean {
    if (this.reservadas.some((rect) => intersects(caixa, rect, folga))) return true;
    this.achados.length = 0;
    this.consulta.left = caixa.left - folga;
    this.consulta.right = caixa.right + folga;
    this.consulta.top = caixa.top - folga;
    this.consulta.bottom = caixa.bottom + folga;
    this.arvore.consultar(this.consulta, this.achados);
    for (const v of this.achados) {
      if (v.dono === label.key) continue;
      // P9 — um oponente só derruba se ele próprio não estiver oculto
      if (this.escondidoNaDisputa(v.dono)) continue;
      const oponente = this.porChave.get(v.dono);
      if (!oponente) continue;
      if (ordemDaDisputa(oponente, label) < 0) return true;
    }
    return false;
  }

  /**
   * O ANEL do corpo — a forma MEDIDA no `sprite.svg` deles (item 125,
   * F5 · T3/T5).
   *
   * TODOS OS ÍCONES DELES SÃO TRAÇADO COM O MIOLO VAZADO, nenhum é
   * preenchido: `icon-circle-<nome>` é 20×20 com círculo externo r = 10
   * e interno r = 8,5 (traço de 1,5 px para dentro), e
   * `icon-circle-white-small` é 16×16 com r = 8 / 6,5 — o mesmo traço de
   * 1,5. Aqui o raio é o do traço CENTRAL (9,25 e 7,25) e a largura é
   * 1,5, que devolve as mesmas duas bordas.
   *
   * O QUE MUDOU EM 01/09: o anel era um só, de raio 3,5 e traço 1,1, com
   * um MIOLO escuro `rgba(8,10,14,0.55)` — menor que o deles e cheio. O
   * miolo morreu com a forma; o que segurou a legibilidade em cima da
   * linha de órbita e do clarão passou a ser a sombra (a mesma diferença
   * declarada do texto, T15).
   *
   * A COR: planeta e Sol vestem a cor da ÓRBITA do corpo (T4, já era a
   * lei da casa desde o item 83); os MENORES vestem branco, que é o
   * `icon-circle-white-small` deles — lua, anão, asteroide e cometa
   * usam o MESMO sprite branco lá, e é isso que faz o anel colorido
   * significar "planeta" em vez de "corpo qualquer".
   *
   * O ALFA É O DO CANAL DE ÍCONE (T1) — `alfaDoIcone`, que a F2 calculou
   * e ninguém lia. Ausente = 1: o ramo do filme continua com o alfa de
   * fora sozinho.
   *
   * E O HOVER ESCALA 1,2 (`&:hover .icon { … scale(1.2) }`), que é o
   * gesto que o Eyes faz e a casa não fazia.
   */
  private anel(
    ctx: CanvasRenderingContext2D,
    p: PlanoDoRotulo,
    k: number,
    label: StarLabel
  ): void {
    const escala = label.apontado ? 1.2 : 1;
    ctx.globalAlpha = label.opacity * (label.alfaDoIcone ?? 1) * p.alfaDaFolga;
    ctx.shadowColor = 'rgba(0, 0, 0, 0.96)';
    ctx.shadowBlur = 5;
    ctx.beginPath();
    const raio = p.peso.raioDoIcone * k * escala;
    if (label.formaDoIcone === 'losango') {
      // A SONDA (pilar 4): instrumento, não corpo — o losango do mesmo
      // tamanho do anel diz isso sem precisar de legenda
      ctx.moveTo(p.ancoraX, p.ancoraY - raio);
      ctx.lineTo(p.ancoraX + raio, p.ancoraY);
      ctx.lineTo(p.ancoraX, p.ancoraY + raio);
      ctx.lineTo(p.ancoraX - raio, p.ancoraY);
      ctx.closePath();
    } else {
      ctx.arc(p.ancoraX, p.ancoraY, raio, 0, Math.PI * 2);
    }
    ctx.strokeStyle = p.peso.iconeBranco
      ? '#fff'
      : (label.corDoAnel ?? 'rgba(255, 211, 145, 0.72)');
    ctx.lineWidth = 1.5 * k;
    ctx.stroke();
    // O ACENTO DA SELEÇÃO (U29–U30, regra 8 do §7: "pertence ao marcador
    // da interface e termina rapidamente") — SOMA um segundo traço âmbar
    // por cima do de sempre, maior, que encolhe e some em 200 ms. O anel
    // de sempre já foi desenhado acima, intocado: "voltar ao normal" é
    // literalmente não desenhar mais nada aqui, nunca uma cor a
    // interpolar de volta.
    if (label.key === this.chaveDoAcento && this.intensidadeDoAcento > 0) {
      // o quanto do tempo do acento já passou (0 → 1): com a curva
      // `1 − t²`, é a raiz do que já apagou — o anel ABRE com o tempo
      // enquanto apaga, um pulso saindo do marcador
      const aberto = Math.sqrt(1 - this.intensidadeDoAcento);
      const afastamento =
        RAIO_INICIAL_DO_ACENTO + (RAIO_FINAL_DO_ACENTO - RAIO_INICIAL_DO_ACENTO) * aberto;
      ctx.globalAlpha = label.opacity * (label.alfaDoIcone ?? 1) * p.alfaDaFolga * this.intensidadeDoAcento;
      ctx.shadowColor = COR_DO_ACENTO;
      ctx.shadowBlur = 6 * k * this.intensidadeDoAcento;
      ctx.beginPath();
      ctx.arc(
        p.ancoraX,
        p.ancoraY,
        (p.peso.raioDoIcone * escala + afastamento) * k,
        0,
        Math.PI * 2
      );
      ctx.strokeStyle = COR_DO_ACENTO;
      ctx.lineWidth = 2 * k;
      ctx.stroke();
    }
    ctx.shadowBlur = 0;
  }

  /** O FIM DA VIDA DESTE QUADRO (o `useDirector` desmontando, ou o véu
   *  de erro assumindo): o acento vai junto, para que o relógio dele não
   *  deixe os ouvintes da preferência e do resize pendurados num canvas
   *  que já não desenha. */
  clear(): void {
    this.esquecerAcento();
    this.draw([]);
  }

  private resizeIfNeeded(): void {
    const width = Math.max(1, this.canvas.clientWidth);
    const height = Math.max(1, this.canvas.clientHeight);
    const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    if (width === this.width && height === this.height && dpr === this.dpr) return;
    this.width = width;
    this.height = height;
    this.dpr = dpr;
    this.canvas.width = Math.round(width * dpr);
    this.canvas.height = Math.round(height * dpr);
    // "A raiz é reconstruída sozinha quando o viewport muda de tamanho"
    // (P5, literal): a árvore nasce com o tamanho da tela, e caixa de
    // quadro velho não sobrevive a uma janela nova.
    this.arvore.redimensionar(width, height);
    this.veredito.clear();
    this.ladoPosto.clear();
  }
}

/**
 * O ARREDONDAMENTO POR PARIDADE (item 125, F5 · T13) — `Math.round` se o
 * lado da janela é PAR, `Math.floor` se é ÍMPAR.
 */
function inteiroPorParidade(v: number, lado: number): number {
  return lado % 2 === 0 ? Math.round(v) : Math.floor(v);
}

function intersects(a: Rect, b: Rect, padding: number): boolean {
  return !(
    a.right + padding < b.left ||
    a.left - padding > b.right ||
    a.bottom + padding < b.top ||
    a.top - padding > b.bottom
  );
}

/**
 * O DETALHE À DIREITA DO NOME: o tipo espectral (ou a classe do corpo)
 * e a distância. A distância sai da escada única da casa
 * (`lib/unidades`) — até 2026-08-14 este arquivo tinha uma cópia dela,
 * com `toFixed` (ponto decimal) e a abreviação "AL", enquanto a paleta
 * de busca, aberta na mesma tela, escrevia "8,6 anos-luz".
 *
 * SEM MEDIDA, SEM NÚMERO: a nota vem `null` quando a distância é zero
 * ou não finita, e aí fica só o tipo. É o caso do Sol, cujo rótulo
 * anunciava "0 UA" — e o de um corpo a menos de meio quilômetro da
 * câmera, que a cópia antiga arredondava para o mesmo "0 UA".
 *
 * E ELE FICOU, EM 24/08, POR DECISÃO — o estudo do NASA Eyes pede que
 * este detalhe SAIA do céu ("nomes magros": o nome e nada mais, que a
 * ficha já diz a classe e a distância), e o item 82 não o tirou. A razão
 * é que este desenho é UM SÓ: a mesma instância de `LabelCanvas` serve o
 * Atlas e o FILME, e apagar o detalhe apagaria junto a legenda do filme
 * ("BETELGEUSE · M2Ib · 49,7 anos-luz"), que não estava em discussão
 * naquele item. Tirar continua sendo uma boa ideia; ela só precisa ser
 * julgada com o filme na tela, e não de passagem.
 */
function detalheDoRotulo(label: StarLabel): string {
  const base = label.detalhe ?? label.spect.slice(0, 5);
  const nota = notaDeDistancia(label.distPc * UA_POR_PC, numeroDoIdioma);
  // "35,9 UA DAQUI" / "35.9 AU FROM HERE" (Lote 4, item 5/§10) — a
  // distância aqui é sempre a da CÂMERA (`label.distPc`), e a palavra diz
  // isso: `notaDeDistancia` é COMPARTILHADA (a ficha diz "do Sol", a
  // busca "do Sol" também), então o texto entra AQUI, envolvendo o
  // resultado, e não dentro dela — mudar `notaDeDistancia` mudaria as
  // outras réguas junto. Só texto: a conta de `notaDeDistancia` não muda.
  const comReferencia = nota ? t('rotulo.distanciaDaqui', { nota }) : null;
  return comReferencia ? `${base}  ·  ${comReferencia}` : base;
}
