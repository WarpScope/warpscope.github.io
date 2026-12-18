// A abertura recua desde o disco de Betelgeuse, com lente fixa.
import * as THREE from 'three';
import { ESTRELAS_DO_FILME } from '../estrelas';
import { PONTOS_BETELGEUSE, R_BETELGEUSE } from './betelgeuse';

const centro = ESTRELAS_DO_FILME.Betelgeuse;
const direcao = PONTOS_BETELGEUSE.betelgeuseAfastada.clone().sub(centro).normalize();

export const PONTOS_PROLOGO: Readonly<Record<string, THREE.Vector3>> = {
  betelgeuseEmQuadro: centro.clone().addScaledVector(direcao, 1.26 * R_BETELGEUSE),
};
