// ============================================================
// A LUA RESOLVIDA (Onda 6, F2b) — o segundo corpo 3D da casa e o
// primeiro SATÉLITE: o regolito que se confere contra uma fotografia.
//
// PROVENIÊNCIA: implementação NOVA. O doador atlas-orbital entra como
// ESPEC apenas — a lei de Lommel-Seeliger e a derivação do C = 4/3 por
// neutralidade de fluxo atravessam de `regolithPhotometryPatch.ts`
// como FÍSICA declarada (o oráculo por QUADRATURA migra traduzido em
// `lua.test.ts`); nenhuma linha de código dele atravessou (doutrina de
// travessia, docs/NORTE.md). O wrapper per-light de lá morreu com o
// motivo: a casa não usa o pipeline de luzes do three — o shader é
// próprio e a única luz direta é o Sol.
//
// A LEI DA SUPERFÍCIE — LOMMEL-SEELIGER, E POR QUE NÃO LAMBERT NEM
// HAPKE. Uma esfera Lambertiana cheia é brilhante no ponto subsolar e
// escurece rumo ao limbo com cos(incidência); a Lua cheia real é um
// DISCO QUASE CHATO com borda dura — um dos poucos fatos fotométricos
// que qualquer pessoa confere contra uma fotografia. A causa é o
// espalhamento simples num meio particulado que se auto-sombreia:
//
//     I/F ∝ μ₀ / (μ₀ + μ),   μ₀ = cos(incidência), μ = cos(emissão)
//
// — o limite de espalhamento único do modelo de Hapke. O Hapke COMPLETO
// (função de fase de partícula, surto de oposição, rugosidade
// macroscópica) é RECUSADO POR DOUTRINA (correção de fato 1 do desenho
// da onda): exige parâmetros MEDIDOS por corpo, e sem eles seria uma
// invenção vestindo nome de física.
//
// O 4/3 É DERIVADO, NÃO AJUSTADO. O fator converte o termo Lambert
// (albedo·μ₀) em LS multiplicando por C/(μ₀+μ), e C sai da exigência de
// neutralidade de fluxo — redistribuir o brilho no disco sem mudar a
// luz total na fase cheia: em fase zero μ = μ₀ no disco inteiro e o
// produto colapsa para a constante C/2 (o disco chato); a média de μ₀
// de Lambert ponderada por área projetada em fase zero é 2/3; logo
// C/2 = 2/3 ⟹ C = 4/3. O oráculo em `lua.test.ts` NÃO lê o 4/3 daqui:
// integra os dois perfis por quadratura, RESOLVE a razão e cobra que o
// literal do GLSL seja o que a integral produziu — valor ajustado a
// olho reprova.
//
// AS QUATRO LEIS de `terra.ts` valem palavra por palavra:
//  1. A LUZ É UM ESCALAR SÓ (D2): `uLuzGanho = ganhoDoGlobo(dUA, política)`
//     multiplica a componente direta e nada mais; SEM piso de ambiente —
//     o lado escuro em `real` é escuro (e a Lua não tem cidade).
//     O dUA é a distância HELIOCÊNTRICA da CADEIA de efeméride da LUA
//     (`posicaoHeliocentrica('moon')` = Terra + geocêntrica) — NUNCA a
//     distância ao pai (~0,0026 UA daria irradiância ~150.000× alta) e
//     NUNCA a da Terra por atalho: o oráculo Europa/Júpiter prometido em
//     `luz.ts` nasce aqui adaptado (razão Lua/Terra ≈ 1 a ±1e-2).
//  2. UM RELÓGIO SÓ (D-E6): o `jd` vem do Director.
//  3. ORIENTAÇÃO MEDIDA: polo + W IAU via `orientacaoDoCorpoNaCena` —
//     a rotação síncrona E a libração já moram nos termos periódicos do
//     W do kernel (não há um "sincronizador" na casa); o oráculo de
//     sub-ponto solar em `lua.test.ts` confere o transform completo.
//  4. CARGA PREGUIÇOSA: textura só desce com o gate armado ou na fase
//     atlas — as vistas oficiais não fazem um fetch.
//
// SEM ATMOSFERA, SEM NUVENS, SEM ESPECULAR: regolito é opaco e fosco —
// o brilho especular d'água da Terra não tem análogo aqui, e um lóbulo
// especular inventado seria exatamente o tipo de "melhoria" que a
// doutrina de honestidade proíbe.
//
// SEM EFEMÉRIDE NÃO HÁ LUA — salvo o PINO DA CODA. O retrato congelado
// não tem satélites; no Atlas, sem rede, a Lua não nasce (o badge já
// conta). No FILME, `centroPinadoPc` é `LUA_PC`: a mesma efeméride das
// 16:00, pré-computada. Sem o pino a câmera raspa um vazio e a Lua
// desenhada (se chegasse tarde) ficaria 59 mil km ao lado. E desde
// 30/08 (item 108) o pino MANDA sobre a efeméride viva, não só sobre a
// ausência dela: a coda mira um lugar pré-computado, então é ele que
// tem de estar lá — qualquer relógio que discorde está errado.
//
// O PONTO FOTOMÉTRICO NASCEU EM 30/08 (item 108, a terceira perna) — e
// a pendência que este cabeçalho carregava ("o ponto das luas é para a
// F8/Onda 7") fechou como ela previa: a cessão da camada
// (`cessaoAlvo`, terra.ts) serviu de graça, e o que a Lua
// precisou trazer de próprio foi a LEI DE FASE dela ([ALLEN76], em
// `planetas/fotometria.ts`) e o LUGAR do ponto.
//
// O QUE ELE CONSERTA, medido: sem ponto, o disco da Lua no fim do filme
// (389 mil km, ~10 px) saía com pico 148 de 255, e SETE das dez fontes
// de fundo do rastro saíam acima dela, a mais viva com 230 — a Lua,
// magnitude −12,7, mais fraca que estrelas de sexta grandeza. (ERRATA de
// 31/08: o texto dizia "dez, entre 166 e 244" — número de uma varredura
// sem MÁXIMO LOCAL, em que oito das dez eram o mesmo borrão sentado no
// halo da Terra, fora do corte por 54 px. O fato não muda.) A causa é de
// UNIDADE, não de filme: o
// globo é exposto "para si" (Sol = 1, `luzDaVisita.ts`) e nessa régua a
// superfície vale o albedo, ~0,12; o ponto é normalizado por `EXPO_M0`,
// a régua em que a estrela vive. Corpo resolvido PEQUENO só carrega o
// fluxo verdadeiro pelo ponto, e é ele que cede quando o disco cresce.
//
// O LUGAR DO PONTO É O DA LUA, e sai daqui — nunca da efeméride da
// camada. Esta classe é a única que conhece o PINO das 16:00, e a
// segunda perna do item 108 provou o preço de duas fontes de posição
// para o mesmo corpo: com um `?jd=` na barra, a camada poria o ponto a
// dezenas de milhares de km do globo. `palco.ts` publica o centro daqui
// em `Planetas.escreverPontoDeCorpo` e a cessão em `escreverCessao`.
//
// PRECISÃO: mesmo desenho da Terra — frame LOCAL em raios, câmera e Sol
// convertidos na CPU (float64); clamps e guardas em todo pow/divisão.
// ============================================================
import * as THREE from 'three';
import { CAMADA_DOS_OCULTADORES } from '../../core/post';
import { AU_KM } from '../../../lib/atlas/elementosOrbitais';
import {
  AU_PARA_PC,
  eclipticaParaEquatorial,
} from '../../../lib/atlas/frameGalactico';
import { BODY_AXES, IAU_ORIENTATIONS } from '../../../lib/atlas/iauOrientation';
import type { PoliticaDeLuz } from '../../../lib/atlas/luz';
import {
  GLSL_LUZ_DA_VISITA,
  escreverLuzDaVisita,
  ganhoDoGlobo,
  uniformsDaLuzDaVisita,
} from '../../../lib/atlas/luzDaVisita';
import {
  PARES_DE_ECLIPSE,
  GLSL_SOMBRA_ECLIPSE,
  criaSombraNaCena,
  resolveSombraNaCena,
} from '../../../lib/atlas/eclipse';
import type { FonteDeEfemerides } from '../planetas/planetas';
import { RAMP_DURATION_MS, stepRampToward } from '../lodStellar';
import { GLSL_NORMAL_DO_MAPA, cessaoAlvo, diametroAparentePx, gateBinario, saltoGuardado } from './corpos';
import {
  CANAL_MAP,
  CANAL_NORMAL,
  type Seguradores,
  TexturasDoCorpo,
  noConeDaTela,
  diametroPedidoPelaTela,
} from './texturas';
import { vezDoCarregador, type MiraDaTela, type OpcoesDeTextura, type TerrenoDoFoco } from './texturas';
import { orientacaoDoCorpoNaCena } from './orientacaoNaCena';
import type { LadrilhosDoCorpo } from './ladrilhosDoCorpo';
import type { VistaDosLadrilhos } from '../../../lib/atlas/gradeDeLadrilhos';
import type { QuadroPorVir } from './terra';
import {
  IndiceDaLua,
  PASTA_DOS_LADRILHOS_DA_LUA,
  criarLadrilhosDaLua,
  type PortaDosLadrilhosDaLua,
} from './ladrilhosDaLua';
import {
  escreverSombraDeEclipse,
  ligarGanhoDoObservador,
  uniformsDeEclipseNeutros,
} from './eclipseNoMaterial';

/** Raio da Lua em pc — BODY_AXES (km, kernel pck00011) pelos
 *  conversores únicos; esfera exata (a = b = c), um raio só. */
export const RAIO_LUA_PC = (BODY_AXES.moon[0] / AU_KM) * AU_PARA_PC;

/**
 * A NORMALIZAÇÃO de Lommel-Seeliger, C = 4/3 — DERIVADA por
 * neutralidade de fluxo (cabeçalho) e cobrada por quadratura no teste.
 * `4 / 3` escrito como conta e não como decimal truncado: o GLSL recebe
 * o literal formatado uma vez, e o oráculo casa o literal com a
 * integral.
 */
export const LS_NORMALIZACAO = 4 / 3;

/** O literal que entra no GLSL — o que o oráculo por quadratura lê. */
export const LS_NORMALIZACAO_GLSL = LS_NORMALIZACAO.toFixed(7);

/**
 * A ESCALA TANGENCIAL DO RELEVO DA LUA — 1,0, ou seja NENHUM ganho.
 *
 * O mapa de normais dela é assado do LDEM do LRO em amplitude FÍSICA
 * (`scripts/data/atlas/gera-normal-de-dem.mjs`): a inclinação que o
 * texel carrega é a inclinação medida do terreno, RMS 6,9° e máxima
 * 40,2°. As luas de Saturno usam 1,2 porque o número é o do projeto do
 * dono; aqui não há de onde tirar um exagero que não seja invenção — e
 * o que ele cobrou foi justamente que a Lua CORRESPONDA ao que se
 * observa.
 */
export const ESCALA_DA_NORMAL_DA_LUA = 1;

// ------------------------------------------------------------
// GLSL — shader PRÓPRIO, padrão da casa (guardas, zero chunk).
// ------------------------------------------------------------

const LUA_VERT = /* glsl */ `
varying vec3 vLocal; // posição na ESFERA UNITÁRIA (o raio mora na matriz)
varying vec2 vUv;
void main() {
  vLocal = position;
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

/**
 * A SUPERFÍCIE DE REGOLITO. Difusa Lommel-Seeliger e NADA mais:
 *
 *     direta = albedo · C · μ₀ / (μ₀ + μ),  C = 4/3 (derivado)
 *
 * μ₀ e μ saturados em [0,1]; o denominador tem piso 1e-4 (a MESMA
 * guarda do espec do doador — no limbo exato μ₀ + μ → 0 e a divisão
 * sem piso explode). O terminador é geométrico: μ₀ = 0 zera o numerador
 * e o lado escuro é escuro — sem piso de ambiente (anti-padrões 3 e 9).
 * `uLuzGanho` multiplica SÓ esta componente direta; não existe outro
 * termo no shader. O ECLIPSE (F2c/D3) entra pelo chunk único da lib e
 * multiplica SÓ a direta, depois do BRDF — na umbra da Terra a direta
 * cai no piso cobre de Danjon (a blood moon), que é o piso umbral
 * exportado pela lib, nunca uma cor inventada aqui.
 */
export const LUA_FRAG = /* glsl */ `
uniform sampler2D uMapaDia;
uniform vec3 uDirSolLocal;  // corpo→Sol, frame LOCAL (unitário)
uniform vec3 uCamLocal;     // câmera no frame local, em raios
uniform float uLuzGanho;    // ganhoDoGlobo(dUA da CADEIA da Lua) — o escalar único
varying vec3 vLocal;
varying vec2 vUv;
vec3 normSeguro(vec3 v) { return v / max(length(v), 1.0e-6); }
${GLSL_SOMBRA_ECLIPSE}
${GLSL_LUZ_DA_VISITA}
${GLSL_NORMAL_DO_MAPA}
void main() {
  // ITEM 140: o relevo da Lua é MEDIDO — a normal vem do mapa do LDEM
  // do LRO. Aqui a silhueta é a da esfera; quem levanta o chão são os
  // ladrilhos (ladrilhosDaLua.ts), com este mesmo texto de luz.
  vec3 n = normalDoMapa(normSeguro(vLocal), vUv);
  vec3 albedo = texture2D(uMapaDia, vUv).rgb;
  vec3 dirCam = normSeguro(uCamLocal - vLocal);
  float mu0 = clamp(dot(n, uDirSolLocal), 0.0, 1.0);
  float mu = clamp(dot(n, dirCam), 0.0, 1.0);
  // Lommel-Seeliger com C derivado por neutralidade de fluxo — o disco
  // cheio é CHATO (mu == mu0 ⇒ fator constante C/2), não Lambertiano.
  float ls = ${LS_NORMALIZACAO_GLSL} * mu0 / max(mu0 + mu, 1.0e-4);
  vec3 sombras = fatorDeEclipse(vLocal, n, dot(n, uDirSolLocal));
  vec3 luzSol = vec3(ls * uLuzGanho) * sombras;
  // ITEM 93: a LANTERNA DE LEITURA entra; a LOGISTICA nao (contrato
  // 4.3). O disco chato de LS e' o fato da foto, e o teto de 1 nao
  // morde o realce de limbo — a borda dura continua dura. A lanterna
  // leva as SOMBRAS junto: sem isso o cobre de Danjon do eclipse lunar
  // viraria um cinza de 15 %. O Sol do LS fica FORA da tradução
  // (luzDoRegolito, R2): já é luz linear, e traduzido escurecia 1,41×.
  gl_FragColor = vec4(
    albedo * luzDoRegolito(luzSol, lanternaDeLeitura(n, dirCam, sombras)), 1.0
  );
}
`;

// ------------------------------------------------------------
// A classe — o molde é `TerraResolvida`; o que não se repete de lá
// (escada, gate, webp, manifest) é IMPORTADO, nunca copiado.
// ------------------------------------------------------------

/** O que o Director entrega por tick — o MESMO quadro da Terra desde
 *  30/08: com o ponto fotométrico, a Lua passou a ter cessão, e a
 *  cessão consome `dtS` e `salto` como as irmãs. */
export interface QuadroDaLua extends MiraDaTela {
  jdTdb: number;
  /** a efeméride viva, ou null — e null aqui significa SEM Lua, salvo
   *  `centroPinadoPc` (o vetor da coda do filme). */
  fonte: FonteDeEfemerides | null;
  /** posição heliocêntrica pinada (pc): a coda usando `LUA_PC`, não um
   *  chute. MANDA sobre a fonte quando existe (item 108); quem o zera
   *  fora do filme é o `palco.ts`. */
  centroPinadoPc?: THREE.Vector3;
  camPosPc: THREE.Vector3;
  screenHPx: number;
  fovDeg: number;
  ligado: boolean;
  /** o Atlas está focado nesta lua (ou no pai dela) — um dos três que
   *  SEGURAM os texels (`Seguradores`, texturas.ts). */
  focoDoAtlas: boolean;
  /** o filme segura este corpo: a câmera dele o vê agora ou vai ver em seguida. */
  pedidoDoRoteiro: boolean;
  politica: PoliticaDeLuz;
  /** a curva `camera.luz` do filme neste quadro (F2b, `kDaLuz`); ausente = 0 */
  luzDoRoteiro?: number;
  /** o quadro em que o filme volta a mostrar a Lua (`QuadroDaTerra.porVir`) */
  porVir?: QuadroPorVir;
  /** o relógio de PAREDE do app em segundos — só a carência da descarga
   *  o consome (`CARENCIA_DA_DESCARGA_S`). */
  tS: number;
  /** dt do quadro em segundos — só a rampa da presença do globo o consome. */
  dtS: number;
  /** px físicos por px CSS — as bordas da cessão são CSS (`QuadroDaTerra.pr`). */
  pr: number;
  /** a câmera SALTOU neste quadro: a presença faz snap em vez de animar. */
  salto: boolean;
}

export interface EstadoDaLua {
  emQuadro: boolean;
  carregando: boolean;
  /** o que já chegou dele (`EstadoNoPalco.passos`) */
  passos?: number;
  /** os ladrilhos da vista que ainda não chegaram (`EstadoNoPalco.faltam`) */
  faltam?: number;
  /** o gate está ARMADO — armado sem `emQuadro` e sem `carregando` é o
   *  fallback frio que o `captura` do Director segura (contrato de
   *  `EstadoDaTerra.gateArmado`, palavra por palavra). */
  gateArmado: boolean;
  raioPc: number;
  /** centro em pc na cena — NaN enquanto não houver efeméride. */
  centroPc: THREE.Vector3;
  diametroPx: number;
  /** `?dbgplan`: a régua do disco, ANTES da presença — só o readout lê */
  alvoDeCessao?: number;
  /** distância heliocêntrica da CADEIA da Lua, em UA — o que o selo e
   *  a busca leem; NaN sem efeméride. */
  rUA: number;
  /**
   * A CESSÃO SUAVE do ponto fotométrico da Lua (item 108), com o mesmo
   * contrato das irmãs: 0 = ponto inteiro, 1 = ponto apagado, o meio é
   * o crossfade. E **1 EXATO sem lugar** (Lua sem efeméride e sem
   * pino): sem posição no mundo o vértice tem de ficar mudo, e a
   * cessão é o interruptor que já existe para isso.
   */
  cede: number;
  /** o relevo e a cor da tela ainda descem (`EstadoDaTerra.chaoPorVir`): a cortina de abertura espera */
  chaoPorVir?: boolean;
  /** a PRESENÇA do globo ainda está ANDANDO rumo ao alvo — o Director
   *  zera a contagem de estabilidade enquanto isto for true. */
  emRampa: boolean;
}

/** O bloco comum de textura, e a porta dos ladrilhos do terreno medido. */
export type OpcoesDaLua = OpcoesDeTextura & { ladrilhos?: PortaDosLadrilhosDaLua };

/**
 * O disco a partir do qual a Lua passa aos ladrilhos, e abaixo do qual volta
 * ao globo (a folga evita ir e vir na borda). Até lá relevo e cor não se leem.
 */
const LADRILHOS_ACIMA_DE_PX = 40;
const GLOBO_ABAIXO_DE_PX = 32;
/** quanto o terreno que falta segura as imagens grandes dos outros corpos (6 Mb/s: a tela do telefone pede ~10 MB) */
export const PASSAGEM_DO_TERRENO_S = 20;
/** quanto o terreno fica parado antes de o refino dos outros corpos (re)começar: um gesto costuma chamar outro */
const REPOUSO_DO_TERRENO_S = 3;
/** quanto o teto do globo espera uma tentativa do índice sem resposta (no relógio do quadro) */
const ESPERA_DO_INDICE_S = 2;
/**
 * Quanto o teto do globo (11 MB no telefone) espera o índice, no relógio de
 * parede desde o primeiro pedido e contando as novas tentativas: com ladrilhos
 * ele não serve, e a 6 Mb/s tirava a linha deles e da Terra por 20 s. Cobre três
 * falhas seguidas (~4 s); se o terreno não volta, a Lua lisa é o que há, e mais
 * espera aqui a deixava borrada até quase o fim da cena.
 */
export const ESPERA_DO_TETO_PELO_INDICE_S = 6;

/** a vista dos ladrilhos no frame da Lua: `delta` = câmera − centro, em pc */
function vistaDaLua(
  delta: THREE.Vector3, eixo: THREE.Vector3, base: readonly THREE.Vector3[],
  meioAngulo: number, fovDeg: number, screenHPx: number
): VistaDosLadrilhos {
  const local = (v: THREE.Vector3, raio: number): [number, number, number] =>
    [v.dot(base[0]!) / raio, v.dot(base[1]!) / raio, v.dot(base[2]!) / raio];
  return {
    posicao: local(delta, RAIO_LUA_PC),
    eixo: local(eixo, 1),
    meioAngulo,
    pxPorRadiano: screenHPx / (2 * Math.tan(THREE.MathUtils.degToRad(fovDeg) / 2)),
  };
}

export class LuaResolvida {
  readonly group = new THREE.Group();

  private readonly centro = new THREE.Vector3(Number.NaN, Number.NaN, Number.NaN);
  private jdEscrito = Number.NaN;
  private fonteEscrita: FonteDeEfemerides | null = null;
  /** o pino também: entrar ou sair do filme na mesma data recalcula */
  private pinoEscrito: THREE.Vector3 | undefined = undefined;
  private rUA = Number.NaN;
  private armado = false;
  /** a PRESENÇA do globo (0..1), rampada rumo a `emQuadro` (terra.ts). */
  private presenca = 0;
  /** um salto que caiu com o globo fora de quadro (`saltoGuardado`) */
  private saltoPendente = false;

  /** a sombra do eclipse (F2c), resolvida no cache de jd/fonte —
   *  scratch único, preenchido por `resolveSombraNaCena` (out-parameter) */
  private readonly sombra = criaSombraNaCena();

  /** o estado das texturas — a casa dele é o pipeline (`texturas.ts`) */
  private readonly texturas: TexturasDoCorpo;
  /** o registro dos três seguradores, REUSADO por tick (M4 da casa) */
  private readonly seguram: Seguradores = { tela: false, foco: false, filme: false };
  private disposto = false;

  private geometria: THREE.SphereGeometry | null = null;
  private superficie: THREE.Mesh | null = null;
  private matSuperficie: THREE.ShaderMaterial | null = null;

  /** a cortina de abertura do filme está baixada: a carga da Lua que enche a
   *  tela pode passar à frente. Só antecipa, nunca escolhe o que se desenha */
  sobCortina = false;
  private readonly indice: IndiceDaLua | null;
  private indicePedidoEmS = Number.NaN;
  private tetoEsperaAteS = Number.NaN;
  private indiceServiu = false;
  private ladrilhos: LadrilhosDoCorpo | null = null;
  private emLadrilhos = false;
  /** a Lua está no quadro só com o terreno, sem o piso do globo */
  private soTerreno = false;
  private quadroDosLadrilhos = 0;
  private vistaGuardada: { de: QuadroPorVir; hPx: number; vista: VistaDosLadrilhos | null } | null = null;
  /** desde quando o terreno tem a passagem na rede (NaN: a Lua não enche a tela; Infinity: já assentou ou venceu) */
  private passagemDesdeS = Number.NaN;
  /** a última vez que o terreno do foco esteve quieto, e a última em que descia */
  private quietoEmS = 0;
  private descendoEmS = 0;
  private readonly opcoes: OpcoesDaLua;

  // rascunhos reusados — zero alocação por quadro (M4 da casa)
  private readonly vX = new THREE.Vector3();
  private readonly vY = new THREE.Vector3();
  private readonly vZ = new THREE.Vector3();
  private readonly vTmp = new THREE.Vector3();
  private readonly vEscala = new THREE.Vector3();
  private readonly vSol = new THREE.Vector3(1, 0, 0);
  private readonly estado: EstadoDaLua;

  /** o estado do último tick, para quem enquadra (a escada, F2b) —
   *  somente leitura; o centro é a referência VIVA. */
  get estadoVivo(): Readonly<EstadoDaLua> {
    return this.estado;
  }

  constructor(opcoes: OpcoesDaLua) {
    this.group.visible = false;
    this.opcoes = opcoes;
    const porta = opcoes.ladrilhos;
    this.indice = porta
      ? new IndiceDaLua([...(porta.origens ?? []), `${opcoes.base}${PASTA_DOS_LADRILHOS_DA_LUA}`], porta.buscar ?? ((url, o) => fetch(url, o)), opcoes.sinal)
      : null;
    // DOIS canais desde o item 140 (`map` e `normal`), na transação
    // única. A dose de VRAM é POR CANAL (`alvoDePixels`), e as duas
    // doses são as de sempre: `map` é canal de ASSUNTO e fica com o 8k
    // de cinema, `normal` é apoio e teta em 4k — a régua nunca foi por
    // corpo. O texto de `alvoDePixels` ainda cita a Lua como o corpo de
    // UM canal; o exemplo envelheceu aqui, a regra não.
    this.texturas = new TexturasDoCorpo({
      corpo: 'moon',
      canais: [CANAL_MAP, CANAL_NORMAL],
      rede: opcoes,
      etiqueta: 'lua',
      // sem textura não há globo — mas desde o item 108 sobra o PONTO
      // fotométrico, que não depende de textura nenhuma: a Lua deixa de
      // ser um mundo e volta a ser o que é de longe, uma luz
      oQueNaoNasce: 'a Lua não nasce',
      aquecer: () => this.group,
      publicar: (porCanal) => {
        this.garantirCasca();
        // o lote é ATÔMICO (texturas.ts): ou vieram os dois, ou nenhum —
        // é o que permite ao shader confiar em `uMapaNormal` sempre que
        // houver casca
        const u = this.matSuperficie!.uniforms;
        u.uMapaDia.value = porCanal.get('map')!;
        u.uMapaNormal.value = porCanal.get('normal')!;
      },
      soltar: () => {
        // quem foi embora da Lua leva junto o terreno, não só os mapas do globo
        this.ladrilhos?.descartar();
        this.ladrilhos = null;
        const u = this.matSuperficie?.uniforms;
        if (!u) return;
        u.uMapaDia.value = null;
        u.uMapaNormal.value = null;
      },
    });
    this.estado = {
      emQuadro: false,
      carregando: false,
      gateArmado: false,
      raioPc: RAIO_LUA_PC,
      centroPc: this.centro,
      diametroPx: Number.NaN,
      rUA: Number.NaN,
      // sem lugar não há ponto: o vértice nasce mudo e a camada nasce
      // com o mesmo 1 no `aCede` dele — os dois lados combinam
      cede: 1,
      emRampa: false,
    };
  }

  /**
   * O TICK — a mesma ordem da Terra: posição (cache por jd E por fonte)
   * → diâmetro aparente → gate → gatilho de textura → matriz e uniforms.
   * SEM efeméride o centro fica NaN, o diâmetro fica NaN, o gate
   * preserva estado e nada entra em quadro — a Lua não existe até a
   * fonte chegar (cabeçalho).
   */
  atualizar(q: QuadroDaLua): EstadoDaLua {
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
      // O PINO MANDA SEMPRE QUE EXISTE, e por isso vem ANTES da fonte
      // (item 108, 30/08). Até aqui ele era o último recurso — só sem
      // efeméride —, e por isso não salvava o quadro quando o relógio do
      // filme era sequestrado por um `?jd=` que o próprio app grava na
      // barra de endereços: a fonte estava viva, na data errada, e o
      // raspão da coda passava por onde a Lua não estava. Quem decide se
      // o pino existe é o `palco.ts`, que o zera fora do filme. Sem
      // eclipse resolvido, pela mesma razão da Terra: a posição é a das
      // 16:00 e a sombra fica neutra, que é a verdade daquela data.
      if (q.centroPinadoPc) {
        this.centro.copy(q.centroPinadoPc);
        this.rUA = this.centro.length() / AU_PARA_PC;
        this.sombra.ativo = false;
      } else if (q.fonte) {
        // a CADEIA heliocêntrica (Terra + geocêntrica) — a lei de luz
        // exige a distância ao SOL, nunca ao pai (contrato de luz.ts)
        const p = q.fonte.posicaoHeliocentrica('moon', q.jdTdb);
        this.rUA = Math.hypot(p.x, p.y, p.z);
        const eq = eclipticaParaEquatorial([p.x, p.y, p.z]);
        this.centro.set(eq[0] * AU_PARA_PC, eq[1] * AU_PARA_PC, eq[2] * AU_PARA_PC);
        // O ECLIPSE (F2c/D3): o par da TABELA (moon ← earth), no MESMO
        // relógio do quadro. O fetch do eclipsador é pelo id DA TABELA,
        // nunca atalho da cadeia de luz — o único 'earth' deste arquivo
        // é o eclipsador.
        const eclipsadorId = PARES_DE_ECLIPSE.moon;
        if (eclipsadorId) {
          const pEcl = q.fonte.posicaoHeliocentrica(eclipsadorId, q.jdTdb);
          resolveSombraNaCena(
            'moon',
            [p.x, p.y, p.z],
            [pEcl.x, pEcl.y, pEcl.z],
            this.sombra
          );
        }
      } else {
        this.rUA = Number.NaN;
        this.centro.set(Number.NaN, Number.NaN, Number.NaN);
        // sem efeméride não há Lua — e não há eclipse: fator neutro
        this.sombra.ativo = false;
      }
    }
    e.rUA = this.rUA;

    const dPc = q.camPosPc.distanceTo(this.centro);
    const diametroPx = diametroAparentePx(RAIO_LUA_PC, dPc, q.screenHPx, q.fovDeg);
    e.diametroPx = diametroPx;

    this.armado = gateBinario(this.armado, diametroPx);

    // OS MESMOS TRÊS SEGURADORES da Terra (lei 4, item 115): tela, foco
    // do Atlas e roteiro do filme; o último a soltar abre a carência.
    this.seguram.tela = this.armado;
    this.seguram.foco = q.focoDoAtlas;
    // a abertura do filme espera a cena inteira com a tela preta: ninguém vê a
    // ordem, e o que ela precisa desce junto em vez de um depois do outro
    const telaApagada = this.sobCortina && q.pedidoDoRoteiro;
    if (this.ladrilhos) {
      this.ladrilhos.noFoco = q.focoDoAtlas;
      this.ladrilhos.telaApagada = telaApagada;
    }
    this.seguram.filme = q.pedidoDoRoteiro;
    const grande = diametroPx > (this.emLadrilhos ? GLOBO_ABAIXO_DE_PX : LADRILHOS_ACIMA_DE_PX);
    const vemAi = grande || q.vizinhoDoAtlas === true || q.focoDoAtlas || q.pedidoDoRoteiro;
    const agoraS = (this.opcoes.ladrilhos?.agora?.() ?? performance.now()) / 1000;
    if (this.indice?.estado === 'nada' && vemAi && q.ligado) {
      if (Number.isNaN(this.indicePedidoEmS)) {
        this.indicePedidoEmS = q.tS;
        this.tetoEsperaAteS = agoraS + ESPERA_DO_TETO_PELO_INDICE_S;
      }
      // no relógio de parede, como os ladrilhos: o do quadro quase para enquanto a
      // página compila, e 5 s de espera viravam 14 debaixo da cortina
      this.indice.pedir(agoraS);
    }
    // o índice que voltou pouco depois do prazo: o teto mal começou e já não serve.
    // Mais tarde ele está quase todo aqui, e termina
    if (this.indice?.estado === 'pronto' && !this.indiceServiu) {
      this.indiceServiu = true;
      if (agoraS < this.tetoEsperaAteS + ESPERA_DO_TETO_PELO_INDICE_S) this.texturas.largarSubida();
    }
    // a PRIMEIRA carga diz o tamanho de verdade: ela já desce no menor degrau, e a
    // fila atende pelo tamanho — com zero a Lua esperava a Terra inteira descer
    const reserva = this.texturas.pronta && this.globoSoDeReserva(q.tS, agoraS);
    // sob a cortina da abertura, com o piso na tela, o teto da Lua que enche o
    // quadro desce antes do dos outros destinos do roteiro; o piso da Lua que
    // toma a tela, em qualquer fase: sem ele não há onde pôr o terreno
    const passa = this.terrenoPassa(q, diametroPx);
    this.texturas.soDeReserva = reserva;
    this.texturas.primeiroNaFila = this.texturas.pronta ? this.sobCortina && diametroPx > q.screenHPx : passa && !telaApagada;
    this.texturas.darPassagemAoTerreno(passa && (reserva || !this.texturas.pronta));
    this.texturas.avisarDoTerreno(this.terrenoDoFoco(q, diametroPx));
    this.texturas.aoTick(
      this.seguram,
      q.tS,
      reserva ? 0 : diametroPedidoPelaTela(diametroPx, RAIO_LUA_PC, this.centro, q),
      !reserva && q.vizinhoDoAtlas === true
    );

    // A LUA TEM LUGAR? (item 225) — posição finita, e NUNCA `q.fonte !==
    // null` sozinho: com o PINO da coda o centro nasce do vetor pré-
    // computado, sem tocar a efeméride, e `efemerides.bin`, o
    // `_meta.json` ou o `import()` do módulo podem cair ou chegar tarde
    // sem que isso apague a Lua que o roteiro já pôs no lugar certo.
    const temLugar = Number.isFinite(this.centro.x);
    // O TERRENO SOZINHO ABRE O FILME (29/12): cobrindo a tela, ele não usa ponto
    // nenhum dos mapas do globo, e a cortina os esperava 2,5 s à toa. Aberta, a
    // Lua fica enquanto houver ladrilho na tela; num salto para outro chão ela
    // espera o piso, como sempre.
    this.soTerreno = !this.texturas.pronta && this.emLadrilhos &&
      (telaApagada ? this.ladrilhos?.cobreATela === true : this.soTerreno && this.ladrilhos?.desenhando === true);
    const emQuadro = this.armado && q.ligado && (this.texturas.pronta || this.soTerreno) && temLugar;
    e.emQuadro = emQuadro;
    e.carregando = this.texturas.carregando && !this.soTerreno;
    e.gateArmado = this.armado;
    this.group.visible = emQuadro;

    // A CESSÃO DO PONTO (item 108) — a conta das irmãs (terra.ts):
    // régua do disco × presença rampada. Sem lugar a Lua não tem ponto
    // nenhum (cessão 1, snap, sem rampa — animar um crossfade a partir
    // de "não existe" seria mentir movimento). O mesh fora de quadro
    // devolve 0 e o ponto fica inteiro: é ele quem mostra a Lua antes
    // dos 4 px do gate.
    const alvo = temLugar ? cessaoAlvo(emQuadro, diametroPx, q.pr) : 1;
    const alvoPresenca = emQuadro ? 1 : 0;
    const estala = q.salto || saltoDeData || this.saltoPendente || !temLugar;
    this.saltoPendente = saltoGuardado(this.saltoPendente, q.salto, emQuadro);
    this.presenca = estala
      ? alvoPresenca
      : stepRampToward(this.presenca, alvoPresenca, q.dtS, RAMP_DURATION_MS);
    e.alvoDeCessao = alvo;
    e.cede = temLugar ? this.presenca * alvo : 1;
    e.emRampa = this.presenca !== alvoPresenca;

    // O FILME VAI MOSTRÁ-LA e ela não está na tela: os ladrilhos daquele quadro
    // são pedidos agora, e no corte já estão na placa (como os da Terra)
    const porVir = q.pedidoDoRoteiro && this.texturas.pronta && this.indice?.estado === 'pronto' &&
      !(emQuadro && noConeDaTela(RAIO_LUA_PC, this.centro, q)) ? this.vistaPorVir(q) : null;
    // com a tela apagada o terreno não espera o piso do globo, que é só a reserva dele
    const desce = emQuadro || (telaApagada && this.armado && q.ligado && temLugar);
    this.emLadrilhos = porVir === null && desce && grande && this.indice?.estado === 'pronto';
    if (this.emLadrilhos) this.garantirCasca();
    if (emQuadro || this.emLadrilhos) this.posicionar(q);
    if (porVir) this.garantirLadrilhos().atualizar(porVir, ++this.quadroDosLadrilhos, this.vSol);
    else if (!this.emLadrilhos) this.ladrilhos?.atualizar(null, ++this.quadroDosLadrilhos, this.vSol);
    // sem prazo: quem desiste de um arquivo é quem o pede (o índice, os ladrilhos),
    // e de uma rede que parou é a cortina (`PARADA_DA_ABERTURA_MS`)
    const temTerreno = this.indice !== null && this.indice.estado !== 'sem';
    e.chaoPorVir = emQuadro && grande && temTerreno && !(this.emLadrilhos && this.ladrilhos?.assentados);
    // à espera do terreno só ele conta: o teto do globo, que desce enquanto o índice
    // não responde, não prende a cortina; no lugar do terreno que falhou, conta
    // conta mesmo fora do quadro: com a tela apagada ele desce antes do globo
    e.faltam = this.emLadrilhos ? (this.ladrilhos?.faltam ?? 0) : 0;
    e.passos = (e.chaoPorVir ? 0 : this.texturas.passos) + (this.ladrilhos?.passos ?? 0);
    return e;
  }

  /**
   * Com os ladrilhos servindo, os mapas do globo ficam no menor degrau: são a
   * reserva do que ainda desce, e os 8192 deles eram ~220 MB de placa para
   * nada. Se os ladrilhos não cobrem a tela no prazo (rede caída, arquivo que
   * falta), o globo volta a pedir o que a tela pede. Com a tela apagada não há
   * prazo enquanto eles chegam: o teto só dividiria a linha com o terreno.
   */
  private globoSoDeReserva(tS: number, agoraS: number): boolean {
    if (!this.indice || this.indice.estado === 'sem') return false;
    if (this.indice.estado !== 'pronto') return agoraS < this.tetoEsperaAteS || this.esperaOIndice(tS);
    const l = this.ladrilhos;
    return !this.emLadrilhos || !l || l.cobreATela || l.levaPorVir || (l.telaApagada && l.chegando);
  }

  private esperaOIndice(tS: number): boolean {
    return this.indice?.estado === 'pedindo' && tS - this.indicePedidoEmS < ESPERA_DO_INDICE_S;
  }

  /**
   * O terreno da Lua que toma a tela (meia altura dela ou mais), ou o piso que o
   * põe nela, ainda desce? Vale uma vez por visita, até assentar ou por `PASSAGEM_DO_TERRENO_S`: girar a Lua
   * depois pede ladrilhos novos, e tirar e devolver a vez dos outros a cada um
   * jogaria fora o que eles já baixaram.
   */
  private terrenoPassa(q: QuadroDaLua, diametroPx: number): boolean {
    if (!this.encheATela(q, diametroPx)) {
      this.passagemDesdeS = Number.NaN;
      return false;
    }
    if (Number.isNaN(this.passagemDesdeS)) this.passagemDesdeS = q.tS;
    if ((this.texturas.pronta && this.emLadrilhos && this.ladrilhos?.assentados) || q.tS - this.passagemDesdeS >= PASSAGEM_DO_TERRENO_S) {
      this.passagemDesdeS = Number.POSITIVE_INFINITY;
    }
    return this.passagemDesdeS !== Number.POSITIVE_INFINITY;
  }

  /**
   * Para o refino dos outros corpos (`FilaDeCargas.avisarDoTerreno`): ao contrário da
   * passagem vale a cada giro, porque só segura arquivo que não começou. O
   * terreno que não aquieta em `PASSAGEM_DO_TERRENO_S` deixa de segurar.
   */
  private terrenoDoFoco(q: QuadroDaLua, diametroPx: number): TerrenoDoFoco {
    const noFoco = q.focoDoAtlas && this.encheATela(q, diametroPx);
    const quieto = this.emLadrilhos && this.ladrilhos?.quietos === true;
    if (!noFoco || quieto) this.quietoEmS = q.tS;
    if (!noFoco || !quieto) this.descendoEmS = q.tS;
    if (!noFoco) return null;
    return q.tS - this.descendoEmS >= REPOUSO_DO_TERRENO_S || q.tS - this.quietoEmS >= PASSAGEM_DO_TERRENO_S
      ? 'quieto' : 'descendo';
  }

  /** a Lua toma meia altura da tela ou mais, e tem terreno a mostrar */
  private encheATela(q: QuadroDaLua, diametroPx: number): boolean {
    return q.ligado && diametroPx > q.screenHPx / 2 && noConeDaTela(RAIO_LUA_PC, this.centro, q) &&
      this.indice !== null && this.indice.estado !== 'sem';
  }

  /** A vista local do quadro por vir (`TerraResolvida.vistaPorVir`), refeita só quando ele muda. */
  private vistaPorVir(q: QuadroDaLua): VistaDosLadrilhos | null {
    const f = q.porVir;
    if (!f || !Number.isFinite(f.jdTdb)) return null;
    if (this.vistaGuardada?.de === f && this.vistaGuardada.hPx === q.screenHPx) return this.vistaGuardada.vista;
    const delta = f.camPosPc.clone();
    if (q.centroPinadoPc) delta.sub(q.centroPinadoPc);
    else if (q.fonte) {
      const p = q.fonte.posicaoHeliocentrica('moon', f.jdTdb);
      const eq = eclipticaParaEquatorial([p.x, p.y, p.z]);
      delta.sub(new THREE.Vector3(eq[0], eq[1], eq[2]).multiplyScalar(AU_PARA_PC));
    } else return null;
    const { colunaX, colunaY, colunaZ } = orientacaoDoCorpoNaCena(IAU_ORIENTATIONS.moon, f.jdTdb);
    const base = [colunaX, colunaY, colunaZ].map((c) => new THREE.Vector3(c[0], c[1], c[2]));
    const vista = vistaDaLua(delta, f.direcaoDaCamera, base, f.meioConeDaTelaRad, f.fovDeg, q.screenHPx);
    const diametroPx = (2 * vista.pxPorRadiano) / Math.hypot(...vista.posicao);
    this.vistaGuardada = { de: f, hPx: q.screenHPx, vista: diametroPx > LADRILHOS_ACIMA_DE_PX ? vista : null };
    return this.vistaGuardada.vista;
  }

  private garantirLadrilhos(): LadrilhosDoCorpo {
    const porta = this.opcoes.ladrilhos!;
    const faixa = porta.telefone ? 'telefone' : this.opcoes.tier() === 'cinema' ? 'cinema' : 'padrao';
    this.ladrilhos ??= criarLadrilhosDaLua({
      pasta: this.indice!.pasta,
      faixa,
      porta,
      superficie: this.superficie!,
      material: this.matSuperficie!,
      fragmentShader: LUA_FRAG,
      vez: vezDoCarregador(this.opcoes.carregarTextura),
    });
    this.ladrilhos.definirFaixa(faixa);
    this.ladrilhos.noFoco = this.seguram.foco;
    this.ladrilhos.telaApagada = this.sobCortina && this.seguram.filme;
    return this.ladrilhos;
  }

  /** matriz + uniforms do quadro — só roda com o mesh em quadro. */
  private posicionar(q: QuadroDaLua) {
    const { colunaX, colunaY, colunaZ } = orientacaoDoCorpoNaCena(
      IAU_ORIENTATIONS.moon,
      this.jdEscrito
    );
    this.vX.set(colunaX[0], colunaX[1], colunaX[2]);
    this.vY.set(colunaY[0], colunaY[1], colunaY[2]);
    this.vZ.set(colunaZ[0], colunaZ[1], colunaZ[2]);

    const sup = this.superficie!;
    sup.matrix
      .makeBasis(this.vX, this.vY, this.vZ)
      .scale(this.vEscala.setScalar(RAIO_LUA_PC))
      .setPosition(this.centro);

    // frame local (CPU em float64): câmera em raios, Sol unitário
    // a exposição da visita (item 91, reescrita no 93): Sol = 1 em
    // `assistida`, E(d) em `real`. Ver `luzDaVisita.ts`.
    const ganho = ganhoDoGlobo(this.rUA, q.politica, q.luzDoRoteiro);
    const dirSol = this.vTmp.copy(this.centro).multiplyScalar(-1);
    const norma = Math.max(dirSol.length(), 1e-30);
    dirSol.multiplyScalar(1 / norma);
    const sLx = dirSol.dot(this.vX);
    const sLy = dirSol.dot(this.vY);
    const sLz = dirSol.dot(this.vZ);

    const delta = this.vTmp.copy(q.camPosPc).sub(this.centro);
    const cLx = delta.dot(this.vX) / RAIO_LUA_PC;
    const cLy = delta.dot(this.vY) / RAIO_LUA_PC;
    const cLz = delta.dot(this.vZ) / RAIO_LUA_PC;

    this.vSol.set(sLx, sLy, sLz);
    const u = this.matSuperficie!.uniforms;
    (u.uDirSolLocal.value as THREE.Vector3).set(sLx, sLy, sLz);
    (u.uCamLocal.value as THREE.Vector3).set(cLx, cLy, cLz);
    u.uLuzGanho.value = ganho;
    // a lanterna de leitura (item 93) — a Lua a recebe, a logística não
    escreverLuzDaVisita(u, q.politica, 0, q.luzDoRoteiro, ganho);
    // a sombra do eclipse (F2c) — o mesmo fio da Terra
    escreverSombraDeEclipse(u, this.sombra, this.vX, this.vY, this.vZ, 0);

    // O TERRENO MEDIDO, em qualquer fase do app: a câmera e o tamanho na tela
    // dizem quais ladrilhos valem, e o globo fica por baixo até eles chegarem.
    if (this.emLadrilhos && q.direcaoDaCamera && q.meioConeDaTelaRad !== undefined) {
      this.garantirLadrilhos().atualizar(
        vistaDaLua(delta, q.direcaoDaCamera, [this.vX, this.vY, this.vZ], q.meioConeDaTelaRad, q.fovDeg, q.screenHPx),
        ++this.quadroDosLadrilhos,
        this.vSol
      );
    } else this.emLadrilhos = false;
  }

  /** geometria + material + mesh, UMA vez, na primeira necessidade. */
  private garantirCasca() {
    if (this.geometria || this.disposto) return;
    this.geometria = new THREE.SphereGeometry(1, 128, 64);
    this.matSuperficie = new THREE.ShaderMaterial({
      vertexShader: LUA_VERT,
      fragmentShader: LUA_FRAG,
      uniforms: {
        uMapaDia: { value: null },
        uMapaNormal: { value: null },
        uRelevoNormal: { value: ESCALA_DA_NORMAL_DA_LUA },
        uDirSolLocal: { value: new THREE.Vector3(1, 0, 0) },
        uCamLocal: { value: new THREE.Vector3(0, 0, 4) },
        uLuzGanho: { value: 1 },
        ...uniformsDaLuzDaVisita(),
        ...uniformsDeEclipseNeutros(),
      },
      // corpo resolvido OPACO: escreve e testa o depth do palco (F0) —
      // é o que faz um trânsito Lua×Terra compor certo por construção
      depthWrite: true,
      depthTest: true,
      transparent: false,
    });
    // o cobre do eclipse lunar com a exposição do observador da curva viva (R1b)
    ligarGanhoDoObservador(this.matSuperficie);
    this.superficie = new THREE.Mesh(this.geometria, this.matSuperficie);
    // globo opaco = ocultador do rascunho do campo (item 47): estrela
    // atrás dele não deposita clarão. Anel/atmosfera/nuvens ficam fora.
    this.superficie.layers.enable(CAMADA_DOS_OCULTADORES);
    this.superficie.matrixAutoUpdate = false;
    this.group.add(this.superficie);
  }

  dispose() {
    this.disposto = true;
    this.texturas.darPassagemAoTerreno(false);
    this.texturas.avisarDoTerreno(null);
    this.group.clear();
    this.geometria?.dispose();
    this.matSuperficie?.dispose();
    this.ladrilhos?.descartar();
    this.texturas.dispose();
  }
}
