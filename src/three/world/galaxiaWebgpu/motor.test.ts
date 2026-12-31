// Serve: chão — o motor da galáxia WebGPU que falha depois de pedir o dispositivo o destrói antes de repassar o erro; o sorteio principal empacotado no trabalhador é o mesmo da thread
import { afterEach, describe, expect, it, vi } from 'vitest';

afterEach(() => vi.unstubAllGlobals());

describe('MotorDaGalaxia.criar', () => {
  it('um shader recusado depois do requestDevice destrói o dispositivo e repassa o erro', async () => {
    const destroy = vi.fn();
    const dispositivo = {
      destroy,
      createShaderModule: () => ({
        getCompilationInfo: async () => ({ messages: [{ type: 'error', lineNum: 3, message: 'recusado' }] }),
      }),
    };
    const adaptador = {
      features: new Set<string>(),
      limits: { maxBufferSize: 1, maxStorageBufferBindingSize: 1 },
      requestDevice: async () => dispositivo,
    };
    vi.stubGlobal('window', { location: { search: '' } });
    vi.stubGlobal('navigator', {
      gpu: { requestAdapter: async () => adaptador, getPreferredCanvasFormat: () => 'bgra8unorm' },
    });
    const { MotorDaGalaxia } = await import('./motor');
    await expect(MotorDaGalaxia.criar({} as HTMLCanvasElement, 100, true)).rejects.toThrow('tom:3 recusado');
    expect(destroy).toHaveBeenCalledTimes(1);
  });
});

describe('o sorteio empacotado no trabalhador (02/12/2026)', () => {
  it('o principal traz os indivíduos e as partículas da placa; o extra, só as populações contínuas', async () => {
    vi.stubGlobal('window', { location: { search: '' } });
    const { assarCarga } = await import('../cadeiaDaCarga');
    const assar = (paraOMotor: 'principal' | 'extra') =>
      assarCarga(
        { seed: 42, catalogos: null, populationScale: 0.05, soParticulas: true, paraOMotor, soOMotor: paraOMotor === 'extra' },
        () => {}
      );
    const principal = await assar('principal');
    const extra = await assar('extra');
    expect(principal.pacote!.m).toBeLessThanOrEqual(principal.brightCount);
    expect(extra.pacote!.m).toBeLessThan(principal.pacote!.m);
    expect(principal.lugar.length).toBe(principal.brightCount * 4);
    expect(principal.cor.length).toBe(principal.brightCount * 4);
    expect(extra.lugar.length).toBe(0);
  }, 60_000);
});
