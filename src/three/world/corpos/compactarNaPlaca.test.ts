import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { CompactacaoNaPlaca, daParaCompactar, niveisDaFaixa, niveisEmBlocos } from './compactarNaPlaca';

/** uma placa de mentira: quem testa escolhe o que ela recusa e o que a cerca responde */
function placaFalsa() {
  const gl = {
    NO_ERROR: 0,
    UNSIGNALED: 0x9118,
    SIGNALED: 0x9119,
    erro: 0,
    recusar: false,
    cerca: 0x9119 as number | null,
    getError: () => [gl.erro, (gl.erro = 0)][0],
    compressedTexSubImage2D: () => gl.recusar && (gl.erro = 1285),
    getSyncParameter: () => gl.cerca,
    deleteSync: vi.fn(),
  };
  const nada = () => {};
  const placa = {
    getContext: () => new Proxy(gl, { get: (t, nome) => Reflect.get(t, nome) ?? (() => ({})) }),
    extensions: { has: () => true, get: () => ({}) },
    properties: { get: () => ({}) },
    state: { activeTexture: nada, bindTexture: nada, unbindTexture: nada },
    initTexture: nada,
    copyTextureToTexture: nada,
    getRenderTarget: () => null,
    setRenderTarget: nada,
    render: nada,
  } as unknown as THREE.WebGLRenderer;
  /** sobe um mapa inteiro; quantos quadros levou, e se o próximo igual ainda iria em BC7 */
  const subir = async () => {
    const t = new THREE.Texture({ width: 4096, height: 2048 } as HTMLImageElement);
    t.colorSpace = THREE.SRGBColorSpace;
    const c = new CompactacaoNaPlaca(placa, t, 1024, () => null);
    await Promise.resolve();
    let quadros = 1;
    while (!c.passo(false) && quadros < 1000) quadros++;
    return { quadros, segueEmBC7: daParaCompactar(placa, t) };
  };
  return { gl, subir };
}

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

  it('o segundo mapa recusado vai pelo caminho comum, e o terceiro segue em BC7', async () => {
    const { gl, subir } = placaFalsa();
    expect((await subir()).segueEmBC7).toBe(true);
    gl.recusar = true;
    expect((await subir()).segueEmBC7).toBe(false);
    gl.recusar = false;
    expect((await subir()).segueEmBC7).toBe(true);
  });

  it.each([
    ['falha', null],
    ['nunca avisa', 0x9118],
  ])('a cerca que %s não prende a fila, e a recusa ainda é vista', async (_, resposta) => {
    const { gl, subir } = placaFalsa();
    const normal = await subir();
    gl.cerca = resposta;
    const solta = await subir();
    expect(solta.segueEmBC7).toBe(true);
    expect(solta.quadros - normal.quadros).toBeLessThanOrEqual(30);
    gl.recusar = true;
    expect((await subir()).segueEmBC7).toBe(false);
    expect(gl.deleteSync).toHaveBeenCalledTimes(3);
  });
});
