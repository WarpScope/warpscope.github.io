// Serve: chão — todo font-size do HUD reage à raiz e a quebra do celular usa o mesmo número do TypeScript; os dois já divergiram
// ============================================================
// A ESCALA DA UI — a leitura da porta e A REGRA DO CSS.
//
// A segunda parte é o teste que importa, e ele é do mesmo feitio do de
// completude do selo: varre o `hud.css` INTEIRO e cobra que TODA
// declaração de `font-size` seja reativa à raiz. É a tranca do defeito
// achado do painel de UI: nove `clamp(rem, vw, rem)` nos títulos mais
// proeminentes, onde
// o termo do meio é fração da JANELA e ignora o `font-size` da raiz: o
// visitante subia o tamanho do texto e justamente os títulos ficavam
// onde estavam.
//
// Por que uma REGRA sobre o arquivo e não uma lista de nove seletores:
// uma lista envelhece calada na próxima regra de CSS que alguém
// escrever. A regra alcança as que ainda não existem.
// ============================================================
import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  DEGRAUS_DA_UI,
  ehTextoGrande,
  ESCALA_MAX,
  ESCALA_MIN,
  ESCALA_PADRAO,
  LARGURA_DO_CELULAR_PX,
  lerEscalaDaUi,
  LIMIAR_DO_TEXTO_GRANDE,
  rotuloDaEscala,
} from './uiScale';

const HUD_DIR = new URL('../hud/', import.meta.url);
const HUD_CSS = readdirSync(HUD_DIR)
  .sort()
  .map((fatia) => readFileSync(new URL(fatia, HUD_DIR), 'utf8'))
  .join('\n');
const DECLARACOES = [...HUD_CSS.matchAll(/font-size:\s*([^;]+);/g)].map((m) => m[1].trim());
/** A UMA trava de letra em 1,2 do celular (A1): `calc(<letra> * min(var(--ui), 1.2) / var(--ui))`. */
const TRAVA = /^calc\(\s*(.*?)\s*\*\s*min\(var\(--ui\),\s*1\.2\)\s*\/\s*var\(--ui\)\s*\)$/s;

describe('1. a porta ?ui=', () => {
  it('ausente ou lixo é o tamanho de sempre — nunca NaN na raiz', () => {
    for (const cru of [null, '', '  ', 'abc', 'NaN', 'Infinity']) {
      expect(lerEscalaDaUi(cru), `?ui=${cru}`).toBe(ESCALA_PADRAO);
    }
  });

  it('valor da faixa passa inteiro', () => {
    expect(lerEscalaDaUi('1.2')).toBe(1.2);
    expect(lerEscalaDaUi(String(ESCALA_MIN))).toBe(ESCALA_MIN);
    expect(lerEscalaDaUi(String(ESCALA_MAX))).toBe(ESCALA_MAX);
  });

  it('fora da faixa é GRAMPEADO, não descartado — quem pediu o maior quer o maior', () => {
    expect(lerEscalaDaUi('9')).toBe(ESCALA_MAX);
    expect(lerEscalaDaUi('0.1')).toBe(ESCALA_MIN);
    expect(lerEscalaDaUi('-3')).toBe(ESCALA_MIN);
  });

  it('os degraus do painel cabem na faixa que o gate prova, e incluem o padrão', () => {
    expect(DEGRAUS_DA_UI).toContain(ESCALA_PADRAO);
    for (const f of DEGRAUS_DA_UI) {
      expect(f).toBeGreaterThanOrEqual(ESCALA_MIN);
      expect(f).toBeLessThanOrEqual(ESCALA_MAX);
      expect(lerEscalaDaUi(String(f)), `degrau ${f} sobrevive à ida e volta pela URL`).toBe(f);
    }
    // ordenados: uma fileira de botões que não cresce da esquerda para a
    // direita é uma fileira que ninguém lê
    expect([...DEGRAUS_DA_UI]).toEqual([...DEGRAUS_DA_UI].sort((a, b) => a - b));
    expect(rotuloDaEscala(1)).toBe('100%');
    expect(rotuloDaEscala(0.85)).toBe('85%');
  });

  it('o limiar do texto grande é um dos degraus, e ehTextoGrande decide por ele', () => {
    expect(DEGRAUS_DA_UI).toContain(LIMIAR_DO_TEXTO_GRANDE);
    expect(ehTextoGrande(LIMIAR_DO_TEXTO_GRANDE)).toBe(true);
    expect(ehTextoGrande(ESCALA_MAX)).toBe(true);
    expect(ehTextoGrande(ESCALA_PADRAO)).toBe(false);
  });
});

describe('2. a regra do CSS: nenhum texto do HUD ignora a raiz', () => {
  it('a varredura acha as declarações de verdade — um regex quebrado passaria calado', () => {
    expect(DECLARACOES.length).toBeGreaterThan(30);
    expect(DECLARACOES.filter((d) => d.includes('clamp(')).length).toBeGreaterThanOrEqual(9);
  });

  it('TODA declaração de font-size é rem, em, ou clamp com o vw multiplicado por var(--ui)', () => {
    // a trava de 1,2 (abaixo) é uma moldura: vale o que ela trava
    const fora = DECLARACOES.map((d) => d.replace(TRAVA, '$1')).filter((d) => {
      // o termo fluido (vw/vh/vmin/vmax) só vale acompanhado do fator
      const termos = [...d.matchAll(/[\d.]+v(?:w|h|min|max)/g)].map((m) => m[0]);
      if (termos.length === 0) return !/^(clamp\(.*\)|[\d.]+r?em)$/.test(d);
      return !termos.every((t) =>
        new RegExp(`calc\\(\\s*${t.replace('.', '\\.')}\\s*\\*\\s*var\\(--ui\\)\\s*\\)`).test(d)
      );
    });
    expect(fora, 'font-size que não reage ao tamanho do texto do HUD').toEqual([]);
  });

  it('nenhum texto do HUD é cravado em px — px não reage à raiz nem ao zoom de fonte', () => {
    expect(DECLARACOES.filter((d) => /[\d.]+px/.test(d))).toEqual([]);
  });

  // A ESCALA DA CASA (27/12): eram 35 tamanhos fixos, a maioria a menos de 1 px
  // do vizinho. Título de filme e de carregamento seguem a janela, em `clamp()`.
  it('TODO tamanho fixo do HUD é da escala 11/12/13/14/16/18/20/24', () => {
    const escala = [11, 12, 13, 14, 16, 18, 20, 24];
    // 32: o nome do mundo na ficha e a hora no celular; 40 e 50,4: a marca
    const deTitulo = [32, 40, 50.4];
    const fixos = [...HUD_CSS.matchAll(/font(?:-size)?:\s*(?:\d00 )?([\d.]+)rem\b/g)].map((m) =>
      Math.round(Number(m[1]) * 160) / 10
    );
    expect(fixos.length).toBeGreaterThan(90);
    expect(fixos.filter((px) => ![...escala, ...deTitulo].includes(px))).toEqual([]);
  });
});

// ============================================================
// A QUEBRA DO CELULAR (item 62, 23/08). O `@media` não lê `var()`: o
// número 760 é escrito no CSS como literal e em `LARGURA_DO_CELULAR_PX`
// como constante, e nada no navegador cobra que os dois digam o mesmo.
// Um dos dois mudando sozinho abre uma faixa de larguras em que o CSS
// veste o telefone e o TypeScript continua desenhando a mesa — as alças
// no pé e os botões na barra ao mesmo tempo, dois gatilhos com o mesmo
// `data-abre-dialogo` no documento.
//
// A COBRANÇA É UMA REGRA, não uma lista de seletores: TODA condição de
// media do HUD que fale em `max-width` fala nesta largura. Uma segunda
// fronteira de largura no HUD passa a exigir uma decisão escrita aqui,
// em vez de nascer calada no meio de uma fatia.
// ============================================================
describe('3. a quebra do celular: o CSS e o TypeScript dizem o mesmo número', () => {
  const CONDICOES = [...HUD_CSS.matchAll(/@media([^{]+)\{/g)].map((m) => m[1]);
  const LARGURAS = CONDICOES.flatMap((c) =>
    [...c.matchAll(/max-width:\s*(\d+)px/g)].map((m) => Number(m[1]))
  );

  it('a varredura acha as condições de verdade — um regex quebrado passaria calado', () => {
    expect(CONDICOES.length).toBeGreaterThan(3);
    expect(LARGURAS.length).toBeGreaterThan(2);
  });

  // DECISÃO (27/12): 550 px é a única outra largura, e só DEITADO. Abaixo dela os
  // quatro botões do filme não cabem ao lado do Atlas (06-responsivo.css). Mora
  // inteira dentro do celular: o CSS e o TypeScript seguem com a mesma fronteira
  it('TODA quebra de largura do HUD é LARGURA_DO_CELULAR_PX, menos a do telefone estreito deitado', () => {
    expect(new Set(LARGURAS)).toEqual(new Set([LARGURA_DO_CELULAR_PX, 550]));
    const estreitas = CONDICOES.filter((c) => c.includes('max-width: 550px'));
    for (const c of estreitas) expect(c).toContain('(orientation: landscape)');
  });

  it('o número é 760, e a fresta 761–767 até o piso da câmera é declarada', () => {
    // `LARGURA_UTIL_MINIMA_PX` (768) é fronteira de CÂMERA e não de CSS —
    // a derivação inteira está no comentário da constante
    expect(LARGURA_DO_CELULAR_PX).toBe(760);
    expect(LARGURA_DO_CELULAR_PX).toBeLessThan(768);
  });
});
