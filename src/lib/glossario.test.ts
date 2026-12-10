// Serve: dono — o glossário da ficha: partir o texto em termos sem pegar pedaço de palavra, com o dicionário coerente nas duas línguas
import { describe, expect, it } from 'vitest';
import { partirPorGlossario, termosDoGlossario, type TermoDoGlossario } from './glossario';
import { PT } from './idioma/pt';
import { EN } from './idioma/en';

const ids = (texto: string, termos: readonly TermoDoGlossario[]): string[] =>
  partirPorGlossario(texto, termos).flatMap((p) => (p.tipo === 'termo' ? [p.id] : []));

describe('glossario.partir', () => {
  it('não casa dentro de palavra acentuada, mas casa junto de pontuação e nas pontas', () => {
    const termos = [{ id: 'coroa', formas: ['coroa'] }];
    expect(ids('a coroa\u00e7\u00e3o', termos)).toEqual([]);
    expect(ids('\u00e9coroa', termos)).toEqual([]);
    expect(ids('coroa', termos)).toEqual(['coroa']);
    expect(ids('veja (coroa), n\u00e3o', termos)).toEqual(['coroa']);
  });

  it('a forma mais longa vence', () => {
    const termos = [
      { id: 'a', formas: ['magnitude'] },
      { id: 'b', formas: ['magnitude aparente'] },
    ];
    expect(ids('a magnitude aparente de Sirius', termos)).toEqual(['b']);
  });

  it('sigla em caixa exata: UA casa, sua e ua n\u00e3o', () => {
    const termos = [{ id: 'ua', formas: ['UA'] }];
    expect(ids('5,2 UA do Sol', termos)).toEqual(['ua']);
    expect(ids('sua', termos)).toEqual([]);
    expect(ids('ua', termos)).toEqual([]);
  });

  it('forma comum casa sem ligar para a caixa e guarda a grafia original', () => {
    const termos = [{ id: 'albedo', formas: ['albedo'] }];
    const pedacos = partirPorGlossario('Albedo alto.', termos);
    expect(pedacos[0]).toEqual({ tipo: 'termo', texto: 'Albedo', id: 'albedo' });
  });

  it('s\u00f3 a primeira ocorr\u00eancia de cada termo vira termo', () => {
    const termos = [{ id: 'albedo', formas: ['albedo'] }];
    const pedacos = partirPorGlossario('albedo e outro albedo', termos);
    expect(pedacos.filter((p) => p.tipo === 'termo')).toHaveLength(1);
    expect(pedacos[pedacos.length - 1]).toEqual({ tipo: 'texto', texto: ' e outro albedo' });
  });

  it('juntar os peda\u00e7os devolve o texto, sem pedaço vazio', () => {
    const termos = [{ id: 'ua', formas: ['UA'] }];
    for (const entrada of ['', 'x', 'UA', 'UA UA', 'de 1 UA at\u00e9 2 UA.']) {
      const pedacos = partirPorGlossario(entrada, termos);
      expect(pedacos.map((p) => p.texto).join('')).toBe(entrada);
      expect(pedacos.every((p) => p.texto.length > 0)).toBe(true);
    }
    expect(partirPorGlossario('', termos)).toEqual([]);
    expect(partirPorGlossario('abc', [])).toEqual([{ tipo: 'texto', texto: 'abc' }]);
  });
});

describe('glossario.dicionario', () => {
  it('as formas das duas l\u00ednguas valem juntas', () => {
    const ua = termosDoGlossario().find((t) => t.id === 'ua');
    expect(ua?.formas).toContain('UA');
    expect(ua?.formas).toContain('AU');
  });

  it('todo termo tem titulo e texto nas duas tabelas, e o texto cabe em 220 caracteres', () => {
    const pt = PT as Record<string, string>;
    const en = EN as Record<string, string>;
    const termos = termosDoGlossario();
    expect(termos.length).toBeGreaterThan(0);
    for (const { id } of termos) {
      for (const tabela of [pt, en]) {
        expect(tabela[`glossario.${id}.titulo`]?.trim().length).toBeGreaterThan(0);
        const texto = tabela[`glossario.${id}.texto`] ?? '';
        expect(texto.trim().length).toBeGreaterThan(0);
        expect(texto.length).toBeLessThanOrEqual(220);
      }
    }
  });
});
