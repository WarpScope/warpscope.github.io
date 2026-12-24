// Serve: chão — a escada de texturas nunca faz upscale, o host fica na allowlist do item 13 e o webp só sobrevive mais leve
// ============================================================
// Oráculos das decisões puras do pipeline de texturas (Onda 6,
// F2a). Cada bloco pina uma lição do checklist pré-fusão ou do
// desenho D4 — os pontos exatos onde o doador se machucou.
// ============================================================
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  RECURSOS_DA_ABERTURA,
  RELEVO_DA_ABERTURA,
  alturaProporcional,
  analisarCaminhoDeTextura,
  analisarNomeDeTextura,
  conferirCorposDaForma,
  degrausDaEscada,
  hostPermitido,
  lerTabelasDaConfissao,
  medirRelevoDaAbertura,
  paraLatitudePlanetocentrica,
  preencherVazioSemDado,
  webpCompensa,
} from './lib-texturas.mjs';
import { EM_INGLES } from './texturas-em-ingles.mjs';

describe('degrausDaEscada (emenda T-E7: reamostragem declarada, nunca upscale)', () => {
  it('desce a escada inteira declarada no desenho', () => {
    expect(degrausDaEscada(8192)).toEqual([4096, 2048, 1024]);
    expect(degrausDaEscada(4096)).toEqual([2048, 1024]);
    expect(degrausDaEscada(2048)).toEqual([1024]);
  });

  it('nunca gera upscale nem degrau igual à fonte', () => {
    expect(degrausDaEscada(1024)).toEqual([]);
    expect(degrausDaEscada(512)).toEqual([]);
    // fonte "quase 4k" (o 8k_jupiter do doador tem 4096; um
    // hipotético 4095 só desce para 2048/1024)
    expect(degrausDaEscada(4095)).toEqual([2048, 1024]);
  });

  it('recusa largura não medida (a armadilha do nome)', () => {
    expect(() => degrausDaEscada(Number.NaN)).toThrow(/inválida/);
    expect(() => degrausDaEscada(0)).toThrow(/inválida/);
    expect(() => degrausDaEscada('8k')).toThrow(/inválida/);
  });
});

describe('alturaProporcional (placas não-2:1, ex.: anel 8192×500)', () => {
  it('mantém a proporção da fonte', () => {
    expect(alturaProporcional(8192, 4096, 2048)).toBe(1024);
    expect(alturaProporcional(8192, 500, 4096)).toBe(250);
  });

  it('nunca cai a zero', () => {
    expect(alturaProporcional(8192, 3, 1024)).toBe(1);
  });
});

describe('analisarNomeDeTextura (vocabulário fechado corpo/canal)', () => {
  it('reconhece fonte e variante', () => {
    expect(analisarNomeDeTextura('map.jpg')).toEqual({
      canal: 'map',
      largura: null,
      extensao: 'jpg',
      ehFonte: true,
    });
    expect(analisarNomeDeTextura('night_2048.jpg')).toMatchObject({
      canal: 'night',
      largura: 2048,
      ehFonte: false,
    });
  });

  it('webp nunca é fonte (é sempre derivado do jpg/png irmão)', () => {
    expect(analisarNomeDeTextura('map.webp').ehFonte).toBe(false);
    expect(analisarNomeDeTextura('map_4096.webp').ehFonte).toBe(false);
  });

  it('lança em canal desconhecido ou nome fora do vocabulário', () => {
    expect(() => analisarNomeDeTextura('albedo.jpg')).toThrow(/desconhecido/);
    expect(() => analisarNomeDeTextura('8k_earth_daymap.jpg')).toThrow(
      /fora do vocabulário/
    );
    expect(() => analisarNomeDeTextura('map.tif')).toThrow(/fora do vocabulário/);
  });
});

describe('a Lua local da abertura: lista fechada e relevo conferido ponto a ponto', () => {
  const { colunas, fileiras } = RELEVO_DA_ABERTURA;
  const real = readFileSync(
    new URL(`../../../public/textures/atlas/${RELEVO_DA_ABERTURA.arquivo}`, import.meta.url)
  );
  const mudado = (mudar) => {
    const copia = Buffer.from(real);
    return mudar(copia) ?? copia;
  };
  const ponto = (c, f) => (f * colunas + c) * 2;

  it('os três recursos têm corpo próprio; qualquer outro caminho segue o vocabulário', () => {
    expect(RECURSOS_DA_ABERTURA.map(analisarCaminhoDeTextura)).toEqual([
      { corpo: 'moon/abertura', canal: 'alturas', ehFonte: false },
      { corpo: 'moon/abertura', canal: 'cor', ehFonte: false },
      { corpo: 'moon/abertura', canal: 'normal', ehFonte: false },
    ]);
    expect(analisarCaminhoDeTextura('moon/map.jpg')).toEqual({ corpo: 'moon', canal: 'map', ehFonte: true });
    for (const fora of ['moon/alturas.bin', 'moon/abertura/outra.bin', 'mars/abertura/alturas.bin']) {
      expect(() => analisarCaminhoDeTextura(fora), fora).toThrow(/fora do vocabulário/);
    }
    expect(() => analisarCaminhoDeTextura('moon/cor.webp')).toThrow(/desconhecido/);
  });

  it('aceita o relevo de verdade e devolve a grade', () => {
    expect(medirRelevoDaAbertura(real)).toEqual({ width: 503, height: 487 });
  });

  it.each([
    ['um byte a menos', (b) => b.subarray(0, -1), /bytes; a grade/],
    ['um byte a mais', (b) => Buffer.concat([b, Buffer.alloc(1)]), /bytes; a grade/],
    ['os bytes de cada número trocados', (b) => b.swap16(), /borda do relevo/],
    ['tudo zero', (b) => b.fill(0), /borda do relevo/],
    ['um ponto da borda fora do lugar', (b) => void b.writeUInt16LE(28673, ponto(0, 200)), /borda do relevo/],
    ['um pico acima da fonte', (b) => void b.writeUInt16LE(65535, ponto(250, 240)), /fora do relevo da fonte/],
    ['um degrau que a fonte não tem', (b) => void b.writeUInt16LE(14000, ponto(251, 241)), /degrau maior/],
    [
      'fileiras e colunas trocadas',
      (b) => {
        const t = Buffer.alloc(b.length);
        for (let f = 0; f < fileiras; f += 1) {
          for (let c = 0; c < colunas; c += 1) t.writeUInt16LE(b.readUInt16LE(ponto(c, f)), (c * fileiras + f) * 2);
        }
        return t;
      },
      /borda do relevo/,
    ],
  ])('reprova %s', (_nome, mudar, motivo) => {
    expect(() => medirRelevoDaAbertura(mudado(mudar))).toThrow(motivo);
  });
});

describe('hostPermitido (item 13: redirect só dentro da allowlist)', () => {
  it('aceita as fontes documentadas', () => {
    expect(
      hostPermitido('https://www.solarsystemscope.com/textures/download/8k_moon.jpg')
    ).toBe(true);
    expect(hostPermitido('https://web.archive.org/web/2024/x.tif')).toBe(true);
    expect(hostPermitido('https://astrogeology.usgs.gov/x')).toBe(true);
  });

  it('recusa host estranho e http puro', () => {
    expect(hostPermitido('https://evil.example.com/8k_moon.jpg')).toBe(false);
    // sufixo parecido não engana o casamento por domínio
    expect(hostPermitido('https://notsolarsystemscope.com/x.jpg')).toBe(false);
    expect(hostPermitido('http://www.solarsystemscope.com/x.jpg')).toBe(false);
  });
});

describe('webpCompensa (item 17: guarda de pessimização)', () => {
  it('só mantém webp estritamente menor', () => {
    expect(webpCompensa(1000, 999)).toBe(true);
    expect(webpCompensa(1000, 1000)).toBe(false);
    expect(webpCompensa(1000, 1001)).toBe(false);
  });
});

describe('preencherVazioSemDado (item 147: o hemisfério que a Voyager não viu)', () => {
  // 64×32, 3 canais: metade norte PRETA (o vazio), metade sul cinza 120
  // com uma sombra de cratera 3×3 e uma língua do vazio 24×6 que invade
  // o sul — a borda dentada que os mapas reais têm.
  function mapa() {
    const largura = 64;
    const altura = 32;
    const px = Buffer.alloc(largura * altura * 3, 0);
    for (let j = 16; j < altura; j += 1) {
      for (let i = 0; i < largura; i += 1) px.fill(120, (j * largura + i) * 3, (j * largura + i) * 3 + 3);
    }
    for (let j = 16; j < 22; j += 1) for (let i = 20; i < 44; i += 1) px.fill(0, (j * largura + i) * 3, (j * largura + i) * 3 + 3);
    for (let j = 26; j < 29; j += 1) for (let i = 8; i < 11; i += 1) px.fill(0, (j * largura + i) * 3, (j * largura + i) * 3 + 3);
    return { px, largura, altura };
  }
  const em = (px, largura, i, j) => px[(j * largura + i) * 3];

  it('tapa o vazio grande com o tom médio do que tem dado e deixa a sombra pequena', () => {
    const { px, largura, altura } = mapa();
    const conta = preencherVazioSemDado(px, largura, altura, 3);
    expect(conta.tom).toEqual([120, 120, 120]);
    expect(em(px, largura, 5, 5)).toBe(120); // o norte inteiro
    expect(em(px, largura, 30, 19)).toBe(120); // a língua que invadia o sul
    expect(em(px, largura, 9, 27)).toBe(0); // a sombra de cratera fica
    expect(conta.preenchidos).toBe(conta.semDado - 9);
  });

  it('não toca um mapa sem vazio', () => {
    const { px, largura, altura } = mapa();
    px.fill(120);
    const antes = Buffer.from(px);
    const conta = preencherVazioSemDado(px, largura, altura, 3);
    expect(conta.preenchidos).toBe(0);
    expect(px.equals(antes)).toBe(true);
  });
});

describe('paraLatitudePlanetocentrica (a foto de Schenk em latitude planetográfica)', () => {
  // 2×180, 3 canais, linhas de 1°; o elipsoide de Mimas, k = (207,8/190,6)².
  const largura = 2;
  const altura = 180;
  const latitude = { sistema: 'planetografica', k: 1.1886 };
  const linhaDe = (px, j) => px[j * largura * 3];

  it('a cratera a 45,5° planetocêntricos, na foto a 50,4° planetográficos, cai na linha 44', () => {
    const g = (180 / Math.PI) * Math.atan(latitude.k * Math.tan((45.5 * Math.PI) / 180));
    const naFoto = Math.floor(90 - g);
    expect(naFoto).toBe(39);
    const px = Buffer.alloc(largura * altura * 3, 0);
    px.fill(255, naFoto * largura * 3, (naFoto + 1) * largura * 3);
    const saida = paraLatitudePlanetocentrica(px, largura, altura, 3, latitude);
    const linhas = Array.from({ length: altura }, (_, j) => linhaDe(saida, j));
    expect(linhas.indexOf(Math.max(...linhas))).toBe(44);
    expect(linhas[44]).toBeGreaterThan(200);
    // o mapa liso continua liso, polos inclusive: os pesos somam a faixa inteira
    const liso = paraLatitudePlanetocentrica(Buffer.alloc(largura * altura * 3, 77), largura, altura, 3, latitude);
    expect(liso.every((v) => v === 77)).toBe(true);
  });

  it('sem a declaração, os pixels saem os mesmos, byte a byte; declaração torta falha', () => {
    const px = Buffer.from(Array.from({ length: largura * altura * 3 }, (_, i) => (i * 37) % 256));
    const copia = Buffer.from(px);
    expect(paraLatitudePlanetocentrica(px, largura, altura, 3, undefined)).toBe(px);
    expect(px.equals(copia)).toBe(true);
    expect(() => paraLatitudePlanetocentrica(px, largura, altura, 3, { sistema: 'planetocentrica', k: 1 })).toThrow(/mal declarada/);
  });
});

describe('lerTabelasDaConfissao (itens 19 e 20: a nota e o selo saem do ASSETS.md)', () => {
  const doc = [
    '## A CONFISSÃO NA TELA — lido por máquina',
    '### a imagem (item 19)',
    '| corpo/canal | selo | nota |',
    '| --- | --- | --- |',
    '| titan/map | medido | só a névoa |',
    '### a forma (item 20)',
    '| corpo | selo | nota |',
    '| --- | --- | --- |',
    '| phobos | medido | elipsoide, sem malha |',
    '| janus | inventado | geometria esculpida por código |',
  ].join('\n');

  it('a forma traz o selo ao lado da nota, como a imagem', () => {
    const { imagem, forma } = lerTabelasDaConfissao(doc);
    expect(imagem.get('titan/map')).toEqual({ selo: 'medido', nota: 'só a névoa' });
    expect(forma.get('phobos')).toEqual({ selo: 'medido', nota: 'elipsoide, sem malha' });
    expect(forma.get('janus')).toEqual({ selo: 'inventado', nota: 'geometria esculpida por código' });
  });

  it('o canal misto traz as partes, com o selo no mais fraco delas; parte torta falha', () => {
    const comSelo = (selo) => doc.replace('| titan/map | medido |', `| titan/map | ${selo} |`);
    expect(lerTabelasDaConfissao(comSelo('medido 21 · derivado 41 · inventado 38')).imagem.get('titan/map')).toEqual({
      selo: 'inventado',
      nota: 'só a névoa',
      partes: { medido: 21, derivado: 41, inventado: 38 },
    });
    expect(lerTabelasDaConfissao(comSelo('medido 94,4 · derivado 0,6 · inventado 5')).imagem.get('titan/map').partes)
      .toEqual({ medido: 94.4, derivado: 0.6, inventado: 5 });
    const forma = lerTabelasDaConfissao(doc.replace('| phobos | medido |', '| phobos | medido 90 · derivado 10 |')).forma;
    expect(forma.get('phobos')).toMatchObject({ selo: 'derivado', partes: { medido: 90, derivado: 10 } });
    // o tier só continua sem partes
    expect(lerTabelasDaConfissao(doc).imagem.get('titan/map').partes).toBeUndefined();
    for (const [selo, porque] of [
      ['medido 50 · inventado 40', /somam 90/],
      ['inventado 38 · medido 62', /na ordem/],
      ['medido 60 · medido 40', /na ordem/],
      ['medido 90 · artístico 10', /"artístico 10"/],
      ['medido 0 · inventado 100', /é zero/],
      ['medido 100', /nem partes/],
      ['medido 21.5 · inventado 78.5', /"medido 21.5"/],
    ]) {
      expect(() => lerTabelasDaConfissao(comSelo(selo)), selo).toThrow(porque);
    }
  });

  it('a forma de um corpo que não existe falha, em vez de publicar calada', () => {
    const { forma } = lerTabelasDaConfissao(doc.replace('| janus |', '| jnaus |'));
    expect(() => conferirCorposDaForma(forma, new Set(['phobos', 'janus']))).toThrow(/"jnaus"/);
    expect(() => conferirCorposDaForma(forma, new Set(['phobos', 'jnaus']))).not.toThrow();
  });
});

describe('o que o manifesto leva à ficha fala com o visitante (R3)', () => {
  // Toda frase do manifesto — fonte, licença, atribuição, nota e forma —
  // passa por `bilingue`, que exige o par em EM_INGLES: o mapa é o conjunto
  // fechado do que pode chegar à tela, nas duas línguas.
  it('nenhuma frase cita script, número de item ou "esta casa"', () => {
    for (const [pt, en] of EM_INGLES) {
      for (const frase of [pt, en]) {
        expect(frase).not.toMatch(/\.mjs\b|\bitem \d|\bcasa\b|\bhouse\b/i);
      }
    }
  });
});
