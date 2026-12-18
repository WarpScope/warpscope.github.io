// Serve: dono — Betelgeuse abre em quadro cheio, recua com lente fixa e a câmera segue para Órion sem cruzar a fotosfera.
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';

// journey.ts puxa world/galaxy.ts, que lê window.location.search no topo do módulo
(globalThis as unknown as { window: { location: { search: string } } }).window = {
  location: { search: '' },
};
const { montarFilmeEstelar } = await import('../montar');
const { Journey } = await import('../../../journey');
const { ESTRELAS_DO_FILME } = await import('../estrelas');
const { R_BETELGEUSE } = await import('./betelgeuse');
const { UA } = await import('../../solar/atos/geometria');

const filme = montarFilmeEstelar();
const journey = new Journey(filme.shots, filme.starts);
const graus = THREE.MathUtils.radToDeg;
const B = ESTRELAS_DO_FILME.Betelgeuse;
const NOMES = ['betelgeuseAbre', 'viraParaOrion'];

const plano = (nome: string) => {
  const i = filme.shots.findIndex((s) => s.nome === nome);
  return { i, inicio: filme.starts[i], fim: filme.starts[i] + filme.shots[i].dur };
};
/** os instantes de um plano a cada 1/30 s (o último um nada antes do fim) */
const instantes = (nome: string) => {
  const { inicio, fim } = plano(nome);
  return Array.from({ length: Math.round((fim - inicio) * 30) + 1 }, (_, n) => Math.min(inicio + n / 30, fim - 1e-9));
};
const mira = (a: ReturnType<InstanceType<typeof Journey>['at']>) => a.look.clone().sub(a.pos).normalize();

describe('o Ato 1 do filme estelar: Betelgeuse', () => {
  it('abre a 1,26 raios e recua até 4,7 raios, em 10 s, com a lente de 50°', () => {
    const { inicio, fim } = plano(NOMES[0]);
    expect(inicio).toBe(0);
    expect(fim).toBe(10);
    expect(journey.at(inicio).pos.distanceTo(B) / R_BETELGEUSE).toBeCloseTo(1.26, 6);
    expect(journey.at(fim).pos.distanceTo(B) / R_BETELGEUSE).toBeCloseTo(4.7, 6);
    for (const t of instantes(NOMES[0])) {
      const a = journey.at(t);
      expect(a.fov).toBeCloseTo(50, 9);
      expect(graus(mira(a).angleTo(B.clone().sub(a.pos)))).toBeLessThan(1e-5);
    }
  });

  it('em cada junta entre os planos a posição, a mira e a lente continuam', () => {
    for (const nome of [...NOMES.slice(1), 'travessiaAOrion']) {
      const t = plano(nome).inicio;
      const a = journey.at(t - 1e-9);
      const b = journey.at(t);
      expect(a.pos.distanceTo(b.pos), nome).toBeLessThan(1e-7 * Math.max(1, b.pos.distanceTo(B)));
      expect(graus(mira(a).angleTo(mira(b))), nome).toBeLessThan(1e-4);
      expect(Math.abs(a.fov - b.fov), nome).toBeLessThan(1e-6);
    }
  });

  it('a câmera fica fora da fotosfera de Betelgeuse, nem passa perto de outra estrela', () => {
    for (const nome of NOMES) {
      for (const t of instantes(nome)) {
        const { pos } = journey.at(t);
        expect(pos.distanceTo(B) / R_BETELGEUSE, `${nome} ${t}`).toBeGreaterThan(1.25);
        for (const [estrela, p] of Object.entries(ESTRELAS_DO_FILME)) {
          if (estrela !== 'Betelgeuse') expect(pos.distanceTo(p) / UA, `${nome} ${estrela}`).toBeGreaterThan(1000);
        }
      }
    }
  });

  it('a virada para a nebulosa acaba nela, com Betelgeuse fora do caminho da travessia', () => {
    const fim = journey.at(plano('viraParaOrion').fim - 1e-9);
    const O = filme.shots[plano('travessiaAOrion').i].look(0, new THREE.Vector3());
    expect(graus(mira(fim).angleTo(O.clone().sub(fim.pos).normalize()))).toBeLessThan(0.01);
    // Betelgeuse fica atrás da câmera em relação ao rumo da travessia
    expect(B.clone().sub(fim.pos).dot(mira(fim))).toBeLessThan(0);
  });

});
