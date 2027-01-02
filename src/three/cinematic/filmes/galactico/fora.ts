// "A GALÁXIA QUE NINGUÉM VIU DE FORA" — a Viagem galáctica nova, pelo roteiro
// V3 do Astra (02/01/2027). Por enquanto só a cena da virada (118–172 s do
// roteiro): os pontos medidos, e depois a galáxia que se monta a partir deles.
import * as THREE from 'three';
import { GAL } from '../../../world/baseGalactica';
import { montarApoiosDoRoteiro } from '../../apoiosDoRoteiro';
import { ORIGEM } from '../../enquadramento';
import { montarAtos } from '../montagem';
import virada from '../../roteiros/galactico/fora-virada.json';

/** um ponto da reta que vai do Sol (0) ao centro da galáxia (1) */
const doSolAoCentro = (k: number) => GAL.GC_POS.clone().multiplyScalar(k);

const PONTOS: Readonly<Record<string, THREE.Vector3>> = {
  Sol: ORIGEM,
  centro: GAL.GC_POS,
  // Atrás do Sol e acima do disco: deitado, o Sol cai a 66% da altura e o
  // centro a 34%; em pé, 61% e 38% (as faixas do roteiro, livres da legenda).
  acimaDoSol: doSolAoCentro(0.5).addScaledVector(GAL.DIR_GC, -11700).addScaledVector(GAL.NGP, 14300),
  entreOsDois: doSolAoCentro(0.43),
};

export function montarGalaxiaDeFora() {
  const m = montarAtos([virada], PONTOS, {});
  return {
    shots: m.shots,
    starts: m.starts,
    apoios: montarApoiosDoRoteiro(m.shots, m.starts),
    /** a galáxia é vista de fora desde o primeiro plano que já existe */
    revealT: m.starts[0],
  };
}
