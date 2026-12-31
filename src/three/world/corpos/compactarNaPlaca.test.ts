import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { daParaCompactar, niveisDaFaixa, niveisEmBlocos } from './compactarNaPlaca';

describe('compactarNaPlaca — o mapa de cor em BC7', () => {
  it.each([
    [8192, 4096, 512],
    [4096, 2048, 1024],
    [16384, 8192, 256],
  ])('%i×%i em faixas de %i: os níveis em fila, e cada faixa com fileiras inteiras de blocos', (largura, altura, linhas) => {
    const niveis = niveisEmBlocos(largura, altura);
    const faixas = altura / linhas;
    const ultimo = niveis[niveis.length - 1]!;
    expect([ultimo.largura, ultimo.altura]).toEqual([1, 1]);
    let inicio = 0;
    for (const n of niveis) {
      expect(n.inicio).toBe(inicio);
      inicio += Math.ceil(n.largura / 4) * Math.ceil(n.altura / 4) * 16;
    }
    // a costura entre faixas cai sempre entre dois blocos, e a cauda se monta por linhas inteiras
    const naFaixa = niveisDaFaixa(linhas);
    for (const n of niveis.slice(0, naFaixa)) expect((n.altura / faixas) % 4).toBe(0);
    expect(Number.isInteger(niveis[naFaixa]!.altura / faixas)).toBe(true);
  });

  it('só o mapa de cor em potência de dois, e só onde a placa lê BC7', () => {
    const placa = (tem: boolean) => ({ extensions: { has: () => tem } });
    const mapa = (width: number, height: number, cor = true) => {
      const t = new THREE.Texture({ width, height } as HTMLImageElement);
      if (cor) t.colorSpace = THREE.SRGBColorSpace;
      return t;
    };
    expect(daParaCompactar(placa(true), mapa(8192, 4096))).toBe(true);
    expect(daParaCompactar(placa(true), mapa(8192, 4096, false))).toBe(false); // relevo é direção
    expect(daParaCompactar(placa(true), mapa(5926, 2963))).toBe(false); // Plutão
    expect(daParaCompactar(placa(false), mapa(8192, 4096))).toBe(false); // o iPhone
    expect(daParaCompactar({}, mapa(8192, 4096))).toBe(false); // a suíte, sem placa
  });
});
