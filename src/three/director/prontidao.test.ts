// Serve: lei — a cortina do começo do filme abre com quadros quietos seguidos ou no teto
import { describe, expect, it } from 'vitest';
import { QUADROS_QUIETOS_DA_ABERTURA, TETO_DA_ABERTURA_MS, julgarAbertura } from './prontidao';

describe('a abertura do filme', () => {
  it('abre só com quadros quietos seguidos; um frio zera a contagem; o teto abre de qualquer jeito', () => {
    let quietos = 0;
    for (let i = 1; i < QUADROS_QUIETOS_DA_ABERTURA; i++) {
      const r = julgarAbertura(false, quietos, 0);
      expect(r.abre).toBe(false);
      quietos = r.quietos;
    }
    expect(julgarAbertura(true, quietos, 0)).toEqual({ abre: false, quietos: 0 });
    expect(julgarAbertura(false, quietos, 0).abre).toBe(true);
    expect(julgarAbertura(true, 0, TETO_DA_ABERTURA_MS - 1).abre).toBe(false);
    expect(julgarAbertura(true, 0, TETO_DA_ABERTURA_MS).abre).toBe(true);
    // sob a tela de carga nada abre: quem solta é a saída dela (19/12)
    expect(julgarAbertura(false, quietos, TETO_DA_ABERTURA_MS, true)).toEqual({ abre: false, quietos: quietos + 1 });
  });
});
