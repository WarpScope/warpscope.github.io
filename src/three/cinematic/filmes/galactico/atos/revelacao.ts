// ATO IV DO GALÁCTICO, A REVELAÇÃO — a fuga, a subida, os quadros de
// medição de perfil e de frente, a travessia e a deriva até "você está
// aqui". Pontos e números nomeados de `roteiros/galactico/revelacao.json`.
import * as THREE from 'three';
import { gal, galPoint } from './juntas';
import { BH_ARC_OUT, BH_H_OUT, BH_R } from './mergulho';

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

export const PONTOS_REVELACAO: Readonly<Record<string, THREE.Vector3>> = {
  saidaDoRasante: BH_EXIT,
  controleEstilingue1: SLING_C1, controleEstilingue2: SLING_C2,
  portaoPerfil: GATE_EDGE_POS, miraDoPortao: GATE_LOOK,
  portaoFace: GATE_FACE_POS,
  controleTravessia1: TRAV_C1, controleTravessia2: TRAV_C2,
  controleDeriva1: DERIVA_C1, controleDeriva2: DERIVA_C2,
  miraDaDeriva: FINAL_LOOK,
};

export const NUMEROS_REVELACAO: Readonly<Record<string, number>> = {
  fimDaFuga: FUGA_ATE,
  lentePerfil: GATE_EDGE_FOV, lenteFace: GATE_FACE_FOV,
  inclinacaoPerfil: GATE_EDGE_ROLL, inclinacaoFace: GATE_FACE_ROLL,
};
