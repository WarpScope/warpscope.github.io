// Serve: chão — abrir liga o trinco de entrada uma vez (nunca na primeira renderização já aberta), fechar entra SEMPRE em saída (o foco volta ao gatilho antes de qualquer duração, e sem movimento desmonta antes da pintura), e reabrir no meio do caminho cancela a saída partindo da fração já aberta
// ============================================================
// O runner da casa é `node`, sem DOM: um hook não se monta aqui, e as
// decisões que viram `abrindo`/`saindo`/`de` são funções PURAS
// (`abrindoAoMudar`, `saindoAoMudar`, `fracaoAberta`) pela mesma razão
// de `useGavetas.test.ts` — é onde a regra mora, e o `useState` em
// volta dela é encanamento.
// ============================================================
import { describe, expect, it } from 'vitest';
import { abrindoAoMudar, fracaoAberta, saindoAoMudar } from './usePresenca';

describe('fechar (saindoAoMudar) — entra em saída SEMPRE, com ou sem movimento', () => {
  it('o nó continua montado (`aberta || saindo`) até o efeito decidir', () => {
    const aberta = false;
    expect(saindoAoMudar(aberta)).toBe(true);
    expect(aberta || saindoAoMudar(aberta)).toBe(true);
  });
});

describe('reabrir no meio da saída (saindoAoMudar / abrindoAoMudar / fracaoAberta)', () => {
  it('abrir cancela a saída em curso', () => {
    expect(saindoAoMudar(true)).toBe(false);
  });

  it('e liga (ou mantém ligado) o trinco de entrada', () => {
    expect(abrindoAoMudar(false, true)).toBe(true);
    expect(abrindoAoMudar(true, true)).toBe(true);
  });

  it('a dobra parte da FRAÇÃO já aberta (altura da caixa sobre a cheia), nunca do zero — o colapso a zero e o salto à altura cheia medidos em 12/09', () => {
    expect(fracaoAberta(247, 407)).toBeCloseTo(247 / 407, 6);
    expect(fracaoAberta(0, 407)).toBe(0);
    expect(fracaoAberta(500, 407)).toBe(1);
    expect(fracaoAberta(10, 0)).toBe(1);
  });
});

describe('abrindoAoMudar é um TRINCO — fechar não o desliga', () => {
  it('uma vez ligado, continua ligado ao fechar: quem desempata a convivência é o CSS (`.saindo` vence `.abrindo`)', () => {
    expect(abrindoAoMudar(true, false)).toBe(true);
  });

  it('nunca liga sozinho — só a mudança para `aberta` liga', () => {
    expect(abrindoAoMudar(false, false)).toBe(false);
  });
});
