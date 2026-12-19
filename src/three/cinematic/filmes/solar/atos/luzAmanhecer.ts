// O AMANHECER NA TERRA, o ato final de "O que a luz toca": em órbita baixa,
// em tempo real, a câmera sai da noite e vê o Sol nascer no horizonte, no
// céu do relógio `a` (JD_A), parado. Quem faz o Sol nascer é a câmera andar
// na órbita (circular, ω = √(GM/r³), velocidade constante), no plano que
// contém o centro da Terra e o Sol: o Sol sobe reto. A receita é a do
// laboratório (`nascer-d1.06-0-f40`, `capturas/cinema-1812/solar/lab/lab.md` §6).
// Pontos e números nomeados de `roteiros/solar/luz-amanhecer.json`.
import * as THREE from 'three';
import { BODY_AXES, IAU_ORIENTATIONS } from '../../../../../lib/atlas/iauOrientation';
import { JD_A_SOLAR_TDB } from '../pinos';
import { R_TERRA, SOL, TERRA, ate, inclinacaoPara, naSuperficie, perpendicular, rad } from './geometria';

/** GM da Terra, km³/s² */
const GM_TERRA = 398600.4418;
/** o raio da órbita, em raios da Terra: 1,06 = 383 km de altura */
const K_ORBITA = 1.06;
/** quanto dura o plano, em segundos */
export const DURACAO_DO_AMANHECER = 40;
/** a elevação do centro do Sol sobre o horizonte geométrico no começo do plano,
 *  graus: o disco aponta a ~−0,27° (o raio dele), aos ~13 s; Vênus, a 1° do Sol
 *  no céu de JD_A, aponta antes, aos ~5 s */
const SOL_NO_COMECO = -1.1;
/** o lugar no chão por onde passa o plano da órbita (latitude, longitude leste):
 *  o Cairo, com o Nilo e o Levante acesos no escuro à frente da câmera. Em
 *  JD_A (10/1/2026, 15h50 UT) o Cairo acabou de ver o Sol se pôr: a câmera anda
 *  para oeste (órbita retrógrada) e vê o Sol nascer sobre o lado do anoitecer.
 *  No lado da manhã (Nova Zelândia, Pacífico) quase não há luzes */
const CHAO = { lat: 30.0, lonLeste: 31.2 };
/** a mira desce do Sol, em graus (o laboratório desceu 0,2 da lente, 8°;
 *  4,5° põe o ponto do nascer perto do Sol-estrela do último quadro de Plutão) */
const DESCE = 4.5;
/** a lente (graus, vertical), deitado e em pé */
const LENTE = 40;
const LENTE_EM_PE = 40;

/** a velocidade angular da órbita, rad/s */
export const OMEGA_DO_AMANHECER = Math.sqrt(GM_TERRA / (K_ORBITA * BODY_AXES.earth[0]) ** 3);
/** a altura da órbita sobre o chão, km */
export const ALTURA_DO_AMANHECER_KM = (K_ORBITA - 1) * BODY_AXES.earth[0];
/** a elevação do Sol no fim do plano, graus */
export const SOL_NO_FIM = SOL_NO_COMECO + THREE.MathUtils.radToDeg(OMEGA_DO_AMANHECER) * DURACAO_DO_AMANHECER;

const u = ate(TERRA, SOL);
const w = perpendicular(naSuperficie(IAU_ORIENTATIONS.earth, JD_A_SOLAR_TDB)(CHAO.lat, CHAO.lonLeste), u);
/** o mergulho do horizonte visto da órbita */
const MERGULHO = Math.acos(1 / K_ORBITA);
/** a vertical da câmera com o Sol `graus` acima do horizonte geométrico */
const vertical = (graus: number) => {
  const th = Math.PI / 2 + MERGULHO - rad(graus);
  return u.clone().multiplyScalar(Math.cos(th)).addScaledVector(w, Math.sin(th));
};
const VERTICAL_NO_MEIO = vertical((SOL_NO_COMECO + SOL_NO_FIM) / 2);
const CAMERA_NO_MEIO = TERRA.clone().addScaledVector(VERTICAL_NO_MEIO, K_ORBITA * R_TERRA);
/** a mira, longe (mil raios) numa direção fixa: o rumo do Sol descido DESCE graus */
const MIRA = CAMERA_NO_MEIO.clone().addScaledVector(
  u.clone().multiplyScalar(Math.cos(rad(DESCE))).addScaledVector(w, -Math.sin(rad(DESCE))), 1000 * R_TERRA
);

/** os pontos nomeados do amanhecer, em pc (as direções, versores) */
export const PONTOS_LUZ_AMANHECER: Readonly<Record<string, THREE.Vector3>> = {
  luzAmanhecerDe: vertical(SOL_NO_COMECO),
  luzAmanhecerPara: vertical(SOL_NO_FIM),
  luzAmanhecerMira: MIRA,
};

/** os números nomeados do amanhecer: raio em pc, duração em s, inclinação em rad, lentes em graus */
export const NUMEROS_LUZ_AMANHECER: Readonly<Record<string, number>> = {
  luzAmanhecerRaio: K_ORBITA * R_TERRA,
  luzAmanhecerDuracao: DURACAO_DO_AMANHECER,
  // o horizonte nivelado: a vertical do lugar no alto do quadro (no plano da
  // órbita, ela não gira no quadro enquanto a câmera anda)
  luzAmanhecerInclinacao: inclinacaoPara(CAMERA_NO_MEIO, MIRA, VERTICAL_NO_MEIO),
  luzAmanhecerLente: LENTE,
  luzAmanhecerLenteEmPe: LENTE_EM_PE,
};
