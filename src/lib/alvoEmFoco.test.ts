// Serve: chão — o alvo em foco tem uma chave só, classe:id, que não muda com a língua (fase 3.1)
import { describe, expect, it } from 'vitest';
import { chaveDoAlvo, corpoDoAlvo } from './alvoEmFoco';

describe('o alvo em foco', () => {
  it('a chave é classe:id, para toda classe', () => {
    expect(chaveDoAlvo({ classe: 'corpo', id: 'earth' })).toBe('corpo:earth');
    expect(chaveDoAlvo({ classe: 'estrela', id: 'Sirius' })).toBe('estrela:Sirius');
    expect(chaveDoAlvo({ classe: 'lugar', id: 'pleiades' })).toBe('lugar:pleiades');
    // a lua Atlas e a estrela Atlas não se confundem mais
    expect(chaveDoAlvo({ classe: 'corpo', id: 'atlas' })).not.toBe(chaveDoAlvo({ classe: 'estrela', id: 'Atlas' }));
  });

  it('o corpo do alvo só existe quando a classe é corpo', () => {
    expect(corpoDoAlvo({ classe: 'corpo', id: 'moon' })).toBe('moon');
    expect(corpoDoAlvo({ classe: 'sonda', id: 'voyager-1' })).toBeNull();
    expect(corpoDoAlvo(null)).toBeNull();
  });
});
