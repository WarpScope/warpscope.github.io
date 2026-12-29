// ============================================================
// OS GIGANTES RESOLVIDOS (Onda 6, F4) — Júpiter, Saturno, Urano
// e Netuno sob a MESMA lei da Terra e dos rochosos: Lambert +
// flattening por BODY_AXES + retrato de fallback + cessão suave
// do ponto (D5). Saturno traz o anel.
//
// PROVENIÊNCIA: implementação NOVA. O doador entra como ESPEC
// (esfera Lambert estática, raios 1,110–2,326 do anel — cicatriz
// W5-B —, ocultador elipsoide com squash no polo do frame do anel
// e `a = dot(d',d')` no discriminante). Nenhuma linha dele
// atravessou.
//
// ADVECÇÃO ZONAL DE JÚPITER: ESTÁTICA nesta fase. Pendência
// nomeada (ordem de corte P-E12 do desenho): o perfil de ventos
// publicado com citação honesta ainda não foi transcrito — sem
// essa tabela, qualquer deslocamento por banda seria número
// inventado, e cisalhar o oval da Mancha é o modo de falha que
// a emenda T-E6 pede para NÃO ter. O relógio do Director (jd)
// já está no tick; o wrap REPEAT em U já está no mapa. Quando
// a tabela entrar, o deslocamento é UNIFORME POR BANDA.
//
// URUANO/NETUNO: textura REAL incumbente (SSS 2k). Sem bandas
// procedurais nesta fase (regra do dono, 2026-08-12).
//
// ANEL DE SATURNO (D6):
//   - raios contra o raio EQUATORIAL: 1,110–2,326
//     (D-ring 66 900 km / 60 268; F-ring 140 180 km / 60 268 —
//     cicatriz W5-B, celestialBodies.ts do doador)
//   - placa alpha (canal `ring` do manifest)
//   - CAMADA DE PARTÍCULAS (espalhamento simples plano-paralelo) no
//     lugar da chapa Lambert com piso — a queixa do dono de 25/08,
//     "os anéis de Saturno não estão visíveis"; ver
//     `GLSL_CAMADA_DO_ANEL`. O 0,34 fixo do doador segue fora.
//   - sombra planeta→anel: ocultador ELIPSOIDE; squash no eixo
//     POLAR do frame do anel (.z após RingGeometry + Rx(−π/2);
//     o comentário W5-B do doador). ESTRITAMENTE ANTI-SOLAR desde
//     2026-08-25: o Sol e a câmera entravam no frame do anel pela
//     rotação PARA A FRENTE em vez da inversa, e a sombra saía
//     espelhada — o dono a viu do lado do Sol na foto do item 91.
//     A ponte agora é `componentesNoFrameDoAnel`, uma só, porque o
//     erro estava copiado aqui e no anel de Quaoar. O interior
//     herdado de 0,22 caiu: umbra ZERO e penumbra de um Sol de
//     raio angular MEDIDO (`uSolAngRad`).
//   - sombra anel→planeta: interseção analítica do plano y=0, com
//     validade só GEOMÉTRICA. O fade de terminador (smoothstep 0…0,05)
//     morreu no item 104, 26/08: ele abria uma tira clara na fronteira
//     em vez de costurar.
//   - Saturno NÃO é receptor de eclipse (CORPOS_COM_ANEL)
// ============================================================
import * as THREE from 'three';
import { CAMADA_DOS_OCULTADORES } from '../../core/post';
import { fetchBinary } from '../../config';
// o NEAR do quadro pelo MESMO escritor que o engine usa (item 135): a
// pedras do anel (139) apagam o grão que o plano de corte cortaria ao meio
import { PISO_DO_NEAR_EM_RAIOS, nearPlanePc } from '../../core/engine';
import { AU_KM } from '../../../lib/atlas/elementosOrbitais';
import {
  AU_PARA_PC,
  eclipticaParaEquatorial,
} from '../../../lib/atlas/frameGalactico';
import { BODY_AXES, IAU_ORIENTATIONS } from '../../../lib/atlas/iauOrientation';
import type { PoliticaDeLuz } from '../../../lib/atlas/luz';
import {
  GLSL_LUZ_DA_VISITA,
  GLSL_VEU_DE_SATURNO,
  densidadeDoVeu,
  escreverLuzDaVisita,
  ganhoDoGlobo,
  uniformsDaLuzDaVisita,
  uniformsDoVeu,
} from '../../../lib/atlas/luzDaVisita';
import {
  CORPOS_COM_ANEL,
  GLSL_SOMBRA_ECLIPSE,
  PARES_DE_ECLIPSE,
  criaSombraNaCena,
  resolveSombraNaCena,
} from '../../../lib/atlas/eclipse';
import type { FonteDeEfemerides } from '../planetas/planetas';
import { RETRATO_2026 } from '../planetas/retrato2026';
import { RAMP_DURATION_MS, stepRampToward } from '../lodStellar';
import { GLSL_FACE_DO_EXOPLANETA, GLSL_RUIDO_DE_VALOR, cessaoAlvo, diametroAparentePx, gateBinario, saltoGuardado } from './corpos';
import { AneisTenuesDeSaturno } from './aneisTenues';
import type { QuadroDosAneisTenues } from './aneisTenues';
import type { QuadroDasPedras } from './pedrasDoAnel';
import { ANEL_VERT_DAS_PEDRAS,GLSL_CESSAO_DAS_PEDRAS, GLSL_PROFUNDIDADE_DO_DISCO, FATIA_DA_CHEGADA_MS, FATIA_DO_ASSADO_MS, PedrasDoAnel, uniformesDaSombraNoDisco } from './pedrasDoAnel';
import { ANEL_DE_SATURNO, regiaoDoAnelCpu } from './descricaoDoAnel';
import { posicaoKepler } from '../../../lib/atlas/kepler';
import {
  CANAL_MAP,
  RelogioDaNovaTentativa,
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

/** Os quatro gigantes da F4, Sol → fora. A lista é o DADO VIVO
 *  que o Director percorre — a mesma disciplina dos rochosos. */
export const GIGANTES: readonly { readonly id: string }[] = [
  { id: 'jupiter' },
  { id: 'saturn' },
  { id: 'uranus' },
  { id: 'neptune' },
];

/** os raios do desenho do anel de Saturno (`ANEL_DE_SATURNO.desenho`) */
const ANEL_SATURNO = ANEL_DE_SATURNO.desenho;

/**
 * A PONTE ENTRE AS DUAS RÉGUAS. O `u` desta casa corre de `rInt` a
 * `rExt` em raios equatoriais; o do dado corre de 66 900 a 140 500 km.
 * Os dois quase coincidem (2,5 km de folga na borda interna, 0,07 de
 * uma caixa), mas quase não é igual — a conta fica derivada aqui em vez
 * de virar número solto no GLSL.
 */
const PERFIL_DO_ANEL = ANEL_DE_SATURNO.perfil;
const KM_DO_ANEL = {
  int: ANEL_SATURNO.rInt * ANEL_DE_SATURNO.raioEquatorialKm,
  ext: ANEL_SATURNO.rExt * ANEL_DE_SATURNO.raioEquatorialKm,
};
const VAO_DO_PERFIL = PERFIL_DO_ANEL.kmExterno - PERFIL_DO_ANEL.kmInterno;
export const U_PERFIL_ESCALA = (KM_DO_ANEL.ext - KM_DO_ANEL.int) / VAO_DO_PERFIL;
export const U_PERFIL_BASE = (KM_DO_ANEL.int - PERFIL_DO_ANEL.kmInterno) / VAO_DO_PERFIL;

/**
 * O VÃO DE KEELER no `u` do perfil — 136 485–136 522 km (Cassini/PDS), o
 * eixo das ondas de Dáfnis (S5). O dado do Björn Jónsson TEM o vão: a caixa
 * 1 937 (136 511 km) sai com α = 0 entre duas de α ≈ 0,45, e é essa borda
 * dura que as ondas ondulam.
 */
export const U_DO_VAO_DE_KEELER =
  ((136485 + 136522) / 2 - PERFIL_DO_ANEL.kmInterno) / VAO_DO_PERFIL;

/**
 * A COR DO ANEL B NO DADO — média dos 712 texels entre 92 000 e
 * 117 580 km. Não é uma cor a mais na tela: é o DENOMINADOR que torna a
 * croma do dado uma RAZÃO. O vermelho e o azul dele saturam em 255
 * (1.052 e 887 texels dos 2.048), então o nível absoluto não é
 * confiável — a razão em torno do B é. Dividindo por ela, o anel B sai
 * exatamente em {@link COR_DO_GELO_DO_ANEL} (a cor medida NESTA casa) e
 * o C, a divisão e o A herdam só o DESVIO medido: o cinza-azulado que a
 * matte da placa nunca soube separar do próprio defeito.
 */
export const COR_B_DO_PERFIL = [0.9996, 0.9589, 0.9424] as const;

/**
 * Albedo geométrico visual de Saturno — JPL Saturn Fact Sheet. É a
 * amplitude do PLANETSHINE: quanta luz o globo devolve ao anel.
 */
export const ALBEDO_GEO_SATURNO = 0.499;

/**
 * AS REGIÕES DO ANEL (`ANEL_DE_SATURNO.regioes`, descricaoDoAnel.ts): albedo,
 * poeira e fator de τ — o que o perfil medido não sabe, por região — lidas na
 * CPU por `regiaoDoAnelCpu` e no GLSL por {@link GLSL_REGIAO_DO_ANEL}.
 */
const REGIOES_DO_ANEL = ANEL_DE_SATURNO.regioes;

/**
 * O SURTO DE OPOSIÇÃO: perto da fase zero o anel acende — sombras mútuas
 * que somem e retroespalhamento coerente no regolito. Amplitude e largura
 * de memória (French et al. 2007, PASP 119, 623, fotometria do HST; Déau
 * et al. 2009): o A e o B sobem ~1,3–1,5× entre 6° e ~0,1° de fase. A
 * âncora {@link IF_RETRO_DO_GELO} é o I/F de "fase baixa" das sondas
 * (alguns graus), por isso o surto mora EM CIMA dela e só vale abaixo de
 * ~3°: a mancha clara em volta da sombra da câmera no anel.
 */
export const SURTO_DE_OPOSICAO = 0.4;
/**
 * largura do surto, em radianos de fase (1°). ALARGADA de propósito: o
 * medido pelo Hubble é ~0,1° de meia largura (French et al. 2007) — com
 * ele a mancha não ocuparia um pixel; a amplitude acima é a medida.
 */
export const LARGURA_DO_SURTO_RAD = Math.PI / 180;

const suaveCpu = (a: number, b: number, x: number): number => {
  const t = Math.min(Math.max((x - a) / (b - a), 0), 1);
  return t * t * (3 - 2 * t);
};

const glslNum = (x: number): string => {
  const curto = String(Number(x.toFixed(4)));
  return curto.includes('.') ? curto : `${curto}.0`;
};

/** As regiões em GLSL: `regiaoDoAnel(km)` devolve (albedo, poeira, fatorTau) — a conta de `regiaoDoAnelCpu`. */
export const GLSL_REGIAO_DO_ANEL = /* glsl */ `
const float KM_POR_RAIO = ${glslNum(ANEL_DE_SATURNO.raioEquatorialKm)};
vec3 regiaoDoAnel(float km) {
  vec3 v = vec3(${[REGIOES_DO_ANEL[0]!.albedo, REGIOES_DO_ANEL[0]!.poeira, REGIOES_DO_ANEL[0]!.fatorTau].map(glslNum).join(', ')});
${REGIOES_DO_ANEL.slice(1)
  .map((r, i) => {
    const a = REGIOES_DO_ANEL[i]!;
    const d = [r.albedo - a.albedo, r.poeira - a.poeira, r.fatorTau - a.fatorTau].map(glslNum);
    return `  v += vec3(${d.join(', ')}) * smoothstep(${glslNum(r.km - r.meia)}, ${glslNum(r.km + r.meia)}, km);`;
  })
  .join('\n')}
  return v;
}
`;

/**
 * O BRILHO MEDIDO DO ANEL (14/11/2026) — o padrão desde que o dono o
 * aprovou pela prancha (`capturas/aneis-brilho-14-11/`). `?anelb=0` devolve
 * o anel de antes, byte a byte: nada disto entra no `ANEL_FRAG`.
 *
 * O DEFEITO: na chegada o B sai CHAPADO, porque o espalhamento simples
 * satura com o τ dobrado do B e o albedo da tabela é um degrau por região.
 * O DADO NOVO (`anel-saturno-brilho.bin`, `scripts/data/atlas/anel-brilho.mjs`):
 * os três perfis de BRILHO do mesmo modelo do Björn Jónsson — retro (lado
 * iluminado, fase baixa, Voyager 2), frente (fase 139°, Voyager 1) e lado
 * sem luz —, na grade do {@link PERFIL_DO_ANEL}.
 *
 * A ÂNCORA. Cada perfil foi normalizado 0–1 pela fonte: a razão entre eles
 * e o nível absoluto NÃO estão no dado. O nível fica com o shader de hoje,
 * que já foi calibrado contra as fotos: em cada região de
 * {@link REGIOES_DO_ANEL}, a MÉDIA (pesada pela área) do brilho novo é a do
 * de hoje, NA GEOMETRIA DO PIXEL; só a distribuição dentro da região passa a
 * ser a medida. A média de hoje sai de {@link QUANTIS_DO_TAU} fatias de área
 * igual da região ordenada pelo τ (o mesmo τ do shader: opacidade ×
 * `fatorTau`), o τ médio de cada uma passado pela mesma camada de
 * partículas — a média de oito, e não a camada no τ
 * médio, porque a transmissão do lado sem luz é muito não linear (o B1
 * translúcido carrega quase toda a luz do B por trás). A forma é o perfil
 * dividido pela própria média na região. O resultado por pixel:
 *
 *   I/F = ⟨camada(τ_q)⟩_região · perfil(r) / ⟨perfil⟩_região
 *
 * A FASE: no lado iluminado o perfil é `mix(retro, frente, w)`, cada um já
 * dividido pela própria média, com w = α/139° (α o ângulo de fase), preso
 * a [0, 1] — retro puro em oposição, frente pura de 139° para cima. No lado
 * sem luz, o perfil do lado sem luz. A curva de fase, o lobo da poeira, o
 * surto, a cor, os raios do B, a cobertura (o alfa) e o planetshine ficam
 * os de hoje.
 */
export const BRILHO_MEDIDO_DO_ANEL: boolean =
  typeof window !== 'undefined' &&
  new URLSearchParams(window.location.search).get('anelb') !== '0';
export const QUANTIS_DO_TAU = 8;

/**
 * A fronteira ativa num raio, na CPU — o gêmeo do `if (km > …)` do GLSL de
 * {@link BRILHO_MEDIDO_DO_ANEL}: o I/F é `mix(região a, região b, s)`. As
 * faixas de {@link REGIOES_DO_ANEL} não se sobrepõem, então há no máximo uma.
 */
export function fronteiraDoAnelCpu(km: number): { a: number; b: number; s: number } {
  let a = 0;
  let b = 0;
  let s = 0;
  REGIOES_DO_ANEL.forEach((r, j) => {
    if (j > 0 && km > r.km - r.meia) {
      a = j - 1;
      b = j;
      s = suaveCpu(r.km - r.meia, r.km + r.meia, km);
    }
  });
  return { a, b, s };
}

/**
 * A âncora de {@link BRILHO_MEDIDO_DO_ANEL}, por região: `quantis` =
 * {@link QUANTIS_DO_TAU} τ por região (o τ médio de cada fatia de área
 * igual, do mais ralo ao mais denso),
 * `medias` = a média de retro, frente e lado sem luz. Só caixas com dado
 * contam; região sem dado (o D) copia a vizinha, senão a borda do C
 * herdaria uma média zero.
 *
 * QUEM CONTA EM CADA REGIÃO é o mesmo peso com que o shader mistura os I/F
 * na fronteira ({@link fronteiraDoAnelCpu}): a caixa na faixa de transição
 * entra nas duas regiões, com 1 − s numa e s na outra. Assim cada região
 * devolve, no total, a mesma luz que o shader de hoje dá às caixas que ela
 * pinta.
 */
export function ancoraDoBrilhoDoAnel(
  perfil: Uint8Array,
  brilho: Uint16Array
): { quantis: Float32Array; medias: Float32Array } {
  const { caixas, kmInterno, kmExterno } = PERFIL_DO_ANEL;
  const n = REGIOES_DO_ANEL.length;
  const quantis = new Float32Array(n * QUANTIS_DO_TAU);
  const medias = new Float32Array(n * 3);
  const vazias: number[] = [];
  const porRegiao = REGIOES_DO_ANEL.map(() => ({
    amostras: [] as { tau: number; peso: number }[],
    soma: [0, 0, 0],
  }));
  for (let i = 0; i < caixas; i++) {
    const km = kmInterno + ((i + 0.5) * (kmExterno - kmInterno)) / caixas;
    if (brilho[i * 4 + 3]! === 0) continue;
    const alfa = perfil[i * 4 + 3]! / 255;
    const tau = -Math.log(Math.max(1 - alfa, 1e-3)) * regiaoDoAnelCpu(km).fatorTau;
    const { a, b, s } = fronteiraDoAnelCpu(km);
    for (const [j, parte] of [
      [a, 1 - s],
      [b, s],
    ] as const) {
      if (parte <= 0) continue;
      const r = porRegiao[j]!;
      r.amostras.push({ tau, peso: km * parte });
      for (let c = 0; c < 3; c++) r.soma[c]! += (km * parte * brilho[i * 4 + c]!) / 65535;
    }
  }
  porRegiao.forEach(({ amostras, soma }, j) => {
    const total = amostras.reduce((s, a) => s + a.peso, 0);
    if (total === 0) {
      vazias.push(j);
      return;
    }
    for (let c = 0; c < 3; c++) medias[j * 3 + c] = soma[c]! / total;
    // a MÉDIA do τ em cada fatia de área, e não o τ do meio dela: uma faixa
    // estreita e densa (o F na última região) cabe na fatia de cima e não
    // some, como sumiria com o do meio
    amostras.sort((a, b) => a.tau - b.tau);
    const fatia = total / QUANTIS_DO_TAU;
    let q = 0;
    let livre = fatia;
    for (const a of amostras) {
      let resta = a.peso;
      while (resta > 0) {
        const parte = q === QUANTIS_DO_TAU - 1 ? resta : Math.min(resta, livre);
        quantis[j * QUANTIS_DO_TAU + q]! += (a.tau * parte) / fatia;
        resta -= parte;
        livre -= parte;
        if (livre <= 0 && q < QUANTIS_DO_TAU - 1) {
          q++;
          livre = fatia;
        }
      }
    }
  });
  for (const j of vazias) {
    const vizinha = [...REGIOES_DO_ANEL.keys()]
      .sort((a, b) => Math.abs(a - j) - Math.abs(b - j))
      .find((k) => !vazias.includes(k));
    if (vizinha === undefined) continue;
    quantis.copyWithin(j * QUANTIS_DO_TAU, vizinha * QUANTIS_DO_TAU, (vizinha + 1) * QUANTIS_DO_TAU);
    medias.copyWithin(j * 3, vizinha * 3, vizinha * 3 + 3);
  }
  return { quantis, medias };
}

/**
 * Anéis U/N/Q/H — raios CITADOS de DADOS-ANEIS-F6.md, em unidades do
 * raio equatorial BODY_AXES. Urano: anel 6 → ε (French24 / PDS-U).
 * Netuno: Le Verrier → Adams (dePater18). Quaoar: Q2R → Q1R (Pereira23)
 * — os DOIS anéis finos, cada um NO raio citado (rInt = Q2R, rExt = Q1R).
 * Haumea: o ÚNICO anel, de borda a borda (Ortiz17).
 */
export const ANEIS_CITADOS: Record<string, { rInt: number; rExt: number }> = {
  saturn: ANEL_SATURNO,
  uranus: { rInt: 41837.09 / 25559, rExt: 51149.07 / 25559 },
  neptune: { rInt: 53200 / 24764, rExt: 62933 / 24764 },
  // km publicados [Pereira23] sobre o raio EQUATORIAL da malha
  // (BODY_AXES.quaoar[0] = 543×1,18). Dividir pelo raio equivalente
  // 543 km esticava o anel 18% — a malha já está no elipsoide.
  quaoar: {
    rInt: 2520 / BODY_AXES.quaoar[0],
    rExt: 4057 / BODY_AXES.quaoar[0],
  },
  // Haumea [Ortiz et al. 2017, Nature 550, 219]: UM anel a 2 287 km do
  // centro (± 75 km), ~70 km de largura, no plano equatorial — o da
  // rotação e o da órbita de Hi'iaka. Aqui, de borda a borda: 2 287 ± 35 km
  // sobre o raio EQUATORIAL da malha (BODY_AXES.haumea[0]).
  haumea: {
    rInt: (2287 - 35) / BODY_AXES.haumea[0],
    rExt: (2287 + 35) / BODY_AXES.haumea[0],
  },
};

/**
 * AS FAIXAS FINAS DE QUAOAR, em raios equatoriais da malha (km ÷
 * `BODY_AXES.quaoar[0]`, a régua de {@link ANEIS_CITADOS}): Q2R ~10 km e
 * Q1R, o NÚCLEO denso de ~5 km (Morgado23, Nature 614, 239; Pereira23,
 * A&A 673, L4). A parte difusa de Q1R, de até ~300 km, não é desenhada: é a
 * que o dado dá de menos certo, e uma faixa larga voltaria a inventar.
 */
const LARGURA_Q2R = 10 / BODY_AXES.quaoar[0];
const LARGURA_Q1R = 5 / BODY_AXES.quaoar[0];

/**
 * A FOLGA DA MALHA em volta das faixas finas, em raios equatoriais. As
 * faixas de Quaoar nascem NA borda da malha (Q2R em `rInt`, Q1R em `rExt`)
 * e o piso de ~1,5 px do fragmento as alarga para os dois lados: sem folga
 * a malha cortaria metade delas. De RASANTE o piso pesa mais: um pixel
 * vale muitos raios na direção achatada do anel. 0,5 raio cobre o piso até
 * d = 16 com o olhar a uns 4° do plano do anel (tela de 900 px; mais alta,
 * menos); mais rasante que isso a faixa fica mais fina que o piso — de lado
 * ela é uma linha de qualquer jeito. Custa pouco: fora da faixa o
 * fragmento descarta logo, antes da luz.
 */
export const FOLGA_DAS_FAIXAS = 0.5;

/**
 * O ANEL QUE É DISCO (12/11/2026): a faixa cobre ao menos esta fração do
 * raio externo. Saturno (0,52) passa; os fios finos de Urano (0,18), de
 * Netuno (0,15), de Haumea e o par de Quaoar (0,38, dois fios com vazio no
 * meio) não — eles não mudam o tamanho do que se vê.
 */
export const FAIXA_DE_DISCO = 0.45;

/**
 * O RAIO DO ASSUNTO, em pc: o corpo, ou o anel quando o anel é disco. É a
 * régua do quadro de perto (a escada enquadra planeta + anéis) e do que
 * cede diante dele (nomes sobre o disco, linhas de outra escala). `null`
 * para quem não está em `BODY_AXES`.
 */
export function raioDoAssuntoPc(id: string): number | null {
  if (!BODY_AXES[id]) return null;
  const r = raiosDoGigantePc(id).a;
  const anel = ANEIS_CITADOS[id];
  return anel && (anel.rExt - anel.rInt) / anel.rExt >= FAIXA_DE_DISCO ? r * anel.rExt : r;
}

/** Raios do corpo em pc — BODY_AXES pelos conversores únicos. */
export function raiosDoGigantePc(id: string): { a: number; c: number; b: number } {
  const [aKm, bKm, cKm] = BODY_AXES[id];
  return {
    a: (aKm / AU_KM) * AU_PARA_PC,
    c: (cKm / AU_KM) * AU_PARA_PC,
    b: (bKm / AU_KM) * AU_PARA_PC,
  };
}

/** Posição heliocêntrica em UA: efeméride viva, senão RETRATO. */
export function posicaoDoGiganteUA(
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

/**
 * O CENTRO DO GIGANTE NA CENA (pc, equatorial J2000) na data: a mesma
 * conta com que o `atualizar` o põe no lugar quando não está no pino — a
 * posição heliocêntrica (`posicaoDoGiganteUA`) girada para o equador e
 * levada a parsecs. Escreve em `out` e devolve a posição em UA (eclíptica),
 * ou null sem posição (aí `out` não é tocado). Quem acompanha o corpo no
 * filme (`cinematic/acompanhar.ts`) lê daqui, para a câmera e o corpo andarem
 * pela mesma conta.
 */
export function centroDoGiganteNaCena(
  id: string,
  jdTdb: number,
  fonte: FonteDeEfemerides | null,
  out: THREE.Vector3
): { x: number; y: number; z: number } | null {
  const p = posicaoDoGiganteUA(id, jdTdb, fonte);
  if (!p) return null;
  const eq = eclipticaParaEquatorial([p.x, p.y, p.z]);
  out.set(eq[0] * AU_PARA_PC, eq[1] * AU_PARA_PC, eq[2] * AU_PARA_PC);
  return p;
}

// ------------------------------------------------------------
// GLSL
// ------------------------------------------------------------

export const GIGANTE_VERT = /* glsl */ `
varying vec3 vLocal;
varying vec2 vUv;
void main() {
  vLocal = position;
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const GLSL_NORMAL_ELIPSOIDE = /* glsl */ `
// gradiente exato do elipsoide no ponto p da esfera unitária (antes da
// escala): esc = (1, a/c, a/b)
vec3 normalDoCorpo(vec3 p, vec3 esc) { return normSeguro(p * esc); }
`;

/**
 * Sombra anel→planeta: interseção analítica com o plano equatorial
 * (y=0 no frame local: +Y é o polo, a convenção da SphereGeometry).
 * Densidade lida da placa alpha — não o 0,34 fixo do doador.
 *
 * ------------------------------------------------------------
 * NÃO HÁ FADE POR N·L AQUI, E ISSO É O ITEM 104 (S1, 26/08)
 * ------------------------------------------------------------
 * Até 26/08 esta função morria à força perto do terminador
 * (`smoothstep(0.0, 0.05, ndotl)`), e a queixa dele foi o resultado:
 * *"a transicao da sombra dos aneis para regiao de penumbra/noite nao
 * está bem feita. tinha que ser seamless"*. O fade não costurava —
 * ele ABRIA UM BURACO: a sombra sumia em N·L → 0 enquanto a logística
 * do terminador ainda vaza ~5 % de Sol EM N·L = 0, e a luz vazada
 * ficava acesa sozinha. Medido na vista da prancha, na linha y = 440:
 * o pixel caía a ~8 bytes dentro da sombra e SUBIA a ~65 na fronteira,
 * antes de morrer na noite. Uma tira clara entre a sombra e o escuro.
 *
 * A ordem do NASA Eyes não tem rampa nenhuma
 * (`getLightColorFromShadowRings`): a única validade é GEOMÉTRICA — o
 * raio até o plano do anel tem de ir para o lado do Sol (`d > 0.0`, o
 * nosso `t > 0`) e cair dentro da janela de raios —, e a sombra
 * multiplica a luz que CHEGA, antes do terminador. Assim sombra e
 * crepúsculo mordem o MESMO termo e morrem juntos na fronteira:
 * seamless por construção, sem fade. O comentário que pedia o fade
 * aqui, de 25/08, lia o risco ao contrário — multiplicar a sombra pela
 * luz do terminador APAGA, não acende.
 *
 * O teto de 0,9 fica: é dose da casa (o Eyes vai a 100 % com
 * `saturate(1 − alpha)`), e mexer nele é conferência com ele, não
 * receita.
 *
 * ------------------------------------------------------------
 * A BUSCA NA PLACA VEM ANTES DOS `return`, E ISSO NÃO É ESTILO
 * ------------------------------------------------------------
 * `texture2D` sem LOD explícito escolhe o mip pela DERIVADA da
 * coordenada, e a derivada é medida no quad de 2×2 pixels que a GPU
 * sombreia junto. Se metade do quad saiu da função antes de calcular
 * `u` — porque caiu fora da janela de raios, ou porque o raio ia para o
 * lado errado —, aquela derivada é lixo: o hardware lê `u` de um
 * registrador que ninguém escreveu. O mip que sai disso é o topo da
 * pirâmide, isto é, a placa INTEIRA amostrada de uma vez (alpha médio
 * 0,5957 na `ring` de Saturno), e a função devolve
 * `1 − 0,5957·0,9 = 0,464` num pixel que devia estar em pleno dia.
 *
 * FOI O QUE A AUDITORIA DE 26/08 MEDIU depois do S1: um ARCO DE
 * PONTINHOS no lado do dia, na borda em que o quad se parte, e —
 * pior — um quadro NÃO-DETERMINÍSTICO, porque o valor do registrador
 * não escrito muda de execução para execução. O par nulo da vista
 * `saturno-anel` (duas capturas do MESMO binário) foi de 446 px para
 * 1.333, e na vista da costura duas execuções do mesmo código
 * discordaram em 1.431 px.
 *
 * O CONSERTO É A ORDEM: `hit`, `r`, `u` e a busca calculam-se
 * INCONDICIONALMENTE, com `clamp(u, 0, 1)` para que a coordenada seja
 * sempre legítima, e as duas recusas geométricas caem DEPOIS. É o mesmo
 * padrão que o `ANEL_FRAG` desta casa já usa na própria placa, logo
 * abaixo — lá a busca também é a primeira linha, e o `discard` vem
 * depois dela.
 */
const GLSL_SOMBRA_ANEL_NO_PLANETA = /* glsl */ `
float sombraDoAnel(vec3 p) {
  if (uAnelAtivo < 0.5) return 1.0;
  if (abs(uDirSolLocal.y) < 1.0e-6) return 1.0;
  float t = -p.y / uDirSolLocal.y;
  vec3 hit = p + uDirSolLocal * t;
  float r = length(hit.xz);
  float vao = max(uAnelRaios.y - uAnelRaios.x, 1.0e-6);
  float u = ((r - uAnelRaios.x) / vao) * U_ESCALA + U_BASE;
  // O SOL É UM DISCO, e a meia-penumbra no plano do anel é t·θ☉ — o
  // mesmo uSolAngRad medido que já macia a sombra do globo NO anel,
  // agora do lado de cá. Três amostras ¼-½-¼ do perfil trocam o degrau
  // por borda; o teto de 0,9 fica, que é dose desta casa.
  float meia = min(abs(t) * uSolAngRad / vao * U_ESCALA, 0.04);
  vec3 alfas = vec3(
    texture2D(uMapaAnel, vec2(clamp(u, 0.0, 1.0), 0.5)).a,
    texture2D(uMapaAnel, vec2(clamp(u - meia, 0.0, 1.0), 0.5)).a,
    texture2D(uMapaAnel, vec2(clamp(u + meia, 0.0, 1.0), 0.5)).a
  );
  // O CAMINHO INCLINADO (12/11/2026): o alfa do dado é a opacidade vista
  // de CIMA; o raio de Sol atravessa o anel inclinado e enxerga τ/μ₀. Com
  // o Sol baixo o C e a divisão sombreiam bem mais que o alfa deles — e a
  // divisão continua sendo a linha clara dentro da sombra do B. O τ leva o
  // mesmo fator do B que a placa (REGIOES_DO_ANEL).
  float mu0Sol = max(abs(uDirSolLocal.y), 0.02);
  vec3 tauInclinado = -log(max(1.0 - alfas, vec3(1.0e-3)))
    * (regiaoDoAnel(r * KM_POR_RAIO).z / mu0Sol);
  float a = dot(1.0 - exp(-tauInclinado), vec3(0.5, 0.25, 0.25));
  if (t <= 0.0) return 1.0;
  if (r <= uAnelRaios.x || r >= uAnelRaios.y) return 1.0;
  return 1.0 - a * 0.9;
}
`;

/**
 * Lambert dos quatro; Saturno liga a sombra do anel pelo flag.
 *
 * ITEM 93 — A RECEITA DO EYES. O `max(N·L, 0)` cru virou
 * `terminadorSuave` (a logística s=3 do Phong deles), e a LANTERNA DE
 * LEITURA de 15 % entra DEPOIS do Sol, com a soma saturada em 1. As três
 * peças vêm de `luzDaVisita.ts` e acendem juntas em `assistida`; em
 * `real` os dois uniformes são 0 e este fragmento devolve o Lambert cru
 * de antes. Ver `docs/reference/nasa-eyes-brilho-assistido-contrato.md`
 * §4 — e a DIVERGÊNCIA declarada em `luzDaVisita.ts`: a lanterna aqui
 * respeita as duas sombras, porque acender uma sombra é apagar um fato
 * medido.
 *
 * O VÉU PALHA (§4.4) É A QUARTA PEÇA, e ela só existe em SATURNO: os
 * outros três entram no mesmo `globoComVeu` com coluna 0 e saem por ele
 * bit a bit. O véu é a ÚLTIMA coisa que acontece — mistura no limbo,
 * depois da superfície —, e o que o acende é `luzSol`, **não** a soma com
 * a lanterna: no Eyes a luz de câmera está na origem e a atmosfera a
 * pula. Trocar esse argumento pela soma seria acender palha na noite de
 * Saturno e no modo `real`.
 *
 * O `ndotlGeo` CRU continua sendo quem manda no ECLIPSE: ele é geometria,
 * não luz — passar a curva macia ali acenderia a sombra meio pixel antes
 * do terminador de verdade. A sombra do ANEL deixou de olhar N·L em 26/08
 * (item 104, S1): a validade dela é só geométrica, e o terminador entra
 * DEPOIS, multiplicando o mesmo termo.
 */
/**
 * RINGSHINE — O ANEL ILUMINA A NOITE DO GLOBO. O gêmeo exato do
 * planetshine: lá o globo acende o anel, aqui o anel acende o globo. Sem
 * ele o lado noturno de Saturno é carvão, e as fotos da Cassini
 * (PIA08329) mostram que não é.
 *
 * A LUT TEM 64 LATITUDES e o índice dela é o SENO DA NORMAL do
 * elipsoide, que é o que o fragmento tem na mão (`n.y`). Para cada
 * latitude, a irradiância é a integral do anel como fonte EXTENSA:
 *
 *     E/F = (1/π) · Σ (I/F)(anel) · cos(incidência) · dΩ
 *
 * varrida em 12 anéis × 8 azimutes (a metade, dobrada por simetria). O
 * `I/F` de cada pedaço é a MESMA `camadaDeParticulas` que desenha o anel
 * na tela, com o mesmo τ do perfil medido e a mesma âncora
 * {@link IF_RETRO_DO_GELO} — o globo é iluminado pelo anel que a câmera
 * vê, não por um segundo anel inventado ao lado. A face é a do
 * hemisfério: quem está do lado do Sol vê a face iluminada, quem está do
 * outro vê a face escura, e ali o ramo é o de transmissão.
 *
 * A SOMBRA DO GLOBO NO ANEL ENTRA, com a mesma conta elipsoide do
 * `sombraDoPlaneta`: o pedaço de anel que não vê o Sol não devolve luz
 * nenhuma, e é isso que faz o ringshine afundar perto do ponto
 * anti-solar em vez de brilhar igual em toda a noite.
 *
 * AS APROXIMAÇÕES, declaradas: a LUT vale para o MERIDIANO ANTI-SOLAR
 * (o Sol em azimute π), que é onde o ringshine importa e onde ela é
 * aplicada; o fragmento a apaga no lado do dia. E ela é recalculada só
 * quando o seno da elevação solar anda mais de 2e-3 (≈0,12°) — 12 × 8 ×
 * 64 iterações, e a elevação do Sol sobre o plano do anel leva dias de
 * tempo simulado para andar isso.
 *
 * O segundo binário do dono (retro/frente/lado escuro) NÃO veio: os três
 * canais dele estão normalizados cada um ao próprio máximo, a razão entre
 * as faces se perdeu na assadura, e o modelo de camada desta casa já
 * responde pelas duas faces.
 */
export const RINGSHINE_LATS = 64;
const RINGSHINE_ANEIS = 12;
const RINGSHINE_AZIMUTES = 8;
/** o teto do byte da LUT, em frações do Sol que Saturno recebe */
export const RINGSHINE_ESCALA = 0.02;

const GLSL_RINGSHINE_NO_GLOBO = /* glsl */ `
float ringshineDoAnel(vec3 n, float ndotl) {
  if (uRingshineAtivo < 0.5) return 0.0;
  float latU = clamp(n.y * 0.5 + 0.5, 0.0, 1.0);
  // a LUT foi integrada no meridiano ANTI-SOLAR: no lado do dia o Sol é
  // duas ordens de grandeza maior e ela não tem o que dizer
  float noite = clamp(1.0 - 2.0 * max(ndotl, 0.0), 0.0, 1.0);
  return texture2D(uRingshine, vec2(latU, 0.5)).r * RINGSHINE_ESCALA * noite;
}
`;

/** `faseDoAnel` do GLSL, na CPU — o integrador do ringshine usa a MESMA
 *  curva que o fragmento do anel, e não uma cópia com outro número. */
function faseDoAnelCpu(cosTheta: number, poeira: number): number {
  const g2 = G_DO_ANEL * G_DO_ANEL;
  const hg = (1 - g2) * (1 + g2 - 2 * G_DO_ANEL * cosTheta) ** -1.5;
  const retro = (1 - g2) * (1 + g2 + 2 * G_DO_ANEL) ** -1.5;
  const alfaFase = Math.sqrt(Math.max(2 * (1 + cosTheta), 0));
  const oposicao = 1 + SURTO_DE_OPOSICAO * Math.exp(-alfaFase / LARGURA_DO_SURTO_RAD);
  return (hg / retro) * oposicao + K_DIFRACAO * Math.max(cosTheta, 0) ** 6 * poeira;
}

/** `camadaDeParticulas` do GLSL, na CPU, devolvendo o I/F JÁ NA ÁREA (o
 *  produto `x·y` de lá) — que é o que uma integral de fonte extensa
 *  quer. */
export function camadaDeParticulasCpu(
  tau: number, mu0: number, mu: number, fase: number, mesmoLado: number
): number {
  const amp = 2 * fase;
  if (mesmoLado > 0) {
    return amp * (mu0 / (mu + mu0)) * (1 - Math.exp(-tau * (1 / mu + 1 / mu0)));
  }
  const d = mu0 - mu;
  return Math.abs(d) < 1e-3
    ? amp * (tau / mu0) * Math.exp(-tau / mu0)
    : amp * (mu0 / d) * (Math.exp(-tau / mu0) - Math.exp(-tau / mu));
}

/** O ponto (x, z) do plano do anel está na sombra do globo? A mesma
 *  conta elipsoide de `sombraDoPlaneta`, sem a penumbra (aqui ela vale
 *  menos de um dos 12 anéis). */
function anelNaSombraDoGlobo(
  x: number, z: number, sx: number, sy: number, k: number
): boolean {
  const dn = Math.hypot(sx, sy / k);
  const dx = sx / dn;
  const dy = sy / k / dn;
  const aproxima = -x * dx;
  if (aproxima <= 0) return false;
  return Math.hypot(x + dx * aproxima, dy * aproxima, z) < 1;
}

/**
 * A LUT viva. Nasce do perfil medido (τ por anel), e o único número que
 * ela recebe por quadro é o SENO da elevação do Sol sobre o plano.
 */
class RingshineDoAnel {
  readonly textura: THREE.DataTexture;
  private readonly bytes: Uint8Array;
  private readonly aneis: readonly { r: number; tau: number; albedo: number; poeira: number }[];
  private readonly kPolar: number;
  private senoEscrito = Number.NaN;

  constructor(perfil: Uint8Array, kPolar: number) {
    this.kPolar = kPolar;
    this.bytes = new Uint8Array(RINGSHINE_LATS * 4);
    this.textura = new THREE.DataTexture(this.bytes, RINGSHINE_LATS, 1);
    this.textura.minFilter = THREE.LinearFilter;
    this.textura.magFilter = THREE.LinearFilter;
    this.textura.wrapS = THREE.ClampToEdgeWrapping;
    this.textura.wrapT = THREE.ClampToEdgeWrapping;
    this.textura.needsUpdate = true;
    const caixas = PERFIL_DO_ANEL.caixas;
    const aneis: { r: number; tau: number; albedo: number; poeira: number }[] = [];
    for (let i = 0; i < RINGSHINE_ANEIS; i++) {
      const t = (i + 0.5) / RINGSHINE_ANEIS;
      const idx = Math.min(
        caixas - 1,
        Math.max(0, Math.round((t * U_PERFIL_ESCALA + U_PERFIL_BASE) * caixas))
      );
      const alfa = (perfil[idx * 4 + 3] ?? 0) / 255;
      const r = ANEL_SATURNO.rInt + t * (ANEL_SATURNO.rExt - ANEL_SATURNO.rInt);
      const regiao = regiaoDoAnelCpu(r * ANEL_DE_SATURNO.raioEquatorialKm);
      aneis.push({
        r,
        tau: -Math.log(Math.max(1 - alfa, 1e-3)) * regiao.fatorTau,
        albedo: regiao.albedo,
        poeira: regiao.poeira,
      });
    }
    this.aneis = aneis;
  }

  atualizar(senoSolar: number): void {
    if (Math.abs(senoSolar - this.senoEscrito) < 2e-3) return;
    this.senoEscrito = senoSolar;
    const k = this.kPolar;
    const mu0 = Math.max(Math.abs(senoSolar), 0.02);
    const hemisferioDoSol = senoSolar >= 0 ? 1 : -1;
    const largura = (ANEL_SATURNO.rExt - ANEL_SATURNO.rInt) / RINGSHINE_ANEIS;
    const dPsi = Math.PI / RINGSHINE_AZIMUTES;
    // o Sol em azimute π: este é o meridiano ANTI-SOLAR
    const sx = -Math.sqrt(Math.max(1 - senoSolar * senoSolar, 0));
    const sy = senoSolar;
    for (let li = 0; li < RINGSHINE_LATS; li++) {
      const ny = ((li + 0.5) / RINGSHINE_LATS) * 2 - 1;
      const nx = Math.sqrt(Math.max(1 - ny * ny, 0));
      // do seno da NORMAL de volta ao ponto no elipsoide
      const fi = Math.atan2(k * ny, nx);
      const px = Math.cos(fi);
      const py = k * Math.sin(fi);
      const mesmoLado = (py >= 0 ? 1 : -1) === hemisferioDoSol ? 1 : -1;
      let soma = 0;
      for (const anel of this.aneis) {
        for (let j = 0; j < RINGSHINE_AZIMUTES; j++) {
          const psi = (j + 0.5) * dPsi;
          const ax = anel.r * Math.cos(psi);
          const az = anel.r * Math.sin(psi);
          const dx = ax - px;
          const dy = -py;
          const dist = Math.hypot(dx, dy, az);
          if (dist < 1e-3) continue;
          const cosInc = (nx * dx + ny * dy) / dist;
          if (cosInc <= 0) continue;
          const cosEmis = Math.abs(dy) / dist;
          if (cosEmis < 1e-3) continue;
          if (anelNaSombraDoGlobo(ax, az, sx, sy, k)) continue;
          const mu = Math.max(cosEmis, 0.02);
          const cosTheta = (sx * dx + sy * dy) / dist;
          const iF = anel.albedo * camadaDeParticulasCpu(
            anel.tau, mu0, mu, faseDoAnelCpu(cosTheta, anel.poeira), mesmoLado
          );
          soma += iF * cosInc * ((anel.r * largura * dPsi * 2 * cosEmis) / (dist * dist));
        }
      }
      const v = Math.min(1, soma * (IF_RETRO_DO_GELO / Math.PI) / RINGSHINE_ESCALA);
      const b = Math.round(Math.max(v, 0) * 255);
      this.bytes[li * 4] = b;
      this.bytes[li * 4 + 1] = b;
      this.bytes[li * 4 + 2] = b;
      this.bytes[li * 4 + 3] = 255;
    }
    this.textura.needsUpdate = true;
  }
}

/**
 * O PERFIL VIVO, UMA VEZ POR SESSÃO. Não passa pelo pipeline de
 * `texturas.ts` de propósito: aquilo escolhe variante por tier e por
 * largura, e isto não é imagem — são 14 KB de MEDIDA, que não têm
 * versão de 1k nem se decodificam de sRGB. É pedido junto da primeira
 * imagem de Saturno e não é descartado com o corpo: o corpo renasce, o dado não
 * muda, e 8 KB não são dose de VRAM.
 */
let perfilDoAnelVivo: {
  textura: THREE.DataTexture;
  bytes: Uint8Array;
  /** só com {@link BRILHO_MEDIDO_DO_ANEL}; null se o arquivo não veio */
  brilho: { textura: THREE.DataTexture; dados: Uint16Array } | null;
} | null = null;
let perfilDoAnelPedido: Promise<void> | null = null;

/**
 * O BRILHO MEDIDO, pelo mesmo `fetchBinary` do perfil. Arquivo ausente ou
 * de tamanho errado (ainda não assado; o dev devolve a página no lugar)
 * vira `null` e o anel fica o de hoje. Sobe em MEIA-PRECISÃO (RGBA16F, que
 * o WebGL2 filtra sem extensão) com os mipmaps feitos aqui: gerá-los na GPU
 * pediria formato renderizável, que meia-precisão não é sem extensão.
 */
async function pedirBrilhoDoAnel(
  base: string,
  sinal?: AbortSignal
): Promise<{ textura: THREE.DataTexture; dados: Uint16Array } | null> {
  try {
    const cru = await fetchBinary(`${base}${ANEL_DE_SATURNO.brilho.arquivo}`, sinal);
    const esperado = PERFIL_DO_ANEL.caixas * 4 * 2;
    if (cru.byteLength !== esperado) {
      throw new Error(`${cru.byteLength} B, esperado ${esperado}`);
    }
    const vista = new DataView(cru);
    const dados = Uint16Array.from({ length: cru.byteLength / 2 }, (_, k) =>
      vista.getUint16(k * 2, true)
    );
    const mipmaps: { data: Uint16Array; width: number; height: number }[] = [];
    let nivel = Float32Array.from(dados, (v) => v / 65535);
    for (let largura: number = PERFIL_DO_ANEL.caixas; ; largura /= 2) {
      mipmaps.push({
        data: Uint16Array.from(nivel, (v) => THREE.DataUtils.toHalfFloat(v)),
        width: largura,
        height: 1,
      });
      if (largura === 1) break;
      const metade = new Float32Array(largura * 2);
      for (let k = 0; k < metade.length; k++) {
        const i = Math.floor(k / 4);
        const c = k % 4;
        metade[k] = (nivel[i * 8 + c]! + nivel[i * 8 + 4 + c]!) / 2;
      }
      nivel = metade;
    }
    const textura = new THREE.DataTexture(
      mipmaps[0]!.data,
      PERFIL_DO_ANEL.caixas,
      1,
      THREE.RGBAFormat,
      THREE.HalfFloatType
    );
    textura.mipmaps = mipmaps;
    textura.generateMipmaps = false;
    textura.minFilter = THREE.LinearMipmapLinearFilter;
    textura.magFilter = THREE.LinearFilter;
    textura.anisotropy = 4;
    textura.wrapS = THREE.ClampToEdgeWrapping;
    textura.wrapT = THREE.ClampToEdgeWrapping;
    textura.needsUpdate = true;
    return { textura, dados };
  } catch (erro) {
    // a sessão abortou: o perfil inteiro cai junto, sem guardar um anel
    // sem brilho no módulo
    if (sinal?.aborted) throw erro;
    console.warn('[gigante] brilho medido do anel não veio; fica o anel de hoje', erro);
    return null;
  }
}

/** `sinal` é o da SESSÃO, o mesmo para todos os corpos: a promessa é
 *  partilhada, então nenhum corpo sozinho pode cancelá-la */
export async function pedirPerfilDoAnel(base: string, sinal?: AbortSignal): Promise<void> {
  perfilDoAnelPedido ??= (async () => {
    // pelo MESMO caminho de rede dos outros .bin da casa: `fetchBinary`
    // prefere o irmão .gz e descomprime no cliente (o Pages serve o cru
    // opaco); só o .gz é publicado
    // os dois juntos: um atrás do outro o anel esperava duas voltas da rede
    const [cru, brilho] = await Promise.all([
      fetchBinary(`${base}${PERFIL_DO_ANEL.arquivo}`, sinal),
      BRILHO_MEDIDO_DO_ANEL ? pedirBrilhoDoAnel(base, sinal) : null,
    ]);
    const bytes = new Uint8Array(cru);
    const esperado = PERFIL_DO_ANEL.caixas * 4;
    if (bytes.length !== esperado) {
      throw new Error(`perfil do anel: ${bytes.length} B, esperado ${esperado}`);
    }
    const textura = new THREE.DataTexture(bytes, PERFIL_DO_ANEL.caixas, 1);
    // mipmap + anisotropia porque a estrutura fina do perfil (Encke tem
    // 9 caixas) cintila de longe e de esguelha, que é o mesmo motivo
    // pelo qual a placa os tinha
    textura.generateMipmaps = true;
    textura.minFilter = THREE.LinearMipmapLinearFilter;
    textura.magFilter = THREE.LinearFilter;
    textura.anisotropy = 4;
    textura.wrapS = THREE.ClampToEdgeWrapping;
    textura.wrapT = THREE.ClampToEdgeWrapping;
    textura.needsUpdate = true;
    perfilDoAnelVivo = { textura, bytes, brilho };
  })().catch((erro: unknown) => {
    perfilDoAnelPedido = null; // a falha (de rede) não fica guardada: o próximo pede de novo
    throw erro;
  });
  return perfilDoAnelPedido;
}

export const GIGANTE_LAMBERT_FRAG = /* glsl */ `
uniform sampler2D uMapaDia;
uniform sampler2D uMapaAnel;
uniform vec3 uDirSolLocal;
uniform vec3 uCamLocal;
uniform float uLuzGanho;
uniform vec3 uNormalEsc;
uniform vec3 uEscalaLocal;
uniform float uAnelAtivo;
uniform vec2 uAnelRaios;
uniform float uSolAngRad;
uniform sampler2D uRingshine;
uniform float uRingshineAtivo;
varying vec3 vLocal;
varying vec2 vUv;
const float U_ESCALA = ${U_PERFIL_ESCALA};
const float U_BASE = ${U_PERFIL_BASE};
const float RINGSHINE_ESCALA = ${RINGSHINE_ESCALA};
vec3 normSeguro(vec3 v) { return v / max(length(v), 1.0e-6); }
${GLSL_NORMAL_ELIPSOIDE}
${GLSL_SOMBRA_ECLIPSE}
${GLSL_LUZ_DA_VISITA}
${GLSL_VEU_DE_SATURNO}
${GLSL_REGIAO_DO_ANEL}
${GLSL_SOMBRA_ANEL_NO_PLANETA}
${GLSL_RINGSHINE_NO_GLOBO}
void main() {
  vec3 n = normalDoCorpo(vLocal, uNormalEsc);
  vec3 pElip = vLocal * uEscalaLocal;
  float ndotlGeo = dot(n, uDirSolLocal);
  vec3 albedo = texture2D(uMapaDia, vUv).rgb;
  vec3 view = normSeguro(uCamLocal - pElip);
  vec3 eclipse = fatorDeEclipse(pElip, n, ndotlGeo);
  vec3 sombras = eclipse * sombraDoAnel(pElip);
  // o ringshine é LUZ, não assistência: entra ao lado do Sol (acende a
  // superfície e a palha do véu) e FORA de sombras — a sombra do anel
  // apaga o Sol, não o próprio anel.
  vec3 luzSol =
    (vec3(terminadorSuave(ndotlGeo)) * sombras + vec3(ringshineDoAnel(n, ndotlGeo)))
    * uLuzGanho;
  vec3 fill = lanternaDeLeitura(n, view, eclipse);
  gl_FragColor =
    vec4(globoComVeu(albedo, luzSol, fill, opacidadeDoVeu(dot(n, view))), 1.0);
}
`;

/**
 * O GIGANTE PROCEDURAL (13/11/2026) — os gigantes e sub-Netunos das
 * outras estrelas, sob a MESMA luz do `GIGANTE_LAMBERT_FRAG` (Lambert,
 * logística, lanterna, eclipse) e sem mapa: as faixas, os fios e as
 * tempestades saem do ruído com a semente do planeta, e as duas cores
 * (`uCorClara`, `uCorEscura`) vêm da classe de nuvens pela temperatura
 * (`world/exoplanetas.ts`). `uFaixas` = (número de faixas, contraste,
 * turbulência, tempestades). Onde a atmosfera é quente o bastante, o
 * brilho próprio entra pela lei de Planck do chunk comum (`brilhoNaTela`),
 * com a temperatura desenhada pelas faixas, pelas tempestades e pelo
 * limbo. É tudo imaginado a partir da classe, menos a cor de HD 189733 b,
 * que é medida.
 */
export const GIGANTE_PROC_FRAG = /* glsl */ `
uniform vec3 uDirSolLocal;
uniform vec3 uCamLocal;
uniform float uLuzGanho;
uniform vec3 uNormalEsc;
uniform vec3 uEscalaLocal;
uniform vec3 uCorClara;
uniform vec3 uCorEscura;
uniform vec4 uFaixas;
varying vec3 vLocal;
varying vec2 vUv;
vec3 normSeguro(vec3 v) { return v / max(length(v), 1.0e-6); }
${GLSL_NORMAL_ELIPSOIDE}
${GLSL_SOMBRA_ECLIPSE}
${GLSL_LUZ_DA_VISITA}
${GLSL_RUIDO_DE_VALOR}
${GLSL_FACE_DO_EXOPLANETA}
const float PI = 3.14159265;
void main() {
  vec3 n = normalDoCorpo(vLocal, uNormalEsc);
  vec3 pElip = vLocal * uEscalaLocal;
  vec3 p = normSeguro(vLocal);
  float lat = asin(clamp(p.y, -1.0, 1.0));
  float lon = atan(p.z, p.x);
  // as faixas: a latitude torcida pela turbulência (forte nas bordas,
  // com redemoinhos em fila), larguras sorteadas pela semente
  float torcao = fbm(vec3(p.x * 2.5, p.y * 9.0, p.z * 2.5) + uSemente, 5) - 0.5;
  float redemoinho = fbm(vec3(p.x * 9.0, p.y * 28.0, p.z * 9.0) + uSemente.yzx, 4) - 0.5;
  float y = lat + (torcao * 0.1 + redemoinho * 0.035) * uFaixas.z;
  float largas = ruido(vec3(uSemente.x, y * uFaixas.x * 0.55, uSemente.z));
  float faixa = 0.7 * smoothstep(0.3, 0.7, largas) + 0.3 * (0.5 + 0.5 * sin(y * uFaixas.x * 2.3 + uSemente.y));
  // os fios ao longo dos paralelos
  float fios = fbm(vec3(p.x * 6.0, p.y * 70.0, p.z * 6.0) + uSemente.zxy, 4) - 0.5;
  faixa = clamp(faixa + fios * 0.45 * uFaixas.z, 0.0, 1.0);
  float k = mix(0.5, faixa, uFaixas.y);
  vec3 albedo = mix(uCorEscura, uCorClara, k);
  // as tempestades: ovais com redemoinho, claras ou escuras pela semente,
  // três vezes mais longas que largas (o vento das faixas as estica), com
  // a borda rasgada pelo ruído e sem anel duro. Ficam nas latitudes médias
  // e, no travado, a menos de ~40° do meridiano embaixo da estrela (+x): é
  // onde a fase cheia as mostra de frente — no limbo uma oval encurtada
  // virava um furo redondo. E perto da beira do disco a visada rasante
  // atravessa mais névoa por cima das nuvens: o contraste de tudo cai, e a
  // tempestade some antes de ficar redonda
  vec3 dirCam = normSeguro(uCamLocal - pElip);
  float mu = clamp(dot(n, dirCam), 0.0, 1.0);
  float nevoa = 1.0 - smoothstep(0.15, 0.5, mu);
  float nuvemAlta = 0.0;
  for (int i = 0; i < 4; i++) {
    if (float(i) >= uFaixas.w) break;
    vec3 h = hash33(uSemente + float(i) * 13.17);
    float latT = (h.x < 0.5 ? -1.0 : 1.0) * mix(0.15, 0.55, fract(h.x * 2.0));
    float lonT = uFace.w > 0.5 ? (h.y - 0.5) * 1.4 : h.y * 2.0 * PI;
    float dl = mod(lon - lonT + PI, 2.0 * PI) - PI;
    float a = 0.1 + 0.1 * h.z;
    vec2 d = vec2(dl * cos(latT) / a, (lat - latT) * 3.0 / a);
    if (dot(d, d) > 3.0) continue;
    float r = length(d) + 0.35 * (ruido(vec3(d * 1.6, float(i) * 3.1) + uSemente) - 0.5);
    float giro = (1.0 - smoothstep(0.0, 1.2, r)) * 3.0;
    vec2 dr = vec2(cos(giro) * d.x - sin(giro) * d.y, sin(giro) * d.x + cos(giro) * d.y);
    float miolo = 1.0 - smoothstep(0.35, 1.0, r);
    float colar = (1.0 - smoothstep(0.8, 1.4, r)) - miolo;
    float textura = 0.85 + 0.3 * ruido(vec3(dr * vec2(2.0, 4.0), float(i) * 7.0) + uSemente);
    vec3 cor = h.z > 0.45 ? mix(uCorClara, vec3(1.0), 0.15) : mix(uCorEscura, uCorClara, 0.1) * vec3(1.1, 0.85, 0.75);
    miolo *= 1.0 - nevoa;
    albedo = mix(albedo, cor * textura, miolo * 0.85);
    albedo = mix(albedo, uCorClara, colar * 0.25 * (1.0 - nevoa));
    nuvemAlta = max(nuvemAlta, miolo);
  }
  albedo = mix(albedo, mix(uCorEscura, uCorClara, 0.5), 0.5 * nevoa);
  float ndotlGeo = dot(n, uDirSolLocal);
  vec3 sombras = fatorDeEclipse(pElip, n, ndotlGeo);
  vec3 luzSol = vec3(terminadorSuave(ndotlGeo)) * uLuzGanho * sombras;
  vec3 fill = lanternaDeLeitura(n, dirCam, sombras);
  // o brilho próprio: onde a nuvem é rala (faixa escura) se vê mais fundo e
  // mais quente, como as manchas de Júpiter em 5 µm; a tempestade é nuvem
  // alta, mais fria; e a visada rasante da beira do disco só alcança as
  // camadas de cima, mais frias (o escurecimento do limbo). Pela lei de
  // Planck, ±10 % de temperatura são cinco vezes o brilho no visível: é
  // isso que desenha as faixas por cima do brilho do gigante jovem
  vec3 brilho = vec3(0.0);
  if (uBrilho.x > 0.0) {
    float T = temperaturaLocal(p, uDirSolLocal) * (1.0 + 0.2 * (0.5 - k) - 0.08 * nuvemAlta);
    brilho = brilhoNaTela(T * pow(0.55 + 0.45 * mu, 0.25));
  }
  gl_FragColor = vec4(albedo * luzDoGlobo(luzSol, fill) * uCorDaLuz + brilho, 1.0);
}
`;

export const ANEL_VERT = /* glsl */ `
varying vec3 vPos;
void main() {
  vPos = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

/**
 * I/F do anel A/B em RETROESPALHAMENTO, com Sol e câmera à mesma
 * elevação sobre o plano — o número âncora desta casa para o gelo.
 *
 * É a grandeza que Voyager e Cassini de fato mediram (o anel B sai em
 * ~0,5 em baixa fase, contra ~0,6 no centro do disco de Saturno), e é
 * por isso que nas fotos o anel bate ou passa o globo. Ancora-se ELA,
 * e não `ϖ₀` e `P(α)` soltos: destes dois a casa não tem tabela, e
 * fingir que tem seria número inventado com cara de ciência.
 */
export const IF_RETRO_DO_GELO = 0.5;

/**
 * A COR do gelo do anel, normalizada a luminância 1 — medida na PRÓPRIA
 * placa, na média dos 1 803 texels em que ela é opaca (alpha > 0,90),
 * que é a única parte dela em que a croma é confiável.
 *
 * POR QUE NÃO USAR A CROMA DA PLACA INTEIRA: ela tem MATTE. Medido no
 * arquivo, faixa a faixa, a razão azul/vermelho acompanha o alpha —
 * 0,75 (o tan correto) onde alpha > 0,8, e 2,7 onde alpha < 0,2. Anel
 * nenhum é azul; aquilo é o fundo do arquivo de origem sangrando no
 * semitransparente. Sob a chapa Lambert antiga o azul não aparecia
 * porque tudo estava escuro demais para ter cor; ao acender o anel ele
 * virou um halo violeta no C — visto a olho na primeira foto desta
 * obra, não medido por régua nenhuma.
 */
export const COR_DO_GELO_DO_ANEL = [1.145, 0.97, 0.867] as const;

/**
 * O ANEL É UMA CAMADA DE PARTÍCULAS, NÃO UMA CHAPA LAMBERT.
 *
 * A QUEIXA DO DONO (2026-08-25, olhando as fotos do item 91): "os anéis
 * de Saturno não estão visíveis". A foto lhe dava razão — o globo saiu
 * do carvão para a palha e o anel continuou uma mancha marrom.
 *
 * O QUE CAIU, e por quê: o anel era `max(abs(nDotL), 0.12)`, uma chapa
 * Lambert com piso. Inclinar uma chapa Lambert espalha a mesma luz por
 * mais área e o brilho cai com o cosseno. Inclinar uma CAMADA empilha
 * mais partículas na linha de visada na MESMA proporção, e os dois
 * efeitos se cancelam: o brilho de superfície de um anel não desaba com
 * a incidência. Com o Sol rasante sobre o plano — o caso de Saturno
 * agora, logo depois do equinócio de 2025 — o cosseno afundava, o piso
 * de 0,12 assumia, e o anel virava 0,12 × placa escura. Era a lama.
 *
 * O QUE ENTRA: espalhamento simples de camada plano-paralela, a forma
 * clássica (Chandrasekhar) com que a fotometria dos anéis se escreve,
 * com τ lido da opacidade da própria placa:
 *
 *   reflexão (câmera do lado iluminado):
 *     I/F = A · μ₀/(μ+μ₀) · [1 − e^{−τ(1/μ + 1/μ₀)}]
 *   transmissão (câmera do lado escuro):
 *     I/F = A · μ₀/(μ₀−μ) · [e^{−τ/μ₀} − e^{−τ/μ}]
 *
 * A transmissão não é enfeite: é ela que faz o anel B espesso ficar
 * PRETO visto por trás enquanto a divisão de Cassini ACENDE — a imagem
 * que a Cassini tornou famosa, e que a chapa Lambert não sabia fazer.
 *
 * A amplitude `A` sai da âncora, não de constantes soltas: `2 · fase`
 * faz o modelo devolver exatamente {@link IF_RETRO_DO_GELO} quando o
 * Sol está às costas da câmera, a camada é espessa e μ = μ₀. O teste
 * cobra esse identidade.
 */
export const G_DO_ANEL = -0.25;
export const K_DIFRACAO = 1.5;

export const GLSL_CAMADA_DO_ANEL = /* glsl */ `
// assimetria da fase: partícula de regolito de gelo RETROESPALHA
// (g < 0). Suave de propósito — Henyey-Greenstein forte derrubaria o
// anel a um nono do brilho em fase 90°, e o céu real não faz isso.
const float G_DO_ANEL = ${G_DO_ANEL};
// o lobo de DIFRAÇÃO para a frente, que acende o anel contra o Sol. O
// lobo verdadeiro tem segundos de arco (partículas de cm a m) e não
// sobrevive a um pixel: a LARGURA aqui é de cinema (expoente 6, o
// mesmo que a casa já usava), a presença é física.
const float K_DIFRACAO = ${K_DIFRACAO};
const float LARGURA_DO_SURTO = ${glslNum(LARGURA_DO_SURTO_RAD)};
const float SURTO_DE_OPOSICAO = ${glslNum(SURTO_DE_OPOSICAO)};

// opacidade e profundidade óptica são a mesma coisa em duas línguas:
// a placa guarda α = 1 − e^{−τ} visto de cima.
float tauDaOpacidade(float alfa) {
  return -log(max(1.0 - alfa, 1.0e-3));
}

// a FORMA da curva de fase, normalizada em retro (vale 1 quando a fonte
// está às costas da câmera). cosTheta é o cosseno do ângulo de
// ESPALHAMENTO: +1 para a frente, −1 em retro.
//
// SÃO DUAS FUNÇÕES E NÃO UMA porque o lobo de difração PEDE FONTE
// PONTUAL: a largura de cinema (expoente 6) está calibrada para o Sol,
// que de Saturno tem 0,0275° de raio. O globo visto de um ponto do anel
// abre de 25° a 64° — nele o lobo não existe, e deixá-lo aceso punha o
// planetshine 8× acima do devido em vista rasante (medido no item 134).
float hgDoAnel(float cosTheta) {
  float g2 = G_DO_ANEL * G_DO_ANEL;
  float hg = (1.0 - g2) * pow(max(1.0 + g2 - 2.0 * G_DO_ANEL * cosTheta, 1.0e-4), -1.5);
  float retro = (1.0 - g2) * pow(1.0 + g2 + 2.0 * G_DO_ANEL, -1.5);
  return hg / retro;
}
// poeira: a fração do lobo para a frente (REGIOES_DO_ANEL; 1 nos anéis
// procedurais, que ficam como eram). surto: a amplitude do surto de
// oposição (0 nos procedurais). A fase α sai sem acos: 1 + cosθ = 1 − cos α
// ≈ α²/2 na janela estreita em que o surto vale alguma coisa.
float faseDoAnel(float cosTheta, float poeira, float surto) {
  float alfaFase = sqrt(max(2.0 * (1.0 + cosTheta), 0.0));
  float oposicao = 1.0 + surto * exp(-alfaFase / LARGURA_DO_SURTO);
  return hgDoAnel(cosTheta) * oposicao + K_DIFRACAO * pow(max(cosTheta, 0.0), 6.0) * poeira;
}

// x = brilho ONDE a camada cobre, em unidades da âncora de retro;
// y = COBERTURA na linha de visada — mais opaca de esguelha que de
// cima, que é a razão de a divisão fechar quando o anel se deita.
vec2 camadaDeParticulas(float tau, float mu0, float mu, float fase, float mesmoLado) {
  float cobertura = 1.0 - exp(-tau / mu);
  float amp = 2.0 * fase;
  float iF;
  if (mesmoLado > 0.0) {
    iF = amp * (mu0 / (mu + mu0)) * (1.0 - exp(-tau * (1.0 / mu + 1.0 / mu0)));
  } else {
    float d = mu0 - mu;
    iF = abs(d) < 1.0e-3
      ? amp * (tau / mu0) * exp(-tau / mu0)
      : amp * (mu0 / d) * (exp(-tau / mu0) - exp(-tau / mu));
  }
  return vec2(iF / max(cobertura, 1.0e-4), cobertura);
}
`;

/**
 * A SOMBRA DO GLOBO SOBRE O ANEL — ocultador ELIPSOIDE, squash no eixo
 * polar do frame do anel (a cicatriz W5-B, que o dono manda preservar).
 *
 * DEVOLVE A FRAÇÃO DO DISCO SOLAR que o ponto do anel ainda enxerga: 1
 * fora da sombra, 0 na umbra, e no meio a área de um disco cortado por
 * um limbo reto. Duas coisas mudaram, e as duas são medida no lugar de
 * herança:
 *
 * 1. O INTERIOR. Era `0,22` — um número que ninguém mediu, dizendo que
 *    22% da luz atravessa o corpo de Saturno. Não atravessa: luz DIRETA
 *    do Sol na umbra é ZERO, e zero é o que entra. (O que de fato
 *    ilumina a umbra é o brilho do próprio globo, medido e registrado
 *    como pendência em `docs/PENDENCIAS.md`: entre ~5% da luz solar na
 *    borda do anel D e ~0,2% no F — isto é, de 4× a 100× menos do que
 *    o 0,22 pintava, e caindo com o raio em vez de constante.)
 *
 * 2. A BORDA. O Sol é um DISCO, não um ponto: visto de Saturno tem raio
 *    angular de 0,0275° (`uSolAngRad`, medido da distância do corpo).
 *    A meia-penumbra no plano do anel é esse ângulo vezes o caminho até
 *    o ocultador — ~70 km, sub-pixel na maioria das vistas, mas é ela
 *    que troca o degrau serrilhado por uma borda. A aproximação
 *    declarada é o LIMBO RETO (o globo é ~2 000× maior em ângulo que a
 *    penumbra) e o disco solar UNIFORME (sem escurecimento de bordo);
 *    a meia-penumbra sai no frame já achatado, o que a distorce em até
 *    10% num número que vale menos de um pixel.
 */
export const GLSL_SOMBRA_DO_PLANETA_NO_ANEL = /* glsl */ `
float sombraDoPlaneta(vec3 p) {
  float k = max(uKPolar, 1.0e-4);
  // o achatamento vira esfera unitária; o anel mora em z = 0
  vec3 o = vec3(p.x, p.y, p.z / k);
  vec3 d = normalize(vec3(uDirSolLocal.x, uDirSolLocal.y, uDirSolLocal.z / k));
  // caminhar PARA o Sol: só o lado anti-solar pode topar no globo
  float aproxima = -dot(o, d);
  if (aproxima <= 0.0) return 1.0;
  float impacto = length(o + d * aproxima);
  float meia = max(uSolAngRad * aproxima, 1.0e-6);
  float x = clamp((impacto - 1.0) / meia, -1.0, 1.0);
  return 1.0 - (acos(x) - x * sqrt(max(1.0 - x * x, 0.0))) / 3.14159265358979;
}
`;

/**
 * PLANETSHINE — O GLOBO ILUMINADO ACENDE O ANEL. A ausência que o item
 * 133 nomeou: sem este termo a face de sombra do anel não é escura, é
 * BURACO, e a umbra sai em 0 literal.
 *
 * A FONTE CAVALGA O PLANO. Do ponto do anel, o centro de Saturno está
 * exatamente no horizonte local — metade do disco fica acima do plano e
 * ilumina a face de cima, metade abaixo e ilumina a de baixo. Por isso
 * o ramo aqui é SEMPRE o de reflexão (`mesmoLado = 1`): cada face é
 * iluminada pela metade do seu lado, e é isso que tira o lado escuro do
 * zero sem inventar transmissão nenhuma.
 *
 * A CONTA, com θ = arcsin(1/r) o raio angular do globo e k o
 * achatamento. Para uma superfície VOLTADA ao planeta a irradiância é a
 * de sempre, `E_face = F·p·Φ(α)/r²`. A nossa superfície é
 * PERPENDICULAR a ela, e o que ela colhe é a integral de cos(i) sobre a
 * meia-elipse acima do plano:
 *
 *     E_anel   = E_face · 2kθ/(3π)      (o que chega ao plano)
 *     μ₀_globo = 4kθ/(3π)               (a incidência EFETIVA da fonte)
 *     E_anel/μ₀ = E_face/2              (o k e o θ se cancelam)
 *
 * `E_face/2` é o que a camada de partículas quer: fluxo NORMAL ao
 * feixe, com μ₀ dizendo a inclinação. Φ é a fase de Lambert de uma
 * esfera, `[sin α + (π−α) cos α]/π`, com α o ângulo Sol–Saturno–ponto:
 * do lado do Sol o anel vê um globo cheio, do lado anti-solar vê a
 * NOITE dele — e é por isso que a umbra continua escura mesmo com este
 * termo aceso. Isso não é falta: é a física, e a foto do 133 mostra.
 *
 * OS NÚMEROS, para conferência: na borda interna do D (r = 1,110,
 * θ = 64,3°) `E_anel/F` vale 9,1 % com o globo cheio e 5,5 % em α = 60°;
 * no F (r = 2,326) vale 0,82 % e 0,49 %. O laudo do item 133 pedia
 * "~5 % no D e ~0,2 % no F" — a ordem bate, e agora a conta é derivada
 * em vez de citada.
 *
 * O QUE FICA DE FORA, declarado: o escurecimento de bordo do globo, a
 * variação de α através do disco (a 1,11 raios ele abre 64°, e um α só
 * para o disco inteiro é aproximação), e a luz que o anel devolve ao
 * anel.
 */
const GLSL_PLANETSHINE_NO_ANEL = /* glsl */ `
float planetshineNoAnel(
  vec3 p, float r, vec3 view, float mu, float tau, float nDotV
) {
  vec3 pHat = normSeguro(vec3(p.xy, 0.0));
  float rr = max(r, 1.001);
  float theta = asin(clamp(1.0 / rr, 0.0, 0.9999));
  float mu0 = clamp(4.0 * uKPolar * theta / (3.0 * PI), 0.02, 1.0);
  float alfaFase = acos(clamp(dot(uDirSolLocal, pHat), -1.0, 1.0));
  float fi = (sin(alfaFase) + (PI - alfaFase) * cos(alfaFase)) / PI;
  float irrad = 0.5 * ALBEDO_GEO * fi / (rr * rr);
  // a direção média da luz que chega: horizontal para o globo, erguida
  // de μ₀ para o lado da face que estamos desenhando
  float lado = nDotV >= 0.0 ? 1.0 : -1.0;
  vec3 dirGlobo = normSeguro(
    -pHat * sqrt(max(1.0 - mu0 * mu0, 0.0)) + vec3(0.0, 0.0, lado * mu0)
  );
  float cosTheta = clamp(-dot(dirGlobo, view), -1.0, 1.0);
  return camadaDeParticulas(tau, mu0, mu, hgDoAnel(cosTheta), 1.0).x * irrad;
}
`;

/**
 * O ESPETÁCULO DO ANEL (item 134/S5) — os RAIOS DO B e as ONDAS DE DÁFNIS,
 * portados do projeto Saturn do dono (`src/materials/ringsMaterial.ts`).
 * Os dois só existem no anel de Saturno: o `ANEL_PROC_FRAG` de
 * Urano/Netuno/Quaoar não os recebe.
 *
 * OS RAIOS são poeira de mícron LEVITADA sobre o anel B, que corotaciona
 * com a magnetosfera (10,66 h) em vez de seguir Kepler. Em luz refletida
 * eles TAPAM (a mancha é escura); em contraluz ACENDEM, porque grão fino
 * espalha para a frente. São fenômeno de EQUINÓCIO — somem quando o Sol
 * sobe acima de ~17° do plano —, e a estação entra pela elevação do Sol.
 * Ele mesmo marca a soleira de 17° como não verificada contra as fotos
 * Cassini de 2009–2010; hoje (um ano depois do equinócio de 2025) o Sol
 * está a ~3,6° e a estação vale 1.
 *
 * AS ONDAS DE DÁFNIS são a onda que a gravidade da lua levanta nas duas
 * bordas do vão de Keeler (PIA11656). O CISALHAMENTO DE KEPLER dá o
 * ziguezague: a borda de DENTRO orbita mais rápido que a lua, então a onda
 * dela vai À FRENTE; a de fora é mais lenta e a onda fica ATRÁS. Aqui a
 * onda perturba a COORDENADA DE AMOSTRA no perfil, nunca a geometria — a
 * malha do anel continua um disco liso.
 *
 * O EXAGERO É DELE E FICA DECLARADO (cadastro de escala,
 * `aneis-tenues-de-saturno`): o vão tem 37 km, menos que um texel do perfil,
 * e a onda real teria comprimento de 100–200 km, subpixel na escala do
 * sistema. A banda perturbada foi alargada para ~440 km e o deslocamento
 * para ~96 km, senão nada disto chega a um pixel.
 */
const GLSL_ESPETACULO_DO_ANEL = /* glsl */ `
const float U_KEELER = ${U_DO_VAO_DE_KEELER};

// o mx_fractal_noise_float(p, 3, 2.0, 0.5) dele: três oitavas CENTRADAS
// em zero e SEM normalizar — a lição que a S3c mediu no grão do esculpido.
// O ruído de valor da casa devolve [0, 1], por isso o centra aqui.
float fbmDoAnel(vec3 p) {
  float soma = 0.0;
  float amp = 1.0;
  float freq = 1.0;
  for (int o = 0; o < 3; o++) {
    soma += (ruido(p * freq) * 2.0 - 1.0) * amp;
    freq *= 2.0;
    amp *= 0.5;
  }
  return soma;
}

float raiosDoB(float rr, float ang, float senElevSol) {
  // a janela do anel B na régua do perfil (0,34–0,70 ≈ 91 900–118 400 km).
  // A segunda soleira vai escrita ao contrário porque smoothstep com
  // borda decrescente é INDEFINIDO em GLSL — a conta é a mesma dele.
  float janelaB = smoothstep(0.34, 0.42, rr) * (1.0 - smoothstep(0.60, 0.70, rr));
  // AS DUAS FREQUÊNCIAS DELE, TROCADAS DE LUGAR, e é o único número desta
  // fase que não sai igual ao do projeto dele. Na ordem original (2,5 em
  // azimute, 9 em raio) a mancha mede 41 000 km ao longo do anel por 8 000 km
  // de largura radial — um ARCO, não um raio. Medido na primeira foto desta
  // fase, e o comentário dele mesmo diz o contrário ("radial streaks"). Com
  // 9 e 2,5 a mancha vira 11 500 km de largura por toda a altura do B, que é
  // a forma que a Cassini fotografou.
  float mancha = fbmDoAnel(vec3(cos(ang) * 9.0, sin(ang) * 9.0, rr * 2.5)) * 0.5 + 0.5;
  float estacao = 1.0 - smoothstep(0.17, 0.29, abs(senElevSol));
  return smoothstep(0.62, 0.85, mancha) * janelaB * 0.13 * estacao;
}

float ondasDeDafnis(float uBase, float ang, float dafnisLon) {
  const float BANDA = 0.006;   // meia-largura da faixa perturbada (~440 km)
  const float CORTE = 0.0012;  // meia-largura da troca dentro/fora do vão
  const float K = 300.0;       // número de onda em azimute (inteiro: fecha em 2π)
  const float SIGMA = 0.22;    // decaimento do rastro (rad) — visível a ~30°
  const float AMP = 0.0013;    // deslocamento da amostra (~96 km)
  float dTheta = ang - dafnisLon;
  // azimute ENVOLVIDO em (−π, π]: sem costura em 2π, e o rastro continua no
  // lugar quando a lua passa por ±π
  float phi = atan(sin(dTheta), cos(dTheta));
  float q = phi / SIGMA;
  float envelope = exp(-q * q);
  // a lua anda no sentido de ang crescente: phi > 0 é À FRENTE dela
  float atras = smoothstep(-0.02, 0.02, -phi);
  float faixa = smoothstep(U_KEELER - BANDA, U_KEELER, uBase)
    * (1.0 - smoothstep(U_KEELER, U_KEELER + BANDA, uBase));
  float dentro = 1.0 - smoothstep(U_KEELER - CORTE, U_KEELER + CORTE, uBase);
  // borda de dentro À FRENTE da lua, borda de fora ATRÁS: o ziguezague
  float espacial = faixa * (dentro * (1.0 - atras) + (1.0 - dentro) * atras);
  // apaga a onda fina antes que ela vire cintilação de longe — a mesma
  // ideia do gate por derivada que o grão do close já usa
  float suaviza = clamp(1.0 - fwidth(ang) * 150.0, 0.0, 1.0);
  return sin(phi * K) * AMP * envelope * espacial * suaviza;
}
`;

/**
 * AS CONSTANTES DO ANEL EM GLSL — a régua do perfil (`U_ESCALA`/`U_BASE`),
 * a âncora de I/F e as duas cores. Vivem num pedaço só porque as PEDRAS
 * (item 139, `pedrasDoAnel.ts`) amostram o MESMO perfil com a
 * MESMA croma relativa: redigitá-las lá seria a segunda fonte de verdade
 * de sempre — e ela é passada por parâmetro, não importada, para não
 * abrir aresta de volta a este arquivo.
 *
 * `ALBEDO_GEO` entra no bloco embora só o planetshine o use: tirá-lo
 * mudaria a ORDEM do texto do `ANEL_FRAG`, e o que este recorte promete é
 * um shader byte a byte igual ao que já estava provado.
 */
export const GLSL_CONSTANTES_DO_ANEL = /* glsl */ `const float IF_RETRO = ${IF_RETRO_DO_GELO};
const vec3 COR_DO_GELO = vec3(${COR_DO_GELO_DO_ANEL.join(', ')});
const vec3 COR_B_DO_PERFIL = vec3(${COR_B_DO_PERFIL.join(', ')});
const float ALBEDO_GEO = ${ALBEDO_GEO_SATURNO};
const float U_ESCALA = ${U_PERFIL_ESCALA};
const float U_BASE = ${U_PERFIL_BASE};`;

/**
 * {@link BRILHO_MEDIDO_DO_ANEL} em GLSL. NA FRONTEIRA ENTRE DUAS REGIÕES
 * (as mesmas faixas suaves de `regiaoDoAnel`, geradas da mesma tabela) cada
 * região dá o SEU I/F inteiro — a camada dela × perfil ÷ a média do perfil
 * nela — e o que se mistura com o peso da faixa são os dois resultados. A
 * primeira versão misturava a camada e a média separadamente e multiplicava
 * as misturas: na rampa de dentro do A, a camada quase toda da divisão
 * (rala, que transmite bem) vezes o perfil ÷ uma média já meio do A punha
 * por trás uma linha 3× acima das duas regiões. Mistura de dois resultados
 * nunca passa do maior deles. As faixas não se sobrepõem, então em cada
 * raio há no máximo uma fronteira ativa (`a`, `b`, peso `s`).
 *
 * Sem NaN: o perfil sai de `rgb / a` (o filtro dilui o dado na borda dele,
 * e a divisão desfaz), as médias têm piso, a forma tem teto, o `acos` tem
 * argumento preso; sem dado (`a` ≈ 0, o D ou o arquivo ainda não assado,
 * que deixa o dummy α = 0 no lugar) a camada de hoje passa intacta.
 */
const GLSL_BRILHO_MEDIDO_DO_ANEL = /* glsl */ `
uniform sampler2D uMapaBrilho;
uniform vec4 uQuantisDoTau[${REGIOES_DO_ANEL.length * 2}];
uniform vec3 uMediasDoBrilho[${REGIOES_DO_ANEL.length}];
const float FASE_DA_FRENTE = ${glslNum(ANEL_DE_SATURNO.brilho.faseDaFrenteRad)};
float iFDaCamada(float tau, float mu0, float mu, float fase, float mesmoLado) {
  vec2 c = camadaDeParticulas(tau, mu0, mu, fase, mesmoLado);
  return c.x * max(c.y, 1.0e-4);
}
// o I/F da região j sozinha: a média da camada nas fatias de τ dela × a
// forma do perfil dividida pela média do perfil nela
float iFDaRegiao(int j, vec3 perfil, float mu0, float mu, float fase, float mesmoLado, float w) {
  vec4 qa = uQuantisDoTau[2 * j];
  vec4 qb = uQuantisDoTau[2 * j + 1];
  float nivel = (
    iFDaCamada(qa.x, mu0, mu, fase, mesmoLado) + iFDaCamada(qa.y, mu0, mu, fase, mesmoLado)
    + iFDaCamada(qa.z, mu0, mu, fase, mesmoLado) + iFDaCamada(qa.w, mu0, mu, fase, mesmoLado)
    + iFDaCamada(qb.x, mu0, mu, fase, mesmoLado) + iFDaCamada(qb.y, mu0, mu, fase, mesmoLado)
    + iFDaCamada(qb.z, mu0, mu, fase, mesmoLado) + iFDaCamada(qb.w, mu0, mu, fase, mesmoLado)
  ) / 8.0;
  vec3 forma3 = perfil / max(uMediasDoBrilho[j], vec3(1.0e-3));
  return nivel * min(mesmoLado > 0.0 ? mix(forma3.x, forma3.y, w) : forma3.z, 8.0);
}
vec2 camadaMedida(
  vec2 hoje, float u, float km, float mu0, float mu, float fase, float mesmoLado, float cosTheta
) {
  vec4 dado = texture2D(uMapaBrilho, vec2(u, 0.5));
  if (dado.a < 0.002) return hoje;
  vec3 perfil = dado.rgb / dado.a;
  float w = clamp(acos(clamp(-cosTheta, -1.0, 1.0)) / FASE_DA_FRENTE, 0.0, 1.0);
  int a = 0;
  int b = 0;
  float s = 0.0;
${REGIOES_DO_ANEL.slice(1)
  .map(
    (r, i) =>
      `  if (km > ${glslNum(r.km - r.meia)}) { a = ${i}; b = ${i + 1}; ` +
      `s = smoothstep(${glslNum(r.km - r.meia)}, ${glslNum(r.km + r.meia)}, km); }`
  )
  .join('\n')}
  float iF = iFDaRegiao(b, perfil, mu0, mu, fase, mesmoLado, w);
  if (s < 1.0) iF = mix(iFDaRegiao(a, perfil, mu0, mu, fase, mesmoLado, w), iF, s);
  return vec2(mix(hoje.x, iF / max(hoje.y, 1.0e-4), dado.a), hoje.y);
}
`;

/**
 * Anel de Saturno: perfil radial medido + camada de partículas +
 * planetshine + sombra do planeta elipsoide. vPos está no frame da
 * RingGeometry (plano XY); o mesh aplica Rx(−π/2), então +Z deste frame
 * é o POLO (W5-B).
 */
function fragmentoDoAnel(): string {
  return /* glsl */ `
uniform sampler2D uMapaAnel;
uniform vec3 uDirSolLocal;
uniform vec3 uCamLocal;
uniform float uLuzGanho;
uniform float uKPolar;
uniform float uSolAngRad;
uniform vec2 uAnelRaios;
uniform float uFaseDosRaios;
uniform float uDafnisLon;
varying vec3 vPos;
const float PI = 3.14159265358979;
${GLSL_CONSTANTES_DO_ANEL}
${GLSL_REGIAO_DO_ANEL}
vec3 normSeguro(vec3 v) { return v / max(length(v), 1.0e-6); }
${GLSL_SOMBRA_DO_PLANETA_NO_ANEL}
${GLSL_CAMADA_DO_ANEL}
${GLSL_PLANETSHINE_NO_ANEL}
${GLSL_RUIDO_DE_VALOR}
${GLSL_ESPETACULO_DO_ANEL}${BRILHO_MEDIDO_DO_ANEL ? GLSL_BRILHO_MEDIDO_DO_ANEL : ''}${GLSL_CESSAO_DAS_PEDRAS}${GLSL_PROFUNDIDADE_DO_DISCO}
void main() {
  float r = length(vPos.xy);
  float uBase = ((r - uAnelRaios.x) / max(uAnelRaios.y - uAnelRaios.x, 1.0e-6))
    * U_ESCALA + U_BASE;
  float ang = atan(vPos.y, vPos.x);
  // as ondas de Dáfnis mexem em ONDE se amostra o perfil, nunca na malha
  float u = clamp(uBase + ondasDeDafnis(uBase, ang, uDafnisLon), 0.0, 1.0);
  vec4 perfil = texture2D(uMapaAnel, vec2(clamp(u, 0.0, 1.0), 0.5));
  float alfa = perfil.a;
  if (alfa < 0.004) discard;
  // a profundidade pelo raio do pixel e o globo na frente por conta (\`GLSL_PROFUNDIDADE_DO_DISCO\`)
  if (globoNaFrente(vPos)) discard;
  profundidadeDoDisco();
  vec3 n = vec3(0.0, 0.0, 1.0);
  vec3 view = normSeguro(-vRelDasPedras);
  float nDotL = dot(n, uDirSolLocal);
  float nDotV = dot(n, view);
  float mu0 = max(abs(nDotL), 0.02);
  float mu = max(abs(nDotV), 0.02);
  float cosTheta = clamp(-dot(uDirSolLocal, view), -1.0, 1.0);
  float mesmoLado = nDotL * nDotV;
  // o que o dado não sabe (REGIOES_DO_ANEL): x = albedo relativo ao B,
  // y = poeira (lobo para a frente), z = fator do τ do B
  vec3 regiao = regiaoDoAnel(r * KM_POR_RAIO);
  float tau = tauDaOpacidade(alfa) * regiao.z;
  vec2 camada = camadaDeParticulas(
    tau, mu0, mu, faseDoAnel(cosTheta, regiao.y, SURTO_DE_OPOSICAO), mesmoLado
  );${
    BRILHO_MEDIDO_DO_ANEL
      ? `
  camada = camadaMedida(camada, u, r * KM_POR_RAIO, mu0, mu,
    faseDoAnel(cosTheta, regiao.y, SURTO_DE_OPOSICAO), mesmoLado, cosTheta);`
      : ''
  }
  // a croma do dado é RELATIVA (cada canal normalizado ao próprio
  // máximo pela fonte, e saturado em 255 em 1.052 texels): dividir pela
  // cor do anel B e renormalizar a luminância 1 deixa passar só o
  // DESVIO medido, com o nível preso na âncora IF_RETRO.
  vec3 razao = perfil.rgb / COR_B_DO_PERFIL;
  vec3 tinta = COR_DO_GELO
    * (razao / max(dot(razao, vec3(0.2126, 0.7152, 0.0722)), 1.0e-4));
  if (dot(tinta, tinta) < 1.0e-6) tinta = COR_DO_GELO;
  // a partícula do C e da divisão é mais escura que a do B: o nível que a
  // croma do dado perdeu (ϖ₀ entra linear no espalhamento simples)
  tinta *= regiao.x;
  // OS RAIOS DO B (S5): a poeira levitada TAPA o anel visto do lado
  // iluminado e ACENDE visto contra o Sol — os dois termos dele, com a
  // fase de corotação girando o padrão sobre o anel.
  float raios = raiosDoB(clamp(uBase, 0.0, 1.0), ang + uFaseDosRaios, nDotL);
  float ladoSuave = smoothstep(-0.03, 0.03, mesmoLado);
  vec3 direta = (tinta * IF_RETRO)
    * ((camada.x * (1.0 - raios * ladoSuave) + raios * 0.5 * alfa) * uLuzGanho)
    * sombraDoPlaneta(vPos) * sombraDasPedras(tau);
  // o planetshine NÃO leva a sombra do planeta: o planeta é a FONTE
  vec3 doGlobo = (tinta * IF_RETRO)
    * (planetshineNoAnel(vPos, r, view, mu, tau, nDotV) * uLuzGanho);
  gl_FragColor = vec4(direta + doGlobo, cederAsPedras(clamp(camada.y, 0.0, 1.0), tau));
}
`;
}
export const ANEL_FRAG = fragmentoDoAnel();

/**
 * ANEL PROCEDURAL (F6) — Urano/Netuno/Quaoar/Haumea. Sem placa de missão.
 * Dosagem honesta: partículas de carvão (albedo ~0,05); Urano ε
 * assimétrico (peri 19,7 → apo 96,4 km); Netuno só arcos
 * Fraternité+Égalité; o resto é traço/véu.
 *
 * Quaoar e Haumea não são véus, são FAIXAS FINAS: Quaoar tem DOIS anéis
 * (Q2R e Q1R) e Haumea UM, de 5 a 70 km de largura — sub-pixel de longe.
 * `faixaFina` dá a cada faixa o piso de ~1,5 px e anti-serrilha a
 * borda, em vez de espalhar uma faixa larga que a fonte não tem.
 *
 * A CAMADA É A MESMA de Saturno — {@link GLSL_CAMADA_DO_ANEL}, uma
 * fonte de verdade. A chapa Lambert com piso 0,12 morava aqui também,
 * copiada linha a linha; o que separa estes anéis do de Saturno não é
 * o modelo de luz, é o ALBEDO: carvão em vez de gelo. O I/F de retro
 * entra pela cor, e a cor continua sendo a deles.
 */
export const ANEL_PROC_FRAG = /* glsl */ `
uniform vec3 uDirSolLocal;
uniform vec3 uCamLocal;
uniform float uLuzGanho;
uniform float uKPolar;
uniform float uSolAngRad;
uniform vec2 uAnelRaios;
uniform float uModo; // 0=Urano 1=Netuno 2=Quaoar 3=Haumea
varying vec3 vPos;
vec3 normSeguro(vec3 v) { return v / max(length(v), 1.0e-6); }
${GLSL_SOMBRA_DO_PLANETA_NO_ANEL}
${GLSL_CAMADA_DO_ANEL}
// A FAIXA FINA: a cobertura anti-serrilhada (0–1) do pixel por uma faixa de
// largura real larg centrada em centro. r, centro, larg e px estão todos em
// raios do corpo; px é o tamanho de UM pixel nessa régua. A meia-largura é
// contada em pixels e nunca cai abaixo de 0,75: o piso de ~1,5 px que
// mantém visível uma faixa de 5–70 km, sub-pixel de longe.
float faixaFina(float r, float centro, float larg, float px) {
  float meia = max(0.5 * larg / px, 0.75);
  return clamp(meia + 0.5 - abs(r - centro) / px, 0.0, 1.0);
}
void main() {
  float r = length(vPos.xy);
  // UM pixel em raios do corpo. A derivada sai ANTES de qualquer discard:
  // fora do fluxo uniforme ela é indefinida.
  float px = max(length(vec2(dFdx(r), dFdy(r))), 1.0e-7);
  float u = (r - uAnelRaios.x) / max(uAnelRaios.y - uAnelRaios.x, 1.0e-6);
  // Urano/Netuno: a malha é o anel inteiro. Quaoar/Haumea: a malha tem
  // FOLGA em volta das faixas (FOLGA_DAS_FAIXAS) e só a faixa decide.
  if (uModo < 1.5 && (u < 0.0 || u > 1.0)) discard;
  float lon = atan(vPos.y, vPos.x);
  float alpha = 0.04;
  // a fração do pixel que a faixa cobre — só as faixas finas a diminuem
  float cob = 1.0;
  if (uModo < 0.5) {
    // Urano: ε domina (u→1), largura cresce no apoapse (lon≈0)
    float eps = smoothstep(0.82, 0.92, u);
    float assim = 0.35 + 0.65 * (0.5 + 0.5 * cos(lon));
    alpha = mix(0.03, 0.22 * assim, eps);
  } else if (uModo < 1.5) {
    // Netuno: traço + arcos Fraternité (0–10°) e Égalité (~11–14°)
    float deg = degrees(lon);
    if (deg < 0.0) deg += 360.0;
    float arco = 0.0;
    if (deg < 10.0) arco = 1.0;
    else if (deg > 10.5 && deg < 14.0) arco = 0.7;
    alpha = mix(0.02, 0.28, arco) * smoothstep(0.85, 1.0, u);
  } else if (uModo < 2.5) {
    // Quaoar (Pereira23, Morgado23): DOIS anéis finos, cada um NO raio
    // citado — Q2R em rInt (~10 km, tênue; a opacidade é escolha da casa,
    // a fonte só diz "tênue") e Q1R em rExt (núcleo denso de ~5 km, denso
    // só num setor). A opacidade é a da faixa; o piso de pixels só alarga
    // a cobertura.
    float deg = degrees(lon);
    if (deg < 0.0) deg += 360.0;
    float setor = deg < 22.0 ? 1.0 : 0.0;
    float cQ1 = faixaFina(r, uAnelRaios.y, ${LARGURA_Q1R}, px);
    float cQ2 = faixaFina(r, uAnelRaios.x, ${LARGURA_Q2R}, px);
    cob = max(cQ1, cQ2);
    alpha = cQ1 >= cQ2 ? mix(0.35, 0.9, setor) : 0.2;
  } else {
    // Haumea (Ortiz17): UM anel, de rInt a rExt (~70 km). Opacidade 0,5: a
    // fração da luz da estrela que ele bloqueou na ocultação — o α desta
    // casa (α = 1 − e^{−τ}), então τ ≈ 0,69.
    cob = faixaFina(r, 0.5 * (uAnelRaios.x + uAnelRaios.y), uAnelRaios.y - uAnelRaios.x, px);
    alpha = 0.5;
  }
  if (alpha * cob < 0.004) discard;
  vec3 n = vec3(0.0, 0.0, 1.0);
  vec3 view = normSeguro(uCamLocal - vPos);
  float nDotL = dot(n, uDirSolLocal);
  float nDotV = dot(n, view);
  float mu0 = max(abs(nDotL), 0.02);
  float mu = max(abs(nDotV), 0.02);
  float cosTheta = clamp(-dot(uDirSolLocal, view), -1.0, 1.0);
  float mesmoLado = nDotL * nDotV;
  vec2 camada = camadaDeParticulas(
    tauDaOpacidade(alpha), mu0, mu, faseDoAnel(cosTheta, 1.0, 0.0), mesmoLado
  );
  // carvão (Urano/Netuno), o cinza avermelhado de Quaoar e o cinza neutro de
  // Haumea (albedo não medido: a fonte só dá raio, largura e opacidade): é o
  // I/F de retro DELES, e é só nisto que diferem do gelo de Saturno.
  vec3 albedo = uModo > 2.5 ? vec3(0.4)
    : (uModo > 1.5 ? vec3(0.42, 0.34, 0.26) : vec3(0.06, 0.055, 0.05));
  vec3 direta = albedo * (camada.x * uLuzGanho) * sombraDoPlaneta(vPos);
  gl_FragColor = vec4(direta, clamp(camada.y, 0.0, 1.0) * cob);
}
`;

// ------------------------------------------------------------
// A classe
// ------------------------------------------------------------

export interface QuadroDoGigante extends MiraDaTela {
  centroPinadoPc?: THREE.Vector3;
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
  /** o relógio de PAREDE do app em segundos — só a carência da descarga
   *  o consome (`CARENCIA_DA_DESCARGA_S`). */
  tS: number;
  dtS: number;
  /** px físicos por px CSS — as bordas da cessão são CSS (`QuadroDaTerra.pr`). */
  pr: number;
  salto: boolean;
}

export interface EstadoDoGigante {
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
  rUA: number;
  /** item 139: o PLANO DO ANEL como superfície do palco — ver
   *  `EstadoNoPalco.superficieDoAnel`. `null` fora do anel. */
  superficieDoAnel: { raioPc: number; centroPc: THREE.Vector3 } | null;
}

/**
 * Um anel desenhado com o PERFIL MEDIDO, como está neste quadro (só leitura):
 * o plano (centro + polo, cena em pc), a régua (raio equatorial em pc e os
 * raios da malha em unidades dele) e os bytes do perfil que o material lê.
 */
export interface AnelComPerfil {
  readonly centroPc: THREE.Vector3;
  /** a normal do plano do anel (unitária) */
  readonly polo: THREE.Vector3;
  readonly raioPc: number;
  readonly rInt: number;
  readonly rExt: number;
  /** o `KM_POR_RAIO` do `ANEL_FRAG` — a régua de `regiaoDoAnelCpu` */
  readonly kmPorRaio: number;
  /** `PERFIL_DO_ANEL.caixas` × RGBA8; A = 1 − e^{−τ} visto de cima */
  readonly perfil: Uint8Array;
}

/** O bloco comum de textura (`OpcoesDeTextura`) mais o id do gigante —
 *  a classe serve aos quatro. */
export interface OpcoesDoGigante extends OpcoesDeTextura {
  id: string;
}

/**
 * O ANEL de Saturno como CANAL do mesmo lote (22/08). Não repete em U:
 * a placa é radial, não equiretangular — repetir emendaria a borda
 * externa na interna. Antes ele descia DEPOIS do `map`, e já publicado:
 * uma falha do anel voltava o corpo inteiro a 'fria' e recarregava o
 * `map` por cima, até três mapas residentes e Saturno nunca em quadro.
 */

export class GiganteResolvido {
  readonly group = new THREE.Group();

  private readonly idCorpo: string;
  private readonly raioA: number;
  private readonly razaoC: number;
  private readonly razaoB: number;
  private readonly kPolar: number;
  private readonly temAnel: boolean;

  private readonly centro = new THREE.Vector3(Number.NaN, Number.NaN, Number.NaN);
  private pinoEscrito?: THREE.Vector3;
  private jdEscrito = Number.NaN;
  private fonteEscrita: FonteDeEfemerides | null = null;
  private rUA = Number.NaN;
  /** a PRESENÇA do globo (0..1), rampada rumo a `emQuadro` (terra.ts). */
  private presenca = 0;
  /** um salto que caiu com o globo fora de quadro (`saltoGuardado`) */
  private saltoPendente = false;
  private armado = false;
  /** o pedido do perfil do anel falhou e espera para repetir, no relógio `novoPerfil` */
  private perfilFalhou = false;
  private perfilPedido = false;
  private readonly novoPerfil = new RelogioDaNovaTentativa();
  private readonly sombra = criaSombraNaCena();

  /** o estado das texturas — a casa dele é o pipeline (`texturas.ts`) */
  private readonly texturas: TexturasDoCorpo;
  /** o registro dos três seguradores, REUSADO por tick (M4 da casa) */
  private readonly seguram: Seguradores = { tela: false, foco: false, filme: false };
  private disposto = false;

  private geometria: THREE.SphereGeometry | null = null;
  private superficie: THREE.Mesh | null = null;
  private matSuperficie: THREE.ShaderMaterial | null = null;
  private geoAnel: THREE.RingGeometry | null = null;
  private anel: THREE.Mesh | null = null;
  private matAnel: THREE.ShaderMaterial | null = null;
  private dummyAnel: THREE.DataTexture | null = null;
  /** S5 (item 134): o F e o E — só Saturno os tem (`aneisTenues.ts`) */
  private tenues: AneisTenuesDeSaturno | null = null;
  /** o quadro dos dois véus, REUSADO (zero alocação por tick, M4 da casa) */
  private quadroDosTenues: QuadroDosAneisTenues | null = null;
  /** o quadro das pedras, REUSADO (zero alocação por tick, M4 da casa) */
  private quadroDaLajota: (Omit<QuadroDasPedras, 'jd'> & { nearRaios: number }) | null = null;
  /** as pedras 3D do anel (`pedrasDoAnel.ts`) */
  private pedras: PedrasDoAnel | null = null;
  /** item 139: o CHÃO do anel para o palco (o ponto do plano mais próximo
   *  da câmera), REUSADO — nasce com as pedras, e só com elas */
  private chaoDoAnel: { raioPc: number; centroPc: THREE.Vector3 } | null = null;
  /** o tier VIVO, lido na hora: a contagem de grãos das pedras é alocação,
   *  e alocação lê o tier antes de alocar (a regra das plumas) */
  private readonly tierVivo: OpcoesDoGigante['tier'];
  /** a LUT de latitudes do ringshine — só Saturno tem uma */
  private ringshine: RingshineDoAnel | null = null;
  /** BASE_URL do vite, para buscar o perfil medido do anel */
  private readonly base: string;
  /** o sinal da SESSÃO (`OpcoesDeTextura.sinal`): a desistência corta o perfil */
  private readonly sinal: AbortSignal | undefined;

  private readonly vX = new THREE.Vector3();
  private readonly vY = new THREE.Vector3();
  private readonly vZ = new THREE.Vector3();
  private readonly vAnelX = new THREE.Vector3();
  private readonly vAnelY = new THREE.Vector3();
  private readonly vAnelZ = new THREE.Vector3();
  private readonly vTmp = new THREE.Vector3();
  private readonly vLua = new THREE.Vector3();
  private readonly vLuaNoAnel = new THREE.Vector3();
  private readonly vSol = new THREE.Vector3();
  private readonly vEscala = new THREE.Vector3();
  private readonly mRx = new THREE.Matrix4().makeRotationX(-Math.PI / 2);
  private readonly estado: EstadoDoGigante;

  get estadoVivo(): Readonly<EstadoDoGigante> {
    return this.estado;
  }

  /** a descrição do anel lida por `anelComPerfil`, REUSADA (aponta para o
   *  centro e o polo vivos — zero alocação por tick) */
  private descricaoDoAnel: AnelComPerfil | null = null;

  /**
   * LEITURA, sem efeito: o anel que está sendo DESENHADO neste quadro com o
   * perfil medido no material (`uMapaAnel`) — o que o clarão das estrelas
   * consulta para atravessá-lo pela mesma opacidade. `null` sem anel, sem
   * perfil (o dummy α = 0 não tapa nada) ou com o anel fora do desenho.
   */
  get anelComPerfil(): Readonly<AnelComPerfil> | null {
    const vivo = perfilDoAnelVivo;
    if (!this.anel || !this.matAnel || !vivo) return null;
    if (this.matAnel.uniforms.uMapaAnel.value !== vivo.textura) return null;
    for (let o: THREE.Object3D | null = this.anel; o; o = o.parent) if (!o.visible) return null;
    const raios = this.matAnel.uniforms.uAnelRaios.value as THREE.Vector2;
    this.descricaoDoAnel ??= {
      centroPc: this.centro,
      polo: this.vAnelY,
      raioPc: this.raioA,
      rInt: raios.x,
      rExt: raios.y,
      kmPorRaio: ANEL_DE_SATURNO.raioEquatorialKm,
      perfil: vivo.bytes,
    };
    return this.descricaoDoAnel;
  }

  get id(): string {
    return this.idCorpo;
  }

  get planeta(): boolean {
    return true;
  }

  constructor(opcoes: OpcoesDoGigante) {
    this.idCorpo = opcoes.id;
    this.base = opcoes.base;
    this.sinal = opcoes.sinal;
    this.tierVivo = opcoes.tier;
    const { a, c, b } = raiosDoGigantePc(this.idCorpo);
    this.raioA = a;
    this.razaoC = c / a;
    this.razaoB = b / a;
    this.kPolar = c / a;
    this.temAnel = (CORPOS_COM_ANEL as readonly string[]).includes(this.idCorpo);
    this.group.visible = false;
    // Só o `map`: o canal `ring` e os 8 arquivos da placa foram apagados
    // no item 137 — o anel de Saturno lê o perfil medido (`PERFIL_DO_ANEL`).
    this.texturas = new TexturasDoCorpo({
      corpo: this.idCorpo,
      canais: [CANAL_MAP],
      rede: opcoes,
      oQueNaoNasce: 'o corpo não nasce',
      aquecer: () => this.group,
      publicar: (porCanal) => {
        this.garantirCasca();
        this.matSuperficie!.uniforms.uMapaDia.value = porCanal.get('map')!;
      },
      // `uMapaAnel` NÃO entra aqui desde o item 134: quem o alimenta é o
      // perfil medido, que não tem tier nem carência e não vem neste lote
      soltar: () => {
        if (this.matSuperficie) this.matSuperficie.uniforms.uMapaDia.value = null;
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
      superficieDoAnel: null,
    };
  }

  atualizar(q: QuadroDoGigante): EstadoDoGigante {
    const e = this.estado;
    if (this.disposto) return e;

    // Sem efemérides, o retrato fixo pode ficar fora da mira do filme.
    const pino = q.fonte ? undefined : q.centroPinadoPc;
    let saltoDeData = false;
    if (
      (q.jdTdb !== this.jdEscrito || q.fonte !== this.fonteEscrita || pino !== this.pinoEscrito) &&
      Number.isFinite(q.jdTdb)
    ) {
      saltoDeData = true;
      this.jdEscrito = q.jdTdb;
      this.fonteEscrita = q.fonte;
      this.pinoEscrito = pino;
      const p = pino ? null : centroDoGiganteNaCena(this.idCorpo, q.jdTdb, q.fonte, this.centro);
      if (pino) {
        this.centro.copy(pino);
        this.rUA = pino.length() / AU_PARA_PC;
        this.sombra.ativo = false;
      } else if (p) {
        this.rUA = Math.hypot(p.x, p.y, p.z);
        const eclipsadorId = PARES_DE_ECLIPSE[this.idCorpo];
        if (q.fonte && eclipsadorId) {
          const pEcl = q.fonte.posicaoHeliocentrica(eclipsadorId, q.jdTdb);
          resolveSombraNaCena(
            this.idCorpo,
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

    const estavaArmado = this.armado;
    this.armado = gateBinario(this.armado, diametroPx);

    // OS MESMOS TRÊS SEGURADORES das irmãs (lei 4, item 115): tela, foco
    // do Atlas e roteiro do filme; o último a soltar abre a carência.
    this.seguram.tela = this.armado;
    this.seguram.foco = q.focoDoAtlas;
    this.seguram.filme = q.pedidoDoRoteiro;
    this.texturas.aoTick(
      this.seguram,
      q.tS,
      diametroPedidoPelaTela(diametroPx, this.raioA, this.centro, q),
      q.vizinhoDoAtlas === true
    );

    // O ANEL VEM JUNTO DO GLOBO (27/12): pedido só depois da primeira imagem
    // pousar, Saturno ficava segundos sem anel numa linha lenta. São 13 KB,
    // e só com alguém segurando o corpo, como as imagens dele
    if (this.temAnel && !this.perfilPedido && this.texturas.segurando > 0) {
      this.perfilPedido = true;
      void this.ligarPerfilDoAnel();
    }

    // O PERFIL DO ANEL QUE A REDE DERRUBOU: o único pedido era o do
    // primeiro gatilho, e a falha deixava Saturno sem anel até recarregar
    // a página. Com o corpo na tela, pede de novo pela política das texturas
    // (`novaTentativa`), contada no relógio do quadro (o corpo não tem
    // relógio próprio). Fora da tela o relógio NÃO anda; na volta à tela
    // a janela do primeiro minuto recomeça, mas o pedido passa pela porta de
    // sempre (sem rede não tenta; respeita o intervalo mínimo — auditoria R3, 1c).
    const voltou = this.armado && !estavaArmado;
    if (this.perfilFalhou) this.novoPerfil.anotar(q.tS);
    if (voltou) this.novoPerfil.recomecarJanela();
    if (this.perfilFalhou && this.armado && this.novoPerfil.vence(q.tS)) {
      this.perfilFalhou = false;
      void this.ligarPerfilDoAnel();
    }

    const emQuadro =
      this.armado &&
      q.ligado &&
      this.texturas.pronta &&
      Number.isFinite(this.centro.x);
    e.emQuadro = emQuadro;
    e.carregando = this.texturas.carregando;
    e.passos = this.texturas.passos;
    e.gateArmado = this.armado;
    this.group.visible = emQuadro;

    // a cessão do ponto: régua do disco × presença rampada (terra.ts)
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

    // o chão do anel (139) é do QUADRO, não do corpo: fora de quadro, ou
    // com a câmera longe do plano, o palco não o vê
    e.superficieDoAnel = null;
    if (emQuadro) this.posicionar(q);
    // OS PEDAÇOS DO ANEL ASSAM DESDE A ESCOLHA (15/11): com o planeta
    // escolhido no Atlas o botão "Anéis" está à vista, e o salto até o anel
    // não pode achar o assado por fazer. Em quadro quem fatia é o
    // `atualizar` dos pedaços (`posicionar`); aqui, o planeta longe demais
    // para estar em quadro
    else if (q.destinoDoAtlas) {
      this.pedras?.assarUmPouco(q.anelNoDestino ? FATIA_DA_CHEGADA_MS : FATIA_DO_ASSADO_MS);
    }
    return e;
  }

  private posicionar(q: QuadroDoGigante) {
    const { colunaX, colunaY, colunaZ } = orientacaoDoCorpoNaCena(
      IAU_ORIENTATIONS[this.idCorpo],
      this.jdEscrito
    );
    this.vX.set(colunaX[0], colunaX[1], colunaX[2]);
    this.vY.set(colunaY[0], colunaY[1], colunaY[2]);
    this.vZ.set(colunaZ[0], colunaZ[1], colunaZ[2]);

    const sup = this.superficie!;
    sup.matrix
      .makeBasis(this.vX, this.vY, this.vZ)
      .scale(this.vEscala.set(this.raioA, this.raioA * this.razaoC, this.raioA * this.razaoB))
      .setPosition(this.centro);

    // a exposição da visita (item 91, reescrita no 93): em `assistida` o
    // Sol do globo vale 1 literal, como no Eyes; em `real` é E(d). O
    // ANEL recebe o MESMO `ganho` lá embaixo — o anel de Saturno paga a
    // mesma conta do globo, e era o 0,21 dele que o apagava junto.
    const ganho = ganhoDoGlobo(this.rUA, q.politica, q.luzDoRoteiro);
    // ONDE ESTÁ O SOL, uma vez só por corpo: na ORIGEM da cena. O anel
    // lá embaixo bebe DESTE vetor — tinha um segundo cálculo idêntico
    // só para ele, e dois cadastros da mesma verdade é como uma inversão
    // se esconde (item 91).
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
    // a lanterna de leitura e o `s` do terminador (item 93) — a MESMA
    // política, escrita pelo único escritor da casa. O ANEL fica de
    // fora: o modelo dele é camada de partículas com função de fase.
    // A densidade do véu entra porque o Eyes amacia o terminador onde há
    // atmosfera: em Saturno o s cai a 2,8986; nos outros, 3 exato.
    escreverLuzDaVisita(u, q.politica, densidadeDoVeu(this.idCorpo), q.luzDoRoteiro, ganho);
    escreverSombraDeEclipse(u, this.sombra, this.vX, this.vY, this.vZ, 0);
    // o Sol é um DISCO: o raio angular visto DESTE corpo é a meia-penumbra
    // das DUAS sombras — a do anel no globo e a do globo no anel
    const solAngRad = RAIO_SOL_KM / Math.max(this.rUA * AU_KM, 1e-30);
    u.uSolAngRad.value = solAngRad;
    // `sLy` É o seno da elevação do Sol sobre o plano do anel: vY é o eixo
    // polar do corpo, e o anel mora no equador dele
    this.ringshine?.atualizar(sLy);

    if (this.anel && this.matAnel) {
      // M = Basis INERCIAL · S(a) · Rx(−π/2): o padrão não herda W(t)
      const inercial = orientacaoInercialDoAnelNaCena(
        IAU_ORIENTATIONS[this.idCorpo],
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
      ua.uSolAngRad.value = solAngRad;

      // S5 — O ESPETÁCULO. A fase de corotação (10,66 h) reduz-se a uma
      // volta AQUI, em dupla precisão: os 5,5 milhões de voltas desde a
      // época juliana não cabem num float32 de uniform.
      if (this.tenues && this.quadroDosTenues) {
        const fase =
          -(((this.jdEscrito * 24) / ANEL_DE_SATURNO.horasDaCorotacao) * (Math.PI * 2)) %
          (Math.PI * 2);
        ua.uFaseDosRaios.value = fase;
        ua.uDafnisLon.value = this.azimuteDaLuaNoAnel('daphnis');
        const t = this.quadroDosTenues;
        t.dirSolLocal.copy(ua.uDirSolLocal.value as THREE.Vector3);
        t.camLocal.copy(ua.uCamLocal.value as THREE.Vector3);
        t.luzGanho = ganho;
        t.solAngRad = solAngRad;
        t.kPolar = this.kPolar;
        t.prometeuLon = this.azimuteDaLuaNoAnel('prometheus');
        t.fase = fase;
        this.tenues.fixarNoAnel(this.anel.matrix);
        this.tenues.atualizar(t);
      }

      // O CHÃO DO ANEL COMO SUPERFÍCIE DO PALCO (139, segunda metade). O
      // anel é um CHÃO: com a câmera rente ao plano o que está mais perto
      // dela não é o globo a 54 mil km, é o gelo debaixo dos pés. O corpo
      // publica o PONTO DO PLANO mais próximo da câmera — a projeção dela
      // no plano do anel, que dista |altura| — com "raio" = a meia-espessura
      // da camada; daí o palco tira d = |altura| − meia-espessura e o `nearPlanePc`
      // os 0,4% de sempre. Sem isto o near valia 193 km a 40 km do plano e
      // cortava todo o primeiro plano do enxame (o defeito que sobrou do
      // item 135, uma altura abaixo).
      //
      // A JANELA é a dos pedaços (`ANEL_DE_SATURNO.pedacos`, 55 000–160 000
      // km, que contém o anel principal inteiro): fora dela a projeção da
      // câmera cai onde não há chão nenhum, e o plano não é superfície.
      // `this.vAnelY` é o POLO — a normal do plano do anel.
      const alturaPc = delta.dot(this.vAnelY);
      const rProjPc = Math.sqrt(
        Math.max(0, delta.lengthSq() - alturaPc * alturaPc)
      ) / this.raioA;
      const chao = this.chaoDoAnel;
      const noAnel =
        chao !== null &&
        rProjPc > ANEL_DE_SATURNO.pedacos.rhoMinKm / ANEL_DE_SATURNO.raioEquatorialKm &&
        rProjPc < ANEL_DE_SATURNO.pedacos.rhoMaxKm / ANEL_DE_SATURNO.raioEquatorialKm;
      if (noAnel) {
        // o chão é a CAMADA DE VERDADE (metros, `regiaoDoAnelCpu` no raio da
        // câmera): o anteparo do near não corta os pedaços rente à lente
        const kmPorRaio = ANEL_DE_SATURNO.raioEquatorialKm;
        chao.raioPc = ((0.5 * regiaoDoAnelCpu(rProjPc * kmPorRaio).espessura) / kmPorRaio) * this.raioA;
        chao.centroPc.copy(q.camPosPc).addScaledVector(this.vAnelY, -alturaPc);
        this.estado.superficieDoAnel = chao;
      }

      // AS PEDRAS (139). O NEAR sai do MESMO escritor que o
      // engine usa para o quadro (`nearPlanePc`), com os mesmos três
      // argumentos — e, desde o chão acima, com a MESMA escolha de
      // superfície que o palco faz: a de menor distância. Sem isso a
      // soleira do grão colado na lente seria uma segunda conta do plano
      // de corte, livre para divergir da primeira.
      if (this.pedras && this.quadroDaLajota) {
        const l = this.quadroDaLajota;
        l.dirSolLocal.copy(ua.uDirSolLocal.value as THREE.Vector3);
        l.camLocal.copy(ua.uCamLocal.value as THREE.Vector3);
        l.luzGanho = ganho;
        l.solAngRad = solAngRad;
        l.kPolar = this.kPolar;
        const dGlobo = delta.length() - this.raioA;
        const dChao = noAnel ? Math.abs(alturaPc) - chao!.raioPc : Number.NaN;
        const mandaOChao = noAnel && dChao < dGlobo;
        l.nearRaios =
          nearPlanePc(
            q.camPosPc.length(),
            mandaOChao ? dChao : dGlobo,
            mandaOChao ? chao!.raioPc : this.raioA
          ) / this.raioA;
        l.tier = this.tierVivo();
        if (this.pedras) {
          this.pedras.fixarNoAnel(this.anel.matrix);
          this.pedras.atualizar({
            ...l,
            jd: this.jdEscrito,
            destinoDoAtlas: q.destinoDoAtlas,
            anelNoDestino: q.anelNoDestino,
          });
          (ua.uCamDasPedras!.value as THREE.Vector4).copy(this.pedras.cessao);
          (ua.uCamAltaDasPedras!.value as THREE.Vector3).copy(this.pedras.camAlta);
          (ua.uCamRestoDasPedras!.value as THREE.Vector3).copy(this.pedras.camResto);
          this.pedras.sombraNoDisco(ua);
        }
      }
    }
  }

  /**
   * O AZIMUTE DE UMA LUA NO FRAME DO ANEL (rad) — a longitude que as ondas
   * de Dáfnis e os canais de Prometeu perseguem.
   *
   * Sai do MESMO propagador que põe a lua na cena (`posicaoKepler`, já
   * centrado no pai) e atravessa a MESMA ponte de frame que o anel usa para
   * o Sol e a câmera: não há segunda conta de frame que possa divergir da
   * primeira, que é como a inversão do item 91 se escondeu.
   */
  private azimuteDaLuaNoAnel(id: string): number {
    if (!Number.isFinite(this.jdEscrito)) return 0;
    const rel = posicaoKepler(id, this.jdEscrito);
    const eq = eclipticaParaEquatorial([rel.x, rel.y, rel.z]);
    this.vLua.set(eq[0], eq[1], eq[2]);
    componentesNoFrameDoAnel(
      this.vLua, this.vAnelX, this.vAnelY, this.vAnelZ, this.vLuaNoAnel
    );
    return Math.atan2(this.vLuaNoAnel.y, this.vLuaNoAnel.x);
  }

  private garantirCasca() {
    if (this.geometria || this.disposto) return;
    // o mapa vem em lat/lon PLANETOCÊNTRICA: os vértices andam para que a
    // escala da matriz leve cada uv a ela (`esferaNoPlanetocentrico`)
    this.geometria = esferaNoPlanetocentrico(
      new THREE.SphereGeometry(1, 256, 128),
      this.razaoC,
      this.razaoB
    );
    if (!this.dummyAnel) {
      this.dummyAnel = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1);
      this.dummyAnel.needsUpdate = true;
    }
    this.matSuperficie = new THREE.ShaderMaterial({
      vertexShader: GIGANTE_VERT,
      fragmentShader: GIGANTE_LAMBERT_FRAG,
      uniforms: {
        uMapaDia: { value: null },
        uMapaAnel: { value: this.dummyAnel },
        uDirSolLocal: { value: new THREE.Vector3(1, 0, 0) },
        uCamLocal: { value: new THREE.Vector3(0, 0, 4) },
        uLuzGanho: { value: 1 },
        uNormalEsc: {
          value: new THREE.Vector3(1, 1 / this.razaoC, 1 / this.razaoB),
        },
        uEscalaLocal: { value: new THREE.Vector3(1, this.razaoC, this.razaoB) },
        uAnelAtivo: { value: this.temAnel ? 1 : 0 },
        uAnelRaios: {
          value: new THREE.Vector2(
            (ANEIS_CITADOS[this.idCorpo] ?? ANEL_SATURNO).rInt,
            (ANEIS_CITADOS[this.idCorpo] ?? ANEL_SATURNO).rExt
          ),
        },
        uSolAngRad: { value: 0 },
        uRingshine: { value: this.dummyAnel },
        uRingshineAtivo: { value: 0 },
        ...uniformsDaLuzDaVisita(),
        // o véu do §4.4 é do CORPO, não do quadro: coluna, espessura e a
        // palha nascem aqui e não se mexem mais. Quem não tem véu recebe
        // coluna 0, e o chunk devolve a identidade.
        ...uniformsDoVeu(this.idCorpo),
        ...uniformsDeEclipseNeutros(),
      },
      depthWrite: true,
      depthTest: true,
      transparent: false,
    });
    this.superficie = new THREE.Mesh(this.geometria, this.matSuperficie);
    // globo opaco = ocultador do rascunho do campo (item 47): estrela
    // atrás dele não deposita clarão. Anel/atmosfera/nuvens ficam fora.
    this.superficie.layers.enable(CAMADA_DOS_OCULTADORES);
    this.superficie.matrixAutoUpdate = false;
    this.group.add(this.superficie);

    if (this.temAnel) {
      const anel = ANEIS_CITADOS[this.idCorpo] ?? ANEL_SATURNO;
      const placa = this.idCorpo === 'saturn';
      const modo = this.idCorpo === 'neptune' ? 1 : 0;
      this.geoAnel = new THREE.RingGeometry(anel.rInt, anel.rExt, 192);
      this.matAnel = new THREE.ShaderMaterial({
        vertexShader: placa ? ANEL_VERT_DAS_PEDRAS : ANEL_VERT,
        fragmentShader: placa ? ANEL_FRAG : ANEL_PROC_FRAG,
        uniforms: {
          uMapaAnel: { value: this.dummyAnel },
          uDirSolLocal: { value: new THREE.Vector3(1, 0, 0) },
          uCamLocal: { value: new THREE.Vector3(0, 0, 4) },
          uLuzGanho: { value: 1 },
          uKPolar: { value: this.kPolar },
          uSolAngRad: { value: 0 },
          uAnelRaios: { value: new THREE.Vector2(anel.rInt, anel.rExt) },
          uModo: { value: modo },
          // S5: só o `ANEL_FRAG` de Saturno os lê; nos procedurais ficam
          // parados em zero e o programa nem os declara
          uFaseDosRaios: { value: 0 },
          uDafnisLon: { value: 0 },
          // só o `ANEL_FRAG` com o brilho medido os lê (`?anelb=0` os dispensa)
          ...(placa && BRILHO_MEDIDO_DO_ANEL
            ? {
                uMapaBrilho: { value: this.dummyAnel },
                uQuantisDoTau: { value: new Float32Array(REGIOES_DO_ANEL.length * QUANTIS_DO_TAU) },
                uMediasDoBrilho: { value: new Float32Array(REGIOES_DO_ANEL.length * 3).fill(1) },
              }
            : {}),
          // a cessão do disco a elas
          ...(placa
            ? {
                uCamDasPedras: { value: new THREE.Vector4() },
                uCamAltaDasPedras: { value: new THREE.Vector3() },
                uCamRestoDasPedras: { value: new THREE.Vector3() },
                // a janela do quadro em que o disco é desenhado (`profundidadeDoDisco`)
                uTelaDoDisco: { value: new THREE.Vector4() },
                ...uniformesDaSombraNoDisco(),
              }
            : {}),
        },
        transparent: true,
        depthWrite: false,
        depthTest: true,
        side: THREE.DoubleSide,
      });
      this.anel = new THREE.Mesh(this.geoAnel, this.matAnel);
      this.anel.matrixAutoUpdate = false;
      if (placa) {
        const tela = this.matAnel.uniforms.uTelaDoDisco!.value as THREE.Vector4;
        this.anel.onBeforeRender = (renderer) => renderer.getCurrentViewport(tela);
      }
      this.group.add(this.anel);
      if (placa) {
        // S5 — o F e o E nascem com o anel e morrem com ele; o gate deles é
        // o do corpo (48 px), porque são filhos do mesmo grupo.
        this.tenues = new AneisTenuesDeSaturno(GLSL_SOMBRA_DO_PLANETA_NO_ANEL);
        this.quadroDosTenues = {
          dirSolLocal: new THREE.Vector3(),
          camLocal: new THREE.Vector3(),
          luzGanho: 1,
          solAngRad: 0,
          kPolar: this.kPolar,
          prometeuLon: 0,
          fase: 0,
        };
        this.group.add(this.tenues.grupo);
        // as pedras 3D do anel: nascem com o anel e vivem escondidas, só
        // entram no desenho com a câmera rente ao plano (ver `atualizar`)
        this.pedras = new PedrasDoAnel({
          glslSombraDoPlaneta: GLSL_SOMBRA_DO_PLANETA_NO_ANEL,
          glslConstantesDoAnel: GLSL_CONSTANTES_DO_ANEL,
          glslRegiaoDoAnel: GLSL_REGIAO_DO_ANEL,
          glslCamadaDoAnel: GLSL_CAMADA_DO_ANEL,
          rInt: anel.rInt,
          rExt: anel.rExt,
          uEscala: U_PERFIL_ESCALA,
          uBase: U_PERFIL_BASE,
          fatorTau: (km) => regiaoDoAnelCpu(km).fatorTau,
          aquecer: (objeto) => this.texturas.aquecer(objeto),
        });
        this.quadroDaLajota = {
          dirSolLocal: new THREE.Vector3(),
          camLocal: new THREE.Vector3(),
          luzGanho: 1,
          solAngRad: 0,
          kPolar: this.kPolar,
          nearRaios: PISO_DO_NEAR_EM_RAIOS,
          tier: 'cinema',
        };
        // o "raio" do chão é a MEIA-ESPESSURA medida da camada; `atualizar`
        // o reescreve a cada quadro no raio da câmera
        this.chaoDoAnel = {
          raioPc: 0,
          centroPc: new THREE.Vector3(),
        };
        this.group.add(this.pedras.malha);
        this.vestirPerfilDoAnel();
      }
    }
  }

  /**
   * O PERFIL MEDIDO NOS DOIS MATERIAIS, e a LUT do ringshine que nasce
   * dele. Falha aqui é degradação honesta: `uMapaAnel` continua no dummy
   * transparente (α = 0), o anel some e a sombra dele no globo devolve 1
   * — nenhum quadro quebra, e o console diz por quê.
   */
  private async ligarPerfilDoAnel(): Promise<void> {
    try {
      await pedirPerfilDoAnel(this.base, this.sinal);
    } catch (erro) {
      // abortado pela SESSÃO (desistência, dispose): não é falha a contar
      if (this.sinal?.aborted) return;
      console.warn('[gigante] perfil do anel não veio', erro);
      // `atualizar` pede de novo depois da espera, com o corpo na tela
      this.perfilFalhou = true;
      return;
    }
    this.novoPerfil.zerar();
    this.vestirPerfilDoAnel();
  }

  /** o que já chegou entra na casca que já nasceu: quem vier por último, o perfil ou ela, veste */
  private vestirPerfilDoAnel(): void {
    if (this.disposto || !perfilDoAnelVivo) return;
    const { textura, bytes, brilho } = perfilDoAnelVivo;
    if (this.matAnel) {
      this.matAnel.uniforms.uMapaAnel.value = textura;
      if (brilho) {
        const { quantis, medias } = ancoraDoBrilhoDoAnel(bytes, brilho.dados);
        this.matAnel.uniforms.uMapaBrilho!.value = brilho.textura;
        this.matAnel.uniforms.uQuantisDoTau!.value = quantis;
        this.matAnel.uniforms.uMediasDoBrilho!.value = medias;
      }
    }
    this.pedras?.ligarPerfil(textura);
    if (this.matSuperficie) {
      this.matSuperficie.uniforms.uMapaAnel.value = textura;
      this.ringshine = new RingshineDoAnel(bytes, this.kPolar);
      this.matSuperficie.uniforms.uRingshine.value = this.ringshine.textura;
      this.matSuperficie.uniforms.uRingshineAtivo.value = 1;
    }
  }

  dispose() {
    this.disposto = true;
    this.ringshine?.textura.dispose();
    this.ringshine = null;
    this.group.clear();
    this.geometria?.dispose();
    this.matSuperficie?.dispose();
    this.geoAnel?.dispose();
    this.matAnel?.dispose();
    this.tenues?.dispose();
    this.pedras?.dispose();
    this.dummyAnel?.dispose();
    this.texturas.dispose();
  }
}
