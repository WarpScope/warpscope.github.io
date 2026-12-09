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
import { ALTURA_DE_ESCALA_KM, RAIO_ANGULAR_DO_SOL_NA_TERRA, tauRayleighAoNivelDoMar } from './arMedido';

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
    raioAngularDoSol: RAIO_ANGULAR_DO_SOL_NA_TERRA,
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

// ---------------- o pacote das tabelas prontas (Etapa 2) ----------------

/**
 * A CHAVE do que decide as tabelas: FNV-1a de 64 bits (duas metades de 32,
 * síncrono, sem `crypto.subtle`) sobre o pedido e os fatores do branco em
 * JSON de chaves ordenadas, com os números a 12 algarismos (para não
 * depender do último bit de `pow`/`exp` de cada motor), mais o texto dos
 * shaders do pré-cálculo. Quem a cobra é um teste, não o app.
 */
export function chaveDoAr(pedido: PedidoDoAr, fatores: { espalhamento: Trio; irradiancia: Trio }, shaders: string): string {
  const ordenado = (v: unknown): unknown => {
    if (typeof v === 'number') return Number(v.toPrecision(12));
    if (Array.isArray(v)) return v.map(ordenado);
    if (v && typeof v === 'object') {
      return Object.fromEntries(Object.keys(v).sort().map((k) => [k, ordenado((v as Record<string, unknown>)[k])]));
    }
    return v;
  };
  return fnv1a64(new TextEncoder().encode(`${JSON.stringify(ordenado({ pedido, fatores }))}\n${shaders}`));
}

/** FNV-1a de 64 bits em hexadecimal (16 dígitos), com o estado em quatro pedaços de 16 bits. */
export function fnv1a64(bytes: Uint8Array): string {
  let h0 = 0x2325, h1 = 0x8422, h2 = 0x9ce4, h3 = 0xcbf2;
  for (let i = 0; i < bytes.length; i++) {
    h0 ^= bytes[i];
    // × 0x100000001b3 = × 0x1b3 + (× 1 << 40)
    const t0 = h0 * 0x1b3;
    const t1 = h1 * 0x1b3 + (t0 >>> 16);
    const t2 = h2 * 0x1b3 + h0 * 0x100 + (t1 >>> 16);
    const t3 = h3 * 0x1b3 + h1 * 0x100 + (t2 >>> 16);
    h0 = t0 & 0xffff;
    h1 = t1 & 0xffff;
    h2 = t2 & 0xffff;
    h3 = t3 & 0xffff;
  }
  return [h3, h2, h1, h0].map((h) => h.toString(16).padStart(4, '0')).join('');
}

/** As três tabelas em meia precisão (RGBA por texel) e o menor valor por canal do espalhamento. */
export interface TabelasEmMeia {
  transmitancia: Uint16Array;
  irradiancia: Uint16Array;
  espalhamento: Uint16Array;
  minimo: [number, number, number, number];
}

/** A marca do pacote (`ar-da-terra.bin`), em ASCII. */
const MARCA_DO_PACOTE = 'ARTB';
/** Cabeçalho fixo, little-endian: marca (4), TW TH IW IH W H D (7 × uint32), mínimo (4 × float32), chave (8). */
export const CABECALHO_DO_PACOTE = 56;
export const DESVIO_DA_CHAVE = 48;

const dimensoesDoPacote = (T: TamanhosDoAr) => [T.TW, T.TH, T.IW, T.IH, T.NU * T.MU_S, T.MU, T.R];
const valoresDoPacote = (T: TamanhosDoAr) => 4 * (T.TW * T.TH + T.IW * T.IH + T.NU * T.MU_S * T.MU * T.R);

/** Cabeçalho + transmitância, irradiância, espalhamento (Uint16, na ordem do texel). */
export function empacotarAr(t: TabelasEmMeia, T: TamanhosDoAr, chave: string): Uint8Array {
  const n = valoresDoPacote(T);
  if (t.transmitancia.length + t.irradiancia.length + t.espalhamento.length !== n) throw new Error('arTabelado: tabelas fora dos tamanhos');
  const saida = new Uint8Array(CABECALHO_DO_PACOTE + 2 * n);
  const v = new DataView(saida.buffer);
  for (let i = 0; i < 4; i++) saida[i] = MARCA_DO_PACOTE.charCodeAt(i);
  dimensoesDoPacote(T).forEach((d, i) => v.setUint32(4 + 4 * i, d, true));
  t.minimo.forEach((m, i) => v.setFloat32(32 + 4 * i, m, true));
  v.setUint32(DESVIO_DA_CHAVE, parseInt(chave.slice(0, 8), 16), true);
  v.setUint32(DESVIO_DA_CHAVE + 4, parseInt(chave.slice(8, 16), 16), true);
  let k = CABECALHO_DO_PACOTE;
  for (const tab of [t.transmitancia, t.irradiancia, t.espalhamento]) {
    for (let i = 0; i < tab.length; i++, k += 2) v.setUint16(k, tab[i], true);
  }
  return saida;
}

/** A chave gravada no cabeçalho, em hexadecimal. */
export function chaveDoPacote(buf: ArrayBuffer): string {
  const v = new DataView(buf);
  return [v.getUint32(DESVIO_DA_CHAVE, true), v.getUint32(DESVIO_DA_CHAVE + 4, true)].map((x) => x.toString(16).padStart(8, '0')).join('');
}

/**
 * O pacote de volta às tabelas (vistas sobre o mesmo buffer, sem cópia; as
 * tabelas são little-endian como toda placa em uso). Recusa com erro claro
 * marca, dimensões ou tamanho que não conferem — a página HTML que o
 * servidor de desenvolvimento devolve no lugar de um arquivo ausente cai aqui.
 */
export function desempacotarAr(buf: ArrayBuffer, T: TamanhosDoAr): TabelasEmMeia {
  const n = valoresDoPacote(T);
  if (buf.byteLength !== CABECALHO_DO_PACOTE + 2 * n) {
    throw new Error(`ar-da-terra.bin: ${buf.byteLength} B, esperado ${CABECALHO_DO_PACOTE + 2 * n}`);
  }
  const v = new DataView(buf);
  const marca = String.fromCharCode(...new Uint8Array(buf, 0, 4));
  if (marca !== MARCA_DO_PACOTE) throw new Error(`ar-da-terra.bin: marca ${JSON.stringify(marca)}, esperada ${MARCA_DO_PACOTE}`);
  const dims = dimensoesDoPacote(T);
  const lidas = dims.map((_, i) => v.getUint32(4 + 4 * i, true));
  if (lidas.some((d, i) => d !== dims[i])) throw new Error(`ar-da-terra.bin: dimensões ${lidas.join('×')}, esperadas ${dims.join('×')}`);
  const nT = 4 * T.TW * T.TH, nI = 4 * T.IW * T.IH;
  const m = (i: number) => v.getFloat32(32 + 4 * i, true);
  return {
    transmitancia: new Uint16Array(buf, CABECALHO_DO_PACOTE, nT),
    irradiancia: new Uint16Array(buf, CABECALHO_DO_PACOTE + 2 * nT, nI),
    espalhamento: new Uint16Array(buf, CABECALHO_DO_PACOTE + 2 * (nT + nI), n - nT - nI),
    minimo: [m(0), m(1), m(2), m(3)],
  };
}
