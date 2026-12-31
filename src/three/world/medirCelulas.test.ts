// Serve: chão — as medidas das células que o worker da carga tira são bit a bit as que a Galaxy tirava na thread
import { describe, expect, it, vi } from 'vitest';

describe('medirCelulas (fase7: as células saem do worker)', () => {
  it('a galáxia de partículas num nível pequeno dá as mesmas medidas, byte a byte, que a varredura antiga do construtor', async () => {
    vi.stubGlobal('window', { location: { search: '' } });
    const { GAL, EZ } = await import('./baseGalactica');
    const g = await import('./geradorDaGalaxia');
    const { bright, brightCount: n } = g.buildGalaxy(20260730, undefined, 0.05, true);

    // a referência: `Galaxy.celulasDoBuffer` como era em e613fd83, letra por letra
    const inicio: number[] = [];
    const total: number[] = [];
    const chaves: number[] = [];
    let chaveAtual = -1;
    for (let i = 0; i < n; i++) {
      const c = g.celulaDaParticula(bright, i);
      if (c !== chaveAtual) {
        inicio.push(i);
        total.push(0);
        chaves.push(c);
        chaveAtual = c;
      }
      total[total.length - 1]++;
    }
    const D = inicio.length;
    const sigma = new Float32Array(D);
    const zMin = new Float32Array(D);
    const zMax = new Float32Array(D);
    const sigmaZ = new Float32Array(D);
    const caixa = new Float32Array(D * 6);
    const lado = new Float32Array(D);
    for (let d = 0; d < D; d++) {
      let sz = 0, sz2 = 0, zl0 = Infinity, zl1 = -Infinity;
      let x0 = Infinity, y0 = Infinity, z0 = Infinity;
      let x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
      for (let i = inicio[d], fim = inicio[d] + total[d]; i < fim; i++) {
        const o = i * 8;
        const x = bright[o], y = bright[o + 1], z = bright[o + 2];
        const zl = (x - GAL.GC_POS.x) * EZ.x + (y - GAL.GC_POS.y) * EZ.y + (z - GAL.GC_POS.z) * EZ.z;
        sz += zl;
        sz2 += zl * zl;
        zl0 = Math.min(zl0, zl);
        zl1 = Math.max(zl1, zl);
        x0 = Math.min(x0, x); y0 = Math.min(y0, y); z0 = Math.min(z0, z);
        x1 = Math.max(x1, x); y1 = Math.max(y1, y); z1 = Math.max(z1, z);
      }
      const m = sz / total[d];
      zMin[d] = zl0;
      zMax[d] = zl1;
      sigmaZ[d] = Math.sqrt(Math.max(sz2 / total[d] - m * m, 0));
      lado[d] = g.ladoDaChave(chaves[d]);
      sigma[d] = chaves[d] === g.CELULAS_DA_GRADE ? 0 : total[d] / (lado[d] * lado[d]);
      caixa.set([x0, y0, z0, x1, y1, z1], d * 6);
    }
    const antigo = {
      inicio: Int32Array.from(inicio), total: Int32Array.from(total), chaves: Int32Array.from(chaves),
      sigma, zMin, zMax, sigmaZ, caixa, lado,
    };

    const novo = g.medirCelulas(bright, n);
    const bytes = (a: ArrayBufferView) => new Uint8Array(a.buffer, a.byteOffset, a.byteLength);
    for (const k of Object.keys(antigo) as (keyof typeof antigo)[]) {
      expect(bytes(novo[k]), k).toEqual(bytes(antigo[k]));
    }
    expect(novo.total.reduce((s, t) => s + t, 0)).toBe(n);
    expect(D).toBeGreaterThan(100);
    console.info(`[medirCelulas] ${D} células, ${n} partículas comparadas`);
    vi.unstubAllGlobals();
  }, 120_000);

  it('na placa o lugar e o tamanho seguem inteiros e a cor e o alfa ficam a 0,1 % do valor', async () => {
    vi.stubGlobal('window', { location: { search: '' } });
    const g = await import('./geradorDaGalaxia');
    const { DataUtils } = await import('three');
    const bright = Float32Array.of(0, 0, 0, 1, 1, 1, 4, 1, -8178.25, 20.5, 31000.125, 0.256, 0.994, 1.833, 5004.0625, 23.36);
    const { lugar, cor } = g.paraAPlaca({ bright, brightCount: 2 });
    expect([...lugar.subarray(4)]).toEqual([-8178.25, 20.5, 31000.125, 5004.0625]);
    [0.256, 0.994, 1.833, 23.36].forEach((v, k) =>
      expect(Math.abs(DataUtils.fromHalfFloat(cor[4 + k]) / v - 1)).toBeLessThan(0.001)
    );
    vi.unstubAllGlobals();
  });
});
