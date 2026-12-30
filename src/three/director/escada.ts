// ============================================================
// A ESCADA DO ATLAS — a navegação por DEGRAUS (D7/Onda 7) numa peça. O
// censo do que mora aqui:
//
//  - o alvo e o voo: `visitarEstrela`, `irAte`, `focarNoCorpo`,
//    `focarNaLua`, `focarNoAnao`, `focarNoSistema`, `casaViva`;
//  - as transições que a ESCOLHA dispara: `receitaDoCorpo`,
//    `selecionarCorpo`, `selecionarPonto`;
//  - os degraus: `aproximarDoCorpo`, `aproximarDoSol`, `subirDegrau`
//    (a descida morreu com a roda de degraus, item 73), `rampaDaEscada`,
//    `escada`/`escadaViva`/`verDaEscada`, `emitirEscada`;
//  - o PINO do zoom contínuo: `pinarEmRaios` (a roda escreve `?d=`) e
//    `esquecerPinoDoLink` (o primeiro gesto apaga o pino do link);
//  - o religador do relógio (`enquadreVivo` → `recomporAlvo`), a
//    reaplicação quando a efeméride chega tarde
//    (`reenquadrarAposEfemeride`) e as medidas de apoio
//    (`raioFisicoDe`, `poloDoCorpo`, `posicaoDesenhada`,
//    `enquadrarAgora`, `nomeadas`, `corpos`).
//
// O QUE NÃO MORA MAIS AQUI (§11, um arquivo um assunto): o GESTO — o
// hit-test, a memória do clique, escolher e mergulhar — mudou-se para
// `escolha.ts` em 22/08, com a semântica linha a linha. Ficaram as três
// fachadas de 1 linha (`tryVisit`, `selecionarNoPonto`,
// `mergulharNoEscolhido`), porque quem as chama é o director.
//
// Morava no director.ts num bloco de ~860 linhas (onda da arquitetura,
// Parte 1, corte 9); a semântica é a mesma, linha a linha, e os métodos
// são chamados nos MESMOS pontos — fachadas de 1 linha no director
// servem o App, o HUD, os gates e as fiações do construtor. O trio do
// foco (`ver`/`focoEstrela`/`focoCorpoId`) e o `pinoDeBoot` têm UM
// dono: só a escada os escreve — é por isso que `selecionarCorpo` e
// `selecionarPonto` ficaram aqui e não foram com o gesto. O director lê
// `focoCorpoId` para o selo (`stopsDoGloboEmFoco`). Os punhos de instância
// (atlas, máquina do tempo, rótulos, o raio do Sol e o punho do salto)
// entram pelo construtor com o nome que os textos dos métodos exigem;
// o que só existe depois do construtor do director (engine, roam) e o
// que muda por quadro (fase, quadros da fase, planetas, as listas de
// corpos, o catálogo) entram por fio, atrás de getters com os mesmos
// nomes de sempre.
// ============================================================
import * as THREE from 'three';
import type { Engine } from '../core/engine';
import type { Phase } from '../fases';
import type { VerDaEscada } from '../selo';
import type { NamedStar, StarsMeta } from '../config';
import type { Planetas } from '../world/planetas/planetas';
import type { FreeRoam } from '../cinematic/cameraRig';
import type { CorpoBuscavel, LugarBuscavel } from '../../lib/buscaEstrelas';
import { nomeDoLugar } from '../../lib/buscaEstrelas';
import { chaveDoAlvo, type AlvoEmFoco } from '../../lib/alvoEmFoco';
import { LUGARES_DA_BUSCA, poseDePertoDaEstrelaS, poseDoLugar, type PoseDoLugar } from '../world/lugaresDoCeu';
import { poseDaSonda } from '../world/sondas';
import {
  PLANETA_DO_PONTO_DO_ANEL,
  escolherPontoDoAnel,
  longitudeDoPontoDoAnel,
  poseDoPontoDoAnel,
  temVistaDosAneis,
  type EscolhaDoPontoDoAnel,
} from '../world/pontoDoAnel';
import { poseDoCometa, poseDoCometaDePerto } from '../world/cometas';
import { poseDoExoplaneta, poseDoSistema } from '../world/exoplanetas';
import { SISTEMAS_PLANETARIOS, exoplanetaPorId, sistemaDaEstrela } from '../../lib/exoplanetas';
import { UA_POR_PC } from '../../lib/unidades';
import { SONDAS, estadoDaSonda, sondaPorId } from '../../lib/sondas';
import { COMETAS, cometaPorId, estadoDoCometa, nomeConhecido } from '../../lib/cometas';
import type { MaquinaDoTempo } from './maquinaDoTempo';
import type { MotorEfemerides } from '../../lib/atlas/efemerides';
import { meioConeDaTela } from '../world/corpos/texturas';
import type { Rotulos } from './rotulos';
import type { DiscoApontado } from '../world/labels';
import type { PoseDoLink, SoloDoAlvo } from '../cinematic/atlasRig';
import {
  AtlasRig,
  K_MIN_RAIOS,
  K_PISO_DO_CORPO,
  orbitaMaisExterna,
  raioDaChegadaEstelar,
  raioDeEnquadramentoEstelar,
  VOLTA_CURTA_S,
} from '../cinematic/atlasRig';
import { EX, EZ, GAL } from '../world/baseGalactica';
import { RS_SGR_A_PC } from '../../lib/buracoNegro';
import { ENTREGA_DO_BURACO_PC, LIMIAR_SISTEMA_SOLAR_PC } from '../escala';
import {
  CORPOS_DO_SISTEMA,
  LUAS_DO_SISTEMA,
  HELIO_SEM_PONTO,
  nomeDoCorpo,
} from '../atlasConfig';
import { elementosDe } from '../../lib/atlas/kepler';
import { AU_PARA_PC, eclipticaParaEquatorial } from '../../lib/atlas/frameGalactico';
import { baseCorpoEquatorial } from '../../lib/atlas/orientacao';
import { BODY_AXES, IAU_ORIENTATIONS } from '../../lib/atlas/iauOrientation';
import { RAIO_EQ_TERRA_PC, posicaoDaTerraUA, type QuadroPorVir } from '../world/corpos/terra';
import { RAIO_LUA_PC } from '../world/corpos/lua';
import type { RochosoResolvido } from '../world/corpos/rochoso';
import { fatorDoRaioMaximo, posicaoDoRochosoUA, raiosDoRochosoPc } from '../world/corpos/rochoso';
import type { GiganteResolvido } from '../world/corpos/gigante';
import {
  ANEIS_CITADOS,
  posicaoDoGiganteUA,
  raioDoAssuntoPc,
  raiosDoGigantePc,
} from '../world/corpos/gigante';
import { RETRATO_2026 } from '../world/planetas/retrato2026';
import type { IdRetrato } from '../world/planetas/retrato2026';
import { escalaDaUi, larguraDeCss } from '../../lib/uiScale';
import { Escolha } from './escolha';
import { estrelaVisitavelPorNome, raioDaEstrelaPc, type EstrelaVisitavel } from '../../lib/atlas/estrelasVisitaveis';
import { estrelaComCorpo } from '../../lib/atlas/estrelaDoCatalogo';
import { raioDoPisoDoGas } from '../world/ventoDaEstrela';
// o centro do frame heliocêntrico mora no vizinho neutro
// (`cinematic/enquadramento.ts`): exportá-lo DAQUI fazia o único ciclo de
// import de valor do `src/` — a escada precisa da `Escolha`, e a escolha
// precisava do ponto
import { MARGEM_DE_ENQUADRAMENTO, ORIGEM } from '../cinematic/enquadramento';

/** rascunho do polo do corpo — o rig COPIA, ninguém guarda a referência */
const POLO_DO_CORPO = new THREE.Vector3();

/**
 * Posição da efeméride (eclíptica heliocêntrica, em UA) → frame da CENA
 * (equatorial, em pc). Era a MESMA arrow escrita duas vezes, em
 * `focarNaLua` e em `enquadreVivo` — uma conta, uma função.
 */
function paraPc(p: { x: number; y: number; z: number }): THREE.Vector3 {
  const eq = eclipticaParaEquatorial([p.x, p.y, p.z]);
  return new THREE.Vector3(
    eq[0] * AU_PARA_PC,
    eq[1] * AU_PARA_PC,
    eq[2] * AU_PARA_PC
  );
}

/**
 * O SOLO DA CÂMERA de um corpo do sistema — o par que o rig do Atlas
 * recebe em `focar`/`selecionar`/`pousar` e de que sai o piso do zoom
 * (07/10, "câmera mais livre"):
 *  · um CORPO desce a `K_PISO_DO_CORPO` (1,1) do raio MÁXIMO REAL dele —
 *    o maior semieixo de `BODY_AXES` vezes o pico do relevo de vértice ou
 *    da forma esculpida (`fatorDoRaioMaximo`), para a câmera nunca entrar
 *    na malha que se vê;
 *  · a TERRA desce à altitude da estação espacial (`K_PISO_DA_TERRA`);
 *  · o SOL fica em 2 raios físicos (`K_MIN_RAIOS`, o padrão do rig) —
 *    mais perto o detalhe borra — e ganha a LUNETA: no piso a roda fecha
 *    a lente (`LENTE_MINIMA_DA_LUNETA_GRAUS`);
 *  · fora de `BODY_AXES`, nenhum solo — o rig cai no raio de
 *    enquadramento, como sempre.
 * O raio MÉDIO vai junto: é ele que diz onde o horizonte cai
 * (`inclinacaoDoHorizonte`).
 */
export function soloDoCorpo(id: string, solRaioPc: number): SoloDoAlvo {
  if (id === 'sun') return { pisoRaio: solRaioPc, luneta: true };
  if (!BODY_AXES[id]) return { pisoRaio: null };
  const { a, b, c } = raiosDoRochosoPc(id);
  return {
    pisoRaio: a * fatorDoRaioMaximo(id),
    kDoPiso: id === 'earth' ? K_PISO_DA_TERRA : K_PISO_DO_CORPO,
    raioMedio: Math.cbrt(a * b * c),
  };
}

/**
 * O SOLO DE UM LUGAR DO CÉU: o que a linha da tabela pede (`pisoPc`) ou, sem
 * ela, nenhum — e a roda para a um raio do lugar, ou no piso de estrela quando
 * ele é maior que isso. Com o piso de estrela em todos, aproximar da Nebulosa
 * de Órion (2,5 pc) jogava a câmera de 8 para 18 pc.
 */
function soloDoLugar(pose: PoseDoLugar): SoloDoAlvo {
  if (pose.pisoRaio) return { pisoRaio: pose.pisoRaio };
  const deEstrela = raioDeEnquadramentoEstelar(pose.alvo.length());
  return { pisoRaio: Math.min(deEstrela, pose.raio / K_MIN_RAIOS), semChao: true };
}

/**
 * O PISO DA TERRA, em raios equatoriais (07/12): a altitude da Estação
 * Espacial Internacional, ~408 km — a vista da órbita baixa, de onde vêm
 * as fotos contra as quais a Terra é julgada. Fica acima do ar desenhado
 * (casca a 1,025 raio, ~159 km) e da guarda de `arMedido.ts` (100 km).
 */
export const ALTITUDE_DA_ESTACAO_KM = 408;
export const K_PISO_DA_TERRA = 1 + ALTITUDE_DA_ESTACAO_KM / BODY_AXES.earth[0];

/**
 * QUANTO DA MEIA-TELA APERTADA O ANEL OCUPA na chegada de perto (12/11/2026).
 * Com a ficha aberta no desktop isso dá planeta + anéis em ~55% da largura
 * livre; no celular, ~70% da largura.
 */
export const ANEL_NO_QUADRO = 0.7;

/**
 * A ESFERA DO QUADRO DE PERTO de um corpo de raio `raioPc`. O corpo cujo anel
 * é disco (`raioDoAssuntoPc`) é enquadrado PELO ANEL — de perto o retrato é
 * planeta + anéis, e a esfera do planeta sozinho deixava os anéis vazando a
 * tela —, e a régua do `?d=` continua sendo o raio do planeta. Os outros,
 * bit a bit como antes.
 */
export function quadroDePerto(id: string, raioPc: number): { raio: number; regua: number | null } {
  const assunto = raioDoAssuntoPc(id);
  if (assunto === null || !(assunto > raioPc * 1.01)) return { raio: raioPc, regua: null };
  return { raio: assunto / (MARGEM_DE_ENQUADRAMENTO * ANEL_NO_QUADRO), regua: raioPc };
}

/**
 * A ESCADA DE NAVEGAÇÃO (D7): em que degrau o enquadramento está.
 * `estrela` fica fora da escada de corpos (não tem "aproximar" — o
 * corpo resolvido dela é Onda 7), mas o botão "sistema" e o Esc valem.
 */
export interface EstadoDaEscada {
  degrau: 'sistema' | 'ceu' | 'orbita' | 'corpo' | 'aneis' | 'lua' | 'estrela' | 'sonda' | 'cometa' | 'exoplaneta';
  /** existe degrau abaixo alcançável pelo botão "aproximar"? Só quando
   *  o corpo em foco tem MESH resolvido (Terra nesta fase) — aproximar
   *  de um ponto fotométrico enquadraria um clarão sem corpo. */
  podeAproximar: boolean;
  /**
   * O ALVO EM FOCO — classe e id (fase 3.1, 01/12/2026); `null` no
   * enquadramento de abertura e no céu. Era só o `corpoId` (item 74).
   *
   * O alvo e o nome viajam junto com o degrau porque a escada é a ÚNICA
   * escritora do foco — a fronteira declarada no cabeçalho de `escolha.ts`.
   * Os dois saem de `alvoVivo`, então nunca divergem.
   */
  alvo: AlvoEmFoco | null;
  /** o NOME do alvo, na língua de agora: serve para escrever na tela, não
   *  para procurar nada nem para dizer "ainda é o mesmo alvo" */
  nome: string | null;
}

/**
 * A ESFERA ENQUADRADA quando o alvo da busca é o CENTRO DA GALÁXIA, em pc
 * (ver `irAte`): 2 kpc de raio põem a câmera a ~4 kpc de Sgr A✱ sob a
 * lente do Atlas — fora do bojo (escala de 900 pc) e, a 30° sobre o
 * plano, fora da espessura do disco; o bojo e a barra ficam inteiros no
 * quadro, com os braços em volta.
 */
const RAIO_DO_CENTRO_GALACTICO_PC = 6000;

/**
 * O DEGRAU DE PERTO de Sagittarius A✱ (12/11/2026; aproximado em 13/11):
 * a esfera enquadrada tem 7,4 raios de Schwarzschild REAIS (0,63 UA), o
 * que põe a câmera a 23,96 RS (medido a 1280×800 sob a lente de 58°) —
 * dentro dos 24 RS onde o buraco já é desenhado em escala real
 * (`RAIOS_DA_ENTREGA_DO_BURACO`, `escala.ts`). O piso do zoom é 2 × 3 RS = 6 RS, fora da órbita
 * circular estável mais interna (3 RS) e longe da esfera de fótons.
 */
export const RAIO_DO_DEGRAU_DO_BURACO_PC = 7.4 * RS_SGR_A_PC;
const PISO_DO_BURACO_PC = 3 * RS_SGR_A_PC;
/**
 * O NÚCLEO DA VISTA DE PERTO (13/11/2026; ver `distanciaComNucleo`): em
 * retrato a esfera de 7,4 RS só cabia na largura a ~36 RS (390×844), fora
 * da escala real. A câmera não passa de um milésimo dentro da entrega
 * (23,976 RS — o arredondamento da posição a 8 kpc não a joga para fora;
 * a 1280×800 ela pousa antes, a 23,96, e nada muda), e o disco pode sair
 * pelos lados; o que nunca sai do retângulo útil — nem por baixo da folha
 * — é a esfera de 3 RS: a sombra (raio aparente ~2,5 RS) e o anel claro
 * que a contorna.
 */
const NUCLEO_DO_BURACO = { raio: 3 * RS_SGR_A_PC, teto: 0.999 * ENTREGA_DO_BURACO_PC };
/**
 * De onde a câmera olha o buraco: do lado do Sol, 5° ABAIXO do plano
 * galáctico — o disco e o bojo do outro lado passam logo acima da sombra,
 * dentro do anel de Einstein, e é a luz deles que a lente dobra. (5°
 * acima, a anã de Sagitário — l = 5,6°, b = −14° — caía atrás da sombra
 * com o rótulo dela por cima.) O repouso do rig sobe 30° rumo ao polo
 * (`direcaoDeRepouso`), então o eixo entregue desce 35°.
 */
const EIXO_DO_BURACO = EX.clone()
  .multiplyScalar(Math.cos((35 * Math.PI) / 180))
  .addScaledVector(EZ, -Math.sin((35 * Math.PI) / 180))
  .negate();

export class Escada {
  /**
   * O DEGRAU DA ESCADA (F2b/D7): `orbita` é a semântica de sempre do
   * `?foco=`; `corpo` é o alvo com raio físico. O degrau "lua" não é um
   * `ver` — é o foco na Lua (`focoCorpoId === 'moon'`), sempre com o
   * pai em quadro. A URL é ESPELHO (o `urlComMomento` escreve
   * `?ver=corpo`), nunca painel — precedente `?jd=`.
   */
  private ver: VerDaEscada = 'orbita';
  /** o foco vivo é uma ESTRELA (fora da escada de corpos)? */
  private focoEstrela = false;
  /** QUAL estrela, quando `focoEstrela` — nome e posição do último foco; e
   *  o id do LUGAR, quando o ponto é um (Sgr A✱ não tem pose para
   *  `lugarFocado`): a identidade viaja com o nome, nunca sai dele */
  private estrelaFocada: { nome: string | null; pos: THREE.Vector3; lugar?: string } | null = null;
  /** o LUGAR DO CÉU da última visita — vale só enquanto o alvo do rig
   *  ainda é o dele (`lugarDePerto`), então nenhum outro foco precisa zerá-lo */
  private lugarFocado: PoseDoLugar | null = null;
  /** o OBJETO PEQUENO em foco — uma sonda ou um cometa (pilar 4,
   *  12/11/2026): os dois moram num campo só, então toda escrita do foco
   *  que zera `focoSonda` zera também o cometa */
  private pequeno: { tipo: 'sonda' | 'cometa' | 'exoplaneta'; id: string } | null = null;
  /** a VISTA DOS ANÉIS (`ver === 'aneis'`): a longitude e a face fixadas na
   *  entrada (`escolherPontoDoAnel`); o relógio recompõe a pose com elas.
   *  Um salto da data (`MaquinaDoTempo.saltos`) refaz a escolha: a vista
   *  acompanha o material enquanto o relógio corre, não através de um salto */
  private escolhaDoAnel: EscolhaDoPontoDoAnel | null = null;
  private saltosDaEscolha = 0;
  /** ...e a mesma contagem para a CHEGADA num corpo (`AtlasRig.recompor`):
   *  a pose anda com o corpo, e só um salto da data a refaz */
  private saltosDaChegada = 0;
  /** OS MUNDOS QUE A CÂMERA ESTÁ DEIXANDO, e quanto cada um a levava na saída
   *  (27/12/2026; mais de um desde 30/12). Numa viagem com o relógio correndo
   *  a partida anda com eles, senão eles somem no primeiro quadro. São dois
   *  quando se troca de destino no meio do caminho: ali a câmera já não era de
   *  um nem ainda do outro, e entregá-la inteira ao destino abandonado fazia o
   *  mundo ao lado dela saltar 900 px num quadro (Io, a 10⁵) */
  private deixados: { alvo: AlvoEmFoco | null; peso: number }[] = [];
  private alvoAnunciado: AlvoEmFoco | null = null;
  /** o alvo em que a câmera estava no último quadro (`anotarAPartida`) */
  private alvoDoQuadro: AlvoEmFoco | null = null;
  /** o instante do último alvo recomposto — de onde se mede o passo dele */
  private jdDoAlvo = Number.NaN;
  /** a SONDA em foco — id de `lib/sondas.ts`; `null` também apaga um cometa */
  get focoSonda(): string | null {
    return this.pequeno?.tipo === 'sonda' ? this.pequeno.id : null;
  }
  set focoSonda(id: string | null) {
    this.pequeno = id ? { tipo: 'sonda', id } : null;
  }
  /** o COMETA em foco — id de `lib/cometas.ts` */
  get focoCometa(): string | null {
    return this.pequeno?.tipo === 'cometa' ? this.pequeno.id : null;
  }
  /** o EXOPLANETA em foco (12/11/2026) — id de `lib/exoplanetas.ts`;
   *  mora no mesmo campo dos objetos pequenos, pela mesma razão */
  get focoExoplaneta(): string | null {
    return this.pequeno?.tipo === 'exoplaneta' ? this.pequeno.id : null;
  }
  /** o SISTEMA PLANETÁRIO em foco: o do planeta, ou o da estrela focada */
  get sistemaEmFoco(): string | null {
    if (this.phase !== 'atlas') return null;
    if (this.pequeno?.tipo === 'exoplaneta') return exoplanetaPorId(this.pequeno.id)?.sistema.id ?? null;
    if (this.focoEstrela && this.estrelaFocada?.nome) return sistemaDaEstrela(this.estrelaFocada.nome)?.id ?? null;
    return null;
  }
  /** onde a anfitriã está: o corpo da estrela, ou o nome do catálogo */
  private posDaAnfitria(nome: string): THREE.Vector3 | null {
    const viva = this.fios.posicaoDaEstrelaComLugar?.(nome);
    if (viva) return viva;
    const s = this.meta?.named.find((n) => n.n === nome);
    return s ? new THREE.Vector3(s.x, s.y, s.z) : null;
  }
  /** o corpo em FOCO no Atlas (id do retrato) — só a escada escreve;
   *  o director o lê para o selo (os passos de `stopsDoGloboEmFoco` são dele). */
  focoCorpoId: string | null = null;
  /**
   * O `?d=` QUE CHEGOU PELO LINK, em raios do alvo — e ele precisa
   * SOBREVIVER à efeméride que chega tarde.
   *
   * A efeméride do Atlas nasce no `fetch` da entrada no modo, então ela
   * sempre chega DEPOIS do boot: quando chega,
   * `reenquadrarAposEfemeride` refaz o enquadramento do degrau vivo, e
   * `focar` zera o pino por lei (alvo novo nasce no enquadramento). Sem
   * este campo, todo link com `?d=` reproduzia a vista por um segundo e
   * então voltava sozinho para o enquadramento — link que não reproduz
   * a vista não é link.
   *
   * Morre no primeiro gesto do visitante (a roda e o Esc o limpam): a
   * partir dali quem manda é a mão, não o endereço.
   */
  private pinoDeBoot: number | null = null;
  /**
   * O `?cam=` QUE CHEGOU PELO LINK — o gêmeo do `pinoDeBoot`, e pelo
   * mesmo motivo: `focar` devolve o giro ao repouso, e a efeméride que
   * chega tarde refoca o degrau (no `?foco=` de uma lua é ALI que o foco
   * acontece de verdade). Morre com o pino, e também no primeiro giro.
   */
  private camDoBoot: PoseDoLink | null = null;
  /**
   * O `?ver=corpo` QUE CHEGOU PELO LINK PARA UM DOS OITO HELIOCÊNTRICOS
   * SEM PONTO — o gêmeo exato do `pinoDeBoot`, e pelo mesmo motivo
   * (item 92, 25/08).
   *
   * A classe inteira está FORA do `RETRATO_2026`: sem efeméride viva
   * não há posição nenhuma para eles, então `?foco=Éris&ver=corpo`
   * chega ao boot, pede a fonte e volta com o degrau de órbita — o
   * degrau que se pode ter naquele instante. Quando a fonte chega,
   * `reenquadrarAposEfemeride` reaplica o degrau VIVO, que é `orbita`,
   * e o `corpo` do endereço morria ali sem ninguém ver. MEDIDO no
   * navegador: pela URL, Éris parava a 77.040.000 raios dela mesma
   * (`?foco=marte&ver=corpo&d=6`, o controle, para a 6,4).
   *
   * Ele CARREGA O ID a que se refere, e é isso que o dispensa de ser
   * limpo em meia dúzia de gestos: se o visitante escolheu outro corpo
   * enquanto a fonte vinha, o id não casa e o link não manda em ninguém.
   * Ele é lido e esvaziado uma vez só, na chegada da efeméride.
   */
  private verDoBoot: { id: string; ver: VerDaEscada } | null = null;

  /** o GESTO — hit-test, memória do clique, escolher e mergulhar
   *  (`escolha.ts`); nasce no construtor e só a escada o segura */
  private readonly escolha: Escolha;

  /** o rig do Atlas — a MESMA instância do director, com o nome que os
   *  textos dos métodos exigem (`this.atlas.focar`/`recompor`/`apply`) */
  private readonly atlas: AtlasRig;
  /** a máquina do tempo — o instante vivo, a efeméride e a busca da fonte */
  private readonly maquinaDoTempo: MaquinaDoTempo;
  /** o raio com que o Sol foi construído, em pc — a fonte única segue
   *  sendo o campo `solRaioPc` do director, entregue uma vez */
  private readonly solRaioPc: number;
  /** a câmera saltou — o punho é do director (LUT do raymarch, snap da
   *  cessão e contagem da captura moram lá) */
  private readonly teletransportou: () => void;
  /** a emissão da escada para o React — fio de DirectorEvents */
  private readonly events: {
    onEscada: (estado: EstadoDaEscada) => void;
  };

  private readonly fios: {
    engine: () => Engine;
    roam: () => FreeRoam;
    fase: () => Phase;
    quadrosDaFase: () => number;
    shotMode: () => boolean;
    reducedMotion: () => boolean;
    planetas: () => Planetas | null;
    meta: () => StarsMeta | undefined;
    rochosos: () => readonly { corpo: RochosoResolvido }[];
    gigantes: () => readonly { corpo: GiganteResolvido }[];
    /** o corpo cuja LINHA de órbita está sob o ponteiro (0..1), ou null */
    corpoNaOrbita: (x: number, y: number) => string | null;
    /** o disco de um astro sob o ponteiro (0..1), ou null */
    discoNoPonto: (x: number, y: number) => DiscoApontado | null;
    /** o piloto "toda estrela é um lugar" está ligado (`?estrelaslugar`)? */
    estrelasComLugar?: () => boolean;
    /** onde o CORPO da estrela com lugar está (a posição do ponto do
     *  catálogo, não a do nome arredondada) — null se ainda não sabe */
    posicaoDaEstrelaComLugar?: (nome: string) => THREE.Vector3 | null;
  };

  constructor(dono: {
    atlas: AtlasRig;
    maquinaDoTempo: MaquinaDoTempo;
    rotulos: Rotulos;
    solRaioPc: number;
    teletransportou: () => void;
    events: Escada['events'];
    fios: Escada['fios'];
  }) {
    this.atlas = dono.atlas;
    this.maquinaDoTempo = dono.maquinaDoTempo;
    this.solRaioPc = dono.solRaioPc;
    this.teletransportou = dono.teletransportou;
    this.events = dono.events;
    this.fios = dono.fios;
    this.escolha = new Escolha({
      escada: this,
      rotulos: dono.rotulos,
      fios: {
        fase: dono.fios.fase,
        meta: dono.fios.meta,
        corpoNaOrbita: dono.fios.corpoNaOrbita,
        discoNoPonto: dono.fios.discoNoPonto,
        // a tela do canvas da cena: o canvas dos rótulos cobre o mesmo
        // retângulo, então as caixas dele lêem-se nestes px de CSS
        tela: () => {
          const c = dono.fios.engine().renderer.domElement;
          return { largura: c.clientWidth, altura: c.clientHeight };
        },
      },
    });
  }

  // Os getters preservam os NOMES que o corpo dos métodos sempre usou —
  // a escada é a do director, linha a linha; só a origem do dado virou
  // fio (o que muda por quadro, e os dois punhos que nascem depois do
  // construtor do director: engine e roam).
  private get engine(): Engine {
    return this.fios.engine();
  }
  private get roam(): FreeRoam {
    return this.fios.roam();
  }
  private get phase(): Phase {
    return this.fios.fase();
  }
  private get quadrosDaFase(): number {
    return this.fios.quadrosDaFase();
  }
  private get shotMode(): boolean {
    return this.fios.shotMode();
  }
  private get reducedMotion(): boolean {
    return this.fios.reducedMotion();
  }
  private get planetas(): Planetas | null {
    return this.fios.planetas();
  }
  private get meta(): StarsMeta | undefined {
    return this.fios.meta();
  }
  private get rochosos(): readonly { corpo: RochosoResolvido }[] {
    return this.fios.rochosos();
  }
  private get gigantes(): readonly { corpo: GiganteResolvido }[] {
    return this.fios.gigantes();
  }

  // ---- as três fachadas do GESTO (o corpo delas mora em escolha.ts) ----
  /** clique curto no voo livre: a câmera VOA até o nome mais próximo */
  tryVisit(x: number, y: number) {
    this.escolha.tryVisit(x, y);
  }
  /** clique simples no Atlas: ESCOLHE o alvo sem mover a câmera */
  selecionarNoPonto(x: number, y: number) {
    this.escolha.selecionarNoPonto(x, y);
  }
  /** duplo clique no Atlas: MERGULHA no que o clique escolheu */
  mergulharNoEscolhido() {
    this.escolha.mergulharNoEscolhido();
  }
  /** hover no Atlas: a chave do rótulo sob o ponteiro, ou `null` — serve
   *  o cursor (item 111) e o hover da órbita (item 120) */
  chaveApontada(x: number, y: number): string | null {
    return this.escolha.chaveApontada(x, y);
  }

  /**
   * A RECEITA DE ENQUADRAMENTO de um corpo QUALQUER, no instante vivo —
   * a irmã de `enquadreVivo`, que só sabe do degrau em que se está.
   * `null` quer dizer "ainda não dá para enquadrar" (lua ou anão sem
   * efeméride carregada), e quem chama pede a fonte.
   */
  private receitaDoCorpo(id: string): SoloDoAlvo & {
    alvo: THREE.Vector3;
    raio: number;
    eixoDe: THREE.Vector3;
    ver: VerDaEscada;
  } | null {
    if (id === 'sun') {
      return {
        alvo: ORIGEM.clone(),
        raio: this.solRaioPc,
        eixoDe: this.casaViva()?.eixo ?? orbitaMaisExterna().posicao,
        ...this.soloDe('sun'),
        ver: 'corpo',
      };
    }
    const jd = this.maquinaDoTempo.jdVivo;
    const ef = this.maquinaDoTempo.efemeride;
    const lua = LUAS_DO_SISTEMA.find((l) => l.id === id);
    if (lua) {
      if (!ef) return null;
      const pos = paraPc(ef.posicaoHeliocentrica(id, jd));
      // o raio é o de BODY_AXES, a MESMA fonte de `focarNaLua`
      const raio = id === 'moon' ? RAIO_LUA_PC : raiosDoRochosoPc(id).a;
      return { alvo: pos, raio, eixoDe: pos, ...this.soloDe(id), ver: 'corpo' };
    }
    // planetas e anões: alvo = o corpo, esfera = a ÓRBITA dele — a
    // mesma lei de `focarNoCorpo`, e a posição sai da efeméride viva
    // (sem ela, do ponto DESENHADO, que é onde o visitante clicou)
    const pos = ef ? paraPc(ef.posicaoHeliocentrica(id, jd)) : this.posicaoDesenhada(id);
    if (!pos || pos.lengthSq() === 0) return null;
    return {
      alvo: pos,
      raio: pos.length(),
      eixoDe: pos,
      ...this.soloDe(id),
      ver: 'orbita',
    };
  }

  /** escolhe um corpo do sistema SEM mover a câmera — a transição de
   *  estado que `Escolha.selecionarNoPonto` (`escolha.ts`) dispara. Fica
   *  AQUI porque escreve o trio do foco, que tem um escritor só. */
  selecionarCorpo(id: string) {
    const r = this.receitaDoCorpo(id);
    if (!r) {
      // sem efeméride não há posição de lua nem de anão: pede a fonte e
      // não inventa alvo nenhum — o mesmo contrato de `focarNaLua`
      this.maquinaDoTempo.garantirEfemerides();
      return;
    }
    this.atlas.selecionar(r.alvo, r.raio, r.eixoDe, {
      pisoRaio: r.pisoRaio,
      kDoPiso: r.kDoPiso,
      luneta: r.luneta,
      raioMedio: r.raioMedio,
      // a re-mira desliza (item 110) — mesma guarda das trocas de degrau
      rampa: this.rampaDaEscada(),
    });
    this.enquadrarAgora();
    this.focoCorpoId = id;
    this.focoEstrela = false;
    this.focoSonda = null;
    this.ver = r.ver;
    this.pinoDeBoot = null;
    this.camDoBoot = null;
    this.emitirEscada();
    this.teletransportou();
  }

  /** escolhe uma ESTRELA (ou o centro galáctico) sem mover a câmera —
   *  mesma fronteira de `selecionarCorpo`: quem chama é `escolha.ts` */
  selecionarPonto(pos: THREE.Vector3, raio: number, nome: string, lugar?: LugarBuscavel) {
    // a re-mira desliza (item 110) — era AQUI que o pulo mais doía:
    // escolher uma estrela estando no degrau corpo girava 45° num quadro
    this.atlas.selecionar(pos, raio, pos, { rampa: this.rampaDaEscada() });
    this.enquadrarAgora();
    this.focoCorpoId = null;
    this.focoEstrela = true;
    this.focoSonda = null;
    this.estrelaFocada = { nome, pos: pos.clone(), ...(lugar ? { lugar: lugar.id } : {}) };
    // o lugar escolhido leva o degrau de perto DELE; um ponto, nenhum —
    // senão o "Aproximar" de Sgr A✱ cairia no lugar anterior de mesmo
    // centro (S2)
    this.lugarFocado = lugar ? poseDoLugar(lugar) : null;
    this.ver = 'orbita';
    this.pinoDeBoot = null;
    this.camDoBoot = null;
    this.emitirEscada();
    this.teletransportou();
  }

  /**
   * AS 1.726 NOMEADAS, para quem precisa procurar entre elas (F3). A
   * paleta da busca monta o índice sobre esta lista em vez de baixar
   * `stars_meta.json` outra vez: o Director já a tem na memória desde o
   * `init`, e um segundo fetch de 385 kB para ler o mesmo dado seria uma
   * segunda fonte de verdade com custo de rede.
   */
  get nomeadas(): readonly NamedStar[] {
    return this.meta?.named ?? [];
  }

  /**
   * O MESMO destino do clique num rótulo, escolhido pelo NOME (F3). É a
   * porta pública por onde a paleta da busca chega — e ela cai no
   * caminho que já existia, `irAte`, de propósito: as duas fases seguem
   * fazendo o que faziam (o Atlas ENQUADRA de onde está, o voo livre
   * VOA até lá), cada uma com a lei que lhe cabe (ver `irAte`).
   */
  visitarEstrela(estrela: { n: string; x: number; y: number; z: number }, lugar?: string) {
    const pos = new THREE.Vector3(estrela.x, estrela.y, estrela.z);
    // a lei de APROXIMAÇÃO do voo livre, que é onde este número é
    // consumido: 8% do caminho a percorrer, entre 0,8 e 9 pc
    this.irAte(
      pos,
      THREE.MathUtils.clamp(
        pos.distanceTo(this.engine.camera.position) * 0.08,
        0.8,
        9
      ),
      estrela.n,
      lugar
    );
  }

  /**
   * UM LUGAR DO CÉU (céu profundo, 12/11/2026) — o verbo é o de
   * `irAte`, com a régua do LUGAR: a esfera é o raio dele e a vista é a
   * dele (`poseDoLugar`: do lado do Sol para um aglomerado, do polo
   * galáctico para a galáxia inteira). O piso do zoom é o de estrela,
   * como no centro galáctico: quem quiser desce a roda até as membros.
   * No voo livre a câmera VOA até ele e para a três raios do centro.
   * Sem lei própria cai na porta das estrelas, como sempre caiu.
   */
  visitarLugar(lugar: LugarBuscavel) {
    const pose = poseDoLugar(lugar);
    const nome = nomeDoLugar(lugar);
    if (!pose) {
      this.visitarEstrela({ n: nome, x: lugar.x, y: lugar.y, z: lugar.z }, lugar.id);
      return;
    }
    if (this.phase !== 'atlas') {
      this.roam.startVisit({ pos: pose.alvo, arriveDist: pose.raio * 3 });
      return;
    }
    this.atlas.focar(pose.alvo, pose.raio, pose.eixoDe, {
      rampa: this.rampaDaEscada(),
      polo: pose.polo,
      ...soloDoLugar(pose),
    });
    this.enquadrarAgora();
    this.lugarFocado = pose;
    this.focoCorpoId = null;
    this.focoEstrela = true;
    this.focoSonda = null;
    // um lugar não é estrela do piloto: sem isto o nome da estrela anterior
    // sobrevivia e o "Aproximar" da ficha do lugar descia até ela
    this.estrelaFocada = null;
    this.ver = 'orbita';
    this.emitirEscada();
    this.teletransportou();
  }

  /**
   * UMA SONDA (pilar 4, 12/11/2026): o alvo é ela, a esfera é a
   * distância dela ao Sol e a câmera olha de lado (`poseDaSonda`) — o
   * quadro é "até onde ela já foi". Antes do lançamento ela não existe:
   * o quadro é o do sistema, e a ficha diz por quê.
   */
  visitarSonda(id: string) {
    const objeto = this.objetoPequeno(id);
    if (!objeto || this.phase !== 'atlas') return;
    const pose = objeto.pose(this.maquinaDoTempo.jdVivo);
    if (pose) {
      this.atlas.focar(pose.alvo, pose.raio, pose.eixoDe, {
        rampa: this.rampaDaEscada(),
        polo: pose.polo,
        pisoRaio: pose.pisoRaio,
      });
      this.enquadrarAgora();
    } else {
      // a vista da casa, pela porta dela — e o foco volta a ser a sonda
      this.focarNoSistema();
    }
    this.marcarSonda(objeto.tipo, id);
  }

  /**
   * UMA SONDA OU UM COMETA — os dois são "um objeto pequeno numa
   * trajetória real" e chegam pelo mesmo quadro (o segmento Sol→objeto
   * de `poseDoSegmento`); o cometa abre mais o quadro para as caudas.
   * O cometa se anuncia pelo nome CONHECIDO ("1P/Halley", o da ficha); o
   * rótulo da cena usa o mesmo (decisão do dono, 02/12/2026: um nome só
   * em toda parte).
   */
  private objetoPequeno(id: string) {
    const sonda = sondaPorId(id);
    if (sonda) return { tipo: 'sonda' as const, nome: sonda.nome, pose: (jd: number) => poseDaSonda(id, jd) };
    const cometa = cometaPorId(id);
    if (cometa) {
      const raio = cometa.nucleo.km ? cometa.nucleo.km / 2 : null;
      return { tipo: 'cometa' as const, nome: nomeConhecido(cometa), pose: (jd: number) => poseDoCometa(id, jd, raio) };
    }
    // UM EXOPLANETA (12/11): a mesma porta — anda com o relógio, em volta
    // da anfitriã, e chega-se pelo globo (`poseDoExoplaneta`)
    const exo = exoplanetaPorId(id);
    if (exo) {
      return {
        tipo: 'exoplaneta' as const,
        nome: exo.planeta.nome,
        pose: (jd: number) => {
          const pos = this.posDaAnfitria(exo.sistema.estrela);
          return pos ? poseDoExoplaneta(id, jd, pos) : null;
        },
      };
    }
    return null;
  }

  /** escolhe uma sonda ou um cometa SEM mover a câmera — o clique simples no rótulo */
  selecionarSonda(id: string) {
    const objeto = this.objetoPequeno(id);
    const pose = objeto ? objeto.pose(this.maquinaDoTempo.jdVivo) : null;
    if (!objeto || !pose) return;
    this.atlas.selecionar(pose.alvo, pose.raio, pose.eixoDe, {
      rampa: this.rampaDaEscada(),
      polo: pose.polo,
      pisoRaio: pose.pisoRaio,
    });
    this.enquadrarAgora();
    this.marcarSonda(objeto.tipo, id);
  }

  /** o trio do foco, escrito para uma sonda ou um cometa */
  private marcarSonda(tipo: 'sonda' | 'cometa' | 'exoplaneta', id: string) {
    this.focoCorpoId = null;
    this.focoEstrela = false;
    this.noCeu = false;
    this.ver = 'orbita';
    this.pinoDeBoot = null;
    this.camDoBoot = null;
    this.pequeno = { tipo, id };
    this.emitirEscada();
    this.teletransportou();
  }

  /**
   * O mesmo alvo, os dois modos — e DUAS leis, porque o número significa
   * duas coisas. No voo livre `arriveDist` é a distância de CHEGADA de um
   * voo, e sair de onde se está é o certo. No Atlas ele seria o raio da
   * esfera ENQUADRADA, e aí depender da câmera destrói a
   * reprodutibilidade: o `apply` move a câmera na mesma chamada, então
   * clicar duas vezes no mesmo nome daria duas vistas e o `?foco=` do
   * link não reproduziria a vista de quem o copiou. Por isso o Atlas tira
   * o raio do ALVO (`raioDeEnquadramentoEstelar`, D5) e ignora o
   * `arriveDist` que veio.
   *
   * `nome` só serve ao Atlas: é o que o cabeçalho da ficha passa a ler. No
   * voo livre quem anuncia o destino é a linha de rumo, que já existe.
   * `lugar` é o id do lugar do céu que o ponto é (Sgr A✱), e vai junto.
   */
  irAte(pos: THREE.Vector3, arriveDist: number, nome: string | null = null, lugar?: string) {
    if (this.phase === 'atlas') {
      // O CENTRO DA GALÁXIA NÃO É UMA ESTRELA (decisão do dono, 08/09/2026).
      // A lei estelar satura em 9 pc e punha a câmera a ~29 pc de Sgr A✱,
      // DENTRO do gás do bojo (escala de 900 pc): a vista era uma névoa
      // bege sem estrela, e o cartão da busca prometia a galáxia. O lugar
      // ganha a lei da casa (`focarNoSistema`): a esfera enquadrada tem
      // alguns kpc, o polo no alto é o galáctico (o horizonte é o disco) e
      // a pose de repouso põe a câmera do lado do Sol, 30° acima do plano
      // (`PHASE_OFFSET_GRAUS`), olhando para o centro. O piso do zoom
      // continua o de estrela: quem quiser desce a roda até o gás.
      const centroGalactico = pos.distanceToSquared(GAL.GC_POS) < 1;
      const raioEstelar = raioDeEnquadramentoEstelar(pos.length());
      // a estrela que TEM CORPO (piloto de 12/11; toda nomeada com ficha
      // pela regra única) deixa a roda descer até a superfície: o piso do
      // zoom é o raio físico, como no Sol
      const piloto =
        nome && (this.fios.estrelasComLugar?.() ?? false) ? this.estrelaComCorpo(nome) : null;
      // o quadro é centrado no CORPO (o ponto do catálogo), não no nome:
      // o nome vem arredondado a 1e-4 pc, dezenas de UA ao lado, e quem
      // descia a roda na vista de órbita via a estrela fugir do centro
      if (piloto && nome) pos = this.fios.posicaoDaEstrelaComLugar?.(nome) ?? pos;
      // UMA ANFITRIÃ DE EXOPLANETAS (12/11): o quadro é o do SISTEMA —
      // as órbitas inteiras e a zona habitável, centrado no corpo da
      // estrela (o ponto do catálogo), com o piso no raio físico dela
      const sistema = centroGalactico ? null : sistemaDaEstrela(nome);
      const fisica = sistema ? estrelaVisitavelPorNome(sistema.estrela) : null;
      if (sistema && fisica) {
        pos = this.posDaAnfitria(sistema.estrela) ?? pos;
        const pose = poseDoSistema(sistema, pos, raioDaEstrelaPc(fisica));
        this.atlas.focar(pose.alvo, pose.raio, pose.eixoDe, {
          rampa: this.rampaDaEscada(),
          polo: pose.polo,
          pisoRaio: pose.pisoRaio,
          luneta: true,
        });
      } else {
        const quadro = centroGalactico ? RAIO_DO_CENTRO_GALACTICO_PC : raioDaChegadaEstelar(pos.length());
        this.atlas.focar(pos, quadro, pos, {
          rampa: this.rampaDaEscada(),
          ...(centroGalactico ? { polo: GAL.NGP, pisoRaio: raioEstelar } : { regua: raioEstelar }),
          ...(piloto ? { pisoRaio: raioDaEstrelaPc(piloto), luneta: true } : { semChao: true }),
        });
      }
      this.enquadrarAgora();
      // estrela em foco: nenhum CORPO em foco — o ΔEV do selo cala
      this.focoCorpoId = null;
      this.focoEstrela = true;
      this.focoSonda = null;
      this.estrelaFocada = { nome, pos: pos.clone(), ...(lugar ? { lugar } : {}) };
      this.lugarFocado = null;
      this.ver = 'orbita';
      this.emitirEscada();
      this.teletransportou();
      return;
    }
    this.roam.startVisit({ pos, arriveDist });
  }

  /**
   * A ESFERA DA CASA VIVA — raio e DIREÇÃO do enquadramento de
   * abertura, lidos da efeméride no instante pedido. `null` quer dizer
   * "sem fonte carregada", e aí quem chama cai no retrato congelado.
   *
   * Extraída de `focarNoSistema` (era o corpo dele, linha por linha)
   * quando o degrau do CORPO DO SOL passou a precisar da MESMA direção:
   * a descida casa→Sol é um DOLLY PURO no eixo em que o visitante já
   * estava — só a distância muda —, e duas contas do "mais externo"
   * seriam duas direções que divergiriam no primeiro salto de data.
   *
   * RAIO E DIREÇÃO SAEM DO MESMO CORPO desde 29/08 — o mais externo,
   * perguntado ao dado no instante pedido. Entre 23/08 e 29/08 o raio
   * saiu da borda do sistema INTERNO (a órbita de Marte, item 61 de
   * 23/08): a vista larga da época era *"dez nomes num nó de 40 px"* e
   * descer foi a fuga da dívida. A dívida morreu — as linhas de órbita
   * (77), os nomes (N1/82) e a lente de 58° (86) pousaram — e ele julgou
   * a folha `capturas/item61-abertura-folha.png`: a abertura é o
   * **sistema inteiro, estilo NASA Eyes**. A esfera que se enquadra
   * volta a ser a que passa pelo corpo mais externo, centrada no Sol —
   * contém toda órbita por construção, a mesma promessa de
   * `orbitaMaisExterna` para o retrato congelado.
   *
   * A DIREÇÃO continua a mesma de sempre — o corpo mais externo — e a
   * razão segue sendo o relógio: ela é recomposta a cada instante de céu
   * (`recomporAlvo`), e o mais externo leva 248 anos para dar a volta;
   * pendurá-la num corpo rápido faria a máquina do tempo girar o
   * visitante em torno do Sol na velocidade de cima. Com raio e direção
   * no MESMO corpo e no MESMO `jd`, a esfera nunca descreve uma data e o
   * ponto do corpo outra.
   */
  private casaViva(): { raio: number; eixo: THREE.Vector3 } | null {
    if (!this.maquinaDoTempo.efemeride) return null;
    const jd = this.maquinaDoTempo.jdVivo;
    // quem é o mais externo AGORA, perguntado ao dado — dele saem o raio
    // E a direção, no mesmo instante
    let maisLonge = 0;
    const externo = { x: 0, y: 0, z: 0 };
    for (const c of CORPOS_DO_SISTEMA) {
      if (c.id === 'sun') continue;
      const p = this.maquinaDoTempo.efemeride.posicaoHeliocentrica(c.id, jd);
      const r = Math.hypot(p.x, p.y, p.z);
      if (r > maisLonge) {
        maisLonge = r;
        externo.x = p.x;
        externo.y = p.y;
        externo.z = p.z;
      }
    }
    const eq = eclipticaParaEquatorial([externo.x, externo.y, externo.z]);
    return {
      raio: maisLonge * AU_PARA_PC,
      eixo: new THREE.Vector3(eq[0] * AU_PARA_PC, eq[1] * AU_PARA_PC, eq[2] * AU_PARA_PC),
    };
  }

  /**
   * O ENQUADRAMENTO DE ABERTURA: o SISTEMA INTEIRO, estilo NASA Eyes —
   * a esfera do corpo mais externo, centrada no Sol. É a vista com que
   * o Atlas abre, o destino do clique no Sol e — desde a F2 — a ação da
   * linha ESCALA do selo, que é o único enquadramento em que o que
   * domina o quadro é 1:1.
   *
   * A VISTA QUE O DONO ESCOLHEU EM 29/08, pela folha
   * `capturas/item61-abertura-folha.png` sob a lente nova de 58° (item
   * 86). Entre 23/08 e 29/08 a abertura foi o sistema INTERNO (fora da
   * órbita de Marte): a vista larga da época era *"dez nomes num nó de
   * 40 px em volta de um ponto"*, e descer foi fuga da dívida — não
   * preferência. A dívida morreu (linhas de órbita do 77, nomes do
   * N1/82, lente do 86) e ele apontou o Eyes como referência: *"o
   * contexto de abertura do NASA Eyes é muito melhor que o nosso"*.
   * Com a esfera cheia a câmera nasce NO teto do zoom — a roda só tem
   * curso para dentro, como no Eyes; mais longe não há assunto.
   *
   * CONSEQUÊNCIA DECLARADA: a porta `?d=` fala em RAIOS DO ALVO, e o
   * alvo da abertura cresceu — um `?d=` copiado antes de 29/08 pousa
   * mais longe do Sol do que pousava. É o preço de a régua ser relativa,
   * e o espelho da URL reescreve o valor certo no primeiro gesto.
   *
   * ABERTURA NA ÉPOCA VIVA (F2b) — OVERRIDE DECLARADO (emendas
   * D-E5/T-E12): isto REVERTE a pendência 7 da Onda 5 ("compor a
   * posição viva é da onda das órbitas"), com razão: a posição viva só
   * depende da efeméride e do tempo vivo, que JÁ EXISTEM — órbitas
   * desenhadas nunca foram pré-requisito da conta. Com a fonte
   * carregada, quem é "o mais externo" e onde ele está saem da
   * efeméride NO INSTANTE PEDIDO (na época o resultado reproduz o
   * retrato — o A/B de `?jd=EPOCA` é bit a bit); sem fonte fica o
   * retrato congelado com o badge do tempo contando a verdade — o
   * caminho existente. O fecho da onda re-registra a pendência no
   * docs/PENDENCIAS.md, item 220 ("justificativa errada conta como falha", Onda 9).
   */
  focarNoSistema() {
    // SEM EFEMÉRIDE CARREGADA fica o RETRATO congelado — o caminho de
    // sempre, e que a limitação declarada
    // do item 77 (§6 de `orbitas.ts`: sem fonte não há linha) torna a
    // única resposta possível. A vista continua sendo a MESMA geometria,
    // só sem os laços desenhados: raio e direção vêm do corpo mais
    // externo do retrato — o mesmo dono único de `casaViva`, congelado.
    const casa = this.casaViva() ?? {
      raio: orbitaMaisExterna().raio,
      eixo: orbitaMaisExterna().posicao,
    };
    // O PISO DO ZOOM DA ABERTURA É O SOL, e não a esfera enquadrada
    // (item 73, 22/08). Na abertura o ALVO É O SOL — a esfera do
    // sistema é centrada nele —, e a lei do modo é "um alvo e uma
    // distância": a roda tem de descer continuamente até o corpo do
    // alvo, como desce em Saturno. Com o piso na esfera enquadrada eram
    // 70,8 UA e CINCO estalos de curso; com o raio físico do Sol a roda
    // desce DO TETO (onde a abertura nasce desde 29/08) até o Sol num
    // curso de dezenas de estalos — a mesma ordem das ~50 de Saturno.
    //
    // O piso fica em 2 raios porque mais perto o detalhe borra (ver
    // `K_MIN_RAIOS`); dali para dentro é a luneta. O que a queda revoga
    // é a nota "descer ao Sol é outro degrau" — que valia enquanto a
    // roda trocava de degrau.
    this.atlas.focar(ORIGEM, casa.raio, casa.eixo, {
      rampa: this.rampaDaEscada(),
      pisoRaio: this.solRaioPc,
      luneta: true,
    });
    this.enquadrarAgora();
    this.focoCorpoId = null;
    this.focoEstrela = false;
    this.focoSonda = null;
    this.noCeu = false;
    this.ver = 'orbita';
    this.emitirEscada();
    this.teletransportou();
  }

  /**
   * A rampa entre degraus (F2b/D7) só anima o que o olho JÁ ESTAVA
   * VENDO: dentro da fase, com pelo menos um quadro do modo desenhado,
   * sem `?shot=` e sem reduced-motion — entrada, deep-link e captura
   * seguem instantâneos (contrato da Onda 5).
   *
   * O QUADRO DESENHADO É A CLÁUSULA NOVA (2026-08-14), e ela é o
   * conserto do defeito 2 do commit `51d7777` — o "`?foco=sol&ver=corpo`
   * não desce". A entrada no modo já era seca por uma sutileza de
   * ORDEM: `entrarNoAtlas` chama `focarNoSistema()` ANTES de
   * `setPhase('atlas')`, então a fase velha derrubava esta guarda. O
   * `?foco=` do boot vem DEPOIS da fase virar (o App o aplica ao voltar
   * do `entrarNoAtlas`), então ele caía na rampa: a câmera nascia na
   * abertura, a 226,84 UA, e só chegava ao Sol se alguém deixasse os
   * quadros correrem. Medido: `rampaT = 0` e a câmera parada em
   * 226,845 UA com o degrau já dizendo `corpo`/`sun` — o endereço
   * prometia uma vista e mostrava outra. Link que não reproduz a vista
   * não é link.
   *
   * A cláusula é o que a docstring sempre disse, agora escrita em
   * código: no primeiro quadro do modo NÃO HÁ pose de partida a
   * interpolar — não há nada na tela para o olho seguir.
   */
  private rampaDaEscada(): boolean {
    return (
      this.phase === 'atlas' &&
      this.quadrosDaFase > 0 &&
      !this.shotMode &&
      !this.reducedMotion
    );
  }

  /**
   * O DEGRAU `céu` está de pé (item 61, §2) — a esfera de vizinhança do
   * PRÓPRIO OBSERVADOR, e o único degrau em que o raio enquadrado não é
   * de um corpo nem do sistema, mas da distância a que a câmera está.
   *
   * Ele nasce em UM lugar só (`pousarDoFilme`, quando o filme deixa a
   * câmera fora do sistema) e morre em UM lugar só (`focarNoSistema`, o
   * gesto que pede a casa). Todos os outros focos o apagam por
   * construção: o degrau só é `céu` quando não há corpo nem estrela em
   * foco, e escrever qualquer foco já tira o estado daqui — é por isso
   * que este campo não precisa ser zerado em nove métodos.
   */
  private noCeu = false;

  /** o degrau vivo — o que o `onEscada` publica e o `?ver=` espelha. */
  private get escada(): EstadoDaEscada {
    const degrau: EstadoDaEscada['degrau'] =
      this.focoCorpoId !== null && LUAS_DO_SISTEMA.some((l) => l.id === this.focoCorpoId)
        ? 'lua'
        : this.focoCorpoId
          ? this.ver
          : this.pequeno
            ? this.pequeno.tipo
            : this.focoEstrela
              ? 'estrela'
            : this.noCeu
              ? 'ceu'
              : 'sistema';
    return {
      degrau,
      alvo: this.alvoVivo(),
      nome: this.nomeDoFocoVivo(),
      // aproximar só desce para corpo com MESH resolvido — a lista é
      // dos corpos CONSTRUÍDOS, nunca redigitada: a Terra (F2a), os
      // planetas rochosos (F3) e os gigantes (F4)
      podeAproximar:
        (degrau === 'estrela' && this.focoNoCentro && this.ver !== 'corpo') ||
        (degrau === 'estrela' && this.ver === 'orbita' && this.pilotoEmFoco() !== null) ||
        // o lugar do céu que tem vista de perto (`raioDePertoPc` na tabela)
        // e o cometa (núcleo, coma e caudas): o mesmo degrau, pelo mesmo botão
        (degrau === 'estrela' && this.ver === 'orbita' && this.lugarDePerto() !== null) ||
        // da vista dos anéis, "Aproximar" leva ao planeta de perto
        degrau === 'aneis' ||
        (degrau === 'cometa' &&
          this.ver === 'orbita' &&
          this.poseDePertoDoCometa(this.pequeno?.id ?? '', this.maquinaDoTempo.jdVivo) !== null) ||
        (degrau === 'orbita' &&
        (this.focoCorpoId === 'earth' ||
          this.rochosos.some((r) => r.corpo.planeta && r.corpo.id === this.focoCorpoId) ||
          this.rochosos.some(
            (r) => !r.corpo.planeta && HELIO_SEM_PONTO.some((a) => a.id === r.corpo.id) && r.corpo.id === this.focoCorpoId
          ) ||
          this.gigantes.some((g) => g.corpo.planeta && g.corpo.id === this.focoCorpoId))),
    };
  }

  /** o alvo do rig é o centro galáctico (a galáxia ou o buraco) */
  private get focoNoCentro(): boolean {
    return this.focoEstrela && this.atlas.alvo.distanceToSquared(GAL.GC_POS) < 1e-18;
  }

  /**
   * O DEGRAU "CORPO" DE SAGITTARIUS A✱: o buraco negro em escala real, a
   * esfera de `RAIO_DO_DEGRAU_DO_BURACO_PC`. A rampa da escada atravessa
   * as 9 ordens de grandeza entre a galáxia (kpc) e o buraco (UA) como
   * atravessa as do Sol; a precisão aguenta porque a posição da câmera é
   * double na CPU e o Gargantua se calcula RELATIVO ao buraco
   * (`world/blackHole.ts`).
   */
  aproximarDoBuraco() {
    if (this.phase !== 'atlas') return;
    this.atlas.focar(GAL.GC_POS.clone(), RAIO_DO_DEGRAU_DO_BURACO_PC, EIXO_DO_BURACO, {
      rampa: this.rampaDaEscada(),
      polo: GAL.NGP,
      pisoRaio: PISO_DO_BURACO_PC,
      nucleo: NUCLEO_DO_BURACO,
    });
    this.enquadrarAgora();
    this.focoCorpoId = null;
    this.focoEstrela = true;
    this.focoSonda = null;
    this.ver = 'corpo';
    // o lugar em foco (a Via Láctea de cima) FICA: o Esc sobe por ele de
    // volta à vista do lugar. A barra diz o que está na tela: Sgr A✱
    this.emitirEscada();
    this.teletransportou();
  }

  /** o `ver` vivo, para o `urlComMomento` espelhar `?ver=corpo`. */
  get verDaEscada(): VerDaEscada {
    return this.ver;
  }

  /** o NOME da estrela em foco no Atlas (ou null) — quem prepara o corpo
   *  dela antes da câmera chegar (`estrelasNoQuadro.ts`) lê daqui */
  get nomeDaEstrelaEmFoco(): string | null {
    return this.phase === 'atlas' && this.focoEstrela ? (this.estrelaFocada?.nome ?? null) : null;
  }

  /** a CHAVE do que está em foco, a mesma dos nomes e dos discos na tela */
  get chaveEmFoco(): string | null {
    const alvo = this.alvoVivo();
    return alvo && (alvo.classe === 'estrela' ? alvo.id : chaveDoAlvo(alvo));
  }

  /** o id do LUGAR que viaja com esse nome (Sgr A✱), com a mesma guarda —
   *  o rótulo do centro se reconhece em foco por ele, não pelo texto */
  get lugarDaEstrelaEmFoco(): string | null {
    return this.phase === 'atlas' && this.focoEstrela ? (this.estrelaFocada?.lugar ?? null) : null;
  }

  /** o lugar em foco, se ele tem degrau de perto e o rig ainda mira nele */
  private lugarDePerto(): PoseDoLugar | null {
    const l = this.lugarFocado;
    if (!this.focoEstrela || !(l?.raioDePerto || l?.estrelaDePerto)) return null;
    return this.atlas.alvo.distanceToSquared(l.alvo) > 1e-18 ? null : l;
  }

  /** a pose do degrau de perto da estrela S do lugar em foco, no instante
   *  `jd` — só com o degrau de perto de pé (o relógio a recompõe) */
  private poseDaEstrelaDePerto(jd: number): PoseDoLugar | null {
    const l = this.lugarFocado;
    if (!l?.estrelaDePerto || !this.focoEstrela || this.ver !== 'corpo') return null;
    return poseDePertoDaEstrelaS(l.estrelaDePerto, jd, l.pisoRaio);
  }

  /** a ficha com corpo de uma estrela: a escrita à mão ou a da regra única
   *  (sem a lista de nomeadas ainda, só a escrita à mão — a regra guarda
   *  por nome, e uma lista vazia gravaria "sem corpo" para sempre) */
  private estrelaComCorpo(nome: string): EstrelaVisitavel | null {
    const named = this.meta?.named;
    return named ? estrelaComCorpo(nome, named) : estrelaVisitavelPorNome(nome);
  }

  /** a estrela em foco, se ela é do piloto e o piloto está ligado */
  private pilotoEmFoco(): { dados: EstrelaVisitavel; pos: THREE.Vector3; nome: string } | null {
    if (!this.focoEstrela || !this.estrelaFocada?.nome || !(this.fios.estrelasComLugar?.() ?? false)) return null;
    const dados = this.estrelaComCorpo(this.estrelaFocada.nome);
    if (!dados) return null;
    const pos = this.fios.posicaoDaEstrelaComLugar?.(this.estrelaFocada.nome) ?? this.estrelaFocada.pos;
    return { dados, pos, nome: this.estrelaFocada.nome };
  }

  get escadaViva(): EstadoDaEscada {
    return this.escada;
  }

  private emitirEscada() {
    this.alvoAnunciado = this.alvoVivo();
    this.events.onEscada(this.escada);
  }

  /**
   * O NOME DO ALVO VIVO NA LÍNGUA DE AGORA (20/11/2026): o `nome` da escada
   * é um texto já traduzido, e a troca de idioma reemite a escada pelo
   * mesmo alvo — só o texto muda, a câmera e o degrau não.
   */
  reemitirFoco() {
    if (this.phase !== 'atlas') return;
    this.emitirEscada();
  }

  /** o nome do alvo vivo — derivado dele, para os dois nunca divergirem */
  private nomeDoFocoVivo(): string | null {
    const alvo = this.alvoVivo();
    if (!alvo) return null;
    if (alvo.classe === 'corpo') return nomeDoCorpo(alvo.id);
    if (alvo.classe === 'lugar') {
      const lugar = LUGARES_DA_BUSCA.find((l) => l.id === alvo.id);
      return lugar ? nomeDoLugar(lugar) : null;
    }
    if (alvo.classe === 'estrela') return alvo.id;
    return this.objetoPequeno(alvo.id)?.nome ?? null;
  }

  /**
   * O ALVO VIVO (fase 3.1, 01/12/2026) — o que a escada anuncia, por classe
   * e id, na MESMA ordem do degrau: corpo (lua e anéis inclusive), objeto
   * pequeno, e só então o foco estelar, que é lugar ou estrela.
   */
  private alvoVivo(): AlvoEmFoco | null {
    if (this.focoCorpoId) return { classe: 'corpo', id: this.focoCorpoId };
    if (this.pequeno) return { classe: this.pequeno.tipo, id: this.pequeno.id };
    if (!this.focoEstrela) return null;
    // o lugar do céu se acha pelo id: S2, a Via Láctea de cima e Sgr A✱
    // dividem o centro. De perto no centro sem degrau próprio do lugar é o
    // buraco (`aproximarDoBuraco`): o alvo é ele, não o lugar que fica
    // guardado. O ponto sem pose (Sgr A✱) guarda o id junto do nome
    const l = this.lugarFocado;
    const noBuraco = this.ver === 'corpo' && this.focoNoCentro && !l?.raioDePerto && !l?.estrelaDePerto;
    const id = noBuraco ? 'sagittarius-a' : (l?.id ?? this.estrelaFocada?.lugar);
    if (id) return { classe: 'lugar', id };
    const nome = this.estrelaFocada ? this.estrelaFocada.nome : null;
    return nome ? { classe: 'estrela', id: nome } : null;
  }

  /**
   * OS DEZ CORPOS COMO ALVO (Onda 5) — o clique no rótulo, a escolha na
   * paleta e o `?foco=terra` caem todos aqui.
   *
   * O ALVO É O CORPO, e a esfera enquadrada tem o raio da ÓRBITA dele
   * (a distância heliocêntrica viva) — ou seja: Marte no centro, com a
   * escala da órbita em quadro.
   *
   * ERA CENTRADA NO SOL até 22/08, e é a linha que produzia a confusão
   * do item 73: "em quadro: Marte" com o SOL no meio da tela e Marte um
   * ponto na borda. Com a roda virando zoom o defeito deixou de ser só
   * de leitura — a distância de zoom se mede AO ALVO, e com o alvo no
   * Sol a roda aproximaria do SOL enquanto a linha de contexto anuncia
   * Marte. Move pixel, e é mudança pedida.
   *
   * A DIREÇÃO continua saindo do corpo, e é ela que dá a vista
   * privilegiada dele.
   *
   * A posição sai do atributo VIVO da camada, não do retrato: quem
   * clicou num rótulo clicou onde o ponto está DESENHADO, inclusive
   * depois de um salto de data.
   *
   * O SOL TEM OS DOIS DEGRAUS, e o `ver` é que decide qual — a escada
   * o desviava ANTES de olhar o argumento, e era por isso que
   * `?foco=sol&ver=corpo` não existia:
   *
   *  · `orbita` (o default) continua sendo a ABERTURA, palavra por
   *    palavra do que esta docstring já dizia: enquadrar "a órbita do
   *    Sol" seria enquadrar uma esfera de raio zero, e clicar no Sol de
   *    dentro do Atlas sempre quis dizer voltar para casa. O contrato
   *    de `?foco=sol` não muda um bit.
   *  · `corpo` desce ao CORPO do Sol. O raciocínio da esfera de raio
   *    zero valia para a órbita e não vale para o corpo: o Sol TEM raio
   *    físico na cena desde a onda do Sol real (`RAIO_DO_SOL_NA_CENA`),
   *    é o corpo mais bonito da casa, e era o único que a escada
   *    recusava — o visitante não tinha caminho NENHUM até ele.
   */
  focarNoCorpo(id: string, ver: VerDaEscada = 'orbita') {
    if (this.phase !== 'atlas') return;
    // UMA SONDA entra pela porta dos corpos (a busca e o `?foco=` a
    // tratam como alvo do sistema), mas o enquadramento é o dela
    if (sondaPorId(id) || cometaPorId(id) || exoplanetaPorId(id)) {
      this.visitarSonda(id);
      if (ver === 'corpo' && this.escada.podeAproximar) this.aproximarDoCorpo();
      return;
    }
    // A VISTA DOS ANÉIS (16/11): o mesmo corpo, de dentro da camada; quem
    // não tem anel visitável cai na órbita, o padrão do `?ver=`
    if (ver === 'aneis') {
      if (temVistaDosAneis(id)) {
        this.aproximarDosAneis();
        return;
      }
      ver = 'orbita';
    }
    if (id === 'sun') {
      if (ver === 'corpo') this.aproximarDoSol();
      else this.focarNoSistema();
      return;
    }
    // A LUA e as luas da F3 vão direto ao degrau delas (D7): escolher
    // uma lua é vê-la com o pai em quadro — não existe "órbita de lua
    // em torno do Sol", e `?foco=fobos&ver=orbita` cai aqui também
    // (documentado: para uma lua os dois valores de ?ver= dão o mesmo
    // degrau).
    if (LUAS_DO_SISTEMA.some((l) => l.id === id)) {
      this.focarNaLua(id);
      return;
    }
    // O GESTO DA DESCIDA (D7): clicar no MESMO corpo já focado em
    // órbita desce um degrau — é o gesto irmão do botão "aproximar".
    //
    // ELE SUBIU PARA CIMA DO DESVIO DOS ANÕES (item 92, 25/08), e a
    // ordem ERA o defeito: os oito heliocêntricos sem ponto saíam por
    // `focarNoAnao` duas linhas antes de qualquer um dos dois caminhos
    // de descida ser consultado, então a classe inteira ficava PRESA no
    // degrau de órbita — o `?ver=corpo` do link era engolido em silêncio
    // e o duplo clique no anão já focado só refazia a órbita. Medido
    // nos oito: `?foco=X&ver=corpo&d=6` devolvia `degrau: 'orbita'` e um
    // globo de 0,00003 a 0,0005 px de diâmetro (Éris a 93,5 UA com a
    // câmera a 520 UA — seis raios da ÓRBITA, não do corpo). Marte, o
    // controle, já descia. O degrau existia e funcionava: o botão
    // "⊕ Aproximar" punha os mesmos oito em quadro com 61 a 399 px.
    if (
      ver === 'orbita' &&
      id === this.focoCorpoId &&
      this.ver === 'orbita' &&
      this.escada.podeAproximar
    ) {
      this.aproximarDoCorpo();
      return;
    }
    if (HELIO_SEM_PONTO.some((a) => a.id === id)) {
      this.focarNoAnao(id, ver);
      return;
    }
    const i = CORPOS_DO_SISTEMA.findIndex((c) => c.id === id);
    if (i < 0 || !this.planetas) return;
    if (ver === 'corpo') {
      // `?foco=marte&ver=corpo` — o degrau reproduzido por URL. O TRIO
      // INTEIRO, como no ramo dos anões: com `focoEstrela` velho (vindo de
      // um lugar do céu) `aproximarDoCorpo` descia à estrela ou ao buraco
      // em vez do planeta, e o cartão deixava a câmera no lugar anterior
      this.focoCorpoId = id;
      this.focoEstrela = false;
      this.focoSonda = null;
      this.ver = 'orbita';
      if (this.escada.podeAproximar) {
        this.aproximarDoCorpo();
        return;
      }
      // corpo ainda sem mesh resolvido: o degrau pedido não existe —
      // cai na órbita (o degrau que existe), sem fingir o que não há
    }
    const p = this.planetas.posicoes;
    const pos = new THREE.Vector3(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]);
    if (pos.lengthSq() === 0) return;
    this.atlas.focar(pos, pos.length(), pos, {
      rampa: this.rampaDaEscada(),
      // o PISO do zoom se mede no corpo, não na órbita dele (item 73)
      ...this.soloDe(id),
    });
    this.enquadrarAgora();
    // o selo lê o ΔEV DESTE corpo enquanto ele estiver em foco (D2)
    this.focoCorpoId = id;
    this.focoEstrela = false;
    this.focoSonda = null;
    this.ver = 'orbita';
    this.emitirEscada();
    this.teletransportou();
  }

  /**
   * O POLO NORTE do corpo, no frame da CENA, no instante pedido — o
   * `up` dos degraus "corpo" e "lua" (Onda 7).
   *
   * O dado já existia pronto e puro: `baseCorpoEquatorial` avalia o
   * modelo IAU/WGCCRE do kernel `pck00011` e devolve o polo em
   * EQUATORIAL J2000, que É o frame da cena — é a mesma função que
   * orienta a malha da Terra (`orientacaoDoCorpoNaCena`). Nenhuma tabela
   * nova, nenhuma conversão nova: se a câmera e a malha discordassem, o
   * globo apareceria torto contra o próprio eixo desenhado.
   *
   * Corpo sem registro IAU devolve `null` e o chamador fica com a
   * eclíptica — que é o que o Atlas sempre fez.
   */
  /** o solo da câmera deste corpo — ver `soloDoCorpo` */
  private soloDe(id: string): SoloDoAlvo {
    return soloDoCorpo(id, this.solRaioPc);
  }

  /**
   * A ALTURA (pc) SOBRE O QUE ESTÁ MAIS PERTO: o Sol, um mundo, ou o alvo do
   * Atlas de onde o voo partiu (estrela, sonda, cometa) — este no lugar em que
   * estava, porque fora do Atlas ninguém o acompanha. Das luas só entram as do
   * planeta mais perto: é a escala do voo livre, lida a cada quadro.
   */
  alturaSobreOMundo(posicao: THREE.Vector3): number {
    let menor = Math.abs(posicao.length() - this.solRaioPc);
    const medir = (id: string): number => {
      const raio = this.raioFisicoDe(id);
      const centro = raio === null ? null : this.centroDoCorpo(id);
      const altura = centro ? Math.abs(centro.distanceTo(posicao) - raio!) : Infinity;
      menor = Math.min(menor, altura);
      return altura;
    };
    if (posicao.length() < LIMIAR_SISTEMA_SOLAR_PC) {
      let planeta = { id: '', altura: Infinity };
      for (const { id } of CORPOS_DO_SISTEMA) {
        if (id === 'sun') continue;
        const altura = medir(id);
        if (altura < planeta.altura) planeta = { id, altura };
      }
      for (const lua of LUAS_DO_SISTEMA) if (lua.pai === planeta.id) medir(lua.id);
    }
    if (this.focoCorpoId && this.raioFisicoDe(this.focoCorpoId) !== null) return menor;
    return Math.min(menor, this.atlas.alturaSobreOAlvo(posicao));
  }

  /**
   * O RAIO FÍSICO de um corpo do sistema, em pc — o `a` de `BODY_AXES`
   * (o piso do zoom mede o MÁXIMO real, `soloDe`). `null` para quem não tem.
   *
   * PÚBLICA desde 31/08 por um SEGUNDO leitor: o pintor da beta 3D
   * (`world/rotulos3d.ts`, item 109) adianta o nome sobre a casca do
   * corpo e precisa exatamente desta régua — o raio do globo que
   * escreve profundidade. Uma fonte só; nenhum raio novo nasce lá.
   *
   * FONTE ÚNICA: `BODY_AXES` do kernel `pck00011`, lida pela MESMA
   * função que dá raio às malhas. `raiosDoRochosoPc` é literalmente
   * `BODY_AXES[id]` convertido — o nome é do módulo em que ela nasceu,
   * não uma restrição de classe, e usar a irmã de gigante daria o mesmo
   * número por um segundo caminho. O SOL não está na tabela: ele é o
   * `solRaioPc` que o palco entregou, a mesma fonte única que o degrau
   * do corpo dele usa.
   */
  raioFisicoDe(id: string): number | null {
    if (id === 'sun') return this.solRaioPc;
    return BODY_AXES[id] ? raiosDoRochosoPc(id).a : null;
  }

  private poloDoCorpo(id: string, jd = this.maquinaDoTempo.jdVivo): THREE.Vector3 | null {
    const o = IAU_ORIENTATIONS[id];
    if (!o) return null;
    const p = baseCorpoEquatorial(o, jd).polo;
    return POLO_DO_CORPO.set(p[0], p[1], p[2]);
  }

  /**
   * O DEGRAU "CORPO" (F2b/D7; generalizado na F3): o corpo EM FOCO
   * enquadrado com o raio FÍSICO dele (BODY_AXES, via o mesh resolvido
   * — nenhum literal de raio nasce aqui). O centro é o da MESMA cadeia
   * de efeméride/retrato da camada — uma fonte só.
   */
  aproximarDoCorpo() {
    if (this.phase !== 'atlas') return;
    // o lugar com degrau de perto vem ANTES do buraco: S2 mora no centro
    if (this.focoEstrela && this.lugarDePerto()) {
      this.aproximarDoLugar();
      return;
    }
    if (this.focoNoCentro) {
      this.aproximarDoBuraco();
      return;
    }
    if (this.focoEstrela) {
      this.aproximarDaEstrela();
      return;
    }
    if (this.pequeno?.tipo === 'cometa') {
      this.aproximarDoCometa(this.pequeno.id);
      return;
    }
    const id = this.focoCorpoId ?? 'earth';
    // só corpos com mesh resolvido descem: a Terra, os planetas da F3
    // e os gigantes da F4 (a lista viva dos construídos)
    const ehGigante = this.gigantes.some((g) => g.corpo.planeta && g.corpo.id === id);
    const ehRochoso = this.rochosos.some((r) => r.corpo.id === id);
    const ehPlanetaResolvido =
      id === 'earth' ||
      this.rochosos.some((r) => r.corpo.planeta && r.corpo.id === id) ||
      ehGigante ||
      (ehRochoso && HELIO_SEM_PONTO.some((a) => a.id === id));
    if (!ehPlanetaResolvido) return;
    // o centro sai da MESMA cadeia do mesh (efeméride viva, retrato sem
    // ela) — calculado aqui e não lido do estado do tick, porque o boot
    // por `?ver=corpo` chega ANTES do primeiro tick (estado ainda NaN)
    const jd = this.maquinaDoTempo.jdVivo;
    const p =
      id === 'earth'
        ? posicaoDaTerraUA(jd, this.maquinaDoTempo.efemeride)
        : ehGigante
          ? posicaoDoGiganteUA(id, jd, this.maquinaDoTempo.efemeride)
          : posicaoDoRochosoUA(id, jd, this.maquinaDoTempo.efemeride);
    if (!p) return;
    const eq = eclipticaParaEquatorial([p.x, p.y, p.z]);
    const centro = new THREE.Vector3(
      eq[0] * AU_PARA_PC,
      eq[1] * AU_PARA_PC,
      eq[2] * AU_PARA_PC
    );
    const raioPc =
      id === 'earth'
        ? RAIO_EQ_TERRA_PC
        : ehGigante
          ? raiosDoGigantePc(id).a
          : raiosDoRochosoPc(id).a;
    // de perto, o retrato: planeta + anéis quando o anel é disco
    const quadro = quadroDePerto(id, raioPc);
    this.atlas.focar(centro, quadro.raio, centro, {
      regua: quadro.regua,
      rampa: this.rampaDaEscada(),
      // o eixo do PLANETA no alto da tela, não o da eclíptica (Onda 7)
      polo: this.poloDoCorpo(id),
      // chega com a luz de lado, e corpo com anel pela face que o Sol
      // ilumina; o anel mora no equador, então o polo dele é o do corpo
      chegada: { anel: id in ANEIS_CITADOS ? this.poloDoCorpo(id) : null },
      ...this.soloDe(id),
    });
    this.enquadrarAgora();
    this.focoCorpoId = id;
    this.focoEstrela = false;
    this.focoSonda = null;
    this.ver = 'corpo';
    // O NOME SAI DA TABELA ÚNICA (item 92): esta linha lia só os DEZ
    // corpos da camada, então descer ao globo de um anão ou de um
    // asteroide publicava `null` — a linha de contexto perdia o "Ⓘ
    // ÉRIS" no exato gesto em que Éris entra em quadro (medido:
    // "⧉ CAMADAS Ⓘ ÉRIS ▶ VER O FILME" na órbita virava "⧉ CAMADAS ▶
    // VER O FILME" no corpo; em Marte o nome sobrevive). Sem esta
    // troca o conserto do `?ver=corpo` acima ENTREGARIA o globo com a
    // legenda apagada.
    this.emitirEscada();
    this.teletransportou();
  }

  /**
   * A VISTA DOS ANÉIS (16/11/2026; `ver=aneis`): o planeta em foco visto
   * de dentro da camada de gelo — um ponto do anel A, chegada a 1,5 km
   * pela face acesa (`world/pontoDoAnel.ts`). O anel não é um lugar à
   * parte, é o planeta: o foco continua sendo ele, e o que muda é a vista,
   * como no degrau "corpo". A longitude é escolhida A CADA ENTRADA, pelo
   * Sol de agora; o relógio a recompõe (`enquadreVivo`).
   */
  private aproximarDosAneis() {
    if (this.phase !== 'atlas') return;
    this.escolhaDoAnel = null;
    const pose = this.poseDosAneis(this.maquinaDoTempo.jdVivo);
    if (!pose) return;
    this.atlas.focar(pose.alvo, pose.raio, pose.eixoDe, {
      rampa: this.rampaDaEscada(),
      polo: pose.polo,
      pisoRaio: pose.pisoRaio,
    });
    this.enquadrarAgora();
    this.focoCorpoId = PLANETA_DO_PONTO_DO_ANEL;
    this.focoEstrela = false;
    this.focoSonda = null;
    this.ver = 'aneis';
    this.emitirEscada();
    this.teletransportou();
  }

  /** a pose da vista dos anéis no instante `jd`, no Saturno da cadeia do mesh */
  private poseDosAneis(jd: number) {
    const p = posicaoDoGiganteUA(PLANETA_DO_PONTO_DO_ANEL, jd, this.maquinaDoTempo.efemeride);
    if (!p) return null;
    const centro = paraPc(p);
    const saltos = this.maquinaDoTempo.saltos;
    if (!this.escolhaDoAnel || saltos !== this.saltosDaEscolha) {
      this.escolhaDoAnel = escolherPontoDoAnel(centro, jd);
      this.saltosDaEscolha = saltos;
    }
    return poseDoPontoDoAnel(centro, jd, this.escolhaDoAnel);
  }

  /**
   * O DEGRAU DE PERTO DE UM LUGAR DO CÉU (13/11/2026): o mesmo alvo, a
   * mesma vista e o mesmo polo da chegada, só a esfera menor — um dolly
   * puro, como o do Sol. O raio é o da linha da tabela (`raioDePertoPc`).
   */
  private aproximarDoLugar() {
    const l = this.lugarDePerto();
    // a estrela S do lugar (S2): ela no meio e o buraco ao fundo
    const estrela = l?.estrelaDePerto
      ? poseDePertoDaEstrelaS(l.estrelaDePerto, this.maquinaDoTempo.jdVivo, l.pisoRaio)
      : null;
    const pose = estrela ?? (l?.raioDePerto ? { ...l, raio: l.raioDePerto } : null);
    if (!pose) return;
    this.atlas.focar(pose.alvo, pose.raio, pose.eixoDe, {
      rampa: this.rampaDaEscada(),
      polo: pose.polo,
      ...soloDoLugar(pose),
    });
    this.enquadrarAgora();
    this.ver = 'corpo';
    this.emitirEscada();
    this.teletransportou();
  }

  /**
   * O DEGRAU DE PERTO DE UM COMETA (13/11/2026): a cabeça — o núcleo no
   * centro, a coma e o começo das caudas em quadro (`poseDoCometaDePerto`),
   * pela mesma direção da chegada. O relógio a recompõe (`enquadreVivo`).
   */
  private aproximarDoCometa(id: string) {
    const pose = this.poseDePertoDoCometa(id, this.maquinaDoTempo.jdVivo);
    if (!pose) return;
    this.atlas.focar(pose.alvo, pose.raio, pose.eixoDe, {
      rampa: this.rampaDaEscada(),
      polo: pose.polo,
      pisoRaio: pose.pisoRaio,
    });
    this.enquadrarAgora();
    this.ver = 'corpo';
    this.emitirEscada();
    this.teletransportou();
  }

  /** a pose de perto do cometa no instante `jd` (o raio do núcleo é o medido) */
  private poseDePertoDoCometa(id: string, jd: number) {
    const cometa = cometaPorId(id);
    return cometa ? poseDoCometaDePerto(id, jd, cometa.nucleo.km ? cometa.nucleo.km / 2 : null) : null;
  }

  /**
   * O DEGRAU "CORPO" DE UMA ESTRELA COM LUGAR (piloto de 12/11): a
   * estrela em foco enquadrada pelo raio FÍSICO (o equatorial), com a
   * mesma lente de todo enquadramento privilegiado — Betelgeuse enche o
   * quadro de muito mais longe que Proxima. A direção é a de repouso do
   * foco da estrela (o lado do Sol, com o pino de fase): é a vista "de
   * casa", e em Vega é quase o polo, como da Terra. Estrela com gás é
   * enquadrada com o piso do gás (`raioDoPisoDoGas`) rente à borda. Estrela sem corpo
   * (fora do piloto, ou `?estrelaslugar=0`): no-op, o degrau não existe.
   */
  private aproximarDaEstrela() {
    const p = this.pilotoEmFoco();
    if (!p) return;
    const raio = raioDaEstrelaPc(p.dados);
    // o assunto é a estrela COM o gás dela (19/11): o piso do instrumento, onde o
    // gás já é preto, fica RENTE à borda do quadro — a margem de sempre é a do
    // corpo, e pô-la também no gás deixava Rigel pequena no meio do preto; a
    // régua do `?d=` e o piso do zoom seguem no corpo
    const quadro = raio * Math.max(1, raioDoPisoDoGas(p.dados) / MARGEM_DE_ENQUADRAMENTO);
    this.atlas.focar(p.pos, quadro, p.pos, {
      rampa: this.rampaDaEscada(),
      pisoRaio: raio,
      luneta: true,
      pouso: raio,
      ...(quadro > raio ? { regua: raio } : {}),
    });
    this.enquadrarAgora();
    this.focoCorpoId = null;
    this.ver = 'corpo';
    this.emitirEscada();
    this.teletransportou();
  }

  /**
   * O DEGRAU "CORPO" DO SOL — o último corpo da casa a ganhar escada, e
   * o que o dono reclama desde a primeira mensagem ("não vi o Sol
   * procedural"): o Atlas o desviava para o teto do zoom, onde o Sol
   * não tem corpo desenhado (o portão de 4 px desarma muitas UA antes)
   * nem clarão de estrela (só começa em 0,02 pc), e o que sobrava era
   * um ponto sem teto que o bloom espalhava.
   *
   * O CENTRO é a ORIGEM — o Sol não tem efeméride que o mova, ele É o
   * centro do frame heliocêntrico —, e o RAIO é `this.solRaioPc`, a
   * fonte única do tamanho do Sol depois da construção (a MESMA que o
   * palco e o portão de 4 px leem). Nenhum literal de distância nasce
   * aqui: a lente é que decide, pelo `d = r·1,2/sen(θ/2)` de todo
   * enquadramento privilegiado. O número que sai é **3,77 raios
   * solares — 2,63 milhões de km** sob a lente de 58° (item 86; eram
   * 6,40 raios a 35°), e ele é conferível: é a mesma conta que põe o
   * TETO do zoom a 133,68 UA. Não foi ajustado à mão, e vizinha de
   * perto o lugar de onde o FILME já filma o Sol (5,74 raios solares,
   * 4,00 milhões de km), que é a prova medida de que a composição
   * aguenta esta distância.
   *
   * A DIREÇÃO é a MESMA da abertura (`casaViva`), e é decisão: descer
   * de casa ao Sol vira um DOLLY PURO — a rampa entre degraus só mexe
   * na distância, e o visitante não é girado enquanto atravessa quatro
   * ordens de grandeza.
   *
   * SEM `polo:`, e isto é honestidade e não esquecimento: a lei da
   * Onda 7 é "polo do CORPO nos degraus corpo e lua" PORQUE ali o polo
   * da câmera é o mesmo do modelo IAU que orienta a MALHA. A malha do
   * Sol é a do corpo procedural transplantado — gira no Y da cena com
   * a inclinação de 7,25° em Z (`stellarBody.ts`), não pelo
   * `IAU_ORIENTATIONS.sun` —, então pedir o polo IAU aqui alinharia a
   * câmera a um eixo que o Sol desenhado não tem. Fica a eclíptica, que
   * é o alto de tela do degrau de onde se veio.
   */
  private aproximarDoSol() {
    if (this.phase !== 'atlas') return;
    this.atlas.focar(
      ORIGEM,
      this.solRaioPc,
      this.casaViva()?.eixo ?? orbitaMaisExterna().posicao,
      { rampa: this.rampaDaEscada(), pouso: this.solRaioPc, luneta: true }
    );
    this.enquadrarAgora();
    this.focoCorpoId = 'sun';
    this.focoEstrela = false;
    this.focoSonda = null;
    this.ver = 'corpo';
    this.emitirEscada();
    this.teletransportou();
  }

  /**
   * O DEGRAU "LUA" (F2b/D7; genérico desde a F3): a lua com o PAI em
   * quadro — `PARENT_FRAMING_BIAS` ganha aqui o consumidor prometido
   * desde a Onda 5 (a direção é a MISTURA de `direcaoDaLua`, lerp entre
   * direções, nunca fator de distância). Sem efeméride não há posição
   * de lua (não há luas no retrato): busca a fonte e reaplica o
   * enquadramento quando ela chegar (`reenquadrarAposEfemeride`).
   */
  focarNaLua(id: string = 'moon') {
    if (this.phase !== 'atlas') return;
    const entrada = LUAS_DO_SISTEMA.find((l) => l.id === id);
    if (!entrada) return;
    this.focoCorpoId = id;
    this.focoEstrela = false;
    this.focoSonda = null;
    this.ver = 'corpo';
    this.emitirEscada();
    if (!this.maquinaDoTempo.efemeride) {
      // a ficha já anuncia a lua; o enquadramento chega com a fonte
      // (`reenquadrarAposEfemeride`) — nenhuma posição inventada antes
      this.maquinaDoTempo.garantirEfemerides();
      return;
    }
    // centros pela MESMA cadeia dos meshes, calculados na hora (o boot
    // por URL chega antes do primeiro tick — ver aproximarDoCorpo)
    const jd = this.maquinaDoTempo.jdVivo;
    const lua = paraPc(this.maquinaDoTempo.efemeride.posicaoHeliocentrica(id, jd));
    const pai = paraPc(this.maquinaDoTempo.efemeride.posicaoHeliocentrica(entrada.pai, jd));
    // o raio físico é o de BODY_AXES (a fonte única — a Lua dela é a
    // exceção declarada; RAIO_LUA_PC deriva dela bit a bit)
    const raioPc = id === 'moon' ? RAIO_LUA_PC : raiosDoRochosoPc(id).a;
    this.atlas.focar(lua, raioPc, lua, {
      rampa: this.rampaDaEscada(),
      pai,
      ...this.soloDe(id),
      // O POLO É O DA LUA EM QUADRO, e não o da nossa Lua (item 88). O
      // literal era o terceiro e último da herança da Onda 7, de quando
      // a Terra e a Lua eram os únicos corpos com malha: as 21 luas
      // saíam enquadradas com o eixo da Lua no alto da tela — medido
      // em navegador, Titã, Caronte e Io devolviam o MESMO `camera.up`
      // (−0,006780, −0,373991, 0,927408, que é o polo lunar do
      // instante). A fonte é a de sempre, `IAU_ORIENTATIONS`, e as 21
      // têm registro lá — a mesma que orienta a MALHA de cada uma, que
      // é o que faz a lei da Onda 7 valer (câmera e globo lendo o mesmo
      // eixo).
      polo: this.poloDoCorpo(id),
    });
    this.enquadrarAgora();
    this.teletransportou();
  }

  /**
   * O QUADRO EM QUE `?foco=lua` NASCE, com o `?d=` e o `?cam=` do endereço, por um
   * rig de rascunho: a carga adiantada (`Director.adiantarALua`) o pede antes de
   * haver Atlas. O que `focarNaLua` fará, sem a reserva da ficha, que só o DOM sabe.
   */
  quadroDaLuaPeloLink(
    fonte: MotorEfemerides, jdTdb: number, camera: THREE.PerspectiveCamera, raios: number, cam: PoseDoLink | null
  ): QuadroPorVir {
    const lua = paraPc(fonte.posicaoHeliocentrica('moon', jdTdb));
    const rig = new AtlasRig();
    rig.focar(lua, RAIO_LUA_PC, lua, {
      pai: paraPc(fonte.posicaoHeliocentrica('earth', jdTdb)),
      ...this.soloDe('moon'),
      polo: this.poloDoCorpo('moon', jdTdb),
    });
    const rascunho = camera.clone();
    // o rig só sabe o teto do zoom, que grampeia o `?d=`, depois de enquadrar uma vez
    rig.apply(rascunho, escalaDaUi(), larguraDeCss());
    if (raios > 0 && Number.isFinite(raios)) rig.pinarDistancia(raios * RAIO_LUA_PC);
    if (cam) rig.aplicarPoseDoLink(cam);
    rig.apply(rascunho, escalaDaUi(), larguraDeCss());
    return {
      jdTdb,
      camPosPc: rascunho.position,
      direcaoDaCamera: rascunho.getWorldDirection(new THREE.Vector3()),
      fovDeg: rascunho.fov,
      meioConeDaTelaRad: meioConeDaTela(rascunho.fov, rascunho.aspect),
    };
  }

  /**
   * A RECEITA DO ENQUADRAMENTO VIVO no instante pedido — alvo, raio,
   * eixo, pai e polo do degrau em que a escada está AGORA (Onda 7).
   *
   * Ela existe para o RELIGADOR do relógio (`recomporAlvo`) e cita as
   * mesmas cadeias dos métodos de foco, uma a uma; `null` quer dizer
   * "nada a recompor": a estrela não anda com o relógio (o catálogo é
   * fixo), e sem efeméride a Lua não tem posição para dar.
   *
   * A POSIÇÃO DE ÓRBITA SAI DA EFEMÉRIDE e não de `planetas.posicoes`,
   * ao contrário do gesto de clique. Não é uma segunda fonte: é a MESMA
   * (`posicaoHeliocentrica` + `eclipticaParaEquatorial × AU_PARA_PC`, a
   * cadeia que a camada usa em `escreverInstante`), lida uma etapa
   * antes. A camada é escrita DEPOIS da câmera dentro do mesmo tick, e
   * ler o atributo dela aqui daria a posição do quadro ANTERIOR — um
   * quadro de atraso que a 116 dias/s são 1,9 dias de céu, 4,8 milhões
   * de km de Terra contra um enquadramento de 25 mil km. O quadro de
   * atraso sozinho já tirava o alvo de quadro.
   */
  private enquadreVivo(): {
    alvo: THREE.Vector3;
    raio: number;
    eixoDe: THREE.Vector3;
    pai: THREE.Vector3 | null;
    polo: THREE.Vector3 | null;
  } | null {
    const jd = this.maquinaDoTempo.jdVivo;
    const { degrau } = this.escada;
    if (degrau === 'estrela') {
      // a estrela S de perto anda com o relógio; as outras não andam
      const s = this.poseDaEstrelaDePerto(jd);
      return s ? { alvo: s.alvo, raio: s.raio, eixoDe: s.eixoDe, pai: null, polo: s.polo } : null;
    }
    // A SONDA ANDA COM O RELÓGIO: a mesma pose da chegada, no instante
    // vivo — fora da tabela (antes do lançamento) não há o que recompor
    if (degrau === 'aneis') {
      const pose = this.poseDosAneis(jd);
      return pose ? { alvo: pose.alvo, raio: pose.raio, eixoDe: pose.eixoDe, pai: null, polo: pose.polo } : null;
    }
    if (degrau === 'sonda' || degrau === 'cometa' || degrau === 'exoplaneta') {
      const pose = !this.pequeno
        ? null
        : degrau === 'cometa' && this.ver === 'corpo'
          ? this.poseDePertoDoCometa(this.pequeno.id, jd)
          : (this.objetoPequeno(this.pequeno.id)?.pose(jd) ?? null);
      return pose ? { alvo: pose.alvo, raio: pose.raio, eixoDe: pose.eixoDe, pai: null, polo: pose.polo } : null;
    }
    if (degrau === 'lua') {
      if (!this.maquinaDoTempo.efemeride) return null;
      // A LUA EM FOCO, e não a Lua: o mesmo literal da Onda 7 do ramo
      // abaixo, na família das 21 — `?foco=io&ver=corpo` anunciava Io e
      // punha a LUA em quadro (medido: 0,985 UA e 1.737,4 km, contra os
      // 5,2 UA e 1.821,5 km de Io). O degrau só é `lua` quando o foco É
      // uma lua (ver o getter `escada`), então o `find` sempre acha.
      const entrada = LUAS_DO_SISTEMA.find((l) => l.id === this.focoCorpoId);
      if (!entrada) return null;
      const lua = paraPc(this.maquinaDoTempo.efemeride.posicaoHeliocentrica(entrada.id, jd));
      // o raio é o de BODY_AXES, a MESMA fonte de `focarNaLua` (a Lua é
      // a exceção declarada: `RAIO_LUA_PC` deriva dela bit a bit)
      const raio = entrada.id === 'moon' ? RAIO_LUA_PC : raiosDoRochosoPc(entrada.id).a;
      // A MISTURA DO PAI É DO PRESET, e o religador não a inventa: ele
      // pergunta ao RIG se ela está de pé (item 73, 22/08). Uma lua
      // SELECIONADA com um clique nasce sem pai — a pose é a do
      // visitante, não a que `direcaoDaLua` calcularia —, e devolver o
      // pai aqui recolocaria no primeiro tique do relógio o
      // enquadramento que o gesto não pediu. Com o preset (duplo
      // clique, busca, `?foco=lua`) o rig TEM pai e nada muda.
      const comPai = this.atlas.temPai;
      return {
        alvo: lua,
        raio,
        eixoDe: lua,
        pai: comPai
          ? paraPc(this.maquinaDoTempo.efemeride.posicaoHeliocentrica(entrada.pai, jd))
          : null,
        // O POLO É O DA LUA EM QUADRO (item 88), e este lado tinha de
        // cair no MESMO commit do gesto: consertar só um giraria a
        // câmera no primeiro tique do relógio, que é o defeito ao
        // contrário. Sem pai não há polo — uma lua SELECIONADA com um
        // clique nasce na pose do visitante, e o rig ficou na eclíptica
        // (ver `selecionar`); devolver polo aqui torceria no primeiro
        // tique o horizonte que o gesto não pediu.
        polo: comPai ? this.poloDoCorpo(entrada.id)?.clone() ?? null : null,
      };
    }
    if (degrau === 'corpo') {
      const id = this.focoCorpoId ?? LUAS_DO_SISTEMA[0].pai;
      // O SOL NÃO ANDA: ele É a origem do frame heliocêntrico, e o
      // religador tem de dizer isso em vez de cair no ramo abaixo — que
      // só conhece os corpos com efeméride e malha, e devolveria "nada a
      // recompor" para o único corpo cujo eixo de vista muda com o
      // relógio. O eixo segue o da casa pelo mesmo motivo do
      // enquadramento: uma direção só para os dois degraus.
      if (id === 'sun') {
        return {
          alvo: ORIGEM.clone(),
          raio: this.solRaioPc,
          eixoDe: this.casaViva()?.eixo ?? orbitaMaisExterna().posicao,
          pai: null,
          polo: null,
        };
      }
      // O CORPO É O QUE ESTÁ EM FOCO, e não a Terra: esta linha nasceu na
      // Onda 7, quando a Terra era o ÚNICO corpo com malha, e ficou
      // literal enquanto a F3 e a F4 traziam os outros nove. O `id` já
      // era lido aqui — mas só para o polo —, então o religador do
      // relógio teleportava para a TERRA todo enquadramento de corpo que
      // não fosse dela: `?foco=jupiter&ver=corpo` anunciava Júpiter e
      // punha a Terra em quadro no primeiro tique de céu, e o botão
      // "aproximar" de qualquer planeta fazia o mesmo assim que o
      // relógio andava. As duas contas são as MESMAS de
      // `aproximarDoCorpo`, lidas das funções que já as guardam num
      // lugar só — e na Terra o resultado é bit a bit o de antes.
      const centro = this.centroDoCorpo(id);
      const raio = this.raioDeCorpoResolvido(id);
      // corpo sem malha construída não tem degrau `corpo` para recompor:
      // "nada a recompor" é a resposta honesta (a de antes era mover a
      // câmera para outro mundo)
      if (!centro || raio === null) return null;
      return {
        alvo: centro,
        // a MESMA esfera de `aproximarDoCorpo` (o anel que é disco entra)
        raio: quadroDePerto(id, raio).raio,
        eixoDe: centro,
        pai: null,
        polo: this.poloDoCorpo(id)?.clone() ?? null,
      };
    }
    if (degrau === 'orbita') {
      const id = this.focoCorpoId;
      if (!id) return null;
      const pos = this.maquinaDoTempo.efemeride
        ? paraPc(this.maquinaDoTempo.efemeride.posicaoHeliocentrica(id, jd))
        : this.posicaoDesenhada(id);
      if (!pos || pos.lengthSq() === 0) return null;
      // o ALVO é o corpo (item 73) — a mesma troca de `focarNoCorpo`, e
      // as duas têm de andar juntas ou o religador do relógio puxaria a
      // câmera de volta para o Sol no primeiro tique
      return { alvo: pos, raio: pos.length(), eixoDe: pos, pai: null, polo: null };
    }
    // o degrau `céu` não tem alvo vivo: o raio é a distância do próprio
    // observador, e o religador do relógio puxaria a câmera para casa se
    // caísse no ramo do sistema logo abaixo
    if (degrau === 'ceu') return null;
    // sistema: a esfera é centrada no Sol e o raio é a BORDA DO SISTEMA
    // INTERNO viva (item 61) — a MESMA conta de `focarNoSistema`, e
    // literalmente a mesma função (`casaViva`): era este trecho
    // redigitado, e duas cópias da conta divergiriam sem ninguém ver —
    // a câmera religada iria para um lugar e o gesto para outro
    const casa = this.casaViva();
    if (!casa || casa.raio === 0) return null;
    return { alvo: ORIGEM, raio: casa.raio, eixoDe: casa.eixo, pai: null, polo: null };
  }

  /** a posição DESENHADA de um corpo (o retrato, quando não há fonte) */
  private posicaoDesenhada(id: string): THREE.Vector3 | null {
    const i = CORPOS_DO_SISTEMA.findIndex((c) => c.id === id);
    if (i < 0 || !this.planetas) return null;
    const p = this.planetas.posicoes;
    return new THREE.Vector3(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]);
  }

  /**
   * O RELIGADOR DO RELÓGIO (Onda 7): o enquadramento segue o corpo
   * enquanto o tempo anda. Chamado do tick, e SÓ quando o instante do
   * céu mudou de fato — com o relógio parado (o estado de nascimento e
   * o de toda captura) ele nem é consultado.
   *
   * POR QUE NÃO HÁ TETO DE FREQUÊNCIA EM MILISSEGUNDOS, que era o
   * primeiro reflexo: a 116 dias de céu por segundo, um teto de 10 Hz
   * deixaria 11,6 dias entre correções — 29 milhões de km de Terra
   * contra um enquadramento de 25 mil km, 1.100× o quadro. O alvo
   * sairia de vista ENTRE as correções. O limite honesto é o do
   * instante: uma recomposição por mudança de `jd`, ou seja no máximo
   * uma por quadro, e zero quando o relógio está parado.
   *
   * Ele NÃO passa por `focar` nem por `teletransportou`: aquilo é
   * gesto (zera o arrasto do visitante, derruba a LUT do raymarch,
   * reinicia a contagem de estabilidade da captura) e isto é correção
   * do mesmo enquadramento, sessenta vezes por segundo.
   */
  recomporAlvo() {
    const { saltos, jdVivo } = this.maquinaDoTempo;
    const chegar = saltos !== this.saltosDaChegada;
    this.saltosDaChegada = saltos;
    this.anotarAPartida();
    if (this.atlas.deixandoUmMundo) {
      for (const { alvo, peso } of this.deixados) {
        const antes = this.posicaoNoInstante(alvo, this.jdDoAlvo);
        const agora = this.posicaoNoInstante(alvo, jdVivo);
        if (antes && agora) this.atlas.levarAPartida(agora.sub(antes).multiplyScalar(peso));
      }
    }
    this.jdDoAlvo = jdVivo;
    const e = this.enquadreVivo();
    if (!e) return;
    this.atlas.recompor(e.alvo, e.raio, e.eixoDe, {
      pai: e.pai,
      polo: e.polo,
      chegar,
      rampa: this.rampaDaEscada(),
      segurar: e.pai !== null && this.voltaDaLuaS() < VOLTA_CURTA_S,
    });
  }

  /**
   * Em quantos segundos de relógio a lua em foco dá a volta no pai, na taxa de
   * agora. É a volta MÉDIA: na órbita oval de Febe a do instante varia quase ao
   * dobro, e a câmera se prenderia e soltaria a cada volta. A Lua não tem
   * elementos, e a órbita dela é redonda o bastante para a do instante.
   */
  private voltaDaLuaS(): number {
    const { efemeride, jdVivo, taxaViva } = this.maquinaDoTempo;
    if (!efemeride || !this.focoCorpoId) return Infinity;
    const media = elementosDe(this.focoCorpoId)?.nDegPerDay;
    if (media) return (360 * 86400) / (media * taxaViva);
    const r = efemeride.posicao(this.focoCorpoId, jdVivo);
    const v = efemeride.velocidade(this.focoCorpoId, jdVivo);
    const area = Math.hypot(r.y * v.z - r.z * v.y, r.z * v.x - r.x * v.z, r.x * v.y - r.y * v.x);
    return (2 * Math.PI * 86400 * (r.x * r.x + r.y * r.y + r.z * r.z)) / (area * taxaViva);
  }

  /**
   * DE QUEM A CÂMERA SAIU, se uma viagem começou desde o último quadro. Vem uma
   * vez por quadro, com o relógio andando ou parado: a viagem que sai com ele
   * parado pode vê-lo correr antes de chegar.
   */
  anotarAPartida() {
    const parte = this.atlas.lerPartida();
    if (parte !== null) {
      this.deixados = [
        ...this.deixados.map((d) => ({ alvo: d.alvo, peso: d.peso * (1 - parte) })),
        { alvo: this.alvoDoQuadro, peso: parte },
      ].filter((d) => d.peso > 0);
    }
    this.alvoDoQuadro = this.alvoAnunciado;
  }

  /** onde um alvo do sistema solar está num instante; `null` = não anda com o relógio */
  private posicaoNoInstante(alvo: AlvoEmFoco | null, jd: number): THREE.Vector3 | null {
    const ef = this.maquinaDoTempo.efemeride;
    if (!alvo || !ef || !Number.isFinite(jd)) return null;
    if (alvo.classe === 'corpo') {
      return alvo.id === 'sun' ? null : paraPc(ef.posicaoHeliocentrica(alvo.id, jd));
    }
    if (alvo.classe === 'lugar' || alvo.classe === 'estrela') return null;
    return this.objetoPequeno(alvo.id)?.pose(jd)?.alvo ?? null;
  }

  /** o mesmo alvo vivo, com a câmera parada no mundo em volta dele (`AtlasRig.recomporSemMover`) */
  recomporAlvoSemMover() {
    if (this.phase !== 'atlas') return;
    const e = this.enquadreVivo();
    if (!e) return;
    this.atlas.recomporSemMover(e.alvo, e.raio, e.eixoDe, { pai: e.pai, polo: e.polo });
  }

  /**
   * A SUBIDA da escada (D7): Esc e o botão "sistema". Esc sobe UM
   * degrau — lua → corpo do pai → órbita → sistema; estrela → sistema.
   * Devolve se algum degrau foi subido (o App decide se a tecla foi
   * consumida). A interação com diálogos está no App: diálogo aberto
   * come o Esc PRIMEIRO (o `dialogFocus` o trata com preventDefault no
   * contêiner), e só o Esc que sobrou chega aqui.
   *
   * O PRIMEIRO ESC DESFAZ O ZOOM (item 73, 22/08), e é o que faz a dica
   * do rodapé ("esc — voltar") continuar verdadeira depois que a roda
   * virou zoom contínuo: quem desceu da abertura até dois raios do Sol
   * está no degrau `sistema`, onde a escada não tem para onde subir —
   * sem esta linha o Esc não fazia NADA e o visitante ficava preso
   * junto ao corpo, com o único caminho de volta sendo rolar a roda
   * cinquenta vezes. Um Esc devolve o ENQUADRAMENTO do degrau em que se
   * está (`AtlasRig.desfazerOZoom`, a conta pura, bit a bit, ao fim de um
   * recuo); o Esc seguinte sobe a escada, como sempre.
   */
  subirDegrau(): boolean {
    if (this.phase !== 'atlas') return false;
    if (this.atlas.distanciaEstaPinada) {
      this.atlas.desfazerOZoom(this.rampaDaEscada());
      this.pinoDeBoot = null;
      this.camDoBoot = null;
      this.enquadrarAgora();
      this.teletransportou();
      return true;
    }
    const { degrau } = this.escada;
    if (degrau === 'sistema') return false;
    // do degrau `céu` o Esc pede a casa — sem isto quem entrasse no
    // Atlas a 26.911 pc não teria saída por teclado para o sistema
    if (degrau === 'ceu') {
      this.focarNoSistema();
      return true;
    }
    // dos anéis, sobe para o planeta de perto (o degrau "corpo" dele)
    if (degrau === 'aneis') {
      this.aproximarDoCorpo();
      return true;
    }
    if (degrau === 'lua') {
      // sobe para o CORPO do pai (o degrau imediatamente acima)
      const entrada = LUAS_DO_SISTEMA.find((l) => l.id === this.focoCorpoId);
      if (!entrada) return false;
      this.focoCorpoId = entrada.pai;
      this.aproximarDoCorpo();
      return true;
    }
    if (degrau === 'corpo') {
      this.focarNoCorpo(this.focoCorpoId!, 'orbita');
      return true;
    }
    // de um exoplaneta, sobe para o sistema dele (a anfitriã em foco)
    if (degrau === 'exoplaneta' && this.pequeno) {
      const achado = exoplanetaPorId(this.pequeno.id);
      const pos = achado ? this.posDaAnfitria(achado.sistema.estrela) : null;
      if (achado && pos) {
        this.irAte(pos.clone(), 0, achado.sistema.estrela);
        return true;
      }
    }
    // do corpo de uma estrela, sobe para o foco da estrela
    if (degrau === 'estrela' && this.ver === 'corpo' && this.estrelaFocada) {
      this.irAte(this.estrelaFocada.pos.clone(), 0, this.estrelaFocada.nome, this.estrelaFocada.lugar);
      return true;
    }
    // de perto num lugar do céu (ou no buraco a partir dele), sobe para a
    // vista do lugar — a mesma de `visitarLugar`
    if (degrau === 'estrela' && this.ver === 'corpo' && this.lugarFocado) {
      const l = this.lugarFocado;
      this.atlas.focar(l.alvo, l.raio, l.eixoDe, {
        rampa: this.rampaDaEscada(),
        polo: l.polo,
        ...soloDoLugar(l),
      });
      this.enquadrarAgora();
      this.ver = 'orbita';
      // do buraco, a barra volta ao nome do lugar
      this.emitirEscada();
      this.teletransportou();
      return true;
    }
    // da cabeça de um cometa, sobe para a vista da órbita dele
    if (degrau === 'cometa' && this.ver === 'corpo' && this.pequeno) {
      this.visitarSonda(this.pequeno.id);
      return true;
    }
    this.focarNoSistema();
    return true;
  }

  /** o planeta cujos ANÉIS são o destino (a vista dos anéis), ou `null` —
   *  o assado dos pedaços corre em fatias largas até a chegada */
  get anelDoDestino(): string | null {
    return this.escada.degrau === 'aneis' ? this.focoCorpoId : null;
  }

  /**
   * A DESCIDA MORREU COM A RODA (item 73, 22/08). `descerDegrau` era o
   * consumidor de runtime da roda e da pinça, e tinha dois defeitos que
   * eram do DESENHO, não da implementação: no degrau `sistema` ele ia
   * para o literal do pai da única lua construída — a Terra —, então a
   * roda "para dentro" na vista de abertura escolhia um corpo que o
   * visitante não pediu; e o `subirDegrau` saindo de `orbita` zera o
   * `focoCorpoId`, então a roda "para fora" desfazia a seleção. É a
   * queixa dele, palavra por palavra: "nem conseguimos mais selecionar
   * para onde vamos".
   *
   * Com a roda escrevendo DISTÂNCIA (`AtlasRig.pinarDistancia`) os dois
   * somem por construção — não há caminho da roda até o alvo. A descida
   * continua existindo como gesto, com os donos que sempre teve e nos
   * quais o visitante ESCOLHE o corpo: o botão "⊕ Aproximar" do cabeçalho
   * da ficha (`aproximarDoCorpo`), o clique no mesmo corpo já focado
   * (`focarNoCorpo`), a busca e o `?ver=corpo`. A SUBIDA fica inteira —
   * ela é o Esc, e Esc é preset, não gesto contínuo.
   */

  /**
   * REAPLICA o enquadramento do degrau vivo quando a efeméride chega
   * TARDE (ela sempre chega tarde: o fetch nasce na entrada do modo).
   * Na época o resultado é o mesmo bit a bit (A/B de `?jd=EPOCA`); com
   * `?jd=` de outra data é aqui que a abertura vira a posição do DIA e
   * que o `?foco=lua` do boot ganha finalmente uma Lua para enquadrar.
   */
  reenquadrarAposEfemeride() {
    if (this.phase !== 'atlas' || this.focoEstrela) return;
    const { degrau } = this.escada;
    // o degrau `céu` é a esfera do observador: ela não depende de
    // efeméride nenhuma, e reenquadrá-la seria mover a câmera sem gesto
    if (degrau === 'ceu') return;
    if (degrau === 'sistema') this.focarNoSistema();
    // a vista dos anéis mora no Saturno da efeméride: a mesma longitude, no
    // centro que o mesh passa a usar agora (correção, não gesto)
    else if (degrau === 'aneis') this.recomporAlvo();
    else if (degrau === 'lua') this.focarNaLua(this.focoCorpoId ?? 'moon');
    // o corpo do SOL tem método próprio (`aproximarDoCorpo` só conhece
    // os corpos com mesh de planeta e sairia sem fazer nada)
    else if (degrau === 'corpo') {
      if (this.focoCorpoId === 'sun') this.aproximarDoSol();
      else this.aproximarDoCorpo();
    }
    else if (this.focoCorpoId) {
      // órbita: reaplica SEM passar pelo gesto de descida (focarNoCorpo
      // no MESMO corpo desceria a escada — aqui é correção, não gesto).
      //
      // O `ver=corpo` DO LINK é a única exceção, e ela não é gesto: é o
      // degrau que o endereço PEDIU e que só agora tem posição para
      // existir (item 92 — ver `verDoBoot`). O campo se esvazia aqui,
      // valha ou não valha: ele é do boot, não do estado.
      const id = this.focoCorpoId;
      const doLink = this.verDoBoot;
      this.verDoBoot = null;
      this.focoCorpoId = null;
      this.focarNoCorpo(id, doLink?.id === id ? doLink.ver : 'orbita');
    }
    // o `?d=` do link sobrevive ao reenquadramento — ver `pinoDeBoot`
    if (this.pinoDeBoot !== null) this.pinarEmRaios(this.pinoDeBoot);
    // ...e o `?cam=` também, depois do pino (ver `aplicarCamDoLink`)
    if (this.camDoBoot) this.aplicarCamDoLink(this.camDoBoot);
  }

  /**
   * PINA A DISTÂNCIA em RAIOS do alvo — a porta `?d=` (item 73). O rig
   * trabalha em parsec porque é isso que a câmera consome; a URL fala
   * em raios porque é isso que sobrevive à troca de alvo e de tela, e a
   * conversão é a régua do enquadramento vivo (`raioDoAlvo`).
   *
   * O valor é GRAMPEADO pelo rig entre o piso e o teto do alvo, nunca
   * recusado: `?d=0.1` num planeta não vira erro, vira o topo das
   * nuvens — que é a leitura certa de "o mais perto que dá".
   */
  pinarEmRaios(raios: number | null) {
    if (this.phase !== 'atlas') return;
    this.pinoDeBoot = raios;
    if (raios === null || !Number.isFinite(raios) || raios <= 0) {
      this.atlas.pinarDistancia(null);
      this.enquadrarAgora();
      return;
    }
    this.atlas.pinarDistancia(raios * this.atlas.raioDoAlvo);
    this.enquadrarAgora();
  }

  /** o visitante mexeu na roda: o `?d=` do link deixa de mandar. */
  esquecerPinoDoLink() {
    this.pinoDeBoot = null;
    this.camDoBoot = null;
  }

  /**
   * A PORTA `?cam=` do boot: a pose do visitante sobre o foco e a
   * distância já feitos — por isso vem DEPOIS do `?d=` (ver
   * `AtlasRig.aplicarPoseDoLink`). Guardada para a efeméride que chega
   * tarde (`camDoBoot`).
   */
  aplicarCamDoLink(cam: PoseDoLink) {
    if (this.phase !== 'atlas') return;
    this.camDoBoot = cam;
    this.atlas.aplicarPoseDoLink(cam);
    this.enquadrarAgora();
  }

  /** o visitante girou ou inclinou: o `?cam=` do link deixa de mandar. */
  esquecerCamDoLink() {
    this.camDoBoot = null;
  }

  /**
   * A LONGITUDE DA VISTA DOS ANÉIS no instante vivo, em graus — o que a
   * porta `?anel=` escreve (com o `?jd=` do mesmo instante). `null` fora
   * da vista dos anéis.
   */
  get anelDoLink(): number | null {
    if (this.ver !== 'aneis' || !this.escolhaDoAnel) return null;
    return longitudeDoPontoDoAnel(this.escolhaDoAnel, this.maquinaDoTempo.jdVivo) * THREE.MathUtils.RAD2DEG;
  }

  /** a porta `?anel=` do boot: o ponto do anel na longitude do link, no instante vivo */
  aplicarAnelDoLink(graus: number) {
    if (this.phase !== 'atlas' || this.ver !== 'aneis' || !this.escolhaDoAnel) return;
    this.escolhaDoAnel = {
      ...this.escolhaDoAnel,
      lon: graus * THREE.MathUtils.DEG2RAD,
      jd: this.maquinaDoTempo.jdVivo,
    };
    this.recomporAlvo();
    this.enquadrarAgora();
  }

  /**
   * OS DEZ MAIS AS LUAS, para o índice da busca (F5; a Lua é F2b/P-E10).
   * O `rUA` dos dez sai do retrato e não do atributo vivo porque o
   * índice é construído UMA vez, na entrada no modo: ele é a NOTA da
   * lista ("4,2 UA · planeta"), e o que o Atlas enquadra de fato é a
   * órbita viva, lida na hora da escolha por `focarNoCorpo`.
   *
   * A LUA É OUTRA FONTE, dita por extenso: o retrato congelado NÃO TEM
   * luas (9 planetas — `RETRATO_2026`), então o `rUA` dela vem da
   * EFEMÉRIDE viva, e é a distância AO PAI (`posicao('moon')` é
   * geocêntrica por construção do motor) — a nota da lista fala
   * "384 mil km", nunca "0,0026 UA" (o degrau de unidade sub-UA da
   * regra da casa, emenda P-E10a). Sem efeméride carregada a Lua entra
   * SEM nota de distância (NaN — a paleta mostra só a classe): nome
   * honesto na lista, número só quando medido. O índice é reconstruído
   * quando a fonte chega (o App observa a fase da efeméride).
   */
  get corpos(): readonly CorpoBuscavel[] {
    const dez = CORPOS_DO_SISTEMA.map((c) => ({
      id: c.id,
      nome: c.nome,
      nomeEn: c.nomeEn,
      classe: c.classe,
      rUA: c.id === 'sun' ? 0 : RETRATO_2026[c.id as IdRetrato].rUA,
    }));
    const jd = this.maquinaDoTempo.jdVivo;
    const luas = LUAS_DO_SISTEMA.map((l) => {
      let rUA = Number.NaN;
      if (this.maquinaDoTempo.efemeride) {
        const p = this.maquinaDoTempo.efemeride.posicaoHeliocentrica(l.id, jd);
        const pai = this.maquinaDoTempo.efemeride.posicaoHeliocentrica(l.pai, jd);
        rUA = Math.hypot(p.x - pai.x, p.y - pai.y, p.z - pai.z);
      }
      return { id: l.id, nome: l.nome, nomeEn: l.nomeEn, classe: l.classe, rUA, pai: l.pai };
    });
    const anoes = HELIO_SEM_PONTO.map((a) => {
      let rUA = Number.NaN;
      if (this.maquinaDoTempo.efemeride) {
        const p = this.maquinaDoTempo.efemeride.posicaoHeliocentrica(a.id, jd);
        rUA = Math.hypot(p.x, p.y, p.z);
      }
      return { id: a.id, nome: a.nome, nomeEn: a.nomeEn, classe: a.classe, rUA };
    });
    // AS SONDAS (pilar 4): a distância ao Sol no instante vivo; antes
    // do lançamento, sem número
    const sondas = SONDAS.map((sonda) => {
      const e = estadoDaSonda(sonda.id, jd);
      return {
        id: sonda.id,
        nome: sonda.nome,
        classe: 'sonda',
        rUA: e ? Math.hypot(e[0], e[1], e[2]) : Number.NaN,
        apelidos: sonda.apelidos,
      };
    });
    // OS COMETAS (pilar 4): a distância ao Sol no instante vivo
    const cometas = COMETAS.map((c) => {
      const e = estadoDoCometa(c.id, jd);
      return {
        id: c.id,
        nome: c.nome,
        classe: c.classe,
        rUA: e ? Math.hypot(e[0], e[1], e[2]) : Number.NaN,
        apelidos: [c.designacao, ...c.apelidos],
      };
    });
    // OS EXOPLANETAS (12/11): a nota da lista é a distância do sistema
    const exoplanetas = SISTEMAS_PLANETARIOS.flatMap((sis) => {
      const d = this.meta?.named.find((n) => n.n === sis.estrela)?.d;
      return sis.planetas.map((pl) => ({
        id: pl.id,
        nome: pl.nome,
        classe: 'exoplaneta',
        rUA: d === undefined ? Number.NaN : d * UA_POR_PC,
        apelidos: pl.apelidos,
      }));
    });
    return [...dez, ...luas, ...anoes, ...sondas, ...cometas, ...exoplanetas];
  }

  /**
   * anão ou asteroide heliocêntrico: órbita em torno do Sol, depois o
   * globo — os DOIS degraus, como em qualquer planeta (é o contrato
   * escrito em `ANOES_DO_SISTEMA`: *"órbita em torno do Sol → aproximar
   * o globo"*).
   *
   * O `ver` CHEGA ATÉ AQUI desde o item 92: ele era o argumento que
   * `focarNoCorpo` deixava cair no desvio desta classe, e sem ele o
   * degrau de baixo não tinha porta de URL nenhuma. A cláusula é a
   * MESMA do ramo dos planetas, palavra por palavra — inclusive a
   * saída honesta quando a malha ainda não existe: o degrau pedido não
   * existe ainda, e a órbita é o degrau que existe.
   */
  private focarNoAnao(id: string, ver: VerDaEscada) {
    const entrada = HELIO_SEM_PONTO.find((a) => a.id === id);
    if (!entrada) return;
    this.focoCorpoId = id;
    this.focoEstrela = false;
    this.focoSonda = null;
    this.ver = 'orbita';
    this.emitirEscada();
    // A EFEMÉRIDE VEM ANTES DOS DOIS DEGRAUS, e nesta classe isso não é
    // detalhe: os oito estão FORA do `RETRATO_2026`, então sem a fonte
    // nem a órbita nem o globo têm posição — `aproximarDoCorpo` sairia
    // sem enquadrar nada e a câmera ficaria onde estava, sem ninguém
    // pedir a fonte. Pedir e voltar é o contrato de sempre; quem
    // reaplica é `reenquadrarAposEfemeride`, e o `ver` do link
    // atravessa a espera em `verDoBoot`.
    if (!this.maquinaDoTempo.efemeride) {
      this.verDoBoot = { id, ver };
      this.maquinaDoTempo.garantirEfemerides();
      return;
    }
    if (ver === 'corpo' && this.escada.podeAproximar) {
      this.aproximarDoCorpo();
      return;
    }
    const jd = this.maquinaDoTempo.jdVivo;
    const p = this.maquinaDoTempo.efemeride.posicaoHeliocentrica(id, jd);
    const eq = eclipticaParaEquatorial([p.x, p.y, p.z]);
    const pos = new THREE.Vector3(eq[0] * AU_PARA_PC, eq[1] * AU_PARA_PC, eq[2] * AU_PARA_PC);
    if (pos.lengthSq() === 0) return;
    // alvo = o corpo, esfera = a órbita dele (item 73) — a mesma lei de
    // `focarNoCorpo`, que é de onde este degrau é irmão
    this.atlas.focar(pos, pos.length(), pos, {
      rampa: this.rampaDaEscada(),
      ...this.soloDe(id),
    });
    this.enquadrarAgora();
    this.teletransportou();
  }

  /**
   * ESCREVE A CÂMERA JÁ, antes de avisar o HUD. Sem esta linha o
   * `onEscada` chega ao React com a câmera do enquadramento ANTERIOR, e o
   * selo — que lê a vista do Director na hora de desenhar — declara a
   * vista velha: depois de visitar uma estrela a dezenas de parsecs ele
   * ainda dizia ESCALA REAL, e a gradação por contexto (F6) herdaria a
   * mesma defasagem. Não há custo: o `apply` é escrita pura do estado
   * do rig, e o tick a repete no quadro seguinte com o mesmo resultado.
   */
  private enquadrarAgora() {
    this.atlas.apply(this.engine.camera, escalaDaUi(), larguraDeCss());
  }

  /**
   * O POUSO VINDO DO FILME — o portal levando a câmera (item 61, §2).
   *
   * A TESE, nas palavras do dono: *"o modo atlas na minha visão deveria
   * ser o modo único, a viagem na verdade para mim é só uma ferramenta do
   * modo atlas"*. O que o código fazia era o contrário: `entrarNoAtlas`
   * chamava `focarNoSistema()` e JOGAVA A CÂMERA FORA — entrar em t=12,
   * t=90 ou t=160 devolvia sempre a mesma vista, a 224 UA de casa. É por
   * isso que o Atlas parecia outro programa.
   *
   * O ALVO É DERIVADO, em três degraus, do mais específico ao mais
   * genérico — e a fronteira entre eles é UMA pergunta geométrica: o
   * observador está DENTRO do sistema?
   *
   *  1. dentro, com um corpo perto do eixo de vista → o CORPO, com o
   *     raio físico dele (o degrau `corpo` de sempre). É o caso da coda,
   *     e é o que faz "Ficar neste céu" pousar na Terra em vez de girar para
   *     o Sol;
   *  2. dentro, sem corpo em quadro → o SOL, com a esfera do degrau
   *     `sistema` — que desde o item 61 é a borda do sistema INTERNO, a
   *     mesma da abertura (`focarNoSistema`), e não mais a órbita mais
   *     externa;
   *  3. fora — e é o caso dos 26.911 pc do meio do filme → o degrau
   *     `céu`: alvo no Sol, raio igual à distância do PRÓPRIO
   *     observador.
   *
   * POR QUE O DEGRAU `céu` É OBRIGATÓRIO, e ele anda no mesmo diff que o
   * `pousar` de propósito: sem ele o pouso é desfeito no primeiro gesto.
   * Com o raio do sistema, `AtlasRig.tetoDeZoom` cai no teto da casa
   * (~134 UA sob a lente de 58°) e o primeiro estalo de roda
   * teleportaria o visitante de 26.911 pc para a vista de abertura. Com `raio = |posição|` a distância enquadrada
   * nasce da ordem da real e o teto acompanha o observador. E não serve
   * `raioDeEnquadramentoEstelar`: ele satura em 9 pc, o que poria a
   * câmera a 58 pc do Sol.
   *
   * A MIRA. O rig do Atlas olha o ALVO por construção (`escreverPose`
   * termina em `lookAt`), então o que atravessa o portal EXATO é a
   * POSIÇÃO; a direção passa a ser a do alvo derivado. Uma mira livre
   * seria um segundo escritor de pose contra o rig, e mataria a
   * reprodutibilidade de `?foco=`/`?d=`. É a razão de o degrau 1 existir:
   * onde há um corpo no eixo de vista, a mira derivada É a que o filme
   * tinha.
   */
  pousarDoFilme(posicao: THREE.Vector3) {
    const p = this.alvoDoPouso(posicao);
    this.atlas.pousar(posicao, p.alvo, p.raio, p.eixoDe, {
      polo: p.polo,
      pisoRaio: p.pisoRaio,
      kDoPiso: p.kDoPiso,
      luneta: p.luneta,
      raioMedio: p.raioMedio,
    });
    this.enquadrarAgora();
    this.focoCorpoId = p.corpoId;
    this.focoEstrela = false;
    this.focoSonda = null;
    this.noCeu = p.degrau === 'ceu';
    this.ver = p.corpoId ? 'corpo' : 'orbita';
    this.emitirEscada();
    this.teletransportou();
  }

  /** os três degraus do pouso — ver `pousarDoFilme` */
  private alvoDoPouso(posicao: THREE.Vector3): SoloDoAlvo & {
    degrau: 'corpo' | 'sistema' | 'ceu';
    alvo: THREE.Vector3;
    raio: number;
    eixoDe: THREE.Vector3;
    corpoId: string | null;
    polo: THREE.Vector3 | null;
  } {
    const distancia = posicao.length();
    // A FRONTEIRA: a esfera do sistema. Fora dela nem o corpo nem o
    // sistema servem de alvo — enquadrar a Terra de 1.911 pc poria o
    // raio de enquadramento em 25 mil km e a régua do zoom seria a de
    // um planeta para uma câmera a mil parsecs.
    if (distancia <= orbitaMaisExterna().raio) {
      const perto = this.corpoMaisPerto(posicao);
      if (perto) return { degrau: 'corpo', ...perto };
      // o MESMO par de `focarNoSistema`, e tem de ser: o degrau
      // `sistema` do pouso É a vista de abertura, e um raio diferente
      // aqui poria o religador do relógio (`enquadreVivo`) puxando a
      // câmera para outra esfera no primeiro tique
      const casa = this.casaViva() ?? {
        raio: orbitaMaisExterna().raio,
        eixo: orbitaMaisExterna().posicao,
      };
      return {
        degrau: 'sistema',
        alvo: ORIGEM.clone(),
        raio: casa.raio,
        // o MESMO eixo que `focarNoSistema` e o religador usam: a pose é
        // guardada CONTRA ele, e um eixo diferente aqui faria o primeiro
        // tique do relógio girar a câmera de volta para a abertura
        eixoDe: casa.eixo,
        corpoId: null,
        polo: null,
        pisoRaio: this.solRaioPc,
        luneta: true,
      };
    }
    return {
      degrau: 'ceu',
      alvo: ORIGEM.clone(),
      raio: distancia,
      // no degrau `céu` o alvo é a origem e o eixo Sol→alvo seria nulo:
      // o eixo é a própria posição do observador, e a esfera de
      // vizinhança dele fica com a pose exata por construção. O
      // religador não recompõe este degrau (`enquadreVivo` devolve
      // `null`), então não há segundo dono do eixo.
      eixoDe: posicao.clone(),
      corpoId: null,
      polo: null,
      pisoRaio: null,
    };
  }

  /**
   * O CORPO DE QUE A CÂMERA ESTÁ MAIS PERTO DO QUE DO SOL — o degrau 1
   * do pouso, e a pergunta é "ao lado de que mundo eu estou?".
   *
   * NÃO É O EIXO DE VISTA, e a razão é medida: na coda a câmera está a
   * ~10 mil km da Terra, e dali qualquer diferença de horas entre a
   * efeméride do FILME e a do instante pedido move a direção câmera→Terra
   * dezenas de graus. Um teste angular reprovava o caso mais importante
   * que existe — o "Ficar neste céu" da coda. A distância não tem essa
   * fragilidade: quem está a 10 mil km da Terra está ao lado da Terra,
   * qualquer que seja a hora.
   *
   * E É GEOMETRIA, não a lista de RÓTULOS: os rótulos dos corpos só são
   * projetados DENTRO do Atlas (`projectCorpos`), e quem pergunta aqui
   * ainda está no filme.
   */
  private corpoMaisPerto(posicao: THREE.Vector3): SoloDoAlvo & {
    alvo: THREE.Vector3;
    raio: number;
    eixoDe: THREE.Vector3;
    corpoId: string;
    polo: THREE.Vector3 | null;
  } | null {
    const aoSol = posicao.length();
    let melhor: { id: string; centro: THREE.Vector3; d: number } | null = null;
    for (const c of CORPOS_DO_SISTEMA) {
      if (c.id === 'sun') continue;
      if (this.raioDeCorpoResolvido(c.id) === null) continue;
      const centro = this.centroDoCorpo(c.id);
      if (!centro) continue;
      const d = centro.distanceTo(posicao);
      if (d >= aoSol) continue;
      if (!melhor || d < melhor.d) melhor = { id: c.id, centro, d };
    }
    if (!melhor) return null;
    const raioPc = this.raioDeCorpoResolvido(melhor.id)!;
    return {
      alvo: melhor.centro,
      raio: raioPc,
      // o alvo É o eixo nos degraus de corpo, como em `aproximarDoCorpo`
      eixoDe: melhor.centro,
      corpoId: melhor.id,
      polo: this.poloDoCorpo(melhor.id)?.clone() ?? null,
      ...this.soloDe(melhor.id),
    };
  }

  /** o raio FÍSICO dos corpos com malha construída; `null` nos outros —
   *  a mesma lista viva que `aproximarDoCorpo` aceita descer */
  private raioDeCorpoResolvido(id: string): number | null {
    if (id === 'earth') return RAIO_EQ_TERRA_PC;
    if (this.gigantes.some((g) => g.corpo.planeta && g.corpo.id === id)) {
      return raiosDoGigantePc(id).a;
    }
    if (
      this.rochosos.some((r) => r.corpo.planeta && r.corpo.id === id) ||
      this.rochosos.some(
        (r) => !r.corpo.planeta && HELIO_SEM_PONTO.some((a) => a.id === id) && r.corpo.id === id
      )
    ) {
      return raiosDoRochosoPc(id).a;
    }
    return null;
  }

  /** o centro do corpo na MESMA cadeia do mesh (efeméride viva, retrato
   *  sem ela) — a conta de `aproximarDoCorpo`, num lugar só */
  private centroDoCorpo(id: string): THREE.Vector3 | null {
    const jd = this.maquinaDoTempo.jdVivo;
    const ef = this.maquinaDoTempo.efemeride;
    const p =
      id === 'earth'
        ? posicaoDaTerraUA(jd, ef)
        : this.gigantes.some((g) => g.corpo.id === id)
          ? posicaoDoGiganteUA(id, jd, ef)
          : posicaoDoRochosoUA(id, jd, ef);
    if (!p) return null;
    return paraPc(p);
  }
}
