// A FONTE DE "O QUE A LUZ TOCA" — o Sol, em três planos, todos em corte:
// o disco no lugar e no tamanho em que a Terra ficou no último quadro da
// abertura (o corte casado), a superfície junto a uma mancha e o limbo com
// laços em contraluz. Pontos e números nomeados de `roteiros/solar/luz-fonte.json`;
// as direções são as do prólogo do filme de hoje (`prologo.ts`).
import type * as THREE from 'three';
import { CIMA_DA_ECLIPTICA, R_SOL, rad, versor } from './geometria';
import { PONTOS_PROLOGO, noMeridiano } from './prologo';
import { TERRA_NO_ULTIMO_QUADRO } from './luzAbertura';

/** a direção de hoje do disco do Sol (o fim do `solDisco`), perto do equador dele */
const RUMO_DO_DISCO = versor(PONTOS_PROLOGO.discoDoSol);
/** o disco acaba a este raio do centro, em raios do Sol */
const FIM_DO_DISCO = 4.5;
/** a direção, do centro do Sol, a `leste` graus do +X da cena e `norte` graus
 *  acima da eclíptica */
const noSol = (leste: number, norte: number) =>
  noMeridiano(norte).applyAxisAngle(CIMA_DA_ECLIPTICA, rad(leste));
// As manchas são as da data do filme, e o giro também (`giroPeloRelogio`): os
// grupos ficam no mesmo lugar em toda sessão. Medidos no filme parado em 30/12:
// um par a 5° e −11° leste, 27° a 29° sul; o mais forte a 62°–74° leste, 18° norte.
/** sobre a maior mancha do par: ela fica no alto do quadro, longe da legenda, e
 *  dentro dele também em pé */
const RUMO_DA_MANCHA = noSol(3, -32);
/** daqui o grupo mais forte fica ~10° antes do limbo do alto (a ~61° da câmera,
 *  a 2 raios), e os laços dele sobem contra o céu. Mais ao sul a visada chega
 *  perto do polo do filme e o horizonte sai torto (`cimaDoFilme`) */
const RUMO_DO_LIMBO = { leste: 68, norte: -33 };
const CAMERA_DO_LIMBO = noSol(RUMO_DO_LIMBO.leste, RUMO_DO_LIMBO.norte);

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
  luzLimboDe: CAMERA_DO_LIMBO.clone().multiplyScalar(2.1 * R_SOL),
  luzLimboPara: CAMERA_DO_LIMBO.clone().multiplyScalar(2 * R_SOL),
  // a um quarto de volta da câmera, para o norte: o limbo e o céu acima dele
  luzMiraDoLimbo: noSol(RUMO_DO_LIMBO.leste, RUMO_DO_LIMBO.norte + 90).multiplyScalar(R_SOL),
};

/** os números nomeados da fonte: a lente do corte, a mesma da abertura (graus) */
export const NUMEROS_LUZ_FONTE: Readonly<Record<string, number>> = {
  luzLenteDoCorte: TERRA_NO_ULTIMO_QUADRO.lente, luzLenteDoCorteEmPe: TERRA_NO_ULTIMO_QUADRO.lenteEmPe,
};
