// O QUE A LUZ TOCA PRIMEIRO, o começo do ato III de "O que a luz toca": a
// rocha nua de Mercúrio no terminador e o brilho do Sol no mar da Terra,
// os dois em corte, na data do ato I (relógio `a`), parada. Pontos e números
// nomeados de `roteiros/solar/luz-perto.json`, calculados dos pinos.
import * as THREE from 'three';
import { IAU_ORIENTATIONS } from '../../../../../lib/atlas/iauOrientation';
import { JD_A_SOLAR_TDB } from '../pinos';
import {
  CIMA_DA_ECLIPTICA, MERCURIO, R_MERCURIO, R_TERRA, SOL, TERRA, ate, girar, naSuperficie, perpendicular, rad, versor,
} from './geometria';

/** quanto dura cada plano, em segundos */
export const DURACAO_DE_MERCURIO = 13;
export const DURACAO_DO_MAR = 15;
/** a altura da câmera sobre Mercúrio e a da órbita sobre a Terra, em km */
export const ALTURA_SOBRE_MERCURIO_KM = 1300;
export const ALTURA_DA_ORBITA_KM = 1200;

/**
 * A INCLINAÇÃO QUE PÕE `cima` NO ALTO DO QUADRO: a câmera do rig tem o polo
 * da eclíptica por cima; esta é a rotação (radianos, a de `inclinacao`) que
 * leva o cima do rig para a projeção de `cima` no quadro, olhando de `pos`
 * para `mira`.
 */
function inclinacaoPara(pos: THREE.Vector3, mira: THREE.Vector3, cima: THREE.Vector3): number {
  const frente = ate(pos, mira);
  const direita = new THREE.Vector3().crossVectors(frente, CIMA_DA_ECLIPTICA).normalize();
  const alto = new THREE.Vector3().crossVectors(direita, frente);
  const quer = perpendicular(cima, frente);
  return Math.atan2(-quer.dot(direita), quer.dot(alto));
}

// ================= MERCÚRIO: O TERMINADOR =================
// `s` é o Sol visto do centro; o caminho do chão corre pelo equador de
// Mercúrio, de `s` para o leste (o lado da tarde), e `noCaminho(a)` é o ponto
// do chão com o Sol a `a` graus do zênite (90°: o terminador).
const SOL_EM_MERCURIO = ate(MERCURIO, SOL);
const POLO_DE_MERCURIO = naSuperficie(IAU_ORIENTATIONS.mercury, JD_A_SOLAR_TDB)(90, 0);
const RUMO_DO_TERMINADOR = versor(new THREE.Vector3().crossVectors(POLO_DE_MERCURIO, SOL_EM_MERCURIO));
const noCaminho = (a: number) => girar(SOL_EM_MERCURIO, RUMO_DO_TERMINADOR, a);
/**
 * A DERIVA: a câmera, a `altura` km do chão, passa por cima do chão com o Sol
 * de `de` a `para` graus do zênite, olhando o chão logo abaixo. A altura vem da nitidez: o mapa tem 8192 pontos na volta
 * (1,87 km), e com a lente de 42° deitada um ponto de tela no centro do
 * quadro cobre 2 × 1300 × tan 21° / 720 = 1,39 km — um ponto do mapa em
 * 1,35 ponto de tela.
 */
const DERIVA_DE_MERCURIO = { altura: ALTURA_SOBRE_MERCURIO_KM, de: 67, para: 84 };
const ALTURA_DE_MERCURIO = R_MERCURIO * (1 + DERIVA_DE_MERCURIO.altura / 2440.53);
const chaoDeMercurio = (a: number) => MERCURIO.clone().addScaledVector(noCaminho(a), R_MERCURIO);
/**
 * A DIAGONAL: a câmera gira em torno da visada até o terminador (as linhas de
 * mesma altura do Sol, ⊥ ao rumo no chão) ficar `graus` fora da vertical, com
 * o lado aceso à esquerda deitado e embaixo em pé (no meio do plano).
 */
const DIAGONAL_DE_MERCURIO = { deitado: 38, emPe: 58 };
const MEIO_DA_DERIVA = (DERIVA_DE_MERCURIO.de + DERIVA_DE_MERCURIO.para) / 2;
const inclinacaoDeMercurio = (graus: number) => inclinacaoPara(
  MERCURIO.clone().addScaledVector(noCaminho(MEIO_DA_DERIVA), ALTURA_DE_MERCURIO),
  chaoDeMercurio(MEIO_DA_DERIVA),
  // o polo girado para o lado escuro, no chão sob a câmera
  girar(POLO_DE_MERCURIO, perpendicular(RUMO_DO_TERMINADOR, noCaminho(MEIO_DA_DERIVA)), graus)
);

// ================= A TERRA: O BRILHO DO SOL NO MAR =================
// O brilho é o ponto do mar onde a normal divide ao meio o Sol e a câmera.
// Ele começa no Atlântico Sul aberto (`BRILHO`, latitude e longitude no mapa
// do motor), com o Sol a 31° de altura; a câmera está no raio refletido,
// a `altura` km do chão, e anda na órbita (um grande círculo pelo centro da
// Terra) na direção do brilho, a velocidade circular daquela altura.
const SOL_NA_TERRA = ate(TERRA, SOL);
const BRILHO = { lat: -24, lonLeste: 9, altura: ALTURA_DA_ORBITA_KM };
const GM_TERRA_KM3_S2 = 398600.4418;
const R_TERRA_KM = 6378.1366;
const RAIO_DA_ORBITA_KM = R_TERRA_KM + BRILHO.altura;
/** quantos graus a câmera anda na órbita durante o plano */
const ARCO_DO_MAR = THREE.MathUtils.radToDeg(
  (Math.sqrt(GM_TERRA_KM3_S2 / RAIO_DA_ORBITA_KM) / RAIO_DA_ORBITA_KM) * DURACAO_DO_MAR
);
const R_ORBITA = R_TERRA * (RAIO_DA_ORBITA_KM / R_TERRA_KM);

/** a câmera no raio que o mar reflete do brilho `n` (versor do centro) */
function cameraDoBrilho(n: THREE.Vector3) {
  const refletido = n.clone().multiplyScalar(2 * n.dot(SOL_NA_TERRA)).sub(SOL_NA_TERRA);
  const nr = n.dot(refletido);
  const ao = -nr * R_TERRA + Math.sqrt((nr * R_TERRA) ** 2 + R_ORBITA ** 2 - R_TERRA ** 2);
  return n.clone().multiplyScalar(R_TERRA).addScaledVector(refletido, ao);
}
/** o brilho visto da câmera em `c` (relativa ao centro): no plano da câmera e
 *  do Sol, a normal que divide ao meio o Sol e a câmera (bissecção do ângulo
 *  a partir do ponto sob a câmera, para o lado do Sol) */
function brilhoDaCamera(c: THREE.Vector3) {
  const sob = versor(c);
  const paraOSol = perpendicular(SOL_NA_TERRA, sob);
  const erroEm = (graus: number) => {
    const n = girar(sob, paraOSol, graus);
    return n.angleTo(SOL_NA_TERRA) - n.angleTo(c.clone().addScaledVector(n, -R_TERRA));
  };
  let [lo, hi] = [0, THREE.MathUtils.radToDeg(sob.angleTo(SOL_NA_TERRA))];
  for (let k = 0; k < 60; k++) {
    const meio = (lo + hi) / 2;
    if (erroEm(meio) > 0) lo = meio; else hi = meio;
  }
  return girar(sob, paraOSol, (lo + hi) / 2);
}
const BRILHO_DE = naSuperficie(IAU_ORIENTATIONS.earth, JD_A_SOLAR_TDB)(BRILHO.lat, BRILHO.lonLeste);
const CAMERA_DE = cameraDoBrilho(BRILHO_DE);
const EIXO_DA_ORBITA = versor(new THREE.Vector3().crossVectors(CAMERA_DE, BRILHO_DE));
const CAMERA_PARA = CAMERA_DE.clone().applyAxisAngle(EIXO_DA_ORBITA, rad(ARCO_DO_MAR));
const BRILHO_PARA = brilhoDaCamera(CAMERA_PARA);

/** os pontos nomeados do começo do ato III, em pc */
export const PONTOS_LUZ_PERTO: Readonly<Record<string, THREE.Vector3>> = {
  luzMercurioDe: noCaminho(DERIVA_DE_MERCURIO.de),
  luzMercurioPara: noCaminho(DERIVA_DE_MERCURIO.para),
  luzMercurioMiraDe: chaoDeMercurio(DERIVA_DE_MERCURIO.de),
  luzMercurioMiraPara: chaoDeMercurio(DERIVA_DE_MERCURIO.para),
  luzMarDe: versor(CAMERA_DE),
  luzMarPara: versor(CAMERA_PARA),
  luzBrilhoDe: TERRA.clone().addScaledVector(BRILHO_DE, R_TERRA),
  luzBrilhoPara: TERRA.clone().addScaledVector(BRILHO_PARA, R_TERRA),
};

/** os números nomeados: raios em pc, a inclinação em radianos */
export const NUMEROS_LUZ_PERTO: Readonly<Record<string, number>> = {
  luzMercurioAltura: ALTURA_DE_MERCURIO,
  luzMercurioInclinacao: inclinacaoDeMercurio(DIAGONAL_DE_MERCURIO.deitado),
  luzMercurioInclinacaoEmPe: inclinacaoDeMercurio(DIAGONAL_DE_MERCURIO.emPe),
  luzMarAltura: R_ORBITA,
  // o cima do quadro é a vertical do lugar da câmera no meio do plano
  luzMarInclinacao: inclinacaoPara(
    TERRA.clone().add(CAMERA_DE.clone().lerp(CAMERA_PARA, 0.5)),
    TERRA.clone().addScaledVector(versor(BRILHO_DE.clone().add(BRILHO_PARA)), R_TERRA),
    versor(CAMERA_DE.clone().lerp(CAMERA_PARA, 0.5))
  ),
};
