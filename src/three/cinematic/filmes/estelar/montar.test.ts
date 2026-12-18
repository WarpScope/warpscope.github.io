// Serve: dono — o terceiro filme monta pelo roteiro: o prólogo escrito, os assuntos que o app sabe nomear e o relógio que anda dentro de um plano
import { describe, expect, it } from 'vitest';

// mesmo stub dos vizinhos: journey.ts puxa world/galaxy.ts, que lê
// window.location.search no topo do módulo
(globalThis as unknown as { window: { location: { search: string } } }).window = {
  location: { search: '' },
};
const { JD_DO_FILME_ESTELAR_TDB, montarFilmeEstelar } = await import('./montar');
const { auditarRoteiro } = await import('../../journey');
const { posicaoDoExoplanetaNaCena } = await import('../../../world/exoplanetas');
const { ESTRELAS_DO_FILME } = await import('./estrelas');
const prologo = (await import('../../roteiros/estelar/prologo.json')).default;

/** um plano mínimo de prova, depois do prólogo */
const plano = (extra: Record<string, unknown>) => ({
  planos: [{
    camera: {
      duracao: 10,
      movimento: { tipo: 'fixo', ponto: [0, 0, 1] },
      mira: { tipo: 'fixo', ponto: 'TRAPPIST-1' },
      lente: [40, 40],
    },
    ...extra,
  }],
});

describe('o filme estelar (E0)', () => {
  it('o prólogo abre diante de Betelgeuse, sem legenda e com uma lente fixa de 50°', () => {
    const m = montarFilmeEstelar();
    expect(m.planosPorAto[0]).toBe(1);
    expect(m.shots[0].nome).toBe('betelgeuseAbre');
    expect(m.starts[1]).toBe(10);
    expect(m.shots[0].captions).toBeUndefined();
  });

  it('assunto que o app não sabe nomear é recusado na montagem, com o nome', () => {
    expect(() => montarFilmeEstelar([prologo, plano({ assuntos: ['Plêiades'] })])).not.toThrow();
    expect(() => montarFilmeEstelar([prologo, plano({ assuntos: ['Sírius B', 'Próxima b', 'TRAPPIST-1'] })])).not.toThrow();
    expect(() => montarFilmeEstelar([prologo, plano({ assuntos: ['Plêiade'] })])).toThrow(/“Plêiade”/);
  });

  it('o relógio anda só no plano que o declara, sem degrau, e TRAPPIST-1 e anda junto', () => {
    const m = montarFilmeEstelar([prologo, plano({ relogio: { diasPorSegundo: 1.5 } })]);
    const t0 = m.starts[1];
    // o prólogo é uma data só
    expect(m.jdDoFilme(0)).toBe(JD_DO_FILME_ESTELAR_TDB);
    expect(m.jdDoFilme(t0)).toBe(JD_DO_FILME_ESTELAR_TDB);
    // dentro do plano, 1,5 dia por segundo; depois do fim, para onde parou
    expect(m.jdDoFilme(t0 + 4)).toBeCloseTo(JD_DO_FILME_ESTELAR_TDB + 6, 9);
    expect(m.jdDoFilme(t0 + 10)).toBeCloseTo(JD_DO_FILME_ESTELAR_TDB + 15, 9);
    expect(m.jdDoFilme(t0 + 99)).toBeCloseTo(JD_DO_FILME_ESTELAR_TDB + 15, 9);
    const estrela = ESTRELAS_DO_FILME['TRAPPIST-1'];
    const e = (t: number) => posicaoDoExoplanetaNaCena('trappist-1e', m.jdDoFilme(t), estrela)!;
    // 6,1 dias de período: em 4 s de plano (6 dias) ele quase dá a volta
    expect(e(t0).distanceTo(e(t0 + 2))).toBeGreaterThan(0.02 * 4.848e-6);
  });

  it('a auditoria editorial do motor não acha sobreposição nem legenda vazando um corte sem ponte', () => {
    const { shots, starts, duracao } = montarFilmeEstelar();
    const auditoria = auditarRoteiro(shots, starts);
    expect(auditoria.duration).toBe(duracao);
    expect(auditoria.overlaps).toEqual([]);
    expect(auditoria.crossings.filter((c) => !c.bridge)).toEqual([]);
  });
});
