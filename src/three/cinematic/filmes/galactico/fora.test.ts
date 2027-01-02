// Serve: dono — na cena da virada o Sol não sai do lugar, a tela mostra só o que foi medido até a galáxia acender, e no fim ela é a de sempre
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';

// journey puxa world/galaxy, que lê window.location.search no topo do módulo
(globalThis as unknown as { window: { location: { search: string } } }).window = {
  location: { search: '' },
};
const { filmeDe } = await import('../../filme');
const { JourneyRig } = await import('../../cameraRig');
const { marcasNaTela, pesosDaAmostra } = await import('../../amostra');
const { GAL } = await import('../../../world/baseGalactica');

const { journey } = filmeDe('fora');
const TELAS = [['deitado', 16 / 9, 66, 34], ['em pé', 390 / 844, 61, 38]] as const;

/** o que o director calcula a cada quadro, no instante `t` do filme */
function quadro(t: number, aspecto: number) {
  const camera = new THREE.PerspectiveCamera(50, aspecto);
  new JourneyRig(journey).apply(camera, t, 0);
  camera.updateMatrixWorld();
  camera.updateProjectionMatrix();
  const { i, k } = journey.shotAt(t);
  const plano = journey.planos[i];
  const pesos = pesosDaAmostra(plano.amostra, k * plano.dur);
  const marcas = marcasNaTela(plano, k * plano.dur, camera, { pontos: [GAL.GC_POS], alfa: pesos.radio });
  return { camera, pesos, marcas, sol: marcas.find((m) => m.anel === 'sol') };
}

describe('a cena da virada', () => {
  it.each(TELAS)('%s: o Sol marcado não se mexe e o centro acende acima dele', (_, aspecto, ySol, yCentro) => {
    for (const t of [0, 3.5, 17.99, 18, 30, 41, 44, 53.9]) {
      const { sol, camera } = quadro(t, aspecto);
      expect(sol!.alfa, `${t} s`).toBe(1);
      expect(100 * sol!.x).toBeCloseTo(50, 1);
      expect(Math.abs(100 * sol!.y - ySol), `${t} s`).toBeLessThan(1);
      const centro = GAL.GC_POS.clone().project(camera);
      expect(Math.abs(50 * (1 - centro.y) - yCentro), `${t} s`).toBeLessThan(1);
    }
  });

  it('só o medido até 40 s, a galáxia inteira em 44 s, e os contornos do rádio só entre as duas', () => {
    for (const t of [0, 10, 18, 27, 40]) expect(quadro(t, 1.8).pesos, `${t} s`).toMatchObject({ modelo: 0, ganho: 30 });
    for (const t of [44, 53.9]) expect(quadro(t, 1.8).pesos, `${t} s`).toEqual({ modelo: 1, radio: 0, ganho: 1 });
    expect(quadro(27.9, 1.8).pesos.radio).toBe(0);
    expect(quadro(35, 1.8).pesos.radio).toBe(1);
  });

  it('o plano que não pede amostra recebe a galáxia de sempre', () => {
    for (const p of filmeDe('galactico').journey.planos) expect(pesosDaAmostra(p.amostra, 1)).toEqual({ modelo: 1, radio: 0, ganho: 1 });
  });
});
