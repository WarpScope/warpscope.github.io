// A CÂMERA QUE ACOMPANHA O CORPO (19/12/2026, o Júpiter de "O que a luz
// toca"): o plano que declara `acompanha` tem a câmera escrita em relação ao
// PINO do corpo; com a data correndo o corpo anda na órbita (o mundo fica
// verdadeiro) e a câmera anda junto, como um observador que viaja com ele.
import type * as THREE from 'three';
import type { FonteDeEfemerides } from '../world/planetas/planetas';
import { centroDoGiganteNaCena } from '../world/corpos/gigante';

/**
 * O QUANTO SOMAR À CÂMERA do roteiro neste quadro, em pc: o centro do corpo
 * na data — pela mesma conta com que o gigante se põe no lugar
 * (`centroDoGiganteNaCena`), com o `jd` e a `fonte` do quadro dos corpos —
 * menos o pino dele. Zero sem `acompanha`, sem pino ou sem fonte (sem
 * efemérides o gigante fica no pino) ou sem posição. Escreve em `out`.
 */
export function desvioDeAcompanhar(
  acompanha: string | undefined,
  pino: THREE.Vector3 | undefined,
  jdTdb: number,
  fonte: FonteDeEfemerides | null,
  out: THREE.Vector3
): THREE.Vector3 {
  if (!acompanha || !pino || !fonte || !centroDoGiganteNaCena(acompanha, jdTdb, fonte, out)) {
    return out.set(0, 0, 0);
  }
  return out.sub(pino);
}
