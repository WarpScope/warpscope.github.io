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
import {
  CIMA_DA_ECLIPTICA, ENCELADO, E_SATURNO, F_SATURNO, POLO_DE_SATURNO, R_ENCELADO, R_SATURNO, SATURNO, SOL, ate,
  emSaturno, girar, inclinacaoPara, perpendicular,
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

// ================= O ANEL DE PERFIL: A LINHA DE LUZ QUE SE ABRE EM FAIXAS =================
// O caminho "P1" do laboratório (`capturas/cinema-1812/solar/anel/anel.md`,
// seção 4): uma reta de `ini` a `fim` (raio e azimute em raios de Saturno e
// graus, altura em raios; abaixo do plano = a face sul, a acesa), com a
// distância que falta ao `fim` caindo em progressão geométrica — o quadro
// `u` (0 a 7) do laboratório fica a `g(u) = 10^(−6u/7)` da distância de
// partida (626 000 km → 87 000 no quadro 1 → 12 000 no 2). O olhar vai da
// mira de partida (`mira`) à tangente do anel no `fim`, `desce` graus rumo
// ao plano, pela fração u/7; a lente, de 8° a 50° pela mesma fração em log.
// Só os quadros 0 a `ate` servem: 0–1 é a linha branca; perto de 2 (a ~100
// km do plano) as faixas do anel A com as divisões como riscos escuros; de
// ~15 km para baixo a face acesa vira uma laje lisa. Um plano só, freando
// (`settle`) do quadro 0 ao `ate`: a linha durante as três primeiras
// legendas, as faixas na quarta. (Dois planos com junta sem corte esbarram
// no teste da fonte que exige corte em todo plano do filme.) Diferente do
// laboratório, o olhar fica no plano do anel (a linha no meio do quadro, fora
// do canto da legenda), erguido `subida` graus só no fim; em pé o quadro gira
// `giroEmPe` graus e a linha desce em diagonal da esquerda para a direita
// (deitada, em pé ela só cabia na ponta esquerda), longe da faixa da legenda.
export const ANEL_DE_PERFIL = {
  ini: [12, 30, -0.09], fim: [2.13, 67.6, -0.03 / 60268], mira: [2.6, 120, 0], desce: 15,
  lente: [8, 50], ate: 1.98, subida: 1.5, giroEmPe: 35,
} as const;
const INI_DO_ANEL = emSaturno(...ANEL_DE_PERFIL.ini);
const FIM_DO_ANEL = emSaturno(...ANEL_DE_PERFIL.fim);
const fracaoQueFalta = (u: number) => Math.pow(10, (-6 * u) / 7);
const noAnel = (u: number) => FIM_DO_ANEL.clone().addScaledVector(INI_DO_ANEL.clone().sub(FIM_DO_ANEL), fracaoQueFalta(u));
const OLHAR_DE_PARTIDA = ate(INI_DO_ANEL, emSaturno(...ANEL_DE_PERFIL.mira));
const OLHAR_DE_CHEGADA = girar(
  girar(E_SATURNO, F_SATURNO, ANEL_DE_PERFIL.fim[1] + 90), POLO_DE_SATURNO, ANEL_DE_PERFIL.desce
);
/** o olhar do laboratório deitado no plano do anel (o horizonte dele no meio do quadro: a linha longe da
 *  legenda), erguido `subida` graus rumo ao polo (só no fim: o teto de faixas desce no quadro) */
const olharNoAnel = (u: number, subida = 0) => girar(
  perpendicular(OLHAR_DE_PARTIDA.clone().lerp(OLHAR_DE_CHEGADA, u / 7), POLO_DE_SATURNO), POLO_DE_SATURNO, subida
);
/** a mira, longe (mil raios) na direção do olhar: o olhar não sente o andar da câmera */
const miraNoAnel = (u: number, subida = 0) =>
  noAnel(u).addScaledVector(olharNoAnel(u, subida), 1000 * R_SATURNO);
const lenteNoAnel = (u: number) =>
  ANEL_DE_PERFIL.lente[0] * Math.pow(ANEL_DE_PERFIL.lente[1] / ANEL_DE_PERFIL.lente[0], u / 7);
const inclinacaoNoAnel = (u: number, subida = 0) => inclinacaoPara(noAnel(u), miraNoAnel(u, subida), POLO_DE_SATURNO);

/** os pontos nomeados do ato V, em pc */
export const PONTOS_LUZ_SATURNO: Readonly<Record<string, THREE.Vector3>> = {
  luzEnceladoDe: naNoiteDeEncelado(ENCELADO_CONTRALUZ.de),
  luzEnceladoPara: naNoiteDeEncelado(ENCELADO_CONTRALUZ.para),
  luzSombraDe: ladoDaSombra(SOMBRA_NO_ANEL.de),
  luzSombraPara: ladoDaSombra(SOMBRA_NO_ANEL.para),
  luzAnelCentro: FIM_DO_ANEL,
  luzAnelDe: INI_DO_ANEL,
  luzAnelPara: noAnel(ANEL_DE_PERFIL.ate),
  luzAnelMiraDe: miraNoAnel(0),
  luzAnelMiraPara: miraNoAnel(ANEL_DE_PERFIL.ate, ANEL_DE_PERFIL.subida),
};

/** os números nomeados do ato V: raios em pc, as inclinações em radianos */
export const NUMEROS_LUZ_SATURNO: Readonly<Record<string, number>> = {
  luzEnceladoRaioDe: ENCELADO_CONTRALUZ.raios[0] * R_ENCELADO,
  luzEnceladoRaioPara: ENCELADO_CONTRALUZ.raios[1] * R_ENCELADO,
  luzEnceladoInclinacao: INCLINACAO_DE_ENCELADO,
  luzEnceladoInclinacaoEmPe: INCLINACAO_DE_ENCELADO + THREE.MathUtils.degToRad(ENCELADO_CONTRALUZ.giroEmPe),
  luzSombraRaio: DISTANCIA_DA_SOMBRA,
  luzSombraInclinacao: inclinacaoPara(MEIO_DA_SOMBRA, SATURNO, POLO_DE_SATURNO),
  luzAnelLenteDe: ANEL_DE_PERFIL.lente[0],
  luzAnelLentePara: lenteNoAnel(ANEL_DE_PERFIL.ate),
  luzAnelInclinacaoDe: inclinacaoNoAnel(0),
  luzAnelInclinacaoPara: inclinacaoNoAnel(ANEL_DE_PERFIL.ate, ANEL_DE_PERFIL.subida),
  luzAnelInclinacaoEmPe: inclinacaoNoAnel(0) + THREE.MathUtils.degToRad(ANEL_DE_PERFIL.giroEmPe),
};
