// ============================================================
// O PASSO DO PALCO — os doze corpos resolvidos num laço só (item 63).
//
// POR QUE ESTE ARQUIVO EXISTE. Até 21/08 o tick do Director tratava
// Terra, Lua, `rochosos` e `gigantes` em QUATRO laços quase iguais, com
// a mesma sequência em cada um: `palco.registrar`/`remover`, a cessão do
// ponto, `carregando`, `friaNoGate`, `perturbar` e as digitais do quadro
// anterior. As diferenças entre os quatro não eram desenho — eram
// TRAÇOS de cada corpo, e traço se guarda como dado, não como cópia de
// laço. São quatro:
//
//  - `pinoNoFilme`: o centro pré-computado das 16:00 que a CODA usa
//    (Terra e Lua têm; o resto do sistema não aparece no filme);
//  - `temPonto`: o corpo tem ponto fotométrico na camada `planetas` e
//    por isso recebe a cessão suave (os dez do retrato desde a Onda 4;
//    a LUA desde 30/08, item 108 — as outras luas ainda não);
//  - `temRetrato`: o corpo EXISTE sem efeméride (planeta cai no retrato
//    congelado; lua, não) — é o que separa "textura que falhou" de
//    "corpo que por contrato não está aí" no fallback frio; e, desde o
//    item 108, é também o que decide QUEM POSICIONA O PONTO: corpo com
//    ponto e SEM retrato publica o próprio centro na camada;
//  - `rotuloDeLua`: publica a posição viva para o rótulo (as luas, que
//    não têm ponto na camada para o `projectCorpos` seguir).
//
// O QUE NÃO MUDA AQUI: a ORDEM. Terra, Lua, rochosos, gigantes — a
// mesma de antes, porque o `updateClip` lê a superfície mais próxima
// logo abaixo e ordem de registro é ordem de empate.
//
// Sem three além de Vector3, sem relógio próprio, sem efeméride: o que
// varia por quadro chega no `QuadroDoPalco` e o que é da instância
// chega pelos fios — a mesma disciplina de `solNoQuadro.ts`.
// ============================================================
import type * as THREE from 'three';
import { Vector3 } from 'three';
import type { CorposResolvidos } from '../world/corpos/corpos';
import type { QuadroDaTerra, QuadroPorVir } from '../world/corpos/terra';
import type { QuadroDoRochoso } from '../world/corpos/rochoso';
import { PISO_DA_TELA_PX, noConeDaTela } from '../world/corpos/texturas';
import type { Planetas } from '../world/planetas/planetas';
import type { Rotulos } from './rotulos';

/**
 * O QUADRO que os doze recebem. É o da Terra — o mais completo dos
 * quatro (`dtS`, `pr` e `salto` só a cessão do ponto consome) —,
 * montado UMA vez por tick e reusado pelos doze: doze objetos por
 * quadro era alocação que o M4 da casa não deixa passar.
 */
export type QuadroDoPalco = QuadroDaTerra & Pick<QuadroDoRochoso, 'jatosDoFilme'>;

/** o quadro em branco que o Director guarda e reescreve a cada tick */
export function quadroDoPalcoVazio(): QuadroDoPalco {
  return {
    jdTdb: Number.NaN,
    fonte: null,
    camPosPc: new Vector3(),
    screenHPx: 0,
    fovDeg: 0,
    ligado: false,
    focoDoAtlas: false,
    destinoDoAtlas: false,
    anelNoDestino: false,
    vizinhoDoAtlas: false,
    pedidoDoRoteiro: false,
    politica: 'assistida',
    luzDoRoteiro: 0,
    tS: 0,
    dtS: 0,
    pr: 1,
    salto: false,
  };
}

/**
 * O que o laço LÊ do estado devolvido. `cede` e `emRampa` seguem
 * opcionais porque nem todo corpo do palco tem ponto (as luas rochosas,
 * os anões e os asteroides não têm) — `emRampa` ausente é `undefined`,
 * que não perturba a captura.
 */
export interface EstadoNoPalco {
  emQuadro: boolean;
  carregando: boolean;
  gateArmado: boolean;
  /** em quadro com a imagem inteira por virar chão de perto (a Terra e a Lua) */
  chaoPorVir?: boolean;
  /** conta que muda a cada pedaço que chega do que falta para mostrar o corpo (a cortina de abertura a vigia) */
  passos?: number;
  /** quantos ladrilhos da vista ainda não chegaram */
  faltam?: number;
  raioPc: number;
  centroPc: THREE.Vector3;
  cede?: number;
  emRampa?: boolean;
  /** `?dbgplan` (só o readout lê): o diâmetro físico do globo e o alvo da cessão antes da rampa */
  diametroPx?: number;
  alvoDeCessao?: number;
  /**
   * UMA SEGUNDA SUPERFÍCIE do mesmo corpo (item 139). O anel de Saturno
   * é um CHÃO, não um globo: com a câmera rente ao plano a superfície
   * mais próxima está a metros, mas o palco só conhecia o globo, a 54
   * mil km — e o near de 0,4% daquilo cortava o chão de gelo inteiro.
   * O corpo entrega aqui o PONTO DO PLANO mais próximo da câmera (com
   * "raio" = a meia-espessura medida da camada do anel) e o palco o registra como
   * `<id>-anel`; `null` = não vale neste quadro, e o posto sai do
   * registro. Só Saturno a preenche; para todo o resto é `undefined` e
   * o par (near, far) fica bit a bit no vigente.
   */
  superficieDoAnel?: { raioPc: number; centroPc: THREE.Vector3 } | null;
}

/** O contrato mínimo que os quatro tipos de corpo já cumprem: o nó que
 *  pendura no `palco.group`, o passo do quadro e o teardown. */
export interface AtorDoPalco {
  readonly group: THREE.Group;
  atualizar(q: QuadroDoPalco): EstadoNoPalco;
  dispose(): void;
}

/**
 * UM POSTO no palco: o corpo, os quatro traços e as digitais do quadro
 * anterior. É o MESMO objeto que a escada percorre como
 * `{ corpo: RochosoResolvido }` — uma lista, duas leituras.
 */
export interface PostoNoPalco<T extends AtorDoPalco = AtorDoPalco> {
  corpo: T;
  /** id da casa — 'earth', 'moon', 'io'… (o do palco e o do rótulo) */
  readonly id: string;
  /** centro pré-computado das 16:00 para a coda; null fora dela */
  readonly pinoNoFilme: THREE.Vector3 | null;
  readonly temPonto: boolean;
  readonly temRetrato: boolean;
  readonly rotuloDeLua: boolean;
  emQuadroAntes: boolean;
  carregavaAntes: boolean;
  carregando: boolean;
  friaNoGate: boolean;
  /**
   * o gate quer o corpo desenhado, ele está no cone da tela, e ainda não é
   * globo inteiro: a textura está em voo, ou acabou de pousar e o ponto de
   * luz ainda cede a ele. A cortina de abertura do filme espera por isto
   */
  aCaminho: boolean;
  /**
   * o corpo está em quadro, no cone da tela, com a textura subindo, e grande
   * o bastante para a troca se ver: a cortina de abertura espera por isto
   * também (`SUBINDO_ACIMA_DE_PX`)
   */
  subindo: boolean;
  /** `EstadoNoPalco.passos` e `faltam` deste quadro */
  passos: number;
  faltam: number;
}

/**
 * O DIÂMETRO A PARTIR DO QUAL A SUBIDA DE TEXTURA SE VÊ (19/12): no centro
 * do disco um texel do piso (`PISO_DA_TELA_PX` em 360°) cobre mais de um
 * pixel da tela quando o diâmetro aparente passa de PISO/π. Acima disto a
 * troca do piso para o teto é um salto de borrado a nítido (a Lua do chão
 * na abertura do `luz`); abaixo não se vê (a Terra de 87 px).
 */
export const SUBINDO_ACIMA_DE_PX = PISO_DA_TELA_PX / Math.PI;

/** o que é da instância do Director e o laço precisa alcançar */
export interface FiosDoPalco {
  palco: CorposResolvidos;
  planetas: Planetas | null;
  rotulos: Rotulos;
  /** a efeméride VIVA, ou null (retrato congelado) */
  efemeride: unknown;
  /** o filme está correndo? (só nele o pino das 16:00 vale) */
  noFilme: boolean;
  /**
   * OS DOIS SEGURADORES QUE NÃO SÃO A TELA — o gatilho 2 da carga
   * preguiçosa (o gatilho 1 é o gate de 4 px), POR CORPO desde 22/08. O
   * preço da dose larga estava medido: abrir o Atlas em cinema
   * carregava 1.147 MiB de texel de corpo sem o visitante chegar perto
   * de nada, e a coda do filme fazia o mesmo com os dez que ela nunca
   * resolve.
   *
   * Eram um booleano só (`preAquecer`) até o item 115, e viraram dois
   * porque a DESCARGA precisa saber quem segura: o foco do Atlas solta
   * no clique seguinte, o pedido do filme vale enquanto a câmera dele vê o
   * corpo. A política dos dois mora em `director/preAquecimento.ts`.
   */
  noFoco: (id: string) => boolean;
  noRoteiro: (id: string) => boolean;
  /**
   * O foco SEM o pai da lua: o corpo para onde o visitante vai. Ele pede o
   * teto do tier (`larguraPedidaPelaTela`); o pai segura os texels, mas
   * pede o degrau da tela como qualquer vizinho.
   */
  noDestino: (id: string) => boolean;
  /** o destino é um ponto do anel DESTE corpo (15/11) — `MiraDaTela.anelNoDestino` */
  noAnel?: (id: string) => boolean;
  /**
   * O SISTEMA do foco (`corpoNaVizinhancaDoAtlas`), já com a rede liberada
   * pelo aparelho: armado, o corpo pede o teto na última vez da fila.
   */
  noVizinho: (id: string) => boolean;
  /** o quadro por vir do corpo (`QuadroDaTerra.porVir`): só na espera do filme por ele */
  porVir?: (id: string) => QuadroPorVir | undefined;
  /** a cena mudou: a captura recomeça a contagem de estabilidade */
  perturbar: () => void;
}

/**
 * O PASSO — um laço, doze corpos. Roda ANTES de o near ler o palco: o
 * globo que entra em quadro NESTE tick já governa o clip NESTE tick.
 * O Director é quem registra a superfície (só corpo EM QUADRO entra no
 * `min()` — de longe o registro esvazia e o par (near, far) fica no
 * vigente bit a bit) e quem escreve a cessão do ponto na camada de
 * planetas; nenhum corpo conhece o palco nem a camada.
 */
export function passoDoPalco(
  postos: readonly PostoNoPalco[],
  quadro: QuadroDoPalco,
  fios: FiosDoPalco
): void {
  const {
    palco,
    planetas,
    rotulos,
    efemeride,
    noFilme,
    noFoco,
    noRoteiro,
    noDestino,
    noAnel,
    noVizinho,
    porVir,
    perturbar,
  } = fios;
  for (const posto of postos) {
    // o pino das 16:00 é POR CORPO e só dentro do filme; sem ele o
    // pouso miraria um globo a 1,7 milhão de km
    quadro.centroPinadoPc =
      noFilme && posto.pinoNoFilme ? posto.pinoNoFilme : undefined;
    // e os dois seguradores antecipados também são POR CORPO (a dose
    // de 22/08, separada em duas mãos pelo item 115)
    quadro.focoDoAtlas = noFoco(posto.id);
    quadro.destinoDoAtlas = noDestino(posto.id);
    quadro.anelNoDestino = noAnel?.(posto.id) ?? false;
    quadro.vizinhoDoAtlas = noVizinho(posto.id);
    quadro.pedidoDoRoteiro = noRoteiro(posto.id);
    quadro.porVir = porVir?.(posto.id);
    const e = posto.corpo.atualizar(quadro);

    if (e.emQuadro) palco.registrar(posto.id, e.raioPc, e.centroPc);
    else palco.remover(posto.id);

    // a segunda superfície (o plano do anel, item 139): só com o corpo
    // EM QUADRO, pela mesma razão que o globo — chão que não está em
    // quadro não governa plano de corte
    const anel = e.emQuadro ? e.superficieDoAnel : null;
    if (anel) palco.registrar(`${posto.id}-anel`, anel.raioPc, anel.centroPc);
    else palco.remover(`${posto.id}-anel`);

    // a cessão SUAVE (F2b/D5): reafirmada TODO quadro — a escrita é
    // idempotente (`gravar`), então reafirmar não sobe upload. E o
    // corpo SEM retrato (a Lua, item 108) publica antes o LUGAR do
    // ponto: a camada não tem efeméride de lua, e mesmo que tivesse ela
    // não conhece o pino das 16:00 que a coda mira — duas fontes de
    // posição para o mesmo corpo põem o ponto ao lado do globo.
    if (posto.temPonto) {
      if (!posto.temRetrato) planetas?.escreverPontoDeCorpo(posto.id, e.centroPc);
      planetas?.escreverCessao(posto.id, e.cede ?? 0);
      planetas?.escreverRaio(posto.id, e.raioPc);
      planetas?.escreverDepuracao(
        posto.id, e.alvoDeCessao ?? NaN, e.cede ?? 0, e.diametroPx ?? NaN, e.emQuadro, e.carregando
      );
    }

    posto.carregando = e.carregando;
    // o FALLBACK FRIO (item 5b): gate armado, camada ligada e nem
    // textura quente nem fetch em voo — o `captura` segura nisto. A
    // cláusula do retrato separa "textura que desistiu" de "corpo que
    // por contrato não está aí": sem efeméride a lua não EXISTE, e
    // segurar a captura por ela seria segurar para sempre.
    posto.friaNoGate =
      palco.ligado &&
      (posto.temRetrato || efemeride !== null) &&
      e.gateArmado &&
      !e.emQuadro &&
      !e.carregando;
    // o corpo A CAMINHO (18/12): o par do fallback frio — gate armado,
    // fora de quadro e a textura EM VOO. Sem a cláusula do retrato/
    // efeméride de propósito: gate armado já implica lugar (a Lua pinada
    // do filme tem lugar ANTES de a efeméride chegar — medido), e fetch
    // em voo acaba sozinho (chega ou desiste), então não segura para
    // sempre. NÃO é "a caminho": corpo já em quadro subindo de resolução
    // (`carregando` segue verdadeiro com o corpo desenhado) nem corpo só
    // pedido adiante pelo roteiro (carregando sem gate armado). E só o
    // corpo NO CONE DA TELA: o gate arma pelo tamanho, sem olhar a mira, e
    // a Terra de 21 px a 84° do eixo segurava 0,5 s de tela preta na
    // abertura do "Endereço" (medido em 18/12) por um corpo que a câmera
    // não via. E o corpo que acabou de entrar segue a caminho enquanto o ponto
    // de luz cede a ele (0,3 s): a Terra abria o filme como uma bola branca
    // virando globo (29/12).
    posto.aCaminho =
      palco.ligado &&
      e.gateArmado &&
      (e.emQuadro ? e.emRampa === true : e.carregando) &&
      noConeDaTela(e.raioPc, e.centroPc, quadro);
    // o corpo SUBINDO (19/12): o par do "a caminho" já em quadro — com o
    // piso desenhado e o teto em voo (ou o chão de perto por acender),
    // grande o bastante para a troca se ver
    posto.subindo =
      palco.ligado &&
      e.emQuadro &&
      (e.carregando || e.chaoPorVir === true) &&
      (e.diametroPx ?? 0) > SUBINDO_ACIMA_DE_PX &&
      noConeDaTela(e.raioPc, e.centroPc, quadro);
    posto.passos = e.passos ?? 0;
    posto.faltam = e.faltam ?? 0;

    // corpo entrando/saindo do quadro, textura que acabou de chegar e a
    // RAMPA da cessão andando são mudança de imagem: a contagem de
    // estabilidade recomeça (a captura nunca assenta no meio do fade)
    if (
      e.emQuadro !== posto.emQuadroAntes ||
      (posto.carregavaAntes && !e.carregando) ||
      e.emRampa === true
    ) {
      perturbar();
    }
    posto.emQuadroAntes = e.emQuadro;
    posto.carregavaAntes = e.carregando;

    // a posição viva para o RÓTULO das luas (NaN sem efeméride ⇒ o
    // projectCorpos não a projeta — rótulo só onde há corpo)
    if (posto.rotuloDeLua) rotulos.escreverPosicaoDeLua(posto.id, e.centroPc);
  }
}
