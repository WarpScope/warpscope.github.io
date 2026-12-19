// SATURNO, o começo do ato V de "O que a luz toca": Encélado em contraluz e
// a sombra do planeta sobre o anel, os dois em corte, no céu dos atos de
// fora do filme de hoje (relógio `fora`, JD2), parado. Pontos e números
// nomeados de `roteiros/solar/luz-saturno.json`, calculados dos pinos.
//
// A geometria de JD2 (medida dos pinos): Saturno a 9,518 UA do Sol (a luz
// leva 79,2 min: "uma hora e vinte"); o Sol 3,6° abaixo do plano do anel (a
// face sul é a acesa); Encélado a 3,97 raios de Saturno, a 91,9° do Sol (em
// quadratura, longe da sombra do planeta), e visto dele Saturno fica a 88°
// do Sol — fora do quadro de quem olha Encélado contra o Sol.
import * as THREE from 'three';
import {
  CIMA_DA_ECLIPTICA, ENCELADO, POLO_DE_SATURNO, R_ENCELADO, R_SATURNO, SATURNO, SOL, ate, emSaturno, girar,
  inclinacaoPara, perpendicular,
} from './geometria';

/** quanto dura cada plano, em segundos */
export const DURACAO_DE_ENCELADO = 16;
export const DURACAO_DA_SOMBRA = 14;

// ================= ENCÉLADO EM CONTRALUZ =================
// A câmera fica do lado da noite de Encélado, no plano da eclíptica (`az`
// 90° do norte dela, em volta da reta do Sol), e anda num arco de `de` a
// `para` graus de fase enquanto se afasta de `raios[0]` a `raios[1]` raios
// de Encélado (3850 → 4360 km do centro), com a mira no centro: o crescente
// fino e a pluma do polo sul acesos por trás. O SOL: o Sol fica a 180° −
// fase do centro do quadro (18° → 15°), FORA dele com a lente de 20°
// deitado e 34° em pé; no quadro (fase ≥ 168° a 20°, ou a 35–40° de lente)
// os reflexos de lente caem sobre Encélado, e atrás do limbo (fase ≥ 174° a
// 10 raios) o crescente some junto. `giro` (graus) deita a pluma para a
// direita, longe do canto da legenda, com o Sol acima do quadro; em pé
// `giroEmPe` a põe de pé, com o Sol à esquerda, fora (a 38° de lente, com
// o Sol a 14°, os reflexos ainda entravam pela borda). A NITIDEZ: o mapa tem
// 4096 pontos na volta (0,39 km); o chão mais perto fica a ≥ 3590 km, onde
// um ponto de tela cobre 2 × 3590 × tan 10° / 720 = 1,76 km deitado e
// 2 × 3590 × tan 17° / 844 = 2,6 km em pé — um ponto do mapa em 0,22 e 0,15.
export const ENCELADO_CONTRALUZ = { de: 162, para: 165, az: 90, raios: [15, 17], giro: -90, giroEmPe: -110 };
const SOL_EM_ENCELADO = ate(ENCELADO, SOL);
const NORTE_EM_ENCELADO = perpendicular(CIMA_DA_ECLIPTICA, SOL_EM_ENCELADO);
const LADO_EM_ENCELADO = girar(
  NORTE_EM_ENCELADO, new THREE.Vector3().crossVectors(SOL_EM_ENCELADO, NORTE_EM_ENCELADO), ENCELADO_CONTRALUZ.az
);
const naNoiteDeEncelado = (fase: number) => girar(SOL_EM_ENCELADO, LADO_EM_ENCELADO, fase);
/** com a mira no centro, o cima do rig já é o da eclíptica: a inclinação é só o giro */
const INCLINACAO_DE_ENCELADO = THREE.MathUtils.degToRad(ENCELADO_CONTRALUZ.giro);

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

/** os pontos nomeados do ato V, em pc */
export const PONTOS_LUZ_SATURNO: Readonly<Record<string, THREE.Vector3>> = {
  luzEnceladoDe: naNoiteDeEncelado(ENCELADO_CONTRALUZ.de),
  luzEnceladoPara: naNoiteDeEncelado(ENCELADO_CONTRALUZ.para),
  luzSombraDe: ladoDaSombra(SOMBRA_NO_ANEL.de),
  luzSombraPara: ladoDaSombra(SOMBRA_NO_ANEL.para),
};

/** os números nomeados do ato V: raios em pc, as inclinações em radianos */
export const NUMEROS_LUZ_SATURNO: Readonly<Record<string, number>> = {
  luzEnceladoRaioDe: ENCELADO_CONTRALUZ.raios[0] * R_ENCELADO,
  luzEnceladoRaioPara: ENCELADO_CONTRALUZ.raios[1] * R_ENCELADO,
  luzEnceladoInclinacao: INCLINACAO_DE_ENCELADO,
  luzEnceladoInclinacaoEmPe: INCLINACAO_DE_ENCELADO + THREE.MathUtils.degToRad(ENCELADO_CONTRALUZ.giroEmPe),
  luzSombraRaio: DISTANCIA_DA_SOMBRA,
  luzSombraInclinacao: inclinacaoPara(MEIO_DA_SOMBRA, SATURNO, POLO_DE_SATURNO),
};
