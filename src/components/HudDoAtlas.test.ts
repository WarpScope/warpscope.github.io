// Serve: chão — a fileira de cinco alças do celular com a alça do Tempo
// da opção Q (A1, rodada 3, escolhida pelo dono em 21/11), e o "Filmes"
// do topo que vira só ícone onde a palavra não cabe (saída B)
// ============================================================
// O runner da casa é `node`, sem DOM: a régua é a de `Ajuda.test.ts` e
// `FichaDoObjeto.test.ts`, que leem o FONTE em vez de renderizar. O que
// a tela mede de verdade (60 situações: 320/360/390 px, `ui` 1 e 1,4, PT
// e EN, os estados) mora na prova por imagem da rodada, não aqui.
// ============================================================
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { PT } from '../lib/idioma/pt';
import { EN } from '../lib/idioma/en';

const FONTE = readFileSync(new URL('./HudDoAtlas.tsx', import.meta.url), 'utf8');

describe('a alça do Tempo diz o estado por ícone, e o instante por rótulo', () => {
  const alca = FONTE.slice(FONTE.indexOf('export function BotaoDoTempo('), FONTE.indexOf('export function BotaoDaGaveta('));

  it('o nome acessível é estável (só o estado) e o title leva a hora, nas duas línguas', () => {
    expect(alca).toContain("aria-label={t('relogio.alca', { estado })}");
    expect(alca).toContain("title={t('relogio.alcaTitulo', { estado, instante: instanteNaAlca })}");
    for (const texto of [PT['relogio.alca'], EN['relogio.alca']]) {
      expect(texto).toContain('{estado}');
      expect(texto).not.toContain('{instante}');
    }
    for (const texto of [PT['relogio.alcaTitulo'], EN['relogio.alcaTitulo']]) {
      expect(texto).toContain('{estado}');
      expect(texto).toContain('{instante}');
    }
  });
});

describe('o selo do filme `luz` é só o interruptor da luz', () => {
  const selo = FONTE.slice(FONTE.indexOf('export function Selo('), FONTE.indexOf('export function Bussola('));
  const variante = selo.slice(selo.indexOf('if (luzDoFilme) {'), selo.indexOf('\n  return (\n'));

  it('uma linha que lê a política, troca só a luz e some inerte; os textos falam de luz, nunca de BRILHO REAL', () => {
    expect(selo).toContain("const luzReal = vista.luz === 'real';");
    expect(variante).toContain('aria-pressed={luzReal}');
    expect(variante).toContain('onClick={luzDoFilme.aoAlternar}');
    expect(variante).toContain('inert={luzDoFilme.sumido}');
    for (const fora of ['onBrilhoReal', 'onEscalaReal', 'atlas-selo-detalhe', 'atlas-selo-seta', 'aria-expanded']) {
      expect(variante).not.toContain(fora);
    }
    for (const chave of ['atlas.luzDoFilmeAssistida', 'atlas.luzDoFilmeReal', 'atlas.irALuzReal'] as const) {
      for (const texto of [PT[chave], EN[chave]]) expect(texto).not.toMatch(/BRILHO REAL|REAL BRIGHTNESS/i);
    }
  });

  it('a dica do modo real não promete passos de exposição: a curva Neutral não os entrega como brilho', () => {
    expect(variante).not.toContain('exposicao');
    expect(variante).toContain("t('atlas.luzDoFilmeRealDica')");
    for (const texto of [PT['atlas.luzDoFilmeRealDica'], EN['atlas.luzDoFilmeRealDica']]) {
      expect(texto).not.toMatch(/passo|stop|\+3/i);
    }
  });
});
