// Serve: lei — o Sol visto através do ar da Terra: 1 exato fora do ar, vermelho fundo rente ao chão, 0 batendo na Terra; sem isso o pôr do sol fica branco ou preto
import { describe, expect, it } from 'vitest';
import {
  ALTURA_DE_ESCALA_KM,
  COMPRIMENTOS_DE_ONDA_UM,
  ESPALHAMENTO_MULTIPLO,
  RAIO_DO_AR_KM,
  caminhoDoSolNoAr,
  tabelaDoEspalhamentoMultiplo,
  tauRayleighAoNivelDoMar,
  transmitanciaDoSolVisto,
} from './arMedido';

describe('transmitanciaDoSolVisto — o Sol visto da câmera através do ar', () => {
  // câmera a 1,15 raio sobre o equador (eixo x), polo em z, o Sol na direção s
  const v = [1.15 * RAIO_DO_AR_KM, 0, 0];
  const polo = [0, 0, 1];
  const rumoAoRasante = (hKm: number) => {
    // s tangente à esfera de raio R + h, descendo rumo à Terra (−x) pelo plano xy
    const k = (RAIO_DO_AR_KM + hKm) / v[0];
    return [-Math.sqrt(1 - k * k), k, 0];
  };
  /** o raio aparente do Sol a 1 UA */
  const RHO = 0.004652;

  it('raio que se afasta da Terra: 1 exato; e o disco longe do ar também', () => {
    expect(transmitanciaDoSolVisto(v, [1, 0, 0], polo, RHO)).toEqual([1, 1, 1]);
    expect(transmitanciaDoSolVisto(v, rumoAoRasante(400), polo, RHO)).toEqual([1, 1, 1]);
  });

  it('raio rente ao chão: vermelho fundo; batendo na Terra: 0', () => {
    const [r, g, b] = transmitanciaDoSolVisto(v, rumoAoRasante(1e-6), polo, 0);
    expect(r).toBeGreaterThan(0.01);
    expect(r).toBeLessThan(0.1);
    expect(g / r).toBeLessThan(0.15);
    expect(b / r).toBeLessThan(1e-3);
    expect(transmitanciaDoSolVisto(v, rumoAoRasante(-5), polo, 0)).toEqual([0, 0, 0]);
  });

  it('o disco: com o centro já atrás do limbo, a borda de cima ainda passa, vermelha', () => {
    const [r, g, b] = transmitanciaDoSolVisto(v, rumoAoRasante(-5), polo, RHO);
    expect(r).toBeGreaterThan(0.05);
    expect(g / r).toBeLessThan(0.5);
    expect(b / r).toBeLessThan(0.1);
    // o disco inteiro abaixo do limbo (~17 km de raio em altura rasante): 0
    expect(transmitanciaDoSolVisto(v, rumoAoRasante(-40), polo, RHO)).toEqual([0, 0, 0]);
  });
});

describe('o espalhamento múltiplo do ar — a tabela de CPU', () => {
  /**
   * O ESPALHAMENTO MÚLTIPLO (Hillaire 2020), contra o limite do ar
   * CONSERVATIVO. Sobre chão preto, toda luz que o ar tira do feixe do Sol
   * numa coluna sai pelo topo ou cai no chão, depois de quantas voltas
   * for: no ponto subsolar, F↑(topo) + F↓(chão, difusa) = μ₀·(1 − e^(−τ/μ₀)),
   * com igualdade só se nada vazar de lado — na esfera os vizinhos têm o
   * Sol mais baixo, então o que chega de lado é menos do que o que sai, e a
   * soma fica ABAIXO da perda. Os dois fluxos saem do simples (com a fase
   * de Rayleigh) mais o múltiplo da tabela, marchados com 400 passos e
   * integrados no hemisfério; o juiz é a desigualdade, e o piso de 90%
   * mostra que a série não ficou curta.
   */
  it('o espalhamento múltiplo: finito, ≥ 0, e o ar não devolve mais luz do que tira do Sol', () => {
    const preto = tabelaDoEspalhamentoMultiplo(0);
    const claro = tabelaDoEspalhamentoMultiplo();
    for (let o = 0; o < preto.length; o++) {
      expect(Number.isFinite(preto[o]!) && Number.isFinite(claro[o]!)).toBe(true);
      expect(preto[o]!).toBeGreaterThanOrEqual(0);
      // o chão claro só acrescenta; e a série converge (f < 1)
      if (o % 4 !== 3) expect(claro[o]!).toBeGreaterThanOrEqual(preto[o]! - 1e-7);
      else expect(preto[o]!).toBeLessThan(1);
    }
    const { colunas, linhas, topoKm } = ESPALHAMENTO_MULTIPLO;
    // o filtro linear da GPU, com os centros dos texels nas pontas da grade
    const psi = (tab: Float32Array, h: number, mu: number, c: number) => {
      const x = (0.5 * Math.min(Math.max(mu, -1), 1) + 0.5) * (colunas - 1);
      const y = Math.sqrt(Math.min(Math.max(h / topoKm, 0), 1)) * (linhas - 1);
      const [i, j] = [Math.min(Math.floor(x), colunas - 2), Math.min(Math.floor(y), linhas - 2)];
      const [fx, fy] = [x - i, y - j];
      const v = (a: number, b: number) => tab[4 * ((j + b) * colunas + i + a) + c]!;
      return (1 - fy) * ((1 - fx) * v(0, 0) + fx * v(1, 0)) + fy * ((1 - fx) * v(0, 1) + fx * v(1, 1));
    };
    const R = RAIO_DO_AR_KM;
    const H = ALTURA_DE_ESCALA_KM;
    const tau = COMPRIMENTOS_DE_ONDA_UM.map(tauRayleighAoNivelDoMar);
    // a luz (π·L/E) que chega a `p0` vinda da direção −d: o ar ao longo de p0 + t·d
    const luzDoRaio = (p0: number[], d: number[], c: number) => {
      const b = p0[0]! * d[0]! + p0[1]! * d[1]! + p0[2]! * d[2]!;
      const r2 = b * b - (p0[0]! ** 2 + p0[1]! ** 2 + p0[2]! ** 2);
      const chao = r2 + R * R;
      const tMax = b < 0 && chao >= 0 ? -b - Math.sqrt(chao) : -b + Math.sqrt(Math.max(r2 + (R + topoKm) ** 2, 0));
      const passos = 400;
      const dt = Math.max(tMax, 0) / passos;
      const quartoDaFase = 0.1875 * (1 + d[1]! * d[1]!); // o Sol no zênite (eixo y)
      let vista = 1;
      let luz = 0;
      for (let k = 0; k < passos; k++) {
        const t = (k + 0.5) * dt;
        const p = [p0[0]! + t * d[0]!, p0[1]! + t * d[1]!, p0[2]! + t * d[2]!];
        const r = Math.hypot(p[0]!, p[1]!, p[2]!);
        const h = Math.max(r - R, 0);
        const cosZ = p[1]! / r;
        const atravessa = Math.exp(-tau[c]! * Math.exp(-h / H) * (dt / H));
        const alcanca = cosZ >= 0 || r * r * (1 - cosZ * cosZ) >= R * R;
        const simples = alcanca ? quartoDaFase * Math.exp(-tau[c]! * caminhoDoSolNoAr(h, cosZ)) : 0;
        luz += (simples + psi(preto, h, cosZ, c)) * vista * (1 - atravessa);
        vista *= atravessa;
      }
      return luz;
    };
    // o fluxo (em unidades de E) que atravessa `p0` no sentido de `sentido`
    // (+1 para cima, −1 para baixo): ∫ L·μ dω / π, olhando para o outro lado
    const fluxo = (p0: number[], sentido: number, c: number) => {
      const [nMu, nPhi] = [48, 12];
      let soma = 0;
      for (let a = 0; a < nMu; a++) {
        const mu = (a + 0.5) / nMu;
        const seno = Math.sqrt(1 - mu * mu);
        for (let k = 0; k < nPhi; k++) {
          const phi = (2 * Math.PI * (k + 0.5)) / nPhi;
          const olhar = [seno * Math.cos(phi), -sentido * mu, seno * Math.sin(phi)];
          soma += luzDoRaio(p0, olhar, c) * mu;
        }
      }
      return (soma * (1 / nMu) * ((2 * Math.PI) / nPhi)) / Math.PI;
    };
    for (let c = 0; c < 3; c++) {
      const sobe = fluxo([0, R + topoKm, 0], 1, c);
      const desce = fluxo([0, R, 0], -1, c);
      const perda = 1 - Math.exp(-tau[c]! * caminhoDoSolNoAr(0, 1));
      expect((sobe + desce) / perda).toBeLessThanOrEqual(1);
      expect((sobe + desce) / perda).toBeGreaterThan(0.9);
    }
  });
});
