// ============================================================
// A TERRA RESOLVIDA — o globo que nasce sob o ponto fotométrico quando
// a câmera chega perto.
//
// PROVENIÊNCIA: o atlas-orbital é a fonte do espec das constantes
// Nishita (`atmosphereShader.ts`), do `linstep(-0,1, 0,1, -NdotL)` das
// luzes noturnas (smoothstep vaza 16% no lado diurno) e do terminador
// das nuvens (`cloudTerminatorMath.ts`). São NÚMEROS declarados: nenhuma
// linha de código dele atravessou (doutrina de travessia, docs/NORTE.md).
//
// AS QUATRO LEIS QUE ESTE ARQUIVO OBEDECE:
//  1. A LUZ É UM ESCALAR SÓ: `uLuzGanho = ganhoDoGlobo(dUA, política)`
//     multiplica a componente DIRETA (difusa + especular). Nunca dois
//     multiplicadores empilhados. SEM piso de ambiente: o lado escuro
//     em `real` é escuro, e as luzes de cidade são EMISSÃO, fora do ganho.
//  2. UM RELÓGIO SÓ: o `jd` vem do Director. Este arquivo não conhece
//     Date nem relógio de parede (ver o teste de texto-fonte).
//  3. ORIENTAÇÃO MEDIDA, NUNCA CALIBRADA: polo + W(t) IAU desenrolado via
//     `baseCorpoEquatorial` (orientacao.ts), raios de BODY_AXES
//     (achatamento real). O oráculo de sub-ponto solar em `terra.test.ts`
//     confere o transform COMPLETO do mesh contra `subSolarPoint`.
//     Nenhum ângulo de alinhamento à mão neste arquivo.
//  4. CARGA PREGUIÇOSA: textura só desce quando o GATE arma ou na fase
//     atlas. As 18 vistas oficiais não fazem um fetch (o teste pina
//     o gatilho).
//
// O GATE + A CESSÃO DO PONTO: o mesh entra quando o diâmetro aparente
// cruza `LIMIAR_DO_GATE_PX`, sai abaixo de LIMIAR/2 (cushion 2×,
// desigualdades assimétricas, NaN preserva estado). O PONTO da camada
// `planetas` cede pelo TAMANHO do disco na tela
// (`cessaoPorDisco`, lodStellar.ts: 0 até 4 px CSS, 1 de 12 px CSS em
// diante, × DPR), sem rampa no tempo — tamanho já é contínuo. A rampa
// de 300 ms (`stepRampToward`, clamp de dt lá dentro) é só da PRESENÇA
// do globo (a textura chegando), com snap no salto de câmera ou de data
// (nunca lerp através de um teletransporte): cede = presença × régua.
// O salto que cai antes de o globo poder aparecer fica GUARDADO até ele
// aparecer (`saltoGuardado`): a textura atrasada não reabre a rampa.
// Banda morta PROIBIDA (soma > 0 em toda a faixa, ver `terra.test.ts`).
// A escrita por quadro de `escreverCessao` é idempotente.
//
// PRECISÃO: a cena mede em pc e a Terra tem raio 2,07e-10 pc. Nenhuma
// posição de mundo é reconstruída na GPU: os shaders trabalham no FRAME
// LOCAL do corpo, em unidades de raio equatorial, com câmera e Sol
// convertidos na CPU (float64) a cada tick — o quantum de float32 na
// posição da cena (~6e-13 pc) nunca toca a matemática de iluminação.
// Clamps e guardas de NaN em todo pow/divisão do GLSL.
// ============================================================
import * as THREE from 'three';
import { fatorDoRelevo } from '../../core/engine';
import type { RelevoDaTerra, VarianteDaTerra } from '../../core/engine';
import { CAMADA_DOS_OCULTADORES } from '../../core/post';
import { AU_KM } from '../../../lib/atlas/elementosOrbitais';
import {
  AU_PARA_PC,
  eclipticaParaEquatorial,
} from '../../../lib/atlas/frameGalactico';
import { BODY_AXES, IAU_ORIENTATIONS } from '../../../lib/atlas/iauOrientation';
import type { PoliticaDeLuz } from '../../../lib/atlas/luz';
import {
  escreverLuzDaVisita,
  ganhoDoGlobo,
  uniformsDaLuzDaVisita,
} from '../../../lib/atlas/luzDaVisita';
import {
  PARES_DE_ECLIPSE,
  criaSombraNaCena,
  resolveSombraNaCena,
} from '../../../lib/atlas/eclipse';
import { CALIBRACAO_ATLAS } from '../../config';
import { GRADE_GIBS_4326, chaveDoLadrilho, type Ladrilho, type VistaDosLadrilhos } from '../../../lib/atlas/gradeDeLadrilhos';
import { RAMP_DURATION_MS, stepRampToward } from '../lodStellar';
import { RETRATO_2026 } from '../planetas/retrato2026';
import type { FonteDeEfemerides } from '../planetas/planetas';
import { CUSHION_DO_GATE, LIMIAR_DO_GATE_PX, cessaoAlvo, diametroAparentePx, gateBinario, saltoGuardado } from './corpos';
import {
  ATMOSFERA_FRAG,
  ATMOSFERA_PROFUNDIDADE_FRAG,
  ATMOSFERA_VERT,
  ESPALHAMENTO_MULTIPLO,
  NUVENS_FRAG,
  NUVENS_PROFUNDIDADE_FRAG,
  NUVENS_VOLUME_FRAG,
  RAZAO_CASCA_ATMOSFERA,
  RAZAO_CASCA_NUVENS,
  TERRA_FRAG,
  TERRA_PROFUNDIDADE_FRAG,
  TERRA_VERT,
  comPesoDaFusao,
  tabelaDoEspalhamentoMultiplo,
} from '../../shaders/terraShaders';
import { LADRILHO_FRAG, LADRILHO_VERT } from '../../shaders/terra/ladrilhoShaders';
import { LadrilhosDoCorpo, sairPorCima } from './ladrilhosDoCorpo';
import { bytesDoLadrilhoFino, NuvemFinaDoCorpo, uniformsDaNuvemFina } from './nuvemFinaDoCorpo';
import { orientacaoDoCorpoNaCena } from './orientacaoNaCena';
import type { OrientacaoNaCena } from './orientacaoNaCena';
import type { ArTabeladoDaTerra } from './arTabeladoDaTerra';
import {
  CANAL_HORIZONTE,
  CANAL_HORIZONTE2,
  type Seguradores,
  TexturasDoCorpo,
  diametroPedidoPelaTela,
  vezDoCarregador,
} from './texturas';
import type { CanalPedido, MiraDaTela, OpcoesDeTextura, QuemSobe } from './texturas';
import {
  escreverSombraDeEclipse,
  uniformsDeEclipseNeutros,
} from './eclipseNoMaterial';

// A FACHADA reexporta orientação, pipeline de texturas, eclipse no
// material e shaders. Os endereços antigos acham os MESMOS símbolos.
// Quem só precisa do referencial importa direto dele.
export * from './orientacaoNaCena';
export * from './texturas';
export * from './eclipseNoMaterial';
export * from '../../shaders/terraShaders';


/**
 * OS UNIFORMES DO MATERIAL DA ATMOSFERA. `terra.test.ts` chama esta
 * função e compara o conjunto com os `uniform` que o `ATMOSFERA_FRAG`
 * montado declara. Uma divergência reprova por valor.
 */
export function uniformsDaAtmosfera(): Record<string, THREE.IUniform> {
  return {
    uCamLocal: { value: new THREE.Vector3(0, 0, 4) },
    uDirSolLocal: { value: new THREE.Vector3(1, 0, 0) },
    uLuzGanho: { value: 1 },
    // a casca de ar recebe a MESMA sombra do chão.
    ...uniformsDeEclipseNeutros(),
  };
}

/** Raio equatorial da Terra em pc — BODY_AXES (km) → UA → pc pelos
 *  conversores únicos da casa; nenhum literal novo de comprimento. */
export const RAIO_EQ_TERRA_PC = (BODY_AXES.earth[0] / AU_KM) * AU_PARA_PC;
/** Raio polar — o achatamento real (a − c)/a ≈ 1/298,3 entra pela escala
 *  anisotrópica da matriz do mesh, nunca por geometria própria. */
export const RAIO_POLAR_TERRA_PC = (BODY_AXES.earth[2] / AU_KM) * AU_PARA_PC;

/**
 * A LEI DO GATE (limiar de 4 px, cushion 2× e histerese) mora em
 * `corpos.ts`, ao lado de `diametroAparentePx`. A fachada reexporta
 * os MESMOS símbolos para quem já importa de `terra.ts`, inclusive
 * `terra.test.ts`.
 */
export { CUSHION_DO_GATE, LIMIAR_DO_GATE_PX, cessaoAlvo, gateBinario, saltoGuardado };


/**
 * As nuvens giram a spin × 1,03 (espec do doador). O multiplicador é
 * EXATAMENTE o motivo de o W da casa ser desenrolado (ver
 * `orientacao.ts`): num ângulo enrolado, multiplicar injeta um snap de
 * (1,03−1)·360° ≈ 10,7° a cada volta.
 */
export const DERIVA_DAS_NUVENS = 1.03;


/** Os cinco canais da Terra no manifest. */
export const CANAIS_DA_TERRA = ['map', 'night', 'clouds', 'normal', 'roughness'] as const;
export type CanalDaTerra = (typeof CANAIS_DA_TERRA)[number];

/**
 * O PEDIDO dos cinco canais, na forma que a carga única consome: os três
 * de COR decodificam de sRGB, `normal` e `roughness` são DADO e ficam
 * lineares — pôr um normal map em sRGB torceria a normal em silêncio.
 * Todos são equiretangulares, então todos repetem em U (a emenda 0/360
 * fecha sem risca de mipmap). É o MOLDE: cada Terra copia o pedido no
 * construtor, porque o `assunto` das nuvens e da normal muda com a variante.
 */
const PEDIDO_DA_TERRA: readonly CanalPedido[] = CANAIS_DA_TERRA.map((canal) => ({
  canal,
  cor: canal === 'map' || canal === 'night' || canal === 'clouds',
  repetirEmU: true,
  numeros: canal === 'roughness' ? 1 : canal === 'normal' ? 2 : undefined,
}));

/**
 * A TABELA DO ESPALHAMENTO MÚLTIPLO é feita UMA vez por página e só
 * quando a `profundidade` entra em cena: o ar não muda, e a `classica`
 * nunca paga a conta. Cada Terra embrulha os números numa textura própria
 * (meio-float, filtrável em todo WebGL2, inclusive no Safari do iPhone),
 * que morre com ela.
 */
let numerosDoMultiplo: Uint16Array | null = null;
function texturaDoEspalhamentoMultiplo(): THREE.DataTexture {
  numerosDoMultiplo ??= Uint16Array.from(tabelaDoEspalhamentoMultiplo(), (x) => THREE.DataUtils.toHalfFloat(x));
  const t = new THREE.DataTexture(
    numerosDoMultiplo,
    ESPALHAMENTO_MULTIPLO.colunas,
    ESPALHAMENTO_MULTIPLO.linhas,
    THREE.RGBAFormat,
    THREE.HalfFloatType
  );
  t.minFilter = THREE.LinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.wrapS = THREE.ClampToEdgeWrapping;
  t.wrapT = THREE.ClampToEdgeWrapping;
  t.needsUpdate = true;
  return t;
}


// ------------------------------------------------------------
// As contas puras (testáveis sem GPU)
// ------------------------------------------------------------

/**
 * Posição heliocêntrica da Terra em UA (eclíptica J2000) — o MESMO
 * caminho do `escreverInstante` da camada de planetas: efeméride quando
 * há fonte, retrato congelado quando não há (o estado honesto do "sem
 * rede", idêntico ao da camada que este globo substitui de perto).
 */
export function posicaoDaTerraUA(
  jdTdb: number,
  fonte: FonteDeEfemerides | null
): { x: number; y: number; z: number } {
  if (fonte && Number.isFinite(jdTdb)) {
    return fonte.posicaoHeliocentrica('earth', jdTdb);
  }
  const v = RETRATO_2026.earth.vetorUA;
  return { x: v[0], y: v[1], z: v[2] };
}

/** A saída das três colunas — ver `orientacaoDoCorpoNaCena`. */

/** A instância Terra da função acima — o nome que o oráculo pina. */
export function orientacaoDaTerraNaCena(jdTdb: number): OrientacaoNaCena {
  return orientacaoDoCorpoNaCena(IAU_ORIENTATIONS.earth, jdTdb);
}

/** o centro pela efeméride, em pc: a MESMA ponte de frame da camada de
 *  planetas — uma rotação e uma multiplicação */
function centroDaEfemeridePc(p: { x: number; y: number; z: number }, out: THREE.Vector3): THREE.Vector3 {
  const eq = eclipticaParaEquatorial([p.x, p.y, p.z]);
  return out.set(eq[0] * AU_PARA_PC, eq[1] * AU_PARA_PC, eq[2] * AU_PARA_PC);
}

/**
 * O FRAME LOCAL (CPU em float64) numa base e num centro dados: a direção
 * Terra→Sol unitária (o Sol é a ORIGEM: −centro normalizado) em `sol` e a
 * câmera em raios em `cam`. A mesma conta para o quadro e para o por vir.
 */
function frameLocal(
  centro: THREE.Vector3, vX: THREE.Vector3, vY: THREE.Vector3, vZ: THREE.Vector3,
  camPosPc: THREE.Vector3, sol: THREE.Vector3, cam: THREE.Vector3, tmp: THREE.Vector3
): void {
  const dirSol = tmp.copy(centro).multiplyScalar(-1);
  const norma = Math.max(dirSol.length(), 1e-30);
  dirSol.multiplyScalar(1 / norma);
  sol.set(dirSol.dot(vX), dirSol.dot(vY), dirSol.dot(vZ));
  const delta = tmp.copy(camPosPc).sub(centro);
  cam.set(delta.dot(vX) / RAIO_EQ_TERRA_PC, delta.dot(vY) / RAIO_EQ_TERRA_PC, delta.dot(vZ) / RAIO_EQ_TERRA_PC);
}

/** A VISTA DOS LADRILHOS: o frame de uCamLocal esticado em y, como ESTICA no shader do ar */
function vistaDosLadrilhos(
  camLocal: THREE.Vector3, eixo: THREE.Vector3, vX: THREE.Vector3, vY: THREE.Vector3, vZ: THREE.Vector3,
  meioAngulo: number, fovDeg: number, screenHPx: number, tmp: THREE.Vector3
): VistaDosLadrilhos {
  const estica = RAIO_EQ_TERRA_PC / RAIO_POLAR_TERRA_PC;
  const eixoLocal = tmp.set(eixo.dot(vX), eixo.dot(vY) * estica, eixo.dot(vZ)).normalize();
  return {
    posicao: [camLocal.x, camLocal.y * estica, camLocal.z],
    eixo: [eixoLocal.x, eixoLocal.y, eixoLocal.z],
    meioAngulo,
    pxPorRadiano: screenHPx / (2 * Math.tan(THREE.MathUtils.degToRad(fovDeg) / 2)),
  };
}


// `cessaoAlvo` é a régua dos planetas e da Lua. A cessão do Sol usa
// `wResolvido` da repartição única, sobre a mesma régua de 4 px.

// ------------------------------------------------------------
// A classe
// ------------------------------------------------------------

/** O que o Director entrega por tick. */
export interface QuadroDaTerra extends MiraDaTela {
  /** jd TDB grampeado do Director — o relógio único da casa. */
  jdTdb: number;
  /** a efeméride viva, ou null (retrato congelado — o "sem rede"). */
  fonte: FonteDeEfemerides | null;
  /** no filme: a Terra das 16:00 (`TERRA_PC`), não o retrato da
   *  meia-noite — senão o pouso mira um globo a 1,7 milhão de km. Manda
   *  sobre a efeméride quando existe. Quem o zera fora do filme é o
   *  `palco.ts`. */
  centroPinadoPc?: THREE.Vector3;
  camPosPc: THREE.Vector3;
  screenHPx: number;
  fovDeg: number;
  /** a porta ?corpos/?nocorpos, escrita pelo Director antes do tick. */
  ligado: boolean;
  /** o Atlas está focado neste corpo (ou na lua dele) — um dos três que
   *  SEGURAM os texels (`Seguradores`, texturas.ts). */
  focoDoAtlas: boolean;
  /** o filme segura este corpo: a câmera dele o vê agora ou vai ver em seguida. */
  pedidoDoRoteiro: boolean;
  politica: PoliticaDeLuz;
  /** a curva `camera.luz` do filme neste quadro (`kDaLuz`), ausente = 0 */
  luzDoRoteiro?: number;
  /** o relógio de PAREDE do app em segundos (o `t` do tick) — só a
   *  carência da descarga o consome (`CARENCIA_DA_DESCARGA_S`). */
  tS: number;
  /** dt do quadro em segundos — só a rampa da presença do globo o
   *  consome (o clamp de picos mora em `stepRampToward`, nunca aqui). */
  dtS: number;
  /** px físicos por px CSS (`renderer.getPixelRatio()`) — as bordas da
   *  cessão (`CESSAO_DO_PONTO_PX_CSS`) são CSS; o diâmetro é físico. */
  pr: number;
  /** a câmera SALTOU neste quadro (portal, enquadramento, ?pos=): a
   *  presença do globo faz snap em vez de animar através do salto. */
  salto: boolean;
  /** no filme: a câmera do primeiro quadro em que ele volta a mostrar o corpo,
   *  enquanto o segura sem mostrar (`QuadroPorVir`); ausente fora dessa espera */
  porVir?: QuadroPorVir;
}

/**
 * O QUADRO POR VIR: a data, a câmera e a lente do primeiro quadro em que o
 * filme volta a mostrar o corpo, na tela de agora. Com ele a Terra fora de
 * quadro pede os ladrilhos daquela vista antes do corte.
 */
export interface QuadroPorVir {
  jdTdb: number;
  camPosPc: THREE.Vector3;
  direcaoDaCamera: THREE.Vector3;
  fovDeg: number;
  meioConeDaTelaRad: number;
}

/** com este diâmetro o texel de nível 3 passa de um pixel: a tela já usa ladrilhos de verdade (nível 4 em diante).
 *  Em px por radiano do chão embaixo da câmera o mesmo número é o fim do nível 4: daí para perto o chão fica melhor até que o mapa de 8192. */
const CHAO_DE_PERTO_ACIMA_DE_PX = 1630;

/** a fusão do ar provisório com o tabelado: devagar, para a cor da Terra não saltar em cena */
const FUSAO_DO_AR_MS = 2000;

/** a roupa de `base` com outro fragmento: os MESMOS objetos de uniform, mais os que ele acrescenta */
function comOutroFragmento(base: THREE.ShaderMaterial, frag: string, uniformes: Record<string, THREE.IUniform>) {
  return new THREE.ShaderMaterial({
    vertexShader: base.vertexShader,
    fragmentShader: frag,
    uniforms: { ...base.uniforms, ...uniformes },
    blending: base.blending,
    blendSrc: base.blendSrc,
    blendDst: base.blendDst,
    blendEquation: base.blendEquation,
    depthWrite: base.depthWrite,
    depthTest: base.depthTest,
    transparent: base.transparent,
    side: base.side,
  });
}

/** O que o tick devolve — o Director registra no palco e escreve a cessão. */
export interface EstadoDaTerra {
  /** mesh visível NESTE quadro (gate armado + textura pronta + ligado). */
  emQuadro: boolean;
  /** fetch de manifest/textura em voo, ou troca opcional (volume, ar
   *  tabelado) compilando — segura o sinal de captura. */
  carregando: boolean;
  /** o que já chegou dele (`EstadoNoPalco.passos`) */
  passos?: number;
  /**
   * em quadro, a imagem inteira ainda vai virar o chão de perto
   * (`LadrilhosDoCorpo.levaPorVir`): a cortina de abertura do filme espera
   * por isto (`subindo`, em `director/palco.ts`), não pelas folhas finas
   */
  chaoPorVir?: boolean;
  /**
   * O GATE está ARMADO — o corpo DEVIA estar na tela, com ou sem
   * textura. Armado sem `emQuadro` e sem `carregando` é o FALLBACK FRIO
   * (textura que desistiu): o `captura` do Director segura a prontidão
   * nesse estado em vez de fotografar o ponto fingindo globo.
   */
  gateArmado: boolean;
  /**
   * A CESSÃO do ponto da camada planetas: 0 = ponto inteiro, 1 = ponto
   * apagado, contínua no meio — presença do globo (rampada) × régua do
   * disco (`cessaoAlvo`, instantânea). 0 EXATO com o mesh fora de
   * quadro (fator (1 − aCede) = 1 em IEEE754 — é o que mantém as vistas
   * profundas bit-idênticas) e 1 EXATO com o globo assentado de 12 px
   * CSS em diante (o estado das vistas `terra`/`terranb`).
   */
  cede: number;
  /** a PRESENÇA do globo ainda está ANDANDO rumo ao alvo — imagem
   *  mudando por construção; o Director zera a contagem de estabilidade
   *  enquanto isto for true. */
  emRampa: boolean;
  raioPc: number;
  /** centro em pc na cena — referência VIVA, só leitura. */
  centroPc: THREE.Vector3;
  diametroPx: number;
  /** `?dbgplan`: a régua do disco, ANTES da presença — só o readout lê */
  alvoDeCessao?: number;
}

/** Só o bloco comum de textura (`OpcoesDeTextura`) — a Terra não pede
 *  nada além dele. O tier como FUNÇÃO e o porquê moram lá. */
export type OpcoesDaTerra = OpcoesDeTextura;

interface PortaDosLadrilhos {
  telefone: boolean;
  quemSobe: QuemSobe;
  /** a pasta dos ladrilhos de altura (`?alturas=`); `null`, o chão fica no raio 1 */
  alturas: string | null;
  /** a pasta da nuvem fina (`?nuvensFinas=`); sem ela, ou sem índice, as nuvens leem só o mapa */
  nuvensFinas?: string | null;
  /** a pasta veio da porta `?nuvensFinas=`; a padrão é opcional e a falta dela não avisa */
  nuvensFinasPelaPorta?: boolean;
}

/**
 * O canal da ALTURA medida (ETOPO 2022, níveis 3–6; o 7 usa o 6). O
 * `indice.json` da pasta diz quais ladrilhos têm terra: até ele chegar nada
 * se pede, e o que não está nele é mar a 0 m — não se pede e não é falha.
 */
function canalDaAltura(pasta: string, aoCarregar: () => void) {
  const comTerra = new Set<string>();
  fetch(`${pasta}/indice.json`, { credentials: 'omit' })
    .then((resposta) => resposta.json() as Promise<{ niveis: Record<string, string[]> }>)
    .then(({ niveis }) => {
      for (const chaves of Object.values(niveis)) for (const chave of chaves) comTerra.add(chave);
      aoCarregar();
    })
    .catch((erro: unknown) => console.warn('?alturas= sem índice:', pasta, erro));
  return {
    nome: 'altura' as const,
    url: (l: Ladrilho) => `${pasta}/${chaveDoLadrilho(l)}.webp`,
    nivelMaximo: 6,
    existe: (l: Ladrilho) => comTerra.has(chaveDoLadrilho(l)),
    dado: true,
    sampler: 'uMapaAlturaDoLadrilho',
    janela: 'uJanelaDaAltura',
    peso: 'uPesoDaAltura',
  };
}

export class TerraResolvida {
  /** o nó do palco — o Director pendura em `palco.group`. */
  readonly group = new THREE.Group();

  /** centro em pc (float64 no JS — a matriz nasce em CPU). */
  private readonly centro = new THREE.Vector3(Number.NaN, Number.NaN, Number.NaN);
  private jdEscrito = Number.NaN;
  /** a FONTE do último cálculo entra na chave do cache: a efeméride
   *  chega TARDE (?jd= no boot) e o mesmo jd com fonte nova tem de
   *  recomputar — senão o globo ficaria no retrato para sempre. */
  private fonteEscrita: FonteDeEfemerides | null = null;
  /** o pino também: entrar ou sair do filme na mesma data recalcula */
  private pinoEscrito: THREE.Vector3 | undefined = undefined;
  private rUA = Number.NaN;
  private armado = false;
  /** a PRESENÇA do globo (0..1), rampada rumo a `emQuadro` — a única
   *  peça da cessão que anda no tempo. */
  private presenca = 0;
  /** um salto que caiu com o globo fora de quadro (`saltoGuardado`) */
  private saltoPendente = false;

  /** a sombra do eclipse, resolvida no cache de jd/fonte —
   *  scratch único, preenchido por `resolveSombraNaCena` (out-parameter) */
  private readonly sombra = criaSombraNaCena();

  /** o estado das texturas — a casa dele é o pipeline (`texturas.ts`) */
  private readonly texturas: TexturasDoCorpo;
  private readonly opcoes: OpcoesDaTerra;
  /** o registro dos três seguradores, REUSADO por tick */
  private readonly seguram: Seguradores = { tela: false, foco: false, filme: false };
  private disposto = false;

  private geometria: THREE.SphereGeometry | null = null;
  private superficie: THREE.Mesh | null = null;
  private nuvens: THREE.Mesh | null = null;
  private atmosfera: THREE.Mesh | null = null;
  private matSuperficie: THREE.ShaderMaterial | null = null;
  private matNuvens: THREE.ShaderMaterial | null = null;
  private matAtmosfera: THREE.ShaderMaterial | null = null;
  /** o par da variante `profundidade` — nasce junto do par clássico em
   *  `garantirCascas`; trocar de variante só troca o material das malhas */
  private matSuperficieFunda: THREE.ShaderMaterial | null = null;
  private matNuvensFunda: THREE.ShaderMaterial | null = null;
  private matNuvensVolume: THREE.ShaderMaterial | null = null;
  private matAtmosferaFunda: THREE.ShaderMaterial | null = null;
  /** o espalhamento múltiplo que os três materiais fundos leem — o MESMO
   *  objeto de uniform; a textura nasce na primeira `profundidade` */
  private readonly uEspalhamentoMultiplo: THREE.IUniform<THREE.DataTexture | null> = { value: null };
  private variante: VarianteDaTerra = 'classica';
  /** a porta `?ar=tabela` (AR 6, P2b): pedida, e os materiais da Terra funda com o ar tabelado, quando prontos */
  private querArTabelado = false;
  private arTabelado: ArTabeladoDaTerra | null = null;
  private matsDoArTabelado: {
    superficie: THREE.ShaderMaterial;
    nuvens: THREE.ShaderMaterial;
    volume: THREE.ShaderMaterial;
    atmosfera: THREE.ShaderMaterial;
  } | null = null;
  /** a Terra enche a tela, ou vai encher no próximo corte: os ladrilhos não esperam o ar tabelado */
  private chaoJa = false;
  /** o sinal para quem fotografa: só sai de `desligado` com a porta e a variante `profundidade` */
  estadoDoArTabelado: 'desligado' | 'gerando' | 'pronto' | 'falhou' = 'desligado';
  /** a fusão em curso: as cascas com o ar de antes, que saem de cena, e o quanto o tabelado já entrou */
  private fusaoDoAr: { malhas: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>[]; u: THREE.IUniform<number>; t: number } | null = null;
  private nuvensComVolume = false;
  /** o programa das nuvens de volume: só se veste `pronto` (`volumeCompilado`) */
  private estadoDoVolume: 'frio' | 'aquecendo' | 'pronto' = 'frio';
  /** a Terra pronta no tick anterior: a borda veste o que é opcional */
  private prontaAntes = false;
  private portaDosLadrilhos: PortaDosLadrilhos | null = null;
  private ladrilhos: LadrilhosDoCorpo | null = null;
  /** os uniforms da nuvem fina, os MESMOS objetos nos programas que leem `alfaDaNuvem` */
  private readonly uNuvemFina = uniformsDaNuvemFina();
  private nuvemFina: NuvemFinaDoCorpo | null = null;
  /** o índice das alturas chegou: só então o Selo diz que o chão sobe */
  alturasDisponiveis = false;
  private quadroDosLadrilhos = 0;
  /** o fator das alturas desenhadas: 1 no `real`; só a
   *  superfície funda o lê — a clássica não tem o uniform */
  private readonly uRealceDoRelevo: THREE.IUniform<number> = { value: 1 };
  /** os pedidos das nuvens e da normal DESTA Terra — o `assunto` dos
   *  dois segue a variante */
  private readonly pedidoDasNuvens: CanalPedido;
  private readonly pedidoDaNormal: CanalPedido;
  /** o pedido inteiro DESTA Terra, o MESMO array que a carga lê a cada
   *  vez — os dois mapas de horizonte entram e saem dele com a variante */
  private readonly canais: CanalPedido[];

  // rascunhos reusados — zero alocação por quadro
  private readonly vX = new THREE.Vector3();
  private readonly vY = new THREE.Vector3();
  private readonly vZ = new THREE.Vector3();
  private readonly vTmp = new THREE.Vector3();
  private readonly vEscala = new THREE.Vector3();
  private readonly vCamLocal = new THREE.Vector3();
  private readonly mRot = new THREE.Matrix4();
  /** O QUADRO POR VIR já convertido (`vistaPorVir`), com rascunhos PRÓPRIOS:
   *  nada do quadro de agora (centro, base, uniforms) é escrito por ele */
  private porVirEscrito: { porVir: QuadroPorVir; fonte: FonteDeEfemerides | null; pino?: THREE.Vector3; hPx: number } | null = null;
  private vistaGuardada: VistaDosLadrilhos | null = null;
  private readonly solPorVir = new THREE.Vector3();
  private readonly centroPorVir = new THREE.Vector3();
  private readonly basePorVir = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()] as const;
  private readonly camPorVir = new THREE.Vector3();
  private readonly tmpPorVir = new THREE.Vector3();
  private readonly estado: EstadoDaTerra;

  /** o estado do último tick, para quem enquadra (a escada) —
   *  somente leitura; o centro é a referência VIVA. */
  get estadoVivo(): Readonly<EstadoDaTerra> {
    return this.estado;
  }

  /** a variante em uso — só leitura (a porta e o preset decidem no Director) */
  get varianteViva(): VarianteDaTerra {
    return this.variante;
  }

  /**
   * A VARIANTE DA TERRA, TROCADA AO VIVO —
   * troca só o material da superfície, o das nuvens e o do ar
   * do limbo; os dois trios nascem juntos em `garantirCascas` e
   * compartilham os objetos de uniform, então nenhum setter do tick
   * precisa saber qual está no ar.
   *
   * O 8K DAS NUVENS E DA NORMAL SEGUE NA PRÓXIMA CARGA: a variante marca
   * os canais `clouds` e `normal` como assunto
   * (`CanalPedido.assunto`), e quem o lê é a carga seguinte — a primeira
   * (o Director aplica a variante logo depois de construir a Terra, antes
   * de qualquer textura) ou a troca de tier. A normal sobe porque o
   * relevo medido de 8192 é a média de área do gradiente de cada célula
   * (`relevo-terra.mjs`), e o degrau de 4096 a alisaria; a `classica`
   * segue no 4k. Trocar de variante com o globo carregado não recarrega
   * nada: a resolução que já está na tela fica até a próxima carga.
   *
   * OS MAPAS DE HORIZONTE (a sombra das montanhas) seguem a mesma
   * regra: só a `profundidade` os pede, e quem obedece é a próxima carga —
   * a `classica` nunca paga a memória deles. Uma troca ao vivo para a
   * `profundidade` sem eles desenha sem a sombra (`uHorizonte` 0) até lá.
   */
  definirVariante(
    v: VarianteDaTerra,
    nuvensComVolume = this.nuvensComVolume,
    portaDosLadrilhos = this.portaDosLadrilhos
  ) {
    if (v === this.variante && nuvensComVolume === this.nuvensComVolume &&
        portaDosLadrilhos?.quemSobe === this.portaDosLadrilhos?.quemSobe &&
        portaDosLadrilhos?.telefone === this.portaDosLadrilhos?.telefone &&
        portaDosLadrilhos?.alturas === this.portaDosLadrilhos?.alturas &&
        portaDosLadrilhos?.nuvensFinas === this.portaDosLadrilhos?.nuvensFinas) return;
    this.nuvensComVolume = nuvensComVolume;
    this.portaDosLadrilhos = portaDosLadrilhos;
    this.encerrarFusaoDoAr();
    if (v !== this.variante) {
      this.variante = v;
      this.pedidoDasNuvens.assunto = v === 'profundidade';
      this.pedidoDaNormal.assunto = v === 'profundidade';
      this.canais.length = CANAIS_DA_TERRA.length;
      if (v === 'profundidade') this.canais.push(CANAL_HORIZONTE, CANAL_HORIZONTE2);
    }
    this.vestirVariante();
  }

  /** o sinal para quem fotografa a nuvem fina: só se fotografa `assentada` */
  get estadoDaNuvemFina() {
    return this.nuvemFina?.estado ?? 'desligada';
  }

  get nuvensVolumetricas() {
    return this.nuvensComVolume && this.variante === 'profundidade';
  }

  /** os ladrilhos EM USO de verdade: a porta ligada só os desenha na `profundidade` */
  get ladrilhosEmUso() {
    return this.portaDosLadrilhos !== null && this.variante === 'profundidade';
  }

  /** o chão de perto inteiro: sem ladrilhos em uso não há o que esperar (`LadrilhosDoCorpo.assentados`) */
  get ladrilhosAssentados() {
    return !this.ladrilhosEmUso || (this.ladrilhos?.assentados ?? false);
  }

  /** o lote do teto dos mapas que falta (`TexturasDoCorpo.loteDoTeto`) */
  loteDoTeto() {
    return this.texturas.loteDoTeto();
  }

  /**
   * O RELEVO DA TERRA, TROCADO AO VIVO — só o fator do
   * uniform da superfície funda: sem recompilar, sem recarregar. Vale
   * antes de as cascas nascerem (o material lê o mesmo objeto) e não faz
   * nada na `classica`, que não o lê.
   */
  definirRelevo(relevo: RelevoDaTerra) {
    this.uRealceDoRelevo.value = fatorDoRelevo(relevo);
  }

  /**
   * O AR TABELADO (AR 6, P2b), atrás da porta `?ar=tabela` e só na
   * `profundidade`: a casca, o ar no caminho e o Sol que chega trocam
   * JUNTOS em todos os materiais da Terra funda. As tabelas vêm do arquivo
   * pronto ou, sem ele, da geração, que trava a página 1,6–3,4 s (medido na
   * P2a); até a carga acabar fica o ar de hoje, e a troca acontece uma vez.
   */
  definirArTabelado(ligado: boolean) {
    if (ligado === this.querArTabelado) return;
    this.querArTabelado = ligado;
    this.encerrarFusaoDoAr();
    // o chão de perto troca de roupa junto do globo e fica com as imagens que
    // já baixou (27/12: renascia, e pedia tudo de novo); com o ar ainda por
    // vir ele já está com a certa
    const mats = this.matsDoArTabelado;
    const espera = mats && this.ladrilhos
      ? this.ladrilhos.prepararRoupa(
        ligado ? mats.superficie : this.matSuperficieFunda!, ligado ? this.arTabelado!.frags.ladrilho : LADRILHO_FRAG
      )
      : null;
    const trocar = () => {
      if (this.disposto || this.querArTabelado !== ligado) return;
      this.ladrilhos?.vestirRoupa();
      this.vestirVariante();
    };
    if (espera) void espera.then(trocar);
    else trocar();
  }

  /** o ar tabelado EM USO de verdade: pedido, pronto e na `profundidade` */
  get arTabeladoEmUso() {
    return this.querArTabelado && this.estadoDoArTabelado === 'pronto' && this.variante === 'profundidade';
  }

  /** o ar tabelado foi PEDIDO (na `profundidade`) mas a montagem falhou: a tela fica com o ar padrão */
  get arTabeladoFalhou() {
    return this.querArTabelado && this.estadoDoArTabelado === 'falhou' && this.variante === 'profundidade';
  }

  /** os materiais com o ar tabelado, ou null enquanto a tabela não existe (e
   *  então pede a carga, uma vez, e só com a Terra pronta: nada opcional
   *  compila dentro da espera da primeira entrega) */
  private materiaisDoArTabelado() {
    if (this.matsDoArTabelado || this.estadoDoArTabelado !== 'desligado' || !this.texturas.pronta) {
      return this.matsDoArTabelado;
    }
    this.estadoDoArTabelado = 'gerando';
    import('./arTabeladoDaTerra')
      .then((m) => this.texturas.foraDoLote(async () => (this.disposto ? null : m.montarArTabeladoDaTerra(this.opcoes.base))))
      .then((ar) => {
        if (!ar) return;
        // a Terra descartada na espera: nada se aplica e as texturas não ficam vivas.
        // Porta desligada ou outra variante na espera: guarda, e `vestirVariante` (que relê os dois) não aplica.
        if (this.disposto) {
          ar.dispose();
          return;
        }
        // os MESMOS objetos de uniform dos materiais fundos, mais os do ar tabelado
        const comAr = (base: THREE.ShaderMaterial, frag: string) => comOutroFragmento(base, frag, ar.uniformes);
        const mats = {
          superficie: comAr(this.matSuperficieFunda!, ar.frags.superficie),
          nuvens: comAr(this.matNuvensFunda!, ar.frags.nuvens),
          volume: comAr(this.matNuvensFunda!, ar.frags.volume),
          atmosfera: comAr(this.matAtmosferaFunda!, ar.frags.atmosfera),
        };
        // com a Terra na tela a troca funde, no globo e no chão de perto
        const saida = this.estado.emQuadro ? this.cascasQueSaem(ar.uniformes) : null;
        // os programas novos compilam ANTES de vestir: até lá ficam os
        // materiais de antes (e `materiaisDoArTabelado` segue devolvendo null)
        const vestir = () => {
          if (this.disposto) {
            for (const m of Object.values(mats)) m.dispose();
            for (const m of saida?.malhas ?? []) m.material.dispose();
            ar.dispose();
            return;
          }
          this.arTabelado = ar;
          this.matsDoArTabelado = mats;
          // os ladrilhos copiam os uniformes da superfície ao nascer: vestem a
          // roupa que compilou, com as texturas que já têm, ou renascem
          // (com a porta desligada na espera, seguem com a de antes)
          const emUso = this.querArTabelado && this.variante === 'profundidade';
          if (emUso ? !this.ladrilhos?.vestirRoupa() : this.variante !== 'profundidade') {
            this.ladrilhos?.descartar();
            this.ladrilhos = null;
          }
          this.estadoDoArTabelado = 'pronto';
          this.fusaoDoAr = saida;
          if (saida) this.group.add(...saida.malhas);
          if (!emUso || !this.estado.emQuadro) this.encerrarFusaoDoAr();
          console.info(
            `[ar tabelado] pronto em ${ar.ms.toFixed(0)} ms (${ar.origem}); mínimo do espalhamento por canal ${ar.minimoDoEspalhamento.map((x) => x.toExponential(2)).join(' ')}`
          );
          this.vestirVariante();
        };
        const aquecendo = this.texturas.aquecer(
          this.paraAquecer([...Object.values(mats), ...(saida?.malhas ?? []).map((m) => m.material)])
        );
        const comOChao = () => {
          const chao = this.disposto ? null : this.ladrilhos?.prepararRoupa(mats.superficie, ar.frags.ladrilho, saida !== null);
          return chao ? chao.then(vestir) : vestir();
        };
        return aquecendo ? aquecendo.then(comOChao) : comOChao();
      })
      .catch((e: unknown) => {
        if (this.disposto) return;
        this.estadoDoArTabelado = 'falhou';
        console.error('[ar tabelado] falhou; fica o ar de hoje', e);
        // as nuvens de volume esperavam pelo volume do ar tabelado
        this.vestirVariante();
      });
    return null;
  }

  /**
   * AS CASCAS QUE SAEM na fusão do ar: cópias das três da vista de agora, com
   * o ar de antes, desenhadas junto das que entram (`comPesoDaFusao`). O chão
   * sai por cima do novo, pesado pela constante da mistura; as nuvens e o
   * limbo saem por baixo. As matrizes e os uniforms são os MESMOS objetos.
   */
  private cascasQueSaem(uniformesDoAr: Record<string, THREE.IUniform>) {
    const u = (uniformesDoAr.uFusaoDoAr ??= { value: 1 }) as THREE.IUniform<number>;
    u.value = 0;
    const copia = (casca: THREE.Mesh, base: THREE.ShaderMaterial, ordem: number, frag: string) => {
      const malha = new THREE.Mesh(this.geometria!, comOutroFragmento(base, frag, { uFusaoDoAr: u }));
      malha.matrix = casca.matrix;
      malha.matrixAutoUpdate = false;
      malha.renderOrder = casca.renderOrder + ordem;
      return malha;
    };
    const chao = copia(this.superficie!, this.matSuperficieFunda!, 0.1, TERRA_PROFUNDIDADE_FRAG);
    sairPorCima(chao.material);
    return {
      malhas: [
        chao,
        copia(this.nuvens!, this.matNuvensFunda!, -0.1, comPesoDaFusao(NUVENS_PROFUNDIDADE_FRAG, 'sai', false)),
        copia(this.atmosfera!, this.matAtmosferaFunda!, -0.1, comPesoDaFusao(ATMOSFERA_PROFUNDIDADE_FRAG, 'sai', true)),
      ],
      u,
      t: 0,
    };
  }

  /** a fusão anda com o relógio de tela; um corte ou a Terra fora de quadro a termina na hora */
  private avancarFusaoDoAr(termina: boolean, dtS: number) {
    const f = this.fusaoDoAr;
    if (!f) return;
    f.t = termina ? 1 : stepRampToward(f.t, 1, dtS, FUSAO_DO_AR_MS);
    if (f.t >= 1) {
      this.encerrarFusaoDoAr();
      // os ladrilhos esperavam: nascem agora, já com o ar tabelado
      this.vestirVariante();
      return;
    }
    f.u.value = THREE.MathUtils.smoothstep(f.t, 0, 1);
    f.malhas[0].material.blendAlpha = 1 - f.u.value;
    this.ladrilhos?.fundirRoupa(f.u.value);
  }

  private encerrarFusaoDoAr() {
    const f = this.fusaoDoAr;
    if (!f) return;
    this.fusaoDoAr = null;
    f.u.value = 1;
    this.ladrilhos?.fundirRoupa(1);
    this.group.remove(...f.malhas);
    for (const m of f.malhas) m.material.dispose();
  }

  /**
   * As nuvens de volume prontas para vestir, ou null enquanto o programa
   * delas não compilou (fica a casca). O aquecimento é pedido uma vez e só
   * com a Terra pronta; ao resolver, `vestirVariante` relê as opções.
   */
  private volumeCompilado() {
    if (this.estadoDoVolume === 'pronto') return this.matNuvensVolume;
    if (this.estadoDoVolume === 'aquecendo' || !this.texturas.pronta) return null;
    const aquecendo = this.texturas.aquecer(this.paraAquecer([this.materialDoVolume()]));
    this.estadoDoVolume = aquecendo ? 'aquecendo' : 'pronto';
    void aquecendo?.then(() => {
      if (this.disposto) return;
      this.estadoDoVolume = 'pronto';
      this.vestirVariante();
    });
    return aquecendo ? null : this.matNuvensVolume;
  }

  /** as nuvens de volume da casca funda, nascidas na primeira necessidade */
  private materialDoVolume() {
    const casca = this.matNuvensFunda!;
    return (this.matNuvensVolume ??= new THREE.ShaderMaterial({
      vertexShader: casca.vertexShader,
      fragmentShader: NUVENS_VOLUME_FRAG,
      uniforms: casca.uniforms,
      depthWrite: casca.depthWrite,
      depthTest: casca.depthTest,
      transparent: casca.transparent,
      side: casca.side,
    }));
  }

  /**
   * O que se aquece (`aquecerProgramas`): uma malha solta, fora da cena, por
   * material, com a MESMA geometria e a mesma classe das cascas — a chave do
   * programa lê os atributos da geometria e o tipo da malha. Assim
   * `vestirVariante` troca de material sem compilar nada.
   */
  private paraAquecer(materiais: readonly (THREE.Material | null)[]) {
    const g = new THREE.Group();
    for (const m of materiais) if (m) g.add(new THREE.Mesh(this.geometria!, m));
    return g;
  }

  /** os materiais da variante nas malhas — no-op antes de as cascas existirem */
  private vestirVariante() {
    if (!this.superficie || !this.nuvens || !this.atmosfera) return;
    const funda = this.variante === 'profundidade';
    const tabelado = funda && this.querArTabelado ? this.materiaisDoArTabelado() : null;
    const superficieFunda = tabelado?.superficie ?? this.matSuperficieFunda!;
    this.superficie.material = funda ? superficieFunda : this.matSuperficie!;
    this.nuvens.material = funda ? (tabelado?.nuvens ?? this.matNuvensFunda!) : this.matNuvens!;
    if (tabelado && this.nuvensVolumetricas) this.nuvens.material = tabelado.volume;
    // com o ar tabelado a caminho, o volume final é o dele: o simples não compila à toa
    else if (
      this.nuvensVolumetricas &&
      !(funda && this.querArTabelado && this.estadoDoArTabelado !== 'falhou')
    ) {
      this.nuvens.material = this.volumeCompilado() ?? this.nuvens.material;
    }
    this.atmosfera.material = funda ? (tabelado?.atmosfera ?? this.matAtmosferaFunda!) : this.matAtmosfera!;
    // o limbo do ar medido desenha ANTES das nuvens (8): a nuvem na borda
    // tapa o ar que fica atrás dela, e o ar na frente ela já leva no véu
    // dela. No O'Neil, o limbo desenha depois (9).
    this.atmosfera.renderOrder = funda ? 7.5 : 9;
    if (funda) this.uEspalhamentoMultiplo.value ??= texturaDoEspalhamentoMultiplo();
    // a nuvem fina só com "Terra de perto" na `profundidade`; ela não copia
    // uniforms ao nascer (escreve nos objetos compartilhados), então segue viva
    // quando os ladrilhos renascem com o ar tabelado
    const pastaFina = funda ? this.portaDosLadrilhos?.nuvensFinas ?? null : null;
    if (this.nuvemFina?.pasta !== pastaFina) {
      this.nuvemFina?.descartar();
      this.nuvemFina = pastaFina
        ? new NuvemFinaDoCorpo({
          pasta: pastaFina,
          pastaPelaPorta: this.portaDosLadrilhos?.nuvensFinasPelaPorta === true,
          uniforms: this.uNuvemFina,
          quemSobe: this.portaDosLadrilhos!.quemSobe,
          buscar: (url, opcoes) => fetch(url, opcoes),
          decodificar: bytesDoLadrilhoFino,
        })
        : null;
    }
    // os ladrilhos compilam ao nascer: só com a Terra pronta, fora da espera,
    // e depois do ar tabelado em geração, para compilar uma vez só — menos com
    // a Terra já enchendo a tela: a 12 Mbps a tabela (6 MB) leva 30 s, e a
    // tomada inteira ficava no mapa de 1024 (medido em 22/12)
    const arPorVir = this.querArTabelado && this.estadoDoArTabelado === 'gerando';
    if (funda && this.portaDosLadrilhos && this.texturas.pronta &&
        (this.ladrilhos || (!this.fusaoDoAr && (!arPorVir || this.chaoJa)))) {
      this.ladrilhos ??= new LadrilhosDoCorpo({
        grade: GRADE_GIBS_4326,
        faixa: this.faixaDosLadrilhos(),
        canais: [
          {
            nome: 'cor',
            url: (l) => `https://gibs.earthdata.nasa.gov/wmts/epsg4326/best/BlueMarble_NextGeneration/default/default/500m/${chaveDoLadrilho(l)}.jpg`,
            externo: true,
            mapaDoGlobo: 'uMapaDia',
            sampler: 'uMapaLadrilho',
            janela: 'uJanelaDaCor',
            peso: 'uPesoDaCor',
            passo: 'uPassoDoGloboNoLadrilho',
          },
          {
            nome: 'noite',
            url: (l) => `https://gibs.earthdata.nasa.gov/wmts/epsg4326/best/VIIRS_Black_Marble/default/2016-01-01/500m/${chaveDoLadrilho(l)}.png`,
            externo: true,
            mapaDoGlobo: 'uMapaNoite',
            sampler: 'uMapaNoiteDoLadrilho',
            janela: 'uJanelaDaNoite',
            peso: 'uPesoDaNoite',
            junto: true,
            querPedir: (cosseno, raio) => cosseno < 0.105 + Math.sin(raio),
          },
          ...(this.portaDosLadrilhos.alturas
            ? [canalDaAltura(this.portaDosLadrilhos.alturas, () => { this.alturasDisponiveis = true; })]
            : []),
        ],
        superficie: this.superficie,
        material: superficieFunda,
        vertexShader: LADRILHO_VERT,
        fragmentShader: this.arTabelado && tabelado ? this.arTabelado.frags.ladrilho : LADRILHO_FRAG,
        vez: vezDoCarregador(this.opcoes.carregarTextura),
        quemSobe: this.portaDosLadrilhos.quemSobe,
        buscar: (url, opcoes) => fetch(url, opcoes),
        decodificar: (blob, opcoes) => createImageBitmap(blob, opcoes),
      });
      this.ladrilhos.noFoco = this.seguram.foco;
    } else if (!this.portaDosLadrilhos) {
      this.ladrilhos?.descartar();
      this.ladrilhos = null;
    } else if (this.ladrilhos) {
      this.ladrilhos.atualizar(null, this.quadroDosLadrilhos, this.matSuperficieFunda!.uniforms.uDirSolLocal.value);
    }
  }

  private faixaDosLadrilhos() {
    if (this.portaDosLadrilhos?.telefone) return 'telefone';
    return this.opcoes.tier() === 'cinema' ? 'cinema' : 'padrao';
  }

  constructor(opcoes: OpcoesDaTerra) {
    this.opcoes = opcoes;
    // O fluxo metalness da casa entra como o caso ESPECIALIZADO
    // metalness = 0 (F0 = 0,04 dielétrico): este material não tem ramo
    // de condutor. Se a calibração central um dia mudar, isto vira erro
    // alto em vez de um shader silenciosamente errado.
    if (CALIBRACAO_ATLAS.DEFAULT_PLANET_METALNESS !== 0) {
      throw new Error(
        'terra.ts assume DEFAULT_PLANET_METALNESS = 0 (dielétrico puro); ' +
          'o ramo de condutor não existe neste shader'
      );
    }
    this.group.visible = false;
    const canais = PEDIDO_DA_TERRA.map((c) => ({ ...c }));
    this.canais = canais;
    this.pedidoDasNuvens = canais.find((c) => c.canal === 'clouds')!;
    this.pedidoDaNormal = canais.find((c) => c.canal === 'normal')!;
    this.texturas = new TexturasDoCorpo({
      corpo: 'earth',
      canais,
      rede: opcoes,
      etiqueta: 'terra',
      oQueNaoNasce: 'o globo não nasce',
      // só o que a Terra veste na hora: a variante pedida com a casca das
      // nuvens; o opcional (volume, ar tabelado, ladrilhos) compila depois
      // da espera, na borda do tick em que ela fica pronta
      aquecer: () => this.group,
      publicar: (porCanal) => {
        this.garantirCascas();
        const uS = this.matSuperficie!.uniforms;
        uS.uMapaDia.value = porCanal.get('map');
        uS.uMapaNoite.value = porCanal.get('night');
        uS.uMapaNormal.value = porCanal.get('normal');
        uS.uMapaRugosidade.value = porCanal.get('roughness');
        // as nuvens: UM objeto de uniform, o mesmo nas duas cascas e na
        // superfície `profundidade` (a sombra lê a textura da casca —
        // nenhum byte a mais), então esta escrita vale para as três
        this.matNuvens!.uniforms.uMapaNuvens.value = porCanal.get('clouds');
        // o horizonte é só da superfície funda, e só veio se a carga foi
        // `profundidade`; sem ele o portão fecha e o fator é 1 exato
        const uF = this.matSuperficieFunda!.uniforms;
        uF.uMapaHorizonte.value = porCanal.get('horizon') ?? null;
        uF.uMapaHorizonte2.value = porCanal.get('horizon2') ?? null;
        uF.uHorizonte.value = uF.uMapaHorizonte.value && uF.uMapaHorizonte2.value ? 1 : 0;
      },
      soltar: () => {
        const uS = this.matSuperficie?.uniforms;
        if (uS) {
          uS.uMapaDia.value = null;
          uS.uMapaNoite.value = null;
          uS.uMapaNormal.value = null;
          uS.uMapaRugosidade.value = null;
        }
        // o objeto compartilhado das três (ver `publicar`)
        if (this.matNuvens) this.matNuvens.uniforms.uMapaNuvens.value = null;
        const uF = this.matSuperficieFunda?.uniforms;
        if (uF) {
          uF.uMapaHorizonte.value = null;
          uF.uMapaHorizonte2.value = null;
          uF.uHorizonte.value = 0;
        }
      },
    });
    this.estado = {
      emQuadro: false,
      carregando: false,
      gateArmado: false,
      cede: 0,
      emRampa: false,
      raioPc: RAIO_EQ_TERRA_PC,
      centroPc: this.centro,
      diametroPx: Number.NaN,
    };
  }

  /**
   * A CARGA ADIANTADA (`Director.adiantarATerra`, a entrada na Terra): antes
   * do primeiro tick, o pedido que o foco do Atlas fará — os mapas no teto do
   * tier — e, com eles prontos, o opcional que nasce na borda da prontidão.
   * O relógio fica em 0, o mesmo do motor que ainda vai ligar.
   */
  adiantarCarga() {
    if (this.disposto) return;
    this.seguram.tela = false;
    this.seguram.foco = true;
    this.seguram.filme = false;
    this.texturas.aoTick(this.seguram, 0);
    if (this.texturas.pronta !== this.prontaAntes) {
      this.prontaAntes = this.texturas.pronta;
      if (this.prontaAntes) this.vestirVariante();
    }
  }

  /**
   * O TICK. Ordem: posição (cache por jd, como o `escreverInstante`) →
   * diâmetro aparente → gate binário → gatilho de textura → matrizes e
   * uniforms (só com o mesh em quadro). Devolve o estado para o Director
   * registrar a superfície no palco e escrever a cessão na camada de
   * planetas — a Terra não conhece nem o palco nem a camada.
   */
  atualizar(q: QuadroDaTerra): EstadoDaTerra {
    const e = this.estado;
    if (this.disposto) return e;

    let saltoDeData = false;
    if (
      (q.jdTdb !== this.jdEscrito ||
        q.fonte !== this.fonteEscrita ||
        q.centroPinadoPc !== this.pinoEscrito) &&
      Number.isFinite(q.jdTdb)
    ) {
      saltoDeData = true;
      this.jdEscrito = q.jdTdb;
      this.fonteEscrita = q.fonte;
      this.pinoEscrito = q.centroPinadoPc;
      // O PINO MANDA SEMPRE QUE EXISTE, mesmo com efeméride viva: um
      // `?jd=` pode pôr o globo fora do enquadramento da coda. Quem decide
      // se o pino existe é o `palco.ts` (`noFilme && posto.pinoNoFilme`).
      // Com o pino, a posição é a das 16:00 e a sombra fica neutra,
      // de acordo com a data do filme (2026-01-01).
      if (q.centroPinadoPc) {
        this.centro.copy(q.centroPinadoPc);
        this.rUA = this.centro.length() / AU_PARA_PC;
        this.sombra.ativo = false;
      } else {
        const p = posicaoDaTerraUA(q.jdTdb, q.fonte);
        this.rUA = Math.hypot(p.x, p.y, p.z);
        centroDaEfemeridePc(p, this.centro);
        // O ECLIPSE: o par da TABELA (earth ← moon), resolvido no
        // MESMO relógio do quadro e na MESMA base da efeméride. Sem fonte
        // viva não há Lua — e não há eclipse: o fator fica neutro.
        const eclipsadorId = PARES_DE_ECLIPSE.earth;
        if (q.fonte && eclipsadorId) {
          const pEcl = q.fonte.posicaoHeliocentrica(eclipsadorId, q.jdTdb);
          resolveSombraNaCena(
            'earth',
            [p.x, p.y, p.z],
            [pEcl.x, pEcl.y, pEcl.z],
            this.sombra
          );
        } else {
          this.sombra.ativo = false;
        }
      }
    }

    const dPc = q.camPosPc.distanceTo(this.centro);
    const diametroPx = diametroAparentePx(
      RAIO_EQ_TERRA_PC,
      dPc,
      q.screenHPx,
      q.fovDeg
    );
    e.diametroPx = diametroPx;

    this.armado = gateBinario(this.armado, diametroPx);

    // OS TRÊS QUE SEGURAM a textura: TELA (gate armado), FOCO do Atlas
    // e ROTEIRO do filme. Basta um para carregar e para manter. Quando
    // o último solta, corre a carência de 15 s da descarga. O registro
    // é reusado para evitar alocação por quadro.
    this.seguram.tela = this.armado;
    this.seguram.foco = q.focoDoAtlas;
    if (this.ladrilhos) this.ladrilhos.noFoco = q.focoDoAtlas;
    this.seguram.filme = q.pedidoDoRoteiro;
    this.texturas.aoTick(
      this.seguram,
      q.tS,
      diametroPedidoPelaTela(diametroPx, RAIO_EQ_TERRA_PC, this.centro, q),
      q.vizinhoDoAtlas === true
    );

    // A BORDA DA PRONTIDÃO: só agora o opcional é pedido para compilar
    if (this.texturas.pronta !== this.prontaAntes) {
      this.prontaAntes = this.texturas.pronta;
      if (this.prontaAntes) this.vestirVariante();
    }

    const emQuadro = this.armado && q.ligado && this.texturas.pronta;
    e.emQuadro = emQuadro;
    this.avancarFusaoDoAr(q.salto || !emQuadro, q.dtS);
    // a troca opcional a caminho também é mudança já pedida: segura a foto
    e.carregando = this.texturas.carregando ||
      (this.nuvensVolumetricas && this.estadoDoVolume === 'aquecendo') ||
      (this.querArTabelado && this.variante === 'profundidade' && this.estadoDoArTabelado === 'gerando') ||
      this.fusaoDoAr !== null;
    e.passos = this.texturas.passos + (this.ladrilhos?.passos ?? 0);
    e.gateArmado = this.armado;
    this.group.visible = emQuadro;

    // A CESSÃO DO PONTO: a régua do disco, instantânea, vezes a PRESENÇA
    // do globo, rampada por `stepRampToward` (clamp de dt lá dentro);
    // salto de foco (portal, enquadramento, ?pos=) ou de data faz SNAP —
    // animar um crossfade através de um teletransporte é mentir
    // movimento que não houve; o salto de câmera que caiu com o globo
    // ainda fora de quadro estala no tick em que ele entra.
    const alvo = cessaoAlvo(emQuadro, diametroPx, q.pr);
    const alvoPresenca = emQuadro ? 1 : 0;
    const estala = q.salto || saltoDeData || this.saltoPendente;
    this.saltoPendente = saltoGuardado(this.saltoPendente, q.salto, emQuadro);
    this.presenca = estala
      ? alvoPresenca
      : stepRampToward(this.presenca, alvoPresenca, q.dtS, RAMP_DURATION_MS);
    e.alvoDeCessao = alvo;
    e.cede = this.presenca * alvo;
    e.emRampa = this.presenca !== alvoPresenca;

    // O FILME VAI MOSTRÁ-LA: os ladrilhos da vista por vir são pedidos
    // agora, com o grupo escondido (nada se desenha) — no corte já estão prontos
    const vista = !emQuadro && q.pedidoDoRoteiro && this.ladrilhosEmUso ? this.vistaPorVir(q) : null;
    const diametroDoChao = vista ? (2 * vista.pxPorRadiano) / Math.hypot(...vista.posicao) : emQuadro ? diametroPx : 0;
    // fora do filme mede-se o chão que está embaixo (px por radiano do globo no
    // ponto mais perto): o disco inteiro para de crescer ao chegar perto, e numa
    // janela de 900 px nunca passava do limite (27/12, 103 s até o primeiro pedido)
    const pxPorRadianoDoChao = emQuadro && !q.pedidoDoRoteiro
      ? q.screenHPx / (2 * Math.tan(THREE.MathUtils.degToRad(q.fovDeg) / 2)) / Math.max(dPc / RAIO_EQ_TERRA_PC - 1, 1e-6)
      : 0;
    this.chaoJa = Math.max(diametroDoChao, pxPorRadianoDoChao) > CHAO_DE_PERTO_ACIMA_DE_PX;
    if (this.chaoJa && this.ladrilhosEmUso && !this.ladrilhos) this.vestirVariante();
    if (emQuadro) this.posicionar(q);
    // o globo que sai some com o que entra, atrás dos ladrilhos
    if (this.fusaoDoAr) this.fusaoDoAr.malhas[0].visible = this.superficie!.visible;
    // só depois de `posicionar`: é ele que julga a leva na vista de agora
    e.chaoPorVir = emQuadro && this.ladrilhosEmUso && (this.ladrilhos?.levaPorVir ?? true);
    if (!emQuadro && this.ladrilhos) {
      if (vista) {
        this.ladrilhos.definirFaixa(this.faixaDosLadrilhos());
        this.ladrilhos.atualizar(vista, ++this.quadroDosLadrilhos, this.solPorVir);
      } else {
        this.ladrilhos.atualizar(null, ++this.quadroDosLadrilhos, this.matSuperficieFunda!.uniforms.uDirSolLocal.value);
      }
    }
    return e;
  }

  /**
   * A VISTA E O SOL LOCAIS DO QUADRO POR VIR (`q.porVir`), como o tick os
   * calculará quando estiver nele: o centro pelo pino ou pela efeméride da
   * data por vir, a base dela, a tela de agora. Só em rascunhos próprios;
   * refeita só quando o quadro por vir, a fonte, o pino ou a tela mudam.
   */
  private vistaPorVir(q: QuadroDaTerra): VistaDosLadrilhos | null {
    const f = q.porVir;
    if (!f || !Number.isFinite(f.jdTdb)) return null;
    const escrito = this.porVirEscrito;
    if (escrito && escrito.porVir === f && escrito.fonte === q.fonte &&
        escrito.pino === q.centroPinadoPc && escrito.hPx === q.screenHPx) return this.vistaGuardada;
    if (q.centroPinadoPc) this.centroPorVir.copy(q.centroPinadoPc);
    else centroDaEfemeridePc(posicaoDaTerraUA(f.jdTdb, q.fonte), this.centroPorVir);
    const { colunaX, colunaY, colunaZ } = orientacaoDaTerraNaCena(f.jdTdb);
    const [vX, vY, vZ] = this.basePorVir;
    vX.set(colunaX[0], colunaX[1], colunaX[2]);
    vY.set(colunaY[0], colunaY[1], colunaY[2]);
    vZ.set(colunaZ[0], colunaZ[1], colunaZ[2]);
    frameLocal(this.centroPorVir, vX, vY, vZ, f.camPosPc, this.solPorVir, this.camPorVir, this.tmpPorVir);
    this.vistaGuardada = vistaDosLadrilhos(
      this.camPorVir, f.direcaoDaCamera, vX, vY, vZ, f.meioConeDaTelaRad, f.fovDeg, q.screenHPx, this.tmpPorVir
    );
    this.porVirEscrito = { porVir: f, fonte: q.fonte, pino: q.centroPinadoPc, hPx: q.screenHPx };
    return this.vistaGuardada;
  }

  /** matrizes + uniforms do quadro — só roda com o mesh em quadro. */
  private posicionar(q: QuadroDaTerra) {
    const { colunaX, colunaY, colunaZ, wRad } = orientacaoDaTerraNaCena(this.jdEscrito);
    this.vX.set(colunaX[0], colunaX[1], colunaX[2]);
    this.vY.set(colunaY[0], colunaY[1], colunaY[2]);
    this.vZ.set(colunaZ[0], colunaZ[1], colunaZ[2]);

    const sup = this.superficie!;
    sup.matrix
      .makeBasis(this.vX, this.vY, this.vZ)
      .scale(this.vEscala.set(RAIO_EQ_TERRA_PC, RAIO_POLAR_TERRA_PC, RAIO_EQ_TERRA_PC))
      .setPosition(this.centro);

    // nuvens: mesma base, giro EXTRA de (1,03 − 1)·W em torno do polo —
    // a deriva do espec, montada sobre o W desenrolado (nunca sobre um
    // ângulo enrolado; ver DERIVA_DAS_NUVENS).
    const derivaRad = (DERIVA_DAS_NUVENS - 1) * wRad;
    const nuv = this.nuvens!;
    nuv.matrix
      .makeBasis(this.vX, this.vY, this.vZ)
      .multiply(this.mRot.makeRotationY(derivaRad))
      .scale(
        this.vEscala.set(
          RAIO_EQ_TERRA_PC * RAZAO_CASCA_NUVENS,
          RAIO_POLAR_TERRA_PC * RAZAO_CASCA_NUVENS,
          RAIO_EQ_TERRA_PC * RAZAO_CASCA_NUVENS
        )
      )
      .setPosition(this.centro);

    // atmosfera: casca ESFÉRICA declarada (o achatamento de 0,3% é
    // invisível no glow e pouparia o shader de um elipsoide inteiro)
    const atm = this.atmosfera!;
    atm.matrix
      .makeBasis(this.vX, this.vY, this.vZ)
      .scale(this.vEscala.setScalar(RAIO_EQ_TERRA_PC * RAZAO_CASCA_ATMOSFERA))
      .setPosition(this.centro);

    // ---- frame local (CPU em float64): câmera em raios, Sol unitário
    // A EXPOSIÇÃO DA VISITA: em `assistida` o Sol do globo vale 1
    // literal, como no Eyes. Em `real` é E(d) bit a bit. Ver `luzDaVisita.ts`.
    const ganho = ganhoDoGlobo(this.rUA, q.politica, q.luzDoRoteiro);

    // direção Terra→Sol e câmera em raios, no frame local
    const uS = this.matSuperficie!.uniforms;
    const solLocal = uS.uDirSolLocal.value as THREE.Vector3;
    const camLocal = this.vCamLocal;
    frameLocal(this.centro, this.vX, this.vY, this.vZ, q.camPosPc, solLocal, camLocal, this.vTmp);
    const { x: sLx, y: sLy, z: sLz } = solLocal;
    const { x: cLx, y: cLy, z: cLz } = camLocal;

    if (this.ladrilhos) {
      const eixo = q.direcaoDaCamera;
      const meioAngulo = q.meioConeDaTelaRad;
      const quadro = ++this.quadroDosLadrilhos;
      if (this.variante === 'profundidade' && eixo && meioAngulo !== undefined) {
        this.ladrilhos.definirFaixa(this.faixaDosLadrilhos());
        this.ladrilhos.atualizar(
          vistaDosLadrilhos(camLocal, eixo, this.vX, this.vY, this.vZ, meioAngulo, q.fovDeg, q.screenHPx, this.vTmp),
          quadro, solLocal
        );
      } else {
        this.ladrilhos.atualizar(null, quadro, solLocal);
      }
    }

    (uS.uCamLocal.value as THREE.Vector3).set(cLx, cLy, cLz);
    uS.uLuzGanho.value = ganho;
    // a lanterna de leitura e o `s` do terminador valem só na iluminação
    // da superfície. Cidades, nuvens e atmosfera ficam fora.
    escreverLuzDaVisita(uS, q.politica, 0, q.luzDoRoteiro, ganho);
    // a sombra do eclipse é resolvida no cache de jd e aqui só vira
    // uniform, no frame local pela mesma base do uDirSolLocal
    escreverSombraDeEclipse(uS, this.sombra, this.vX, this.vY, this.vZ, 0);

    // a casca das nuvens tem o frame RODADO pela deriva: desfaz Ry(θ)
    const cosD = Math.cos(derivaRad);
    const sinD = Math.sin(derivaRad);
    const uN = this.matNuvens!.uniforms;
    (uN.uDirSolLocal.value as THREE.Vector3).set(
      sLx * cosD - sLz * sinD,
      sLy,
      sLx * sinD + sLz * cosD
    );
    uN.uLuzGanho.value = ganho;
    escreverSombraDeEclipse(uN, this.sombra, this.vX, this.vY, this.vZ, derivaRad);
    // a variante `profundidade` (o resto ela lê dos objetos compartilhados):
    // a câmera no frame da casca, pelo MESMO giro do Sol, e o deslocamento
    // da deriva em u — fract(−θ/2π) em float64; θ (~1,8e3 rad) nunca vai à
    // GPU, onde o float32 o arredondaria em ~1e-4 rad
    (this.matNuvensFunda!.uniforms.uCamNuvens.value as THREE.Vector3).set(
      cLx * cosD - cLz * sinD,
      cLy,
      cLx * sinD + cLz * cosD
    );
    if (this.nuvemFina) {
      this.nuvemFina.noFoco = this.seguram.foco;
      this.nuvemFina.atualizar(this.matNuvensFunda!.uniforms.uCamNuvens.value as THREE.Vector3);
    }
    const voltas = -derivaRad / (2 * Math.PI);
    this.matSuperficieFunda!.uniforms.uDeslocU.value = voltas - Math.floor(voltas);

    const uA = this.matAtmosfera!.uniforms;
    (uA.uDirSolLocal.value as THREE.Vector3).set(sLx, sLy, sLz);
    (uA.uCamLocal.value as THREE.Vector3).set(cLx, cLy, cLz);
    uA.uLuzGanho.value = ganho;
    // a MESMA sombra do chão, pela MESMA base e sem deriva — a
    // casca de atmosfera é esférica e não gira com as nuvens.
    escreverSombraDeEclipse(uA, this.sombra, this.vX, this.vY, this.vZ, 0);
  }

  /** geometria + materiais + meshes, UMA vez, na primeira necessidade. */
  private garantirCascas() {
    if (this.geometria || this.disposto) return;
    // uma geometria unitária para as três cascas — o raio mora na matriz
    this.geometria = new THREE.SphereGeometry(1, 128, 64);

    const achat = RAIO_POLAR_TERRA_PC / RAIO_EQ_TERRA_PC;
    this.matSuperficie = new THREE.ShaderMaterial({
      vertexShader: TERRA_VERT,
      fragmentShader: TERRA_FRAG,
      uniforms: {
        uMapaDia: { value: null },
        uMapaNoite: { value: null },
        uMapaNormal: { value: null },
        uMapaRugosidade: { value: null },
        uDirSolLocal: { value: new THREE.Vector3(1, 0, 0) },
        uCamLocal: { value: new THREE.Vector3(0, 0, 4) },
        uLuzGanho: { value: 1 },
        uNoiteGanho: { value: CALIBRACAO_ATLAS.EARTH_NIGHT_LIGHT_INTENSITY },
        uNormalEsc: { value: new THREE.Vector3(1, 1 / achat, 1) },
        uEscalaLocal: { value: new THREE.Vector3(1, achat, 1) },
        ...uniformsDaLuzDaVisita(),
        ...uniformsDeEclipseNeutros(),
      },
      // a composição da F0: o corpo resolvido é OPACO e escreve o único
      // depth da casa — a lista opaca desenha antes da transparente por
      // construção do three.
      depthWrite: true,
      depthTest: true,
      transparent: false,
    });
    this.superficie = new THREE.Mesh(this.geometria, this.matSuperficie);
    // globo opaco = ocultador do rascunho do campo: estrela atrás dele
    // não deposita clarão. Anel, atmosfera e nuvens ficam fora.
    this.superficie.layers.enable(CAMADA_DOS_OCULTADORES);
    this.superficie.matrixAutoUpdate = false;

    this.matNuvens = new THREE.ShaderMaterial({
      vertexShader: TERRA_VERT,
      fragmentShader: NUVENS_FRAG,
      uniforms: {
        uMapaNuvens: { value: null },
        ...this.uNuvemFina,
        uDirSolLocal: { value: new THREE.Vector3(1, 0, 0) },
        uLuzGanho: { value: 1 },
        ...uniformsDeEclipseNeutros(),
      },
      // translúcida SOBRE a superfície: testa o depth do globo, nunca o
      // escreve (decisão do palco, F0)
      depthWrite: false,
      depthTest: true,
      transparent: true,
    });
    this.nuvens = new THREE.Mesh(this.geometria, this.matNuvens);
    this.nuvens.matrixAutoUpdate = false;
    this.nuvens.renderOrder = 8;

    // O PAR `profundidade` usa os MESMOS objetos de uniform do par
    // clássico (o espalhamento copia as referências), mais os poucos
    // que só ele lê. A superfície funda recebe o mesmo uniform e a mesma
    // textura de nuvens da casca. Nos dois pares, a superfície é opaca
    // com depth e as nuvens são translúcidas sem escrever depth.
    this.matSuperficieFunda = new THREE.ShaderMaterial({
      vertexShader: TERRA_VERT,
      fragmentShader: TERRA_PROFUNDIDADE_FRAG,
      uniforms: {
        ...this.matSuperficie.uniforms,
        uMapaNuvens: this.matNuvens.uniforms.uMapaNuvens,
        ...this.uNuvemFina,
        uDeslocU: { value: 0 },
        // a sombra das montanhas: fechada até uma carga `profundidade`
        uMapaHorizonte: { value: null },
        uMapaHorizonte2: { value: null },
        uHorizonte: { value: 0 },
        uRealceDoRelevo: this.uRealceDoRelevo,
        uEspalhamentoMultiplo: this.uEspalhamentoMultiplo,
      },
      depthWrite: true,
      depthTest: true,
      transparent: false,
    });
    this.matNuvensFunda = new THREE.ShaderMaterial({
      vertexShader: TERRA_VERT,
      fragmentShader: NUVENS_PROFUNDIDADE_FRAG,
      uniforms: {
        ...this.matNuvens.uniforms,
        uCamNuvens: { value: new THREE.Vector3(0, 0, 4) },
        uEspalhamentoMultiplo: this.uEspalhamentoMultiplo,
      },
      depthWrite: false,
      depthTest: true,
      transparent: true,
    });

    this.matAtmosfera = new THREE.ShaderMaterial({
      vertexShader: ATMOSFERA_VERT,
      fragmentShader: ATMOSFERA_FRAG,
      uniforms: uniformsDaAtmosfera(),
      // aditiva, face de TRÁS (o desenho clássico do sky-from-space):
      // o fragmento é a SAÍDA do raio da casca, então o caminho
      // integrado é a corda inteira da atmosfera — na face da frente o
      // fragmento É a entrada e o caminho colapsa a zero (medido nesta
      // fase: limbo de 2/255, atmosfera invisível). Sobre o disco os
      // fragmentos de trás morrem no depth da superfície (depthTest
      // true): o que sobra é o anel de limbo, azul-dominante e fino —
      // a dose honesta. Nunca escreve depth.
      // ECLIPSE: a atmosfera RECEBE o fator, amostra a amostra dentro
      // do laço de Nishita. O anel de limbo NÃO fica sempre além da
      // penumbra: ela tem r ≈ 3.400 km e cobre meio disco, e num
      // eclipse RASANTE o cilindro de sombra
      // se deita justamente sobre o limbo, que é onde a casca é
      // brilhante. O cobre de Danjon do eclipse lunar continua nascendo
      // no shader da LUA (o piso umbral da lib), não aqui: com a Lua
      // eclipsando a Terra o piso é neutro por `pisoUmbralDoEclipsador`.
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      depthTest: true,
      transparent: true,
      side: THREE.BackSide,
    });
    // o limbo do ar MEDIDO usa os MESMOS objetos de uniform do
    // O'Neil (o cabeçalho é o mesmo) mais a tabela do espalhamento
    // múltiplo; as duas variantes do ar diferem no shader, na ordem
    // (`vestirVariante`) e na composição: aqui saída = ar + T·fundo, com
    // o alfa = 1 − T da visada (a soma pura deixava o ar baixo da noite,
    // que não emite, transparente — a fresta entre o chão e o arco)
    this.matAtmosferaFunda = new THREE.ShaderMaterial({
      vertexShader: ATMOSFERA_VERT,
      fragmentShader: ATMOSFERA_PROFUNDIDADE_FRAG,
      uniforms: { ...this.matAtmosfera.uniforms, uEspalhamentoMultiplo: this.uEspalhamentoMultiplo },
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      blendEquation: THREE.AddEquation,
      depthWrite: false,
      depthTest: true,
      transparent: true,
      side: THREE.BackSide,
    });
    this.atmosfera = new THREE.Mesh(this.geometria, this.matAtmosfera);
    this.atmosfera.matrixAutoUpdate = false;
    this.atmosfera.renderOrder = 9;

    this.group.add(this.superficie, this.nuvens, this.atmosfera);
    this.vestirVariante();
  }

  dispose() {
    this.disposto = true;
    this.encerrarFusaoDoAr();
    this.ladrilhos?.descartar();
    this.nuvemFina?.descartar();
    this.uNuvemFina.uNuvemFina.value.dispose();
    this.uNuvemFina.uValidadeDaNuvemFina.value.dispose();
    this.group.clear();
    this.geometria?.dispose();
    this.matSuperficie?.dispose();
    this.matNuvens?.dispose();
    this.matAtmosfera?.dispose();
    this.matSuperficieFunda?.dispose();
    this.matNuvensFunda?.dispose();
    this.matNuvensVolume?.dispose();
    this.matAtmosferaFunda?.dispose();
    for (const m of Object.values(this.matsDoArTabelado ?? {})) m.dispose();
    this.arTabelado?.dispose();
    this.uEspalhamentoMultiplo.value?.dispose();
    this.texturas.dispose();
  }
}
