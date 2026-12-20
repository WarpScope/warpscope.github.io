// Serve: dono — em "O que a luz toca", depois do anel de Saturno, Plutão: a face acesa e o Sol que vira estrela ao lado da borda
// O ATO VI do corte novo (`?filme=luz`): Plutão e o Sol-estrela, na câmera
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
const { SOL, UA } = await import('./geometria');
const { PLUTAO } = await import('./afastamento');
const { DURACAO_DE_PLUTAO } = await import('./luzLonge');

const filme = montarFilmeSolar(CORTE_LUZ.roteiros, CORTE_LUZ);
const journey = new Journey(filme.shots, filme.starts);
const plano = (nome: string) => {
  const i = filme.shots.findIndex((s) => s.nome === nome);
  return { i, inicio: filme.starts[i], fim: filme.starts[i] + filme.shots[i].dur };
};

describe('o ato VI de "O que a luz toca": Plutão e o Sol-estrela', () => {
  it('Plutão entra em corte logo depois do anel de perfil, no relógio do escuro (degrau no corte), com a data parada', () => {
    const p = plano('plutaoSolEstrela');
    expect(filme.shots[p.i - 1].nome).toBe('anelDePerfil');
    expect(filme.planosPorAto[6]).toBe(1);
    expect(journey.abreNumCorte(p.i)).toBe(true);
    expect(filme.shots[p.i].dur).toBe(DURACAO_DE_PLUTAO);
    expect(filme.trocas.find((x) => x.para === 'escuro')).toEqual({ t: p.inicio, duracao: 0, de: 'fora', para: 'escuro' });
    expect(filme.jdDoFilme(p.inicio)).toBe(RELOGIOS_SOLAR.escuro);
    expect(filme.jdDoFilme(p.fim - 1e-6)).toBe(RELOGIOS_SOLAR.escuro);
  });

  it('"quase cinco horas": a luz do Sol a Plutão leva de 4 h 30 a 5 h nos pinos', () => {
    const horas = (PLUTAO.distanceTo(SOL) / UA) * 499.005 / 3600;
    expect(horas).toBeGreaterThan(4.5);
    expect(horas).toBeLessThan(5);
    const legendas = filme.shots[plano('plutaoSolEstrela').i].captions ?? [];
    expect(legendas[0].text).toContain('quase cinco horas');
  });

  it('em pé, enquanto a legenda da estrela está na tela, o Sol fica no quadro, acima da faixa da legenda', () => {
    const { i, inicio } = plano('plutaoSolEstrela');
    const estrela = filme.shots[i].captions!.find((c) => c.text.includes('estrela mais brilhante'))!;
    const t0 = inicio + estrela.at * filme.shots[i].dur;
    for (let t = t0; t <= t0 + estrela.dur!; t += 0.5) {
      const cam = new THREE.PerspectiveCamera(50, 390 / 844, 1e-12, 1);
      new JourneyRig(journey, filme.cima).apply(cam, t, 0);
      cam.updateMatrixWorld();
      const sol = SOL.clone().project(cam);
      expect(sol.z, `t=${t.toFixed(2)}`).toBeLessThan(1);
      expect(Math.abs(sol.x), `x, t=${t.toFixed(2)}`).toBeLessThan(0.8);
      // y de −1 (embaixo) a 1: acima da faixa da legenda (o quinto de baixo) e abaixo do alto
      expect(sol.y, `y, t=${t.toFixed(2)}`).toBeGreaterThan(-0.4);
      expect(sol.y, `y, t=${t.toFixed(2)}`).toBeLessThan(0.8);
    }
  });
});
