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
  CIMA_DA_ECLIPTICA, EUROPA, IO, JUPITER, R_EUROPA, R_IO, R_JUPITER, SOL, ate, girar, inclinacaoPara, perpendicular,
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
// deitado e 2 × 37 500 × tan 24° / 844 = 39,5 km em pé (lente 48°) — um
// ponto do mapa em 0,67 e 0,20 ponto de tela. `direita` e `alto` (raios de
// Io) levam a mira para a esquerda e para baixo de Io: Júpiter e Io vão para
// a direita e para cima, e deitado o canto da legenda (embaixo à esquerda)
// fica no céu nas duas legendas. O arco não cresce mais que 7°: antes de
// `de` Io sai do disco de Júpiter, e depois de `para` o limbo volta à legenda.
// EM PÉ a legenda ocupa a largura toda embaixo, e esse desvio só cortava
// Júpiter na borda direita: a mira é outra, `emPe` raios de Júpiter à
// esquerda e abaixo do centro dele. O disco fica inteiro e parado em qualquer
// proporção, acima da legenda e com a parte acesa (a da esquerda) no meio da
// tela, e é Io que o atravessa.
export const IO_NA_FRENTE = { de: -5, para: 2, sul: 3, raios: 21.5, direita: 3.0, alto: 0.6, emPe: 0.2 };
const FORA_DE_IO = ate(JUPITER, IO);
const PARA_O_SOL_EM_IO = perpendicular(ate(JUPITER, SOL), FORA_DE_IO);
const NORTE_EM_IO = perpendicular(CIMA_DA_ECLIPTICA, FORA_DE_IO);
const ladoDeIo = (graus: number) =>
  girar(girar(FORA_DE_IO, PARA_O_SOL_EM_IO, graus), NORTE_EM_IO, -IO_NA_FRENTE.sul);
const MEIO_DE_IO = ladoDeIo((IO_NA_FRENTE.de + IO_NA_FRENTE.para) / 2);
/** a mira: um ponto colado em Io, à esquerda e abaixo dela no quadro do meio
 *  do plano — Io fica à direita e acima do centro, longe da legenda */
const FRENTE_EM_IO = MEIO_DE_IO.clone().negate();
const DIREITA_EM_IO = new THREE.Vector3().crossVectors(FRENTE_EM_IO, CIMA_DA_ECLIPTICA).normalize();
const ALTO_EM_IO = new THREE.Vector3().crossVectors(DIREITA_EM_IO, FRENTE_EM_IO);
const MIRA_DE_IO = IO.clone()
  .addScaledVector(DIREITA_EM_IO, -IO_NA_FRENTE.direita * R_IO)
  .addScaledVector(ALTO_EM_IO, -IO_NA_FRENTE.alto * R_IO);

/** a mira em pé: à esquerda e abaixo do centro de Júpiter */
const MIRA_DE_IO_EM_PE = JUPITER.clone()
  .addScaledVector(DIREITA_EM_IO, -IO_NA_FRENTE.emPe * R_JUPITER)
  .addScaledVector(ALTO_EM_IO, -IO_NA_FRENTE.emPe * R_JUPITER);

// ================= EUROPA: O GELO =================
// Júpiter está a 176,7° do Sol, visto de Europa: só aparece olhando para
// longe do Sol, cheio, e o limbo de Europa debaixo dele é o terminador; ele
// nasce atrás do limbo de qualquer lado da reta Sol–Europa. A câmera fica a
// `altura` km do chão, sobre o ponto a `de` → `para` graus do ponto
// subsolar, girando para o lado `az` graus do norte da eclíptica em volta
// da reta do Sol (90° = o leste, `SOL × NORTE`), e olha o limbo: Júpiter
// (6,1° de raio) nasce atrás dele, o centro de 1,3° abaixo a 4,6° acima do
// limbo. O LADO: em `az` 105° o quadro inteiro fica no mosaico nítido das
// lineae avermelhadas; no norte (0°) o limbo caía no remendo borrado do
// mosaico perto do polo (de ~60° N para cima), e de 180° a 345° o borrado
// cobre 5–15% do quadro. A NITIDEZ: o mapa tem 4096 pontos na volta (2,4 km,
// o mesmo no telefone); o chão mais perto no quadro é quase o de baixo da
// câmera, a 1600 km, onde um ponto de tela cobre 2 × 1600 × tan 20° / 720 =
// 1,62 km deitado e 2 × 1600 × tan 30° / 844 = 2,19 km em pé — um ponto do
// mapa em 1,48 e 1,09 ponto de tela. Mais baixo seria mais rasante só com
// lente mais aberta (1000 km pede 60°): Júpiter encolhe e o Sol entra no pé
// do quadro, sem chegar mais perto do gelo. `giro` inclina o quadro (graus)
// para o limbo correr na diagonal e o canto da legenda ficar no céu.
// Em pé a legenda ocupa a largura toda embaixo: `giroEmPe` gira o quadro
// mais um tanto para o gelo sair da faixa da legenda.
export const EUROPA_GELO = { altura: 1600, az: 105, de: 31.75, para: 37.68, mira: 0.3, giro: -55, giroEmPe: -60 };
const SOL_EM_EUROPA = ate(EUROPA, SOL);
const NORTE_EM_EUROPA = perpendicular(CIMA_DA_ECLIPTICA, SOL_EM_EUROPA);
const LADO_EM_EUROPA = girar(
  NORTE_EM_EUROPA, new THREE.Vector3().crossVectors(SOL_EM_EUROPA, NORTE_EM_EUROPA), EUROPA_GELO.az
);
const ladoDeEuropa = (graus: number) => girar(SOL_EM_EUROPA, LADO_EM_EUROPA, graus);
const RAIO_DE_EUROPA = R_EUROPA * (1 + EUROPA_GELO.altura / 1562.6);
/** o ponto do limbo do lado de Júpiter, visto do meio do arco */
const MEIO_DE_EUROPA = ladoDeEuropa((EUROPA_GELO.de + EUROPA_GELO.para) / 2);
const LIMBO_DE_EUROPA = EUROPA.clone().addScaledVector(girar(
  MEIO_DE_EUROPA, perpendicular(LADO_EM_EUROPA, MEIO_DE_EUROPA),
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
  luzIoMiraEmPe: MIRA_DE_IO_EM_PE,
  luzEuropaDe: ladoDeEuropa(EUROPA_GELO.de),
  luzEuropaPara: ladoDeEuropa(EUROPA_GELO.para),
  luzEuropaMira: MIRA_DE_EUROPA,
};

const INCLINACAO_DE_EUROPA = inclinacaoPara(
  EUROPA.clone().addScaledVector(MEIO_DE_EUROPA, RAIO_DE_EUROPA), MIRA_DE_EUROPA, MEIO_DE_EUROPA
) + THREE.MathUtils.degToRad(EUROPA_GELO.giro);

/** os números nomeados do ato IV: raios em pc, as inclinações em radianos */
export const NUMEROS_LUZ_VIRADA: Readonly<Record<string, number>> = {
  luzIoRaio: IO_NA_FRENTE.raios * R_IO,
  luzEuropaRaio: RAIO_DE_EUROPA,
  luzEuropaInclinacao: INCLINACAO_DE_EUROPA,
  luzEuropaInclinacaoEmPe: INCLINACAO_DE_EUROPA + THREE.MathUtils.degToRad(EUROPA_GELO.giroEmPe),
};
