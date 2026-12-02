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

describe('o sorteio principal empacotado no trabalhador (02/12/2026)', () => {
  it('é byte a byte o que a thread empacotava, com os indivíduos', async () => {
    vi.stubGlobal('window', { location: { search: '' } });
    const { assarCarga } = await import('../cadeiaDaCarga');
    const { empacotarSorteio } = await import('./motor');
    const carga = await assarCarga(
      { seed: 42, catalogos: null, populationScale: 0.05, soParticulas: true, paraOMotor: 'principal' },
      () => {}
    );
    const naThread = empacotarSorteio(carga.bright, carga.brightCount, true);
    expect(naThread.m).toBeLessThanOrEqual(carga.brightCount);
    expect(carga.pacote!.m).toBe(naThread.m);
    // Buffer.equals e não toEqual: o toEqual de milhões de bytes custa segundos
    expect(Buffer.from(carga.pacote!.dados).equals(Buffer.from(naThread.dados))).toBe(true);
    expect(Buffer.from(carga.pacote!.esp.buffer).equals(Buffer.from(naThread.esp.buffer))).toBe(true);
    // os indivíduos (esp 0) só vêm no principal
    expect(empacotarSorteio(carga.bright, carga.brightCount, false).m).toBeLessThan(naThread.m);
  }, 60_000);
});
