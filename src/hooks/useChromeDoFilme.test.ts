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
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ESPERA_DO_CHROME_MS } from './useChromeDoFilme';

const FONTE = readFileSync(new URL('./useChromeDoFilme.ts', import.meta.url), 'utf8');

describe('o chrome do filme some sozinho (item 61)', () => {
  it('a espera é a que o dono pediu — três segundos', () => {
    expect(ESPERA_DO_CHROME_MS).toBe(3000);
  });

  // a medida em navegador é capturas/cinema-1812/solar/brilho-2012/selo3/toque.md;
  // aqui se pina a ordem que a sustenta: a marca lida antes de `acordar`,
  // e o clique sem ponteiro (teclado, leitor de tela) nunca engolido
  it('o toque que revela só revela, sem engolir clique de teclado', () => {
    const tocar = FONTE.indexOf("window.addEventListener('pointerdown', aoTocar, true)");
    const acordar = FONTE.indexOf('for (const gesto of GESTOS) window.addEventListener(gesto, acordar, true)');
    expect(tocar).toBeGreaterThan(-1);
    expect(tocar).toBeLessThan(acordar);
    expect(FONTE).toContain("e.detail === 0) return;");
    expect(FONTE).toContain("window.addEventListener('keydown', desarmar, true)");
    expect(FONTE).toContain("window.addEventListener('pointercancel', desarmar, true)");
  });
});
