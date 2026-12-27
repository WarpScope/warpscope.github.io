// Serve: chão — o Voltar leva o Director às mesmas portas do boot
// ============================================================
// O Director é de mentira: anota as portas públicas que recebeu, na ordem.
// ============================================================
import { describe, expect, it } from 'vitest';

// a cadeia do Director lê a URL da página no escopo do módulo
(globalThis as unknown as { window: { location: { search: string } } }).window = { location: { search: '' } };
const { voltarAoLugar } = await import('./useDirector');
const { ENTRADA_NA_TERRA } = await import('../three/director/abertura');

type Director = Parameters<typeof voltarAoLugar>[0];

function mentira(fase: string, camera: [number, number, number] = [1, 0, 0]) {
  const feito: unknown[][] = [];
  const [x, y, z] = camera;
  const estado = {
    fase,
    freezeJourney: false,
    nomeadas: [],
    corpos: [{ id: 'earth', nome: 'Terra', classe: 'planeta', rUA: 1 }, { id: 'mars', nome: 'Marte', classe: 'planeta', rUA: 1.5 }],
    engine: {
      camera: { fov: 34, updateProjectionMatrix: () => {}, position: { x, y, z, length: () => Math.hypot(x, y, z) } },
    },
  };
  const d = new Proxy(estado, {
    get: (alvo, nome) =>
      nome in alvo ? Reflect.get(alvo, nome) : (...args: unknown[]) => void feito.push([nome, ...args]),
  });
  return { d: d as unknown as Director, feito, portas: () => feito.map(([nome]) => nome) };
}

describe('voltarAoLugar', () => {
  it('no Atlas troca só o lugar; de fora entra nele com a data do endereço', () => {
    const dentro = mentira('atlas');
    voltarAoLugar(dentro.d, '?atlas=1&foco=mars&ver=corpo&d=3&jd=2465000');
    expect(dentro.portas()).toContain('focarNoSistema');
    expect(dentro.portas().at(-1)).toBe('pinarEmRaios');
    const fora = mentira('free');
    voltarAoLugar(fora.d, '?atlas=1&jd=2465000');
    expect(fora.feito).toContainEqual(['entrarNoAtlas', { instantaneo: true, momento: undefined, jd: 2465000 }]);
  });

  it('do filme ao Atlas de antes não leva o lugar nem o instante do filme', () => {
    const { d, portas } = mentira('journey');
    voltarAoLugar(d, '?atlas=1');
    expect(portas()).toEqual(['escolherFilme', 'enterFreeRoam', 'entrarNoAtlas']);
  });

  it('a chegada pela Terra reabre na data da foto', () => {
    const { d, feito } = mentira('journey');
    voltarAoLugar(d, '?entrada=terra&d=9');
    expect(feito).toContainEqual([
      'entrarNoAtlas',
      { instantaneo: true, momento: undefined, jd: ENTRADA_NA_TERRA.jd },
    ]);
    expect(feito).toContainEqual(['pinarEmRaios', 9]);
  });

  it('o filme volta no instante, tocando ou parado como estava; sem lugar, a capa', () => {
    const tocando = mentira('atlas');
    voltarAoLugar(tocando.d, '?filme=solar&t=42&play=1');
    expect(tocando.feito).toEqual([['escolherFilme', 'solar'], ['play'], ['seek', 42]]);
    expect(tocando.d.freezeJourney).toBe(false);
    const parado = mentira('free');
    voltarAoLugar(parado.d, '?t=42');
    expect(parado.d.freezeJourney).toBe(true);
    const capa = mentira('journey');
    voltarAoLugar(capa.d, '?lang=en');
    expect(capa.portas().at(-1)).toBe('partirDoAtlas');
  });
});
