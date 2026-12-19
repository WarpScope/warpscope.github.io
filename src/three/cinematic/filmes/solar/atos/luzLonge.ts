// LONGE, o ato VI de "O que a luz toca": Plutão, da face acesa ao Sol que
// vira estrela ao lado da borda, em corte, no céu do escuro do filme de
// hoje (relógio `escuro`, JD_E), parado. Pontos e números nomeados de
// `roteiros/solar/luz-longe.json`, calculados dos pinos.
import * as THREE from 'three';
import { PLUTAO } from './afastamento';
import { CIMA_DA_ECLIPTICA, SOL, ate, girar, perpendicular, raioPc } from './geometria';

/** quanto dura o plano, em segundos */
export const DURACAO_DE_PLUTAO = 23;
export const R_PLUTAO = raioPc('pluto');

// ================= PLUTÃO E O SOL-ESTRELA =================
// A câmera anda no plano da eclíptica (`az` 90° do norte dela, em volta da
// reta do Sol: a base do laboratório, `poseCorpo`) num arco de `de` a
// `para` graus de fase enquanto se afasta de `raios[0]` a `raios[1]` raios
// de Plutão. Começa na pose `plutao-f70-d2` do laboratório (o coração e o
// relevo na borda da sombra, mira no centro) e gira para o lado da noite;
// a mira vai do centro de Plutão a um ponto `entre` a borda acesa (0) e o
// Sol (1), visto da câmera no fim — o Sol entra no quadro ao lado do
// crescente, nunca atrás dele. Em pé o quadro gira `giroEmPe` graus: a
// reta Plutão → Sol fica de pé, o Sol no alto, longe da faixa da legenda.
export const PLUTAO_SOL_ESTRELA = {
  de: 70, para: 130, az: 90, raios: [2, 2.4], entre: 0.5, giroEmPe: -90,
};
const SOL_EM_PLUTAO = ate(PLUTAO, SOL);
const NORTE_EM_PLUTAO = perpendicular(CIMA_DA_ECLIPTICA, SOL_EM_PLUTAO);
const LADO_EM_PLUTAO = girar(
  NORTE_EM_PLUTAO, new THREE.Vector3().crossVectors(SOL_EM_PLUTAO, NORTE_EM_PLUTAO), PLUTAO_SOL_ESTRELA.az
);
const naFaseDePlutao = (fase: number) => girar(SOL_EM_PLUTAO, LADO_EM_PLUTAO, fase);
const FIM_EM_PLUTAO = PLUTAO.clone().addScaledVector(
  naFaseDePlutao(PLUTAO_SOL_ESTRELA.para), PLUTAO_SOL_ESTRELA.raios[1] * R_PLUTAO
);
/** o olhar do fim: do centro de Plutão rumo ao Sol, passando a borda pela fração `entre` */
const OLHAR_DO_FIM = (() => {
  const paraPlutao = ate(FIM_EM_PLUTAO, PLUTAO);
  const paraSol = ate(FIM_EM_PLUTAO, SOL);
  const borda = THREE.MathUtils.radToDeg(Math.asin(1 / PLUTAO_SOL_ESTRELA.raios[1]));
  const sol = THREE.MathUtils.radToDeg(paraPlutao.angleTo(paraSol));
  return girar(paraPlutao, perpendicular(paraSol, paraPlutao), borda + PLUTAO_SOL_ESTRELA.entre * (sol - borda));
})();

/** os pontos nomeados do ato VI, em pc */
export const PONTOS_LUZ_LONGE: Readonly<Record<string, THREE.Vector3>> = {
  luzPlutaoDe: naFaseDePlutao(PLUTAO_SOL_ESTRELA.de),
  luzPlutaoPara: naFaseDePlutao(PLUTAO_SOL_ESTRELA.para),
  /** a mira do fim, longe (mil raios) na direção do olhar: o olhar não sente o andar da câmera */
  luzPlutaoMiraPara: FIM_EM_PLUTAO.clone().addScaledVector(OLHAR_DO_FIM, 1000 * R_PLUTAO),
};

/** os números nomeados do ato VI: raios em pc, a inclinação em radianos */
export const NUMEROS_LUZ_LONGE: Readonly<Record<string, number>> = {
  luzPlutaoRaioDe: PLUTAO_SOL_ESTRELA.raios[0] * R_PLUTAO,
  luzPlutaoRaioPara: PLUTAO_SOL_ESTRELA.raios[1] * R_PLUTAO,
  luzPlutaoInclinacaoEmPe: THREE.MathUtils.degToRad(PLUTAO_SOL_ESTRELA.giroEmPe),
};
