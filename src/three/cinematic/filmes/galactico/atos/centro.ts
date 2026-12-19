// ATO DO CENTRO DO GALÁCTICO — a chegada a Sagittarius A*, a descida até as
// estrelas S, 16 anos delas em 16 s e a saída em órbita que entrega ao
// estilingue. Números nomeados de `roteiros/galactico/centro.json`; os
// azimutes são os de `gal(R, az°, z)` (0° = rumo ao Sol, no plano do disco).
//
// O GIRO: a descida, o arco e o rasante viram TODOS no mesmo sentido
// (azimute crescendo): 30° → 38° na chegada, 38° → 90° na descida, 90° → 98°
// no arco e 98° → 190° (a saída de sempre) no rasante.
import * as THREE from 'three';

// A chegada: a órbita de 120 pc a 1,5 pc do centro, no ponto em que o
// rasante de antes começava. Arco de 1,5 pc do centro (≈30 RS na escala
// artística — a distância dos presets da demo: é a proximidade, não o
// tamanho, que faz o disco encher o quadro).
const BH_ARC_IN = 38; // graus
export const BH_R = 1.5;
const BH_H_IN = -0.3;
// A saída do rasante — o ponto em que o estilingue começa, sem mudança:
// 190° a 1,5 pc, +0,55 pc acima do disco (o disco gira de quase-de-perfil
// para levemente de cima: o anel de Einstein varre).
export const BH_ARC_OUT = 190;
export const BH_H_OUT = 0.55;

// O MIRANTE DAS ESTRELAS S: a 0,02 pc do centro, erguido 6° ao norte
// galáctico, lente de 69°. Ali as estrelas S cercam a sombra; mais longe a
// sombra as esconde. O azimute é 90°, de lado para o rumo do Sol: do lado
// do Sol (0°) as nuvens de gás do lado oposto da galáxia (300–450 pc do
// centro, azimute ~165–195°) ficavam logo atrás do buraco, e a lente
// gravitacional as enrolava em anéis rosa e azuis sobre as estrelas; a 90°
// elas ficam fora do quadro.
const D_MIRANTE = 0.02;
const ELEVACAO_DO_MIRANTE = THREE.MathUtils.degToRad(6);
const AZ_MIRANTE = 90;
/** o arco lento no mirante, em graus (0 = câmera parada) */
const GIRO_DO_ARCO = 8;
/** o relógio das estrelas S: um ano de céu por segundo de filme */
const UM_ANO_POR_SEGUNDO = 365.25;

// A `helice` interpola raio e altura e só depois normaliza: as duas pontas
// da direção vão na MESMA grandeza, senão a elevação muda toda no fim.
/** a direção do mirante na grandeza de uma ponta (r, h) */
const comoMirante = (r: number, h: number) => {
  const d = Math.hypot(r, h);
  return [d * Math.cos(ELEVACAO_DO_MIRANTE), d * Math.sin(ELEVACAO_DO_MIRANTE)] as const;
};
const [R_DESCIDA, H_DESCIDA] = comoMirante(BH_R, BH_H_IN);
const [R_RASANTE, H_RASANTE] = comoMirante(BH_R, BH_H_OUT);

export const NUMEROS_CENTRO: Readonly<Record<string, number>> = {
  raioRasante: BH_R, anguloEntradaRasante: BH_ARC_IN, alturaEntradaRasante: BH_H_IN,
  distanciaEntradaRasante: Math.hypot(BH_R, BH_H_IN),
  raioDescidaNoMirante: R_DESCIDA, alturaDescidaNoMirante: H_DESCIDA,
  distanciaDoMirante: D_MIRANTE, anguloDoMirante: AZ_MIRANTE,
  raioDoMirante: D_MIRANTE * Math.cos(ELEVACAO_DO_MIRANTE),
  alturaDoMirante: D_MIRANTE * Math.sin(ELEVACAO_DO_MIRANTE),
  anguloFimDoArco: AZ_MIRANTE + GIRO_DO_ARCO,
  umAnoPorSegundo: UM_ANO_POR_SEGUNDO,
  raioRasanteNoMirante: R_RASANTE, alturaRasanteNoMirante: H_RASANTE,
  raioSaidaRasante: BH_R, alturaSaidaRasante: BH_H_OUT,
  distanciaSaidaRasante: Math.hypot(BH_R, BH_H_OUT),
  // 190° alcançados girando no mesmo sentido da descida e do arco (+92°)
  anguloSaidaRasanteNoGiro: BH_ARC_OUT,
};
