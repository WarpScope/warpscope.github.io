// O QUE A LUZ TOCA, o ato III de "O que a luz toca" — por ora só Júpiter:
// o disco cheio, a câmera parada em relação a ele e a data correndo a dez
// minutos por segundo, as tempestades e a Grande Mancha atravessando. Pontos
// e números nomeados de `roteiros/solar/luz-toca.json`. O relógio é o do
// corte novo, `luzJupiter` (90 min antes de JD_J, `pinos.ts`): nele Júpiter
// está fora do pino, e o plano o acompanha (`acompanha`) — a câmera é
// escrita em relação ao pino e anda junto com o corpo.
import type * as THREE from 'three';
import { IAU_ORIENTATIONS } from '../../../../../lib/atlas/iauOrientation';
import { GRM_NA_TEXTURA, JD_LUZ_JUPITER_TDB } from '../pinos';
import { JUPITER, R_JUPITER, SOL, ate, girar, naSuperficie, perpendicular } from './geometria';

/** a taxa do plano de Júpiter: dez minutos de céu por segundo de filme, em dias */
export const DEZ_MINUTOS_POR_SEGUNDO = 10 / 1440;
/** quanto dura o plano de Júpiter, em segundos */
export const DURACAO_DE_JUPITER = 15;

/**
 * ONDE A CÂMERA PARA. No plano Júpiter gira ~91° (15 s × 10 min, numa
 * volta de 9 h 55 min). A câmera fica `deSol` graus depois do Sol, girando
 * para a Mancha do meio do plano (fase 30°: o terminador à vista à direita),
 * e a Mancha anda de −45,7° a +45,0° de longitude vista dela, acesa do
 * começo ao fim (a conta do relógio está em `pinos.ts`). A `raios` raios do
 * centro o disco tem 2 × 17,4° de largura: ~90 % da largura em pé com a lente
 * de 74° (75° é o teto do rig), e com o achatamento (raio polar 0,935) ~85 %
 * da altura deitado com a de 38°.
 */
const PARADA = { deSol: 30, raios: 3.35 };
const MANCHA_NO_MEIO = naSuperficie(
  IAU_ORIENTATIONS.jupiter, JD_LUZ_JUPITER_TDB + (DURACAO_DE_JUPITER / 2) * DEZ_MINUTOS_POR_SEGUNDO
)(GRM_NA_TEXTURA.lat, GRM_NA_TEXTURA.lonLeste);
const SOL_EM_JUPITER = ate(JUPITER, SOL);
/** a direção, do centro de Júpiter, em que a câmera para */
export const FRENTE_DE_JUPITER = girar(SOL_EM_JUPITER, perpendicular(MANCHA_NO_MEIO, SOL_EM_JUPITER), PARADA.deSol);

/** os pontos nomeados do ato III, em pc */
export const PONTOS_LUZ_TOCA: Readonly<Record<string, THREE.Vector3>> = {
  luzJupiterParada: JUPITER.clone().addScaledVector(FRENTE_DE_JUPITER, PARADA.raios * R_JUPITER),
};

/** os números nomeados do ato III: a taxa do relógio (dias por segundo) */
export const NUMEROS_LUZ_TOCA: Readonly<Record<string, number>> = {
  luzDezMinutosPorSegundo: DEZ_MINUTOS_POR_SEGUNDO,
};
