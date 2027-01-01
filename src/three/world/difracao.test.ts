// Serve: lei — a mancha das estrelas não cresce sem fim nem tinge de cor uma estrela branca
import { describe, expect, it } from 'vitest';
import { MEIA_TABELA_LD, amostrasDaLuz, manchaDaEstrela } from './difracao';

describe('a mancha de difração das estrelas', () => {
  it('as cores de uma luz branca somam branco', () => {
    for (const c of [0, 1, 2]) expect(amostrasDaLuz().reduce((s, a) => s + a.cor[c], 0)).toBeCloseTo(1, 9);
  });

  it('a luz segue a magnitude e para no teto; a mancha encolhe com ela', () => {
    for (const abertura of ['webb', 'hubble', 'olho'] as const) {
      const teto = manchaDaEstrela(abertura, 0);
      expect(manchaDaEstrela(abertura, -20)).toEqual(teto);
      expect(teto.borda).toBe(MEIA_TABELA_LD);
      const fraca = manchaDaEstrela(abertura, 5);
      expect(fraca.luz).toBeCloseTo(teto.luz / 100, 6);
      expect(fraca.meia).toBeLessThan(teto.meia);
    }
  });
});
