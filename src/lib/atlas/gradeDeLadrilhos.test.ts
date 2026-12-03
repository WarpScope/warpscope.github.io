// Serve: lei — grade do GIBS, seleção pela câmera e orçamento de texturas.
import { describe, expect, it } from 'vitest';
import {
  GRADE_GIBS_4326 as grade,
  OrcamentoLRU,
  ancestral,
  chaveDoLadrilho,
  direcaoDe,
  filhos,
  janelaNoAncestral,
  janelaNoGlobo,
  limitesDoLadrilho,
  matrizDoNivel,
  selecionarLadrilhos,
  texelNaTela,
  type VistaDosLadrilhos,
} from './gradeDeLadrilhos';

const ladrilho = { nivel: 7, linha: 40, coluna: 80 };
const relevoMaximo = 0.0014;
const DEG = Math.PI / 180;
const tangenteVertical = Math.tan(29 * DEG);

function vistaNoNadir(distancia: number, lon = 1.125, lat = -1.125): VistaDosLadrilhos {
  const [x, y, z] = direcaoDe(lon, lat);
  return {
    posicao: [x * distancia, y * distancia, z * distancia],
    eixo: [-x, -y, -z],
    meioAngulo: Math.atan(tangenteVertical * Math.hypot(1, 16 / 9)),
    pxPorRadiano: 1440 / (2 * tangenteVertical),
  };
}

describe('a grade do GIBS', () => {
  it('segue as matrizes dos níveis 0 a 8 do GetCapabilities', () => {
    const matrizes = [[2, 1], [3, 2], [5, 3], [10, 5], [20, 10], [40, 20], [80, 40], [160, 80], [320, 160]];
    for (const [nivel, [colunas, linhas]] of matrizes.entries()) {
      expect(matrizDoNivel(grade, nivel), `nível ${nivel}`).toEqual({ colunas, linhas });
    }
  });

  it('mede os limites em graus e recorta as bordas do globo', () => {
    expect(limitesDoLadrilho(grade, ladrilho)).toEqual({ oeste: 0, leste: 2.25, norte: 0, sul: -2.25 });
    expect(limitesDoLadrilho(grade, { nivel: 0, linha: 0, coluna: 1 })).toEqual({
      oeste: 108, leste: 180, norte: 90, sul: -90,
    });
  });

  it('cobre exatamente o pai com quatro filhos e para no nível máximo', () => {
    const pai = ancestral(ladrilho, 6);
    const { oeste, leste, norte, sul } = limitesDoLadrilho(grade, pai);
    const meioLon = (oeste + leste) / 2;
    const meioLat = (norte + sul) / 2;
    expect(filhos(grade, pai).map((l) => limitesDoLadrilho(grade, l))).toEqual([
      { oeste, leste: meioLon, norte, sul: meioLat },
      { oeste: meioLon, leste, norte, sul: meioLat },
      { oeste, leste: meioLon, norte: meioLat, sul },
      { oeste: meioLon, leste, norte: meioLat, sul },
    ]);
    expect(filhos(grade, ladrilho)).toEqual([]);
  });

  it('acha o avô e põe o v das janelas para o norte', () => {
    const avo = ancestral(ladrilho, 5);
    expect(chaveDoLadrilho(avo)).toBe('5/10/20');
    expect(janelaNoAncestral(ladrilho, avo)).toEqual({
      desvioU: 0, desvioV: 0.75, escalaU: 0.25, escalaV: 0.25,
    });
    expect(janelaNoAncestral(ladrilho, ladrilho)).toEqual({
      desvioU: 0, desvioV: 0, escalaU: 1, escalaV: 1,
    });
    expect(janelaNoGlobo(grade, ladrilho)).toEqual({
      desvioU: 0.5, desvioV: 0.4875, escalaU: 0.00625, escalaV: 0.0125,
    });
  });

  it('segue o u da SphereGeometry e põe o polo norte em +y', () => {
    for (const lon of [-135, -45, 45, 135]) {
      const [x, , z] = direcaoDe(lon, 23);
      const u = (Math.atan2(z, -x) / (2 * Math.PI) + 1) % 1;
      expect(u, `longitude ${lon}°`).toBeCloseTo((lon + 180) / 360, 12);
    }
    const [x, y, z] = direcaoDe(0, 90);
    expect(x).toBeCloseTo(0, 12);
    expect(y).toBeCloseTo(1, 12);
    expect(z).toBeCloseTo(0, 12);
  });
});

describe('a seleção pela câmera', () => {
  it('prioriza o nadir, respeita o horizonte e não sobrepõe folhas', () => {
    const vista = vistaNoNadir(1.1);
    const { ladrilhos } = selecionarLadrilhos(grade, vista, { maxLadrilhos: 1000, relevoMaximo });
    expect(ladrilhos[0]).toEqual(ladrilho);
    const chaves = new Set(ladrilhos.map(chaveDoLadrilho));
    const horizonte = Math.acos(1 / 1.1) + Math.acos(1 / (1 + relevoMaximo));
    const angulo = (lonA: number, latA: number, lonB: number, latB: number) => Math.acos(
      Math.sin(latA * DEG) * Math.sin(latB * DEG)
      + Math.cos(latA * DEG) * Math.cos(latB * DEG) * Math.cos((lonA - lonB) * DEG)
    );

    for (const l of ladrilhos) {
      const chave = chaveDoLadrilho(l);
      const { oeste, leste, norte, sul } = limitesDoLadrilho(grade, l);
      const lon = (oeste + leste) / 2;
      const lat = (norte + sul) / 2;
      const borda = [
        [oeste, norte], [lon, norte], [leste, norte], [oeste, lat],
        [leste, lat], [oeste, sul], [lon, sul], [leste, sul],
      ];
      const raio = Math.max(...borda.map(([lonB, latB]) => angulo(lon, lat, lonB, latB)));
      expect(angulo(lon, lat, 1.125, -1.125), chave).toBeLessThanOrEqual(horizonte + raio + 1e-12);
      for (let nivel = grade.nivelRaiz; nivel < l.nivel; nivel += 1) {
        expect(chaves.has(chaveDoLadrilho(ancestral(l, nivel))), chave).toBe(false);
      }
    }
  });

  it('fica nas raízes a 20 raios', () => {
    const { ladrilhos } = selecionarLadrilhos(grade, vistaNoNadir(20), { maxLadrilhos: 1000, relevoMaximo });
    expect(ladrilhos.length).toBeGreaterThan(0);
    expect(ladrilhos.every((l) => l.nivel === grade.nivelRaiz)).toBe(true);
  });

  it('afrouxa o limiar para caber em 40 folhas', () => {
    const { ladrilhos, limiarUsado } = selecionarLadrilhos(grade, vistaNoNadir(1.1), { maxLadrilhos: 40, relevoMaximo });
    expect(ladrilhos.length).toBeLessThanOrEqual(40);
    expect(limiarUsado).toBeGreaterThan(1);
  });

  it('termina mesmo com limiar zero e teto apertado', () => {
    const { ladrilhos } = selecionarLadrilhos(grade, vistaNoNadir(1.1), { limiarPx: 0, maxLadrilhos: 40, relevoMaximo });
    expect(ladrilhos.length).toBeLessThanOrEqual(40);
  });

  it('mantém a conta finita com a câmera a um raio exato', () => {
    const vista = vistaNoNadir(1, 0, 0);
    const { ladrilhos, limiarUsado } = selecionarLadrilhos(grade, vista, { maxLadrilhos: 1000, relevoMaximo });
    expect(ladrilhos.length).toBeGreaterThan(0);
    expect(Number.isFinite(limiarUsado)).toBe(true);
    expect(ladrilhos.every((l) => Number.isFinite(texelNaTela(grade, l, vista, relevoMaximo)))).toBe(true);
  });

  it('refina em órbita baixa com a distância até o ladrilho', () => {
    const vista = vistaNoNadir(1.064);
    const { ladrilhos, limiarUsado } = selecionarLadrilhos(grade, vista, { maxLadrilhos: 100000, relevoMaximo });
    expect(limiarUsado).toBe(1);
    expect(ladrilhos).toContainEqual(ladrilho);
    const texelDaRaiz = texelNaTela(grade, ancestral(ladrilho, grade.nivelRaiz), vista, relevoMaximo);
    expect(Number.isFinite(texelDaRaiz)).toBe(true);
    expect(texelDaRaiz).toBeLessThan(1000);
    for (const l of ladrilhos.filter((l) => l.nivel < grade.nivelMaximo)) {
      expect(texelNaTela(grade, l, vista, relevoMaximo), chaveDoLadrilho(l)).toBeLessThanOrEqual(1);
    }
  });

  it('refina até o nível 7 dos dois lados do antimeridiano', () => {
    const { ladrilhos } = selecionarLadrilhos(grade, vistaNoNadir(1.1, 179.5, 0), { maxLadrilhos: 1000, relevoMaximo });
    const colunasDetalhadas = ladrilhos.filter((l) => l.nivel === 7).map((l) => l.coluna);
    expect(colunasDetalhadas).toContain(0);
    expect(colunasDetalhadas).toContain(159);
  });
});

describe('OrcamentoLRU', () => {
  it('despeja por último uso, protege o quadro atual e substitui sem duplicar bytes', () => {
    const cache = new OrcamentoLRU(40);
    expect(cache.usar('a', 0)).toBe(false);
    expect(cache.guardar('a', 10, 0)).toEqual([]);
    cache.guardar('b', 10, 1);
    cache.guardar('c', 10, 1);
    cache.guardar('d', 10, 0);
    expect(cache.usar('a', 2)).toBe(true);
    expect(cache.guardar('nova', 30, 3)).toEqual(['d', 'b', 'c']);

    expect(cache.guardar('outra', 15, 3)).toBeNull();
    expect(cache.bytes).toBe(40);
    expect(cache.tem('a')).toBe(true);
    expect(cache.tem('nova')).toBe(true);
    expect(cache.tem('outra')).toBe(false);

    expect(cache.guardar('nova', 25, 4)).toEqual([]);
    expect(cache.bytes).toBe(35);
    cache.soltar('nova');
    expect(cache.tem('nova')).toBe(false);
    expect(cache.bytes).toBe(10);
  });
});
