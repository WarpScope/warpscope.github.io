// "A VIDA DAS ESTRELAS", CENA VII — QUAL DAS DUAS? (roteiro V6 do Astra,
// 01/01/2027). Sírius A é um ponto; num corte, B entra perto dela, e o público
// escolhe qual nasceu com mais massa; B sozinha; o Sol, que um dia vai ser uma
// anã branca também. Pontos e números de `roteiros/estelar/vida-sirius.json`;
// os lugares na imagem e os tamanhos são os do roteiro.
//
// O CORTE DE A PARA B: nos dois planos a câmera olha para o mesmo lado com a
// mesma lente, então o céu e A não se mexem e a única novidade é B. No primeiro
// ela está passando de B, entre as duas (30 UA de A): B fica atrás dela.
import * as THREE from 'three';
import { CIMA_DA_ECLIPTICA, R_SOL, UA, ate, enquadrar, girar, perpendicular, raiosPara, versor } from '../../solar/atos/geometria';
import { noMeridiano } from '../../solar/atos/prologo';
import { ESTRELAS_DO_FILME } from '../estrelas';
import { PONTOS_ENVELHECER, RAIO_DE_SIRIUS_B } from './envelhecer';

const DEITADO = 16 / 9;
const EM_PE = 390 / 844;
const SIRIUS = ESTRELAS_DO_FILME.Sirius;
const SIRIUS_B = PONTOS_ENVELHECER.siriusB;

// ================= 12 e 13 — A SOZINHA, DEPOIS AS DUAS =================
export const LENTE_DO_PAR = { deitado: 40, emPe: 48 };
const PARA_A = ate(SIRIUS_B, SIRIUS);
/** a esquerda do quadro olhando para A com o polo da eclíptica no alto: A fica à esquerda de B */
const ESQUERDA = versor(new THREE.Vector3().crossVectors(perpendicular(CIMA_DA_ECLIPTICA, PARA_A), PARA_A));
/** os graus entre A e B vistos da câmera: os 24% da largura deitado pedem 17,7 e os 36% da altura em pé, 18,1 */
const ENTRE_AS_DUAS = 17.9;
const RUMO_DO_PAR = girar(PARA_A.clone().negate(), ESQUERDA, ENTRE_AS_DUAS);
/** de onde se veem as duas, a `raios` de B */
const diante = (rumo: THREE.Vector3, raios: number) => SIRIUS_B.clone().addScaledVector(rumo, raios * RAIO_DE_SIRIUS_B);
const PAR_DE = diante(RUMO_DO_PAR, 13);
const PAR_PARA = diante(RUMO_DO_PAR, 10);
const SO_A = diante(PARA_A, 200);

const parNoQuadro = (pos: THREE.Vector3, emPe: boolean) => enquadrar(
  pos, emPe ? LENTE_DO_PAR.emPe : LENTE_DO_PAR.deitado, emPe ? EM_PE : DEITADO,
  emPe ? [PARA_A, 50, 23] : [PARA_A, 38, 42],
  emPe ? [RUMO_DO_PAR.clone().negate(), 50, 59] : [RUMO_DO_PAR.clone().negate(), 62, 42], UA
);
const SO_A_DEITADO = parNoQuadro(SO_A, false);
const SO_A_EM_PE = parNoQuadro(SO_A, true);
const PAR_DEITADO = parNoQuadro(PAR_PARA, false);
const PAR_EM_PE = parNoQuadro(PAR_PARA, true);

// ================= 14 — O QUE SOBROU =================
export const LENTE_DE_B = { deitado: 32, emPe: 40 };
/** de lado: A fica fora do campo nas duas telas */
const RUMO_DE_B = girar(PARA_A.clone().negate(), ESQUERDA, 100);
const B_DE = diante(RUMO_DE_B, raiosPara(0.3, LENTE_DE_B.deitado));
const B_PARA = diante(RUMO_DE_B, raiosPara(0.43, LENTE_DE_B.deitado));
const PARA_B = RUMO_DE_B.clone().negate();
/** de cabeça para baixo no céu: a Via Láctea passa à direita de B, longe da legenda */
const CIMA_DE_B = CIMA_DA_ECLIPTICA.clone().negate();
const bNoQuadro = (x: number) => enquadrar(B_PARA, LENTE_DE_B.deitado, DEITADO, [PARA_B, x, 42], CIMA_DE_B, UA);
const B_MIRA_DE = bNoQuadro(58);
const B_MIRA_PARA = bNoQuadro(50);
/** pelo lado curto: de +180° a −180° a rampa daria uma volta inteira no céu */
const B_INCLINACAO_PARA =
  B_MIRA_DE.inclinacao + Math.atan2(Math.sin(B_MIRA_PARA.inclinacao - B_MIRA_DE.inclinacao), Math.cos(B_MIRA_PARA.inclinacao - B_MIRA_DE.inclinacao));
const B_EM_PE = enquadrar(B_PARA, LENTE_DE_B.emPe, EM_PE, [PARA_B, 50, 43], CIMA_DE_B, UA);

// ================= 15 (e 03) — O SOL INTEIRO =================
export const LENTE_DO_SOL = { deitado: 40, emPe: 54 };
/** os dois grupos de manchas da data do filme ficam na face (`luzFonte.ts`) */
const RUMO_DO_SOL = noMeridiano(4).applyAxisAngle(CIMA_DA_ECLIPTICA, THREE.MathUtils.degToRad(28));
const SOL_INTEIRO = RUMO_DO_SOL.clone().multiplyScalar(raiosPara(0.36, LENTE_DO_SOL.deitado) * R_SOL);
const PARA_O_SOL = RUMO_DO_SOL.clone().negate();
const SOL_DEITADO = enquadrar(SOL_INTEIRO, LENTE_DO_SOL.deitado, DEITADO, [PARA_O_SOL, 48, 43], CIMA_DA_ECLIPTICA, UA);
const SOL_EM_PE = enquadrar(SOL_INTEIRO, LENTE_DO_SOL.emPe, EM_PE, [PARA_O_SOL, 50, 39], CIMA_DA_ECLIPTICA, UA);

/** os pontos nomeados da cena, em pc */
export const PONTOS_VIDA_SIRIUS: Readonly<Record<string, THREE.Vector3>> = {
  vidaSoA: SO_A, vidaSoAMira: SO_A_DEITADO.mira, vidaSoAMiraEmPe: SO_A_EM_PE.mira,
  vidaParDe: PAR_DE, vidaParPara: PAR_PARA, vidaParMira: PAR_DEITADO.mira, vidaParMiraEmPe: PAR_EM_PE.mira,
  vidaBDe: B_DE, vidaBPara: B_PARA,
  vidaBMiraDe: B_MIRA_DE.mira, vidaBMiraPara: B_MIRA_PARA.mira, vidaBMiraEmPe: B_EM_PE.mira,
  vidaSol: SOL_INTEIRO, vidaSolMira: SOL_DEITADO.mira, vidaSolMiraEmPe: SOL_EM_PE.mira,
};

/** os números nomeados da cena: inclinações em rad, lentes em graus */
export const NUMEROS_VIDA_SIRIUS: Readonly<Record<string, number>> = {
  vidaParInclinacao: PAR_DEITADO.inclinacao, vidaParInclinacaoEmPe: PAR_EM_PE.inclinacao,
  vidaParLente: LENTE_DO_PAR.deitado, vidaParLenteEmPe: LENTE_DO_PAR.emPe,
  vidaBInclinacaoDe: B_MIRA_DE.inclinacao, vidaBInclinacaoPara: B_INCLINACAO_PARA, vidaBInclinacaoEmPe: B_EM_PE.inclinacao,
  vidaBLente: LENTE_DE_B.deitado, vidaBLenteEmPe: LENTE_DE_B.emPe,
  vidaSolInclinacao: SOL_DEITADO.inclinacao, vidaSolInclinacaoEmPe: SOL_EM_PE.inclinacao,
  vidaSolLente: LENTE_DO_SOL.deitado, vidaSolLenteEmPe: LENTE_DO_SOL.emPe,
};
