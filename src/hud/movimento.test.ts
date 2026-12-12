// Serve: chão — o movimento novo fala UM vocabulário nas três famílias e desliga inteiro em movimento reduzido
// ============================================================
// A POLÍTICA DO MOVIMENTO (M2, docs/PLANO-MOTION-UI.md §4).
//
// As três provas são sobre o ARQUIVO, e não sobre um seletor: uma lista
// de seletores envelhece calada na próxima regra que alguém escrever, e
// uma regra alcança as que ainda não existem. É o mesmo feitio da prova
// da escala do texto (`lib/uiScale.test.ts`).
//
// 1. OS TOKENS DE DESLOCAMENTO ZERAM em `prefers-reduced-motion`. Foi
//    assim que a preferência deixou de ser sete exceções espalhadas por
//    sete fatias: quem constrói sobre os tokens obedece de graça.
// 2. QUEM AFUNDA SOB O DEDO SABE VOLTAR. Pôr uma família na lista da
//    pressão sem lhe dar a transição de `scale` faz o botão saltar
//    sem tempo nenhum — o defeito não aparece em foto, só ao vivo. E a
//    pressão afunda o FILHO (`> *`), nunca a caixa do controle (C2 da
//    auditoria, E4: o botão fechar ia de 44 para 42,68 px sob o dedo).
// 3. AS TRÊS FAMÍLIAS QUE MARCAM ESCOLHA acendem com o MESMO filete: a
//    aba da régua de mesa, a alça do telefone e o segmento. Se uma delas
//    ganhar um movimento próprio, é aqui que se descobre.
// 4. NENHUM `transition` DE TRANSFORM ESCAPA DA POLÍTICA (C2, E5): todo
//    `transform`/`translate`/`scale`/`rotate` cronometrado por token usa
//    um dos que zeram — nunca `--t-normal`/`--t-rapido`, que são de cor.
// ============================================================
import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const HUD_DIR = new URL('./', import.meta.url);
const CSS = readdirSync(HUD_DIR)
  .filter((nome) => nome.endsWith('.css'))
  .sort()
  .map((fatia) => readFileSync(new URL(fatia, HUD_DIR), 'utf8'))
  .join('\n');
const BASE = readFileSync(new URL('./01-base.css', HUD_DIR), 'utf8');

/** Os tokens que descrevem DESLOCAMENTO. `--t-rapido` e `--t-normal`
 *  ficam de fora de propósito: eles cronometram cor e presença, que
 *  continuam suaves em movimento reduzido. `--t-folha` ENTROU quando o
 *  painel da mesa passou a percorrer a própria largura com ela — a mesma
 *  superfície entrando pela própria borda, nos dois arranjos. */
const TOKENS_DE_MOVIMENTO = [
  '--t-pressao',
  '--t-assenta',
  '--t-entrada',
  '--t-folha',
  '--t-reflexo',
  '--escala-pressao',
];

describe('1. movimento reduzido: a política mora nos tokens', () => {
  const politica =
    /@media \(prefers-reduced-motion: reduce\) \{\s*:root \{([^}]*)\}/.exec(BASE)?.[1] ??
    '';

  it('existe uma política única, na fatia que DECLARA os tokens', () => {
    expect(politica).not.toBe('');
  });

  it('os quatro tokens de deslocamento zeram lá dentro', () => {
    for (const token of TOKENS_DE_MOVIMENTO) {
      // tempo vai a 0,01 ms; a escala da pressão volta a 1 (sem recuo)
      expect(politica, token).toMatch(new RegExp(`${token}:\\s*(0\\.01ms|1);`));
    }
  });

  it('nenhum token de deslocamento é declarado numa terceira casa', () => {
    for (const token of TOKENS_DE_MOVIMENTO) {
      // duas e só duas: a declaração em `:root` e o zero da política
      const declaracoes = CSS.match(new RegExp(`${token}:`, 'g')) ?? [];
      expect(declaracoes.length, token).toBe(2);
    }
  });
});
