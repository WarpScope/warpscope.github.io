// Serve: dono — no plano de Júpiter com a data correndo, a câmera viaja junto com o planeta e ele fica parado no quadro
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { desvioDeAcompanhar } from './acompanhar';
import { centroDoGiganteNaCena } from '../world/corpos/gigante';

// uma fonte falsa em que Júpiter anda 0,01 UA por dia em x
const fonte = { posicaoHeliocentrica: (_id: string, jd: number) => ({ x: 5 + 0.01 * (jd - 100), y: 1, z: 0.1 }) };
const PINO = new THREE.Vector3();
centroDoGiganteNaCena('jupiter', 100, fonte, PINO);
// a câmera do roteiro, parada, escrita em relação ao pino
const ROTEIRO = PINO.clone().add(new THREE.Vector3(1e-6, 2e-6, -1e-6));

describe('a câmera que acompanha um corpo (desvioDeAcompanhar)', () => {
  it('com o corpo andando, a câmera fica no mesmo lugar em relação a ele do começo ao fim do plano', () => {
    const relativa = ROTEIRO.clone().sub(PINO);
    for (const jd of [100, 100.3, 101, 104]) {
      const camera = ROTEIRO.clone().add(desvioDeAcompanhar('jupiter', PINO, jd, fonte, new THREE.Vector3()));
      const agora = new THREE.Vector3();
      expect(centroDoGiganteNaCena('jupiter', jd, fonte, agora)).not.toBeNull();
      expect(camera.clone().sub(agora).distanceTo(relativa)).toBeLessThan(1e-12 * relativa.length() + 1e-18);
    }
    // e o corpo andou mesmo: em 4 dias, 0,04 UA
    const fim = new THREE.Vector3();
    centroDoGiganteNaCena('jupiter', 104, fonte, fim);
    expect(fim.distanceTo(PINO)).toBeGreaterThan(1e-7);
  });

  it('sem fonte (o gigante fica no pino), sem pino ou plano sem `acompanha`, a câmera é a do roteiro', () => {
    const zero = new THREE.Vector3();
    expect(desvioDeAcompanhar('jupiter', PINO, 104, null, new THREE.Vector3(1, 1, 1))).toEqual(zero);
    expect(desvioDeAcompanhar('jupiter', undefined, 104, fonte, new THREE.Vector3(1, 1, 1))).toEqual(zero);
    expect(desvioDeAcompanhar(undefined, PINO, 104, fonte, new THREE.Vector3(1, 1, 1))).toEqual(zero);
  });
});
