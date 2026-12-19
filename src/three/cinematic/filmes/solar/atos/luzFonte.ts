// A FONTE DE "O QUE A LUZ TOCA" — o Sol, em três planos, todos em corte:
// o disco no lugar e no tamanho em que a Terra ficou no último quadro da
// abertura (o corte casado), a superfície junto a uma mancha e o limbo com
// laços em contraluz. Pontos e números nomeados de `roteiros/solar/luz-fonte.json`;
// as direções são as do prólogo do filme de hoje (`prologo.ts`).
import type * as THREE from 'three';
import { CIMA_DA_ECLIPTICA, R_SOL, versor } from './geometria';
import { PONTOS_PROLOGO, noMeridiano } from './prologo';
import { TERRA_NO_ULTIMO_QUADRO } from './luzAbertura';

/** a direção de hoje do disco do Sol (o fim do `solDisco`), no equador desenhado */
const RUMO_DO_DISCO = versor(PONTOS_PROLOGO.discoDoSol);
/** o disco acaba a este raio do centro, em raios do Sol */
const FIM_DO_DISCO = 4.5;
/** a direção do `solDisco` no meio do plano (manchas de frente; o laboratório
 *  de 19/12, `S2.mjs`): daqui a mancha e o limbo */
const RUMO_DA_MANCHA = noMeridiano(-5);

const { abaixoDoCentro, raioAngular } = TERRA_NO_ULTIMO_QUADRO;
/** a distância em que o Sol tem o raio angular da Terra no último quadro */
const DISTANCIA_DO_CORTE = R_SOL / Math.sin(raioAngular);
const INICIO_DO_DISCO = RUMO_DO_DISCO.clone().multiplyScalar(DISTANCIA_DO_CORTE);
// a mira do primeiro quadro: o Sol `abaixoDoCentro` abaixo do centro, na
// vertical do quadro (o polo da eclíptica, ⊥ ao rumo do disco, é o cima)
const MIRA_DO_CORTE = INICIO_DO_DISCO.clone().addScaledVector(
  RUMO_DO_DISCO.clone().multiplyScalar(-Math.cos(abaixoDoCentro))
    .addScaledVector(CIMA_DA_ECLIPTICA, Math.sin(abaixoDoCentro)),
  DISTANCIA_DO_CORTE
);

/** os pontos nomeados da fonte, em pc */
export const PONTOS_LUZ_FONTE: Readonly<Record<string, THREE.Vector3>> = {
  luzSolNoLugarDaTerra: INICIO_DO_DISCO, luzMiraDoCorte: MIRA_DO_CORTE,
  luzFimDoDisco: RUMO_DO_DISCO.clone().multiplyScalar(FIM_DO_DISCO * R_SOL),
  luzManchaDe: RUMO_DA_MANCHA.clone().multiplyScalar(1.65 * R_SOL),
  luzManchaPara: RUMO_DA_MANCHA.clone().multiplyScalar(1.55 * R_SOL),
  luzLimboDe: RUMO_DA_MANCHA.clone().multiplyScalar(2.1 * R_SOL),
  luzLimboPara: RUMO_DA_MANCHA.clone().multiplyScalar(2 * R_SOL),
  // o limbo do lado norte, visto da direção da mancha
  luzMiraDoLimbo: noMeridiano(85).multiplyScalar(R_SOL),
};

/** em pé, o `solMancha` gira o quadro até a mancha mais perto do eixo (a ~21°
 *  dele, à direita e um pouco acima no quadro deitado) ficar no alto, longe da
 *  legenda, e à esquerda, fora do rótulo da lente (com −78° ela ficava bem
 *  embaixo dele): medido no filme tocando desde o começo em 19/12 (`fonte-em-pe/`) */
const GIRO_DA_MANCHA_EM_PE = (-94 * Math.PI) / 180;

/** os números nomeados da fonte: a lente do corte, a mesma da abertura (graus) */
export const NUMEROS_LUZ_FONTE: Readonly<Record<string, number>> = {
  luzLenteDoCorte: TERRA_NO_ULTIMO_QUADRO.lente, luzLenteDoCorteEmPe: TERRA_NO_ULTIMO_QUADRO.lenteEmPe,
  luzManchaInclinacaoEmPe: GIRO_DA_MANCHA_EM_PE,
};
