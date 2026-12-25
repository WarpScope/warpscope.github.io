// Serve: lei — os ladrilhos da Lua: o código da altura e o passo que o chão liso do ladrilho manda, a limpeza das trilhas do laser que tira a listra e deixa a cratera, a borda da cor tirada do vizinho e a emenda laser/mosaico sem degrau
// Tudo sintético e pequeno; o LDEM real só entra pelo gerador, no terminal.
import { describe, expect, it } from 'vitest';
import { GRADE_DA_LUA } from '../../../src/lib/atlas/gradeDeLadrilhos.ts';
import { arredondaAltura, codificaDaLua, fundeAlbedo, ladrilhoDeCor, limpaAsTrilhas } from './lua-ladrilhos.mjs';

const [W, H] = [720, 360];
const linhaDaLat = (lat) => Math.round((90 - lat) * 2 - 0.5);

/** a maior diferença entre duas grades numa faixa de latitude */
function maiorDiferenca(a, b, de, ate) {
  let maior = 0;
  for (let j = linhaDaLat(ate); j <= linhaDaLat(de); j += 1) {
    for (let i = 0; i < W; i += 1) maior = Math.max(maior, Math.abs(a[j * W + i] - b[j * W + i]));
  }
  return maior;
}

describe('ladrilhos da Lua', () => {
  it('a altura é o código de 16 bits da fonte, sem conta, e fora dele recusa', () => {
    for (const c of [0, 255, 256, 41514, 65535]) {
      const [r, g] = codificaDaLua(c);
      expect(r * 256 + g).toBe(c);
    }
    expect(() => codificaDaLua(65536)).toThrow(/16 bits/);
    expect(() => codificaDaLua(1.5)).toThrow(/16 bits/);
  });

  it('o passo da altura sai do chão liso: meio metro no mar, 5 m na serra, um canto plano basta para afinar', () => {
    const P = GRADE_DA_LUA.pxDoLadrilho + 2;
    const l = { nivel: 3, linha: 15, coluna: 0 };
    const ladrilho = (altura) => {
      const rgba = new Uint8Array(4 * P * P);
      const codigos = Array.from({ length: P * P }, (_, k) => Math.round(altura(k % P, Math.floor(k / P))));
      codigos.forEach((c, k) => rgba.set([...codificaDaLua(c), 0, 255], 4 * k));
      return { codigos, saida: arredondaAltura(rgba, l) };
    };
    const serra = (i, j) => 20000 + 900 * Math.sin(i / 9) * Math.cos(j / 9);
    const casos = [
      [() => 20000, 1],
      [serra, 10],
      [(i, j) => (i < 122 && j < 82 ? 20000 : serra(i, j)), 1],
    ];
    for (const [altura, passo] of casos) {
      const { codigos, saida } = ladrilho(altura);
      let erro = 0;
      const passos = new Set();
      for (let k = 0; k < P * P; k += 1) {
        passos.add(saida[4 * k + 2]);
        erro = Math.max(erro, Math.abs((saida[4 * k] * 256 + saida[4 * k + 1]) * passo - codigos[k]));
      }
      expect([...passos]).toEqual([passo]);
      expect(erro).toBeLessThanOrEqual(passo / 2);
    }
  });

  it('a limpeza tira a listra de coluna em coluna e deixa a encosta e a cratera como vieram', () => {
    const limpo = new Uint16Array(W * H);
    const riscado = new Uint16Array(W * H);
    for (let j = 0; j < H; j += 1) {
      for (let i = 0; i < W; i += 1) {
        const cratera = -800 * Math.exp(-(((i - 300) ** 2 + (j - 180) ** 2) / (2 * 8 * 8)));
        const k = j * W + i;
        limpo[k] = Math.round(20000 + 1000 * Math.sin((2 * Math.PI * i) / W) + 5 * j + cratera);
        riscado[k] = limpo[k] + (i % 2 ? 60 : 0);
      }
    }
    // a listra inteira (60) vira a média dela (30), igual em todas as colunas
    const saida = limpaAsTrilhas(riscado, W, H).map((v) => v - 30);
    expect(maiorDiferenca(saida, limpo, -5, 5)).toBeLessThanOrEqual(8); // 1 % da cratera, longe dos 60 da listra
  });

  it('perto do polo cada linha vale a largura de um texel no chão: ruído de coluna some e um plano segue plano', () => {
    const chao = new Uint16Array(W * H);
    for (let j = 0; j < H; j += 1) {
      const colat = ((j + 0.5) * Math.PI) / H;
      for (let i = 0; i < W; i += 1) {
        const plano = 3000 * Math.sin(colat) * Math.cos((2 * Math.PI * (i + 0.5)) / W);
        chao[j * W + i] = Math.round(20000 + plano + ((i * 7919) % 101) - 50);
      }
    }
    const saida = limpaAsTrilhas(chao, W, H);
    for (const j of [0, 1, 3]) {
      const colat = ((j + 0.5) * Math.PI) / H;
      for (let i = 0; i < W; i += 1) {
        expect(Math.abs(saida[j * W + i] - 20000 - 3000 * Math.sin(colat) * Math.cos((2 * Math.PI * (i + 0.5)) / W))).toBeLessThan(12);
      }
    }
    expect(saida).toHaveLength(W * H);
  });

  it('a borda da cor é o texel do vizinho, também na volta de ±180°', () => {
    const grade = { ...GRADE_DA_LUA, pxDoLadrilho: 8 };
    const [w, h] = [64, 32];
    const mapa = { w, h, dados: Float32Array.from({ length: w * h }, (_, k) => ((k * 2654435761) >>> 0) % 997 / 997) };
    const P = 10;
    const texel = (rgb, i, j) => Array.from(rgb.subarray(3 * (j * P + i), 3 * (j * P + i) + 3));
    const de = (coluna) => ladrilhoDeCor(mapa, { nivel: 0, linha: 1, coluna }, [1, 0.9, 0.8], grade);
    const [ultimo, primeiro] = [de(7), de(0)];
    for (let j = 0; j < P; j += 1) {
      expect(texel(ultimo, P - 1, j)).toEqual(texel(primeiro, 1, j));
      expect(texel(primeiro, 0, j)).toEqual(texel(ultimo, P - 2, j));
    }
  });

  it('o laser entra na escala do mosaico: um chão igual nos dois não muda ao cruzar os 50–58°', () => {
    const [w, h] = [72, 36];
    const verdade = Float32Array.from({ length: w * h }, (_, k) => 0.1 + 0.05 * Math.sin((k % w) / 5));
    // além de 58° o mosaico traz o brilho errado da NASA; o laser mede o mesmo chão noutra escala
    const wac = verdade.map((v, k) => (Math.abs(90 - ((Math.floor(k / w) + 0.5) * 180) / h) > 58 ? v * 1.25 : v));
    const { albedo } = fundeAlbedo({ dados: wac, w, h }, { dados: verdade.map((v) => 3 * v + 0.2), w, h });
    albedo.dados.forEach((v, k) => expect(v).toBeCloseTo(verdade[k], 4));
  });
});
