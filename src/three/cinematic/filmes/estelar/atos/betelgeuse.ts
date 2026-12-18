// Betelgeuse e a partida para a Nebulosa de Órion.
import * as THREE from 'three';
import { LUGARES_DA_BUSCA } from '../../../../world/lugaresDoCeu';
import { CIMA_DA_ECLIPTICA as CIMA, R_SOL, girar, perpendicular, versor } from '../../solar/atos/geometria';
import { estrelaVisitavelPorNome } from '../../../../../lib/atlas/estrelasVisitaveis';
import { ESTRELAS_DO_FILME } from '../estrelas';

const BETELGEUSE = ESTRELAS_DO_FILME.Betelgeuse;
/** o raio que o app desenha, da ficha da estrela */
export const R_BETELGEUSE = estrelaVisitavelPorNome('Betelgeuse')!.raioRsol.v * R_SOL;
const lugar = LUGARES_DA_BUSCA.find((x) => x.id === 'nebulosa-de-orion')!;
const ORION = new THREE.Vector3(lugar.x, lugar.y, lugar.z);
const FRENTE = perpendicular(ORION.clone().sub(BETELGEUSE), CIMA);
const LADO = new THREE.Vector3().crossVectors(CIMA, FRENTE);
// Neste rumo, a partida para Órion nunca cruza a estrela.
const AFASTADO = girar(FRENTE, LADO, 80).multiplyScalar(4.7 * R_BETELGEUSE).add(BETELGEUSE);

export const PONTOS_BETELGEUSE: Readonly<Record<string, THREE.Vector3>> = {
  betelgeuseAfastada: AFASTADO,
  partidaDeBetelgeuse: AFASTADO.clone().addScaledVector(versor(ORION.clone().sub(AFASTADO)), 6 * R_BETELGEUSE),
};
