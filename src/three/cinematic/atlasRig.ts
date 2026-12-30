// ============================================================
// AtlasRig — o escritor de câmera da fase 'atlas'.
//
// O voo livre é pilotagem em 1ª pessoa; a viagem é roteiro. O Atlas é
// a terceira lei: ENQUADRAMENTO PRIVILEGIADO sobre um alvo — a câmera
// não é dirigida, ela é POSICIONADA, e a posição sai de uma conta
// conferível em vez de um número escolhido a olho.
//
// A matemática vem da `PrivilegedPosition` do atlas doador (406 linhas
// de classe sobre THREE, acopladas a um `ViewportRect`); o que
// atravessa é o que é conferível — `d = r/sen(θ/2)`, o
// `max(distVertical, distHorizontal)` que salva tela ultrawide, e a
// correção pelo retângulo que sobra depois do HUD. A implementação é
// FUNÇÃO PURA, e o rig é o fio que a liga à câmera (`git show 923dc20:docs/PLANO-ATLAS.md` §2.3).
// ============================================================
import * as THREE from 'three';
import {
  ARRASTO_RAD_POR_PX,
  ATLAS_FOV_GRAUS,
  GIRO_MORTO_RAD,
  GRAU,
  MARGEM_DE_ENQUADRAMENTO,
  MAX_SOLAR_DEVIATION_GRAUS,
  POLO_ECLIPTICO,
  SUAVIZACAO_DO_GIRO,
  desvioDaOrientacao,
  direcaoDaChegada,
  direcaoDaChegadaNaLua,
  direcaoDaLua,
  direcaoDeRepouso,
  distanciaComNucleo,
  enquadrar,
  giroQueProduz,
  orbitaMaisExterna,
  poseDoVisitante,
  upDoAtlas,
} from './enquadramento';
import { slerpDir } from './movimentos';
import { LARGURA_DE_MESA_PX, retanguloUtilDoAtlas } from './retanguloDoAtlas';
import type { ReservaDaFicha } from './retanguloDoAtlas';
import { ORIGEM } from './enquadramento';
import type { Enquadramento, NucleoDoEnquadramento } from './enquadramento';

// A FACHADA: o retângulo útil e a matemática do enquadramento moram
// ao lado (./retanguloDoAtlas, ./enquadramento) e este arquivo os
// reexporta INTEIROS — quem sempre importou daqui segue servido, e o
// juiz de a11y continua lendo LARGURA_UTIL_MINIMA_PX deste caminho
// (a11y.mjs importa o ARQUIVO por URL no navegador).
export * from './retanguloDoAtlas';
export * from './enquadramento';

export const RAMPA_DO_DEGRAU_S = 0.5;

// A RAMPA PROPORCIONAL À TRAVESSIA (item 110): meio segundo fixo lia
// como salto seco quando o gesto cruzava o céu — palavras dele, 29/08:
// "hoje parece que há um salto abrupto". O tamanho perceptivo do gesto
// tem DOIS eixos, exatamente os que a rampa interpola: o PAN (o ângulo
// que a mira varre entre o alvo velho e o novo, visto de onde a câmera
// está) e o ZOOM (as décadas de distância entre a pose de agora e o
// enquadramento do destino). Meio segundo segue sendo o PISO — o
// mergulho órbita→corpo, que era o gesto para o qual a rampa nasceu,
// fica perto do que era (~1 s); a travessia planeta→planeta é quem
// ganha tempo; e o teto segura qualquer travessia no ritmo de um voo,
// não de um bocejo. (Este é o teto da RE-MIRA da seleção, com a câmera
// parada; o da viagem é `VIAGEM_MAX_S`, logo abaixo.)
export const RAMPA_MAX_S = 2.2;
const RAMPA_POR_RADIANO_S = 0.9;
const RAMPA_POR_DECADA_S = 0.1;
/**
 * A VIRADA DA LUA (27/12): quando ela passa por trás do pai, o repouso pula
 * de um lado do Sol para o outro (o cone de `direcaoDaLua`), e com o relógio
 * correndo a vista dava um corte de até 140° por órbita. O passo do relógio
 * que gira a vista mais do que isto, e mais de quatro vezes o que a lua andou,
 * vira um giro com o tempo de atravessar o cone inteiro.
 */
const VIRADA_DA_LUA_RAD = 2 * GRAU;
const VIRADA_DA_LUA_S = RAMPA_DO_DEGRAU_S + RAMPA_POR_RADIANO_S * 2 * MAX_SOLAR_DEVIATION_GRAUS * GRAU;
/**
 * A LUA DEPRESSA DEMAIS PARA SER SEGUIDA (30/12): a virada tem de caber na
 * meia volta em que a lua passa por trás do pai. Numa volta mais curta do que
 * isto, em segundos de relógio, a câmera fica do lado em que está em relação
 * ao Sol, e quem corre é o pai, ao fundo.
 */
export const VOLTA_CURTA_S = 2 * VIRADA_DA_LUA_S;
/** no meio de uma rampa, mais do que isto num quadro não é o dedo nem a órbita: é a lua trocando de lado */
const VIRADA_NA_RAMPA_RAD = 15 * GRAU;

// A VIAGEM ENTRE DOIS MUNDOS (27/12): ir da Lua a Júpiter pela reta entre os
// dois tirava a Lua da tela no primeiro quadro, e Júpiter só entrava 36
// quadros depois. O caminho agora é o do mapa que se afasta, corre e se
// aproxima (van Wijk e Nuij, 2003): a câmera recua com o mundo velho no
// quadro, o FOCO anda de um ao outro quando os dois já cabem na tela, e ela
// desce no novo. O céu só gira ENQUANTO O FOCO ANDA, e é isso que impede o
// destino de sair do quadro depois de aparecer. O tempo é o dos degraus (o
// giro e as décadas), repartido entre os dois; o teto é maior porque o
// caminho também é. Com o foco parado (o mesmo corpo, de mais perto) sobra a
// rampa de sempre: a distância em log em volta do alvo.
export const VIAGEM_MAX_S = 3.4;
/** ρ², o quanto se recua por distância percorrida: os dois mundos cabem com a ficha aberta */
const RECUO_DA_VIAGEM = 1.7 ** 2;
/** alvos mais juntos que isto (na distância da câmera) são o MESMO: a vista de
 *  órbita lê a posição em precisão simples, e em Plutão isso são 300 km */
const MESMO_FOCO = 0.1;
/** a viagem não passa mais perto do que isto do centro do destino, em raios dele */
const FOLGA_DO_DESVIO = 2;

// O POUSO (02/12): "Aproximar" de uma estrela ou do Sol atravessa ~28
// dobras de tamanho em ~1,5 s, e a dobra do filtro solar (o disco de 1/20
// a 1/10 da altura, `JANELA_DO_QUADRO` em `estrela.ts`) passava em 3
// quadros — o corpo "saltava". A viagem segue a curva de sempre até o
// disco ocupar `FRACAO_DA_EMENDA` da altura; dali ao enquadramento leva
// `POUSO_S`, com a velocidade (em log da distância) contínua na emenda:
// um FREIO curto (`FREIO_DO_POUSO_S`) baixa a velocidade da curva de
// sempre a um deslize, e o deslize para no enquadramento
// (`progressoDoPouso`). Só os dois "Aproximar" estelares pedem o pouso.
export const FRACAO_DA_EMENDA = 1 / 40;
export const POUSO_S = 1.3;
/** o teto da descida COM pouso, no mesmo alvo; sem pouso vale `VIAGEM_MAX_S` */
export const RAMPA_MAX_COM_POUSO_S = 2.3;
/** ...e o da viagem que vem de OUTRO mundo e pousa */
export const VIAGEM_MAX_COM_POUSO_S = 4;
const FREIO_DO_POUSO_S = 0.12;
/** o deslize é `1 − x^m`: quase constante, e para no fim sem tranco */
const EXPOENTE_DO_DESLIZE = 4;
const TAN_MEIO_FOV_DO_ATLAS = Math.tan(THREE.MathUtils.degToRad(ATLAS_FOV_GRAUS) / 2);

/** os dois trechos de uma rampa com pouso, em s, e o raio do disco que o filtro mede (pc) */
export interface PlanoDoPouso {
  readonly raio: number;
  readonly foraS: number;
  readonly pousoS: number;
}

/** a fração da ALTURA da tela que o disco ocupa — a régua de `discoAparentePx`/`filtroPeloQuadro` */
export function fracaoDoQuadro(raio: number, d: number): number {
  return Math.atan(raio / d) / TAN_MEIO_FOV_DO_ATLAS;
}

/** a distância em que o disco de `raio` ocupa a fração `f` da altura */
function distanciaDaFracao(raio: number, f: number): number {
  return raio / Math.tan(f * TAN_MEIO_FOV_DO_ATLAS);
}

const suave = (t: number) => t * t * (3 - 2 * t);
/** o inverso fechado do smoothstep em [0, 1] */
const suaveInverso = (k: number) => 0.5 - Math.sin(Math.asin(1 - 2 * k) / 3);

/**
 * A DURAÇÃO de cada trecho, escolhida no `focar` com a distância de
 * partida `dA` e o enquadramento estimado `dB`. Começando de fora da
 * emenda, o trecho de fora é o pedaço da curva de sempre (`duracaoHoje`)
 * que leva até ela, grampeado para a viagem caber no `teto`. Começando de
 * dentro, a viagem é só pouso, com a duração proporcional ao que falta
 * dele. `null` = sem pouso: não é aproximação, ou o enquadramento não
 * chega à emenda.
 */
export function planoDoPouso(
  dA: number,
  dB: number,
  raio: number,
  duracaoHoje: number,
  teto = RAMPA_MAX_COM_POUSO_S
): PlanoDoPouso | null {
  if (!(raio > 0) || !(dB > 0) || !(dA > dB)) return null;
  const dE = distanciaDaFracao(raio, FRACAO_DA_EMENDA);
  if (!(dB < dE)) return null;
  const U = Math.log(dA / dB);
  if (dA > dE) {
    const te = suaveInverso(Math.log(dA / dE) / U);
    return {
      raio,
      foraS: Math.min(te * duracaoHoje, teto - POUSO_S),
      pousoS: POUSO_S,
    };
  }
  return { raio, foraS: 0, pousoS: Math.max(duracaoHoje, (POUSO_S * U) / Math.log(dE / dB)) };
}

/**
 * O PROGRESSO da rampa com pouso no tempo `t` ∈ [0, 1] — a fração da
 * travessia em log da distância (`k` de `apply`, que também leva a
 * direção e a mira: as três terminam juntas). `dA`/`dB` são os do quadro.
 *
 * Fora (`τ < foraS`): o smoothstep de sempre até a emenda, `k = s(tₑ·τ/foraS)`.
 * Pouso (`x = (τ − foraS)/pousoS`): `k = kₑ + (1 − kₑ)·g(x)`, com a
 * velocidade `g' = c·(1 − xᵐ) + (S − c)·(1 − x/x_b)²₊` — `S` é a
 * velocidade da emenda (contínua por construção), o termo do freio some
 * em `x_b = FREIO/pousoS`, e `c` sai de `g(1) = 1`. Começando de dentro,
 * `S = 0` e o mesmo termo vira a saída suave do repouso.
 */
export function progressoDoPouso(t: number, dA: number, dB: number, plano: PlanoDoPouso): number {
  if (t >= 1) return 1;
  const U = Math.log(dA / dB);
  if (!(U > 0)) return suave(t);
  const tau = t * (plano.foraS + plano.pousoS);
  const ke =
    plano.foraS > 0
      ? THREE.MathUtils.clamp(Math.log(dA / distanciaDaFracao(plano.raio, FRACAO_DA_EMENDA)) / U, 0, 1)
      : 0;
  const te = suaveInverso(ke);
  if (tau < plano.foraS) return suave((te * tau) / plano.foraS);
  const resto = 1 - ke;
  if (!(resto > 0)) return 1;
  // a velocidade da emenda, em fração do pouso por unidade de x
  const S = plano.foraS > 0 ? (6 * te * (1 - te) * te * plano.pousoS) / (plano.foraS * resto) : 0;
  let xb = Math.min(1, FREIO_DO_POUSO_S / plano.pousoS);
  if (S * xb > 2) xb = 2 / S; // c ≥ 0: o freio cabe dentro do pouso
  const m = EXPOENTE_DO_DESLIZE;
  const c = (1 - (S * xb) / 3) / (m / (m + 1) - xb / 3);
  const x = Math.min(1, (tau - plano.foraS) / plano.pousoS);
  const g =
    c * (x - x ** (m + 1) / (m + 1)) +
    (S - c) * (xb / 3) * (1 - (1 - Math.min(x, xb) / xb) ** 3);
  return ke + resto * g;
}

/** uma viagem medida entre as duas pontas dela (ver `VIAGEM_MAX_S`) */
export interface Viagem {
  /** da câmera ao foco, na partida e na chegada */
  readonly dA: number;
  readonly dB: number;
  /** a distância entre os dois focos, e ela na régua do recuo; 0 = o foco não anda */
  readonly entre: number;
  readonly vao: number;
  /** as pontas na coordenada do caminho, em que cada unidade é um fator `e` de distância */
  readonly xA: number;
  readonly xB: number;
  /** o tempo que cada parte pede, em s: o zoom, o giro do céu, o endireitar da
   *  inclinação da partida, o desvio e o horizonte de quem pousa perto do chão */
  readonly zoomS: number;
  readonly giroS: number;
  readonly inclS: number;
  readonly desvioS: number;
  readonly horizonteS: number;
  /** onde o desvio é inteiro, na coordenada do caminho */
  readonly xDesvio: number;
  /** o raio médio do destino, para o horizonte; `null` = ele não tem um */
  readonly raioMedio: number | null;
}

/** um ponto da viagem */
export interface PontoDaViagem {
  /** da câmera ao foco */
  d: number;
  /** onde o foco está, em frações do vão — das duas pontas, para nenhuma perder dígitos */
  daPartida: number;
  aoDestino: number;
  /** quanto do giro já foi feito, quanto da inclinação da partida ainda há e quanto do desvio está posto */
  giro: number;
  incl: number;
  desvio: number;
}

/**
 * MEDE A VIAGEM: `entre` é a distância entre os focos (0 = o mesmo corpo),
 * `fator` o `distância/raio` do enquadramento (dele sai a abertura útil da
 * tela), `giro` o ângulo entre as duas orientações, `incl` a inclinação da
 * partida, `desvio` a volta em torno do destino (`desviarDoDestino`) e
 * `raioMedio` o do destino em que se desce até o chão.
 */
export function medirViagem(
  entre: number,
  dA: number,
  dB: number,
  fator: number,
  giro: number,
  incl = 0,
  desvio = { rad: 0, meio: 0 },
  raioMedio: number | null = null
): Viagem {
  const abertura = Math.sqrt(Math.max(fator * fator - MARGEM_DE_ENQUADRAMENTO ** 2, 0));
  const vao = (entre * RECUO_DA_VIAGEM * abertura) / (2 * MARGEM_DE_ENQUADRAMENTO);
  let xA = 0;
  let xB = Math.abs(Math.log(dB / dA));
  if (vao > 0) {
    xA = -Math.asinh((dB * dB - dA * dA + vao * vao) / (2 * dA * vao));
    xB = -Math.asinh((dB * dB - dA * dA - vao * vao) / (2 * dB * vao));
  }
  const noChao = raioMedio !== null && vao > 0 && xB > 0 ? inclinacaoDoHorizonte(dB / raioMedio) : 0;
  return {
    dA, dB, entre, vao, xA, xB, raioMedio,
    zoomS: (RAMPA_POR_DECADA_S * (xB - xA)) / Math.LN10,
    giroS: RAMPA_POR_RADIANO_S * giro,
    inclS: RAMPA_POR_RADIANO_S * incl,
    desvioS: RAMPA_POR_RADIANO_S * 2 * desvio.rad,
    horizonteS: RAMPA_POR_RADIANO_S * noChao,
    xDesvio: xA + desvio.meio * (xB - xA),
  };
}

const tempoPedido = (v: Viagem) => v.zoomS + v.giroS + v.inclS + v.desvioS + v.horizonteS;
/** a distância da câmera ao foco, e as frações do vão que o foco já andou e que faltam, em `x` */
const distanciaEm = (v: Viagem, x: number) => (v.dA * Math.cosh(v.xA)) / Math.cosh(x);
const focoEm = (v: Viagem, x: number) => ((v.dA / v.vao) * Math.sinh(x - v.xA)) / Math.cosh(x);
const faltaEm = (v: Viagem, x: number) => ((v.dB / v.vao) * Math.sinh(v.xB - x)) / Math.cosh(x);
/** o tempo que o horizonte já gastou em `x`: ele só entra na descida, pela altura de cada ponto */
const horizonteGasto = (v: Viagem, x: number) =>
  v.horizonteS > 0 && v.raioMedio !== null && x > 0
    ? RAMPA_POR_RADIANO_S *
      inclinacaoDoHorizonte((distanciaEm(v, x) + v.entre * faltaEm(v, x)) / v.raioMedio)
    : 0;
/** o desvio cresce até `xDesvio` e se desfaz até o pouso */
const desvioEm = (v: Viagem, x: number) =>
  v.desvioS > 0
    ? suave(x < v.xDesvio ? (x - v.xA) / (v.xDesvio - v.xA) : (v.xB - x) / (v.xB - v.xDesvio))
    : 0;

/**
 * O PONTO DA VIAGEM no progresso `k` ∈ [0, 1]. O tempo é repartido pelo que
 * cada parte pede: a coordenada do caminho sai de inverter esse gasto, que só
 * cresce (bissecção). A inclinação da partida acaba na primeira década do
 * recuo — quem sai do horizonte volta a ver o mundo que deixa.
 */
export function pontoDaViagem(v: Viagem, k: number, out: PontoDaViagem): PontoDaViagem {
  const passo = v.xB - v.xA;
  const ate10 = passo > Math.LN10 ? Math.LN10 / passo : 1;
  const inclEm = (fracao: number) => 1 - suave(Math.min(1, fracao / ate10));
  if (v.vao === 0) {
    out.d = Math.exp((1 - k) * Math.log(v.dA) + k * Math.log(v.dB));
    out.daPartida = 1;
    out.aoDestino = 0;
    out.giro = k;
    out.incl = inclEm(k);
    out.desvio = 0;
    return out;
  }
  let x = k >= 1 ? v.xB : v.xA;
  if (k > 0 && k < 1) {
    let ate = v.xB;
    for (let i = 0; i < 52; i++) {
      const m = (x + ate) / 2;
      const f = (m - v.xA) / passo;
      const idaEVolta = m < v.xDesvio ? desvioEm(v, m) / 2 : 1 - desvioEm(v, m) / 2;
      const gasto =
        v.zoomS * f + v.giroS * focoEm(v, m) + v.inclS * (1 - inclEm(f)) +
        v.desvioS * idaEVolta + horizonteGasto(v, m);
      if (gasto < k * tempoPedido(v)) x = m;
      else ate = m;
    }
  }
  out.d = distanciaEm(v, x);
  out.daPartida = focoEm(v, x);
  out.aoDestino = faltaEm(v, x);
  out.giro = THREE.MathUtils.clamp(out.daPartida, 0, 1);
  out.incl = inclEm((x - v.xA) / passo);
  out.desvio = desvioEm(v, x);
  return out;
}

/**
 * De onde a viagem PARECE vir para quem só olha o fim dela: a distância que,
 * em log e no ritmo da descida, daria a mesma chegada. É o `dA` do pouso.
 */
function partidaDaDescida(v: Viagem): number {
  if (v.vao === 0 || !(v.xB > 0)) return v.dA;
  return v.dB * Math.exp(((v.xB - v.xA) * tempoPedido(v)) / v.zoomS);
}

/**
 * O PISO DO ZOOM, em RAIOS do alvo — o de quem NÃO é um corpo com solo
 * conhecido: o SOL e os alvos sem corpo (estrela, centro galáctico,
 * sistema sem `pisoRaio`). Os corpos descem mais, a `K_PISO_DO_CORPO`.
 *
 * O NEAR NÃO É MAIS O LIMITE. Este número nasceu da conta do
 * `nearPlanePc` de quando o near nunca ficava abaixo de meio raio; desde
 * o item 135 (`core/engine.ts`) ele é `max(dSuperfície·0,004;
 * raio·1e-3)`, que acompanha a superfície até um milésimo de raio — a
 * 1,1 raio do centro (um décimo de raio de altura) o near vale 1e-3
 * raio, cem vezes mais perto que o chão.
 *
 * O SOL FICA EM 2 PORQUE MAIS PERTO O DETALHE BORRA, não pelo near nem
 * pelo brilho: medido em 02/12, a 1,5 raio a superfície já sai mole e a
 * 1,2 raio esticada. O caminho para dentro é a LUNETA
 * (`LENTE_MINIMA_DA_LUNETA_GRAUS`): no piso a roda fecha a lente em vez
 * de mover a câmera. O brilho a 2 raios foi medido com lentes de 20° a
 * 58° e nenhum pixel estourou.
 *
 * QUAL RAIO, e a resposta tem duas metades porque o alvo tem dois tipos:
 *
 *  · ALVO = UM CORPO (os degraus "órbita", "corpo" e "lua"): o raio
 *    MÁXIMO REAL dele (`soloDoCorpo`, `escada.ts`). Quem o conhece é a
 *    escada (`BODY_AXES`, a mesma tabela que dá raio às malhas, mais o
 *    relevo de vértice), e ela o entrega em `focar({ pisoRaio, kDoPiso })`
 *    com `K_PISO_DO_CORPO`. Sem ele o piso do degrau "órbita"
 *    seria 2 ÓRBITAS — de Saturno, 19 UA —, e a roda "para dentro"
 *    acabaria no vazio a 19 UA do planeta em vez de chegar perto dele.
 *    MEDIDO: com o raio físico, Saturno tem 5,55 décadas entre o piso e
 *    o teto, ou 51 estalos; com o orbital, 1,18 décadas e 11 estalos.
 *
 *  · ALVO = O SISTEMA (a abertura): o raio físico do SOL, porque na
 *    abertura o alvo É o Sol — a esfera do sistema é centrada nele, e a
 *    lei do modo é "um alvo e uma distância". Foi o raio da ESFERA
 *    ENQUADRADA até 22/08, e ali a roda tinha 70,8 UA de piso e CINCO
 *    estalos de curso: a nota de então ("descer ao Sol é outro degrau")
 *    valia enquanto a roda TROCAVA de degrau, e caiu junto com ela. Com
 *    o raio do Sol o piso é 0,00930 UA e o curso 40 estalos, a mesma
 *    ordem das ~50 de Saturno. Não abre regime de brilho novo: 2 raios
 *    solares é mais PERTO que o degrau do corpo do Sol (6,40 raios),
 *    que o `luz-do-quadro` já julga.
 */
export const K_MIN_RAIOS = 2.0;

/**
 * O PISO DE UM CORPO, em raios MÁXIMOS REAIS dele (07/10, "câmera mais
 * livre"): 1,1 — um décimo do raio de altura acima do ponto mais alto da
 * malha desenhada (o maior semieixo, e o pico do relevo de vértice onde
 * há: Hipérion vai a 1,368a, e o piso dele fica em 1,1 × 1,368a). A
 * câmera nunca entra no corpo, e o near (ver `K_MIN_RAIOS`) fica cem
 * vezes mais perto que o chão.
 */
export const K_PISO_DO_CORPO = 1.1;

/**
 * O BATENTE DA LUNETA, em graus (02/12). Num alvo que a aceita (o Sol e
 * as estrelas com corpo, por opção explícita da escada) a roda que passa
 * do piso FECHA A LENTE com a câmera parada a 2 raios: o detalhe fino do
 * Sol (`stellarBody.ts`) é medido pela distância corrigida por
 * `tan(fov/2)`, e a 58° no piso ele está 0% ligado; a ≤ ~33° está 100%
 * e nítido. 28° deixa folga além disso.
 */
export const LENTE_MINIMA_DA_LUNETA_GRAUS = 28;

/** o fator da lente no batente — `tan(lente/2) / tan(58°/2)` */
const K_MIN_DA_LUNETA =
  Math.tan(THREE.MathUtils.degToRad(LENTE_MINIMA_DA_LUNETA_GRAUS) / 2) / TAN_MEIO_FOV_DO_ATLAS;

/** a lente, em graus, de um fator `k`; com `k = 1` é o pino da casa, bit a bit */
function lenteDoFator(k: number): number {
  return k === 1 ? ATLAS_FOV_GRAUS : 2 * THREE.MathUtils.radToDeg(Math.atan(k * TAN_MEIO_FOV_DO_ATLAS));
}

/**
 * O CÉU ALÉM DO HORIZONTE na inclinação máxima — ver `tetoDaInclinacao`.
 * Com `asin(R/d)` o limbo chega ao centro do quadro; os 10° a mais deixam
 * uma faixa de céu acima dele.
 */
export const CEU_ALEM_DO_HORIZONTE_RAD = 10 * GRAU;

/**
 * O HORIZONTE PERTO DO CHÃO (27/12) — a inclinação que a ALTURA pede sozinha,
 * em radianos, com `raios` = distância ao centro em raios MÉDIOS do corpo:
 * nada de 3 raios para cima (o globo inteiro centrado, a vista de sempre),
 * 20° a 2, 42° a 1,3 e 61° a 1,07. É o limbo menos 8°: o horizonte cai um
 * pouco acima do meio do quadro, chão embaixo e céu em cima. Sem isto a roda
 * acabava num tapete de terreno visto de cima. É função só da distância:
 * rodar para dentro e para fora passa pelos mesmos quadros. O raio é o médio
 * porque num corpo irregular o limbo fica bem abaixo do pico, e a vista
 * perderia o corpo.
 */
export function inclinacaoDoHorizonte(raios: number): number {
  if (!(raios > 0 && raios < 3)) return 0;
  const doLimbo = Math.asin(Math.min(1, 1 / raios)) - 8 * GRAU;
  return doLimbo * (1 - THREE.MathUtils.smoothstep(raios, 1.8, 3));
}

/**
 * A FOLGA DA INCLINAÇÃO HERDADA (15/12) — ver `cedenciaDaChegada`: a
 * inclinação da pose de chegada acaba em zero quando a câmera está esta
 * fração mais longe do que a distância em que o limbo toca a borda da área
 * útil. Ali o seno do raio do disco é 1/1,1 do da meia-abertura útil: o
 * globo inteiro dentro dela, com ~10% de margem.
 */
export const FOLGA_DA_INCLINACAO_HERDADA = 1.1;

/**
 * ONDE A CEDÊNCIA COMEÇA, em frações da distância em que o limbo toca a
 * borda útil: dali até a folga o teto herdado desce por smoothstep — o globo
 * vai centrando enquanto encolhe, em vez de subir de uma vez nos últimos 10%.
 */
export const INICIO_DA_INCLINACAO_HERDADA = 0.5;

/**
 * QUANTO O VISITANTE TEM DE INCLINAR para a vista deixar de ser a da
 * chegada: a soma LÍQUIDA dos pedidos desde que a marca ligou. O tremor
 * vertical dos dois dedos numa pinça vai e volta e não chega lá. É também a
 * folga com que uma vista ainda acompanha o horizonte (`seguirOHorizonte`).
 */
export const INCLINAR_QUE_APAGA_A_CHEGADA_RAD = 4 * GRAU;

/**
 * O FREIO PERTO DO SOLO, em raios do alvo — de quantos raios de ALTURA
 * o giro precisa para andar pleno. Item 102, P3: no NASA Eyes o giro
 * desacelera ao raspar a superfície (fator altura/raio), e aqui o ganho
 * era fixo a qualquer distância — o mesmo arrasto em pixels varria 20°
 * de céu de longe e jogava a câmera para o outro lado do planeta de
 * perto, que é metade da queixa do "péssimo".
 *
 * A CONTA é `u = clamp((raios − 1) / 3, FREIO_MINIMO_DO_SOLO, 1)`, e o
 * `− 1` é o que a torna ALTURA e não distância: a câmera a `k` raios do
 * CENTRO vê a superfície a `k − 1` raios. A 2 raios (um raio de altura,
 * o piso antigo) o giro anda a um terço; no piso de 1,1 raio (08/10) a
 * ~1/30; de 4 raios para cima — três raios de altura — anda pleno.
 *
 * A RÉGUA É A MESMA DO PISO, e é isso que faz o freio do piso ser
 * verdade por construção: o raio FÍSICO do corpo quando quem focou o
 * conhece (`pisoRaio`), e o de enquadramento quando não. NÃO é a régua
 * da porta `?d=` (`distanciaEmRaios`, sempre em raios de
 * ENQUADRAMENTO): num degrau de corpo os dois diferem por ordens de
 * grandeza, e o freio tem de falar a língua do solo.
 *
 * AJUSTÁVEL NA CONFERÊNCIA DELE: é número de gosto, e o item 102 o
 * registra como tal.
 */
export const FREIO_DO_SOLO_RAIOS = 3;

/**
 * ...e o quanto o freio pode apertar, no máximo. Com o piso em 1,1 raio
 * (08/10) a fórmula chega a 0,033 no chão e o 0,03 só segura o resto: ali
 * o solo anda a cerca de METADE da velocidade do dedo (`taxa·R/(d−R)`
 * contra os rad/px da lente); acima de 2 raios nada muda, a fórmula já
 * dá ≥ 1/3. Com zero a câmera ficaria presa no piso sem poder sair.
 */
export const FREIO_MINIMO_DO_SOLO = 0.03;

/**
 * O TOQUE NOVO (29/12, o padrão; `toqueNovo` desliga): o ponto do chão que está
 * sob o dedo fica sob o dedo (`arrastarOChao`). Longe, onde isso pediria giro
 * demais, vale uma volta por altura de tela. Perto do horizonte um pixel cobre
 * chão sem fim, e a FOLGA segura o giro em quatro vezes o do chão reto abaixo.
 */
const FOLGA_DO_CHAO = 4;
/** quanto do giro anterior sobrevive a um quadro: tira o tremor, sem atraso que se sinta */
const SUAVIZACAO_DO_TOQUE_NOVO = 0.5;
/** a memória da velocidade do dedo: quem para antes de soltar não embala */
const MEMORIA_DO_DEDO_S = 0.04;
/** o embalo ao soltar: em quanto tempo ele cai a um terço... */
export const EMBALO_DO_GIRO_S = 0.35;
/** ...o mais forte (meia volta de longe, uma tela de chão de perto), o mais
 *  fraco que conta como embalo e onde ele acaba, em rad/s antes do freio */
const EMBALO_MAX = 9;
const EMBALO_MINIMO = 0.15;
const EMBALO_MORTO = 0.02;

/**
 * QUANTO DEMORA O ENDIREITAR, em segundos — a rampa do botão de
 * bússola. Meio segundo é a mesma duração de `RAMPA_DO_DEGRAU_S`, e
 * pelo mesmo motivo: é o tempo em que o olho segue uma troca sem
 * precisar reencontrar a cena. Zerar de uma vez seria a imagem girando
 * sozinha num quadro, que é a queixa do item 102 posta ao contrário.
 */
export const ENDIREITAR_S = 0.5;

/** o estado da bússola do HUD — ver `AtlasRig.estadoDaBussola` */
export type EstadoDaBussola = 'apagada' | 'acesa' | 'endireitando';

/**
 * ONDE A BÚSSOLA ACENDE, em graus de horizonte torto. 5° é o menor
 * desvio que se LÊ como torto numa foto — abaixo disso o olho aceita
 * como enquadramento, e um botão oferecendo consertar o que ninguém viu
 * torto é ruído.
 */
export const DESVIO_QUE_ACENDE_GRAUS = 5;

/**
 * ...e onde ela apaga. Dois graus, não cinco: com um limiar só o botão
 * pisca em volta dele enquanto o dedo anda, e a distância entre os dois
 * números é a histerese que impede isso. Apagar mais cedo do que acende
 * é a direção certa — quem endireitou fica endireitado por uma faixa,
 * não por um fio.
 */
export const DESVIO_QUE_APAGA_GRAUS = 2;

const _dir = new THREE.Vector3();
const _dirPai = new THREE.Vector3();
const _posDestino = new THREE.Vector3();
const _quatDestino = new THREE.Quaternion();
const _posPartida = new THREE.Vector3();
const _quatPartida = new THREE.Quaternion();
const _dirA = new THREE.Vector3();
const _dirB = new THREE.Vector3();
const _up = new THREE.Vector3();
const _delta = new THREE.Vector3();
/** a pose que está na tela, guardada enquanto o referencial troca */
const _dirAgora = new THREE.Vector3();
const _upAgora = new THREE.Vector3();
/** a direção de repouso do referencial NOVO, âncora do giro guardado */
const _repouso = new THREE.Vector3();
/** o passo de rotação do quadro, em torno dos eixos da TELA */
const _eixoDaTela = new THREE.Vector3();
const _passoDoGiro = new THREE.Quaternion();
/** a MIRA da pose que está na tela (câmera→frente) no quadro do clique */
const _miraNaTela = new THREE.Vector3();
/** o repouso, a chegada, o alto dela e o giro que a produz (`giroDaChegada`)
 *  — rascunhos próprios, para não pisar nos da partida da rampa */
const _repousoDaChegada = new THREE.Vector3();
const _chegada = new THREE.Vector3();
const _upDaChegada = new THREE.Vector3();
const _giroDeAgora = new THREE.Quaternion();
const _giroDoLink = new THREE.Quaternion();
/**
 * QUANTO A CHEGADA PODE ENVELHECER com o relógio andando sem que o link
 * precise carregar a pose (`poseDoLink`): menos de um grau não se vê, e
 * ao vivo o céu leva dias para andar isso.
 */
const CHEGADA_VELHA_RAD = Math.PI / 180;

/**
 * A POSE DO VISITANTE EM VOLTA DO ALVO, como o link a leva (`?cam=`,
 * 08/12): o `giro` (x, y, z, w, no frame da pose de repouso), a
 * inclinação θ em radianos e o fator da lente. Alvo, degrau e distância
 * já viajam em `?foco=`/`?ver=`/`?d=`; isto é o que faltava para o link
 * abrir olhando do mesmo lado, roll incluído.
 */
export interface PoseDoLink {
  giro: readonly [number, number, number, number];
  incl: number;
  k: number;
}

/** O SOLO DE UM ALVO, como quem foca o conhece (`soloDoCorpo`, `escada.ts`) */
export interface SoloDoAlvo {
  /**
   * o raio MÁXIMO REAL do corpo alvo (o Sol: o físico), em pc — a régua do
   * piso do zoom. Ausente = o raio de enquadramento.
   */
  pisoRaio?: number | null;
  /** quantos `pisoRaio` dá o piso; ausente = `K_MIN_RAIOS` */
  kDoPiso?: number;
  /**
   * o `pisoRaio` só diz até onde a roda desce: não há superfície ali (um
   * aglomerado, uma nebulosa, o centro da galáxia), então nada freia o giro
   */
  semChao?: boolean;
  /** o alvo aceita a luneta no piso (ver `LENTE_MINIMA_DA_LUNETA_GRAUS`) */
  luneta?: boolean;
  /**
   * o raio MÉDIO do corpo, em pc — a régua do horizonte
   * (`inclinacaoDoHorizonte`). Ausente = alvo sem chão, sem horizonte.
   */
  raioMedio?: number;
}

/** onde a rampa está, no quadro (`andarNaRampa`) */
const _ponto: PontoDaViagem = { d: 0, daPartida: 0, aoDestino: 0, giro: 0, incl: 0, desvio: 0 };
const _foco = new THREE.Vector3();
const _inverso = new THREE.Quaternion();
const _quatDaTela = new THREE.Quaternion();
const _quatDoDesvio = new THREE.Quaternion();
const _posAntes = new THREE.Vector3();
const _quatAntes = new THREE.Quaternion();
const _quatAgora = new THREE.Quaternion();
/** a base de uma pose pura, montada como o `lookAt` da câmera monta */
const _baseDaPose = new THREE.Matrix4();
/** o eixo `z` do frame de repouso — a mira, e o eixo do roll */
const _EIXO_DA_MIRA = new THREE.Vector3(0, 0, 1);
/** o eixo `x` da câmera — o da inclinação (`rotateX`) */
const _EIXO_DA_INCLINACAO = new THREE.Vector3(1, 0, 0);
const _quatDaIncl = new THREE.Quaternion();
const _frenteDaIncl = new THREE.Vector3();
const _direitaDaIncl = new THREE.Vector3();

/**
 * A MIRA DE UMA POSE INCLINADA — a direção câmera→alvo arfada `incl`
 * rumo ao alto da tela, a MESMA rotação do `rotateX(incl)` de
 * `escreverPose` (em torno da direita da câmera, `frente × up`).
 * Escreve em `mira`, comprimento preservado; `incl = 0` não toca nela.
 */
function inclinarMira(mira: THREE.Vector3, up: THREE.Vector3, incl: number): THREE.Vector3 {
  if (incl === 0) return mira;
  _frenteDaIncl.copy(mira).normalize();
  _direitaDaIncl.crossVectors(_frenteDaIncl, up);
  if (_direitaDaIncl.lengthSq() < 1e-24) return mira;
  return mira.applyQuaternion(_quatDaIncl.setFromAxisAngle(_direitaDaIncl.normalize(), incl));
}

/** ...e a mesma inclinação sobre a orientação de um `lookAt` (eixo `x` local) */
function inclinarQuat(q: THREE.Quaternion, incl: number): THREE.Quaternion {
  return incl === 0 ? q : q.multiply(_quatDaIncl.setFromAxisAngle(_EIXO_DA_INCLINACAO, incl));
}

/**
 * O rig. Estado mínimo: um alvo, um raio de enquadramento e o giro
 * que o visitante somou com o ponteiro. Não anima nada — o
 * reposicionamento do Atlas acontece atrás do véu (D3: "não é
 * travessia física"), e é por isso que a prontidão de captura só
 * precisa esperar o véu, não o rig.
 */
export class AtlasRig {
  /** alvo em coordenadas de CENA (pc) */
  readonly alvo = new THREE.Vector3();
  /** raio da esfera enquadrada, em pc */
  private raio = 0;
  /** o núcleo do foco (ver `distanciaComNucleo`); `null` = a esfera só */
  private nucleo: NucleoDoEnquadramento | null = null;
  /**
   * A RÉGUA DO `?d=` quando ela não é a esfera enquadrada (12/11/2026): de
   * perto de Saturno o quadro é o do anel, mas `?d=12` continua sendo 12
   * raios do PLANETA — link copiado e cartão não mudam de sentido.
   * `null` = a própria esfera.
   */
  private regua: number | null = null;
  /**
   * O QUE O DEDO DO VISITANTE ACUMULOU — uma ROTAÇÃO, guardada no frame
   * da pose de repouso (ver `GiroDoVisitante`). A identidade é o
   * repouso, e é dela que sai a condição de nascimento do item 102.
   */
  private readonly giro = new THREE.Quaternion();
  /**
   * A CAIXA DE ENTRADA DO QUADRO, em radianos: o que o dedo pediu desde
   * o último `apply`. Vários eventos de ponteiro cabem no mesmo quadro —
   * o navegador entrega `pointermove` em cascata — e todos somam aqui.
   * Esvaziada pelo `consumirOGiro`.
   *
   * AQUI AINDA SÃO DOIS NÚMEROS, e é o certo: o que chega do ponteiro é
   * um par de deltas de TELA, e o par só vira rotação no consumo, onde
   * há `dt` e onde a base da câmera é conhecida. Guardar um quaternion
   * de entrada obrigaria a montar a base a cada `pointermove`.
   */
  private readonly entrada = { altura: 0, volta: 0 };
  /**
   * O GIRO SUAVIZADO que o quadro vai aplicar — o único estado que a
   * inércia precisa (`SUAVIZACAO_DO_GIRO`). Não é velocidade e não tem
   * relógio próprio: é o filtro exponencial da caixa de entrada, e ele
   * decai sozinho quando a caixa fica vazia. É isso que faz o giro
   * MORRER MACIO ao soltar em vez de parar seco (item 102, P1).
   */
  private readonly suav = { altura: 0, volta: 0 };
  /** o chão acompanha o dedo, com embalo ao soltar; desligado, o giro anterior (quem decide é `lerPortaToque`) */
  toqueNovo = false;
  /** a velocidade do dedo e o embalo que ele deixou, em rad/s antes do freio */
  private readonly dedo = { altura: 0, volta: 0 };
  private readonly embalo = { altura: 0, volta: 0 };
  /**
   * A INCLINAÇÃO θ (07/10, "câmera mais livre"), em radianos: depois do
   * `lookAt(alvo)` a vista arfa θ rumo ao alto da tela — o olhar sai do
   * centro do corpo e sobe para o horizonte, como no Google Earth. Zero é
   * a lei de sempre (a mira no alvo), bit a bit. Mora FORA do giro: o
   * giro diz ONDE a câmera está em volta do alvo, θ diz para onde ela
   * olha dali — e por isso a órbita guarda θ. Perto do chão ela sobe sozinha
   * com o horizonte (`seguirOHorizonte`). Grampeada a cada quadro em
   * `[0, tetoDaInclinacao]`; trocar de alvo a devolve à dele pela rampa.
   */
  private incl = 0;
  /** a inclinação que a altura pedia quando `incl` foi escrita (`horizonteEm`) */
  private horizonteSeguido = 0;
  /**
   * A INCLINAÇÃO É HERDADA DA CHEGADA? (15/12) — ligada quando a pose
   * aplicada é a da entrada pela Terra (`herdarInclinacaoDaChegada`);
   * com ela o teto cede até zero conforme o globo passa a caber na área
   * útil (`cedenciaDaChegada`). Apaga ao inclinar de propósito, ao trocar
   * de alvo, quando um filme pousa ou quando θ encontra a do horizonte.
   */
  private inclHerdada = false;
  /** a pose da chegada que liga a marca — a mesma que a escada reaplica com a efeméride tardia */
  private poseDaChegada: PoseDoLink | null = null;
  /** a inclinação pedida pelo dedo desde que a marca ligou, líquida (ver `INCLINAR_QUE_APAGA_A_CHEGADA_RAD`) */
  private inclPedidaNaChegada = 0;
  /**
   * A POSE AINDA É A DA CHEGADA? (ver `giroDaChegada`) — com o polo do anel
   * de quem tem anel. O boot por `?ver=corpo` foca ANTES de o relógio chegar
   * ao instante pedido, e o lado certo só se sabe com o Sol daquele
   * instante: a chegada se refaz a cada SALTO de data (`recompor({ chegar })`)
   * e fica parada em volta do corpo enquanto o relógio corre. O primeiro
   * gesto do visitante, ou outro alvo, a solta.
   */
  private naChegada = false;
  private anelDaChegada: THREE.Vector3 | null = null;
  private readonly poloDoAnel = new THREE.Vector3();
  /** a caixa de entrada e o filtro da inércia de θ — a lei do giro */
  private readonly entradaDaIncl = { caixa: 0, suav: 0 };
  /**
   * O ENDIREITAR EM CURSO — a bússola do HUD (item 102). `total` é o
   * roll que o clique mandou desfazer, `t` o quanto da rampa já correu
   * e `feito` o quanto dele já foi aplicado ao `giro`. `total = 0` quer
   * dizer «não há nada endireitando».
   *
   * POR DIFERENÇA E NÃO POR DESTINO: cada quadro aplica só o pedaço que
   * falta desde o quadro anterior, então o dedo pode arrastar POR CIMA
   * do endireitar sem que um desfaça o outro — e um arrasto de verdade
   * cancela a rampa, porque a vontade do visitante ganha da animação
   * que ele interrompeu.
   */
  private readonly endireitando = { total: 0, t: 0, feito: 0 };
  /**
   * A BÚSSOLA ESTÁ ACESA? — o veredito COM histerese, recalculado a
   * cada quadro por `atualizarBussola`. Mora no rig e não no HUD
   * porque é estado de CÂMERA: quem sabe o quanto o horizonte está
   * torto é quem escreve a pose.
   */
  private torto = false;
  /**
   * De onde sai o EIXO SOLAR quando o próprio alvo não serve para
   * defini-lo. Vale o alvo em todo enquadramento comum; na vista de
   * abertura, cujo alvo é a ORIGEM (o Sol), ele é a posição do corpo
   * mais externo — sem isso `direcaoDeRepouso` cairia no ramo
   * degenerado (vetor nulo) e a abertura viraria uma direção arbitrária.
   */
  private readonly eixoDe = new THREE.Vector3();
  /**
   * O PAI do alvo, quando o alvo é uma LUA (degrau "lua" da escada,
   * F2b/D7): com ele presente a direção sai de `direcaoDaLua` (a
   * mistura `PARENT_FRAMING_BIAS`) em vez de `direcaoDeRepouso`.
   * `null` em todo enquadramento comum.
   */
  private pai: THREE.Vector3 | null = null;
  private readonly paiGuardado = new THREE.Vector3();
  /** onde o pai está mesmo, enquanto `paiGuardado` segura o lado de uma lua
   *  depressa demais (`VOLTA_CURTA_S`); `null` = os dois são o mesmo */
  private paiDeVerdade: THREE.Vector3 | null = null;
  /**
   * O POLO QUE FICA NO ALTO deste enquadramento (Onda 7). Era a
   * constante `POLO_ECLIPTICO`, sempre, e a Terra saía 4,2° torta na
   * data de abertura e até 27,8° noutras datas — o eixo do planeta é
   * dado medido do kernel IAU, e o Atlas o ignorava.
   *
   * A LEI, decidida pelo dono: polo do CORPO nos degraus "corpo" e
   * "lua"; eclíptica nos degraus "sistema" e "órbita" — lá o assunto é
   * o plano do sistema, e o eixo de um corpo qualquer não teria por que
   * governar o horizonte. O default é a eclíptica, então quem não pede
   * nada continua com a vista de sempre, bit a bit.
   *
   * A RAMPA ENTRE DEGRAUS interpola os dois de graça: ela já mistura as
   * poses por `slerp` de quaternion, e o `up` está dentro da pose.
   */
  private readonly polo = POLO_ECLIPTICO.clone();

  // ---- a DISTÂNCIA, e é ela a lei nova (item 73) -------------------
  // «um ALVO e uma DISTÂNCIA». Até 22/08 o Atlas tinha só o alvo: a
  // distância era função dele (`enquadrar().distancia`) e não havia onde
  // guardar "o visitante quis chegar mais perto" — daí a roda ter virado
  // degrau, e daí a queixa. `null` é a conta de sempre, BIT A BIT, e é
  // por isso que toda vista pinada continua reproduzindo: quem não mexeu
  // na roda cai no mesmo caminho de código de antes.
  private distanciaPinada: number | null = null;
  /**
   * O RAIO que mede o PISO do zoom, em pc — o MÁXIMO REAL do corpo alvo
   * (o Sol: o físico), quando quem focou o conhece. `null` cai no raio de
   * enquadramento (ver `K_MIN_RAIOS`). Não anda com o relógio: é
   * propriedade do corpo, não do instante, então `recompor` não o toca.
   */
  private pisoRaio: number | null = null;
  /** quantos `pisoRaio` dá o piso — `K_PISO_DO_CORPO` num corpo, `K_MIN_RAIOS` no resto */
  private kDoPiso = K_MIN_RAIOS;
  /** o alvo não tem superfície (ver `SoloDoAlvo.semChao`) */
  private semChao = false;
  /** a régua do horizonte (ver `SoloDoAlvo.raioMedio`); `null` = alvo sem chão */
  private raioMedio: number | null = null;
  /**
   * A LUNETA (ver `LENTE_MINIMA_DA_LUNETA_GRAUS`): se este alvo a aceita
   * (opção explícita de quem focou), e o fator da lente de DESTINO,
   * `tan(lente/2) / tan(58°/2)` em `[K_MIN_DA_LUNETA, 1]`. Só fica abaixo
   * de 1 com a câmera no piso: a roda gasta a lente antes da distância.
   */
  private aceitaLuneta = false;
  private kLente = 1;
  /** o fator da lente que o último quadro escreveu — a rampa o interpola */
  private lenteNaTela = 1;
  /** quanto faltava do olhar ao horizonte no último quadro (`ateOHorizonte`) */
  private horizonteNaTela = 0;
  /** a distância PURA do enquadramento, do último quadro escrito (pc) */
  private distanciaEnquadrada = 0;
  /**
   * `distância / raio` do último enquadramento — o fator ~6,40 que a
   * lente e o retângulo útil produzem. Guardado porque `enquadrar` é
   * LINEAR no raio (há prova disso na bancada), então o teto do zoom
   * sai dele sem o rig precisar saber de `aspect` nem de HUD fora do
   * `apply`.
   */
  private fatorDeEnquadramento = 0;

  // ---- a rampa entre degraus (F2b/D7) ------------------------------
  // O reposicionamento de ENTRADA no Atlas segue atrás do véu (D3);
  // esta rampa é só a troca de degrau DENTRO do modo — órbita→corpo,
  // corpo→lua, as subidas — onde não há véu e um corte seco leria como
  // teletransporte. Ela liga POSES (`poseDaRampa`), termina EXATA na
  // pose pura do enquadramento (t ≥ 1 escreve a conta de sempre, bit a
  // bit — é o que mantém `?foco=` reproduzível), e o snapshot de
  // partida é a pose que a câmera MOSTRAVA no quadro da troca.
  private rampaT = 1;
  /** a rampa é uma VIAGEM (`focar`) ou a re-mira de câmera parada (`selecionar`)? */
  private viajando = false;
  /** a duração DESTA rampa, escolhida pela travessia no `focar` (item 110) */
  private rampaDuracaoS = RAMPA_DO_DEGRAU_S;
  /** o pouso DESTA rampa (`focar({ pouso })`); `null` = o smoothstep de sempre */
  private pouso: PlanoDoPouso | null = null;
  /** a vista do último quadro da rampa, sem a inclinação nem os giros do HUD,
   *  e quanto do giro já estava feito nela: é de onde o próximo quadro parte */
  private readonly vistaNaRampa = new THREE.Quaternion();
  private readonly destinoNaRampa = new THREE.Quaternion();
  private giroNaRampa = 0;
  /** o quanto a vista do último quadro ainda está virada em relação ao destino,
   *  depois que o gesto tomou a viagem (`assumirAViagem`); `null` = a rampa é outra */
  private miraTomada: THREE.Quaternion | null = null;
  /** quanto a câmera ainda era do mundo de onde saiu quando o gesto a tomou, e
   *  o que ele andou neste passo do relógio (`levarATomada`) */
  private levadaNaTomada = 0;
  private readonly passoDaPartida = new THREE.Vector3();
  /** a volta desta viagem em torno do destino (`desviarDoDestino`); `rad` 0 = caminho livre */
  private readonly desvio = { eixo: new THREE.Vector3(), rad: 0, meio: 0 };
  private readonly partida = {
    alvo: new THREE.Vector3(),
    raio: 0,
    eixoDe: new THREE.Vector3(),
    pai: new THREE.Vector3(),
    temPai: false,
    giro: new THREE.Quaternion(),
    polo: POLO_ECLIPTICO.clone(),
    nucleo: null as NucleoDoEnquadramento | null,
    /** o pino de distância que a câmera MOSTRAVA no quadro da troca */
    distancia: null as number | null,
    /** a inclinação que a câmera MOSTRAVA — a rampa a leva ao θ do destino */
    incl: 0,
    /** o fator da lente que a câmera MOSTRAVA — a rampa o leva ao do destino */
    lente: 1,
    /** o `ateOHorizonte` que a câmera MOSTRAVA */
    horizonte: 0,
  };
  /** quanto o alvo leva a câmera no quadro que está na tela: 1 assentada, e no
   *  meio de uma viagem a parte do caminho já feita (o resto é da partida) */
  private parteNaTela = 1;
  /** ...e quanto levava quando a viagem ainda não lida saiu (`lerPartida`) */
  private parteDaPartida: number | null = null;

  /**
   * Foca um ponto da cena, enquadrando uma esfera de `raio` pc nele.
   * `eixoDe` é o ponto de onde sai o eixo solar — o próprio alvo, salvo
   * quando o alvo É a origem: aí o eixo Sol→alvo seria nulo e quem chama
   * entrega a direção de fora (`Escada.casaViva`, na abertura e nos
   * degraus centrados no Sol).
   *
   * `opcoes.pai` liga o degrau "lua" (direção por `direcaoDaLua`);
   * `opcoes.rampa` pede a transição suave a partir do enquadramento
   * ATUAL — só faz sentido com a fase já viva (as trocas de degrau);
   * entrada no Atlas e deep-link seguem instantâneos atrás do véu.
   * Focar o MESMO alvo com rampa é no-op (nem reinicia a rampa): é o
   * que mantém `?foco=` idempotente — clicar de novo não move um bit.
   */
  focar(
    alvo: THREE.Vector3,
    raio: number,
    eixoDe: THREE.Vector3 = alvo,
    opcoes: SoloDoAlvo & {
      rampa?: boolean;
      pai?: THREE.Vector3 | null;
      /** o polo que fica no alto; ausente = o da eclíptica (ver `polo`) */
      polo?: THREE.Vector3 | null;
      /**
       * o alvo é um CORPO que alguém pediu para ver: a câmera chega com a
       * luz de lado (`direcaoDaChegada`), e pela face acesa do anel quando
       * há `anel` (o polo do plano dele). Ausente = a pose de repouso, bit a
       * bit. Uma lua (`pai`) não precisa pedir: a chegada dela é outra.
       */
      chegada?: { anel: THREE.Vector3 | null };
      /** a régua do `?d=`, em pc, quando não é `raio` (ver `regua`) */
      regua?: number | null;
      /** o núcleo do enquadramento (ver `distanciaComNucleo`) */
      nucleo?: NucleoDoEnquadramento | null;
      /**
       * o raio do DISCO que o filtro solar mede, em pc: pede o pouso na
       * rampa (ver `FRACAO_DA_EMENDA`). Só os "Aproximar" estelares.
       */
      pouso?: number | null;
    } = {}
  ) {
    const pai = opcoes.pai ?? null;
    const polo = opcoes.polo ?? POLO_ECLIPTICO;
    if (opcoes.rampa) {
      // "MESMO ALVO" quer dizer «a pose que este foco produziria já está
      // na tela» — e com uma DISTÂNCIA PINADA ela não está. Sem a
      // terceira linha, o duplo clique num corpo que o visitante acabou
      // de SELECIONAR era no-op: a seleção é o alvo com a câmera parada,
      // e o mergulho é o mesmo alvo no enquadramento dele (item 73). A
      // vista INCLINADA também não é a do foco: o duplo clique a endireita.
      const mesmoAlvo =
        this.alvo.distanceToSquared(alvo) === 0 &&
        this.raio === raio &&
        this.distanciaPinada === null &&
        this.incl === 0 &&
        (pai === null) === (this.pai === null) &&
        this.polo.distanceToSquared(polo) === 0;
      if (mesmoAlvo) return;
      // snapshot do enquadramento QUE ESTÁ NA TELA — é dele que a rampa
      // parte. Com rampa EM VOO "na tela" é a pose interpolada, não o
      // estado (que é o destino da rampa antiga): o par canônico
      // clique-escolhe + duplo-clique-mergulha cai SEMPRE aqui, porque
      // a janela do duplo (0,5 s) é menor que a rampa da seleção
      if (this.rampaT < 1) this.partirDaTela(_posPartida, _miraNaTela, _upAgora);
      else this.partirDoEstado();
    }
    this.pouso = null;
    this.rampaT = 1;
    this.alvo.copy(alvo);
    this.raio = raio;
    this.nucleo = opcoes.nucleo ?? null;
    this.regua = opcoes.regua && opcoes.regua > 0 ? opcoes.regua : null;
    this.eixoDe.copy(eixoDe);
    this.paiDeVerdade = null;
    if (pai) {
      this.paiGuardado.copy(pai);
      this.pai = this.paiGuardado;
    } else {
      this.pai = null;
    }
    this.polo.copy(polo);
    this.guardarSolo(opcoes);
    this.naChegada = opcoes.chegada !== undefined || pai !== null;
    const anel = opcoes.chegada?.anel ?? null;
    this.anelDaChegada = anel ? this.poloDoAnel.copy(anel).normalize() : null;
    if (this.naChegada) this.giroDaChegada(this.giro);
    else this.giro.identity();
    // a marca da chegada cai com o foco; a escada a religa se reaplicar a
    // MESMA pose da chegada (a efeméride que chega tarde refaz o foco)
    this.inclHerdada = false;
    // ...e a inércia do gesto anterior não atravessa a troca de alvo: o
    // resto de um giro em Marte não tem o que fazer chegando em Saturno
    this.esquecerOGiro();
    // ALVO NOVO NASCE NO ENQUADRAMENTO, sem o zoom do alvo anterior: a
    // distância pinada é do alvo antigo e não tem sentido no novo (2
    // raios de Marte não são 2 raios de Saturno). É isto que faz a
    // escada funcionar como PRESET — o botão, o Esc, o `?ver=` e a busca
    // devolvem o enquadramento, e a roda mexe nele a partir dali.
    this.distanciaPinada = null;
    // alvo novo nasce olhando o alvo: a rampa (se houver) leva a
    // inclinação da partida a zero, junto com o resto da pose
    this.inclinarPara(0);
    if (opcoes.rampa) this.viajar(opcoes.pouso);
  }

  /**
   * PÕE A VIAGEM NO AR, da partida já guardada ao enquadramento deste alvo. A
   * DURAÇÃO É A DA TRAVESSIA (item 110), medida entre as duas pontas; a
   * distância do destino é a estimada pela lei do enquadramento na lente e no
   * HUD de agora.
   */
  private viajar(pouso: number | null = null) {
    // duas viagens pedidas no mesmo quadro (a órbita e, nela, o corpo) são uma:
    // a câmera ainda não saiu do lugar, e quem ela deixa é o da primeira
    this.parteDaPartida ??= this.parteNaTela;
    this.viajando = true;
    this.miraTomada = null;
    this.pouso = null;
    this.rampaT = 0;
    this.giroNaRampa = 0;
    const { raio } = this;
    this.escreverPontas(distanciaComNucleo(this.fatorDeEnquadramento * raio, raio, this.nucleo));
    this.desviarDoDestino();
    const v = this.medirAViagem();
    this.rampaDuracaoS = Math.min(VIAGEM_MAX_S, RAMPA_DO_DEGRAU_S + tempoPedido(v));
    if (!pouso) return;
    this.pouso = planoDoPouso(
      partidaDaDescida(v), v.dB, pouso, this.rampaDuracaoS,
      v.vao > 0 ? VIAGEM_MAX_COM_POUSO_S : RAMPA_MAX_COM_POUSO_S
    );
    if (this.pouso) this.rampaDuracaoS = this.pouso.foraS + this.pouso.pousoS;
  }

  /**
   * DESFAZ O ZOOM: a câmera volta ao enquadramento do alvo em que já está, do
   * lado em que está e olhando para ele — o primeiro Esc. Com `rampa` ela
   * recua; sem, é o corte seco das capturas.
   */
  desfazerOZoom(rampa: boolean) {
    if (rampa) {
      if (this.rampaT < 1) this.partirDaTela(_posPartida, _miraNaTela, _upAgora);
      else this.partirDoEstado();
    }
    this.pinarDistancia(null);
    this.inclinarPara(0);
    if (rampa) this.viajar();
  }

  /**
   * TROCA O ALVO SEM MEXER NA CÂMERA — o clique simples (item 73, plano
   * §1). É a outra metade da lei "um alvo e uma distância": `focar` é o
   * PRESET (o alvo novo nasce no enquadramento dele), e isto é a
   * SELEÇÃO (o alvo novo nasce onde o visitante já está).
   *
   * A CONTA É FECHADA e roda de trás para frente:
   *
   *  1. a pose de agora sai do próprio rig — `alvo + direção · distância`
   *     —, e não da câmera: a direção é a mesma função pura que o
   *     `escreverPose` usa, e a distância é a que ele escreveu. Os dois
   *     giros de recentragem do HUD giram a câmera SEM mover a posição
   *     dela, então esta conta é exata, e o rig continua sem precisar
   *     que ninguém lhe entregue uma câmera;
   *  2. o alvo, o raio, o eixo e o polo passam a ser os novos;
   *  3. o GIRO sai de `giroQueProduz` contra o referencial NOVO — a
   *     mesma pose escrita noutro referencial, roll incluído;
   *  4. a distância vira PINO, porque é isso que ela é agora: uma
   *     distância que o visitante escolheu (ficando parado) e que a roda
   *     continua de onde ela está.
   *
   * SEM PAI, e é declarado: a mistura de `direcaoDaLua` é uma direção
   * CALCULADA (a lua com o pai em quadro), e ela pertence ao PRESET —
   * o duplo clique, a busca, o `?foco=`. Selecionar uma lua de onde se
   * está é escolher o alvo, não pedir o enquadramento dela; quem quiser
   * o enquadramento dá o segundo clique. O religador do relógio
   * pergunta ao rig se há pai (`temPai`) em vez de deduzi-lo do degrau,
   * para não recolocar a mistura que a seleção não pediu.
   *
   * A RAMPA ENTRA QUANDO A VISTA MUDA (item 110). A câmera não sai do
   * LUGAR — mas a lei do Atlas é olhar o alvo, então trocar o alvo
   * RE-MIRA a vista em torno da câmera parada (medido: 45,5° num quadro
   * ao escolher uma estrela estando no degrau corpo de Saturno — o
   * "salto abrupto" da queixa dele, 29/08), e o grampo do passo 4 ainda
   * pode puxar a distância para a faixa do alvo novo. Com `opcoes.rampa`
   * essa mudança desliza pela MESMA rampa dos degraus (slerp + distância
   * em log), com duração proporcional; sem mudança perceptível a seleção
   * segue instantânea — re-clicar o mesmo alvo não balança um bit, e o
   * destino final é bit a bit o de sempre (a prova do smoke, "a câmera
   * não sai do lugar", mede DEPOIS de assentar e continua verdadeira).
   */
  selecionar(
    alvo: THREE.Vector3,
    raio: number,
    eixoDe: THREE.Vector3 = alvo,
    opcoes: SoloDoAlvo & { polo?: THREE.Vector3 | null; rampa?: boolean } = {}
  ) {
    // 1. a pose de agora, no mundo — a direção E o alto da tela, porque
    //    desde o giro livre a pose tem TRÊS graus de liberdade e
    //    "não mexer na câmera" inclui não endireitar o horizonte
    const emRampa = this.rampaT < 1;
    if (emRampa) {
      // com rampa EM VOO o estado é o DESTINO dela, não o que a tela
      // mostra — a pose de agora e a partida saem da pose interpolada
      // (ver `partirDaTela`; o pan contra a MIRA real também resolve o
      // re-clique do mesmo alvo, que dava pan 0 e teleportava)
      this.partirDaTela(_posPartida, _miraNaTela, _upAgora);
    } else {
      this.repousoDe(this.eixoDe, this.alvo, this.pai, this.polo, _dirAgora);
      poseDoVisitante(_dirAgora, this.polo, this.giro, _dirAgora, _upAgora);
      _posPartida.copy(this.alvo).addScaledVector(_dirAgora, this.distancia);
      // o snapshot de partida, ANTES de o referencial trocar
      this.partirDoEstado();
      // assentada, a mira da tela é o próprio alvo — arfada pela inclinação
      inclinarMira(_miraNaTela.copy(this.alvo).sub(_posPartida), _upAgora, this.incl);
    }
    // 2. o referencial novo — e o gesto que trouxe a câmera até aqui
    //    acabou: a inércia não segue para o alvo escolhido
    this.esquecerOGiro();
    this.naChegada = false;
    this.pouso = null;
    this.viajando = false;
    this.miraTomada = null;
    // o zoom era do alvo antigo: não vale como teto do novo (`tetoDeZoom`)
    this.distanciaPinada = null;
    const polo = opcoes.polo ?? POLO_ECLIPTICO;
    this.alvo.copy(alvo);
    this.raio = raio;
    this.nucleo = null;
    this.regua = null;
    this.eixoDe.copy(eixoDe);
    this.pai = this.paiDeVerdade = null;
    this.polo.copy(polo);
    this.guardarSolo(opcoes);
    this.esquecerAChegada();
    // 3. a MESMA pose, escrita no referencial novo
    _dirB.copy(_posPartida).sub(this.alvo);
    const distancia = _dirB.length();
    if (!(distancia > 0)) {
      // a câmera está EM CIMA do alvo novo: não há direção a preservar,
      // e o enquadramento é a única resposta honesta
      this.giro.identity();
      this.distanciaPinada = null;
      this.inclinarPara(0);
      this.rampaT = 1;
      return;
    }
    _dirB.multiplyScalar(1 / distancia);
    this.repousoDe(this.eixoDe, this.alvo, null, this.polo, _repouso);
    giroQueProduz(_dirB, _upAgora, _repouso, this.polo, this.giro);
    // 4. a distância vira pino, grampeada na faixa do alvo NOVO. O teto
    //    usa o `fatorDeEnquadramento` do quadro anterior — ele é da
    //    LENTE e do HUD, não do alvo, então não envelhece na troca.
    const piso = this.pisoDeZoom;
    this.distanciaPinada = THREE.MathUtils.clamp(
      distancia,
      piso,
      Math.max(piso, this.tetoDeZoom)
    );
    // ...e a LUNETA FICA se a câmera parada cai no piso de um alvo que a
    // aceita: re-clicar a estrela em que se está não mexe um bit. Fora
    // disso a lente de destino é a da casa (`guardarSolo`)
    if (this.aceitaLuneta && Math.abs(this.distanciaPinada - piso) <= piso * 1e-9) {
      this.kLente = this.partida.lente;
    }
    // a câmera não sai do LUGAR, mas volta a olhar o alvo, com a inclinação
    // que a altura pede: a da partida desliza até ela pela rampa da re-mira
    this.inclinarPara(this.horizonteEm(this.distanciaPinada));
    // o PAN da re-mira: o ângulo entre a mira de agora e a que fica, vistas
    // da câmera parada — é exatamente o quanto a vista vai girar
    inclinarMira(_dirB.negate(), _upAgora, this.incl);
    const pan = _miraNaTela.lengthSq() > 0 ? _miraNaTela.angleTo(_dirB) : 0;
    // 5. a re-mira DESLIZA quando há o que ver (item 110): pan da vista
    //    e décadas do grampo somam a duração; sem mudança perceptível a
    //    seleção segue seca — idempotente como sempre foi. Com rampa em
    //    voo o ramo seco é PROIBIDO por construção: "seco" escreveria o
    //    destino no quadro seguinte, e a tela ainda está no meio do
    //    caminho — o pedaço que falta viraria salto. A LENTE QUE MUDA
    //    também rampa: ela nunca troca num quadro só
    const decadas =
      this.distanciaPinada > 0
        ? Math.abs(Math.log10(this.distanciaPinada / distancia))
        : 0;
    if (
      opcoes.rampa &&
      (emRampa || pan > 1e-4 || decadas > 1e-6 || this.partida.lente !== this.kLente)
    ) {
      this.rampaDuracaoS = Math.min(
        RAMPA_MAX_S,
        RAMPA_DO_DEGRAU_S + RAMPA_POR_RADIANO_S * pan + RAMPA_POR_DECADA_S * decadas
      );
      this.rampaT = 0;
      this.giroNaRampa = 0;
    } else {
      this.rampaT = 1;
    }
  }

  /**
   * O GESTO TOMA A CÂMERA NO MEIO DA VIAGEM (30/12/2026): ela para onde está
   * e o destino continua escolhido, como se só tivesse sido clicado — quem
   * quiser chegar pede de novo. A posição e a distância já são do dedo no
   * quadro seguinte; só a MIRA, que no meio do caminho não olha para o alvo,
   * termina de virar para ele por cima do gesto. Sem viagem não faz nada, e
   * por isso cada viagem só é tomada uma vez. Com o relógio correndo ela
   * também termina de trocar de mundo enquanto a mira vira (`levarATomada`).
   */
  assumirAViagem(): boolean {
    if (!this.emViagem) return false;
    this.partirDaTela(_posPartida, _miraNaTela, _upAgora);
    const daTela = _quatDaTela.clone();
    _dirB.copy(_posPartida).sub(this.alvo);
    const distancia = _dirB.length();
    if (!(distancia > 0)) return false;
    _dirB.multiplyScalar(1 / distancia);
    this.esquecerOGiro();
    this.esquecerAChegada();
    this.naChegada = false;
    this.pouso = null;
    this.viajando = false;
    this.repousoDe(this.eixoDe, this.alvo, this.pai, this.polo, _repouso);
    giroQueProduz(_dirB, _upAgora, _repouso, this.polo, this.giro);
    // sem grampo, como no `pousar`: o meio do caminho entre duas estrelas
    // fica além do teto de quem volta para casa, e grampear seria seguir viagem
    this.distanciaPinada = distancia;
    this.kLente = 1;
    this.inclinarPara(this.horizonteEm(distancia));
    this.escreverPontas(distancia);
    this.miraTomada = inclinarQuat(_quatDestino, this.incl).clone().invert().multiply(daTela);
    const pan = 2 * Math.acos(Math.min(1, Math.abs(this.miraTomada.w)));
    this.rampaDuracaoS = Math.min(RAMPA_MAX_S, RAMPA_DO_DEGRAU_S + RAMPA_POR_RADIANO_S * pan);
    this.rampaT = 0;
    this.giroNaRampa = 0;
    this.levadaNaTomada = 1 - this.parteNaTela;
    this.passoDaPartida.set(0, 0, 0);
    return true;
  }

  /**
   * POUSA A CÂMERA NUMA POSE QUE VEIO DE FORA — o portal do filme (item
   * 61, §2). É o IRMÃO de `selecionar`: os mesmos passos 2, 3 e 4, com a
   * pose de partida chegando por ARGUMENTO em vez de sair do próprio
   * rig.
   *
   * POR QUE O IRMÃO EXISTE. `selecionar` deriva a pose de agora do rig
   * (`alvo + direção · distância`), e isso só é verdade quando o rig É
   * quem escreveu o último quadro. Vindo do filme ele está com a pose
   * VELHA — o Atlas nunca desenhou nada nesta sessão —, então a conta
   * fechada dele daria a vista de abertura de sempre, que é exatamente o
   * defeito: entrar no Atlas em t=12, t=90 ou t=160 saía sempre no mesmo
   * lugar, e o modo parecia outro programa.
   *
   * A DIFERENÇA DE VERDADE, e é uma só: aqui a distância NÃO é
   * grampeada. `selecionar` roda DENTRO do modo, onde `distanciaEnquadrada`
   * e `fatorDeEnquadramento` são do quadro anterior e valem; `pousar`
   * roda antes do primeiro `apply` da fase, quando os dois ainda são
   * zero — grampear contra um teto nulo puxaria a câmera para o piso do
   * zoom no ato, e o pouso sairia mentindo. A distância que veio é a que
   * fica; o `apply` do quadro seguinte recompõe as duas réguas com o
   * raio novo, e daí em diante a roda grampeia como sempre.
   *
   * O RAIO é escolha de quem chama (`Escada.pousarDoFilme`), e não
   * detalhe: é ele que decide onde o teto do zoom vai cair no primeiro
   * quadro. Pousar a 26.911 pc com o raio do SISTEMA poria o teto em
   * 226,8 UA e o primeiro estalo de roda teleportaria o visitante para
   * casa — por isso existe o degrau `céu`, com `raio = |posição|`.
   *
   * E O `eixoDe` VEM DE FORA, o que `selecionar` não precisa: a pose é
   * guardada como (altura, volta) CONTRA ESSE EIXO, e o religador do
   * relógio (`Escada.recomporAlvo`) vai recompor a mesma pose contra o
   * eixo que o DEGRAU define. Se os dois não forem o mesmo vetor, o
   * primeiro tique do relógio gira a câmera — medido: pousar no degrau
   * `sistema` com o eixo da câmera devolvia a vista de abertura no
   * quadro seguinte, exatamente o defeito que este método existe para
   * matar.
   */
  pousar(
    posicao: THREE.Vector3,
    alvo: THREE.Vector3,
    raio: number,
    eixoDe: THREE.Vector3,
    opcoes: SoloDoAlvo & { polo?: THREE.Vector3 | null } = {}
  ) {
    // 2. o referencial novo (o passo 1 do `selecionar` é o argumento) —
    //    a câmera vem do FILME, e nada do Atlas anterior a acompanha
    this.esquecerOGiro();
    this.naChegada = false;
    const polo = opcoes.polo ?? POLO_ECLIPTICO;
    this.alvo.copy(alvo);
    this.raio = raio;
    this.nucleo = null;
    this.regua = null;
    this.eixoDe.copy(eixoDe);
    this.pai = this.paiDeVerdade = null;
    this.polo.copy(polo);
    this.guardarSolo(opcoes);
    this.esquecerAChegada();
    this.rampaT = 1;
    this.pouso = null;
    // 3. a MESMA pose, escrita no referencial novo
    _dirB.copy(posicao).sub(this.alvo);
    const distancia = _dirB.length();
    if (!(distancia > 0)) {
      // a câmera está EM CIMA do alvo: não há direção a preservar, e o
      // enquadramento é a única resposta honesta (o mesmo ramo do
      // `selecionar`)
      this.giro.identity();
      this.distanciaPinada = null;
      this.inclinarPara(0);
      return;
    }
    // com o eixo nulo `direcaoDeRepouso` cairia no ramo degenerado:
    // a própria posição da câmera serve de eixo, e aí a pose se preserva
    // por construção
    if (this.eixoDe.lengthSq() === 0) this.eixoDe.copy(posicao);
    _dirB.multiplyScalar(1 / distancia);
    this.repousoDe(this.eixoDe, this.alvo, null, this.polo, _repouso);
    // O `up` DO POUSO É O NATURAL, e é assim que era antes do giro
    // livre: quem chega do filme entrega uma POSIÇÃO, não uma
    // orientação, e o Atlas sempre escreveu o alto da tela pela sua
    // própria lei. Pedir o `up` de `upDoAtlas` na direção de chegada é
    // dizer isso com todas as letras — e é o que faz o giro nascer na
    // identidade quando o pouso cai na pose de repouso.
    upDoAtlas(_dirB, this.polo, _upAgora);
    giroQueProduz(_dirB, _upAgora, _repouso, this.polo, this.giro);
    // 4. a distância vira PINO, sem grampo — ver a docstring
    this.distanciaPinada = distancia;
    this.inclinarPara(0);
  }

  /**
   * O ALVO VIVO (Onda 7) — o mesmo enquadramento, no lugar em que o
   * corpo está AGORA.
   *
   * O DEFEITO: `focar` copiava a posição UMA VEZ e a câmera perseguia
   * um ponto morto. Com a máquina do tempo andando (até 116 dias de céu
   * por segundo) a Terra saía do quadro em ~1 segundo — o degrau "corpo"
   * enquadra ~4 raios terrestres, e a Terra anda 2,5 milhões de km por
   * dia de céu. O único religador que existia era chamado num lugar só,
   * quando a efeméride chegava da rede.
   *
   * O QUE ELE NÃO FAZ, e é o ponto: não zera o arrasto do visitante e
   * não reinicia a rampa. `focar` é um GESTO (escolher outro alvo, e o
   * alvo novo nasce no pino); isto é CORREÇÃO do mesmo enquadramento, e
   * quem estava girando o objeto continua girando de onde estava.
   *
   * A POSE DE PARTIDA DA RAMPA ANDA JUNTO, e é obrigatório. Na RE-MIRA
   * da seleção ela anda com o alvo novo, em volta do qual a câmera gira:
   * mover só o alvo reprojeta a partida num referencial que se moveu, e a
   * razão entre o passo do relógio e a distância chega a 13:1 num quadro
   * (a Terra anda 1,6e-7 pc por quadro a 116 dias/s; a Lua está a
   * 1,25e-8 pc do enquadramento dela) — uma guinada de dezenas de graus.
   * Na VIAGEM cada ponta anda com o mundo dela, e a da partida quem leva
   * é a escada (`levarAPartida`): ela sabe de quem a câmera saiu.
   *
   * `chegar` avisa que a data SALTOU (e não que o relógio correu): quem
   * ainda está na pose da chegada chega de novo, com a luz do dia novo.
   * `rampa` deixa a vista girar quando a lua vira (`VIRADA_DA_LUA_RAD`);
   * `segurar` mantém o lado de uma lua depressa demais (`VOLTA_CURTA_S`), e ao
   * soltá-lo a vista gira até o lado de agora do mesmo jeito; a que o visitante
   * girou com o dedo fica onde ele a pôs.
   */
  recompor(
    alvo: THREE.Vector3,
    raio: number,
    eixoDe: THREE.Vector3,
    opcoes: {
      pai?: THREE.Vector3 | null;
      polo?: THREE.Vector3 | null;
      chegar?: boolean;
      rampa?: boolean;
      segurar?: boolean;
    } = {}
  ) {
    const pai = opcoes.pai ?? null;
    // no meio de uma rampa ela não se solta: o destino trocaria de lado com a rampa já no fim
    const presa = opcoes.segurar === true || (this.paiDeVerdade !== null && this.rampaT < 1);
    const segurar = presa && !opcoes.chegar && this.pai !== null && pai !== null;
    const soltou = this.paiDeVerdade !== null && !segurar;
    if (soltou && !opcoes.chegar && !this.naChegada && this.anguloDoGiro > 1e-9) {
      this.recomporSemMover(alvo, raio, eixoDe, opcoes);
      return;
    }
    const podeVirar = opcoes.rampa === true && !opcoes.chegar && this.rampaT >= 1 && !!this.pai;
    if (podeVirar) this.partirDoEstado();
    const tomada = this.tomadaNoAr && !opcoes.chegar;
    _delta.copy(alvo).sub(this.alvo);
    if (tomada) {
      this.escreverPontas(this.distancia);
      _posAntes.copy(_posDestino);
      inclinarQuat(_quatAntes.copy(_quatDestino), this.incl);
    } else if (podeVirar || (this.rampaT < 1 && !this.viajando)) this.levarAPartida(_delta);
    if (segurar) {
      // o lado é o de antes em relação ao Sol, que também anda
      _quatAgora.setFromUnitVectors(_dirA.copy(this.eixoDe).normalize(), _dirB.copy(eixoDe).normalize());
      this.paiGuardado.sub(this.alvo).applyQuaternion(_quatAgora).add(alvo);
    }
    this.paiDeVerdade = segurar ? (this.paiDeVerdade ?? new THREE.Vector3()).copy(pai) : null;
    this.alvo.copy(alvo);
    this.raio = raio;
    this.eixoDe.copy(eixoDe);
    if (pai) {
      if (!segurar) this.paiGuardado.copy(pai);
      this.pai = this.paiGuardado;
    } else {
      this.pai = null;
    }
    this.polo.copy(opcoes.polo ?? POLO_ECLIPTICO);
    if (this.naChegada && opcoes.chegar) this.giroDaChegada(this.giro);
    if (tomada) this.levarATomada(_delta);
    this.passoDaPartida.set(0, 0, 0);
    if (podeVirar && this.pai && this.virouALua(this.pai, soltou)) {
      this.viajar();
      this.rampaDuracaoS = VIRADA_DA_LUA_S;
    }
  }

  /** neste passo do relógio, a vista pulou sem a lua andar? — ver `VIRADA_DA_LUA_RAD` */
  private virouALua(pai: THREE.Vector3, soltou: boolean): boolean {
    const p = this.partida;
    const orbita = soltou ? 0 : _dirA.copy(p.alvo).sub(p.pai).angleTo(_dirB.copy(this.alvo).sub(pai));
    this.escreverPontas(this.fatorDeEnquadramento * this.raio);
    return _quatPartida.angleTo(_quatDestino) > Math.max(VIRADA_DA_LUA_RAD, 4 * orbita);
  }

  /**
   * SAIU UMA VIAGEM desde a última leitura? Devolve quanto o alvo que estava em
   * quadro já levava a câmera na saída (o resto é de quem levava a partida
   * anterior), e `null` se nenhuma saiu. Quem sabe que alvos são é a escada.
   */
  lerPartida(): number | null {
    const parte = this.parteDaPartida;
    this.parteDaPartida = null;
    return parte;
  }

  /**
   * A CÂMERA TOMADA TROCA DE MUNDO AOS POUCOS (30/12/2026). No meio da viagem
   * ela andava em parte com o mundo de onde saiu; entregue inteira ao destino
   * no quadro do gesto, o mundo ao lado dela fugia na velocidade relativa dos
   * dois (Io a 10⁵: de 9 a 39 raios num quadro). A parte dele se desfaz com o
   * giro da mira, e a pose que o gesto edita segue escrita em volta do destino:
   * `_posAntes` e `_quatAntes` são ela antes do passo do relógio, `passo` é o
   * do destino. O gesto vira a vista inteiro; o relógio, só na parte já feita.
   */
  private levarATomada(passo: THREE.Vector3) {
    const levada = this.levadaDaPartida;
    const vista = _quatDaTela.copy(_quatAntes).multiply(this.miraTomada!);
    this.escreverPontas(this.distancia);
    // a lua que troca de lado neste passo não leva a câmera junto
    inclinarQuat(_quatAgora.copy(_quatDestino), this.incl);
    if (_quatAgora.angleTo(_quatAntes) > VIRADA_NA_RAMPA_RAD) _posDestino.copy(_posAntes).add(passo);
    _upAgora.set(0, 1, 0).applyQuaternion(_quatDestino);
    _posDestino.lerp(_posAntes.add(this.passoDaPartida), levada);
    _dirB.copy(_posDestino).sub(this.alvo);
    const distancia = Math.max(_dirB.length(), this.pisoDeZoom);
    this.repousoDe(this.eixoDe, this.alvo, this.pai, this.polo, _repouso);
    giroQueProduz(_dirB.normalize(), _upAgora, _repouso, this.polo, this.giro);
    this.distanciaPinada = distancia;
    this.escreverPontas(distancia);
    inclinarQuat(_quatDestino, this.incl);
    _quatAgora.copy(_quatDestino).multiply(_inverso.copy(_quatAntes).invert());
    vista.premultiply(_inverso.identity().slerp(_quatAgora, this.giroNaRampa));
    this.miraTomada!.copy(_quatDestino).invert().multiply(vista);
  }

  /** o gesto tomou a viagem e a mira ainda não chegou ao destino */
  private get tomadaNoAr(): boolean {
    return this.miraTomada !== null && this.rampaT < 1;
  }

  /** quanto da câmera ainda anda com o mundo de onde ela saiu */
  private get levadaDaPartida(): number {
    return this.tomadaNoAr ? this.levadaNaTomada * (1 - this.giroNaRampa) : 0;
  }

  /** o mundo de onde a câmera saiu ainda a leva? — na viagem, e na tomada que a desfaz */
  get deixandoUmMundo(): boolean {
    return this.emViagem || this.tomadaNoAr;
  }

  /** leva a pose de partida da rampa: `passo` é o quanto o mundo dela andou */
  levarAPartida(passo: THREE.Vector3) {
    if (this.tomadaNoAr) {
      this.passoDaPartida.add(passo);
      return;
    }
    const p = this.partida;
    p.alvo.add(passo);
    p.eixoDe.add(passo);
    if (p.temPai) p.pai.add(passo);
  }

  /**
   * O `recompor` COM A CÂMERA PARADA NO MUNDO em volta do alvo (15/12): a
   * efeméride que chega tarde muda o eixo do Sol, e a pose é guardada
   * CONTRA esse eixo — o `recompor` puro arrastaria a vista do visitante
   * sobre o chão junto com a luz. Aqui a direção e o alto de antes são
   * reescritos no eixo novo (a conta do `pousar`); a inclinação, a lente e
   * a distância ficam como estavam.
   */
  recomporSemMover(
    alvo: THREE.Vector3,
    raio: number,
    eixoDe: THREE.Vector3,
    opcoes: { pai?: THREE.Vector3 | null; polo?: THREE.Vector3 | null } = {}
  ) {
    this.repousoDe(this.eixoDe, this.alvo, this.pai, this.polo, _dirAgora);
    poseDoVisitante(_dirAgora, this.polo, this.giro, _dirAgora, _upAgora);
    this.recompor(alvo, raio, eixoDe, { ...opcoes, chegar: true });
    if (this.naChegada) return;
    this.repousoDe(this.eixoDe, this.alvo, this.pai, this.polo, _repouso);
    giroQueProduz(_dirAgora, _upAgora, _repouso, this.polo, this.giro);
  }

  /**
   * A POSE QUE ESTÁ NA TELA com a rampa EM VOO — posição, mira e alto,
   * mais a distância interpolada ao alvo (o retorno). Só faz sentido
   * com `rampaT < 1`; assentada, a pose da tela é a do próprio estado.
   *
   * A CONTA É A DO `apply` (`escreverPontas`, `andarNaRampa` e
   * `poseDaRampa`): quem chama vai usar isto como PARTIDA de uma rampa nova,
   * e qualquer diferença contra o que o último quadro escreveu vira salto no
   * quadro do clique. Duas ausências são deliberadas: os giros de
   * recentragem do HUD (são da LENTE, e o `apply` os põe por último —
   * reaplicá-los aqui os dobraria) e a caixa de entrada do dedo (o que ainda
   * não foi consumido não está na tela).
   */
  private poseNaTela(
    outPos: THREE.Vector3,
    outMira: THREE.Vector3,
    outUp: THREE.Vector3
  ): number {
    this.escreverPontas(this.distanciaPinada ?? this.distanciaEnquadrada);
    this.andarNaRampa();
    inclinarQuat(_quatDaTela, this.poseDaRampa(outPos, _quatDaTela, _quatDaTela));
    outMira.set(0, 0, -1).applyQuaternion(_quatDaTela);
    outUp.set(0, 1, 0).applyQuaternion(_quatDaTela);
    return _ponto.d;
  }

  /**
   * AS DUAS PONTAS da rampa nos rascunhos (`_posPartida`… `_quatDestino`),
   * refeitas do estado: sem os giros do HUD e sem as inclinações.
   */
  private escreverPontas(dDestino: number) {
    this.repousoDe(this.eixoDe, this.alvo, this.pai, this.polo, _dir);
    poseDoVisitante(_dir, this.polo, this.giro, _dir, _up);
    _posDestino.copy(this.alvo).addScaledVector(_dir, dDestino);
    _baseDaPose.lookAt(_posDestino, this.alvo, _up);
    _quatDestino.setFromRotationMatrix(_baseDaPose);
    const p = this.partida;
    this.repousoDe(p.eixoDe, p.alvo, p.temPai ? p.pai : null, p.polo, _dir);
    poseDoVisitante(_dir, p.polo, p.giro, _dir, _up);
    // sem pino, a distância da partida sai da lei LINEAR do
    // enquadramento (ver `fatorDeEnquadramento`) — a mesma régua que o
    // `apply` recalcula por quadro, sem precisar de câmera aqui
    const dPartida = p.distancia ?? distanciaComNucleo(this.fatorDeEnquadramento * p.raio, p.raio, p.nucleo);
    _posPartida.copy(p.alvo).addScaledVector(_dir, dPartida);
    _baseDaPose.lookAt(_posPartida, p.alvo, _up);
    _quatPartida.setFromRotationMatrix(_baseDaPose);
  }

  /** de onde o foco sai: o alvo da partida, ou já o de agora quando é o mesmo corpo */
  private get focoDaPartida(): THREE.Vector3 {
    const p = this.partida;
    const perto = Math.min(_posPartida.distanceTo(p.alvo), _posDestino.distanceTo(this.alvo));
    return p.alvo.distanceTo(this.alvo) > MESMO_FOCO * perto ? p.alvo : this.alvo;
  }

  /** mede a viagem entre as pontas dos rascunhos */
  private medirAViagem(): Viagem {
    const foco = this.focoDaPartida;
    const entre = foco.distanceTo(this.alvo);
    // entre dois mundos o horizonte do pouso tem o tempo dele, no fim do caminho
    const noFim = entre > 0 ? this.incl - this.horizonteSeguido : this.incl;
    return medirViagem(
      entre,
      Math.max(_posPartida.distanceTo(foco), 1e-30),
      Math.max(_posDestino.distanceTo(this.alvo), 1e-30),
      this.fatorDeEnquadramento,
      _quatPartida.angleTo(_quatDestino),
      Math.abs(this.partida.incl - noFim),
      this.desvio,
      this.raioMedio
    );
  }

  /**
   * O DESTINO ESTÁ NAS COSTAS DA CÂMERA? A viagem recua antes de andar, e quem
   * girou uma lua à mão pode estar com o planeta-mãe atrás: o recuo entrava
   * nele de ré. Onde a câmera fica tão longe do foco quanto o destino, que é
   * onde ela passa mais perto dele, a folga é `FOLGA_DO_DESVIO`; o ângulo que
   * falta vira uma volta em torno do foco, que se desfaz até o pouso.
   */
  private desviarDoDestino() {
    this.desvio.rad = 0;
    const v = this.medirAViagem();
    const foco = this.focoDaPartida;
    const entre = foco.distanceTo(this.alvo);
    if (this.pisoRaio === null || v.vao === 0 || v.dA >= entre) return;
    let x = v.xA;
    let ate = v.xB;
    for (let i = 0; i < 40; i++) {
      const m = (x + ate) / 2;
      if (distanciaEm(v, m) < entre * (1 - focoEm(v, m))) x = m;
      else ate = m;
    }
    const vista = _quatDoDesvio.copy(_quatPartida).slerp(_quatDestino, focoEm(v, x));
    const camera = _dirA.set(0, 0, 1).applyQuaternion(vista);
    const destino = _dirB.copy(this.alvo).sub(foco).normalize();
    const folga = (FOLGA_DO_DESVIO * this.pisoRaio) / (2 * distanciaEm(v, x));
    const falta = 2 * Math.asin(Math.min(1, folga)) - camera.angleTo(destino);
    if (falta <= 0) return;
    const { eixo } = this.desvio;
    eixo.crossVectors(destino, camera);
    if (eixo.lengthSq() < 1e-12) eixo.set(0, 1, 0).applyQuaternion(vista);
    eixo.normalize();
    this.desvio.rad = falta;
    this.desvio.meio = (x - v.xA) / (v.xB - v.xA);
  }

  /**
   * ONDE A RAMPA ESTÁ entre as pontas dos rascunhos, escrito em `_ponto`.
   * Devolve o PROGRESSO, que é também o da lente: o smoothstep de toda
   * rampa da casa (C¹ nas duas bordas) ou, com pouso, `progressoDoPouso`.
   * Na re-mira da seleção a câmera não sai do lugar: só a distância ao alvo
   * novo muda, em log (o grampo do zoom), e a orientação gira inteira com `k`.
   */
  private andarNaRampa(): number {
    const t = this.rampaT;
    if (!this.viajando) {
      const k = suave(t);
      const dB = Math.max(_posDestino.distanceTo(this.alvo), 1e-30);
      const dA = this.miraTomada ? dB : Math.max(_posPartida.distanceTo(this.alvo), 1e-30);
      _ponto.d = Math.exp((1 - k) * Math.log(dA) + k * Math.log(dB));
      _ponto.giro = k;
      return k;
    }
    const v = this.medirAViagem();
    const k = this.pouso ? progressoDoPouso(t, partidaDaDescida(v), v.dB, this.pouso) : suave(t);
    pontoDaViagem(v, k, _ponto);
    return k;
  }

  /**
   * A POSE DA RAMPA no ponto escrito por `andarNaRampa`, entre as pontas dos
   * rascunhos — UM LUGAR SÓ, porque `apply` e `poseNaTela` são gêmeos por
   * contrato. Devolve a inclinação que ainda falta pôr por cima. Na viagem a
   * câmera fica sempre atrás do próprio olhar: a posição é o foco menos ele,
   * e a inclinação só arfa a vista. Na re-mira a direção vai por SLERP em
   * volta do alvo, não por `lerp`+`normalize`: o lerp percorre o mesmo arco
   * com velocidade angular que dispara no meio (7,70× a média a 170°).
   *
   * A VISTA ANDA DO ÚLTIMO QUADRO, e não da partida: com o relógio correndo o
   * destino gira (uma lua dá a volta no pai), e medida da partida ela
   * trocaria de lado num quadro quando as duas pontas passassem de meia
   * volta. Parado o relógio, o arco é o mesmo. É ela que sai em `vista`; a da
   * câmera, com o desvio por cima, sai em `quat`. E ELA VAI COM O DESTINO, na
   * parte do giro já feita: quem arrasta no fim da viagem gira o destino, e a
   * vista que só o perseguisse chegaria atrasada e saltaria no pouso.
   */
  private poseDaRampa(pos: THREE.Vector3, vista: THREE.Quaternion, quat: THREE.Quaternion): number {
    const { d, daPartida, aoDestino, giro, incl, desvio } = _ponto;
    if (!this.viajando) {
      inclinarQuat(_quatPartida, this.partida.incl);
      inclinarQuat(_quatDestino, this.incl);
    }
    // a viagem tomada pelo gesto: a câmera já é a do destino, e só a mira desliza
    if (this.miraTomada) {
      const falta = giro < 1 ? (1 - giro) / (1 - this.giroNaRampa) : 0;
      vista.copy(_quatDestino).multiply(_inverso.identity().slerp(this.miraTomada, falta));
      quat.copy(vista);
      pos.copy(_posDestino);
      return 0;
    }
    const ja = this.giroNaRampa;
    vista.copy(ja > 0 ? this.vistaNaRampa : _quatPartida);
    const antes = this.destinoNaRampa;
    if (ja > 0 && antes.angleTo(_quatDestino) < VIRADA_NA_RAMPA_RAD) {
      vista.premultiply(_inverso.copy(antes).invert()).premultiply(_inverso.copy(antes).slerp(_quatDestino, ja));
    }
    if (giro > ja) vista.slerp(_quatDestino, (giro - ja) / (1 - ja));
    quat.copy(vista);
    if (!this.viajando) {
      _dirA.copy(_posPartida).sub(this.alvo).normalize();
      _dirB.copy(_posDestino).sub(this.alvo).normalize();
      slerpDir(_dirA, _dirB, giro, _dir);
      pos.copy(this.alvo).addScaledVector(_dir, d);
      return 0;
    }
    if (desvio > 0) {
      quat.premultiply(_quatDoDesvio.setFromAxisAngle(this.desvio.eixo, this.desvio.rad * desvio));
    }
    const foco = this.focoDaPartida;
    _dirA.copy(foco).sub(_posPartida).normalize().applyQuaternion(_inverso.copy(_quatPartida).invert());
    _dirB.copy(this.alvo).sub(_posDestino).normalize().applyQuaternion(_inverso.copy(_quatDestino).invert());
    slerpDir(_dirA, _dirB, giro, _dir).applyQuaternion(quat);
    // o foco medido da ponta mais perto dele: de longe os dígitos não chegam
    if (daPartida < 0.5) _foco.copy(foco).lerp(this.alvo, daPartida);
    else _foco.copy(this.alvo).lerp(foco, aoDestino);
    pos.copy(_foco).addScaledVector(_dir, -d);
    // o horizonte é o da altura de AGORA, e não o do pouso: rodar para dentro
    // no meio da viagem não pode tirar do quadro um destino ainda longe. A
    // altura conta pelo foco, que quem só passa ao lado do destino não pousa
    const horizonte = this.horizonteEm(d + _foco.distanceTo(this.alvo));
    const fim = Math.max(0, this.incl - this.horizonteSeguido + horizonte);
    return fim + (this.partida.incl - fim) * incl;
  }

  /** a PARTIDA de uma rampa nova é o enquadramento assentado, tal como está */
  private partirDoEstado() {
    const p = this.partida;
    p.alvo.copy(this.alvo);
    p.raio = this.raio;
    p.nucleo = this.nucleo;
    p.eixoDe.copy(this.eixoDe);
    p.temPai = this.pai !== null;
    if (this.pai) p.pai.copy(this.pai);
    p.giro.copy(this.giro);
    p.polo.copy(this.polo);
    p.distancia = this.distanciaPinada;
    p.incl = this.incl;
    p.lente = this.kLente;
    p.horizonte = this.horizonteNaTela;
  }

  /**
   * MATERIALIZA a pose da tela como PARTIDA de uma rampa nova — o
   * conserto do clique com rampa em voo. `selecionar` e `focar`
   * derivavam a partida do ESTADO do rig, que durante uma rampa é o
   * DESTINO dela: a rampa nova nascia no fim da antiga e o pedaço que
   * faltava acontecia num quadro (medido: 50° a 128°). E o par
   * canônico — clique escolhe, duplo clique mergulha — caía SEMPRE
   * nisso, porque a janela do duplo (0,5 s) é menor que a rampa da
   * seleção.
   *
   * O REFERENCIAL É SINTÉTICO por necessidade: `escreverPose` sempre
   * olha o próprio alvo, e a pose no meio de uma rampa não olha para
   * alvo nenhum — então o ponto que a mira atravessa (à distância
   * interpolada) vira o "alvo" da partida, com pino, raio pela lei
   * linear e giro recomposto por `giroQueProduz`. Alimentada de volta
   * no `escreverPose`, esta partida reproduz a pose da tela exata —
   * e `recompor` a translada como qualquer outra. A inclinação da tela
   * já está na mira (`poseNaTela`), então a da partida sintética é zero.
   */
  private partirDaTela(
    outPos: THREE.Vector3,
    outMira: THREE.Vector3,
    outUp: THREE.Vector3
  ) {
    const aoLonge = this.poseNaTela(outPos, outMira, outUp);
    const p = this.partida;
    p.alvo.copy(outPos).addScaledVector(outMira, aoLonge);
    p.eixoDe.copy(p.alvo);
    p.temPai = false;
    p.polo.copy(this.polo);
    p.raio =
      this.fatorDeEnquadramento > 0
        ? aoLonge / this.fatorDeEnquadramento
        : this.raio;
    p.distancia = aoLonge;
    p.incl = 0;
    // a lente da tela é a do último quadro: a rampa nova parte dela
    p.lente = this.lenteNaTela;
    p.horizonte = this.horizonteNaTela;
    this.repousoDe(p.eixoDe, p.alvo, null, p.polo, _repouso);
    _dir.copy(outMira).negate();
    giroQueProduz(_dir, outUp, _repouso, p.polo, p.giro);
  }

  /** a rampa entre degraus ainda está andando? (a captura espera por ela) */
  get animando(): boolean {
    return this.rampaT < 1;
  }

  /** a duração da rampa VIVA, em s — a que a travessia escolheu (item 110) */
  get duracaoDaRampa(): number {
    return this.rampaDuracaoS;
  }

  /** ...e quanto falta dela, em s (0 = câmera assentada) */
  get restoDaRampa(): number {
    return (1 - this.rampaT) * this.rampaDuracaoS;
  }

  /** a câmera está indo de um alvo a outro? (a re-mira da seleção não é viagem) */
  get emViagem(): boolean {
    return this.viajando && this.rampaT < 1;
  }

  /**
   * A DISTÂNCIA que o último quadro escreveu, em pc — pinada quando o
   * visitante mexeu na roda, e a conta do enquadramento quando não.
   * É esta a grandeza que a porta `?d=` publica em raios do alvo.
   */
  get distancia(): number {
    return this.distanciaPinada ?? this.distanciaEnquadrada;
  }

  /** a distância PURA do enquadramento — a que `?d=` ausente reproduz. */
  get distanciaDoEnquadramento(): number {
    return this.distanciaEnquadrada;
  }

  /** o visitante pinou a distância? (`null` = a conta de sempre) */
  get distanciaEstaPinada(): boolean {
    return this.distanciaPinada !== null;
  }

  /**
   * A DISTÂNCIA EM RAIOS DO ALVO — a unidade da porta `?d=`, e a única
   * que sobrevive à troca de alvo e à troca de tela. `null` quando não
   * há régua (raio zero, o instante antes do primeiro enquadramento).
   */
  get distanciaEmRaios(): number | null {
    const regua = this.raioDoAlvo;
    return regua > 0 ? this.distancia / regua : null;
  }

  /** o alvo tem PAI (o degrau "lua")? — o religador do relógio pergunta */
  get temPai(): boolean {
    return this.pai !== null;
  }

  /** a régua do `?d=` do alvo vivo, em pc — o raio enquadrado, salvo `regua` */
  get raioDoAlvo(): number {
    return this.regua ?? this.raio;
  }

  /**
   * A RÉGUA DO SOLO, em pc — o raio MÁXIMO REAL do corpo alvo quando
   * quem focou o conhece, e o de enquadramento quando não (ver
   * `pisoRaio`). É dela que saem o PISO do zoom, o freio do giro e o teto
   * da inclinação, e é por isso que ela tem um lugar só: as três leis
   * medem a mesma altura.
   */
  private get reguaDoSolo(): number {
    return this.pisoRaio !== null && this.pisoRaio > 0 ? this.pisoRaio : this.raio;
  }

  /**
   * guarda a régua do solo de um foco novo — o par `pisoRaio`/`kDoPiso` e
   * a luneta. A lente de destino volta aos 58°: a luneta é de UM alvo, e
   * quem a leva até lá é a rampa (ver `apply`), nunca um quadro só.
   */
  private guardarSolo(opcoes: SoloDoAlvo) {
    this.pisoRaio =
      opcoes.pisoRaio !== undefined && opcoes.pisoRaio !== null && opcoes.pisoRaio > 0
        ? opcoes.pisoRaio
        : null;
    this.kDoPiso = opcoes.kDoPiso !== undefined && opcoes.kDoPiso > 0 ? opcoes.kDoPiso : K_MIN_RAIOS;
    this.semChao = opcoes.semChao === true;
    this.aceitaLuneta = opcoes.luneta === true;
    this.raioMedio = opcoes.raioMedio ?? null;
    this.kLente = 1;
  }

  /**
   * A que altura (pc) um ponto está do alvo: da superfície ou, se ele não tem
   * uma, do centro — sem encolher além do raio em que a roda para.
   */
  alturaSobreOAlvo(posicao: THREE.Vector3): number {
    const d = posicao.distanceTo(this.alvo);
    if (this.semChao || this.pisoRaio === null) return Math.max(d, this.pisoDeZoom);
    return Math.abs(d - this.pisoRaio);
  }

  /** PISO do zoom: `kDoPiso` réguas do solo. Ver `K_MIN_RAIOS` e `K_PISO_DO_CORPO`. */
  get pisoDeZoom(): number {
    return this.kDoPiso * this.reguaDoSolo;
  }

  /**
   * O ZOOM DA RODA, a coordenada contínua dela: a distância REAL vezes o
   * fator da lente. Acima do piso é a própria distância (`k = 1`); no
   * piso de um alvo com luneta ela continua descendo pela lente.
   */
  get zoomEfetivo(): number {
    return this.distancia * this.kLente;
  }

  /** o piso da roda: o do zoom, ou o batente da luneta quando o alvo a aceita */
  get pisoEfetivo(): number {
    return this.aceitaLuneta ? this.pisoDeZoom * K_MIN_DA_LUNETA : this.pisoDeZoom;
  }

  /**
   * O ZOOM DO TOQUE NOVO: o `zoomEfetivo` que multiplica a ALTURA sobre o chão
   * por `fator` (a distância, onde não há chão). É o que faz o chão crescer na
   * medida dos dedos: por distância, dobrar a pinça a 3 raios já cortava a
   * altura por 5. Do piso para dentro o resto vai à lente, na mesma régua.
   */
  zoomNaAltura(fator: number): number {
    const zoom = this.zoomEfetivo;
    if (!(fator > 0) || !Number.isFinite(fator)) return zoom;
    const piso = this.pisoDeZoom;
    const chao = this.semChao ? 0 : Math.min(this.reguaDoSolo, piso);
    const doPiso = piso - chao;
    const altura = (zoom >= piso || doPiso === 0 ? zoom - chao : (doPiso * zoom) / piso) * fator;
    const novo = altura >= doPiso || doPiso === 0 ? chao + altura : (piso * altura) / doPiso;
    return THREE.MathUtils.clamp(novo, this.pisoEfetivo, Math.max(piso, this.tetoDeZoom));
  }

  /**
   * PINA O ZOOM DA RODA (`zoomEfetivo`). Do piso para cima é
   * `pinarDistancia`, com a lente na casa; abaixo dele, num alvo com
   * luneta, a câmera fica NO piso e a lente fecha, até o batente. O
   * batente é escrito pelo próprio número `K_MIN_DA_LUNETA`, para o
   * `zoomEfetivo` dele ser bit a bit o `pisoEfetivo` — é por igualdade
   * que o fio `zoom` do Director acha a parede e mata o embalo.
   */
  pinarZoom(efetivo: number) {
    if (!Number.isFinite(efetivo) || efetivo <= 0) return;
    const piso = this.pisoDeZoom;
    if (!this.aceitaLuneta || efetivo >= piso) {
      this.pinarDistancia(efetivo);
      return;
    }
    this.pinarDistancia(piso);
    this.kLente = efetivo <= this.pisoEfetivo ? K_MIN_DA_LUNETA : efetivo / piso;
  }

  /**
   * A LUNETA É DO ATLAS e acaba quando ele deixa de escrever a câmera: o
   * voo livre não escreve `fov`, e herdaria os 28°. A volta
   * aos 58° na troca de modo é de um quadro, e é aceita.
   */
  soltarLuneta(camera: THREE.PerspectiveCamera) {
    this.kLente = 1;
    this.lenteNaTela = 1;
    this.horizonteNaTela = 0;
    this.partida.lente = 1;
    this.partida.horizonte = 0;
    if (camera.fov !== ATLAS_FOV_GRAUS) {
      camera.fov = ATLAS_FOV_GRAUS;
      camera.updateProjectionMatrix();
    }
  }

  /** a inclinação da vista, em radianos (0 = olhando o alvo) — ver `incl` */
  get inclinacao(): number {
    return this.incl;
  }

  /**
   * A POSE DO VISITANTE para o link (`?cam=`) — `null` quando ninguém
   * mexeu: a pose é a que o link refaz sozinho no instante dele — a chegada
   * (enquanto o relógio não a envelheceu, `CHEGADA_VELHA_RAD`) ou o giro de
   * repouso —, com a inclinação que a altura pede e a lente da casa. Quem abre
   * o link tem o pai onde ele está: o lado preso (`VOLTA_CURTA_S`) vai no giro.
   */
  get poseDoLink(): PoseDoLink | null {
    const g = _giroDoLink.copy(this.giro);
    const { pai } = this;
    if (this.paiDeVerdade) {
      this.repousoDe(this.eixoDe, this.alvo, pai, this.polo, _dirAgora);
      poseDoVisitante(_dirAgora, this.polo, this.giro, _dirAgora, _upAgora);
      this.pai = this.paiDeVerdade;
      this.repousoDe(this.eixoDe, this.alvo, this.pai, this.polo, _repouso);
      giroQueProduz(_dirAgora, _upAgora, _repouso, this.polo, g);
    }
    const repouso = this.naChegada
      ? g.angleTo(this.giroDaChegada(_giroDeAgora)) < CHEGADA_VELHA_RAD
      : this.paiDeVerdade === null && this.anguloDoGiro < 1e-9;
    this.pai = pai;
    if (repouso && this.incl === this.horizonteSeguido && this.kLente === 1) return null;
    // w ≥ 0: q e −q são a mesma rotação, e o link escreve uma só
    const s = g.w < 0 ? -1 : 1;
    return { giro: [s * g.x, s * g.y, s * g.z, s * g.w], incl: this.incl, k: this.kLente };
  }

  /**
   * APLICA A POSE DO LINK (`?cam=`) sobre o foco já feito — DEPOIS do
   * `?d=`, porque `pinarDistancia` devolve a lente à casa e o teto da
   * inclinação se mede na distância. Mexe só no estado de destino, então
   * uma rampa em voo pousa nela. Solta a chegada (o giro do link já é a
   * pose inteira) e a inércia de qualquer gesto.
   */
  aplicarPoseDoLink(p: PoseDoLink) {
    this.esquecerOGiro();
    this.naChegada = false;
    this.giro.set(p.giro[0], p.giro[1], p.giro[2], p.giro[3]).normalize();
    this.inclinarPara(Math.max(0, p.incl));
    this.kLente = this.aceitaLuneta ? THREE.MathUtils.clamp(p.k, K_MIN_DA_LUNETA, 1) : 1;
    // só a pose da chegada liga a marca; qualquer outra (a passagem do giro
    // da tela na chegada) a deixa como está
    if (p === this.poseDaChegada) {
      this.inclHerdada = this.incl > 0;
      this.inclPedidaNaChegada = 0;
    }
  }

  /**
   * A INCLINAÇÃO QUE A ALTURA PEDE a `d` pc do alvo — ver
   * `inclinacaoDoHorizonte`. Só num corpo em que se desce até o chão, e só
   * com o zoom do visitante: `null` é o enquadramento, que olha o alvo.
   */
  private horizonteEm(d: number | null): number {
    return d !== null && this.raioMedio !== null ? inclinacaoDoHorizonte(d / this.raioMedio) : 0;
  }

  /** A VISTA PASSA A TER ESTA INCLINAÇÃO, exata, na distância em que já está */
  private inclinarPara(incl: number) {
    this.incl = incl;
    this.horizonteSeguido = this.horizonteEm(this.distanciaPinada);
  }

  /** a vista está perto o bastante da inclinação do horizonte para andar com ela? */
  private get seguindoOHorizonte(): boolean {
    return (
      !this.inclHerdada &&
      Math.abs(this.incl - this.horizonteSeguido) <= INCLINAR_QUE_APAGA_A_CHEGADA_RAD
    );
  }

  /**
   * O ZOOM ANDOU, E O HORIZONTE COM ELE: a vista que está nele o acompanha, e
   * o pouco que o dedo somou some pelo caminho — a mão inteira escorrega numa
   * pinça, e a soma disso não pode acabar no tapete de terreno. A vista que o
   * visitante inclinou de propósito fica como ele a deixou, até o horizonte
   * passar por ela.
   */
  private seguirOHorizonte(horizonte: number) {
    const sobra = this.incl - this.horizonteSeguido;
    const passouPorEla = !this.inclHerdada && sobra * (this.incl - horizonte) < 0;
    if (this.seguindoOHorizonte || passouPorEla) {
      const folga = INCLINAR_QUE_APAGA_A_CHEGADA_RAD;
      const resta = Math.exp(-Math.abs(horizonte - this.horizonteSeguido) / (15 * GRAU));
      this.incl = horizonte + THREE.MathUtils.clamp(sobra, -folga, folga) * resta;
    }
    this.horizonteSeguido = horizonte;
  }

  /**
   * A POSE DA ENTRADA PELA TERRA (15/12): o Director a registra antes de
   * aplicá-la (`aplicarPoseDoLink`), e é ela, e só ela, que liga a marca
   * `inclHerdada`. Um `?cam=` do visitante nunca passa por aqui.
   */
  herdarInclinacaoDaChegada(p: PoseDoLink) {
    this.poseDaChegada = p;
  }

  /** a marca da chegada apaga de vez — a pose dela não a religa mais */
  private esquecerAChegada() {
    this.inclHerdada = false;
    this.poseDaChegada = null;
  }

  /**
   * QUANTO DO TETO A INCLINAÇÃO HERDADA AINDA TEM, em [0, 1] (15/12): 1
   * até `INICIO_DA_INCLINACAO_HERDADA` da distância em que o globo cabe na
   * área útil, 0 quando ele cabe nela com folga
   * (`FOLGA_DA_INCLINACAO_HERDADA`), smoothstep entre os dois. A
   * distância em que o limbo toca a borda útil sai do `fatorDeEnquadramento`
   * (`MARGEM / sen(meia-abertura útil menor)`, a conta de `enquadrar`).
   * Sem quadro registrado ainda, 1: não se cede sem medida.
   */
  private get cedenciaDaChegada(): number {
    const regua = this.reguaDoSolo;
    const fator = this.fatorDeEnquadramento;
    const d = this.distancia;
    if (!(regua > 0 && fator > 0 && d > 0)) return 1;
    const toca = (regua * fator) / MARGEM_DE_ENQUADRAMENTO;
    return 1 - THREE.MathUtils.smoothstep(
      d,
      toca * INICIO_DA_INCLINACAO_HERDADA,
      toca * FOLGA_DA_INCLINACAO_HERDADA
    );
  }

  /**
   * O TETO DA INCLINAÇÃO, em radianos: `asin(R/d) + 10°`. `asin(R/d)` é o
   * ângulo entre o centro do corpo e o limbo visto da câmera — arfar isso
   * põe o horizonte no centro do quadro; os 10° a mais
   * (`CEU_ALEM_DO_HORIZONTE_RAD`) deixam céu acima dele. Anda com a
   * distância: ao afastar ele desce CONTÍNUO, e o grampo do quadro
   * (`consumirAInclinacao`) leva θ junto, sem salto. De longe sobram só
   * os 10°.
   */
  get tetoDaInclinacao(): number {
    const regua = this.reguaDoSolo;
    const d = this.distancia;
    const limbo = regua > 0 && d > 0 ? Math.asin(Math.min(1, regua / d)) : 0;
    return limbo + CEU_ALEM_DO_HORIZONTE_RAD;
  }

  /**
   * QUANTO DO GIRO PASSA, perto do solo — ver `FREIO_DO_SOLO_RAIOS`. Lido
   * também pelo sobrevoo da entrada na Terra, que pede órbita em graus/s.
   * `1` (freio nenhum) enquanto não há régua: no primeiro quadro de um
   * foco a distância do enquadramento ainda não foi registrada, e frear
   * ali seria inventar um solo onde não se mediu nenhum.
   */
  get freioDoSolo(): number {
    if (this.semChao) return this.lenteNaTela;
    const regua = this.reguaDoSolo;
    if (!(regua > 0)) return 1;
    const raios = this.distancia / regua;
    if (!(raios > 0)) return 1;
    // vezes a lente da tela: com a luneta fechada cada pixel cobre menos
    // céu, e sem o fator a superfície fugiria do dedo
    return THREE.MathUtils.clamp(
      (raios - 1) / FREIO_DO_SOLO_RAIOS,
      FREIO_MINIMO_DO_SOLO,
      1
    ) * this.lenteNaTela;
  }

  /**
   * TETO do zoom: o enquadramento do SISTEMA INTEIRO centrado no alvo —
   * `enquadrar(raio = órbita mais externa + |alvo|)`. A soma é o que
   * torna a promessa verdadeira para um alvo fora do centro: uma esfera
   * da órbita de Plutão pendurada em Saturno não conteria o sistema.
   *
   * A ESFERA É CENTRADA NO SOL e não no corpo, e isso é o que a torna
   * honesta: uma esfera de 35,4 UA pendurada em Plutão não contém o
   * sistema — um corpo do lado oposto da mesma órbita fica a até ~71 UA
   * do centro dela, e a promessa "quem enquadra a órbita de fora
   * enquadra tudo que está dentro" seria falsa. Com o centro na origem
   * ela é verdade por construção: toda órbita do retrato cabe dentro da
   * mais externa.
   *
   * O NÚMERO DO TETO, NUM LUGAR SÓ — aqui, que é onde ele é CALCULADO
   * (quem precisar dele cita esta docstring em vez de repeti-lo). Com o
   * alvo no Sol, o retângulo útil vigente em `ui = 1` e tela de mesa
   * (aspecto ≥ 1, onde quem aperta é o vertical), a roda para a
   * **133,68 UA do Sol** — `35,4213 UA × 1,2 / sen(meia-abertura útil)`
   * sob a lente de 58° (item 86; a 35° eram 226,84) —, e como o alvo é
   * a própria origem essa distância é a distância a casa, sem triângulo
   * nenhum. Ela ANDA com o HUD e com `?ui=`: 126,30 UA em `ui = 0,85`,
   * 147,48 UA em `ui = 1,4` (desde 09/09, com o rodapé numa fileira). O trilho de `atlasRig.test.ts` deriva o
   * número de `enquadrar()` e quebra se ele envelhecer aqui.
   *
   * ATÉ 23/08 ESTE NÚMERO MORAVA num método `focarNoSistema` do rig, que
   * enquadrava esta mesma esfera. Ele morreu com o item 61: a abertura
   * desceu para a borda do sistema interno e nenhum caminho de produção
   * chamava mais aquele método — o que a Escada chama é o `focar` de
   * baixo, direto. Dois métodos com o mesmo nome e esferas diferentes
   * eram uma armadilha para quem lesse depois.
   *
   * O Atlas nasceu NESTE teto até 23/08, desceu para a borda do sistema
   * interno com o item 61, e desde 29/08 NASCE AQUI DE NOVO — a escolha
   * dele pela folha da abertura sob a lente nova: o sistema inteiro,
   * estilo NASA Eyes. O curso da roda é todo para dentro; mais longe que
   * "o sistema em quadro" não há assunto, há fundo de céu.
   *
   * O `max` com a distância do último enquadramento é a guarda do
   * relógio: a órbita mais externa aqui vem do RETRATO congelado, e com
   * `?jd=` de outra data a casa VIVA pode ser um pouco maior. Sem o
   * `max`, o primeiro estalo para fora daria um pulinho para dentro.
   */
  get tetoDeZoom(): number {
    const doSistema =
      this.fatorDeEnquadramento > 0
        ? this.fatorDeEnquadramento * (orbitaMaisExterna().raio + this.alvo.length())
        : 0;
    // ...e nunca abaixo de onde a câmera JÁ está: quem parou uma viagem além
    // dele aproxima dali, sem ser puxado para dentro no primeiro estalo
    return Math.max(this.distanciaEnquadrada, doSistema, this.distanciaPinada ?? 0);
  }

  /**
   * PINA a distância ao alvo, em pc — a escrita da roda e, na etapa
   * seguinte, a da porta `?d=`. `null` devolve o enquadramento puro.
   *
   * DURANTE A RAMPA a roda re-mira o DESTINO dela: o pino é a distância
   * de chegada, o deslize continua rumo ao valor corrigido, e nada
   * salta — a tela segue na interpolação, só a ponta anda. Recusar aqui
   * (a lei até o item 110) engolia o gesto em silêncio por até 2,2 s
   * depois de CADA clique: `gestos.ts` consome a inércia da roda e
   * entrega os estalos de qualquer jeito, então o estalo recusado não
   * volta. Não é segunda mão na mesma distância: a rampa escreve a POSE
   * do quadro, o pino escreve a chegada — e os estalos já nascem da
   * chegada (`Director` os deriva de `distancia`, que durante a rampa É
   * o destino). Fora da faixa `[piso, teto]` o valor é grampeado, nunca
   * recusado — a câmera para NA parede em vez de o gesto sumir. Quem
   * mata a inércia que sobrou é o fio `zoom` do `Director` (item 115),
   * do lado de fora: aqui não há como saber se o grampo cortou um gesto
   * do visitante ou uma correção de rampa.
   */
  pinarDistancia(pc: number | null) {
    if (pc !== null && (!Number.isFinite(pc) || pc <= 0)) return;
    // uma distância pedida por fora (o Esc, o `?d=`) é com a lente da
    // casa: a luneta só existe no piso, e só a roda a fecha (`pinarZoom`)
    this.kLente = 1;
    if (pc === null) {
      this.distanciaPinada = null;
      return;
    }
    const piso = this.pisoDeZoom;
    const teto = Math.max(piso, this.tetoDeZoom);
    this.distanciaPinada = THREE.MathUtils.clamp(pc, piso, teto);
  }

  /**
   * ARRASTO DO PONTEIRO, os DOIS eixos — e cada um gira em torno de um
   * EIXO DA TELA, que é a lei única desde 26/08 (item 102):
   *
   *  · HORIZONTAL (`dx`) gira em torno do eixo VERTICAL da tela;
   *  · VERTICAL (`dy`) gira em torno do eixo HORIZONTAL dela.
   *
   * NÃO HÁ GRAMPO EM NENHUM DOS DOIS, e não é descuido: é a frase dele
   * — *"sem travas para qualquer dos lados sem nenhum limitador de
   * angulo ou coisa parecida"*. O polo se cruza como qualquer outro
   * ponto, a volta é infinita nos dois eixos e o mundo pode ficar de
   * cabeça para baixo. Também não há eixo que MORRA: o par de leis
   * anteriores tinha, cada uma, uma geometria em que o horizontal
   * encolhia a zero (`sen φ` na linha do Sol) ou em que a subida batia
   * numa trava; girando em torno dos eixos da TELA o dedo bate 1:1 em
   * toda geometria, porque os eixos do giro SÃO os da tela.
   *
   * OS SINAIS SÃO OS DA SUPERFÍCIE SEGUINDO O DEDO (o "estilo Google
   * Earth" do projeto irmão), e são os MESMOS de antes desta obra:
   * arrastar para a DIREITA leva a câmera para a esquerda e o alvo para
   * a direita; arrastar para BAIXO leva a câmera para cima e o alvo
   * para baixo. Quem os aplica é `consumirOGiro`, com os dois negativos
   * declarados lá. `atlasRig.test.ts` cobra os dois contra a base REAL
   * da câmera depois do `apply` — se alguém trocar um sinal, o teste vê
   * pelo eixo da matriz, não pela fórmula repetida.
   *
   * NÃO HÁ MAIS O QUE ENROLAR: o acumulador é um quaternion, e um
   * quaternion é periódico por construção — não existe o número sem
   * teto que a `volta` precisava aparar.
   *
   * O DELTA NÃO ENTRA DIRETO NO ACUMULADOR (item 102, P1): ele cai na
   * CAIXA DE ENTRADA do quadro, e quem o vira rotação é o
   * `consumirOGiro`, com o filtro da inércia no meio. O que chega aqui
   * já vem em radianos porque a sensibilidade é do GESTO — o filtro é do
   * QUADRO, e misturar as duas contas faria o tato depender de quantos
   * `pointermove` o navegador entregou.
   */
  addOrbitDelta(dx: number, dy: number) {
    this.naChegada = false;
    if (Number.isFinite(dx)) this.entrada.volta += dx * ARRASTO_RAD_POR_PX;
    if (Number.isFinite(dy)) this.entrada.altura += dy * ARRASTO_RAD_POR_PX;
  }

  /**
   * O ARRASTO DO TOQUE NOVO, de um ponto da tela a outro (px): gira o que leva
   * o chão que estava sob o dedo a ficar sob ele — a conta é pelo raio que sai
   * da câmera, então vale também com a vista no horizonte. Entra na mesma caixa,
   * dividido pelo freio que o consumo multiplica.
   */
  arrastarOChao(
    camera: THREE.PerspectiveCamera,
    de: { x: number; y: number },
    ate: { x: number; y: number },
    larguraPx: number,
    alturaPx: number
  ) {
    const dx = ate.x - de.x;
    const dy = ate.y - de.y;
    // no meio de uma viagem a câmera não é a do alvo: vale o ganho de sempre
    if (this.rampaT < 1) {
      this.addOrbitDelta(dx, dy);
      return;
    }
    const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
    const regua = this.semChao ? 0 : this.reguaDoSolo;
    const abaixo = (2 * tan * (this.distancia - regua)) / (alturaPx * regua);
    const deLonge = (2 * Math.PI * this.lenteNaTela) / alturaPx;
    const teto = regua > 0 && abaixo > 0 ? Math.min(deLonge, FOLGA_DO_CHAO * abaixo) : deLonge;
    const chao = (x: number, y: number, out: THREE.Vector3): boolean => {
      out.set(
        ((2 * x) / larguraPx - 1) * tan * (larguraPx / alturaPx),
        (1 - (2 * y) / alturaPx) * tan,
        -1
      ).normalize().applyQuaternion(camera.quaternion);
      _delta.copy(camera.position).sub(this.alvo);
      const b = _delta.dot(out);
      const raiz = b * b - _delta.lengthSq() + regua * regua;
      if (!(regua > 0 && b < 0 && raiz > 0)) return false;
      out.multiplyScalar(-b - Math.sqrt(raiz)).add(_delta);
      return true;
    };
    let volta = dx * teto;
    let altura = dy * teto;
    if (chao(de.x, de.y, _dirA) && chao(ate.x, ate.y, _dirB)) {
      // nos eixos da tela sem a inclinação, girar (altura, volta) leva o ponto
      // (x, y, z) a andar (volta·z, −altura·z): é só dividir o que falta por z
      this.repousoDe(this.eixoDe, this.alvo, this.pai, this.polo, _dirAgora);
      poseDoVisitante(_dirAgora, this.polo, this.giro, _dirAgora, _upAgora);
      _eixoDaTela.crossVectors(_upAgora, _dirAgora).normalize();
      _upAgora.crossVectors(_dirAgora, _eixoDaTela);
      const z = (_dirA.dot(_dirAgora) + _dirB.dot(_dirAgora)) / 2;
      _dirB.sub(_dirA);
      const alturaDoChao = -_dirB.dot(_upAgora) / z;
      const voltaDoChao = _dirB.dot(_eixoDaTela) / z;
      const f = Math.min(1, (Math.hypot(dx, dy) * teto) / Math.hypot(alturaDoChao, voltaDoChao));
      volta = voltaDoChao * f;
      altura = alturaDoChao * f;
    }
    const freio = this.freioDoSolo;
    this.naChegada = false;
    if (Number.isFinite(volta)) this.entrada.volta += volta / freio;
    if (Number.isFinite(altura)) this.entrada.altura += altura / freio;
  }

  /** O DEDO SOLTOU: o giro segue na velocidade dele e morre sozinho */
  embalarOGiro() {
    const { altura, volta } = this.dedo;
    const v = Math.hypot(altura, volta);
    this.segurarOGiro();
    if (!(v > EMBALO_MINIMO)) return;
    const f = Math.min(1, EMBALO_MAX / v);
    this.embalo.altura = altura * f;
    this.embalo.volta = volta * f;
  }

  /** O DEDO ENCOSTOU: o embalo para na hora. Diz se havia um. */
  segurarOGiro(): boolean {
    const ia = this.embalandoGiro;
    this.dedo.altura = this.dedo.volta = 0;
    this.embalo.altura = this.embalo.volta = 0;
    return ia;
  }

  /** o giro ainda anda sozinho depois de o dedo soltar? (a captura espera) */
  get embalandoGiro(): boolean {
    return this.embalo.altura !== 0 || this.embalo.volta !== 0;
  }

  /** o que o embalo anda num eixo neste quadro (a integral exata, em qualquer taxa) */
  private gastarOEmbalo(eixo: 'altura' | 'volta', dt: number): number {
    const v = this.embalo[eixo];
    const fica = Math.exp(-dt / EMBALO_DO_GIRO_S);
    this.embalo[eixo] = Math.abs(v * fica) < EMBALO_MORTO ? 0 : v * fica;
    return v * EMBALO_DO_GIRO_S * (1 - fica);
  }

  /**
   * O GESTO DA INCLINAÇÃO (07/10): o deslocamento VERTICAL, em px de tela,
   * de Shift + arrastar, do botão direito ou dos dois dedos juntos.
   * ARRASTAR PARA CIMA levanta a vista rumo ao horizonte (`dy < 0`
   * aumenta θ) — o chão foge do dedo, como no Google Maps. A mesma
   * sensibilidade e a mesma caixa de entrada filtrada do giro.
   */
  addTiltDelta(dy: number) {
    this.naChegada = false;
    if (Number.isFinite(dy)) this.entradaDaIncl.caixa -= dy * ARRASTO_RAD_POR_PX;
  }

  /**
   * O QUADRO DA INCLINAÇÃO — a caixa pelo filtro da inércia (a conta de
   * `consumirOGiro`, sem o freio do solo: arfar não varre chão), e o
   * GRAMPO em `[0, tetoDaInclinacao]` a cada quadro. É o grampo de todo
   * quadro, e não só do gesto, que faz o afastar da roda baixar θ sozinho
   * e contínuo (o teto desce com a distância). Longe do chão, com θ = 0 e
   * caixa vazia, nada se escreve — a pose de sempre, bit a bit.
   */
  private consumirAInclinacao(dt: number) {
    const e = this.entradaDaIncl;
    const entrada = e.caixa;
    e.caixa = 0;
    // inclinar de propósito: a vista é do visitante, o teto volta ao de
    // sempre. O tremor dos dedos na pinça vai e volta e não soma
    if (entrada !== 0) {
      this.inclPedidaNaChegada += entrada;
      if (!this.inclHerdada || Math.abs(this.inclPedidaNaChegada) > INCLINAR_QUE_APAGA_A_CHEGADA_RAD) {
        this.esquecerAChegada();
      }
    }
    let passo: number;
    if (dt > 0) {
      const quadros = dt * 60;
      const k = this.suavizacao ** quadros;
      passo = entrada * (1 - k) + e.suav * k;
      if (Math.abs(passo) < GIRO_MORTO_RAD * quadros) passo = 0;
      e.suav = passo;
    } else {
      passo = entrada + e.suav;
      e.suav = 0;
    }
    const horizonte = this.horizonteEm(this.distanciaPinada);
    if (horizonte !== this.horizonteSeguido) this.seguirOHorizonte(horizonte);
    if (passo === 0 && this.incl === 0) {
      if (this.inclHerdada) this.esquecerAChegada();
      return;
    }
    // a inclinação herdada da chegada cede com o globo cabendo na área útil
    const teto = this.inclHerdada
      ? this.tetoDaInclinacao * this.cedenciaDaChegada
      : this.tetoDaInclinacao;
    this.incl = THREE.MathUtils.clamp(this.incl + passo, 0, teto);
    // na parede a inércia morre — senão a primeira volta do dedo seria
    // gasta desfazendo embalo contra o grampo
    if (this.incl === 0 || this.incl === teto) e.suav = 0;
    // ...e cedeu até a do horizonte: dali em diante é ela que manda
    if (this.inclHerdada && this.incl <= horizonte) {
      this.incl = horizonte;
      this.esquecerAChegada();
    }
  }

  /**
   * O GIRO DO QUADRO — a caixa de entrada passada pelo filtro da inércia
   * e somada na órbita. Roda no `apply`, que é quem tem `dt`, ANTES de a
   * pose ser escrita.
   *
   * O FILTRO, e ele é as duas metades do tato de uma vez
   * (`SUAVIZACAO_DO_GIRO`): enquanto o dedo anda, o degrau bruto de cada
   * evento chega diluído (fim do serrilhado a 40 fps); quando ele solta,
   * a caixa fica vazia e o resto decai sozinho — o giro MORRE MACIO.
   *
   * SEM RELÓGIO NÃO HÁ FILTRO. `dt ≤ 0` quer dizer «nenhum tempo passou»
   * (o `apply` avulso do `enquadrarAgora`, e todo oráculo que escreve a
   * pose sem encenar quadros): `0,8^0 = 1` engoliria a caixa sem mover
   * nada, e o delta do visitante sumiria. Aí o passo entra INTEIRO e não
   * deixa rastro — que é, letra por letra, o que este método fazia antes
   * de existir.
   *
   * O GRAMPO DA INCLINAÇÃO MORREU AQUI, e com ele a "borracha" que todo
   * controle mal grampeado tem: não há mais faixa a estourar, porque
   * não há mais coordenada. O passo do quadro vira uma rotação e a
   * rotação sempre cabe.
   */
  private consumirOGiro(dt: number) {
    const entradaAltura = this.entrada.altura;
    const entradaVolta = this.entrada.volta;
    this.entrada.altura = 0;
    this.entrada.volta = 0;
    let passoAltura: number;
    let passoVolta: number;
    if (dt > 0) {
      const quadros = dt * 60;
      const k = this.suavizacao ** quadros;
      const morto = GIRO_MORTO_RAD * quadros;
      // no toque novo `suav` é o que FALTA girar: a mesma curva em quadros
      // iguais, e um engasgo não faz o chão passar do dedo
      const novo = this.toqueNovo;
      const passo = (entrada: number, suav: number) =>
        novo ? (entrada + suav) * (1 - k) : entrada * (1 - k) + suav * k;
      passoAltura = passo(entradaAltura, this.suav.altura);
      passoVolta = passo(entradaVolta, this.suav.volta);
      // MORTO ZERA DE VEZ: sem o corte o exponencial nunca chega a zero e
      // sobra um tremor de float reescrevendo a pose para sempre. Só na
      // CAUDA (caixa vazia no eixo): uma entrada contínua e lenta — o
      // sobrevoo da entrada na Terra a 60 quadros/s — tem passo de partida
      // abaixo do corte e nunca sairia do repouso
      if (entradaAltura === 0 && Math.abs(passoAltura) < morto) passoAltura = 0;
      if (entradaVolta === 0 && Math.abs(passoVolta) < morto) passoVolta = 0;
      this.suav.altura = novo && passoAltura !== 0 ? entradaAltura + this.suav.altura - passoAltura : passoAltura;
      this.suav.volta = novo && passoVolta !== 0 ? entradaVolta + this.suav.volta - passoVolta : passoVolta;
      if (novo) {
        const lembra = Math.exp(-dt / MEMORIA_DO_DEDO_S);
        this.dedo.altura = this.dedo.altura * lembra + (entradaAltura / dt) * (1 - lembra);
        this.dedo.volta = this.dedo.volta * lembra + (entradaVolta / dt) * (1 - lembra);
        passoAltura += this.gastarOEmbalo('altura', dt);
        passoVolta += this.gastarOEmbalo('volta', dt);
      }
    } else {
      passoAltura = entradaAltura + this.suav.altura;
      passoVolta = entradaVolta + this.suav.volta;
      this.suav.altura = 0;
      this.suav.volta = 0;
    }
    // NADA A FAZER é nada a ESCREVER: a pose parada não toca no
    // quaternion, e é por construção que ela fica bit a bit igual à de
    // antes deste filtro existir (a condição de nascimento do item 102)
    if (passoAltura === 0 && passoVolta === 0) return;
    // O ARRASTO DE VERDADE CANCELA O ENDIREITAR: a vontade do visitante
    // ganha da animação que ele interrompeu, e deixar as duas somarem
    // faria a bússola brigar com o dedo no mesmo quadro.
    this.endireitando.total = 0;
    // O FREIO PERTO DO SOLO entra AQUI, no consumo, e nos DOIS eixos: o
    // que ele muda é quanto do gesto chega ao giro, não quanto tempo a
    // inércia dura (`suav` decai pelo relógio, não pela altura).
    const freio = this.freioDoSolo;
    // ---- E AQUI O PAR DE NÚMEROS VIRA UMA ROTAÇÃO ----
    //
    // NÃO HÁ MAIS FAIXA, NEM GRAMPO, NEM `enrolar` — e a ausência é a
    // obra (item 102, 26/08): *"sem travas para qualquer dos lados sem
    // nenhum limitador de angulo"*. Não sobrou coordenada a aparar.
    //
    // UM ÚNICO EIXO, e não dois giros em sequência: o par (vertical,
    // horizontal) é um vetor no plano da TELA, e a rotação que ele pede
    // é em torno do eixo perpendicular a ele — `x` da tela para o
    // arrasto vertical, `y` para o horizontal, e a diagonal exatamente
    // no meio. Compor duas rotações em ordem daria um resultado que
    // depende de qual vem primeiro, e um arrasto na diagonal não tem
    // primeiro. Assim o gesto é o mesmo em qualquer direção — que é
    // metade da palavra "responsividade".
    //
    // OS SINAIS SÃO OS DE SEMPRE, a superfície seguindo o dedo: girar
    // `+altura` em torno de `x` levaria a mira para BAIXO da tela, e o
    // que se quer é o alvo descendo com o dedo, logo a câmera subindo —
    // daí os dois negativos. `addOrbitDelta` documenta a lei; a bancada
    // a cobra contra a matriz REAL da câmera, não contra esta fórmula.
    const emX = -passoAltura * freio;
    const emY = -passoVolta * freio;
    const angulo = Math.hypot(emX, emY);
    if (!(angulo > 0)) return;
    _eixoDaTela.set(emX / angulo, emY / angulo, 0);
    _passoDoGiro.setFromAxisAngle(_eixoDaTela, angulo);
    // PÓS-MULTIPLICAR é o que faz o eixo ser o da tela DE AGORA: o giro
    // mora no frame de repouso, e `Q·R(e)` gira em torno de `Q·e` — o
    // eixo canônico transportado para a pose corrente. Pré-multiplicar
    // giraria em torno do eixo da tela PARADA, e o dedo deixaria de
    // bater 1:1 assim que a câmera saísse do repouso.
    this.giro.multiply(_passoDoGiro).normalize();
  }

  private get suavizacao(): number {
    return this.toqueNovo ? SUAVIZACAO_DO_TOQUE_NOVO : SUAVIZACAO_DO_GIRO;
  }

  /** o dedo largou e a inércia acabou: nada mais a girar neste alvo */
  private esquecerOGiro() {
    this.segurarOGiro();
    this.entrada.altura = 0;
    this.entrada.volta = 0;
    this.suav.altura = 0;
    this.suav.volta = 0;
    this.entradaDaIncl.caixa = 0;
    this.entradaDaIncl.suav = 0;
    this.endireitando.total = 0;
  }

  /**
   * A DIREÇÃO DE REPOUSO deste enquadramento — a pose que a casa daria
   * sem dedo nenhum. Um lugar só para a pergunta, porque quatro
   * caminhos a fazem (o `apply`, o `selecionar`, o `pousar` e a
   * bússola) e uma segunda cópia dela seria a segunda fonte de verdade
   * que a regra 4 proíbe.
   *
   * O DEGRAU "LUA" tem lei própria (`direcaoDaLua`, a mistura que põe o
   * pai no quadro), e é só aqui que a diferença mora.
   */
  private repousoDe(
    eixoDe: THREE.Vector3,
    alvo: THREE.Vector3,
    pai: THREE.Vector3 | null,
    polo: THREE.Vector3,
    out: THREE.Vector3
  ): THREE.Vector3 {
    if (pai) {
      return direcaoDaLua(
        out.copy(eixoDe).sub(ORIGEM),
        _dirPai.copy(alvo).sub(pai),
        polo,
        out
      );
    }
    return direcaoDeRepouso(out.copy(eixoDe).sub(ORIGEM), polo, out);
  }

  /**
   * O GIRO DA CHEGADA — o que leva o repouso deste enquadramento à pose em
   * que se chega a ele: o corpo com a luz de lado, pela face acesa do anel
   * (`direcaoDaChegada`), e a lua com o pai ao fundo e o mesmo piso de luz
   * (`direcaoDaChegadaNaLua`). Só o lado de onde se olha muda: o alto da
   * tela é o da casa naquela direção, e a luz é a do dia.
   */
  private giroDaChegada(out: THREE.Quaternion): THREE.Quaternion {
    const repouso = this.repousoDe(this.eixoDe, this.alvo, this.pai, this.polo, _repousoDaChegada);
    if (this.pai) direcaoDaChegadaNaLua(this.eixoDe, repouso, _chegada);
    else direcaoDaChegada(this.eixoDe, this.polo, this.anelDaChegada, _chegada);
    if (_chegada.equals(repouso)) return out.identity();
    upDoAtlas(_chegada, this.polo, _upDaChegada);
    return giroQueProduz(_chegada, _upDaChegada, repouso, this.polo, out);
  }

  /**
   * QUANTO O HORIZONTE ESTÁ TORTO, em radianos com sinal — o desvio
   * entre o alto da tela de agora e o alto que a casa daria nesta mesma
   * pose (`desvioDaOrientacao`). É o que a bússola do HUD mede.
   *
   * RECOMPOSTA DO ESTADO, e não lida da câmera: o rig é o dono da pose,
   * e perguntar à câmera obrigaria a passá-la aqui — além de responder
   * errado no meio de uma rampa de degrau, que é pose de transição e
   * não a que o visitante escolheu.
   */
  get desvioDoHorizonte(): number {
    this.repousoDe(this.eixoDe, this.alvo, this.pai, this.polo, _dirAgora);
    poseDoVisitante(_dirAgora, this.polo, this.giro, _dirAgora, _upAgora);
    return desvioDaOrientacao(_dirAgora, _upAgora, this.polo);
  }

  /** a bússola está acesa? — com histerese, ver `atualizarBussola` */
  get horizonteTorto(): boolean {
    return this.torto;
  }

  /**
   * O QUE A BÚSSOLA DO HUD MOSTRA (U25/C3e do plano de motion) — três
   * estados, e a diferença entre os dois acesos é o clique:
   * `endireitando` dura EXATAMENTE a rampa (`consumirOEndireitar`), e é
   * o rig quem diz quando ela acabou — nunca um relógio da interface,
   * que terminaria antes ou depois da câmera. A luz âmbar do botão vive
   * neste estado, e o assentamento dela (apagar, esmaecer) só vem
   * quando o horizonte ficou de pé de verdade.
   */
  get estadoDaBussola(): EstadoDaBussola {
    if (this.endireitando.total !== 0) return 'endireitando';
    return this.torto ? 'acesa' : 'apagada';
  }

  /**
   * O QUANTO O DEDO JÁ GIROU, em radianos — a leitura de INSTRUMENTO.
   * Quem a consome é o `atlas-smoke`, que a amostra por quadro para
   * medir o rastro da inércia (prova 21): o acumulador é privado, e sem
   * uma leitura declarada a prova teria de espiar campo interno pelo
   * `window.__director` — que é o tipo de dependência que quebra calada
   * na primeira renomeação.
   *
   * POR `atan2` E NUNCA POR `acos` — a mesma lei que o resto desta casa
   * já declara duas vezes. `Quaternion.angleTo` usa `acos` e perde
   * METADE dos dígitos perto da identidade: ele relata 3e-8 para um
   * giro que está a 1e-16 dela, e a prova que mede "o dedo curto não
   * girou nada" leria ruído como movimento.
   */
  get anguloDoGiro(): number {
    const imaginario = Math.hypot(this.giro.x, this.giro.y, this.giro.z);
    return 2 * Math.atan2(imaginario, Math.abs(this.giro.w));
  }

  /**
   * ENDIREITA O HORIZONTE — o botão de bússola, a sugestão que ele
   * aceitou em 26/08: *"podemos colocar um botao de zerar orientacao,
   * assim como o google maps tem um botao de norte"*.
   *
   * SÓ O ROLL, e é a lei do botão de norte: o Google Maps acerta a
   * bússola sem teletransportar o mapa. Aqui é a mesma promessa — a
   * mira não anda um milirradiano, e o que gira é o alto da tela. Quem
   * virou o planeta de cabeça para baixo continua vendo o mesmo pedaço
   * dele, agora de pé.
   *
   * EM RAMPA E NÃO EM SALTO (`ENDIREITAR_S`): a imagem girando meia
   * volta num quadro é exatamente o "girou sozinho" que o item 102 veio
   * matar — fazê-lo de propósito não o torna menos tonto.
   */
  endireitar() {
    const desvio = this.desvioDoHorizonte;
    if (!Number.isFinite(desvio) || desvio === 0) return;
    // o embalo cancelaria o endireitar como se fosse o dedo
    this.segurarOGiro();
    // o alvo é ZERAR o desvio, então o que se aplica é o negativo dele
    this.endireitando.total = -desvio;
    this.endireitando.t = 0;
    this.endireitando.feito = 0;
  }

  /**
   * O QUADRO DO ENDIREITAR — aplica só o PEDAÇO que falta desde o
   * quadro anterior, em torno da mira.
   *
   * POR DIFERENÇA, e não escrevendo a pose de destino: assim a rampa
   * convive com tudo o mais que mexe no giro no mesmo quadro, e
   * cancelá-la no meio (o que `consumirOGiro` faz quando o dedo anda)
   * deixa a câmera exatamente onde a rampa a tinha levado, sem
   * pulo para trás.
   *
   * O EIXO É `z` DO FRAME DE REPOUSO — a mira. Pós-multiplicar gira em
   * torno da mira DE AGORA (`Q·e_z`), que é a mesma identidade que faz
   * o arrasto girar em torno dos eixos da tela de agora.
   */
  private consumirOEndireitar(dt: number) {
    const passo = this.endireitando;
    if (passo.total === 0) return;
    if (!(dt > 0)) {
      // sem relógio não há rampa: o oráculo que escreve a pose sem
      // encenar quadros recebe o endireitar INTEIRO e sem rastro — a
      // mesma lei do filtro da inércia
      _passoDoGiro.setFromAxisAngle(_EIXO_DA_MIRA, passo.total - passo.feito);
      this.giro.multiply(_passoDoGiro).normalize();
      passo.total = 0;
      return;
    }
    passo.t = Math.min(1, passo.t + dt / ENDIREITAR_S);
    // o mesmo smoothstep de toda rampa da casa (C¹ nas duas bordas)
    const k = passo.t * passo.t * (3 - 2 * passo.t);
    const alvo = passo.total * k;
    const delta = alvo - passo.feito;
    passo.feito = alvo;
    if (delta !== 0) {
      _passoDoGiro.setFromAxisAngle(_EIXO_DA_MIRA, delta);
      this.giro.multiply(_passoDoGiro).normalize();
    }
    if (passo.t >= 1) passo.total = 0;
  }

  /**
   * A BÚSSOLA ACENDE OU APAGA — com HISTERESE, e ela não é capricho: o
   * desvio anda continuamente com o dedo, e um limiar único faria o
   * botão piscar em volta dele a cada quadro do gesto. Acende em
   * `DESVIO_QUE_ACENDE_GRAUS`, apaga em `DESVIO_QUE_APAGA_GRAUS`, e a
   * distância entre os dois é a largura da histerese.
   *
   * ENQUANTO ELA ENDIREITA O BOTÃO FICA ACESO, qualquer que seja o
   * desvio do quadro: ele é o alvo que o clique acabou de mirar, e
   * vê-lo sumir no meio da própria rampa leria como se o clique tivesse
   * falhado.
   */
  private atualizarBussola() {
    if (this.endireitando.total !== 0) {
      this.torto = true;
      return;
    }
    const graus = Math.abs(this.desvioDoHorizonte) / GRAU;
    if (this.torto) {
      if (graus < DESVIO_QUE_APAGA_GRAUS) this.torto = false;
    } else if (graus > DESVIO_QUE_ACENDE_GRAUS) {
      this.torto = true;
    }
  }

  /**
   * Escreve a câmera do quadro. Chamada do MESMO ponto do tick em que
   * a JourneyRig escreve a dela — inclusive o `fov`, que aqui é o pino
   * `ATLAS_FOV_GRAUS` e não o resíduo amortecido do shot anterior (só a
   * luneta do próprio rig o fecha, ver `pinarZoom`).
   *
   * `fatorUi` e `larguraPx` chegam de fora (o Director lê os dois
   * números vivos) para o rig continuar sem saber que existe DOM: texto
   * maior ⇒ HUD mais alto ⇒ retângulo útil menor ⇒ câmera um pouco mais
   * atrás; janela mais estreita ⇒ a barra quebra ⇒ o mesmo efeito.
   *
   * `extra` é a reserva da FICHA (Lote 3, PLAN-UI.md §6, item 225) — o
   * Director já a entrega em FRAÇÃO, com a rampa dela já resolvida (o
   * valor CORRENTE, não o alvo); este rig só a repassa a
   * `retanguloUtilDoAtlas`, sem saber que existe DOM nem gaveta.
   */
  apply(
    camera: THREE.PerspectiveCamera,
    fatorUi = 1,
    larguraPx = LARGURA_DE_MESA_PX,
    dt = 0,
    extra?: ReservaDaFicha
  ) {
    // O GIRO DO VISITANTE ENTRA AQUI, filtrado pela inércia — antes de
    // qualquer pose ser escrita, e nos dois caminhos (com rampa e sem),
    // porque arrastar durante uma troca de degrau é gesto como outro
    // qualquer e o destino da rampa tem de já contá-lo.
    this.consumirOGiro(dt);
    // ...e a rampa da bússola, DEPOIS dele: um arrasto no mesmo quadro
    // cancela o endireitar (`consumirOGiro` zera a rampa), e a ordem
    // inversa deixaria o pedaço deste quadro passar antes do cancelamento
    this.consumirOEndireitar(dt);
    this.atualizarBussola();
    // a inclinação depois da distância do quadro já pinada (a roda chega
    // antes do `apply`): o teto dela é medido na distância de agora
    this.consumirAInclinacao(dt);
    this.parteNaTela = 1;
    if (this.rampaT >= 1) {
      // o caminho de SEMPRE, intocado bit a bit quando não há pino — é o
      // que as provas de idempotência (?foco) e os md5 do atlas-smoke
      // medem, e `distanciaPinada` nasce `null` em todo foco
      this.registrarEnquadramento(
        this.escreverPose(
          camera, fatorUi, larguraPx,
          this.alvo, this.raio, this.eixoDe, this.pai, this.giro, this.polo,
          this.distanciaPinada, extra, this.incl, this.nucleo, this.kLente
        )
      );
      this.lenteNaTela = this.kLente;
      this.horizonteNaTela = this.ateOHorizonte;
      return;
    }

    // a rampa entre degraus: poses dos dois enquadramentos, interpoladas
    this.rampaT = Math.min(
      1,
      this.rampaT + (Number.isFinite(dt) ? Math.max(dt, 0) : 0) / this.rampaDuracaoS
    );

    this.registrarEnquadramento(
      this.escreverPose(
        camera, fatorUi, larguraPx,
        this.alvo, this.raio, this.eixoDe, this.pai, this.giro, this.polo,
        this.distanciaPinada, extra, this.incl, this.nucleo, this.kLente
      )
    );
    this.lenteNaTela = this.kLente;
    this.horizonteNaTela = this.ateOHorizonte;
    // chegou: o que fica na tela é a pose pura, sem a volta pela viagem
    if (this.rampaT >= 1) return;
    this.escreverPontas(this.distancia);
    const k = this.andarNaRampa();
    // A LENTE ANDA COM A RAMPA, em log como a distância (o zoom da roda é
    // distância × fator), e os giros do HUD são os dela
    const a = this.partida.lente;
    const lente = a === this.kLente ? a : Math.exp((1 - k) * Math.log(a) + k * Math.log(this.kLente));
    const incl = this.poseDaRampa(camera.position, this.vistaNaRampa, camera.quaternion);
    this.giroNaRampa = _ponto.giro;
    this.destinoNaRampa.copy(_quatDestino);
    this.miraTomada?.copy(_quatDestino).invert().multiply(this.vistaNaRampa);
    const horizonte = this.partida.horizonte + (this.ateOHorizonte - this.partida.horizonte) * _ponto.giro;
    this.olharPelaLente(
      camera, incl, this.enquadrarNaTela(camera, fatorUi, larguraPx, this.raio, extra, lente), lente, horizonte
    );
    this.lenteNaTela = lente;
    this.horizonteNaTela = horizonte;
    this.parteNaTela = this.viajando ? _ponto.daPartida : 1 - this.levadaDaPartida;
  }

  /**
   * Guarda a régua do quadro: a distância PURA do enquadramento e o
   * fator `distância/raio` que a lente e o HUD produziram. É de onde o
   * piso e o teto do zoom saem sem o rig ter de conhecer DOM fora do
   * `apply`. O fator é o da lei linear (sem o núcleo): é da lente e do
   * HUD, não do alvo; a distância guardada é a escrita, com o núcleo.
   */
  private registrarEnquadramento(pura: number) {
    this.distanciaEnquadrada = distanciaComNucleo(pura, this.raio, this.nucleo);
    this.fatorDeEnquadramento = this.raio > 0 ? pura / this.raio : 0;
  }

  /**
   * A pose PURA de um enquadramento — o corpo do `apply` de sempre.
   * Devolve a distância que a CONTA pede (não a que foi escrita): é ela
   * a régua do zoom, e ela não muda quando o visitante pina.
   *
   * `pinada` substitui a distância na hora de pôr a câmera, e SÓ ela: a
   * direção, o `up` e os dois giros de recentragem do HUD continuam os
   * do enquadramento. Zoom é dolly puro sobre o mesmo eixo — é isso que
   * mantém o alvo no mesmo ponto da tela enquanto a roda anda.
   *
   * `incl` é a inclinação θ (ver `incl`): a câmera não sai do lugar, só
   * o olhar arfa rumo ao alto da tela.
   */
  private escreverPose(
    camera: THREE.PerspectiveCamera,
    fatorUi: number,
    larguraPx: number,
    alvo: THREE.Vector3,
    raio: number,
    eixoDe: THREE.Vector3,
    pai: THREE.Vector3 | null,
    giro: THREE.Quaternion,
    polo: THREE.Vector3,
    pinada: number | null = null,
    extra?: ReservaDaFicha,
    incl = 0,
    nucleo: NucleoDoEnquadramento | null = null,
    lente = 1
  ): number {
    const quadro = this.enquadrarNaTela(camera, fatorUi, larguraPx, raio, extra, lente);
    const { distancia } = quadro;
    // o MESMO polo governa a pose de repouso e o alto da tela: se a
    // inclinação subisse rumo a um polo e a tela mostrasse outro, o
    // arrasto vertical deixaria de ser vertical na tela
    this.repousoDe(eixoDe, alvo, pai, polo, _dir);
    // ...e o dedo gira a pose INTEIRA — mira e alto da tela pela mesma
    // rotação. É o corpo rígido do item 102: o `up` não é mais
    // recalculado depois do giro, senão a cedência o reescreveria no
    // meio do gesto e a tela rodaria sozinha.
    poseDoVisitante(_dir, polo, giro, _dir, _up);
    const escrita = pinada !== null && Number.isFinite(pinada) && pinada > 0
      ? pinada
      : distanciaComNucleo(distancia, raio, nucleo);
    camera.position.copy(alvo).addScaledVector(_dir, escrita);
    camera.up.copy(_up);
    camera.lookAt(alvo);
    this.olharPelaLente(camera, incl, quadro, lente, this.ateOHorizonte);
    return distancia;
  }

  /**
   * O enquadramento na tela de agora. A distância é SEMPRE a da lente da casa
   * (piso e teto não andam com a luneta); só os giros de recentragem seguem a
   * lente viva, senão o alvo escorregaria do ponto dele na tela enquanto a
   * lente fecha.
   */
  private enquadrarNaTela(
    camera: THREE.PerspectiveCamera,
    fatorUi: number,
    larguraPx: number,
    raio: number,
    extra: ReservaDaFicha | undefined,
    lente: number
  ): Enquadramento {
    return enquadrar({
      rAlvo: raio,
      fovDeg: ATLAS_FOV_GRAUS,
      aspect: camera.aspect,
      retanguloUtil: retanguloUtilDoAtlas(fatorUi, larguraPx, extra),
      fatorDaLente: lente,
    });
  }

  /**
   * QUANTO FALTA DO OLHAR AO HORIZONTE, em radianos. Abrir espaço para a ficha
   * é virar a câmera de lado, e virar com o olhar abaixo do horizonte o entorta
   * no meio da área livre — `sen(giroY)·tan(o que falta)`, até 9° no alto da
   * tela. Por isso a virada é feita olhando PARA ele. Com a vista no centro do
   * corpo não há horizonte a nivelar, e o olhar passa de um caso ao outro aos
   * poucos, até meia altura.
   */
  private get ateOHorizonte(): number {
    const regua = this.raioMedio ?? this.reguaDoSolo;
    const d = this.distancia;
    if (this.semChao || !(this.incl > 0) || !(regua > 0) || !(d > 0)) return 0;
    const limbo = Math.asin(Math.min(1, regua / d));
    return limbo * suave(Math.min(1, this.incl / (limbo / 2))) - this.incl;
  }

  /**
   * A INCLINAÇÃO arfa a vista rumo ao alto da tela, e ANTES dos giros do HUD:
   * ela é do olhar, eles são da lente — que é escrita aqui também. O giro de
   * lado é dado `horizonte` acima do olhar (`ateOHorizonte`), e o `cos` guarda
   * o meio da área livre no lugar, como em `enquadrar`.
   */
  private olharPelaLente(
    camera: THREE.PerspectiveCamera,
    incl: number,
    { giroX, giroY }: Enquadramento,
    lente: number,
    horizonte: number
  ) {
    const sobe = giroX - horizonte;
    const lado = horizonte === 0 ? giroY : Math.atan((Math.tan(giroY) * Math.cos(sobe)) / Math.cos(giroX));
    if (incl + horizonte !== 0) camera.rotateX(incl + horizonte);
    if (lado !== 0) camera.rotateY(lado);
    if (sobe !== 0) camera.rotateX(sobe);
    camera.fov = lenteDoFator(lente);
    camera.updateProjectionMatrix();
  }
}
