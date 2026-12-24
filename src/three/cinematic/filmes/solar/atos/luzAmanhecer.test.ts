// Serve: dono — em "O que a luz toca", depois de Plutão, a volta à Terra: o Sol nasce visto da órbita baixa, em tempo real
// O ATO FINAL do corte novo (`?filme=luz`): o amanhecer na Terra, na câmera
// do JourneyRig, em pé, e no relógio do filme.
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';

// journey puxa world/galaxy, que lê window.location.search no topo do módulo
(globalThis as unknown as { window: { location: { search: string } } }).window = {
  location: { search: '' },
};
const { CORTE_LUZ, montarFilmeSolar } = await import('../montar');
const { Journey } = await import('../../../journey');
const { JourneyRig } = await import('../../../cameraRig');
const { RELOGIOS_SOLAR } = await import('../pinos');
const { R_TERRA, SOL, TERRA, VENUS } = await import('./geometria');
const { BODY_AXES, IAU_ORIENTATIONS } = await import('../../../../../lib/atlas/iauOrientation');
const { baseCorpoEquatorial } = await import('../../../../../lib/atlas/orientacao');

const filme = montarFilmeSolar(CORTE_LUZ.roteiros, CORTE_LUZ);
const journey = new Journey(filme.shots, filme.starts);
const plano = (nome: string) => {
  const i = filme.shots.findIndex((s) => s.nome === nome);
  return { i, inicio: filme.starts[i], fim: filme.starts[i] + filme.shots[i].dur };
};

describe('o ato final de "O que a luz toca": o amanhecer na Terra', () => {
  it('fecha o filme, em corte logo depois de Plutão, no relógio da Terra (degrau no corte), com a data parada', () => {
    const p = plano('terraAmanhecer');
    expect(filme.shots[p.i - 1].nome).toBe('plutaoSolEstrela');
    expect(p.i).toBe(filme.shots.length - 1);
    expect(journey.abreNumCorte(p.i)).toBe(true);
    expect(filme.trocas.find((x) => x.para === 'a')).toEqual({ t: p.inicio, duracao: 0, de: 'escuro', para: 'a' });
    expect(filme.jdDoFilme(p.inicio)).toBe(RELOGIOS_SOLAR.a);
    expect(filme.jdDoFilme(p.fim - 1e-6)).toBe(RELOGIOS_SOLAR.a);
  });

  it('a câmera anda numa órbita circular de verdade a 380 km, em velocidade constante', () => {
    const { inicio, fim } = plano('terraAmanhecer');
    const km = BODY_AXES.earth[0] / R_TERRA;
    const omega = Math.sqrt(398600.4418 / (BODY_AXES.earth[0] + 380) ** 3);
    const r = (t: number) => journey.at(t).pos.clone().sub(TERRA);
    const de = r(inicio);
    for (let k = 0.25; k <= 1; k += 0.25) {
      const t = inicio + k * (fim - inicio);
      expect(Math.abs(r(t).length() * km - BODY_AXES.earth[0] - 380), `altura, k=${k}`).toBeLessThan(20);
      expect(Math.abs(r(t).angleTo(de) / (t - inicio) / omega - 1), `ω, k=${k}`).toBeLessThan(0.05);
    }
  });

  it('em pé, enquanto a legenda do nascer está na tela, o Sol fica no quadro, acima da faixa da legenda', () => {
    const { i, inicio } = plano('terraAmanhecer');
    const nasce = filme.shots[i].captions!.find((c) => c.text.includes('saiu do Sol'))!;
    const t0 = inicio + nasce.at * filme.shots[i].dur;
    for (let t = t0; t <= t0 + nasce.dur!; t += 0.5) {
      const cam = new THREE.PerspectiveCamera(50, 390 / 844, 1e-12, 1);
      new JourneyRig(journey, filme.cima).apply(cam, t, 0);
      cam.updateMatrixWorld();
      const sol = SOL.clone().project(cam);
      expect(sol.z, `t=${t.toFixed(2)}`).toBeLessThan(1);
      expect(Math.abs(sol.x), `x, t=${t.toFixed(2)}`).toBeLessThan(0.8);
      expect(sol.y, `y, t=${t.toFixed(2)}`).toBeGreaterThan(-0.4);
      expect(sol.y, `y, t=${t.toFixed(2)}`).toBeLessThan(0.8);
    }
  });

  it('enquanto a legenda de Vênus está na tela, Vênus está acima do horizonte e à esquerda do Sol, deitado e em pé', () => {
    const { i, inicio } = plano('terraAmanhecer');
    const legenda = filme.shots[i].captions!.find((c) => c.text.includes('Vênus'))!;
    const t0 = inicio + legenda.at * filme.shots[i].dur;
    // a Terra é achatada: esticar o eixo do polo faz dela a esfera de raio R_TERRA
    const polo = new THREE.Vector3(...baseCorpoEquatorial(IAU_ORIENTATIONS.earth, RELOGIOS_SOLAR.a).polo);
    const [equador, , polar] = BODY_AXES.earth;
    const naEsfera = (v: THREE.Vector3) => v.addScaledVector(polo, v.dot(polo) * (equador / polar - 1));
    for (const aspect of [16 / 9, 390 / 844]) {
      for (let t = t0; t <= t0 + legenda.dur!; t += 0.5) {
        const cam = new THREE.PerspectiveCamera(50, aspect, 1e-12, 1);
        new JourneyRig(journey, filme.cima).apply(cam, t, 0);
        cam.updateMatrixWorld();
        const paraVenus = naEsfera(VENUS.clone().sub(cam.position));
        const paraTerra = naEsfera(TERRA.clone().sub(cam.position));
        const horizonte = Math.asin(R_TERRA / paraTerra.length());
        expect(paraVenus.angleTo(paraTerra), `horizonte, t=${t.toFixed(2)}`).toBeGreaterThan(horizonte);
        const venus = VENUS.clone().project(cam);
        expect(Math.abs(venus.x), `no quadro, t=${t.toFixed(2)}`).toBeLessThan(0.9);
        expect(venus.x, `à esquerda, aspect ${aspect.toFixed(2)}`).toBeLessThan(SOL.clone().project(cam).x);
      }
    }
  });
});
