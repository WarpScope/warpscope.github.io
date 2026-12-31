// Serve: chão — o ar dos quatro mundos continua o das medidas publicadas e não pisca longe
import { describe, expect, it } from 'vitest';
import { AR_DOS_MUNDOS, bordaDoAr, corDoDifuso, filtrarPeloAr } from './arDosMundos';
import { massaDeArDeChapman } from './arMedido';
import { BODY_AXES } from './iauOrientation';
import { alvoDoMapa } from './reguaDosMapas';

const nova = () => ({ altura: 0, zNaBeira: 0, forca: 1, raioDoTopo: 1 });
const alturaEmRaios = (id: string) => AR_DOS_MUNDOS[id].alturaKm / BODY_AXES[id][0];

describe('o ar dos quatro mundos', () => {
  it('a névoa de Plutão brilha na borda como a tabela 4 de Cheng 2017 (607 nm), a ±50 %', () => {
    // névoa rala: I/F = fase/4 × coluna da visada (vermelho e verde cercam os 607 nm)
    const ar = AR_DOS_MUNDOS.pluto;
    const lobo = (g: number, c: number) => (1 - g * g) / (1 + g * g - 2 * g * c) ** 1.5;
    const brilho = (fase: number, cor: number) => {
      const c = -Math.cos((fase * Math.PI) / 180);
      const coluna = 2 * ar.tau[cor] * massaDeArDeChapman(1 / alturaEmRaios('pluto'), 0);
      return ((ar.frente[cor] * lobo(ar.gFrente, c) + ar.resto[cor] * lobo(ar.gResto, c)) / 4) * coluna;
    };
    for (const [fase, medido] of [[20, 0.02], [67, 0.014], [148, 0.05], [167, 0.3]]) {
      const modelo = (brilho(fase, 0) + brilho(fase, 1)) / 2;
      expect(modelo / medido, `fase ${fase}°`).toBeGreaterThan(0.5);
      expect(modelo / medido, `fase ${fase}°`).toBeLessThan(1.5);
    }
    // azul contra o Sol; de frente a fonte dá 0,02 nas duas cores, com um algarismo só
    expect(brilho(167, 2) / brilho(167, 0)).toBeGreaterThan(2);
    expect(brilho(20, 2) / brilho(20, 0)).toBeLessThan(1.25);
  });

  it('a borda opaca de Titã cai entre as medidas da Pioneer e da Cassini, mais alta no azul', () => {
    const { tau, alturaKm } = AR_DOS_MUNDOS.titan;
    const rasante = 2 * massaDeArDeChapman(1 / alturaEmRaios('titan'), 0);
    const [r, , b] = tau.map((t) => alturaKm * Math.log((t * rasante) / 0.56));
    expect(r).toBeGreaterThan(225);
    expect(b).toBeGreaterThan(r);
    expect(b).toBeLessThan(350);
  });

  it('o difuso é a média medida do mapa: a mesma luminância e a mesma cor da régua', () => {
    for (const id of ['venus', 'mars', 'titan']) {
      const [r, g, b] = corDoDifuso(id);
      const { p0, RG, BG } = alvoDoMapa(id);
      expect(0.2126 * r + 0.7152 * g + 0.0722 * b).toBeCloseTo(p0, 6);
      expect([r / g, b / g]).toEqual([expect.closeTo(RG, 6), expect.closeTo(BG, 6)]);
    }
  });

  it('a névoa apaga a fonte que passa atrás dela, primeiro o azul, e solta a que passa por cima', () => {
    // câmera a 3 raios de Titã, a visada passando a `km` do chão
    const atras = (km: number, raioAngular = 0): number[] => {
      const seno = (1 + km / BODY_AXES.titan[0]) / 3;
      const luz: [number, number, number] = [1, 1, 1];
      filtrarPeloAr('titan', { x: 0, y: 0, z: 3 }, { x: seno, y: 0, z: -Math.sqrt(1 - seno * seno) }, raioAngular, luz);
      return luz;
    };
    for (const v of atras(150)) expect(v).toBeLessThan(0.01);
    const [r, g, b] = atras(330);
    expect(r).toBeGreaterThan(g);
    expect(g).toBeGreaterThan(b);
    expect(atras(1000)).toEqual([1, 1, 1]);
    // atrás da câmera não há névoa; dentro dela, a pino, sobra parte da luz
    const luz: [number, number, number] = [1, 1, 1];
    filtrarPeloAr('titan', { x: 0, y: 0, z: 3 }, { x: 0, y: 0, z: 1 }, 0, luz);
    expect(luz).toEqual([1, 1, 1]);
    filtrarPeloAr('titan', { x: 0, y: 0, z: 1.08 }, { x: 0, y: 0, z: 1 }, 0, luz);
    expect(luz[1]).toBeGreaterThan(0.3);
    expect(luz[1]).toBeLessThan(0.95);
  });

  it('a borda menor que um pixel é alargada sem mudar a luz somada; de perto fica a medida', () => {
    for (const id of Object.keys(AR_DOS_MUNDOS)) {
      const h = alturaEmRaios(id);
      const luz = (raioPx: number) => {
        const b = bordaDoAr(id, raioPx, nova());
        const rasante = 2 * AR_DOS_MUNDOS[id].tau[1] * massaDeArDeChapman(1 / h, 0);
        let soma = 0;
        for (let i = 0; i < 4000; i++) {
          const x = ((i + 0.5) / 4000) * (b.raioDoTopo - 1);
          soma += b.forca * (1 - Math.exp(-rasante * Math.exp(-(b.zNaBeira + x / b.altura))));
        }
        return (soma / 4000) * (b.raioDoTopo - 1);
      };
      const perto = bordaDoAr(id, 1e4, nova());
      expect([perto.altura, perto.zNaBeira, perto.forca]).toEqual([h, 0, 1]);
      expect(bordaDoAr(id, 20, nova()).altura * 20).toBeGreaterThanOrEqual(0.7 - 1e-9);
      for (const raioPx of [20, 100, 280]) expect(luz(raioPx) / luz(1e4), `${id} ${raioPx} px`).toBeCloseTo(1, 1);
    }
  });
});
