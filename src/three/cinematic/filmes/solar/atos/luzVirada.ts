// A VIRADA, o ato IV de "O que a luz toca": calor que não vem do Sol. Io na
// frente de Júpiter e o gelo de Europa, os dois em corte, na data do ato II
// do filme de hoje (relógio `jupiter`, JD_J), parada: as luas ficam no pino.
// Pontos e números nomeados de `roteiros/solar/luz-virada.json`, calculados
// dos pinos.
//
// A geometria de JD_J (medida dos pinos): vistos de Júpiter, Io está a 60,1°
// do Sol (5,92 raios, no plano do equador) e Europa a 3,3° (9,31 raios, do
// lado do Sol). Vistos de Io, o Sol e Júpiter estão a 119,8°; de Europa, a
// 176,7° — Júpiter é quase o anti-Sol dela, cheio e aceso.
import * as THREE from 'three';
import {
  CIMA_DA_ECLIPTICA, EUROPA, IO, JUPITER, R_EUROPA, R_IO, SOL, ate, girar, inclinacaoPara, perpendicular,
} from './geometria';

/** quanto dura cada plano, em segundos */
export const DURACAO_DE_IO = 19;
export const DURACAO_DE_EUROPA = 17;

// ================= IO NA FRENTE DE JÚPITER =================
// A câmera fica além de Io, do lado de fora da órbita (`FORA_DE_IO`, a reta
// de Júpiter a Io), olhando Io com Júpiter atrás: Io e Júpiter a ~60° de
// fase (Io de 65° a 59° no plano), os dois acesos do lado do Sol, à esquerda
// do quadro, e Io sempre sobre a parte acesa do disco. O arco gira em volta
// de Io no plano do equador de Júpiter, de `de` a `para` graus para o Sol,
// `sul` graus abaixo dele: Io desliza da esquerda para a direita sobre as
// faixas do norte de Júpiter. A `raios` raios de Io, Io tem 5,3° e Júpiter
// 17,8°: com a lente de 13° Júpiter passa da altura do quadro. A NITIDEZ: o
// mapa de Io tem só 1440 pontos na volta (8,0 km); a 37 500 km do chão um
// ponto de tela no centro cobre 2 × 37 500 × tan 6,5° / 720 = 11,9 km
// deitado e 2 × 37 500 × tan 14° / 844 = 22,2 km em pé — um ponto do mapa
// em 0,67 e 0,36 ponto de tela. `direita` e `alto` (raios de Io) tiram Io do centro,
// para cima e para a direita, longe da legenda.
export const IO_NA_FRENTE = { de: -5, para: 1, sul: 3, raios: 21.5, direita: 0.9, alto: 0.9 };
const FORA_DE_IO = ate(JUPITER, IO);
const PARA_O_SOL_EM_IO = perpendicular(ate(JUPITER, SOL), FORA_DE_IO);
const NORTE_EM_IO = perpendicular(CIMA_DA_ECLIPTICA, FORA_DE_IO);
const ladoDeIo = (graus: number) =>
  girar(girar(FORA_DE_IO, PARA_O_SOL_EM_IO, graus), NORTE_EM_IO, -IO_NA_FRENTE.sul);
const MEIO_DE_IO = ladoDeIo((IO_NA_FRENTE.de + IO_NA_FRENTE.para) / 2);
/** a mira: um ponto colado em Io, à esquerda e abaixo dela no quadro do meio
 *  do plano — Io fica à direita e acima do centro, longe da legenda */
const MIRA_DE_IO = (() => {
  const frente = MEIO_DE_IO.clone().negate();
  const direita = new THREE.Vector3().crossVectors(frente, CIMA_DA_ECLIPTICA).normalize();
  const alto = new THREE.Vector3().crossVectors(direita, frente);
  return IO.clone().addScaledVector(direita, -IO_NA_FRENTE.direita * R_IO).addScaledVector(alto, -IO_NA_FRENTE.alto * R_IO);
})();

// ================= EUROPA: O GELO =================
// Júpiter está a 176,7° do Sol, visto de Europa: só aparece olhando para
// longe do Sol, cheio, e o limbo de Europa debaixo dele é o terminador. A
// câmera fica a `altura` km do chão, sobre o ponto a `de` → `para` graus do
// ponto subsolar, girando para o norte da eclíptica, e olha o limbo: Júpiter
// (6,1° de raio) nasce atrás dele, o centro de 1,3° abaixo a 4,6° acima do
// limbo. A NITIDEZ: o mapa tem 4096 pontos na volta (2,4 km, o
// mesmo no telefone); o chão mais perto no quadro é o de baixo da câmera, a
// 1600 km, onde um ponto de tela cobre 2 × 1600 × tan 20° / 720 = 1,62 km
// deitado e 2 × 1600 × tan 30° / 844 = 2,19 km em pé — um ponto do mapa em
// 1,48 e 1,09 ponto de tela (mais longe, menos). `giro` inclina o quadro
// (graus) para o limbo correr na diagonal e o canto da legenda ficar no céu.
export const EUROPA_GELO = { altura: 1600, de: 27, para: 33, mira: 0.45, giro: -40 };
const SOL_EM_EUROPA = ate(EUROPA, SOL);
const NORTE_EM_EUROPA = perpendicular(CIMA_DA_ECLIPTICA, SOL_EM_EUROPA);
const ladoDeEuropa = (graus: number) => girar(SOL_EM_EUROPA, NORTE_EM_EUROPA, graus);
const RAIO_DE_EUROPA = R_EUROPA * (1 + EUROPA_GELO.altura / 1562.6);
/** o ponto do limbo do lado de Júpiter, visto do meio do arco */
const MEIO_DE_EUROPA = ladoDeEuropa((EUROPA_GELO.de + EUROPA_GELO.para) / 2);
const LIMBO_DE_EUROPA = EUROPA.clone().addScaledVector(girar(
  MEIO_DE_EUROPA, perpendicular(NORTE_EM_EUROPA, MEIO_DE_EUROPA),
  THREE.MathUtils.radToDeg(Math.acos(R_EUROPA / RAIO_DE_EUROPA))
), R_EUROPA);
/** a mira: entre o limbo e Júpiter, `mira` do caminho angular */
const MIRA_DE_EUROPA = (() => {
  const c = EUROPA.clone().addScaledVector(MEIO_DE_EUROPA, RAIO_DE_EUROPA);
  const d = girar(ate(c, LIMBO_DE_EUROPA), perpendicular(ate(c, JUPITER), ate(c, LIMBO_DE_EUROPA)),
    EUROPA_GELO.mira * THREE.MathUtils.radToDeg(ate(c, LIMBO_DE_EUROPA).angleTo(ate(c, JUPITER))));
  return c.addScaledVector(d, c.distanceTo(LIMBO_DE_EUROPA));
})();

/** os pontos nomeados do ato IV, em pc */
export const PONTOS_LUZ_VIRADA: Readonly<Record<string, THREE.Vector3>> = {
  luzIoDe: ladoDeIo(IO_NA_FRENTE.de),
  luzIoPara: ladoDeIo(IO_NA_FRENTE.para),
  luzIoMira: MIRA_DE_IO,
  luzEuropaDe: ladoDeEuropa(EUROPA_GELO.de),
  luzEuropaPara: ladoDeEuropa(EUROPA_GELO.para),
  luzEuropaMira: MIRA_DE_EUROPA,
};

/** os números nomeados do ato IV: raios em pc, a inclinação em radianos */
export const NUMEROS_LUZ_VIRADA: Readonly<Record<string, number>> = {
  luzIoRaio: IO_NA_FRENTE.raios * R_IO,
  luzEuropaRaio: RAIO_DE_EUROPA,
  luzEuropaInclinacao: inclinacaoPara(
    EUROPA.clone().addScaledVector(MEIO_DE_EUROPA, RAIO_DE_EUROPA), MIRA_DE_EUROPA, MEIO_DE_EUROPA
  ) + THREE.MathUtils.degToRad(EUROPA_GELO.giro),
};
