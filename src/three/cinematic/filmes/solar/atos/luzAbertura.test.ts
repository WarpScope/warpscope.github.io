// Serve: dono — "O que a luz toca" abre com a Terra nascendo sobre o horizonte da Lua em tempo real de órbita, com o horizonte parado e nivelado, e o filme solar de hoje não muda
// A ABERTURA do corte novo (`?filme=luz`), no relógio de Journey.at e na
// câmera do JourneyRig (a que a tela mostra, deitada e em pé).
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';

// journey puxa world/galaxy, que lê window.location.search no topo do módulo
(globalThis as unknown as { window: { location: { search: string } } }).window = {
  location: { search: '' },
};
const { CORTE_LUZ, montarFilmeSolar } = await import('../montar');
const { Journey } = await import('../../../journey');
const { JourneyRig } = await import('../../../cameraRig');
const { LUA, R_LUA } = await import('./geometria');
const { DURACAO_DA_ABERTURA, terraSobreOHorizonte } = await import('./luzAbertura');

// a lei da órbita escrita aqui, fora do ato: GM da Lua (km³/s²) e o raio médio dela (km)
const GM_LUA_KM3_S2 = 4902.8;
const R_LUA_KM = 1737.4;

const filme = montarFilmeSolar(CORTE_LUZ.roteiros, CORTE_LUZ);
const journey = new Journey(filme.shots, filme.starts);
const DUR = filme.shots[0].dur;
const vertical = (pos: THREE.Vector3) => pos.clone().sub(LUA).normalize();

describe('a abertura de "O que a luz toca": a Terra nasce sobre a Lua', () => {
  it('é um plano só, de 30 s: o trecho final da órbita', () => {
    expect(filme.shots[0].nome).toBe('luaTerraNasce');
    expect(filme.planosPorAto[0]).toBe(1);
    expect(DUR).toBe(DURACAO_DA_ABERTURA);
    expect(DUR).toBe(30);
  });

  it('a câmera gira em volta da Lua à velocidade orbital verdadeira, a 1% em cada segundo', () => {
    for (let t = 0; t + 1 <= DUR; t++) {
      const a = journey.at(t).pos.sub(LUA);
      // o último segundo acaba no corte: um instante antes dele, ainda neste plano
      const b = journey.at(Math.min(t + 1, DUR - 1e-6)).pos.sub(LUA);
      const omega = Math.sqrt(GM_LUA_KM3_S2 / ((a.length() / R_LUA) * R_LUA_KM) ** 3);
      expect(a.angleTo(b) / omega, `t=${t}`).toBeCloseTo(1, 2);
      expect(Math.abs(b.length() / a.length() - 1)).toBeLessThan(1e-9);
    }
  });

  it('a Terra só sobe: meio nascida no primeiro quadro (o centro no horizonte), até a base 0,15° acima', () => {
    const graus = THREE.MathUtils.radToDeg;
    let antes = -Infinity;
    for (let t = 0; t <= DUR; t += 0.5) {
      const pos = journey.at(Math.min(t, DUR - 1e-6)).pos;
      const { elevacao } = terraSobreOHorizonte(pos, vertical(pos));
      expect(elevacao, `t=${t}`).toBeGreaterThan(antes);
      antes = elevacao;
    }
    const comeco = terraSobreOHorizonte(journey.at(0).pos, vertical(journey.at(0).pos));
    const fim = journey.at(DUR - 1e-9).pos;
    const ultimo = terraSobreOHorizonte(fim, vertical(fim));
    expect(Math.abs(graus(comeco.elevacao))).toBeLessThan(0.2);
    expect(graus(comeco.elevacao + comeco.raio)).toBeGreaterThan(0.7);
    expect(graus(ultimo.elevacao - ultimo.raio)).toBeCloseTo(0.15, 3);
  });

  it('o horizonte fica nivelado e parado no quadro, deitado e em pé', () => {
    for (const aspect of [16 / 9, 390 / 844]) {
      let alturaDoHorizonte: number | null = null;
      for (let t = 0; t <= DUR; t += DUR / 12) {
        const cam = new THREE.PerspectiveCamera(50, aspect);
        new JourneyRig(journey, filme.cima).apply(cam, Math.min(t, DUR - 1e-6), 0);
        cam.updateMatrixWorld();
        const c = vertical(cam.position);
        const direita = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0);
        const cima = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1);
        // nivelado: a vertical local não tem componente para os lados do quadro
        expect(Math.abs(direita.dot(c)), `aspect ${aspect.toFixed(2)} t=${t.toFixed(1)}`).toBeLessThan(1e-4);
        expect(cima.dot(c)).toBeGreaterThan(0);
        // parado: o ângulo da visada abaixo da horizontal local não muda (a mira gira com a câmera)
        const visada = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 2).negate();
        const altura = Math.asin(visada.dot(c));
        alturaDoHorizonte ??= altura;
        expect(Math.abs(altura - alturaDoHorizonte)).toBeLessThan(THREE.MathUtils.degToRad(0.02));
      }
    }
  });

  it('o filme solar de hoje segue com os mesmos 54 planos e a mesma duração', () => {
    const hoje = montarFilmeSolar();
    expect(hoje.shots).toHaveLength(54);
    expect(hoje.planosPorAto).toEqual([3, 16, 7, 14, 13, 1]);
    expect(hoje.duracao).toBeCloseTo(399.93626416125693, 9);
  });
});
