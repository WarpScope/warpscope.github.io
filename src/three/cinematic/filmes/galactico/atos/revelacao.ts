// ATO IV DO GALÁCTICO, A REVELAÇÃO — a fuga, a subida, os quadros de
// medição de perfil e de frente, a travessia e a deriva até "você está
// aqui", e o recuo às vizinhas (as Nuvens e Andrômeda). Pontos e números
// nomeados de `roteiros/galactico/revelacao.json`.
import * as THREE from 'three';
import { GAL, EZ } from '../../../../world/baseGalactica';
import { CENTRO_PNM, GNM, M31 } from '../../../../world/geometriaDasVizinhas';
import { gal, galPoint } from './juntas';
import { BH_ARC_OUT, BH_H_OUT, BH_R } from './centro';

// ---- Quadros de MEDIÇÃO (não alterar sem atualizar scripts/visual/
// rodada.mjs e docs/reference/VISUAL_TARGETS.md). As posições vêm da
// rodada 16 (linha de nós do warp, z=500 pc) e são a razão de os gates
// serem comparáveis entre rodadas. ?pos= não reproduz o rig (up/roll);
// só keyframe reproduz.
const GATE_LOOK = new THREE.Vector3(-442, -7117, -3946);
const GATE_EDGE_POS = new THREE.Vector3(-597, 14597, 6287);
const GATE_EDGE_FOV = 58;
const GATE_FACE_POS = new THREE.Vector3(-25573, -13060, 15832);
const GATE_FACE_FOV = 57;
// O rig ANTIGO inclinava a câmera nas curvas, e as capturas oficiais
// das rodadas 16–25 saíram com esse roll (medido reproduzindo o rig
// antigo frame a frame, congelado até convergência: 0,041510 rad no
// perfil; 0,060000 — o clamp — no face-on). Os holds reproduzem o
// valor exato para as fotos continuarem bit-comparáveis; o tremor do
// rig antigo nesses instantes era ≤2e-4 rad (sub-pixel) e foi omitido.
const GATE_EDGE_ROLL = 0.04151;
const GATE_FACE_ROLL = 0.06;
/** EM PÉ (19/12/2026), da travessia ao recuo: a lente mais aberta que o
 *  grampo do rig (75°) deixa. O disco de frente pedia ~100° para caber na
 *  largura de um telefone em pé; com 75° ele ainda passa das bordas, mas
 *  bem menos que com os 57° do quadro deitado. */
const FACE_FOV_EM_PE = 75;

// Ato IV — a fuga olhando o monstro encolher (acento traseiro curto),
// a subida com o disco se construindo de dentro para fora, pouso no
// quadro de perfil, travessia em arco com a galáxia sempre no centro,
// pouso no face-on, deriva final. A CURVA é uma só (o estilingue de
// sempre); a fuga e a subida a dividem em dois olhares.
// C1 no azimute da rasante (190°): o de 60° atravessava o centro e a
// mira do adeus girava 650 °/s — Sagittarius A* saía do quadro.
const SLING_C1 = gal(900, 190, 260);
const SLING_C2 = gal(4200, 85, 2600);
const BH_EXIT = galPoint(
  BH_R, THREE.MathUtils.degToRad(BH_ARC_OUT), BH_H_OUT, new THREE.Vector3()
);
/** fração da curva do estilingue que pertence à FUGA (olhar para trás) */
const FUGA_ATE = 0.22;
const TRAV_C1 = new THREE.Vector3(-12000, 16800, 14000);
const TRAV_C2 = new THREE.Vector3(-26800, 2600, 22000);
const DERIVA_C1 = new THREE.Vector3(-21000, -11500, 21500);
const DERIVA_C2 = new THREE.Vector3(-14800, -9200, 26800);
// o gesto final aponta para a MENOR coisa do quadro: a mira desliza do
// centro galáctico para perto do Sol — o marcador deriva até o terço
const FINAL_LOOK = new THREE.Vector3(-155, -2491, -1381); // GC→Sol a 65%

// AS VIZINHAS (18/12/2026): depois de "você está aqui", o recuo que mostra as
// Nuvens de Magalhães e, num corte, o mirante do lado oposto a Andrômeda. As
// poses são as do laboratório (`capturas/cinema-1812/reescrita/fora/lab-fora.md`):
// `B-pe-R65-nuvensAcima` e `C2-opostoM31-R60-40`, recalculadas aqui pela
// mesma regra a partir dos centros das vizinhas. Entre as duas não há
// movimento contínuo: as Nuvens e M31 ficam em lados quase opostos da
// Galáxia, e "Nuvens no alto" → "M31 no alto" pedia ~160° de giro do quadro.
const GC = GAL.GC_POS;
/** o recuo: na reta centro → portão da face, a 65 kpc do centro */
const R_NUVENS = 65_000;
const NUVENS_POS = GC.clone().addScaledVector(GATE_FACE_POS.clone().sub(GC).normalize(), R_NUVENS);
/** a mira desliza 25% do centro rumo ao meio das duas Nuvens */
const NUVENS_LOOK = GC.clone().lerp(GNM.centro.clone().add(CENTRO_PNM).multiplyScalar(0.5), 0.25);
const NUVENS_FOV = 57;
/** Nuvens ACIMA do disco: serve à tela deitada e à em pé (medido no lab) */
const NUVENS_ROLL = -1.46;
// O lado oposto a M31: 60 kpc além do centro na reta M31 → centro, deslocado
// de lado (12/45 de d) e ao norte galáctico (8/45 de d) para M31 sair de trás
// do bojo — a regra `opostoM31` do laboratório (`ferramentas/geo.mjs`).
const D_ANDROMEDA = 60_000;
const U_M31 = M31.centro.clone().sub(GC).normalize();
const ANDROMEDA_POS = GC.clone()
  .addScaledVector(U_M31, -D_ANDROMEDA)
  .addScaledVector(U_M31.clone().cross(EZ).normalize(), (12 * D_ANDROMEDA) / 45)
  .addScaledVector(EZ, (8 * D_ANDROMEDA) / 45);
/** a lente aberta de 40 para 46 baixa M31 com o mesmo enquadramento */
const ANDROMEDA_FOV = 46;
/** em pé, 46° deixava M31 fora da borda esquerda no corte: com 66° ela e o
 *  nome nascem no quadro, a ~0,8 da meia-largura (deitado nada muda) */
const ANDROMEDA_FOV_EM_PE = 66;
/** M31 a um quarto da altura a partir do alto: em pé, o nome dela fica
 *  abaixo da leitura "LENTE · SOL…" que mora em ~0,15 da altura */
const M31_NO_ALTO = 0.25;
// A mira de C2 (`miraC2`, `ferramentas/C.mjs`): no plano câmera–centro–M31,
// girada do centro rumo a M31 até M31 cair a `M31_NO_ALTO` da altura; o
// disco fica embaixo. O alto da tela é a direção de M31 sem a componente da
// visada: M31 e o centro ficam na vertical do meio do quadro.
const paraCentro = GC.clone().sub(ANDROMEDA_POS).normalize();
const paraM31 = M31.centro.clone().sub(ANDROMEDA_POS).normalize();
const VISADA_M31 = (() => {
  const entre = Math.acos(paraCentro.dot(paraM31));
  const t = Math.tan(THREE.MathUtils.degToRad(ANDROMEDA_FOV / 2));
  const giro = Math.max(0, entre - Math.atan((1 - 2 * M31_NO_ALTO) * t));
  const lado = paraM31.clone().addScaledVector(paraCentro, -Math.cos(entre)).normalize();
  return paraCentro.clone().multiplyScalar(Math.cos(giro)).addScaledVector(lado, Math.sin(giro));
})();
const CIMA_M31 = paraM31.clone().addScaledVector(VISADA_M31, -paraM31.dot(VISADA_M31)).normalize();
// O EIXO DO ÂNGULO: a reta pelo centro na direção do alto da tela. A mira é
// o ponto em que a visada a cruza — fixa no eixo, ela não se move quando a
// câmera gira em volta dele, e o quadro inteiro gira junto, rígido.
const ANDROMEDA_LOOK = ANDROMEDA_POS.clone().addScaledVector(VISADA_M31, GC.clone().sub(ANDROMEDA_POS).dot(VISADA_M31));
/** o roll que põe `cima` no alto da tela quando o rig mira `mira` com o polo
 *  galáctico como "cima" do lookAt (`cimaDoFilme` fora da faixa da face) */
const rollPara = (pos: THREE.Vector3, mira: THREE.Vector3, cima: THREE.Vector3) => {
  const z = pos.clone().sub(mira).normalize();
  const y = EZ.clone().addScaledVector(z, -EZ.dot(z)).normalize();
  return Math.atan2(z.dot(y.clone().cross(cima)), y.dot(cima));
};
const ANDROMEDA_ROLL = rollPara(ANDROMEDA_POS, ANDROMEDA_LOOK, CIMA_M31);
// O ÂNGULO DE ANDRÔMEDA: o plano abre num corte com a câmera girada de
// `ANGULO_DE_ENTRADA` em volta do eixo e anda até o mirante. O centro fica
// parado na tela e, pela paralaxe, M31 desliza na horizontal até o meio.
// −14,5°: M31 vem da ESQUERDA, e o nome, que prefere o lado direito, não
// troca de lado no caminho; deitada, M31 já está no 1º quadro (0,34 da
// largura); em pé também, pela lente `ANDROMEDA_FOV_EM_PE`
// (`ato/v3/ferramentas/angulo-contas-v3.ts`).
const ANGULO_DE_ENTRADA = THREE.MathUtils.degToRad(-14.5);
const CENTRO_DO_ANGULO = GC.clone().addScaledVector(CIMA_M31, ANDROMEDA_POS.clone().sub(GC).dot(CIMA_M31));
const RAIO_DO_ANGULO = ANDROMEDA_POS.distanceTo(CENTRO_DO_ANGULO);
const ENTRADA_DO_ANGULO = ANDROMEDA_POS.clone().sub(GC).applyAxisAngle(CIMA_M31, ANGULO_DE_ENTRADA).add(GC);
const ROLL_DE_ENTRADA = rollPara(ENTRADA_DO_ANGULO, ANDROMEDA_LOOK, CIMA_M31);

export const PONTOS_REVELACAO: Readonly<Record<string, THREE.Vector3>> = {
  saidaDoRasante: BH_EXIT,
  controleEstilingue1: SLING_C1, controleEstilingue2: SLING_C2,
  portaoPerfil: GATE_EDGE_POS, miraDoPortao: GATE_LOOK,
  portaoFace: GATE_FACE_POS,
  controleTravessia1: TRAV_C1, controleTravessia2: TRAV_C2,
  controleDeriva1: DERIVA_C1, controleDeriva2: DERIVA_C2,
  miraDaDeriva: FINAL_LOOK,
  miranteDasNuvens: NUVENS_POS, miraDasNuvens: NUVENS_LOOK,
  centroDoAngulo: CENTRO_DO_ANGULO,
  direcaoDeEntradaDoAngulo: ENTRADA_DO_ANGULO.clone().sub(CENTRO_DO_ANGULO).normalize(),
  direcaoDoMirante: ANDROMEDA_POS.clone().sub(CENTRO_DO_ANGULO).normalize(),
  miranteDeAndromeda: ANDROMEDA_POS, miraDeAndromeda: ANDROMEDA_LOOK,
};

export const NUMEROS_REVELACAO: Readonly<Record<string, number>> = {
  fimDaFuga: FUGA_ATE,
  lentePerfil: GATE_EDGE_FOV, lenteFace: GATE_FACE_FOV,
  inclinacaoPerfil: GATE_EDGE_ROLL, inclinacaoFace: GATE_FACE_ROLL,
  lenteDasNuvens: NUVENS_FOV, lenteDeAndromeda: ANDROMEDA_FOV,
  lenteFaceEmPe: FACE_FOV_EM_PE, lenteDeAndromedaEmPe: ANDROMEDA_FOV_EM_PE,
  inclinacaoDasNuvens: NUVENS_ROLL, inclinacaoDeAndromeda: ANDROMEDA_ROLL,
  raioDoAngulo: RAIO_DO_ANGULO, inclinacaoDeEntradaDoAngulo: ROLL_DE_ENTRADA,
};
