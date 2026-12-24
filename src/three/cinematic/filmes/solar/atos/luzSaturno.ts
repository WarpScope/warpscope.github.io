// SATURNO, o ato V de "O que a luz toca": Encélado em contraluz, a sombra
// do planeta sobre o anel e o anel de perfil, os três em corte, no céu dos atos de
// fora do filme de hoje (relógio `fora`, JD2), parado. Pontos e números
// nomeados de `roteiros/solar/luz-saturno.json`, calculados dos pinos.
//
// A geometria de JD2 (medida dos pinos): Saturno a 9,518 UA do Sol (a luz
// leva 79,2 min: "quase 80 minutos"); o Sol 3,6° abaixo do plano do anel (a
// face sul é a acesa); Encélado a 3,97 raios de Saturno, a 91,9° do Sol (em
// quadratura, longe da sombra do planeta), e visto dele Saturno fica a 88°
// do Sol — fora do quadro de quem olha Encélado contra o Sol.
import * as THREE from 'three';
import { BODY_AXES } from '../../../../../lib/atlas/iauOrientation';
import { omegaDoAnelCpu } from '../../../../world/corpos/descricaoDoAnel';
import { linear } from '../../../movimentos';
import { avancoNoPlano } from '../../montagem';
import {
  CIMA_DA_ECLIPTICA, ENCELADO, E_SATURNO, F_SATURNO, POLO_DE_SATURNO, R_ENCELADO, R_SATURNO, SATURNO, SOL, ate,
  emSaturno, girar, inclinacaoPara, perpendicular, rad,
} from './geometria';

/** quanto dura cada plano, em segundos */
export const DURACAO_DE_ENCELADO = 16;
export const DURACAO_DA_SOMBRA = 14;

// ================= ENCÉLADO EM CONTRALUZ =================
// A REVELAÇÃO (aprovada pelo dono em 24/12): a câmera passa pelo norte da reta
// do Sol, o lado oposto aos jatos do polo sul, e vai de `de` a `para` graus de
// fase enquanto se afasta de `raios[0]` a `raios[1]` raios de Encélado, com a
// mira no centro. No começo a borda da lua esconde a base da pluma até 1,2 raio
// de altura, com o crescente largo; no fim só até 0,3, com o Sol já atrás e os
// grãos acesos, na legenda que o diz. Parada não serve: com contraluz forte
// nenhuma câmera tira o branco do miolo do jato. O SOL fica a 180° − fase do
// centro do quadro (55° → 28°), fora dele com a lente de 20° deitado e 34° em
// pé. A pluma vai para a direita deitado, longe do canto da legenda, e para
// cima em pé, medida contra o polo no meio do arco (o quadro inclina 11° ao
// longo do plano). A NITIDEZ: o mapa tem 4096 pontos na volta (0,39 km); o chão
// mais perto fica a 10 raios (2520 km), onde um ponto de tela cobre
// 2 × 2520 × tan 10° / 720 = 1,23 km deitado e 2 × 2520 × tan 17° / 844 =
// 1,83 km em pé — um ponto do mapa em 0,32 e 0,21.
export const ENCELADO_CONTRALUZ = { de: 125, para: 152, raios: [11, 13] };
const SOL_EM_ENCELADO = ate(ENCELADO, SOL);
const LADO_EM_ENCELADO = perpendicular(POLO_DE_SATURNO, SOL_EM_ENCELADO);
const naNoiteDeEncelado = (fase: number) => girar(SOL_EM_ENCELADO, LADO_EM_ENCELADO, fase);
const SUL_DE_ENCELADO = POLO_DE_SATURNO.clone().negate();
/** a inclinação que põe a pluma do polo sul para a direita (deitado) ou para cima (em pé), na fase dada */
const inclinacaoDeEncelado = (fase: number, emPe: boolean) => {
  const olho = ENCELADO.clone().addScaledVector(naNoiteDeEncelado(fase), R_ENCELADO * 12);
  const frente = ate(olho, ENCELADO);
  const pluma = perpendicular(SUL_DE_ENCELADO, frente);
  return inclinacaoPara(olho, ENCELADO, emPe ? pluma : new THREE.Vector3().crossVectors(pluma, frente));
};
const FASE_DO_MEIO = (ENCELADO_CONTRALUZ.de + ENCELADO_CONTRALUZ.para) / 2;

// ================= A SOMBRA DO PLANETA NO ANEL =================
// A câmera fica pela face acesa (sul), `altura` raios abaixo do plano, a
// `raio` raios do eixo, e gira de `de` a `para` graus de azimute (0° = o
// lado do Sol; a receita `emS(8, 130°, −3)` do laboratório), olhando o
// centro de Saturno com o polo dele para cima: do lado de lá do globo a
// sombra do planeta atravessa o anel. Perto de 150° o Sol encosta no
// quadro e os reflexos entram. A lente de 32° (deitado) põe o anel inteiro
// no quadro com o alto dele abaixo do menu; em pé o anel só cabe na largura
// com 75°, o teto do motor. A nitidez: o mapa tem 4096 pontos na volta
// (92 km); o chão mais perto, a 454 000 km, dá 0,25 ponto de tela por ponto
// do mapa deitado.
export const SOMBRA_NO_ANEL = { raio: 8, altura: -3, de: 124, para: 134 };
const ladoDaSombra = (az: number) =>
  ate(SATURNO, emSaturno(SOMBRA_NO_ANEL.raio, az, SOMBRA_NO_ANEL.altura));
const DISTANCIA_DA_SOMBRA = Math.hypot(SOMBRA_NO_ANEL.raio, SOMBRA_NO_ANEL.altura) * R_SATURNO;
const MEIO_DA_SOMBRA = SATURNO.clone().addScaledVector(
  ladoDaSombra((SOMBRA_NO_ANEL.de + SOMBRA_NO_ANEL.para) / 2), DISTANCIA_DA_SOMBRA
);

// ================= O ANEL DE PERFIL E AS FAIXAS: DOIS PLANOS, UM CORTE =================
// `anelDePerfil` (181–200 s): Saturno e os anéis inteiros pela face acesa (sul), com o Sol atrás da câmera,
// descendo até 2 712 km abaixo do plano, a 12 raios, onde os anéis viram um fio (−0,045 R: a altura mais baixa
// que não cintila, medida deitado e em pé a 3×), e o fio fica até o corte enquanto a câmera se aproxima devagar.
// A mira fica abaixo e ao lado do centro (−0,2 R no polo, −0,35 R em F): deitado o planeta sobe e vai para a
// direita, longe da legenda; em pé, com o quadro girado mais 56° e lente de 46–48°, o anel fica na diagonal com
// as duas pontas a ≥ 10% das bordas. `anelFaixas` (200–208 s), em corte: a câmera a 0,3 R abaixo do plano e a
// 30° de elevação, na tangente da divisão de Cassini (r 1,99, az 60°), com o Sol atrás: o anel B, a Cassini
// e o anel A com a Encke enchem o quadro, sem o globo e sem a sombra do planeta (az 180°); desliza 3° de
// azimute e chega 8% mais perto. Cada ponto: [raio, azimute (graus, 0 = Sol), altura] em raios de Saturno —
// as chaves e os controles das Béziers (`curva`) e o giro (`soma` no roteiro) saem de
// `capturas/cinema-1812/solar/anel-por-dentro-2112/fio/ferramentas/desenho2.py`.
const PONTOS_DO_ANEL: Readonly<Record<string, readonly [number, number, number]>> = {
  luzAnelK0: [9.573, 0.0, -4.064],
  luzAnelC0a: [9.858673, 0.06473, -3.6426667],
  luzAnelC0b: [10.064148, 0.11597, -3.3349025],
  luzAnelK1: [10.43, 0.2, -2.8],
  luzAnelC1a: [10.673913, 0.25282, -2.4433984],
  luzAnelC1b: [11.091647, 0.36403, -1.9562685],
  luzAnelK2: [11.4, 0.4, -1.4],
  luzAnelC2a: [11.60814, 0.4232, -1.0245188],
  luzAnelC2b: [12.0, 0.43723, -0.045],
  luzAnelK3: [12.0, 0.45, -0.045],
  luzAnelC3a: [12.000001, 0.47128, -0.045],
  luzAnelC3b: [11.845992, 0.48347, -0.045],
  luzAnelK4: [11.75, 0.5, -0.045],
  luzAnelC4a: [11.711603, 0.50669, -0.045],
  luzAnelC4b: [11.663333, 0.51336, -0.045],
  luzAnelK5: [11.62, 0.52, -0.045],
  luzAnelMira: [0.35, -90.0, -0.2],
  luzFaixasK0: [2.0568, 45.356, -0.3],
  luzFaixasC0a: [2.054148, 46.71889, -0.2923333],
  luzFaixasC0b: [2.05091, 48.0804, -0.2846667],
  luzFaixasK1: [2.0471, 49.439, -0.277],
  luzFaixasMiraDe: [1.99, 60, 0],
  luzFaixasMiraPara: [1.99, 63, 0],
};

// ================= POR DENTRO DO ANEL A: DOS SULCOS AOS PEDAÇOS =================
// Corte das faixas para a face NORTE (a escura, a única com a escada laje →
// sulcos → pedaços; `capturas/cinema-1812/solar/anel/anel.md` §3–4). A câmera
// desce numa reta `subida` graus sobre o plano, rumo a Saturno, de `alturaKm`
// até `fimM` metros do plano médio (dentro da camada de 8 m do A), no raio
// `raio` + `desvioKm` e azimute `az`. A altura cai por razão constante (a
// `aproximacao` com o centro onde a reta fura o plano médio) em três trechos
// de `tempos` s: arranca (quadrático), corre a uma taxa só e assenta (`settle`),
// parando no fim — o gelo seguinte começa parado em relação ao material. A
// taxa sai das durações: L = ln(alturaKm/fimM) = taxa·(t1/2 + t2 + t3/2,2). O
// olhar desce `olhar` graus rumo ao eixo de Saturno e sobe até o centro dele.
export const ANEL_POR_DENTRO = {
  raio: 2.13, desvioKm: -0.022, desvioNaOrbitaKm: -0.010, az: 67.6, alturaKm: 2, fimM: 2, subida: 30, olhar: 30,
  tempos: [3, 11, 5.5], lenteEmPe: 70,
} as const;
const KM = 1 / BODY_AXES.saturn[0]!;
const RAIO_DENTRO = ANEL_POR_DENTRO.raio + ANEL_POR_DENTRO.desvioKm * KM;
const Z_FIM = (ANEL_POR_DENTRO.fimM / 1000) * KM;
/** o azimute do fim, com o desvio ao longo da órbita (a busca do ponto livre de pedaço) */
const AZ_DENTRO = ANEL_POR_DENTRO.az + THREE.MathUtils.radToDeg(ANEL_POR_DENTRO.desvioNaOrbitaKm * KM / RAIO_DENTRO);
const TAN_SUBIDA = Math.tan(rad(ANEL_POR_DENTRO.subida));
/** o ponto da reta de descida a `alturaKm` do plano médio (raios de Saturno) */
const naDescida = (alturaKm: number) =>
  emSaturno(RAIO_DENTRO + (alturaKm * KM - Z_FIM) / TAN_SUBIDA, AZ_DENTRO, alturaKm * KM);
const [T1, T2, T3] = ANEL_POR_DENTRO.tempos;
/** a taxa da descida, em e-dobras de altura por segundo (meia-vida ln2/taxa) */
export const TAXA_DA_DESCIDA =
  Math.log(ANEL_POR_DENTRO.alturaKm * 1000 / ANEL_POR_DENTRO.fimM) / (T1 / 2 + T2 + T3 / 2.2);
const ALTURA_A_KM = ANEL_POR_DENTRO.alturaKm * Math.exp(-TAXA_DA_DESCIDA * T1 / 2);
const ALTURA_B_KM = (ANEL_POR_DENTRO.fimM / 1000) * Math.exp(TAXA_DA_DESCIDA * T3 / 2.2);
const INICIO_DENTRO = naDescida(ANEL_POR_DENTRO.alturaKm);
const FIM_DENTRO = emSaturno(RAIO_DENTRO, AZ_DENTRO, Z_FIM);
/** a mira de partida: no eixo de Saturno, `olhar` graus abaixo do horizonte da câmera */
const MIRA_DENTRO_DE = SATURNO.clone().addScaledVector(
  POLO_DE_SATURNO,
  (ANEL_POR_DENTRO.alturaKm * KM - (RAIO_DENTRO + (ANEL_POR_DENTRO.alturaKm * KM - Z_FIM) / TAN_SUBIDA) * Math.tan(rad(ANEL_POR_DENTRO.olhar))) * R_SATURNO
);
/** o raio da câmera no fim da descida e no gelo, km (o Ω que a câmera segue no gelo) */
export const RAIO_DO_GELO_KM = RAIO_DENTRO / KM;

// ================= O GELO: PARADO NO MEIO DO ANEL, COM O RELÓGIO CORRENDO =================
// Continua a descida sem corte: a câmera anda na órbita do material do raio
// dela (Ω de Kepler, a mesma conta das pedras), mira fixa no centro de
// Saturno, e o relógio corre `GELO_N` vezes o real (um número só para as
// pedras e para a câmera). O arco é escrito para o maior N (600) e o
// `progresso` o recorta em N/600. Ensaio (só nesta cópia): `?gelo=0|1|60|600`.
export const DURACAO_DO_GELO = 8.5;
const GELO_MAIOR = 600;
function lerGelo(): number {
  const busca = typeof window === 'undefined' ? '' : (window.location?.search ?? '');
  const n = Number(new URLSearchParams(busca).get('gelo') ?? 60);
  return [0, 1, 60, 600].includes(n) ? n : 60;
}
export const GELO_N = lerGelo();
export const OMEGA_DO_GELO = omegaDoAnelCpu(RAIO_DO_GELO_KM);
const graus = THREE.MathUtils.radToDeg;
const AZ_DO_GELO_FIM = (n: number) => AZ_DENTRO + graus(OMEGA_DO_GELO * n * DURACAO_DO_GELO);
const CENTRO_DO_GELO = SATURNO.clone().addScaledVector(POLO_DE_SATURNO, Z_FIM * R_SATURNO);
/** a descida anda a 1× e conta para trás: chega na data do ato, a de entrada do gelo (ensaio da cópia, 21/12) */
export const chegaNaDataDoAto = (s: { nome?: string }) => s.nome === 'anelPorDentro';
interface PlanoNaData {
  nome?: string;
  dur: number;
  diasPorSegundo?: number;
  ease?: (k: number) => number;
  pos: (k: number, out: THREE.Vector3) => THREE.Vector3;
  look: (k: number, out: THREE.Vector3) => THREE.Vector3;
  roll?: (k: number) => number;
}
/** os dias que a data das pedras andou desde a do ato no progresso `k`: a MESMA conta de `jdDoFilme`, arredondada igual */
const diasNaDataDasPedras = (s: PlanoNaData, jdDoAto: number, k: number) =>
  (jdDoAto + avancoNoPlano(s, 0, k * s.dur, chegaNaDataDoAto(s))) - jdDoAto;
/** gira `v` (pc) em volta do eixo de Saturno */
const girarEmSaturno = (v: THREE.Vector3, giro: THREE.Quaternion) => v.sub(SATURNO).applyQuaternion(giro).add(SATURNO);
/**
 * A CÂMERA NA DATA DAS PEDRAS (ensaio da cópia, 21/12): as pedras leem a data do quadro, um dia juliano num double
 * (passo de 40 µs: ±0,35 m na órbita); a câmera andava pelo tempo do filme e o campo tremia. Aqui o que a câmera anda
 * sai da MESMA conta da data (`diasNaDataDasPedras`), arredondada igual: câmera e pedras na mesma data em cada quadro.
 * Gelo: o avanço do arco. Descida: a reta de hoje girada em volta do polo de Saturno por Ω·tS (Ω o do raio de chegada,
 * tS de −19,5 a 0 s), no sentido da órbita, com a mira e o cima girados junto (a inclinação é medida contra o cima da
 * eclíptica, que não gira); em tS = 0 o giro é nulo e a junta com o gelo é a de hoje.
 */
export function cameraNaDataDasPedras(s: PlanoNaData, jdDoAto: number) {
  const taxa = s.diasPorSegundo;
  if (!taxa) return;
  if (s.nome === 'anelGelo') {
    const pos = s.pos;
    const total = taxa * s.dur;
    s.pos = (k, out) => pos(diasNaDataDasPedras(s, jdDoAto, k) / total, out);
    return;
  }
  if (!chegaNaDataDoAto(s)) return;
  // o giro sai do progresso do relógio `k`; a reta recebe `ease(k)`: os dois só coincidem no ritmo linear
  if (s.ease !== undefined && s.ease !== linear) throw new Error(`filme solar: “${s.nome}” anda na data das pedras e pede ritmo linear`);
  const { pos, look, roll } = s;
  const giro = new THREE.Quaternion();
  const girar = (k: number) => giro.setFromAxisAngle(POLO_DE_SATURNO, OMEGA_DO_GELO * diasNaDataDasPedras(s, jdDoAto, k) * 86400);
  s.pos = (k, out) => girarEmSaturno(pos(k, out), girar(k));
  s.look = (k, out) => girarEmSaturno(look(k, out), girar(k));
  const p = new THREE.Vector3();
  const l = new THREE.Vector3();
  const cima = new THREE.Vector3();
  s.roll = (k) => {
    girar(k);
    girarEmSaturno(pos(k, p), giro);
    girarEmSaturno(look(k, l), giro);
    return (roll ? roll(k) : 0) + inclinacaoPara(p, l, cima.copy(CIMA_DA_ECLIPTICA).applyQuaternion(giro));
  };
}

/** as legendas do gelo falam de "um segundo = um minuto": com outra taxa elas saem */
export function semLegendaDeOutraTaxa<T>(roteiro: T): T {
  if (GELO_N === 60) return roteiro;
  const r = structuredClone(roteiro) as { planos: { nome: string; legendas?: unknown[] }[] };
  for (const p of r.planos) if (p.nome === 'anelGelo') delete p.legendas;
  return r as T;
}

/** os pontos nomeados do ato V, em pc */
export const PONTOS_LUZ_SATURNO: Readonly<Record<string, THREE.Vector3>> = {
  luzEnceladoDe: naNoiteDeEncelado(ENCELADO_CONTRALUZ.de),
  luzEnceladoPara: naNoiteDeEncelado(ENCELADO_CONTRALUZ.para),
  luzSombraDe: ladoDaSombra(SOMBRA_NO_ANEL.de),
  luzSombraPara: ladoDaSombra(SOMBRA_NO_ANEL.para),
  ...Object.fromEntries(Object.entries(PONTOS_DO_ANEL).map(([nome, p]) => [nome, emSaturno(...p)])),
  luzDentroCentro: emSaturno(RAIO_DENTRO - Z_FIM / TAN_SUBIDA, AZ_DENTRO, 0),
  luzDentroDe: INICIO_DENTRO,
  luzDentroA: naDescida(ALTURA_A_KM),
  luzDentroB: naDescida(ALTURA_B_KM),
  luzDentroPara: FIM_DENTRO,
  luzDentroMiraDe: MIRA_DENTRO_DE,
  luzGeloCentro: CENTRO_DO_GELO,
  luzGeloDe: girar(E_SATURNO, F_SATURNO, AZ_DENTRO),
  luzGeloPara: girar(E_SATURNO, F_SATURNO, AZ_DO_GELO_FIM(GELO_MAIOR)),
};

/** os números nomeados do ato V: raios em pc, as inclinações em radianos */
export const NUMEROS_LUZ_SATURNO: Readonly<Record<string, number>> = {
  luzEnceladoRaioDe: ENCELADO_CONTRALUZ.raios[0] * R_ENCELADO,
  luzEnceladoRaioPara: ENCELADO_CONTRALUZ.raios[1] * R_ENCELADO,
  luzEnceladoInclinacao: inclinacaoDeEncelado(FASE_DO_MEIO, false),
  luzEnceladoInclinacaoEmPe: inclinacaoDeEncelado(FASE_DO_MEIO, true),
  luzSombraRaio: DISTANCIA_DA_SOMBRA,
  luzSombraInclinacao: inclinacaoPara(MEIO_DA_SOMBRA, SATURNO, POLO_DE_SATURNO),
  luzDentroAteA: T1 / (T1 + T2 + T3),
  luzDentroAteB: (T1 + T2) / (T1 + T2 + T3),
  luzDentroInclinacaoDe: inclinacaoPara(INICIO_DENTRO, MIRA_DENTRO_DE, POLO_DE_SATURNO),
  luzDentroInclinacaoPara: inclinacaoPara(FIM_DENTRO, SATURNO, POLO_DE_SATURNO),
  luzDentroLenteEmPe: ANEL_POR_DENTRO.lenteEmPe,
  luzDentroDiasPorSegundo: 1 / 86400,
  luzGeloRaio: RAIO_DENTRO * R_SATURNO,
  luzGeloAvanco: GELO_N / GELO_MAIOR,
  luzGeloDiasPorSegundo: GELO_N / 86400,
  luzGeloInclinacaoPara: inclinacaoPara(emSaturno(RAIO_DENTRO, AZ_DO_GELO_FIM(GELO_N), Z_FIM), SATURNO, POLO_DE_SATURNO),
};
