// AS JUNTAS E AS ÂNCORAS DO FILME GALÁCTICO — o que mais de um ato divide:
// as estrelas-âncora (coordenadas HYG reais, pc), o referencial
// galactocêntrico e os pontos em que um ato entrega a câmera ao seguinte.
// Saíram de `journey.ts` sem mudar um número (etapa A da reescrita, 18/12/2026).
import * as THREE from 'three';
import { GAL, EX, EY, EZ } from '../../../../world/baseGalactica';
import { ORIGEM } from '../../../enquadramento';

// Estrelas-âncora (coordenadas HYG reais, pc)
export const SIRIUS = new THREE.Vector3(-0.494, 2.477, -0.758);
export const BETELGEUSE = new THREE.Vector3(3.189, 151.364, 19.682);
export const ALNILAM = new THREE.Vector3(62.8, 602.7, -12.7);
export const RIGEL = new THREE.Vector3(51.601, 256.71, -37.74);
export const ANTARES = new THREE.Vector3(-58.5, -140.3, -75.6);

/** ponto galactocêntrico no referencial da cena */
export const galPoint = (r: number, aRad: number, h: number, out: THREE.Vector3) =>
  out
    .copy(GAL.GC_POS)
    .addScaledVector(EX, Math.cos(aRad) * r)
    .addScaledVector(EY, Math.sin(aRad) * r)
    .addScaledVector(EZ, h);

/** ponto galactocêntrico por (R, azimute em graus, z) */
export const gal = (R: number, azDeg: number, z: number) =>
  galPoint(R, THREE.MathUtils.degToRad(azDeg), z, new THREE.Vector3());

// Entrega da passagem por Sirius ao corredor do cinturão.
const POST_SIRIUS = new THREE.Vector3(0.4, 4.6, -0.6);

// Ato II — a TRAVA das Três Marias vem ANTES de Betelgeuse: o ponto de
// vista fica no eixo Terra→Alnilam a 55 pc de casa, onde a paralaxe
// ainda preserva a fila que se vê da Terra (a 150+ pc a geometria já
// desmonta — Mintaka/Alnitak estão a 212/226 pc, Alnilam a 606).
export const BELT_AXIS = ALNILAM.clone().normalize();
export const BELT_VIEW = BELT_AXIS.clone().multiplyScalar(55);
export const BELT_BREAK = BELT_VIEW.clone().add(new THREE.Vector3(-8, 2, 4));
const LOOKBACK_2 = new THREE.Vector3(52, 296, -52); // a parada do vazio
const FINAL_POS = new THREE.Vector3(-11429, -7864, 29651);

/** os pontos que dois atos dividem, em pc */
export const PONTOS_DAS_JUNTAS: Readonly<Record<string, THREE.Vector3>> = {
  Sol: ORIGEM,
  Alnilam: ALNILAM,
  saidaDeSirius: POST_SIRIUS,
  desvio: BELT_BREAK,
  paradaDoVazio: LOOKBACK_2,
  centro: GAL.GC_POS,
  fimDaDeriva: FINAL_POS,
};
