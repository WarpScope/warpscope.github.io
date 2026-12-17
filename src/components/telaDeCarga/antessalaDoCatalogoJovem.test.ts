// Serve: chão — a antessala do index.html adia o catálogo jovem com o mesmo veredito do app (`entradaPedida` + `?shot`); divergir quebra aqui
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// a cadeia do filme lê a URL da página no escopo do módulo
(globalThis as unknown as { window: { location: { search: string } } }).window = { location: { search: '' } };
const { entradaPedida } = await import('../../three/director/abertura');

describe('o catálogo jovem adiado: a antessala e o Director leem o endereço igual', () => {
  const html = readFileSync(fileURLToPath(new URL('../../../index.html', import.meta.url)), 'utf8');
  const fonte = /function catalogoJovemAdiado\(search\) \{[\s\S]*?\n {8}\}/.exec(html)?.[0];

  it('a função inline existe e é ela que decide o preload do gaia-ob', () => {
    expect(fonte).toBeDefined();
    expect(html).toMatch(/!catalogoJovemAdiado\(location\.search\)\) \{\s*antecipar\.push\('\.\/data\/galaxy\/gaia-ob-proxy-stars\.bin'/);
  });

  it('cada endereço tem o mesmo veredito nos dois lados', () => {
    const inline = new Function(`return ${fonte}`)() as (search: string) => boolean;
    const enderecos = [
      '?entrada=terra',
      '?entrada=terra&lang=en',
      '?lang=pt&entrada=terra&q=performance',
      '?entrada=terra&cart=off',
      '?entrada=terra&shot=1',
      '?entrada=terra&pos=1,2,3',
      '?entrada=terra&atlas=1',
      '?entrada=terra&foco=mars',
      '?entrada=terra&t=12',
      '?entrada=terra&play=1',
      '',
      '?q=alta',
      '?entrada=lua',
    ];
    for (const search of enderecos) {
      const app = entradaPedida(search) !== null && !new URLSearchParams(search).has('shot');
      expect(inline(search), search).toBe(app);
    }
    expect(enderecos.filter((s) => inline(s))).toEqual([
      '?entrada=terra',
      '?entrada=terra&lang=en',
      '?lang=pt&entrada=terra&q=performance',
      '?entrada=terra&cart=off',
    ]);
  });
});
