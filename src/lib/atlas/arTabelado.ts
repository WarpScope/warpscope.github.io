// ============================================================
// O AR TABELADO DA TERRA (AR 6, P2a) — a parte pura do ar de Bruneton
// (2017): os parâmetros da atmosfera, os 15 comprimentos de onda em trios,
// a matriz CIE→sRGB de cada trio e o branco posto no Sol fora do ar.
// O gerador que faz a pré-conta na placa é `three/world/corpos/tabelasDoAr.ts`;
// o texto GLSL e as tabelas da fonte moram em `three/shaders/terra/bruneton/`.
// Unidades SI (metros, m⁻¹); o gerador converte para a unidade da fonte.
// ============================================================
import {
  CIE_2_GRAUS,
  IRRADIANCIA_SOLAR,
  SECAO_DE_CHOQUE_DO_OZONIO,
  UNIDADE_DOBSON,
  XYZ_PARA_SRGB,
} from '../../three/shaders/terra/bruneton/dadosEspectrais';
import { ALTURA_DE_ESCALA_KM, tauRayleighAoNivelDoMar } from './arMedido';

export type Trio = readonly [number, number, number];

/** Uma camada do perfil de densidade da fonte: largura (m), termo exp, escala exp (m⁻¹), termo linear (m⁻¹), constante. */
export type CamadaDeDensidade = readonly [number, number, number, number, number];

/** Os seis espectros que a fonte lê da struct da atmosfera, num trio de comprimentos de onda (SI). */
export interface EspectrosDoTrio {
  solar: Trio;
  rayleigh: Trio;
  mieEspalhamento: Trio;
  mieExtincao: Trio;
  absorcao: Trio;
  albedo: Trio;
}

/** Uma passada da pré-conta: os espectros do trio e a matriz (por linha) que leva o trio a RGB. */
export interface PassadaDoAr {
  lambdas: Trio;
  espectros: EspectrosDoTrio;
  matriz: readonly number[];
}

/** Tamanhos das tabelas, com os nomes da fonte (definitions.glsl / constants.h). */
export interface TamanhosDoAr {
  R: number;
  MU: number;
  MU_S: number;
  NU: number;
  TW: number;
  TH: number;
  IW: number;
  IH: number;
}

/** Tudo o que o gerador precisa: a atmosfera, as passadas e os espectros RGB da transmitância. */
export interface PedidoDoAr {
  raioDoChaoM: number;
  raioDoTopoM: number;
  raioAngularDoSol: number;
  zenitalMaximoDoSol: number;
  densidadeRayleigh: readonly CamadaDeDensidade[];
  densidadeMie: readonly CamadaDeDensidade[];
  densidadeAbsorcao: readonly CamadaDeDensidade[];
  gDaNevoa: number;
  fase: 'HG' | 'CS';
  ordens: number;
  direcoes: number;
  tamanhos: TamanhosDoAr;
  passadas: readonly PassadaDoAr[];
  /** Os espectros em 680/550/440 nm: a transmitância final e as razões da leitura combinada. */
  espectrosRGB: EspectrosDoTrio;
}

/** Os tamanhos padrão da fonte (constants.h). */
export const TAMANHOS_DA_FONTE: TamanhosDoAr = { R: 32, MU: 128, MU_S: 32, NU: 8, TW: 256, TH: 64, IW: 64, IH: 16 };

/** Os três comprimentos de onda da transmitância e da leitura (kLambdaR/G/B de model.h, nm). */
export const LAMBDAS_RGB: Trio = [680, 550, 440];

/** Névoa MACv2 (Kinne 2019): espessura a 550 nm, Ångström, albedo de espalhamento simples, g, altura de escala (m). */
export const NEVOA = { tau550: 0.12, angstrom: 0.75, albedoSimples: 0.94, g: 0.7, alturaM: 1500 } as const;

/**
 * Albedo do chão: a média da superfície SEM nuvem (70% mar 0,06 + 30% terra
 * 0,2 ≈ 0,10), não o 0,29 do planeta com nuvens — as nuvens o app desenha à
 * parte; com 0,29 o reflexo do chão embutido na tabela clareava o ar sobre o
 * mar (P2b-2: o ar até o chão, Sol 30°, caiu de 0,088 para 0,045 no vermelho).
 * Topo do ar: raios da fonte, demo.cc.
 */
export const ALBEDO_DO_CHAO = 0.1;
const RAIO_DO_CHAO_M = 6360000;
const RAIO_DO_TOPO_M = 6420000;

/** Os 15 comprimentos de onda em 5 trios, de 360 a 830 nm (model.cc, laço da pré-conta). */
export function trios(n = 15): { lambdas: Trio[]; dLambda: number } {
  const k = Math.floor((n + 2) / 3);
  const dLambda = (830 - 360) / (3 * k);
  const lambdas: Trio[] = [];
  for (let i = 0; i < k; i++) {
    lambdas.push([360 + (3 * i + 0.5) * dLambda, 360 + (3 * i + 1.5) * dLambda, 360 + (3 * i + 2.5) * dLambda]);
  }
  return { lambdas, dLambda };
}

/** Interpolação linear com as pontas presas (Interpolate de model.cc). */
function interpolar(x0: number, passo: number, v: readonly number[], x: number): number {
  const u = (x - x0) / passo;
  if (u <= 0) return v[0];
  const i = Math.floor(u);
  if (i >= v.length - 1) return v[v.length - 1];
  return v[i] * (1 - (u - i)) + v[i + 1] * (u - i);
}

/** CieColorMatchingFunctionTableValue de model.cc: coluna 1..3 = x̄, ȳ, z̄. */
function cie(lambda: number, coluna: number): number {
  if (lambda <= 360 || lambda >= 830) return 0;
  let u = (lambda - 360) / 5;
  const linha = Math.floor(u);
  u -= linha;
  return CIE_2_GRAUS[4 * linha + coluna] * (1 - u) + CIE_2_GRAUS[4 * (linha + 1) + coluna] * u;
}

/** A matriz luminance_from_radiance de um trio (model.cc, `coeff`), por linha, em float32 como a fonte. */
export function matrizDoTrio(lambdas: Trio, dLambda: number): number[] {
  const c = (l: number, k: number) =>
    Math.fround((XYZ_PARA_SRGB[3 * k] * cie(l, 1) + XYZ_PARA_SRGB[3 * k + 1] * cie(l, 2) + XYZ_PARA_SRGB[3 * k + 2] * cie(l, 3)) * dLambda);
  return [0, 1, 2].flatMap((k) => lambdas.map((l) => c(l, k)));
}

/** Os seis espectros do ar da Terra num trio: Rayleigh de `arMedido`, névoa MACv2, ozônio e Sol da fonte, chão 0,10. */
export function espectrosDoAr(lambdas: Trio): EspectrosDoTrio {
  const ozonioMax = (300 * UNIDADE_DOBSON) / 15000;
  const mapa = (fn: (l: number) => number): Trio => [fn(lambdas[0]), fn(lambdas[1]), fn(lambdas[2])];
  const extincao = (l: number) => (NEVOA.tau550 / NEVOA.alturaM) * (l / 550) ** -NEVOA.angstrom;
  return {
    solar: mapa((l) => interpolar(360, 10, IRRADIANCIA_SOLAR, l)),
    rayleigh: mapa((l) => tauRayleighAoNivelDoMar(l / 1000) / (ALTURA_DE_ESCALA_KM * 1000)),
    mieEspalhamento: mapa((l) => NEVOA.albedoSimples * extincao(l)),
    mieExtincao: mapa(extincao),
    absorcao: mapa((l) => ozonioMax * interpolar(360, 10, SECAO_DE_CHOQUE_DO_OZONIO, l)),
    albedo: [ALBEDO_DO_CHAO, ALBEDO_DO_CHAO, ALBEDO_DO_CHAO],
  };
}

/** A resposta RGB de cada canal ao espectro do Sol fora do ar, pela MESMA soma das passadas da tabela. */
export function respostaAoSol(passadas: readonly PassadaDoAr[]): Trio {
  const r = [0, 0, 0];
  for (const p of passadas) {
    for (let k = 0; k < 3; k++) for (let j = 0; j < 3; j++) r[k] += p.matriz[3 * k + j] * p.espectros.solar[j];
  }
  return [r[0], r[1], r[2]];
}

/**
 * O BRANCO no Sol fora do ar: cada canal dividido pela resposta do mesmo
 * canal ao Sol, de modo que o Sol fora do ar dê (1,1,1). O espalhamento
 * sai em π·L/E (a unidade do app) e a irradiância em E/E☉.
 */
export function fatoresDoBranco(passadas: readonly PassadaDoAr[]): { espalhamento: Trio; irradiancia: Trio } {
  const w = respostaAoSol(passadas);
  return {
    espalhamento: [Math.PI / w[0], Math.PI / w[1], Math.PI / w[2]],
    irradiancia: [1 / w[0], 1 / w[1], 1 / w[2]],
  };
}

/** O pedido do ar da Terra: 15 comprimentos de onda, 8 ordens, 16 direções, tamanhos da fonte, fase HG. */
export function pedidoDoArDaTerra(): PedidoDoAr {
  const { lambdas, dLambda } = trios(15);
  return {
    raioDoChaoM: RAIO_DO_CHAO_M,
    raioDoTopoM: RAIO_DO_TOPO_M,
    raioAngularDoSol: 0.00935 / 2,
    // demo.cc: 102° com meia precisão (o caminho escolhido no gerador)
    zenitalMaximoDoSol: (102 / 180) * Math.PI,
    densidadeRayleigh: [[0, 1, -1 / (ALTURA_DE_ESCALA_KM * 1000), 0, 0]],
    densidadeMie: [[0, 1, -1 / NEVOA.alturaM, 0, 0]],
    densidadeAbsorcao: [
      [25000, 0, 0, 1 / 15000, -2 / 3],
      [0, 0, 0, -1 / 15000, 8 / 3],
    ],
    gDaNevoa: NEVOA.g,
    fase: 'HG',
    ordens: 8,
    direcoes: 16,
    tamanhos: TAMANHOS_DA_FONTE,
    passadas: lambdas.map((l) => ({ lambdas: l, espectros: espectrosDoAr(l), matriz: matrizDoTrio(l, dLambda) })),
    espectrosRGB: espectrosDoAr(LAMBDAS_RGB),
  };
}
