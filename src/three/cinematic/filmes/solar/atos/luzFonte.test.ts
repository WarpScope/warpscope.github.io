// Serve: dono — na fonte de "O que a luz toca" o Sol entra num corte no lugar e no tamanho em que a Terra ficou, e os três planos do Sol ficam nas distâncias que o laboratório aprovou
// A FONTE do corte novo (`?filme=luz`), na câmera do JourneyRig, deitada e em pé.
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';

// journey puxa world/galaxy, que lê window.location.search no topo do módulo
(globalThis as unknown as { window: { location: { search: string } } }).window = {
  location: { search: '' },
};
const { CORTE_LUZ, montarFilmeSolar } = await import('../montar');
const { Journey } = await import('../../../journey');
const { JourneyRig } = await import('../../../cameraRig');
const { R_SOL, R_TERRA, SOL, TERRA } = await import('./geometria');
const { JANELA_DO_QUADRO, discoAparentePx, filtroPeloQuadro } = await import('../../../../estrela');

const filme = montarFilmeSolar(CORTE_LUZ.roteiros, CORTE_LUZ);
const journey = new Journey(filme.shots, filme.starts);
const plano = (nome: string) => {
  const i = filme.shots.findIndex((s) => s.nome === nome);
  return { i, inicio: filme.starts[i], fim: filme.starts[i] + filme.shots[i].dur };
};

/** o centro do disco e o diâmetro dele, em fração da altura do quadro */
function discoNoQuadro(t: number, aspect: number, centro: THREE.Vector3, raio: number) {
  const cam = new THREE.PerspectiveCamera(50, aspect);
  new JourneyRig(journey, filme.cima).apply(cam, t, 0);
  cam.updateMatrixWorld();
  const cima = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1);
  const c = centro.clone().project(cam);
  const borda = centro.clone().addScaledVector(cima, raio).project(cam);
  return { x: (c.x + 1) / 2, y: (1 - c.y) / 2, diametro: borda.y - c.y };
}

describe('a fonte de "O que a luz toca": o Sol', () => {
  it('são três planos do Sol, todos abrindo num corte, no relógio da Terra', () => {
    expect(filme.shots.slice(1, 4).map((s) => s.nome)).toEqual(['solNoLugarDaTerra', 'solMancha', 'solLimbo']);
    // todo plano do filme abre num corte, menos o gelo: ele continua a descida do anel por dentro (a junta: `luzSaturno.test.ts`)
    const semCorte = filme.shots.slice(1).filter((_, i) => !journey.abreNumCorte(i + 1)).map((s) => s.nome);
    expect(semCorte).toEqual(['anelGelo']);
    // a primeira troca de relógio só vem depois da fonte
    expect(filme.trocas[0].t).toBe(plano('jupiterGirando').inicio);
    expect(plano('solLimbo').fim - plano('solNoLugarDaTerra').inicio).toBeCloseTo(42, 6);
  });

  it('o corte casa: o Sol entra no centro e no diâmetro da Terra do último quadro, a 2% do quadro', () => {
    const corte = plano('solNoLugarDaTerra').inicio;
    for (const aspect of [16 / 9, 390 / 844]) {
      const terra = discoNoQuadro(corte - 1e-6, aspect, TERRA, R_TERRA);
      const sol = discoNoQuadro(corte, aspect, SOL, R_SOL);
      expect(Math.abs(sol.x - terra.x), `x, aspect ${aspect.toFixed(2)}`).toBeLessThan(0.02);
      expect(Math.abs(sol.y - terra.y), `y, aspect ${aspect.toFixed(2)}`).toBeLessThan(0.02);
      expect(Math.abs(sol.diametro - terra.diametro), `diâmetro, aspect ${aspect.toFixed(2)}`).toBeLessThan(0.02);
      // e a Terra está mesmo no quadro, abaixo do centro, ≥ 12% da altura deitado
      expect(terra.y).toBeGreaterThan(0.5);
      if (aspect > 1) expect(terra.diametro).toBeGreaterThanOrEqual(0.12);
    }
  });

  it('o Sol do corte sai como disco com manchas, deitado e em pé: nunca cai na rampa do clarão da lei do quadro', () => {
    const { inicio, fim } = plano('solNoLugarDaTerra');
    for (const aspect of [16 / 9, 390 / 844]) {
      for (let t = inicio; t < fim; t += 0.25) {
        const cam = new THREE.PerspectiveCamera(50, aspect);
        new JourneyRig(journey, filme.cima).apply(cam, t, 0);
        const tanHalfFov = Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2);
        const disco = discoAparentePx(R_SOL, cam.position.distanceTo(SOL), 1, tanHalfFov);
        expect(filtroPeloQuadro(disco, 1, JANELA_DO_QUADRO), `aspect ${aspect.toFixed(2)} t=${t.toFixed(2)} disco ${disco.toFixed(3)}`).toBe(0);
      }
    }
  });

  it('em pé, enquanto a primeira legenda do plano da borda está na tela, o limbo do Sol fica no quadro com céu acima dele', () => {
    const { i, inicio } = plano('solLimbo');
    const borda = filme.shots[i].captions![0];
    const t0 = inicio + borda.at * filme.shots[i].dur;
    for (let t = t0; t <= t0 + borda.dur!; t += 0.5) {
      const cam = new THREE.PerspectiveCamera(50, 390 / 844);
      new JourneyRig(journey, filme.cima).apply(cam, t, 0);
      cam.updateMatrixWorld();
      // o ponto do limbo mais perto do centro do quadro: na tangente, no
      // plano da direção de visada e do centro do Sol
      const paraSol = SOL.clone().sub(cam.position);
      const d = paraSol.length();
      paraSol.normalize();
      const frente = cam.getWorldDirection(new THREE.Vector3());
      const lado = frente.addScaledVector(paraSol, -frente.dot(paraSol)).normalize();
      const alfa = Math.asin(R_SOL / d);
      const limbo = cam.position.clone().addScaledVector(
        paraSol.multiplyScalar(Math.cos(alfa)).addScaledVector(lado, Math.sin(alfa)),
        Math.sqrt(d * d - R_SOL * R_SOL)
      ).project(cam);
      expect(Math.abs(limbo.x), `x, t=${t.toFixed(2)}`).toBeLessThan(0.8);
      expect(limbo.y, `y, t=${t.toFixed(2)}`).toBeGreaterThan(0);
      expect(limbo.y, `y, t=${t.toFixed(2)}`).toBeLessThan(0.7);
    }
  });

  it('a câmera fica onde o Sol rende: o disco acaba a 4–5 raios, a mancha a 1,5–2,4 e o limbo a 2', () => {
    const raios = (t: number) => journey.at(t).pos.distanceTo(SOL) / R_SOL;
    const disco = plano('solNoLugarDaTerra');
    const mancha = plano('solMancha');
    const limbo = plano('solLimbo');
    expect(raios(disco.inicio)).toBeGreaterThan(50);
    expect(raios(disco.fim - 1e-6)).toBeCloseTo(4.5, 3);
    for (const t of [mancha.inicio, mancha.fim - 1e-6]) {
      expect(raios(t)).toBeGreaterThanOrEqual(1.5);
      expect(raios(t)).toBeLessThanOrEqual(2.4);
    }
    for (const t of [limbo.inicio, limbo.fim - 1e-6]) expect(raios(t)).toBeCloseTo(2, 0);
  });
});
