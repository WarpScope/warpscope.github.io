// ============================================================
// OS ROCHOSOS RESOLVIDOS (Onda 6, F3+F5) — Mercúrio, Vênus, Marte,
// Fobos, Deimos e as ~17 luas texturadas sob a MESMA lei da Terra e
// da Lua: uma classe genérica parametrizada por corpo, nascida do
// molde da Lua (lua.ts) com os dois ramos de BRDF que a fase pede.
//
// PROVENIÊNCIA: implementação NOVA, como as irmãs. Do doador
// atravessam como ESPEC: a lista dos 7 opt-in de Lommel-Seeliger
// (correção de fato 1 do desenho — aqui só Mercúrio é regolito;
// Vênus, Marte, Fobos e Deimos ficam na Lambert estática do
// doador) e a regra "planeta Lambertiano com textura real".
//
// AS QUATRO LEIS de terra.ts/lua.ts valem palavra por palavra
// (escalar único de luz, relógio do Director, orientação IAU
// medida, carga preguiçosa). O que muda por corpo é DADO:
//
//   - BRDF: 'ls' (Mercúrio + os 5 opt-in da F5 + os 4 da F7 —
//     Vesta, Palas, Hígia, Haumea; o C = 4/3 DERIVADO por
//     quadratura da Lua, importado de lua.ts, nunca redigitado)
//     ou 'lambert'.
//   - FIGURA: esfera ou elipsoide triaxial por BODY_AXES — a
//     escala anisotrópica mora na matriz, como o achatamento da
//     Terra. A NORMAL do elipsoide é o gradiente EXATO no ponto
//     real q = p·(1, c/a, b/a) — (qx, qy·a²/c², qz·a²/b²) —, que no
//     ponto p da esfera unitária (o `vLocal`) é p·(1, a/c, a/b), a
//     mesma conta da Terra. Até 15/10/2026 aplicava-se a²/c² direto
//     em p, e a normal inclinava demais (~9° em Fobos a 45°).
//   - POSIÇÃO: os três planetas têm retrato congelado (o "sem
//     rede" honesto da Terra); Fobos e Deimos, como a Lua, só
//     nascem com a efeméride viva (Kepler composto com Marte —
//     a cadeia de posicaoHeliocentrica).
//   - CESSÃO: os três planetas têm ponto fotométrico na camada
//     (IDS_FOTOMETRIA) e cedem pela régua do disco, pela MESMA
//     `cessaoAlvo` da Terra; Fobos e Deimos, como a Lua, nascem
//     mesh↔nada aos 4 px do gate (pendência MH18, Onda 7).
//   - ECLIPSE: Fobos e Deimos ganharam o par na TABELA da lib
//     (data-only, F3) — a sombra de Marte. Os três planetas não
//     têm par: o fator fica neutro por construção da lib.
//
// VÊNUS É O TOPO DE NUVENS: o mapa é o 4k_venus_atmosphere (o que
// se vê do espaço). A superfície de radar NÃO entra — uma casca
// translúcida sobre ela fingiria enxergar através de 20 km de
// nuvem. A super-rotação das nuvens (4 dias) NÃO é modelada: o
// doador aplicava o 1,03 da Terra a qualquer casca, número sem
// fonte para Vênus — pendência declarada, textura gira com o W
// sólido IAU (retrógrado, que o kernel já carrega).
// ============================================================
import * as THREE from 'three';
import { CAMADA_DOS_OCULTADORES, relevoNoFantasma } from '../../core/post';
import { AU_KM } from '../../../lib/atlas/elementosOrbitais';
import {
  AU_PARA_PC,
  eclipticaParaEquatorial,
} from '../../../lib/atlas/frameGalactico';
import { BODY_AXES, IAU_ORIENTATIONS } from '../../../lib/atlas/iauOrientation';
import type { PoliticaDeLuz } from '../../../lib/atlas/luz';
import {
  GLSL_LUZ_DA_VISITA,
  clareadoDoLadoEscuro,
  escreverLuzDaVisita,
  ganhoDoGlobo,
  uniformsDaLuzDaVisita,
} from '../../../lib/atlas/luzDaVisita';
import {
  AR_DOS_MUNDOS,
  CASCA_DO_AR_FRAG,
  CASCA_DO_AR_VERT,
  GLSL_AR_DOS_MUNDOS,
  SO_ATMOSFERA,
  bordaDoAr,
  filtrarPeloAr,
  uniformsDoAr,
  zDoTopo,
} from '../../../lib/atlas/arDosMundos';
import {
  GLSL_SOMBRA_ECLIPSE,
  PARES_DE_ECLIPSE,
  criaSombraNaCena,
  resolveSombraNaCena,
} from '../../../lib/atlas/eclipse';
import type { FonteDeEfemerides } from '../planetas/planetas';
import { RETRATO_2026 } from '../planetas/retrato2026';
import { RAMP_DURATION_MS, stepRampToward } from '../lodStellar';
import {
  GLSL_ALTURA_DO_ALBEDO,
  GLSL_AMOSTRA_EQUIRETANGULAR,
  GLSL_BUMP_DO_ALBEDO,
  GLSL_FACE_DO_EXOPLANETA,
  GLSL_GRAO_DO_CLOSE,
  GLSL_NORMAL_DO_MAPA,
  GLSL_RUIDO_DE_VALOR,
  GLSL_SOMBRA_DO_HORIZONTE,
  LIMIAR_DO_GATE_PX,
  cessaoAlvo,
  diametroAparentePx,
  escalaDoBumpDoAlbedo,
  gateBinario,
  saltoGuardado,
} from './corpos';
import { LS_NORMALIZACAO_GLSL } from './lua';
import { FRONTEIRAS_DA_CLASSE } from '../../../lib/exoplanetas';
import {
  CANAL_ALTURA,
  CANAL_HORIZONTE,
  CANAL_HORIZONTE2,
  CANAL_MAP,
  CANAL_NORMAL,
  type Seguradores,
  TexturasDoCorpo,
  diametroPedidoPelaTela,
} from './texturas';
import type { MiraDaTela, OpcoesDeTextura } from './texturas';
import {
  componentesNoFrameDoAnel,
  esferaNoPlanetocentrico,
  orientacaoDoCorpoNaCena,
  orientacaoInercialDoAnelNaCena,
} from './orientacaoNaCena';
import { RAIO_SOL_KM } from '../../escala';
import {
  escreverSombraDeEclipse,
  uniformsDeEclipseNeutros,
} from './eclipseNoMaterial';
import { ANEIS_CITADOS, ANEL_PROC_FRAG, ANEL_VERT, FOLGA_DAS_FAIXAS } from './gigante';
import {
  ESCULPIDO_FRAG,
  ESCULPIDO_VERT,
  criaGeometriaEsculpida,
  uniformsDoEsculpido,
  IDS_ESCULPIDOS,
} from './esculpido';
import { PlumasDeEncelado, atividadeDasMares } from './plumas';
import type { QuadroDasPlumas } from './plumas';


/**
 * O LIMIAR DA MALHA DENSA do relevo (`SEGMENTOS_COM_RELEVO`), em px de
 * diâmetro: 12× o gate. Nasceu em 13/08 (F5-2, 64 px; 48 desde a F6-2) como
 * o gate das luas, só para Io/Europa/Ganimedes (37/10/11 px) não nascerem
 * no retrato oficial de Júpiter e as vistas da F4 ficarem bit-idênticas —
 * não por custo. Em 06/10 (F4 do filme solar) deixou de ser gate: a lua
 * pipocava com 48 px e o nome ficava em céu vazio. Hoje toda lua entra no
 * gate da casa (4 px) e este número só troca a esfera da casa pela malha
 * densa — ver `portaoDoRochoso`.
 */
export const LIMIAR_DA_MALHA_DENSA_PX = 48;

/** O que o rochoso desenha: 0 nada, 1 a esfera da casa, 2 a malha densa. */
export type PortaoDoRochoso = 0 | 1 | 2;

/**
 * O PORTÃO DO ROCHOSO (06/10/2026) — dois `gateBinario` em cascata, cada
 * um com a histerese da casa: o corpo entra aos 4 px (sai abaixo de 2) e,
 * dentro dele, a malha densa entra aos 48 px (sai abaixo de 24). Acima de
 * 48 px o desenho é o de antes, bit a bit; entre 4 e 48 a lua cresce de um
 * ponto na esfera de 128×64 com o MESMO deslocamento (a forma de Hipérion
 * mora no mapa de altura: uma esfera lisa estalaria em batata aos 48 px).
 * Só quem tem relevo tem duas malhas; nos outros o 2 desenha o mesmo que o 1.
 */
export function portaoDoRochoso(antes: PortaoDoRochoso, diametroPx: number): PortaoDoRochoso {
  if (!gateBinario(antes > 0, diametroPx)) return 0;
  return gateBinario(antes === 2, diametroPx * (LIMIAR_DO_GATE_PX / LIMIAR_DA_MALHA_DENSA_PX))
    ? 2
    : 1;
}

/** Os dois BRDFs da fase — Lommel-Seeliger (regolito) ou Lambert. */
export type BrdfDoRochoso = 'ls' | 'lambert';

/** A configuração de um corpo rochoso — dado, nunca ramo novo. */
export interface ConfigDoRochoso {
  readonly id: string;
  readonly brdf: BrdfDoRochoso;
  /**
   * S3 (item 134): `esculpido` é o segundo caminho — sem mapa E sem
   * esfera, malha própria com o campo de crateras nos atributos
   * (`esculpido.ts`). É o único que troca a GEOMETRIA.
   */
  readonly superficie?: 'mapa' | 'esculpido';
}

/**
 * OS ROCHOSOS DA F3+F5, na ordem do Sol para fora. A lista é o
 * DADO VIVO que o Director percorre para construir, ticar e
 * descartar — a "lista dos corpos construídos, nunca redigitada"
 * que a escada consulta (director.ts, `podeAproximar`).
 * Vanth/Weywot NÃO entram: sem textura/licença não nasce mesh.
 */
export const ROCHOSOS: readonly ConfigDoRochoso[] = [
  { id: 'mercury', brdf: 'ls' },
  { id: 'venus', brdf: 'lambert' },
  { id: 'mars', brdf: 'lambert' },
  { id: 'phobos', brdf: 'lambert' },
  { id: 'deimos', brdf: 'lambert' },
  { id: 'io', brdf: 'ls' },
  { id: 'europa', brdf: 'ls' },
  { id: 'ganymede', brdf: 'ls' },
  { id: 'callisto', brdf: 'ls' },
  { id: 'mimas', brdf: 'lambert' },
  { id: 'enceladus', brdf: 'ls' },
  { id: 'tethys', brdf: 'lambert' },
  { id: 'dione', brdf: 'lambert' },
  { id: 'rhea', brdf: 'lambert' },
  { id: 'titan', brdf: 'lambert' },
  // Hipérion saiu das esculpidas em 23/09/2026: a forma agora é MEDIDA
  // (Cassini) por mapa de altura, o mesmo caminho de Mimas — ver
  // RELEVO_DA_LUA abaixo.
  { id: 'hyperion', brdf: 'lambert' },
  { id: 'iapetus', brdf: 'lambert' },
  { id: 'miranda', brdf: 'lambert' },
  { id: 'ariel', brdf: 'lambert' },
  { id: 'umbriel', brdf: 'lambert' },
  { id: 'titania', brdf: 'lambert' },
  { id: 'oberon', brdf: 'lambert' },
  { id: 'triton', brdf: 'lambert' },
  { id: 'pluto', brdf: 'lambert' },
  { id: 'charon', brdf: 'lambert' },
  { id: 'ceres', brdf: 'lambert' },
  { id: 'vesta', brdf: 'ls' },
  // Item 151: as seis sem foto de superfície ganharam ilustração por IA
  // (fonte local, `baixa-texturas.mjs`) — nenhuma é mais `procedural`.
  { id: 'pallas', brdf: 'ls' },
  { id: 'hygiea', brdf: 'ls' },
  { id: 'haumea', brdf: 'ls' },
  { id: 'makemake', brdf: 'lambert' },
  { id: 'eris', brdf: 'lambert' },
  { id: 'quaoar', brdf: 'lambert' },
  // Pã saiu das esculpidas em 08/10/2026 (PLAN-LUAS-PEQUENAS.md): a forma
  // agora é MEDIDA (Cassini) por mapa de altura, como a do Hipérion — ver
  // RELEVO_DA_LUA abaixo. Fica no lugar em que estava na lista.
  { id: 'pan', brdf: 'lambert' },
  // As outras seis pequenas de Saturno saíram das esculpidas em 17/10/2026
  // pela receita de Pã (PLAN-LUAS-PEQUENAS.md, E4/E5): a forma MEDIDA no
  // mapa de altura — ver RELEVO_DA_LUA. `lambert` como eram.
  { id: 'daphnis', brdf: 'lambert' },
  { id: 'atlas', brdf: 'lambert' },
  { id: 'prometheus', brdf: 'lambert' },
  { id: 'pandora', brdf: 'lambert' },
  { id: 'janus', brdf: 'lambert' },
  { id: 'epimetheus', brdf: 'lambert' },
  // S3 (item 134) — a esculpida de Saturno que ficou (Febe). `lambert` com o
  // `terminadorSuave` da casa: o disco chato de Lommel-Seeliger é o fato
  // que uma FOTO confere, e a forma dela ainda está na malha.
  // A lista mora em `esculpido.ts` (`IDS_ESCULPIDOS`): uma fonte só.
  ...IDS_ESCULPIDOS.map((id) => ({ id, brdf: 'lambert', superficie: 'esculpido' }) as const),
];

/**
 * O RELEVO POR LUA (item 134/S2) — `span`/`bias` como FRAÇÃO DO RAIO,
 * copiados do `relief.json` do projeto Saturn do dono (menos os que já
 * nascem nesta casa, cada um com a sua nota abaixo). O raio do vértice
 * vira `1 + vies + altura·escala`: o viés é negativo para que a média
 * fique no raio nominal de `BODY_AXES` (a esfera não engorda).
 *
 * SÓ OITO LUAS PORQUE SÓ OITO TÊM MAPA. Cinco saem de modelo de forma
 * MEDIDO (Encélado pelo DEM de Schenk &
 * McKinnon 2024, Mimas, Tétis, Dione e Reia pelos modelos de Weirich et al. 2025 — o de Reia
 * completado nesta casa com as crateras finas que a foto mostra,
 * `relevo-reia.mjs`); Jápeto NÃO TEM DTM público e o relevo dele é gerado por
 * código nesta casa desde o item 230, ancorado no catálogo da IAU e na foto
 * (`relevo-japeto.mjs`) — entra por decisão do dono e é confessado onde o
 * visitante lê (ficha do objeto, seção "a imagem", linha "relevo"), com o
 * texto nascendo em `docs/reference/ASSETS.md`. Hipérion é o sétimo caso
 * (23/09/2026): o mapa de altura é a FORMA MEDIDA inteira (Cassini —
 * Thomas, Joseph & Ansty 2018), não um relevo sobre elipsoide como as
 * outras seis; Pã é o oitavo (08/10/2026), pelo mesmo caminho, e as outras
 * seis pequenas de Saturno vieram atrás dela (17/10/2026). A lista cresceu
 * depois (Fobos, Deimos, Vesta): o título é o de quando havia oito.
 *
 * Mimas puxa 7 % do raio: Herschel é um terço do diâmetro dela, e é essa
 * a foto que o limbo tinha de mostrar e a esfera lisa não mostrava.
 */
export const RELEVO_DA_LUA: Readonly<
  Record<string, { escala: number; vies: number; horizonte?: true | 'soDoRelevo'; normal?: number }>
> = {
  // Mimas (17/10/2026, `completar-corpo` passo 2): o SPC de Weirich et al. 2025 (ICQ Q=512) como RAZÃO sobre
  // `BODY_AXES` (0,947 a 1,019 — Herschel no fundo), pelo caminho de Fobos e Vesta (`capturas/mtd/mimas/gera.mjs`):
  // o mapa do Saturn era o raio menos uma esfera, e a figura entrava duas vezes (a−c de 34 km no limbo, contra 16 do
  // modelo). 'soDoRelevo' pelo motivo de Pã (as paredes de Herschel). `normal: 1`: a inclinação é a medida.
  mimas: { escala: 0.072251, vies: -0.052826, horizonte: 'soDoRelevo', normal: 1 },
  // Encélado (R4, 13/10/2026): assado nesta casa do DEM de 200 m
  // (`gera-normal-de-dem.mjs`), a faixa inteira dele, −2,73 a +2,34 km, ÷ 256,6 km
  // (`escalaEViesDaFaixa`; o juiz do gerador cobra este par).
  enceladus: { escala: 0.01975837879968823, vies: -0.01063912704598597 },
  // Tétis (17/10/2026, `completar-corpo` passo 2, a receita de Mimas): o SPC de Weirich et al. 2025 (ICQ Q=512) com os
  // quatro DTMs regionais costurados, como RAZÃO sobre `BODY_AXES` (0,9812 a 1,0103; `capturas/mtd/tetis/gera.mjs`): o
  // mapa do Saturn tinha o polo quebrado e a figura entrava duas vezes (a−c de 24,2 km, contra 11,7 do modelo).
  // 'soDoRelevo' pelo motivo de Pã e de Mimas (as paredes de Odisseu e de Ithaca no terminador). `normal: 1`.
  tethys: { escala: 0.02891, vies: -0.018613, horizonte: 'soDoRelevo', normal: 1 },
  // Dione (17/10/2026, `completar-corpo` passo 2, a receita de Mimas): o SPC de Weirich et al. 2025 (ICQ Q=512) com os
  // quatro DTMs regionais costurados, como RAZÃO sobre `BODY_AXES` (0,9910 a 1,0066; `capturas/mtd/dione/gera.mjs`): o
  // mapa do Saturn era a faixa de ±55° esticada até os polos, e a figura entrava duas vezes (a−c de 6,7 km, contra 3,9
  // do modelo). 'soDoRelevo' pelo motivo de Pã e de Mimas (as paredes dos chasmata no terminador). `normal: 1`.
  dione: { escala: 0.01558, vies: -0.008983, horizonte: 'soDoRelevo', normal: 1 },
  // S2b — Reia e Jápeto entram por ORDEM DELE (02/09): "queremos o relevo
  // sobressaído, sabemos que Reia não é uma esfera, ela é acidentada".
  // Reia (PLAN-REIA.md): o DTM medido da Cassini (Weirich et al. 2025) + as crateras finas pela foto
  // (`relevo-reia.mjs`); a faixa do byte, −7 a +6 km, ÷ 765 km (`escalaEVies`).
  // Jápeto (item 230): a faixa do byte de `relevo-japeto.mjs`, −14 a +22 km (`escalaEVies`).
  rhea: { escala: 0.01699346405228758, vies: -0.009150326797385621 },
  iapetus: { escala: 0.04827678691162666, vies: -0.018774306021188143 },
  // Hipérion (23/09/2026): a forma MEDIDA inteira (Cassini — Thomas, Joseph
  // & Ansty 2018) mora no mapa de altura, raio 0,689805 a 1,367691 de
  // 135 km (`BODY_AXES.hyperion` continua a esfera — a razão fica no
  // relevo, não no eixo); os poços saem da pintura por IA (confessado na
  // ficha). `horizonte`: pede também os dois mapas de horizonte e o
  // Lambert escurece o Sol dentro dos poços (GLSL_SOMBRA_DO_HORIZONTE).
  hyperion: { escala: 0.677886, vies: -0.310195, horizonte: true },
  // Pã (08/10/2026, PLAN-LUAS-PEQUENAS.md, a versão F aprovada por ele): a
  // forma MEDIDA inteira (Cassini — Thomas, Joseph & Ansty 2018) no mapa de
  // altura, raio 0,740482 a 1,450393 de 14 km (`BODY_AXES.pan`) — a grade
  // radial 512×256 suavizada a 1° de arco —, mais o relevo fino das fotos
  // da Cassini e as crateras (confessados na ficha). `horizonte`: os dois
  // mapas, como o Hipérion — a crista é uma aba que faz sombra no núcleo,
  // e sem eles o núcleo abaixo dela acende. Mas SÓ DO RELEVO ('soDoRelevo',
  // o portão 2 de `uHorizonte`, `sombraSoDoRelevo`): o mapa mede o
  // horizonte sobre o plano RADIAL e o grampeia em ≥ 0, e em Pã a
  // superfície chega a 65° desse plano (as encostas da aba). Com o teste
  // cru, todo ponto com o Sol abaixo do plano radial apagava — e a encosta
  // inclinada para o Sol estava acesa: 12 % dos pixels acesos na pose norte
  // da Cassini (N1867604669) e 16 % na rasante saíam pretos, uma lua escura
  // na borda que a foto não tem. Só Pã usa este modo; o Hipérion segue com
  // o teste cru.
  pan: { escala: 0.709911, vies: -0.259518, horizonte: 'soDoRelevo' },
  // Dafnis, Atlas, Prometeu, Pandora, Jano e Epimeteu (17/10/2026, PLAN-LUAS-PEQUENAS.md E4/E5): a receita de Pã — a
  // forma MEDIDA inteira (Thomas, Joseph & Ansty 2018, a grade radial 512×256 no referencial da IAU, suavizada a 1° de
  // arco por direção) como RAZÃO sobre a esfera de `BODY_AXES` (`capturas/luas-pequenas/seis/gera.mjs`); o disco de
  // Atlas vai de 0,61 a 1,60 raio, a batata de Prometeu de 0,61 a 1,68. Sem relevo fino nem cratera inventada: o que se
  // vê é só o modelo (a pintura e as crateras das fotos são a etapa seguinte). 'soDoRelevo' pelo motivo de Pã: a
  // superfície passa de 30° do plano radial em 4 % (Jano) a 51 % (Atlas). `normal: 1`: a inclinação é a medida.
  daphnis: { escala: 0.768044, vies: -0.295736, horizonte: 'soDoRelevo', normal: 1 },
  atlas: { escala: 0.987905, vies: -0.388491, horizonte: 'soDoRelevo', normal: 1 },
  prometheus: { escala: 1.070744, vies: -0.388247, horizonte: 'soDoRelevo', normal: 1 },
  pandora: { escala: 0.683621, vies: -0.268572, horizonte: 'soDoRelevo', normal: 1 },
  janus: { escala: 0.435357, vies: -0.237657, horizonte: 'soDoRelevo', normal: 1 },
  epimetheus: { escala: 0.53307, vies: -0.235401, horizonte: 'soDoRelevo', normal: 1 },
  // Fobos e Deimos (15/10/2026, `completar-corpo` passo 2): a forma MEDIDA
  // inteira, Fobos pelo modelo de Gaskell (3,1 milhões de placas), Deimos
  // pelo de Thomas (grade de 5°, suavizada a 2° de arco) — mas pelo caminho
  // de Mimas, não pelo de Pã: `BODY_AXES` segue o elipsoide do pck00011
  // (também converte a latitude do sub-ponto que se compara com o Horizons),
  // e o mapa guarda a RAZÃO forma ÷ elipsoide na direção planetocêntrica
  // (Fobos 0,888 a 1,170; Deimos 0,682 a 1,188) —
  // `capturas/fobos-deimos/etapa2/gera.mjs`. 'soDoRelevo' pelo motivo de Pã:
  // a superfície passa de 30° do elipsoide em 6 % de Fobos e 11 % de Deimos
  // (Stickney, as pontas, a grande bacia do sul de Deimos), e com o teste cru
  // essas encostas viradas para o Sol apagariam. `normal: 1`: a normal é a
  // inclinação medida (ou inventada com a estatística medida), sem o 1,2 de
  // Saturno, que a realçava 20 %.
  phobos: { escala: 0.282252, vies: -0.111937, horizonte: 'soDoRelevo', normal: 1 },
  deimos: { escala: 0.506607, vies: -0.318369, horizonte: 'soDoRelevo', normal: 1 },
  // Vesta (16/10/2026, `completar-corpo` passos 2 a 5): saiu de NORMAL_MEDIDA. A forma MEDIDA (o SPC da equipe de
  // gravidade da Dawn, NAIF) como RAZÃO sobre `BODY_AXES` (0,904 a 1,066 — Rheasilvia e o pico central no contorno),
  // pelo caminho de Fobos; a normal e os horizontes são a figura desse SPC com o fino do DTM da DLR
  // (`capturas/vesta/etapa2/gera.mjs`). 'soDoRelevo' pelo motivo de Pã: 6,8 % da superfície passa de 30° do plano
  // radial (as escarpas de Rheasilvia e Veneneia). `normal: 1`: a inclinação é a medida, sem o 1,2 de Saturno.
  vesta: { escala: 0.162515, vies: -0.096244, horizonte: 'soDoRelevo', normal: 1 },
};

/**
 * A MALHA DENSA que o deslocamento exige. A esfera de 128×64 da casa tem
 * 1,4° por segmento no equador — larga demais para uma cratera de 130 km
 * aparecer NO LIMBO, que é o defeito que a S2 conserta. 256×128 iguala o
 * nível `ultra` dele e amostra o mapa de 1024 px a 4:1.
 *
 * DOIS NÍVEIS, NÃO OS TRÊS DELE: desde 06/10 a lua é desenhada a partir
 * de 4 px, e abaixo de `LIMIAR_DA_MALHA_DENSA_PX` ela usa a esfera de
 * 128×64 da casa (um quarto dos vértices), deslocada pelo mesmo mapa. A
 * densa só nasce quando a lua passa dos 48 px (`portaoDoRochoso`).
 */
const SEGMENTOS_COM_RELEVO: readonly [number, number] = [256, 128];

/** A escala TANGENCIAL do mapa de normais — o 1,2 dele (`normalScale`). */
const ESCALA_DA_NORMAL_DO_RELEVO = 1.2;

/**
 * A NORMAL MEDIDA (item 141) — os corpos cujo relevo vem de DEM público
 * e entra SÓ NA LUZ. É o caminho que a Lua estreou no item 140, agora em
 * Mercúrio, Marte, Ceres, Plutão e Caronte (Vesta passou a `RELEVO_DA_LUA`
 * em 16/10/2026):
 * `scripts/data/atlas/gera-normal-de-dem.mjs` assa o
 * mapa de normais em AMPLITUDE FÍSICA (a inclinação do texel é a
 * inclinação medida do terreno) e o shader o consome pelo frame
 * tangente.
 *
 * A DIFERENÇA PARA `RELEVO_DA_LUA`: lá o mapa de ALTURA também desloca
 * vértice, e por isso a malha engrossa e a silhueta muda. Aqui NADA
 * desloca vértice — a silhueta segue a do elipsoide exato de
 * `BODY_AXES`, a esfera continua a de 128x64, e o que o mapa faz é
 * girar a normal para o Sol desenhar sombra DENTRO da cratera. Em
 * Mercúrio e Marte o relevo real é milésimo do raio — a faixa INTEIRA de
 * altura de Mercúrio mede 9,6 km (medida na grade de 720 do DEM) num raio de
 * 2439, e a de Marte 29 km num raio de 3396; deslocar vértice não
 * mudaria pixel de limbo e custaria a malha densa.
 *
 * OS DOIS DA DAWN (Ceres e Vesta) têm uma diferença que Mercúrio e Marte
 * não têm: o elipsoide de `BODY_AXES` deles NÃO é quase-esfera (Ceres
 * 487,3×446, Vesta 289×280×229), e `normalDoCorpo` já desenha essa
 * figura. Por isso o gerador subtrai o raio do elipsoide da casa antes
 * de derivar — o que vai para o mapa é o relevo SOBRE a bola desenhada,
 * e não a bola outra vez. Em Vesta a figura global valia ~8° de rampa,
 * que é mais do que todo o relevo dela.
 *
 * OS DOIS DA NEW HORIZONS (Plutão e Caronte, 01/10/2026) têm uma
 * diferença que os quatro de antes não têm: o DEM de 300 m é PARCIAL.
 * Plutão tem relevo medido em ~45 % do globo (o hemisfério do sobrevoo e
 * a calota norte) e Caronte em ~44 % (o hemisfério voltado para Plutão);
 * o resto é relevo INVENTADO por código (02/10/2026, `relevo-inventado.mjs`):
 * uma colcha de pedaços do terreno medido do mesmo tipo, posta onde o mapa
 * geológico das fotos da aproximação põe cada terreno e costurada ao medido
 * sem parede nem linha; a ficha confessa (ASSETS.md). Fonte do medido:
 * Schenk et al. 2018 (Icarus 314, 400 e 315, 124).
 *
 * O valor é a ESCALA TANGENCIAL, e é 1 — nenhum ganho. As luas de
 * Saturno usam 1,2 porque o número é o do projeto do dono; aqui a
 * amplitude já é a medida, e exagerá-la seria voltar a inventar.
 */
export const NORMAL_MEDIDA: Readonly<Record<string, number>> = {
  mercury: 1,
  mars: 1,
  ceres: 1,
  pluto: 1,
  charon: 1,
};

/** o maior raio de cada malha esculpida, em `a` — medido uma vez por id */
const picoEsculpido = new Map<string, number>();

/**
 * O RAIO MÁXIMO DA MALHA DESENHADA, em unidades de `a` (`BODY_AXES[id][0]`)
 * — o solo de verdade, que é a régua do piso da câmera do Atlas
 * (`K_PISO_DO_CORPO`, `atlasRig.ts`). Três figuras:
 *  · elipsoide (o caso comum): o maior semieixo sobre `a`;
 *  · relevo de vértice (`RELEVO_DA_LUA`): o vértice anda até
 *    `1 + viés + escala` (o byte mais alto do mapa, `ROCHOSO_VERT_RELEVO`)
 *    — Hipérion chega a 1,368a, Jápeto a 1,030a;
 *  · esculpida (`esculpido.ts`): a figura mora na geometria, e o pico é
 *    o vértice mais longe do centro, medido na própria malha.
 * Corpo fora de `BODY_AXES` devolve 1.
 */
export function fatorDoRaioMaximo(id: string): number {
  const eixos = BODY_AXES[id];
  const maiorEixo = eixos ? Math.max(...eixos) / eixos[0] : 1;
  const relevo = RELEVO_DA_LUA[id];
  if (relevo) return maiorEixo * (1 + relevo.vies + relevo.escala);
  if (!IDS_ESCULPIDOS.includes(id)) return maiorEixo;
  let pico = picoEsculpido.get(id);
  if (pico === undefined) {
    const geo = criaGeometriaEsculpida(id);
    const pos = geo.getAttribute('position');
    pico = 0;
    for (let i = 0; i < pos.count; i++) {
      pico = Math.max(pico, Math.hypot(pos.getX(i), pos.getY(i), pos.getZ(i)));
    }
    geo.dispose();
    picoEsculpido.set(id, pico);
  }
  return maiorEixo * pico;
}

/** Raios do corpo em pc — BODY_AXES (a fonte única) pelos
 *  conversores únicos; nenhum literal novo de comprimento. */
export function raiosDoRochosoPc(id: string): { a: number; c: number; b: number } {
  const [aKm, bKm, cKm] = BODY_AXES[id];
  return {
    a: (aKm / AU_KM) * AU_PARA_PC,
    c: (cKm / AU_KM) * AU_PARA_PC,
    b: (bKm / AU_KM) * AU_PARA_PC,
  };
}

/**
 * A posição heliocêntrica em UA (eclíptica J2000): efeméride viva
 * quando há fonte; o RETRATO congelado quando não há E o corpo é
 * planeta (o estado honesto do "sem rede", idêntico ao da camada);
 * null para lua sem fonte (não há luas no retrato — o contrato da
 * Lua, palavra por palavra).
 */
export function posicaoDoRochosoUA(
  id: string,
  jdTdb: number,
  fonte: FonteDeEfemerides | null
): { x: number; y: number; z: number } | null {
  if (fonte && Number.isFinite(jdTdb)) {
    return fonte.posicaoHeliocentrica(id, jdTdb);
  }
  const v = (RETRATO_2026 as Record<string, { vetorUA: readonly number[] }>)[id];
  return v ? { x: v.vetorUA[0], y: v.vetorUA[1], z: v.vetorUA[2] } : null;
}

// ------------------------------------------------------------
// GLSL — os dois BRDFs, shaders próprios no padrão da casa.
// ------------------------------------------------------------

export const ROCHOSO_VERT = /* glsl */ `
varying vec3 vLocal; // posição na ESFERA UNITÁRIA (a figura mora na matriz)
varying vec2 vUv;
void main() {
  vLocal = position;
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

/**
 * O VERTEX DO RELEVO (item 134/S2) — deslocamento RADIAL por mapa de
 * altura, a receita dele (`moonMaterials.ts`): raio = 1 + viés +
 * altura·escala, com os dois em fração do raio. Fica num shader SEPARADO
 * do `ROCHOSO_VERT` de propósito: quem não tem relevo continua com o
 * vertex de sempre, sem sampler nem multiplicação a mais, e o A/B do
 * corpo sem relevo é bit-idêntico por construção.
 *
 * `texture2D` no vertex é leitura de nível 0 (GLSL ES 1.00 não aceita
 * viés de mip no estágio de vértice) — é o que se quer: o deslocamento
 * tem de ser o MESMO para todo vértice, venha a câmera de onde vier, ou
 * a silhueta pulsaria com a distância.
 */
const ROCHOSO_VERT_RELEVO = /* glsl */ `
uniform sampler2D uMapaAltura;
uniform vec2 uRelevo;  // (escala, viés) em fração do raio — relief.json dele
varying vec3 vLocal;   // posição DESLOCADA, ainda em raios de a
varying vec2 vUv;
void main() {
  vUv = uv;
  float h = texture2D(uMapaAltura, uv).r;
  vLocal = position * (1.0 + uRelevo.y + h * uRelevo.x);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(vLocal, 1.0);
}
`;

const GLSL_NORMAL_ELIPSOIDE = /* glsl */ `
// gradiente exato do elipsoide no ponto p da esfera unitária (antes da
// escala): uNormalEsc = (1, a/c, a/b) — esfera ⇒ (1,1,1) exato
vec3 normalDoCorpo(vec3 p, vec3 esc) { return normSeguro(p * esc); }
`;

/**
 * LAMBERT — Vênus, Marte, Fobos, Deimos e as luas sem opt-in de
 * regolito: difusa cos(incidência) e nada mais (a esfera Lambertiana
 * estática do doador). O eclipse entra pelo chunk único da lib, SÓ
 * na direta, depois do BRDF.
 *
 * ITEM 93 — a superfície Lambert dos rochosos é uma das três famílias
 * que o contrato manda pôr sob a logística do Eyes (§4.3), e todas as
 * famílias daqui recebem a lanterna de leitura. Em `real` os dois
 * uniformes são 0 e o fragmento devolve o Lambert cru de antes.
 */
export const ROCHOSO_LAMBERT_FRAG = /* glsl */ `
uniform sampler2D uMapaDia;
uniform vec3 uDirSolLocal;  // corpo→Sol, frame LOCAL (unitário)
uniform vec3 uCamLocal;     // câmera no frame local, em raios de a
uniform float uLuzGanho;    // ganhoDoGlobo(dUA da CADEIA) — o escalar único
uniform float uClareado;    // clareadoDoLadoEscuro (só Jápeto, só na assistida)
uniform vec3 uNormalEsc;    // (1, a/c, a/b): gradiente do elipsoide em p
uniform vec3 uEscalaLocal;  // (1, c/a, b/a): ponto real do elipsoide
varying vec3 vLocal;
varying vec2 vUv;
vec3 normSeguro(vec3 v) { return v / max(length(v), 1.0e-6); }
${GLSL_NORMAL_ELIPSOIDE}
${GLSL_SOMBRA_ECLIPSE}
${GLSL_LUZ_DA_VISITA}
${GLSL_AMOSTRA_EQUIRETANGULAR}
${GLSL_ALTURA_DO_ALBEDO}
${GLSL_BUMP_DO_ALBEDO}
${GLSL_NORMAL_DO_MAPA}
${GLSL_SOMBRA_DO_HORIZONTE}
${GLSL_RUIDO_DE_VALOR}
${GLSL_GRAO_DO_CLOSE}
// O chão escuro clareado: o fator sai do brilho da REGIÃO (o nível de ~3° do
// mapa), não do pixel, e por isso o contraste e a cor de cada cratera ficam os
// do mapa. A curva é monótona: o escuro nunca passa o claro.
float fatorDoClareado() {
  if (uClareado <= 0.0) return 1.0;
  float nivel = log2(float(textureSize(uMapaDia, 0).x) / 128.0);
  float y = dot(textureLod(uMapaDia, vUv, nivel).rgb, vec3(0.2126, 0.7152, 0.0722)) / 0.09;
  return 1.0 + uClareado / (1.0 + y * y * y);
}
// Vênus, Marte, Titã e Plutão (arDosMundos.ts); nos outros o bloco não existe
#ifdef COM_AR
${GLSL_AR_DOS_MUNDOS}
#endif
void main() {
  vec3 n = normalDoCorpo(vLocal, uNormalEsc);
  vec3 nGeo = n;
  vec3 pElip = vLocal * uEscalaLocal;
  // o nível e a cor já vêm assados no mapa (régua dos mapas, reguaDosMapas.ts)
  vec3 albedo = amostraEquiretangular(uMapaDia, vUv).rgb;
  // B2: com mapa de relevo, a normal vem MEDIDA e o bump do albedo
  // não entra — seriam duas fontes para a mesma cratera. B1 é o
  // substituto de quem não tem mapa (uRelevoNormal == 0).
  n = uRelevoNormal > 0.0
    ? normalDoMapa(n, vUv)
    : normalComBumpDoAlbedo(n, pElip, alturaDoAlbedo(albedo));
  // E: o grão do close, DEPOIS da normal — o ruído não é relevo
  albedo *= graoDoClose(vUv, vLocal);
  albedo *= fatorDoClareado();
  // o horizonte assado: o relevo tapa SÓ a direta; o céu visível SÓ a
  // lanterna (1 exato sem o portão)
  float sombraRelevo = sombraDoHorizonte(nGeo, vUv, uDirSolLocal);
  // portão 2 (horizonte: 'soDoRelevo'): o relevo só tapa o Sol ACIMA do
  // plano radial — abaixo dele quem decide é a normal (ver RELEVO_DA_LUA.pan)
  if (uHorizonte > 1.5) sombraRelevo = sombraSoDoRelevo(nGeo, vUv, uDirSolLocal);
  float ndotlGeo = dot(n, uDirSolLocal);
  vec3 sombras = fatorDeEclipse(pElip, n, ndotlGeo);
  vec3 luzSol = vec3(terminadorSuave(ndotlGeo)) * uLuzGanho * sombras;
  luzSol *= sombraRelevo;
  vec3 fill = lanternaDeLeitura(n, normSeguro(uCamLocal - pElip), sombras);
  fill *= visibilidadeDoCeu(vUv);
  gl_FragColor = vec4(albedo * luzDoGlobo(luzSol, fill), 1.0);
#ifdef COM_AR
  gl_FragColor.rgb = arSobreODisco(gl_FragColor.rgb, nGeo, normSeguro(uCamLocal - pElip), pElip);
#endif
}
`;

/**
 * LOMMEL-SEELIGER — Mercúrio, os 5 opt-in da F5 e os 4 da F7
 * (Vesta/Palas/Hígia + Haumea, só o BRDF): a MESMA lei, com o
 * C = 4/3 importado da Lua (a derivação por quadratura mora em
 * lua.test.ts e cobre TODOS os consumidores — o literal é UM só).
 *
 * ITEM 93 — AQUI NÃO ENTRA A LOGÍSTICA, e é decisão do contrato (§4.3):
 * o disco chato de LS é o fato que se confere contra uma fotografia, e
 * o Eyes, que usa Phong até na Lua, é PIOR nisto. Entra só a LANTERNA
 * DE LEITURA, e ela chega junto com o teto de 1 — que não morde o
 * realce de limbo do LS, então o disco não perde a borda
 * dura que o define. O Sol do LS fica FORA da tradução (`luzDoRegolito`,
 * R2): ele já é luz linear, e traduzido saía 1,41× mais escuro que o Lambert.
 */
export const ROCHOSO_LS_FRAG = /* glsl */ `
uniform sampler2D uMapaDia;
uniform vec3 uDirSolLocal;
uniform vec3 uCamLocal;
uniform float uLuzGanho;
uniform vec3 uNormalEsc;
uniform vec3 uEscalaLocal;
varying vec3 vLocal;
varying vec2 vUv;
vec3 normSeguro(vec3 v) { return v / max(length(v), 1.0e-6); }
${GLSL_NORMAL_ELIPSOIDE}
${GLSL_SOMBRA_ECLIPSE}
${GLSL_LUZ_DA_VISITA}
${GLSL_AMOSTRA_EQUIRETANGULAR}
${GLSL_ALTURA_DO_ALBEDO}
${GLSL_BUMP_DO_ALBEDO}
${GLSL_NORMAL_DO_MAPA}
${GLSL_SOMBRA_DO_HORIZONTE}
${GLSL_RUIDO_DE_VALOR}
${GLSL_GRAO_DO_CLOSE}
void main() {
  vec3 n = normalDoCorpo(vLocal, uNormalEsc);
  vec3 nGeo = n;
  vec3 pElip = vLocal * uEscalaLocal;
  // o nível e a cor já vêm assados no mapa (régua dos mapas, reguaDosMapas.ts)
  vec3 albedo = amostraEquiretangular(uMapaDia, vUv).rgb;
  // B2: com mapa de relevo, a normal vem MEDIDA e o bump do albedo
  // não entra — seriam duas fontes para a mesma cratera. B1 é o
  // substituto de quem não tem mapa (uRelevoNormal == 0).
  n = uRelevoNormal > 0.0
    ? normalDoMapa(n, vUv)
    : normalComBumpDoAlbedo(n, pElip, alturaDoAlbedo(albedo));
  // E: o grão do close, DEPOIS da normal — o ruído não é relevo
  albedo *= graoDoClose(vUv, vLocal);
  vec3 dirCam = normSeguro(uCamLocal - pElip);
  float mu0 = clamp(dot(n, uDirSolLocal), 0.0, 1.0);
  float mu = clamp(dot(n, dirCam), 0.0, 1.0);
  float ls = ${LS_NORMALIZACAO_GLSL} * mu0 / max(mu0 + mu, 1.0e-4);
  vec3 sombras = fatorDeEclipse(pElip, n, mu0);
  vec3 luzSol = vec3(ls * uLuzGanho) * sombras;
  // o horizonte assado, o mesmo da Lambert (Vesta, 16/10/2026, a primeira LS com
  // forma medida): o relevo tapa só a direta, o céu visível só a lanterna — e
  // sem o portão (uHorizonte = 0) os dois valem 1 exato
  float sombraRelevo = sombraDoHorizonte(nGeo, vUv, uDirSolLocal);
  if (uHorizonte > 1.5) sombraRelevo = sombraSoDoRelevo(nGeo, vUv, uDirSolLocal);
  luzSol *= sombraRelevo;
  vec3 fill = lanternaDeLeitura(n, dirCam, sombras) * visibilidadeDoCeu(vUv);
  gl_FragColor = vec4(albedo * luzDoRegolito(luzSol, fill), 1.0);
}
`;

/** quantas fraturas o gelo tem (arcos de círculo máximo) */
export const LINHAS_DO_GELO = 12;

/**
 * PROCEDURAL (F6) — o −3 inventado do doador, declarado. Sem mapa:
 * albedo = cor-base + ruído 3 oitavas. Lambert + eclipse como as irmãs
 * — e, no item 93, a MESMA logística e a MESMA lanterna do Lambert
 * texturado: o que separa este shader do outro é de onde vem o albedo,
 * nunca o modelo de luz.
 *
 * A FACE DOS EXOPLANETAS ROCHOSOS (13/11/2026) mora neste mesmo ramo, que
 * estava sem consumidor desde o item 151: com `uFace.x` > 0 o albedo, o
 * relevo e o brilho próprio saem de {@link GLSL_FACE_ROCHOSA}; com 0 (o
 * padrão de `uniformsDaFace`) é o −3 de sempre, letra por letra. A luz é
 * a mesma nos dois — só a cor da estrela (`uCorDaLuz`) entra a mais.
 */
const GLSL_FACE_ROCHOSA = /* glsl */ `
// rochoso: (planícies de lava velha, crateras, cadeias, bacias grandes);
// gelado: (—, crateras, sujeira, —) — tudo de 0 a 1, menos as bacias (0 a 3)
uniform vec4 uMundo;
uniform vec3 uAlbedoMar; // a cor das planícies de lava velha (basalto)
// as fraturas do gelo, sorteadas na CPU pela semente (\`linhasDoGelo\`):
// (eixo do círculo máximo, largura) e (centro do trecho, força)
uniform vec4 uLinhas[${LINHAS_DO_GELO}];
uniform vec4 uTrechos[${LINHAS_DO_GELO}];

// UMA OITAVA DE CRATERAS (p em unidades da célula; \`escala\` = a célula em
// raios do planeta; densidade = a chance de a célula ter uma). O raio sai
// de uma lei de potência dentro da oitava — N(>r) ∝ r⁻², muitas pequenas e
// poucas grandes, a das superfícies velhas do sistema solar —, e como cada
// oitava dobra a frequência com a mesma ocupação por célula, a lei continua
// entre elas. A idade (sorteada; quase todas velhas) gasta a borda e rasa a
// bacia; a nova clareia o chão e o entorno. O centro fica a um raio da
// borda da própria célula e o material ejetado passa dela no máximo meia
// célula: as 8 células do lado do ponto bastam
void oitavaDeCrateras(vec3 p, float densidade, float escala, inout float h, inout float fresco) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  vec3 lado = step(0.5, f) * 2.0 - 1.0;
  for (int k = 0; k < 8; k++) {
    float fk = float(k);
    vec3 c = vec3(mod(fk, 2.0), mod(floor(fk * 0.5), 2.0), floor(fk * 0.25)) * lado;
    vec3 cel = i + c;
    vec3 s = hash33(cel);
    if (s.x > densidade) continue;
    float r = min(0.1 * inversesqrt(1.0 - 0.96 * s.y), 0.45);
    vec3 centro = c + r + (1.0 - 2.0 * r) * fract(s.yzx * 31.7 + s.zxy * 7.3);
    float d = length(f - centro) / r;
    if (d > 1.6) continue;
    float nova = (1.0 - s.z) * (1.0 - s.z) * (1.0 - s.z);
    float idade = 1.0 - nova;
    float bacia = d < 1.0 ? max(d * d - 1.0, -0.75) * mix(0.45, 0.22, idade) : 0.0;
    float x = (d - 1.0) / mix(0.18, 0.35, idade);
    h += (bacia + mix(0.14, 0.035, idade) * exp(-x * x)) * r * escala;
    fresco += nova * (1.0 - smoothstep(0.7, 1.6, d));
  }
}

// as quatro oitavas (cada uma 2,3× menor), e cada uma some antes de a
// célula ficar menor que uns 5 pixels: sem isso a borda das pequenas virava
// chuvisco — eram os pontinhos acesos no terminador
void crateras(vec3 q, float densidade, float f0, int oitavas, float fundura, float pix, out float h, out float fresco) {
  h = 0.0;
  fresco = 0.0;
  float f = f0;
  for (int o = 0; o < 4; o++) {
    if (o >= oitavas) break;
    float some = 1.0 - smoothstep(0.06, 0.2, pix * f);
    if (some > 0.0) {
      float ho = 0.0;
      float fo = 0.0;
      oitavaDeCrateras(q * f, densidade, fundura / f, ho, fo);
      h += ho * some;
      fresco += fo * some;
    }
    f *= 2.3;
  }
}

// A ROCHA NUA: planaltos e terras baixas num ruído dobrado (os contornos
// deixam de ser bolhas), planícies de lava velha enchendo o que é baixo —
// muitas no mundo quente e grande, quase nenhuma no pequeno e morno —, uma a
// três bacias de impacto grandes com anéis, serras e rugas, e as crateras,
// raras onde a lava cobriu e acumuladas onde o chão é velho
void rochaNua(vec3 p, vec3 q, float grao, float pix, out vec3 cor, out float h) {
  float d1 = ruido(q * 1.2) - 0.5;
  float d2 = ruido(q * 1.2 + 5.2) - 0.5;
  vec3 dobra = vec3(d1, d2, d1 - d2);
  float terras = fbm(q * 1.5 + dobra * 1.6, 4);
  float mancha = ruido(q * 4.5 + 2.0);
  float alto = smoothstep(0.47, 0.63, terras);
  float nivel = mix(0.22, 0.56, uMundo.x);
  float mar = (1.0 - smoothstep(nivel - 0.05, nivel + 0.07, terras + 0.08 * (mancha - 0.5)));
  float bacia = 0.0;
  float anel = 0.0;
  for (int i = 0; i < 3; i++) {
    if (float(i) >= uMundo.w) break;
    vec3 s = hash33(uSemente * 1.37 + float(i) * 11.3);
    vec3 eixo = normalize(s * 2.0 - 0.999);
    float raio = 0.22 + 0.3 * fract(s.x * 7.13);
    float a = acos(clamp(dot(p, eixo), -1.0, 1.0)) / raio + 0.1 * dobra.y;
    bacia = max(bacia, 1.0 - smoothstep(0.8, 1.0, a));
    float x1 = (a - 1.0) / 0.07;
    float x2 = (a - 1.55) / 0.09;
    anel += exp(-x1 * x1) + 0.4 * exp(-x2 * x2);
  }
  mar = max(mar, bacia * smoothstep(0.25, 0.5, uMundo.x));
  float crista = 1.0 - abs(2.0 * ruido(q * 3.3 + dobra * 2.2) - 1.0);
  float cadeia = pow(crista, 6.0) * uMundo.z;
  float idade = mix(1.0, 0.2, mar) * (0.4 + 1.2 * mancha);
  float hc;
  float fresco;
  crateras(q, min(0.8 * uMundo.y * uMundo.y * idade, 0.6), 2.0, 4, 1.0, pix, hc, fresco);
  vec3 terra = uAlbedoBase * mix(0.8, 1.2, alto) * (0.82 + 0.36 * grao);
  cor = mix(terra, uAlbedoMar * (0.88 + 0.24 * grao), mar);
  cor *= mix(1.0, 0.85, bacia * (1.0 - mar));
  // o chão da cratera mais escuro e a borda mais clara: com a estrela
  // alta o relevo some, e a cratera ainda se lê pela cor
  cor *= (1.0 + 0.6 * min(fresco, 1.0)) * (1.0 + clamp(hc * 60.0, -0.3, 0.2));
  h = mix(
    0.012 * terras + 0.004 * cadeia + 0.0015 * anel - 0.004 * bacia,
    0.012 * nivel + 0.0012 * cadeia - 0.004 * bacia,
    mar
  ) + hc;
}

// O GELO (o mundo gelado inteiro; no temperado, onde o chão fica abaixo do
// degelo): claro, liso e de poucas crateras rasas — o gelo relaxa —, riscado
// pelas LINEAE de Europa: rachaduras de maré em arcos de círculo máximo,
// longas, em várias direções, uma faixa escura de sal e poeira com a crista
// clara no meio; manchas de terreno caótico, a rede fina entre as linhas e
// geada nova nos polos. As linhas são só cor (o relevo de uma linha de um
// pixel virava tracejado), e a largura nunca fica abaixo de pixel e meio:
// longe, ela esmaece em vez de piscar
void superficieDeGelo(vec3 p, vec3 q, float grao, float pix, out vec3 cor, out float h) {
  float mancha = fbm(q * 2.4 + 11.0, 3);
  float caos = smoothstep(0.6, 0.7, fbm(q * 1.7 + 4.0, 2));
  float lin = 0.0;
  float crista = 0.0;
  for (int k = 0; k < ${LINHAS_DO_GELO}; k++) {
    float x = abs(dot(p, uLinhas[k].xyz) + 0.04 * (mancha - 0.5));
    float largura = uLinhas[k].w;
    float w = max(largura, 1.5 * pix);
    float forca = smoothstep(-0.1, 0.35, dot(p, uTrechos[k].xyz)) * (largura / w) * uTrechos[k].w;
    lin = max(lin, (1.0 - smoothstep(0.3 * w, w, x)) * forca * 0.75);
    crista = max(crista, (1.0 - smoothstep(0.0, 0.3 * w, x)) * forca);
  }
  float fino = pow(1.0 - abs(2.0 * ruido(q * 13.0 + mancha * 4.0) - 1.0), 16.0) * (1.0 - smoothstep(0.03, 0.08, pix * 13.0));
  float hc;
  float fresco;
  crateras(q, uMundo.y, 3.0, 2, 0.5, pix, hc, fresco);
  vec3 limpo = vec3(0.8, 0.84, 0.9) * (0.94 + 0.08 * grao) * mix(0.96, 1.04, mancha);
  vec3 sujo = mix(vec3(0.62, 0.5, 0.42), vec3(0.46, 0.33, 0.25), uMundo.z);
  // o terreno escuro (as regiões velhas de Ganimedes): mais no mundo sujo
  float escuro = uMundo.z * smoothstep(0.5, 0.58, mancha + 0.05 * (grao - 0.5));
  float s = 0.9 * lin + caos * (0.35 + 0.5 * mancha) * (0.4 + 0.6 * uMundo.z) + 0.35 * fino + 0.55 * escuro;
  cor = mix(limpo, sujo * (0.85 + 0.3 * grao), clamp(s, 0.0, 1.0));
  cor = mix(cor, vec3(0.86, 0.89, 0.94), 0.5 * crista);
  float calota = smoothstep(0.78, 0.92, abs(p.y) + 0.06 * (mancha - 0.5));
  cor = mix(cor, vec3(0.9, 0.92, 0.95), 0.8 * calota);
  cor *= 1.0 + 0.3 * min(fresco, 1.0);
  h = 0.003 * (mancha - 0.5) + 0.0015 * caos * (grao - 0.5) + hc;
}

// A LAVA: crosta escura e irregular, rachada por fendas incandescentes (o
// ruído "de crista" dobrado, em duas escalas — nada de células regulares).
// A fenda tem a temperatura do lugar e a cor sai de Planck: vermelho-escuro
// perto da fusão, laranja e amarelo onde é mais quente; ela alarga e abre
// em lagos perto do ponto embaixo da estrela. O magma embaixo está sempre
// perto da fusão, então na noite as fendas fundas ainda brilham, em brasa
void faceDeLava(vec3 q, float T, float grao, out vec3 cor, out float h, out vec3 brilho) {
  vec3 dobra = vec3(fbm(q * 2.0, 3), fbm(q * 2.0 + 5.2, 3), fbm(q * 2.0 + 9.7, 3)) - 0.5;
  vec3 qw = q * 4.0 + dobra * 1.6;
  float Tv = T * (0.92 + 0.16 * ruido(q * 2.6 + 1.7));
  float calor = clamp((Tv - 1100.0) / max(uFace.y - 1100.0, 1.0), 0.0, 1.0);
  float r1 = 1.0 - abs(2.0 * fbm(qw, 4) - 1.0);
  float r2 = 1.0 - abs(2.0 * fbm(qw * 2.6 + 3.1, 3) - 1.0);
  float c2 = calor * calor;
  float w1 = mix(0.035, 0.12, c2 * c2);
  float fenda = smoothstep(1.0 - w1, 1.0 - 0.25 * w1, r1);
  float fina = smoothstep(1.0 - 0.45 * w1, 1.0 - 0.1 * w1, r2) * smoothstep(0.3, 0.7, calor);
  // perto do ponto embaixo da estrela a crosta se parte em jangadas que
  // boiam num lago aberto
  float lago = smoothstep(0.93, 1.0, calor + 0.1 * (ruido(qw * 0.6) - 0.5)) * smoothstep(0.6, 0.8, r2);
  float aberto = max(max(fenda, 0.8 * fina), lago);
  float Tfenda = max(Tv, 1150.0 + 300.0 * r1) * mix(0.9, 1.0, aberto);
  brilho = brilhoNaTela(mix(0.55 * Tv, Tfenda, aberto));
  cor = vec3(0.035, 0.03, 0.028) * (0.6 + 0.8 * grao) * (1.0 - 0.8 * aberto);
  h = (1.0 - aberto) * (0.003 * (0.6 + 0.4 * r2) + 0.002 * (grao - 0.5));
}

// albedo, altura (fração do raio) e brilho próprio de um rochoso. uFace.x:
// 1 temperado (gelo onde o chão fica abaixo do degelo), 2 quente (rocha
// nua: dentro da zona habitável a água se perde), 4 gelado (só gelo); a
// lava é o quente cujo ponto embaixo da estrela passa da fusão. Os ramos
// são por planeta (uniformes): ninguém paga pelo que não tem
void faceRochosa(vec3 p, vec3 dirSol, out vec3 albedo, out float altura, out vec3 brilho) {
  vec3 q = p + uSemente;
  float pix = length(fwidth(p));
  float grao = fbm(q * 24.0, 2);
  float T = temperaturaLocal(p, dirSol);
  brilho = vec3(0.0);
  if (uFace.y > ${FRONTEIRAS_DA_CLASSE.lavaSubestelarK.toFixed(1)}) {
    faceDeLava(q, T, grao, albedo, altura, brilho);
    return;
  }
  bool soGelo = uFace.x > 3.5;
  albedo = vec3(0.0);
  altura = 0.0;
  if (!soGelo) rochaNua(p, q, grao, pix, albedo, altura);
  if (uFace.x < 1.5 || soGelo) {
    float frio = soGelo ? 1.0 : (1.0 - smoothstep(250.0, 290.0, T + 90.0 * (fbm(q * 3.1, 3) - 0.5)));
    if (frio > 0.0) {
      vec3 gelo;
      float alturaDoGelo;
      superficieDeGelo(p, q, grao, pix, gelo, alturaDoGelo);
      albedo = mix(albedo, gelo, frio);
      altura = mix(altura, alturaDoGelo, frio);
    }
  }
}
`;

export const ROCHOSO_PROC_FRAG = /* glsl */ `
uniform vec3 uAlbedoBase;
uniform vec3 uDirSolLocal;
uniform vec3 uCamLocal;
uniform float uLuzGanho;
uniform vec3 uNormalEsc;
uniform vec3 uEscalaLocal;
varying vec3 vLocal;
varying vec2 vUv;
vec3 normSeguro(vec3 v) { return v / max(length(v), 1.0e-6); }
${GLSL_NORMAL_ELIPSOIDE}
${GLSL_SOMBRA_ECLIPSE}
${GLSL_LUZ_DA_VISITA}
${GLSL_RUIDO_DE_VALOR}
${GLSL_BUMP_DO_ALBEDO}
${GLSL_FACE_DO_EXOPLANETA}
${GLSL_FACE_ROCHOSA}
void main() {
  vec3 n = normalDoCorpo(vLocal, uNormalEsc);
  vec3 pElip = vLocal * uEscalaLocal;
  vec3 albedo;
  vec3 brilho = vec3(0.0);
  // o relevo imaginado não faz sombra: sem um teto pela esfera lisa, a
  // parede virada para a estrela acendia além do terminador (o −3 de
  // sempre nunca chega a 2, e o min o deixa bit a bit igual)
  float teto = 2.0;
  if (uFace.x > 0.5) {
    float altura;
    faceRochosa(normSeguro(vLocal), uDirSolLocal, albedo, altura, brilho);
    teto = 2.5 * dot(n, uDirSolLocal) + 0.02;
    n = normalComBumpDoAlbedo(n, pElip, altura);
  } else {
    float g = 0.5 * ruido(vLocal * 3.0) + 0.3 * ruido(vLocal * 7.0) + 0.2 * ruido(vLocal * 15.0);
    albedo = uAlbedoBase * (0.72 + 0.56 * g);
  }
  float ndotlGeo = min(dot(n, uDirSolLocal), teto);
  vec3 sombras = fatorDeEclipse(pElip, n, ndotlGeo);
  vec3 luzSol = vec3(terminadorSuave(ndotlGeo)) * uLuzGanho * sombras;
  vec3 fill = lanternaDeLeitura(n, normSeguro(uCamLocal - pElip), sombras);
  gl_FragColor = vec4(albedo * luzDoGlobo(luzSol, fill) * uCorDaLuz + brilho, 1.0);
}
`;

/**
 * OS UNIFORMES DA FACE — o padrão é "sem face" (o −3 de sempre, luz
 * branca), e só o exoplaneta escreve outra coisa (`world/exoplanetas.ts`).
 * O `uBumpAlbedo` é o do chunk do relevo fingido, aqui a escala do relevo
 * imaginado.
 */
export function uniformsDaFace(): Record<string, THREE.IUniform> {
  return {
    uFace: { value: new THREE.Vector4(0, 0, 0, 0) },
    uSemente: { value: new THREE.Vector3() },
    uCorDaLuz: { value: new THREE.Vector3(1, 1, 1) },
    uEstrela: { value: new THREE.Vector2(5772, 1) },
    uBrilho: { value: new THREE.Vector3(0, 1, 1) },
    uMundo: { value: new THREE.Vector4(0, 0, 0, 0) },
    uAlbedoMar: { value: new THREE.Vector3() },
    uLinhas: { value: Array.from({ length: LINHAS_DO_GELO }, () => new THREE.Vector4()) },
    uTrechos: { value: Array.from({ length: LINHAS_DO_GELO }, () => new THREE.Vector4()) },
  };
}

/**
 * AS FRATURAS DO GELO de um planeta, sorteadas UMA vez na CPU pela semente
 * (no shader, o sorteio por pixel custava um terço do quadro do mundo
 * gelado): para cada uma, o eixo do círculo máximo e a largura (0,004 a
 * 0,012 raio), e o centro do trecho onde ela aparece com a força.
 */
export function linhasDoGelo(semente: readonly [number, number, number]): { linhas: THREE.Vector4[]; trechos: THREE.Vector4[] } {
  // mulberry32 com a semente: o mesmo planeta, as mesmas fraturas
  let a = Math.floor(semente[0] * 1000 + semente[1] * 7919 + semente[2] * 104729) >>> 0;
  const sorteio = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const direcao = () => {
    const z = 2 * sorteio() - 1;
    const f = 2 * Math.PI * sorteio();
    const r = Math.sqrt(1 - z * z);
    return [r * Math.cos(f), z, r * Math.sin(f)] as const;
  };
  const linhas: THREE.Vector4[] = [];
  const trechos: THREE.Vector4[] = [];
  for (let k = 0; k < LINHAS_DO_GELO; k++) {
    linhas.push(new THREE.Vector4(...direcao(), 0.004 + 0.008 * sorteio()));
    trechos.push(new THREE.Vector4(...direcao(), 0.5 + 0.5 * sorteio()));
  }
  return { linhas, trechos };
}

// A tabela de cores-base do −3 inventado (haumea/makemake/eris/quaoar/
// pallas) saiu no item 151: as cinco ganharam ilustração por IA e
// nenhuma ROCHOSOS entra mais como `superficie: 'procedural'` — sem
// config nenhuma nesse ramo, a tabela não tinha mais leitor (§6).

// ------------------------------------------------------------
// A classe — o molde é a Lua; o que a Terra tem a mais (cessão,
// retrato) entra como ramo de DADO (planeta × lua), nunca cópia.
// ------------------------------------------------------------

/** O que o Director entrega por tick. */
export interface QuadroDoRochoso extends MiraDaTela {
  jdTdb: number;
  fonte: FonteDeEfemerides | null;
  camPosPc: THREE.Vector3;
  screenHPx: number;
  fovDeg: number;
  ligado: boolean;
  /** o Atlas está focado neste corpo (ou na lua dele) — um dos três que
   *  SEGURAM os texels (`Seguradores`, texturas.ts). */
  focoDoAtlas: boolean;
  /** o filme segura este corpo: a câmera dele o vê agora ou vai ver em seguida. */
  pedidoDoRoteiro: boolean;
  politica: PoliticaDeLuz;
  /** a curva `camera.luz` do filme neste quadro (F2b, `kDaLuz`); ausente = 0 */
  luzDoRoteiro?: number;
  /** o filme no ar desenha os jatos de Encélado do jeito dele (`pedeJatosDoFilme`); ausente = não */
  jatosDoFilme?: boolean;
  /** o relógio de PAREDE do app em segundos — só a carência da descarga
   *  o consome (`CARENCIA_DA_DESCARGA_S`). */
  tS: number;
  /** os três de PLANETA (a cessão suave, D5); luas ignoram. */
  dtS: number;
  /** px físicos por px CSS — as bordas da cessão são CSS (`QuadroDaTerra.pr`). */
  pr: number;
  salto: boolean;
}

export interface EstadoDoRochoso {
  emQuadro: boolean;
  carregando: boolean;
  /** o que já chegou dele (`EstadoNoPalco.passos`) */
  passos?: number;
  gateArmado: boolean;
  cede: number;
  emRampa: boolean;
  raioPc: number;
  centroPc: THREE.Vector3;
  diametroPx: number;
  /** `?dbgplan`: a régua do disco, ANTES da presença — só o readout lê */
  alvoDeCessao?: number;
  /** distância heliocêntrica da CADEIA, em UA; NaN sem posição. */
  rUA: number;
}

/** O bloco comum de textura (`OpcoesDeTextura`) mais a ficha do corpo —
 *  a classe é genérica, o `config` é o que a instancia. */
export interface OpcoesDoRochoso extends OpcoesDeTextura {
  config: ConfigDoRochoso;
}

/** Quanto a malha de 128 gomos fica por dentro da esfera (a flecha da corda). */
const FLECHA_DA_ESFERA = Math.cos(Math.PI / 128);

export class RochosoResolvido {
  readonly group = new THREE.Group();

  private readonly config: ConfigDoRochoso;
  private readonly raioA: number;
  private readonly razaoC: number; // c/a
  private readonly razaoB: number; // b/a
  /** planeta ⇒ retrato congelado de fallback + cessão do ponto (D5) */
  private readonly ehPlaneta: boolean;

  private readonly centro = new THREE.Vector3(Number.NaN, Number.NaN, Number.NaN);
  private jdEscrito = Number.NaN;
  private fonteEscrita: FonteDeEfemerides | null = null;
  private rUA = Number.NaN;
  /** a PRESENÇA do globo (0..1), rampada rumo a `emQuadro` (terra.ts). */
  private presenca = 0;
  /** um salto que caiu com o globo fora de quadro (`saltoGuardado`) */
  private saltoPendente = false;
  private portao: PortaoDoRochoso = 0;

  /** a sombra do eclipse (F3: Fobos/Deimos ← Marte), no cache de
   *  jd/fonte — scratch único (out-parameter), como nas irmãs */
  private readonly sombra = criaSombraNaCena();

  /** o estado das texturas — a casa dele é o pipeline (`texturas.ts`) */
  private readonly texturas: TexturasDoCorpo;
  /** o registro dos três seguradores, REUSADO por tick (M4 da casa) */
  private readonly seguram: Seguradores = { tela: false, foco: false, filme: false };
  private disposto = false;

  private geometria: THREE.BufferGeometry | null = null;
  /** a malha densa do relevo — só nasce na primeira vez que o portão dá 2 */
  private geometriaDensa: THREE.BufferGeometry | null = null;
  private superficie: THREE.Mesh | null = null;
  /** o interruptor da ficha: o relevo FINGIDO da cor do mapa (B1),
   *  desligado por padrão (item 144: "desfazer o relevo inventado") */
  private relevoDaCorLigado = false;
  private matSuperficie: THREE.ShaderMaterial | null = null;
  private geoAnel: THREE.RingGeometry | null = null;
  private anel: THREE.Mesh | null = null;
  private matAnel: THREE.ShaderMaterial | null = null;
  /** a casca do ar — só os mundos com ficha em `AR_DOS_MUNDOS` */
  private ar: THREE.Mesh | null = null;
  private matAr: THREE.ShaderMaterial | null = null;
  private readonly bordaDoAr = { altura: 0, zNaBeira: 0, forca: 1, raioDoTopo: 1 };
  /** S4 (item 134): só Encélado tem jatos — ver `plumas.ts`. */
  private plumas: PlumasDeEncelado | null = null;
  /** o quadro das plumas, REUSADO (zero alocação por tick, M4 da casa) */
  private quadroDasPlumas: QuadroDasPlumas | null = null;
  /** o tier VIVO, lido na hora (a mesma regra da textura): a dose de
   *  grãos da pluma é alocação, e alocação lê o tier antes de alocar. */
  private readonly tier: OpcoesDoRochoso['tier'];
  private readonly mRx = new THREE.Matrix4().makeRotationX(-Math.PI / 2);

  // rascunhos reusados — zero alocação por quadro (M4 da casa)
  private readonly vX = new THREE.Vector3();
  private readonly vY = new THREE.Vector3();
  private readonly vZ = new THREE.Vector3();
  private readonly vAnelX = new THREE.Vector3();
  private readonly vAnelY = new THREE.Vector3();
  private readonly vAnelZ = new THREE.Vector3();
  private readonly vTmp = new THREE.Vector3();
  private readonly vSol = new THREE.Vector3();
  private readonly vEscala = new THREE.Vector3();
  private readonly estado: EstadoDoRochoso;

  /** o estado do último tick — somente leitura; o centro é VIVO. */
  get estadoVivo(): Readonly<EstadoDoRochoso> {
    return this.estado;
  }

  /** a luz de uma fonte distante através do ar deste mundo (`filtrarPeloAr`),
   *  multiplicada em `luz`; `direcao` é a unitária câmera → fonte, na cena */
  filtrarPeloAr(direcao: THREE.Vector3, raioAngular: number, luz: [number, number, number]) {
    if (!this.ar || !this.matAr || !this.group.visible) return;
    const d = this.vTmp.set(direcao.dot(this.vX), direcao.dot(this.vY), direcao.dot(this.vZ));
    filtrarPeloAr(this.config.id, this.matAr.uniforms.uCamLocal.value as THREE.Vector3, d, raioAngular, luz);
  }

  /** o id da casa ('mercury'…'deimos') — o Director registra por ele. */
  get id(): string {
    return this.config.id;
  }

  /** planeta (retrato + cessão do ponto) × lua (sem fonte, não nasce). */
  get planeta(): boolean {
    return this.ehPlaneta;
  }

  constructor(opcoes: OpcoesDoRochoso) {
    this.config = opcoes.config;
    const { a, c, b } = raiosDoRochosoPc(this.config.id);
    this.raioA = a;
    this.razaoC = c / a;
    this.razaoB = b / a;
    this.ehPlaneta = this.config.id in RETRATO_2026;
    this.tier = opcoes.tier;
    this.group.visible = false;
    this.texturas = new TexturasDoCorpo({
      corpo: this.config.id,
      // superfície PROCEDURAL não tem imagem para pedir: lista vazia, e
      // o corpo nasce pronto no primeiro gatilho sem tocar a rede
      canais:
        this.config.superficie !== undefined && this.config.superficie !== 'mapa'
          ? []
          : RELEVO_DA_LUA[this.config.id]?.horizonte
            ? [CANAL_MAP, CANAL_ALTURA, CANAL_NORMAL, CANAL_HORIZONTE, CANAL_HORIZONTE2]
            : this.config.id in RELEVO_DA_LUA
              ? [CANAL_MAP, CANAL_ALTURA, CANAL_NORMAL]
              : this.config.id in NORMAL_MEDIDA
                ? [CANAL_MAP, CANAL_NORMAL]
                : [CANAL_MAP],
      rede: opcoes,
      oQueNaoNasce: 'o corpo não nasce',
      aquecer: () => this.group,
      publicar: (porCanal) => {
        this.garantirCasca();
        const u = this.matSuperficie!.uniforms;
        const tex = porCanal.get('map');
        if (tex) {
          u.uMapaDia.value = tex;
          // o tamanho anotado na carga (texturas.ts): o bitmap já pode ter
          // subido e fechado, e a imagem fechada mede 0×0. Nuvem e névoa
          // ficam no zero: o grão do close é de chão
          if (!SO_ATMOSFERA.has(this.config.id)) {
            (u.uTamanhoDoMapa.value as THREE.Vector2).set(
              (tex.userData.largura as number | undefined) ?? 0,
              (tex.userData.altura as number | undefined) ?? 0
            );
          }
        }
        // o lote é ATÔMICO (texturas.ts): ou veio inteiro, ou nenhum —
        // cinco com horizonte, três com relevo de vértice, dois com
        // normal medida (item 141), um no resto
        const alt = porCanal.get('height');
        if (alt) u.uMapaAltura.value = alt;
        const nrm = porCanal.get('normal');
        if (nrm) u.uMapaNormal.value = nrm;
        const hor = porCanal.get('horizon');
        if (hor) u.uMapaHorizonte.value = hor;
        const hor2 = porCanal.get('horizon2');
        if (hor2) u.uMapaHorizonte2.value = hor2;
      },
      soltar: () => {
        const u = this.matSuperficie?.uniforms;
        if (!u) return;
        u.uMapaDia.value = null;
        (u.uTamanhoDoMapa.value as THREE.Vector2).set(0, 0);
        u.uMapaAltura.value = null;
        u.uMapaNormal.value = null;
        u.uMapaHorizonte.value = null;
        u.uMapaHorizonte2.value = null;
      },
    });
    this.estado = {
      emQuadro: false,
      carregando: false,
      gateArmado: false,
      cede: 0,
      emRampa: false,
      raioPc: a,
      centroPc: this.centro,
      diametroPx: Number.NaN,
      rUA: Number.NaN,
    };
  }

  /**
   * O TICK — a mesma ordem das irmãs: posição (cache por jd E fonte)
   * → diâmetro aparente → gate → gatilho de textura → matriz e
   * uniforms (só em quadro). Sem posição (lua sem efeméride) o
   * centro fica NaN e nada entra em quadro — o contrato da Lua.
   */
  atualizar(q: QuadroDoRochoso): EstadoDoRochoso {
    const e = this.estado;
    if (this.disposto) return e;

    let saltoDeData = false;
    if (
      (q.jdTdb !== this.jdEscrito || q.fonte !== this.fonteEscrita) &&
      Number.isFinite(q.jdTdb)
    ) {
      saltoDeData = true;
      this.jdEscrito = q.jdTdb;
      this.fonteEscrita = q.fonte;
      const p = posicaoDoRochosoUA(this.config.id, q.jdTdb, q.fonte);
      if (p) {
        this.rUA = Math.hypot(p.x, p.y, p.z);
        const eq = eclipticaParaEquatorial([p.x, p.y, p.z]);
        this.centro.set(eq[0] * AU_PARA_PC, eq[1] * AU_PARA_PC, eq[2] * AU_PARA_PC);
        // O ECLIPSE (F2c/F3): o par da TABELA, no MESMO relógio do
        // quadro — sem fonte viva não há eclipsador medido, e corpo
        // sem par fica neutro por construção da lib
        const eclipsadorId = PARES_DE_ECLIPSE[this.config.id];
        if (q.fonte && eclipsadorId) {
          const pEcl = q.fonte.posicaoHeliocentrica(eclipsadorId, q.jdTdb);
          resolveSombraNaCena(
            this.config.id,
            [p.x, p.y, p.z],
            [pEcl.x, pEcl.y, pEcl.z],
            this.sombra
          );
        } else {
          this.sombra.ativo = false;
        }
      } else {
        this.rUA = Number.NaN;
        this.centro.set(Number.NaN, Number.NaN, Number.NaN);
        this.sombra.ativo = false;
      }
    }
    e.rUA = this.rUA;

    const dPc = q.camPosPc.distanceTo(this.centro);
    const diametroPx = diametroAparentePx(this.raioA, dPc, q.screenHPx, q.fovDeg);
    e.diametroPx = diametroPx;

    this.portao = portaoDoRochoso(this.portao, diametroPx);
    const armado = this.portao > 0;

    // OS MESMOS TRÊS SEGURADORES das irmãs (lei 4, item 115): tela, foco
    // do Atlas e roteiro do filme; o último a soltar abre a carência.
    this.seguram.tela = armado;
    this.seguram.foco = q.focoDoAtlas;
    this.seguram.filme = q.pedidoDoRoteiro;
    this.texturas.aoTick(
      this.seguram,
      q.tS,
      diametroPedidoPelaTela(diametroPx, this.raioA, this.centro, q),
      q.vizinhoDoAtlas === true
    );

    const emQuadro =
      armado &&
      q.ligado &&
      this.texturas.pronta &&
      Number.isFinite(this.centro.x);
    e.emQuadro = emQuadro;
    e.carregando = this.texturas.carregando;
    e.passos = this.texturas.passos;
    e.gateArmado = armado;
    this.group.visible = emQuadro;

    // A CESSÃO DO PONTO — só PLANETA tem ponto na camada; a conta é a
    // da Terra, palavra por palavra: régua do disco × presença rampada.
    if (this.ehPlaneta) {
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
    }

    if (emQuadro) this.posicionar(q);
    // os jatos assam enquanto o corpo está pedido e eles ainda não aparecem
    if (this.plumas && !(emQuadro && this.portao === 2) && (armado || q.focoDoAtlas || q.pedidoDoRoteiro)) {
      this.plumas.assarUmPouco(this.tier(), q.jatosDoFilme ?? false);
    }
    return e;
  }

  /** matriz + uniforms do quadro — só roda com o mesh em quadro. */
  private posicionar(q: QuadroDoRochoso) {
    const { colunaX, colunaY, colunaZ } = orientacaoDoCorpoNaCena(
      IAU_ORIENTATIONS[this.config.id],
      this.jdEscrito
    );
    this.vX.set(colunaX[0], colunaX[1], colunaX[2]);
    this.vY.set(colunaY[0], colunaY[1], colunaY[2]);
    this.vZ.set(colunaZ[0], colunaZ[1], colunaZ[2]);

    // a figura (esfera ou triaxial) mora na escala da matriz — a
    // geometria é sempre a esfera unitária (a lição da Terra)
    const sup = this.superficie!;
    this.malhaDoQuadro(sup);
    sup.matrix
      .makeBasis(this.vX, this.vY, this.vZ)
      .scale(this.vEscala.set(this.raioA, this.raioA * this.razaoC, this.raioA * this.razaoB))
      .setPosition(this.centro);

    // frame local (CPU em float64): câmera em raios de a, Sol unitário
    // a exposição da visita (item 91, reescrita no 93): Sol = 1 em
    // `assistida`, E(d) em `real`. Os anéis (Quaoar, Haumea) recebem o mesmo
    // `ganho` — e nenhuma lanterna. Ver `luzDaVisita.ts`.
    const ganho = ganhoDoGlobo(this.rUA, q.politica, q.luzDoRoteiro);
    // ONDE ESTÁ O SOL, uma vez só por corpo: a ORIGEM da cena. Os anéis
    // (Quaoar, Haumea) bebem DESTE vetor — Quaoar tinha um segundo cálculo
    // idêntico só para ele (item 91).
    const dirSol = this.vSol.copy(this.centro).multiplyScalar(-1);
    const norma = Math.max(dirSol.length(), 1e-30);
    dirSol.multiplyScalar(1 / norma);
    const sLx = dirSol.dot(this.vX);
    const sLy = dirSol.dot(this.vY);
    const sLz = dirSol.dot(this.vZ);

    const delta = this.vTmp.copy(q.camPosPc).sub(this.centro);
    const cLx = delta.dot(this.vX) / this.raioA;
    const cLy = delta.dot(this.vY) / this.raioA;
    const cLz = delta.dot(this.vZ) / this.raioA;

    const u = this.matSuperficie!.uniforms;
    (u.uDirSolLocal.value as THREE.Vector3).set(sLx, sLy, sLz);
    (u.uCamLocal.value as THREE.Vector3).set(cLx, cLy, cLz);
    u.uLuzGanho.value = ganho;
    // a lanterna de leitura e o `s` do terminador (item 93), pelo único
    // escritor da casa — as três famílias de BRDF desta classe recebem
    // os MESMOS dois uniformes; quem decide o que fazer com eles é o
    // fragmento (a LS ignora o `s`).
    escreverLuzDaVisita(u, q.politica, 0, q.luzDoRoteiro, ganho);
    u.uClareado.value = clareadoDoLadoEscuro(this.config.id, q.politica, q.luzDoRoteiro);
    // a sombra do eclipse — o mesmo fio das irmãs (sem deriva: casca única)
    escreverSombraDeEclipse(u, this.sombra, this.vX, this.vY, this.vZ, 0);

    // O AR: a pose e a luz são as do globo (os mesmos uniforms); por quadro
    // só muda a largura da borda, que nunca cai abaixo de um pixel.
    if (this.ar && this.matAr) {
      this.ar.matrix.copy(sup.matrix);
      const b = bordaDoAr(this.config.id, this.estado.diametroPx / 2, this.bordaDoAr);
      const uAr = this.matAr.uniforms;
      (uAr.uArBorda.value as THREE.Vector3).set(b.altura, b.zNaBeira, b.forca);
      uAr.uArRaioDoTopo.value = b.raioDoTopo / FLECHA_DA_ESFERA;
    }

    // S4 — OS JATOS. Mesma matriz da casca (mesmo frame IAU, mesma
    // escala do elipsoide: as fissuras ficam grudadas nas listras) e os
    // MESMOS dois vetores locais do globo; a pluma segue a exposição da
    // visita pelo `ganho`, como a superfície.
    // Só com a malha densa: quanto menor a lua, mais grãos batem no piso de
    // 1 px do `gl_PointSize` e a luz da pluma deixa de ser conservada — com
    // Encélado de 10 px o grão rente ao chão sairia ~180× maior (bolha).
    if (this.plumas) this.plumas.pontos.visible = this.portao === 2;
    if (this.plumas && this.quadroDasPlumas && this.portao === 2) {
      this.plumas.pontos.matrix.copy(sup.matrix);
      const p = this.quadroDasPlumas;
      p.dirSolLocal.set(sLx, sLy, sLz);
      p.camLocal.set(cLx, cLy, cLz);
      p.luzGanho = ganho;
      p.atividade = atividadeDasMares(this.jdEscrito);
      p.alturaPx = q.screenHPx;
      p.tier = this.tier();
      p.doFilme = q.jatosDoFilme ?? false;
      this.plumas.atualizar(p);
    }

    if (this.anel && this.matAnel) {
      const inercial = orientacaoInercialDoAnelNaCena(
        IAU_ORIENTATIONS[this.config.id],
        this.jdEscrito
      );
      this.vAnelX.set(inercial.colunaX[0], inercial.colunaX[1], inercial.colunaX[2]);
      this.vAnelY.set(inercial.colunaY[0], inercial.colunaY[1], inercial.colunaY[2]);
      this.vAnelZ.set(inercial.colunaZ[0], inercial.colunaZ[1], inercial.colunaZ[2]);
      this.anel.matrix
        .makeBasis(this.vAnelX, this.vAnelY, this.vAnelZ)
        .scale(this.vEscala.set(this.raioA, this.raioA, this.raioA))
        .multiply(this.mRx)
        .setPosition(this.centro);
      // A MESMA ponte do anel de Saturno — e o mesmo conserto: as
      // componentes no frame da RingGeometry são a INVERSA de Rx(−π/2).
      // O erro estava copiado aqui; agora só existe uma função (item 91).
      const ua = this.matAnel.uniforms;
      componentesNoFrameDoAnel(
        dirSol, this.vAnelX, this.vAnelY, this.vAnelZ,
        ua.uDirSolLocal.value as THREE.Vector3
      );
      componentesNoFrameDoAnel(
        delta, this.vAnelX, this.vAnelY, this.vAnelZ,
        ua.uCamLocal.value as THREE.Vector3
      ).divideScalar(this.raioA);
      ua.uLuzGanho.value = ganho;
      ua.uSolAngRad.value = RAIO_SOL_KM / Math.max(this.rUA * AU_KM, 1e-30);
    }
  }

  /** o interruptor da ficha — só onde o relevo é FINGIDO da cor do mapa
   *  (B1, `escalaDoBumpDoAlbedo` > 0) e NÃO há mapa de relevo. `null`
   *  onde não há o que ligar: esculpido (a forma é o dado), config já
   *  procedural (sem mapa), relevo medido (Mercúrio, Marte, Ceres, Vesta,
   *  Plutão, Caronte, as seis de Saturno com o mosaico) e bump zerado
   *  (Europa, Io, Vênus, Titã). Decisão dele, 04/09/2026. */
  get relevoDaCor(): boolean | null {
    if (this.config.superficie !== undefined && this.config.superficie !== 'mapa') return null;
    const id = this.config.id;
    if (id in RELEVO_DA_LUA || id in NORMAL_MEDIDA || escalaDoBumpDoAlbedo(id) <= 0) return null;
    return this.relevoDaCorLigado;
  }

  /** o `uBumpAlbedo` que vale agora: a escala da tabela só com o
   *  interruptor ligado; zero no resto (e onde o interruptor não existe). */
  private escalaDoBumpVivo(): number {
    return this.relevoDaCor === true ? escalaDoBumpDoAlbedo(this.config.id) : 0;
  }

  /** liga/desliga o relevo fingido AO VIVO: só o uniform muda; mapa,
   *  geometria e shader ficam. Antes de a casca nascer, só a flag muda e
   *  `garantirCasca` a lê. */
  definirRelevoDaCor(ligado: boolean) {
    if (this.relevoDaCor === null || this.relevoDaCor === ligado) return;
    this.relevoDaCorLigado = ligado;
    if (this.matSuperficie) this.matSuperficie.uniforms.uBumpAlbedo.value = this.escalaDoBumpVivo();
  }

  /** geometria + material + mesh, UMA vez, na primeira necessidade. */
  private garantirCasca() {
    if (this.geometria || this.disposto) return;
    const relevo = RELEVO_DA_LUA[this.config.id];
    // S3: o corpo ESCULPIDO troca a esfera pela malha própria — é o único
    // caminho desta classe em que a figura não mora na escala da matriz.
    // Com relevo, a casca nasce na esfera da casa e a densa só quando o
    // portão pede (`malhaDoQuadro`).
    const esculpido = this.config.superficie === 'esculpido';
    this.geometria = esculpido
      ? criaGeometriaEsculpida(this.config.id)
      : this.esferaDaCasca(128, 64);
    // `uAlbedoBase` nunca é lido por um fragmento vivo — o cinza neutro é
    // só o padrão do uniform.
    const albedo: readonly [number, number, number] = [0.5, 0.5, 0.5];
    const comAr = this.config.id in AR_DOS_MUNDOS;
    this.matSuperficie = new THREE.ShaderMaterial({
      vertexShader: esculpido
        ? ESCULPIDO_VERT
        : relevo
          ? ROCHOSO_VERT_RELEVO
          : ROCHOSO_VERT,
      fragmentShader: esculpido
        ? ESCULPIDO_FRAG
        : this.config.brdf === 'ls'
          ? ROCHOSO_LS_FRAG
          : ROCHOSO_LAMBERT_FRAG,
      uniforms: {
        uMapaDia: { value: null },
        // B1 — o relevo fingido da cor nasce DESLIGADO (item 144) e só a
        // ficha o liga (`definirRelevoDaCor`); onde há relevo medido ou o
        // bump zerado o interruptor nem existe, e o zero é definitivo
        uBumpAlbedo: { value: this.escalaDoBumpVivo() },
        // S3: cor/fundo/borda/crista da família de regolito. Só o corpo
        // esculpido lê estes; nos outros o bloco nem existe no shader.
        ...(esculpido ? uniformsDoEsculpido(this.config.id) : {}),
        // B2 — o relevo medido. Sem entrada em RELEVO_DA_LUA os três
        // ficam neutros e nenhum sampler é lido.
        uMapaAltura: { value: null },
        uMapaNormal: { value: null },
        // o horizonte assado: só quem declara `horizonte` liga o portão;
        // em 0 o Lambert multiplica por 1 exato e os mapas nem são lidos
        uMapaHorizonte: { value: null },
        uMapaHorizonte2: { value: null },
        uHorizonte: { value: relevo?.horizonte === 'soDoRelevo' ? 2 : relevo?.horizonte ? 1 : 0 },
        uRelevo: {
          value: new THREE.Vector2(relevo?.escala ?? 0, relevo?.vies ?? 0),
        },
        uRelevoNormal: {
          value: relevo
            ? (relevo.normal ?? ESCALA_DA_NORMAL_DO_RELEVO)
            : (NORMAL_MEDIDA[this.config.id] ?? 0),
        },
        // E — o gate do grão. Quem escreve o tamanho VERDADEIRO é quem
        // publica o mapa (a variante do tier manda, não o manifesto);
        // (0,0) é "ainda não veio" e o chunk devolve 1 exato.
        uTamanhoDoMapa: { value: new THREE.Vector2(0, 0) },
        uAlbedoBase: { value: new THREE.Vector3(albedo[0], albedo[1], albedo[2]) },
        uDirSolLocal: { value: new THREE.Vector3(1, 0, 0) },
        uCamLocal: { value: new THREE.Vector3(0, 0, 4) },
        uLuzGanho: { value: 1 },
        uClareado: { value: 0 },
        // o gradiente EXATO do elipsoide no ponto da esfera unitária (o
        // cabeçalho diz a conta)
        uNormalEsc: {
          value: new THREE.Vector3(1, 1 / this.razaoC, 1 / this.razaoB),
        },
        uEscalaLocal: { value: new THREE.Vector3(1, this.razaoC, this.razaoB) },
        ...uniformsDaLuzDaVisita(),
        ...uniformsDeEclipseNeutros(),
        ...(comAr ? uniformsDoAr(this.config.id) : {}),
      },
      ...(comAr ? { defines: { COM_AR: '' } } : {}),
      // corpo resolvido OPACO: escreve e testa o depth do palco (F0)
      depthWrite: true,
      depthTest: true,
      transparent: false,
    });
    this.superficie = new THREE.Mesh(this.geometria, this.matSuperficie);
    // globo opaco = ocultador do rascunho do campo (item 47): estrela
    // atrás dele não deposita clarão. Anel/atmosfera/nuvens ficam fora.
    this.superficie.layers.enable(CAMADA_DOS_OCULTADORES);
    // e com relevo o fantasma desse passe desloca a malha como este
    // vertex: sem isso a ponta de Hipérion não tapava estrela atrás dela
    if (relevo) relevoNoFantasma(this.superficie, this.matSuperficie);
    this.superficie.matrixAutoUpdate = false;
    this.group.add(this.superficie);

    if (comAr) {
      this.matAr = new THREE.ShaderMaterial({
        vertexShader: CASCA_DO_AR_VERT,
        fragmentShader: CASCA_DO_AR_FRAG,
        uniforms: {
          ...this.matSuperficie.uniforms,
          uArBorda: { value: new THREE.Vector3(1, 0, 1) },
          uArRaioDoTopo: { value: 1 },
          uArZDoTopo: { value: zDoTopo(this.config.id) },
        },
        // como o limbo da Terra: luz + (1 − alfa) × o fundo, só o anel
        blending: THREE.CustomBlending,
        blendSrc: THREE.OneFactor,
        blendDst: THREE.OneMinusSrcAlphaFactor,
        blendEquation: THREE.AddEquation,
        transparent: true,
        depthWrite: false,
        depthTest: true,
        side: THREE.BackSide,
      });
      this.ar = new THREE.Mesh(this.geometria, this.matAr);
      this.ar.matrixAutoUpdate = false;
      this.ar.frustumCulled = false; // a casca passa da esfera que o corte mede
      this.ar.renderOrder = 7.5; // o da Terra: depois das estrelas que a névoa tapa
      this.group.add(this.ar);
    }

    // S4 — os jatos nascem com a casca e morrem com ela; o gate deles é
    // o da malha densa (48 px, `posicionar`).
    if (this.config.id === 'enceladus') {
      this.plumas = new PlumasDeEncelado();
      this.quadroDasPlumas = {
        dirSolLocal: new THREE.Vector3(),
        camLocal: new THREE.Vector3(),
        luzGanho: 1,
        atividade: 1,
        alturaPx: 1080,
        tier: 'cinema',
        doFilme: false,
      };
      this.group.add(this.plumas.pontos);
    }

    // Os anéis finos — Quaoar (dois) e Haumea (um): qualquer rochoso com
    // entrada em `ANEIS_CITADOS`. A malha tem folga em volta das faixas: o
    // piso de pixels do fragmento as alarga além do raio citado. O plano é
    // o equatorial do corpo (`posicionar`, a pose inercial do polo); a sombra
    // do globo usa o achatamento polar (`razaoC`), e o eixo `b` de Haumea
    // (0,73) não entra — aproximação declarada.
    const anel = ANEIS_CITADOS[this.config.id];
    if (anel) {
      this.geoAnel = new THREE.RingGeometry(
        anel.rInt - FOLGA_DAS_FAIXAS,
        anel.rExt + FOLGA_DAS_FAIXAS,
        192
      );
      this.matAnel = new THREE.ShaderMaterial({
        vertexShader: ANEL_VERT,
        fragmentShader: ANEL_PROC_FRAG,
        uniforms: {
          uDirSolLocal: { value: new THREE.Vector3(1, 0, 0) },
          uCamLocal: { value: new THREE.Vector3(0, 0, 4) },
          uLuzGanho: { value: 1 },
          uKPolar: { value: this.razaoC },
          uSolAngRad: { value: 0 },
          uAnelRaios: { value: new THREE.Vector2(anel.rInt, anel.rExt) },
          uModo: { value: this.config.id === 'haumea' ? 3 : 2 },
        },
        transparent: true,
        depthWrite: false,
        depthTest: true,
        side: THREE.DoubleSide,
      });
      this.anel = new THREE.Mesh(this.geoAnel, this.matAnel);
      this.anel.matrixAutoUpdate = false;
      this.group.add(this.anel);
    }
  }

  /**
   * A esfera unitária da casca, com os vértices levados à lat/lon
   * PLANETOCÊNTRICA do elipsoide (`esferaNoPlanetocentrico`) — as duas
   * malhas, a da casa e a densa do relevo, nascem aqui. O VERTEX DO RELEVO
   * desloca a superfície NA
   * GPU — o atributo de posição da CPU continua a esfera unitária, e o
   * boundingSphere AUTOMÁTICO (raio 1) cortaria o corpo do frustum com a
   * ponta ainda em tela: Hipérion alcança 1,37 (RELEVO_DA_LUA.hyperion).
   * Só o relevo precisa do valor à mão; o esculpido solda a malha já
   * deslocada e `computeBoundingSphere()` nela mede o raio de verdade.
   */
  private esferaDaCasca(largura: number, altura: number): THREE.SphereGeometry {
    const geo = esferaNoPlanetocentrico(
      new THREE.SphereGeometry(1, largura, altura),
      this.razaoC,
      this.razaoB
    );
    const relevo = RELEVO_DA_LUA[this.config.id];
    if (relevo) {
      geo.boundingSphere = new THREE.Sphere(
        new THREE.Vector3(),
        Math.max(1, 1 + relevo.vies + relevo.escala)
      );
    }
    return geo;
  }

  /** a malha que o portão pede neste quadro — troca de referência, sem
   *  alocar; a densa nasce uma vez, na primeira passagem dos 48 px. */
  private malhaDoQuadro(sup: THREE.Mesh) {
    if (!(this.config.id in RELEVO_DA_LUA)) return;
    if (this.portao === 2) {
      this.geometriaDensa ??= this.esferaDaCasca(...SEGMENTOS_COM_RELEVO);
      sup.geometry = this.geometriaDensa;
    } else {
      sup.geometry = this.geometria!;
    }
  }

  dispose() {
    this.disposto = true;
    this.group.clear();
    this.geometria?.dispose();
    this.geometriaDensa?.dispose();
    this.matSuperficie?.dispose();
    this.geoAnel?.dispose();
    this.matAnel?.dispose();
    this.matAr?.dispose();
    this.plumas?.dispose();
    this.texturas.dispose();
  }
}
