// Serve: lei — a cortina do começo do filme abre com quadros quietos seguidos, ou quando nada mais chega
import { describe, expect, it } from 'vitest';
import { PARADA_DA_ABERTURA_MS, QUADROS_QUIETOS_DA_ABERTURA, julgarAbertura } from './prontidao';

describe('a abertura do filme', () => {
  it('abre só com quadros quietos seguidos; um frio zera a contagem; a rede parada abre de qualquer jeito', () => {
    let quietos = 0;
    for (let i = 1; i < QUADROS_QUIETOS_DA_ABERTURA; i++) {
      const r = julgarAbertura(false, quietos, 0);
      expect(r.abre).toBe(false);
      quietos = r.quietos;
    }
    expect(julgarAbertura(true, quietos, 0)).toEqual({ abre: false, quietos: 0 });
    expect(julgarAbertura(false, quietos, 0).abre).toBe(true);
    expect(julgarAbertura(true, 0, PARADA_DA_ABERTURA_MS - 1).abre).toBe(false);
    expect(julgarAbertura(true, 0, PARADA_DA_ABERTURA_MS).abre).toBe(true);
    // sob a tela de carga nada abre: quem solta é a saída dela (19/12)
    expect(julgarAbertura(false, quietos, PARADA_DA_ABERTURA_MS, true)).toEqual({ abre: false, quietos: quietos + 1 });
  });
});
