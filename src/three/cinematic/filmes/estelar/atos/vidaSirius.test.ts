// Serve: dono — na cena das duas Sírius, A não sai do lugar quando B aparece, B é a única esfera e cresce até o tamanho pedido, e a pergunta tem cinco segundos parados e sem texto
// A CENA VII DE "A VIDA DAS ESTRELAS" medida pela câmera que o filme usa
// (`JourneyRig`), deitada e em pé: os lugares e tamanhos do roteiro V6.
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';

// journey puxa world/galaxy, que lê window.location.search no topo do módulo
(globalThis as unknown as { window: { location: { search: string } } }).window = {
  location: { search: '' },
};
const { filmeDe } = await import('../../../filme');
const { JourneyRig } = await import('../../../cameraRig');
const { ESTRELAS_DO_FILME } = await import('../estrelas');
const { PONTOS_ENVELHECER, RAIO_DE_SIRIUS_B } = await import('./envelhecer');
const { R_SOL } = await import('../../solar/atos/geometria');

const { journey } = filmeDe('vida');
const A = ESTRELAS_DO_FILME.Sirius;
const B = PONTOS_ENVELHECER.siriusB;
const TELAS = [['deitado', 16 / 9], ['em pé', 390 / 844]] as const;
const inicio = (nome: string) => journey.inicioDoPlano(journey.planos.findIndex((p) => p.nome === nome));

/** a câmera do filme no instante; `lugar` devolve (x, y) em % da imagem, ou null atrás dela */
function camera(t: number, aspecto: number) {
  const cam = new THREE.PerspectiveCamera(50, aspecto);
  new JourneyRig(journey, filmeDe('vida').cima).apply(cam, t, 0);
  cam.updateMatrixWorld();
  const lugar = (p: THREE.Vector3) => {
    const v = p.clone().applyMatrix4(cam.matrixWorldInverse);
    if (v.z >= 0) return null;
    const k = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * -v.z;
    return { x: 50 * (1 + v.x / (k * aspecto)), y: 50 * (1 - v.y / k) };
  };
  /** o diâmetro aparente em % da altura deitado e da largura em pé, como no roteiro */
  const diametro = (p: THREE.Vector3, raio: number) => {
    const meia = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * Math.min(1, aspecto);
    return 100 * Math.tan(Math.asin(raio / cam.position.distanceTo(p))) / meia;
  };
  return { cam, lugar, diametro };
}

describe('qual das duas?', () => {
  it.each(TELAS)('%s: A fica no mesmo ponto no corte, e só no segundo plano B está no quadro', (_, aspecto) => {
    const antes = camera(inicio('vidaAsDuas') - 1e-3, aspecto);
    const depois = camera(inicio('vidaAsDuas'), aspecto);
    const [a0, a1] = [antes.lugar(A)!, depois.lugar(A)!];
    const quer = aspecto > 1 ? { x: 38, y: 42 } : { x: 50, y: 23 };
    for (const a of [a0, a1]) {
      expect(a.x).toBeCloseTo(quer.x, 1);
      expect(a.y).toBeCloseTo(quer.y, 1);
    }
    expect(antes.lugar(B)).toBeNull();
    const b = depois.lugar(B)!;
    expect(b.x).toBeCloseTo(aspecto > 1 ? 62 : 50, 0);
    expect(b.y).toBeCloseTo(aspecto > 1 ? 42 : 59, 0);
  });

  it.each(TELAS)('%s: B cresce até os 24 s da cena e dali a câmera não se mexe até a resposta', (_, aspecto) => {
    const de = camera(inicio('vidaAsDuas'), aspecto);
    const parada = camera(24, aspecto);
    const fim = camera(inicio('vidaSiriusB') - 1e-3, aspecto);
    expect(de.diametro(B, RAIO_DE_SIRIUS_B)).toBeCloseTo(aspecto > 1 ? 21 : 37, -0.5);
    expect(parada.diametro(B, RAIO_DE_SIRIUS_B)).toBeCloseTo(aspecto > 1 ? 27 : 48, -0.5);
    expect(fim.cam.position.distanceTo(parada.cam.position)).toBeLessThan(1e-15);
    expect(fim.cam.quaternion.angleTo(parada.cam.quaternion)).toBeLessThan(1e-6);
  });

  it.each(TELAS)('%s: na resposta A não está no quadro, e o Sol vem inteiro no lugar do roteiro', (_, aspecto) => {
    for (const t of [inicio('vidaSiriusB'), inicio('vidaVezDoSol') - 1e-3]) {
      const c = camera(t, aspecto);
      const a = c.lugar(A);
      expect(!a || Math.abs(a.x - 50) > 60 || Math.abs(a.y - 50) > 60).toBe(true);
      expect(c.lugar(B)!.y).toBeCloseTo(aspecto > 1 ? 42 : 43, 1);
    }
    const sol = camera(inicio('vidaVezDoSol') + 1, aspecto);
    expect(sol.lugar(new THREE.Vector3())!.y).toBeCloseTo(aspecto > 1 ? 43 : 39, 1);
    expect(sol.diametro(new THREE.Vector3(), R_SOL)).toBeCloseTo(aspecto > 1 ? 36 : 56, -0.5);
  });

  it.each(TELAS)('%s: dentro de um plano o céu nunca gira: a câmera vira menos de 4° por segundo', (_, aspecto) => {
    for (const { nome, dur } of journey.planos) {
      const t0 = inicio(nome!);
      for (let s = 0; s + 1 < dur; s++) {
        const [a, b] = [camera(t0 + s, aspecto), camera(t0 + s + 1, aspecto)];
        expect(THREE.MathUtils.radToDeg(a.cam.quaternion.angleTo(b.cam.quaternion)), `${nome} aos ${s} s`).toBeLessThan(4);
      }
    }
  });

  it('a pergunta fica cinco segundos sem legenda, e "Sírius B." entra no corte', () => {
    const falas = journey.planos.flatMap((p, i) => (p.captions ?? []).map((c) => {
      const de = journey.inicioDoPlano(i) + c.at * p.dur;
      return { de, ate: de + c.dur!, texto: c.text };
    }));
    const pergunta = falas.findIndex((f) => f.texto === 'Qual das duas nasceu com mais massa?');
    expect(falas[pergunta + 1].texto).toBe('Sírius B.');
    expect(falas[pergunta + 1].de - falas[pergunta].ate).toBeCloseTo(5, 6);
    expect(falas[pergunta + 1].de).toBeCloseTo(inicio('vidaSiriusB'), 6);
    expect(falas).toHaveLength(14);
  });
});
