// Serve: dono — no filme solar a data do céu pode correr dentro de um plano (Júpiter girando a dez minutos por segundo) e volta à data do ato no corte seguinte
import { describe, expect, it } from 'vitest';
import { avancoNoPlano } from './montagem';

describe('a data que anda só dentro do plano (avancoNoPlano)', () => {
  const plano = { dur: 10, diasPorSegundo: 0.5 };

  it('anda a taxa vezes o tempo desde o início do plano, presa à duração dele', () => {
    expect(avancoNoPlano(plano, 20, 20)).toBe(0); // no instante do corte, decorrido 0
    expect(avancoNoPlano(plano, 20, 24)).toBeCloseTo(2, 12);
    expect(avancoNoPlano(plano, 20, 30)).toBeCloseTo(5, 12);
    expect(avancoNoPlano(plano, 20, 35)).toBeCloseTo(5, 12);
    expect(avancoNoPlano(plano, 20, 19)).toBe(0);
  });

  it('plano sem taxa não anda', () => {
    expect(avancoNoPlano({ dur: 10 }, 0, 7)).toBe(0);
  });
});
