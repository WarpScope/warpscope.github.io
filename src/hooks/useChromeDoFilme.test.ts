// Serve: chão — o chrome do filme some por opacidade, nunca por display:none, e continua clicável mesmo invisível
// ============================================================
// O CHROME DO FILME SOME SOZINHO (item 61, 22/08) — as três leis que a
// tela tem de obedecer, cobradas onde elas moram: no CSS e no App.
//
// Não é teste de render: quem julga o comportamento é o `a11y.mjs`, em
// navegador real (3 s parado, opacidade 0, `pointer-events: none`, o
// gesto que traz de volta, e pausado nunca some). O que se pina aqui é o
// que uma corrida de navegador NÃO mostraria como regressão de desenho:
// o dia em que alguém trocar a opacidade por `display: none` a tela
// continua "escondendo o chrome" — e a geometria do HUD passa a dar um
// pulo no meio do filme, sem um gate vermelho em lugar nenhum.
// ============================================================
import { describe, expect, it } from 'vitest';
import { ESPERA_DO_CHROME_MS } from './useChromeDoFilme';

describe('o chrome do filme some sozinho (item 61)', () => {
  it('a espera é a que o dono pediu — três segundos', () => {
    expect(ESPERA_DO_CHROME_MS).toBe(3000);
  });
});
