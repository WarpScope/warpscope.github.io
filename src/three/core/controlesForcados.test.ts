import { describe, expect, it } from 'vitest';
import { EN } from '../../lib/idioma/en';
import { PT } from '../../lib/idioma/pt';
import { CHAVES_DE_CONTROLE, CONTROLES_FORCADOS, lerPortaDoControle } from './controlesForcados';
import { PRESETS } from './engine';

describe('a tabela dos controles forçados (fase 3.2) — a porta e os textos saem da linha', () => {
  it('?particulas= — os três níveis atravessam; ausente, lixo ou herdado do objeto é null', () => {
    for (const nivel of ['todas', 'metade', 'quarto']) {
      expect(lerPortaDoControle('particulas', nivel)).toBe(nivel);
    }
    for (const ruim of ['Todas', 'metad', '', 'constructor', '__proto__', null, undefined]) {
      expect(lerPortaDoControle('particulas', ruim), String(ruim)).toBeNull();
    }
  });

  it('toda linha tem os textos nas duas línguas e o preset de cada tier é um valor aceito', () => {
    for (const chave of CHAVES_DE_CONTROLE) {
      const c = CONTROLES_FORCADOS[chave];
      for (const k of [c.rotulo, c.dica, ...c.valores.map((v) => `${c.textoDoValor}${v}`)]) {
        expect(Object.hasOwn(PT, k), `${chave}: ${k}`).toBe(true);
        expect(EN[k as keyof typeof PT], `${chave}: ${k} (en)`).toBeTruthy();
      }
      for (const tier of ['cinema', 'alta', 'performance'] as const) {
        expect(c.valores, `${chave} em ${tier}`).toContain(PRESETS[tier][c.campo]);
      }
    }
  });
});
