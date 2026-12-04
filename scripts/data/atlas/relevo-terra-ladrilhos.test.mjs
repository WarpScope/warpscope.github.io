// Serve: lei — os ladrilhos de altura da Terra: o contrato da altura e da água, o texel no lugar da grade, a borda tirada do vizinho (na volta de 180° e no polo), o mar puro fora do índice e os mesmos bytes sozinho ou em lote
// ============================================================
// Tudo sintético e pequeno: uma fonte de 720×360 (0,5° por célula) e a grade
// do GIBS com 8 texels por ladrilho (no nível 3, 4,5° = 9 células por texel;
// no nível 5, 1,125° = 2,25). O ETOPO real só entra pelo gerador, no terminal.
// ============================================================
import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { GRADE_GIBS_4326, matrizDoNivel } from '../../../src/lib/atlas/gradeDeLadrilhos.ts';
import {
  alturaDoTexel, codificaAltura, geraPiramide, indiceDaPiramide, ladrilhoDeAltura, webpDoLadrilho,
} from './relevo-terra-ladrilhos.mjs';
import { ETOPO_30 } from './relevo-terra.mjs';

const [W, H] = [720, 360];
const GRADE = { ...GRADE_GIBS_4326, pxDoLadrilho: 8 };
const P = GRADE.pxDoLadrilho + 2;
const lonDaColuna = (c) => (c + 0.5) * 0.5 - 180;
const latDaLinha = (r) => 90 - (r + 0.5) * 0.5;

/** Uma fonte sintética: `altura(lon, lat)` em metros, `molhada(lon, lat)` água. */
function fonte(altura, molhada = () => false) {
  const metros = new Float32Array(W * H);
  const agua = new Uint8Array(Math.ceil((W * H) / 8));
  for (let r = 0; r < H; r += 1) {
    for (let c = 0; c < W; c += 1) {
      const k = r * W + c;
      metros[k] = altura(lonDaColuna(c), latDaLinha(r), k);
      if (molhada(lonDaColuna(c), latDaLinha(r), k)) agua[k >> 3] |= 1 << (k & 7);
    }
  }
  return { largura: W, altura: H, metros, agua };
}

/** Um relevo sem lei, inteiro, com água espalhada. */
const ruido = fonte((_, __, k) => ((k * 2654435761) >>> 0) % 3001, (_, __, k) => ((k * 40503) >>> 0) % 7 < 3);

const texel = (rgba, i, j) => Array.from(rgba.subarray(4 * (j * P + i), 4 * (j * P + i) + 4));

describe('ladrilhos de altura da Terra', () => {
  it('a altura vai e volta pelo contrato (R·256 + G − 1000) e o WebP sem perda devolve os mesmos bytes, sempre iguais', async () => {
    for (const h of [-1000, 0, 1, 255, 256, 4096, 8848, 64535]) expect(alturaDoTexel(...codificaAltura(h))).toBe(h);
    expect(() => codificaAltura(-1001)).toThrow(/fora do contrato/);
    expect(() => codificaAltura(64536)).toThrow(/fora do contrato/);
    expect(() => codificaAltura(1.5)).toThrow(/fora do contrato/);
    const { rgba } = ladrilhoDeAltura(ruido, { nivel: 5, linha: 7, coluna: 13 }, GRADE);
    const webp = await webpDoLadrilho(rgba, GRADE);
    const { data, info } = await sharp(webp).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    expect([info.width, info.height, info.channels]).toEqual([P, P, 4]);
    expect(new Uint8Array(data)).toEqual(rgba);
    expect((await webpDoLadrilho(rgba, GRADE)).equals(webp)).toBe(true);
  });

  it('uma rampa conhecida cai no texel certo: o centro do texel é o da grade, inclusive na borda', () => {
    // 4 m por grau de longitude, 8 por grau de latitude: a média das 9×9 células é a rampa no centro do texel
    const rampa = fonte((lon, lat) => 4 * (lon + 180) + 8 * (lat + 90));
    const l = { nivel: 3, linha: 1, coluna: 6 }; // 36°–72°E, 54°–18°N
    const { rgba, soMar } = ladrilhoDeAltura(rampa, l, GRADE);
    expect(soMar).toBe(false);
    for (let j = 0; j < P; j += 1) {
      for (let i = 0; i < P; i += 1) {
        const lon = 36 + (i - 1 + 0.5) * 4.5;
        const lat = 54 - (j - 1 + 0.5) * 4.5;
        const [r, g, b, a] = texel(rgba, i, j);
        expect([alturaDoTexel(r, g), b, a]).toEqual([4 * (lon + 180) + 8 * (lat + 90), 0, 255]);
      }
    }
  });

  it('a borda é o texel de fora do vizinho: na volta de 180° e através dos dois polos, byte a byte', () => {
    for (const nivel of [3, 5]) {
      const { linhas, colunas } = matrizDoNivel(GRADE, nivel);
      const de = (linha, coluna) => ladrilhoDeAltura(ruido, { nivel, linha, coluna }, GRADE).rgba;
      // a volta: a borda leste do último é a 1ª coluna do primeiro, e vice-versa
      const [ultimo, primeiro] = [de(1, colunas - 1), de(1, 0)];
      for (let j = 0; j < P; j += 1) {
        expect(texel(ultimo, P - 1, j)).toEqual(texel(primeiro, 1, j));
        expect(texel(primeiro, 0, j)).toEqual(texel(ultimo, P - 2, j));
      }
      // o polo: o vizinho além dele é o da longitude oposta, com a linha de dentro
      const meia = colunas / 2;
      const [norte, alemDoNorte] = [de(0, 2), de(0, 2 + meia)];
      const [sul, alemDoSul] = [de(linhas - 1, 3), de(linhas - 1, 3 + meia)];
      for (let i = 0; i < P; i += 1) {
        expect(texel(norte, i, 0)).toEqual(texel(alemDoNorte, i, 1));
        expect(texel(sul, i, P - 1)).toEqual(texel(alemDoSul, i, P - 2));
      }
    }
  });

  it('o mar puro fica fora do índice; um ladrilho sozinho é o mesmo do lote; o índice leva a fonte e o contrato', async () => {
    // terra só em 10°–14°E, 5°–8°N: dentro de 3/2/5 e de 4/4/10, longe das bordas dos vizinhos
    const ilha = (lon, lat) => lon > 10 && lon < 14 && lat > 5 && lat < 8;
    const dem = fonte((lon, lat) => (ilha(lon, lat) ? 120 : 0), (lon, lat) => !ilha(lon, lat));
    const lote = new Map();
    const gravados = await geraPiramide({ dem, niveis: [3, 4], grade: GRADE, grava: async (l, rgba) => lote.set(`${l.nivel}/${l.linha}/${l.coluna}`, rgba) });
    expect(gravados).toEqual({ 3: ['3/2/5'], 4: ['4/4/10'] });
    expect([...lote.keys()]).toEqual(['3/2/5', '4/4/10']);
    expect(lote.get('4/4/10')).toEqual(ladrilhoDeAltura(dem, { nivel: 4, linha: 4, coluna: 10 }, GRADE).rgba);
    const recortado = await geraPiramide({ dem, niveis: [3], recortes: [{ oeste: -50, sul: -28, leste: -40, norte: -18 }], grade: GRADE, grava: async () => {} });
    expect(recortado).toEqual({});
    const indice = indiceDaPiramide({ gravados, fonte: ETOPO_30, superficie: { lagos: [], abaixoDoMar: 0 }, recortes: [], grade: GRADE });
    expect(indice.niveis).toEqual(gravados);
    expect(indice.fonte).toMatchObject({ url: ETOPO_30.url, sha256: ETOPO_30.sha256, licenca: 'CC0' });
    expect(indice.contrato).toMatchObject({ ladoPx: 514, formato: 'WebP sem perda' });
  });
});
