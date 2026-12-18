// ATO II DO GALÁCTICO, A TRAVA — o corredor chega ao cinturão olhando à
// frente; a trava fecha a lente nas Três Marias e o passo ao lado desfaz a
// fila. Pontos nomeados de `roteiros/galactico/cinturao.json`.
import type * as THREE from 'three';
import { BELT_AXIS, BELT_BREAK, BELT_VIEW } from './juntas';

export const PONTOS_CINTURAO: Readonly<Record<string, THREE.Vector3>> = {
  mirante: BELT_VIEW,
  // Recuo no meio do passo lateral: arco de revelação, com as mesmas pontas.
  curvaDoDesvio: BELT_VIEW.clone().lerp(BELT_BREAK, 0.5).addScaledVector(BELT_AXIS, -4),
};
