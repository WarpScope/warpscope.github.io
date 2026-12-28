// Serve: chão — as cobranças da capa acesa e da tela final do filme-smoke reprovam o que devem, sem subir Chrome
// As contas PURAS da cobrança da capa (destravar, 22/11/2026, item xvii). O
// juiz inteiro abre o app e não roda aqui; o que decide o veredito roda. Os
// números dos casos são os MEDIDOS na capa a 1200×900 (q=cinema, pt-BR):
// a ponta com o conserto (c88ecf0a) e a cópia sem ele (92740eaa).
import { describe, it, expect } from 'vitest';
import { textoDoEncerramento } from '../../src/components/encerramento';
import { contarNoLugar, julgarCapaAcesa, julgarEncerramento, medirQuadroDaCapa } from './filme-smoke.mjs';

const ACESA = {
  inicio: { luz: 89.2, estrelas: 95, relogio: 2.04, solPx: 672.3 },
  fim: { luz: 88.5, estrelas: 146, relogio: 40.52, solPx: 672.3 },
};

describe('o veredito da capa', () => {
  it('passa a capa que ficou acesa depois de 40 s de Sol', () => {
    expect(julgarCapaAcesa(ACESA)).toEqual([]);
  });

  it('reprova o apagão medido sem o conserto: a luz cai à da poeira e as estrelas somem', () => {
    const f = julgarCapaAcesa({ ...ACESA, fim: { luz: 9.0, estrelas: 0, relogio: 40.51, solPx: 672.3 } });
    expect(f).toHaveLength(2);
    expect(f[0]).toContain('a luz do quadro caiu');
    expect(f[1]).toContain('as estrelas caíram');
  });

  it('reprova o relógio parado (o shot=1), que passaria sem ter visto a ejeção', () => {
    const parado = { ...ACESA.inicio, relogio: 0 };
    expect(julgarCapaAcesa({ inicio: parado, fim: parado })).toEqual([
      expect.stringContaining('o relógio do Sol não andou'),
    ]);
  });
});

describe('o veredito da capa das Três Marias (desde 28/12)', () => {
  // medida a 1200×900 no filme que abre em Órion: Sol a 55,6 pc, sem ejeção
  const CAPA = {
    inicio: { luz: 15.2, estrelas: 58, relogio: 2.05, solPx: 0, trio: 3 },
    fim: { luz: 15.2, estrelas: 56, relogio: 40.55, solPx: 0, trio: 3 },
  };
  const julgar = (muda = {}) => julgarCapaAcesa({ cena: 'capa', ...CAPA, ...muda });

  it('passa a capa acesa com o trio à vista, e a mesma leitura não serve de prova do Sol', () => {
    expect(julgar()).toEqual([]);
    expect(julgarCapaAcesa(CAPA)).toEqual([expect.stringContaining('o Sol não está grande')]);
  });

  it('reprova a cena errada, o apagão e o relógio parado', () => {
    expect(julgar({ inicio: { ...CAPA.inicio, trio: 0 }, fim: { ...CAPA.fim, trio: 0 } })).toEqual([
      expect.stringContaining('as Três Marias não estão à vista'),
    ]);
    expect(julgar({ fim: { luz: 0, estrelas: 0, relogio: 40.55, solPx: 0, trio: 0 } })).toHaveLength(3);
    expect(julgar({ fim: CAPA.inicio })).toEqual([expect.stringContaining('o relógio da capa não andou')]);
  });
});

describe('a medida do quadro', () => {
  it('acha a estrela onde ela se projeta, e só ali', () => {
    const W = 40, H = 20, C = 3;
    const data = new Uint8Array(W * H * C).fill(8);
    data.fill(200, (5 * W + 5) * C, (5 * W + 5) * C + C);
    expect(contarNoLugar(data, W, H, C, [{ x: 6.6, y: 4.2 }, { x: 25, y: 5 }, { x: -50, y: 5 }])).toBe(1);
  });

  it('conta os pontos fora do Sol e não conta o brilho difuso nem o que está no disco', () => {
    const W = 40, H = 20, C = 3;
    const data = new Uint8Array(W * H * C).fill(8);
    const pinta = (x, y, v) => data.fill(v, (y * W + x) * C, (y * W + x) * C + C);
    pinta(5, 5, 200); pinta(12, 14, 120); pinta(20, 5, 90); // três estrelas
    pinta(33, 10, 200); // no disco do Sol (centro 33,10, raio 4)
    for (let x = 4; x < 16; x++) pinta(x, 10, 60); // uma faixa larga: sem anel escuro, não é estrela
    const m = medirQuadroDaCapa(data, W, H, C, { x: 33, y: 10, raioPx: 4 });
    expect(m.estrelas).toBe(3);
    expect(m.luz).toBeGreaterThan(8);
  });
});

describe('o veredito da tela final do galáctico', () => {
  // as caixas são as medidas no pacote a 1200×900, em 28/12
  const peca = (papel, texto, x0, y0, x1, y1) => ({ papel, texto, op: 1, caixa: { x0, y0, x1, y1 }, cortada: false, coberta: false });
  const CODA = peca('coda', 'de volta a casa', 542, 305, 658, 319);
  const BOTOES = [
    peca('botao', 'Reviver a viagem', 410, 543, 558, 595),
    peca('botao', 'Ficar neste céu', 570, 543, 686, 595),
    peca('botao', 'Voo livre', 698, 543, 791, 595),
  ];
  const LINHA = peca('linha', 'O céu também conta onde estamos.', 277, 396, 923, 442);
  const CREDITO = peca('credito', 'Posições de catálogo e reconstrução da Via Láctea', 430, 468, 770, 485);
  const julgar = (...meio) => julgarEncerramento({ largura: 1200, altura: 900, pecas: [CODA, ...meio, ...BOTOES] }, 'pt');

  it('passa a frase e o crédito do corte vigente, e só na língua pedida', () => {
    expect(julgar(LINHA, CREDITO)).toEqual([]);
    const outra = julgarEncerramento({ largura: 1200, altura: 900, pecas: [CODA, LINHA, CREDITO, ...BOTOES] }, 'en');
    expect(outra.map((x) => x.split(':')[0])).toEqual(['coda', 'botao', 'linha', 'credito']);
  });

  it('reprova texto vazio, outra frase, frase a mais e crédito ausente ou pela metade', () => {
    expect(julgar({ ...LINHA, texto: '' }, CREDITO)).not.toEqual([]);
    expect(julgar(CREDITO)).toEqual([expect.stringContaining('linha: “—”')]);
    expect(julgar({ ...LINHA, texto: 'Toda estrela é um lugar.' }, CREDITO)).toEqual([expect.stringContaining('linha: ')]);
    expect(julgar(LINHA, peca('linha', 'E mais uma.', 500, 445, 700, 465), CREDITO)).toEqual([expect.stringContaining('linha: ')]);
    expect(julgar(LINHA)).toEqual([expect.stringContaining('credito: “—”')]);
    expect(julgar(LINHA, { ...CREDITO, texto: 'Posições de catálogo' })).toEqual([expect.stringContaining('credito: ')]);
  });

  it('reprova a peça apagada, cortada, coberta, fora da tela ou em cima de um botão', () => {
    expect(julgar(LINHA, { ...CREDITO, op: 0.4 })).toEqual([expect.stringContaining('não está à vista')]);
    expect(julgar({ ...LINHA, cortada: true }, CREDITO)).toEqual([expect.stringContaining('está cortada')]);
    expect(julgar(LINHA, { ...CREDITO, coberta: true })).toEqual([expect.stringContaining('está coberta')]);
    expect(julgar({ ...LINHA, caixa: { ...LINHA.caixa, x0: -40 } }, CREDITO)).toEqual([expect.stringContaining('sai da tela')]);
    expect(julgar(LINHA, { ...CREDITO, caixa: { x0: 430, y0: 530, x1: 550, y1: 547 } })).toEqual([
      expect.stringContaining('fica em cima de botao “Reviver a viagem”'),
    ]);
  });

  // o texto da citação sai do próprio app, que ainda sabe encená-la
  const { linhas, credito, fonte, rodape } = textoDoEncerramento({ citacao: true, rodape: 'hud.fim.rodape' });
  const citar = (t) => julgar(
    ...t.linhas.map((l, i) => peca('linha', l, 400, 330 + i * 30, 800, 355 + i * 30)),
    ...(t.credito ? [peca('credito', t.credito, 500, 468, 700, 485)] : []),
    ...(t.fonte ? [peca('fonte', t.fonte, 500, 490, 700, 505)] : []),
    ...(t.rodape ? [peca('rodape', t.rodape, 300, 510, 900, 525)] : [])
  );
  const INTEIRA = { linhas, credito, fonte, rodape };

  it('a citação do formato antigo só passa com as aspas, a atribuição, a fonte e o selo', () => {
    expect(citar(INTEIRA)).toEqual([]);
    expect(citar({ ...INTEIRA, linhas: linhas.map((l) => l.replace('”', '')) })).toEqual(['a citação não fecha as aspas']);
    expect(citar({ ...INTEIRA, linhas: linhas.map((l) => l.replace(/[“”]/g, '')) })).toHaveLength(2);
    expect(citar({ ...INTEIRA, linhas: linhas.slice(1) })).toEqual([expect.stringContaining('não abre com')]);
    expect(citar({ ...INTEIRA, credito: undefined })).toEqual([expect.stringContaining('credito: “—”')]);
    expect(citar({ ...INTEIRA, fonte: undefined })).toEqual([expect.stringContaining('fonte: “—”')]);
    expect(citar({ ...INTEIRA, rodape: undefined })).toEqual([expect.stringContaining('rodape: “—”')]);
    // e o crédito do corte vigente não serve de atribuição
    expect(citar({ ...INTEIRA, credito: CREDITO.texto, fonte: undefined })).toHaveLength(2);
  });
});
