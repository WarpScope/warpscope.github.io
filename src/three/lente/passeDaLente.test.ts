// Serve: dono — o reflexo da lente de cinema segue uma lei só de brilho, e com "nenhuma" o quadro é o de sempre
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { irradianciaRelativa } from '../../lib/atlas/luz';
import {
  DISCO_ASSUNTO,
  G_DA_LENTE,
  PasseDaLente,
  amplitudeDaLente,
  fracaoDaSujeira,
  lenteComOSolDeRaio,
  raiosComOSolDeRaio,
  SOL_SEM_RAIOS,
  multiplicadorDaForca,
} from './passeDaLente';
import { RAIO_DO_SOL_NA_CENA } from '../escala';

describe('o passe da lente', () => {
  it('a amplitude: assistida constante até 50 UA e (50/d)² além; real = E(d); visibilidade zero apaga', () => {
    const rel = (d: number, p: 'assistida' | 'real', vis = 1) => amplitudeDaLente(d, p, 0, vis) / G_DA_LENTE;
    for (const d of [0.4, 1, 9.5, 30, 50]) expect(rel(d, 'assistida')).toBeCloseTo(1, 12);
    expect(rel(100, 'assistida')).toBeCloseTo(0.25, 12);
    expect(rel(500, 'assistida')).toBeCloseTo(0.01, 12);
    for (const d of [1, 9.5]) expect(rel(d, 'real')).toBeCloseTo(irradianciaRelativa(d), 12);
    expect(amplitudeDaLente(1, 'assistida', 0, 0)).toBe(0);
  });

  it('a força: 100 % é ×1 exato da receita, linear na faixa da barra, presa nas pontas, e lixo é o padrão (45 %)', () => {
    expect(Object.is(multiplicadorDaForca(100), 1)).toBe(true);
    expect(multiplicadorDaForca(45)).toBe(0.45);
    expect(multiplicadorDaForca(10)).toBe(0.1);
    expect(multiplicadorDaForca(150)).toBe(1.5);
    expect(multiplicadorDaForca(200)).toBe(2);
    expect(multiplicadorDaForca(5)).toBe(0.1);
    expect(multiplicadorDaForca(900)).toBe(2);
    for (const ruim of [NaN, Infinity, -Infinity]) expect(multiplicadorDaForca(ruim)).toBe(0.45);
  });

  it('a sujeira: 100 % é ×1 da receita, 0 % desliga as passadas dela, e trocar de estilo não perde a fração', () => {
    expect(Object.is(fracaoDaSujeira(100), 1)).toBe(true);
    expect(fracaoDaSujeira(15)).toBe(0.15);
    expect(fracaoDaSujeira(-5)).toBe(0);
    expect(fracaoDaSujeira(900)).toBe(1);
    for (const ruim of [NaN, Infinity, -Infinity]) expect(fracaoDaSujeira(ruim)).toBe(0.15);
    const passe = new PasseDaLente(new THREE.PerspectiveCamera(50, 16 / 9));
    const u = (passe as unknown as { u: Record<string, { value: unknown }> }).u;
    const cor = () => (u.uSujeiraCor.value as THREE.Vector3).x;
    passe.definirLente('hollywood');
    expect(u.uTemSujeira.value).toBe(true);
    const padrao = cor();
    passe.definirSujeira(100);
    expect(cor()).toBeCloseTo(padrao / 0.15, 12);
    passe.definirSujeira(0);
    expect(u.uTemSujeira.value).toBe(false);
    passe.definirLente('redonda');
    expect(u.uTemSujeira.value).toBe(false);
    passe.definirSujeira(15);
    passe.definirLente('hollywood');
    expect(u.uTemSujeira.value).toBe(true);
    expect(cor()).toBe(padrao);
    passe.dispose();
  });

  it('a força dos fantasmas: padrão 1, escrita no uniforme e lida pelos materiais dos fantasmas e do anel', () => {
    const passe = new PasseDaLente(new THREE.PerspectiveCamera(50, 16 / 9));
    const u = (passe as unknown as { u: Record<string, { value: unknown }> }).u;
    const materiais = (passe as unknown as { materiais: THREE.ShaderMaterial[] }).materiais;
    expect(u.uFantasmas.value).toBe(1);
    passe.definirFantasmas(0.5);
    expect(u.uFantasmas.value).toBe(0.5);
    const leem = materiais.filter((m) => m.fragmentShader.includes('uniform float uFantasmas;'));
    expect(leem.length).toBeGreaterThanOrEqual(2);
    for (const m of leem) expect(m.uniforms.uFantasmas).toBe(u.uFantasmas);
    passe.dispose();
  });

  it('a sujeira é linear na luz: o gatilho de borda já vem em tLuz e não entra de novo no quadro final', () => {
    const passe = new PasseDaLente(new THREE.PerspectiveCamera(50, 16 / 9));
    const final = (passe as unknown as { quadFinal: { material: THREE.ShaderMaterial } }).quadFinal.material;
    expect(final.fragmentShader).toContain('c += min(t * texture(tLuz, vUv).rgb * uSujeiraCor, vec3(1.0e3)) * limpo;');
    expect(final.fragmentShader).not.toContain('uBorda');
    passe.dispose();
  });

  it('o Sol assunto do quadro: lente inteira com o disco pequeno, nenhuma com ele grande, sem degrau no meio', () => {
    const [a, b] = DISCO_ASSUNTO;
    expect(lenteComOSolDeRaio(0.005)).toBe(1); // ~1 UA a 50°: disco de 1 % da altura
    expect(lenteComOSolDeRaio(a / 2)).toBe(1);
    expect(lenteComOSolDeRaio(b / 2)).toBe(0);
    expect(lenteComOSolDeRaio(0.5)).toBe(0);
    let antes = 1;
    for (let k = 0; k <= 40; k++) {
      const v = lenteComOSolDeRaio((a / 2) * (b / a) ** (k / 40));
      expect(v).toBeLessThanOrEqual(antes);
      expect(antes - v).toBeLessThan(0.1);
      antes = v;
    }
  });

  it('os raios do clarão: no Sol somem com ele enorme na tela, sem degrau; em outra estrela, nunca', () => {
    const [a, b] = SOL_SEM_RAIOS;
    let antes = 1;
    for (let k = 0; k <= 40; k++) {
      const v = raiosComOSolDeRaio((a + ((b - a) * k) / 40) / 2);
      expect(antes - v).toBeLessThan(0.1);
      antes = v;
    }
    const cam = new THREE.PerspectiveCamera(58, 16 / 9);
    const passe = new PasseDaLente(cam);
    passe.definirLente('hollywood');
    const forca = (raios: number, fonte: { pos: THREE.Vector3; raioPc: number } | null) => {
      cam.position.set(0, 0, raios * RAIO_DO_SOL_NA_CENA);
      passe.atualizar(1, 'assistida', 0, 1, [1, 1, 1], fonte);
      passe.definirClarao(new THREE.Vector3(), 0.5, new THREE.Vector4());
      return (passe as unknown as { forcaDoClarao: number }).forcaDoClarao;
    };
    expect(forca(3, null)).toBe(0); // a foto que o dono recusou
    expect(forca(6, null)).toBe(0.5);
    expect(forca(3, { pos: new THREE.Vector3(), raioPc: RAIO_DO_SOL_NA_CENA })).toBe(0.5);
    passe.dispose();
  });

  it('com "nenhuma" o passe fica desligado, com a luz cheia', () => {
    const passe = new PasseDaLente(new THREE.PerspectiveCamera(50, 16 / 9));
    passe.definirLente('redonda');
    passe.atualizar(1, 'assistida', 0, 1, [1, 1, 1]);
    expect(passe.enabled).toBe(true);
    passe.definirLente('nenhuma');
    passe.atualizar(1, 'assistida', 0, 1, [1, 1, 1]);
    expect(passe.enabled).toBe(false);
    passe.dispose();
  });
});
